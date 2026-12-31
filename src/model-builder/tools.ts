import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineTool, type ToolDef } from "../harness/tools.ts";
import { idPattern, validateModelSpec, validateModelResult, type ModelSpec } from "../models/types.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.resolve(HERE, "../model-runtime/runCli.ts");

function runNode(args: string[], cwd: string, timeoutMs = 30_000): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const reads = [cwd, CLI, path.resolve(HERE, "../models/types.ts"), path.resolve(HERE, "../harness/schema.ts")];
    const flags = ["--permission", "--max-old-space-size=128", ...reads.map(file => "--allow-fs-read=" + file)];
    execFile(process.execPath, [...flags, ...args], {
      cwd, env: {}, timeout: timeoutMs, killSignal: "SIGKILL", maxBuffer: 8 * 1024 * 1024,
    }, (err, stdout, stderr) => {
      resolve({ code: err ? typeof err.code === "number" ? err.code : 1 : 0,
        stdout: String(stdout), stderr: String(stderr || err?.message || "") });
    });
  });
}

// Type stripping alone can execute proposals that would break the suite build.
function checkTypes(dir: string): Promise<void> {
  const modules = path.resolve(HERE, "../../node_modules");
  const args = [
    path.join(modules, "typescript/bin/tsc"), "--ignoreConfig", "--noEmit", "--strict", "--skipLibCheck",
    "--target", "es2022", "--module", "esnext", "--moduleResolution", "bundler", "--allowImportingTsExtensions",
    "--resolveJsonModule", "--types", "node", "--typeRoots", path.join(modules, "@types"), "model.ts", "model.test.ts",
  ];
  return new Promise((resolve, reject) => {
    execFile(process.execPath, args, { cwd: dir, env: {}, timeout: 30_000, maxBuffer: 128_000 }, (err, stdout, stderr) => {
      if (err) reject(new Error("strict typecheck failed: " + String(stdout || stderr || err.message).slice(0, 1600)));
      else resolve();
    });
  });
}

