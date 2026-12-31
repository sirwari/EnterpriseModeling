import { promises as fs } from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineTool, type ToolDef } from "../harness/tools.ts";
import { validateModelSpec, validateModelResult } from "../models/types.ts";

const ID_RE = /^[a-z][a-z0-9-]{1,47}$/;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(HERE, "../model-runtime/runCli.ts");

function runNode(args: string[], cwd: string, timeoutMs = 30_000): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    execFile(process.execPath, args, { cwd, timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ code: (err as any)?.code ?? 0, stdout: String(stdout), stderr: String(stderr) });
    });
  });
}

// Tools the harness uses to validate, write, run and test generated simulators.
// Risk classes keep writes and execution behind the approval gate.
export function createModelBuilderTools({ root }: { root: string }): ToolDef<any, any>[] {
  const modelDir = (id: string) => {
    if (!ID_RE.test(id)) throw new Error("invalid model id: " + id);
    return path.join(root, "models", id);
  };

  const validateSpec = defineTool({
    name: "validate_model_spec",
    description: "Validate a model/1 simulator specification (params, outputs, invariants, time base) before writing code.",
    risk: "read",
    parameters: {
      type: "object",
      properties: { spec: { type: "object", description: "model/1 spec object" } },
      required: ["spec"],
      additionalProperties: false,
    },
    handler: ({ spec }: { spec: unknown }) => {
      const errors = validateModelSpec(spec);
      return { valid: errors.length === 0, errors, next: errors.length === 0 ? "Spec is valid. Do NOT call validate_model_spec again; call write_model with this id, spec, implementation and test." : "Fix the errors in the spec, then validate again." };
    },
  });

  const writeModel = defineTool({
    name: "write_model",
    description: "Write a generated simulator into models/<id>/ (spec.json, model.ts, model.test.ts). Validates the spec and requires implementation to export a model implementing simulate().",
    risk: "write",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string", description: "Model id, lowercase kebab-case" },
        spec: { type: "object", description: "model/1 spec" },
        implementation: { type: "string", description: "TypeScript source exporting model with simulate()" },
        test: { type: "string", description: "node:test suite using invariants and determinism" },
      },
      required: ["id", "spec", "implementation", "test"],
      additionalProperties: false,
    },
    handler: async ({ id, spec, implementation, test }: { id: string; spec: unknown; implementation: string; test: string }) => {
      const dir = modelDir(id);
      const errors = validateModelSpec(spec);
      if (errors.length) throw new Error("invalid spec: " + errors.join("; "));
      if (!/simulate\s*\(/.test(implementation)) throw new Error("implementation must define simulate()");
      if (!/node:test|vitest/.test(test)) throw new Error("test must be a test suite (node:test or vitest)");
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "spec.json"), JSON.stringify(spec, null, 2) + "\n", "utf8");
      await fs.writeFile(path.join(dir, "model.ts"), implementation, "utf8");
      await fs.writeFile(path.join(dir, "model.test.ts"), test, "utf8");
      return { id, files: ["spec.json", "model.ts", "model.test.ts"], dir: path.relative(root, dir) };
    },
  });

  const runModel = defineTool({
    name: "run_model",
    description: "Run a model's simulate() in an isolated subprocess and return series + summary JSON. Options: params overrides, steps, seed.",
    risk: "execute",
    parameters: {
      type: "object",
      properties: {
        id: { type: "string" },
        params: { type: "object", description: "Parameter overrides" },
        steps: { type: "integer", minimum: 1, maximum: 100000 },
        seed: { type: "integer" },
      },
      required: ["id"],
      additionalProperties: false,
    },
    handler: async ({ id, params, steps, seed }: { id: string; params?: Record<string, unknown>; steps?: number; seed?: number }) => {
      const modelTs = path.join(modelDir(id), "model.ts");
      await fs.access(modelTs);
      const opts = JSON.stringify({ params: params ?? {}, steps, seed });
      const out = await runNode(["--no-warnings", CLI, modelTs, opts], root);
      if (out.code !== 0) throw new Error("model run failed: " + out.stderr.trim().slice(0, 800));
      const result = JSON.parse(out.stdout);
      const errors = validateModelResult(result, { steps });
      if (errors.length) throw new Error("invalid model result: " + errors.join("; "));
      return result;
    },
  });

  const testModel = defineTool({
    name: "test_model",
    description: "Run the model's own test suite (node --test) in a subprocess. Returns exit code and output tail.",
    risk: "execute",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
    handler: async ({ id }: { id: string }) => {
      const testFile = path.join(modelDir(id), "model.test.ts");
      await fs.access(testFile);
      const out = await runNode(["--no-warnings", "--test", testFile], root, 60_000);
      return { id, passed: out.code === 0, code: out.code, output: (out.stdout + out.stderr).slice(-4000) };
    },
  });

  return [validateSpec, writeModel, runModel, testModel];
}
