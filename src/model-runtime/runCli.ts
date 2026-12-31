// Runs a model from its package and verifies the exact declared contract.
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { runChecked, validateModelSpec, type Model } from "../models/types.ts";

const [file, json = "{}"] = process.argv.slice(2);
try {
  const url = pathToFileURL(file);
  const spec = JSON.parse(await readFile(new URL("spec.json", url), "utf8"));
  const errors = validateModelSpec(spec);
  if (errors.length) throw new Error(errors.join("; "));
  const { params = {}, steps = spec.horizon, seed, id } = JSON.parse(json);
  if (id !== undefined && spec.id !== id) throw new Error("model id mismatch");
  const mod = await import(url.href);
  const model: Model = mod.model ?? mod.default;
  if (!isDeepStrictEqual(spec, model?.spec)) throw new Error("exported spec differs from spec.json");
  console.log(JSON.stringify(runChecked(model, params, { steps, seed })));
} catch (error) {
  console.error(String(error));
  process.exitCode = 1;
}
