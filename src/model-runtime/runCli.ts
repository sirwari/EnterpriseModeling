// Runs a model module in a subprocess and prints its result as JSON.
// Usage: node src/model-runtime/runCli.ts <path-to-model.ts> '<options-json>'
import { pathToFileURL } from "node:url";
import path from "node:path";

const [modelPath, optsJson] = process.argv.slice(2);
if (!modelPath) { console.error("usage: runCli.ts <model.ts> [optionsJson]"); process.exit(2); }

try {
  const opts = optsJson ? JSON.parse(optsJson) : {};
  const mod = await import(pathToFileURL(path.resolve(modelPath)).href);
  const model = mod.model ?? mod.default;
  if (!model || typeof model.simulate !== "function") throw new Error("module does not export a model with simulate()");
  const params = { ...Object.fromEntries((model.spec?.params ?? []).map((p: { name: string; default: unknown }) => [p.name, p.default])), ...(opts.params ?? {}) };
  const result = model.simulate(params, { steps: opts.steps, seed: opts.seed });
  console.log(JSON.stringify(result));
} catch (err) {
  console.error(String((err as Error)?.message ?? err));
  process.exit(1);
}