// Tools the harness uses to validate, write, run and test generated simulators.
// Risk classes keep writes and execution behind the approval gate.
export function createModelBuilderTools({ root }: { root: string }): ToolDef<any, any>[] {
  const files = ["spec.json", "model.ts", "model.test.ts"];
  const proposals = new Map<string, { dir: string; revision: string; ran: boolean; passed: boolean }>();
  const digest = async (dir: string) => {
    const hash = createHash("sha256");
    for (const file of files) {
      const full = path.join(dir, file);
      if (!(await fs.lstat(full)).isFile()) throw new Error("expected regular file");
      hash.update(JSON.stringify(await fs.readFile(full, "utf8")));
    }
    return hash.digest("hex");
  };
  const installed = (id: string) => {
    if (!idPattern.test(id)) throw new Error("invalid model id: " + id);
    return path.resolve(root, "models", id);
  };
  const directory = async (id: string) => {
    const proposal = proposals.get(id);
    const dir = proposal?.dir ?? installed(id);
    if (!(await fs.lstat(dir)).isDirectory()) throw new Error("invalid model directory");
    if (proposal && await digest(dir) !== proposal.revision) throw new Error("proposal changed; stage again");
    return dir;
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
    description: "Stage a generated simulator outside the installed registry (spec.json, model.ts, model.test.ts). Validates the spec and requires implementation to export a model implementing simulate().",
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
      installed(id);
      const errors = validateModelSpec(spec);
      if (errors.length) throw new Error("invalid spec: " + errors.join("; "));
      if ((spec as ModelSpec).id !== id) throw new Error("spec id mismatch");
      if (/Math\s*\.\s*random|\bDate\b|\bperformance\s*\.|\bfetch\s*\(|\bprocess\s*\.|node:/.test(implementation)) {
        throw new Error("model must be pure and use a seeded RNG");
      }
      if (!/simulate\s*\(/.test(implementation)) throw new Error("implementation must define simulate()");
      if (!/node:test/.test(test)) throw new Error("test must use node:test");
      const staging = path.resolve(root, ".proposals");
      await fs.mkdir(staging, { recursive: true });
      if (!(await fs.lstat(staging)).isDirectory()) throw new Error("invalid staging directory");
      const dir = await fs.mkdtemp(path.join(staging, id + "-"));
      await fs.writeFile(path.join(dir, "spec.json"), JSON.stringify(spec, null, 2) + "\n", "utf8");
      await fs.writeFile(path.join(dir, "model.ts"), implementation, "utf8");
      await fs.writeFile(path.join(dir, "model.test.ts"), test, "utf8");
      const revision = await digest(dir);
      proposals.set(id, { dir, revision, passed: false, ran: false });
      return { id, files, revision, dir: path.relative(root, dir) };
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
      const proposal = proposals.get(id);
      if (proposal) proposal.ran = false;
      const dir = await directory(id);
      const opts = JSON.stringify({ id, params: params ?? {}, steps, seed });
      const execute = async () => {
        const out = await runNode(["--no-warnings", CLI, path.join(dir, "model.ts"), opts], dir);
        if (out.code !== 0) throw new Error("model run failed: " + out.stderr.trim().slice(0, 800));
        return out.stdout;
      };
      const raw = await execute();
      const result = JSON.parse(raw);
      const spec = JSON.parse(await fs.readFile(path.join(dir, "spec.json"), "utf8"));
      const errors = validateModelResult(result, { steps: steps ?? spec.horizon, spec });
      if (errors.length) throw new Error("invalid model result: " + errors.join("; "));
      if (proposal) {
        if (raw !== await execute()) throw new Error("deterministic replay failed");
        proposal.ran = !Object.keys(params ?? {}).length && (steps ?? spec.horizon) === spec.horizon && seed === undefined;
      }
      return result;
    },
  });

  const testModel = defineTool({
    name: "test_model",
    description: "Strict typecheck for staged code, then run the test suite (node --test) in a subprocess. Returns exit code and output tail.",
    risk: "execute",
    parameters: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
    handler: async ({ id }: { id: string }) => {
      const proposal = proposals.get(id);
      if (proposal) proposal.passed = false;
      const dir = await directory(id);
      if (proposal) await checkTypes(dir);
      const out = await runNode(["--no-warnings", "--test", "--test-isolation=none", "--test-reporter=tap", "model.test.ts"], dir, 60_000);
      const passed = out.code === 0 && /^# pass [1-9]\d*$/m.test(out.stdout) && !/^# (skipped|todo) [1-9]/m.test(out.stdout);
      if (proposal) proposal.passed = passed;
      return { id, passed, code: out.code, output: (out.stdout + out.stderr).slice(-4000) };
    },
  });

  const install = defineTool({
    name: "install_model", risk: "write",
    description: "Promote an approved, verified proposal by exact revision. Never replaces an existing package.",
    parameters: { type: "object", properties: { id: { type: "string" }, revision: { type: "string" } },
      required: ["id", "revision"], additionalProperties: false },
    handler: async ({ id, revision }: { id: string; revision: string }) => {
      const proposal = proposals.get(id);
      if (!proposal?.ran || !proposal.passed || proposal.revision !== revision) throw new Error("verified revision required");
      const dir = await directory(id);
      const target = installed(id);
      await fs.mkdir(path.dirname(target), { recursive: true });
      if (!(await fs.lstat(path.dirname(target))).isDirectory()) throw new Error("invalid install root");
      if ((await fs.readdir(path.dirname(target))).includes(id) || ["optics-flow", "optics-jobshop", "cash-cycle"].includes(id)) {
        throw new Error("model already installed");
      }
      if ((await fs.readdir(dir)).length !== files.length) throw new Error("unexpected files");
      await fs.rename(dir, target);
      proposals.delete(id);
      return { id, revision, installed: true };
    },
  });
  return [validateSpec, writeModel, runModel, testModel, install];
}
