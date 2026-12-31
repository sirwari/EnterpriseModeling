import { promises as fs } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { type Model, validateModelSpec } from "./types.ts";
import { createDefaultRegistry, type ModelRegistry } from "./registry.ts";

// Only installed packages are trusted application code. Never scan .proposals.
export async function loadGeneratedModels(root: string): Promise<Model[]> {
  const dir = path.join(root, "models");
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch((err: NodeJS.ErrnoException) => {
    if (err.code !== "ENOENT") throw err;
    return [];
  });
  const out: Model[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const folder = path.join(dir, entry.name);
    const spec = JSON.parse(await fs.readFile(path.join(folder, "spec.json"), "utf8"));
    const errors = validateModelSpec(spec);
    if (errors.length || spec.id !== entry.name) throw new Error("invalid package " + entry.name + ": " + errors.join("; "));
    const mod = await import(pathToFileURL(path.join(folder, "model.ts")).href);
    const model: Model = mod.model ?? mod.default;
    if (!isDeepStrictEqual(model?.spec, spec) || typeof model.simulate !== "function") {
      throw new Error("model export mismatch: " + entry.name);
    }
    out.push(model);
  }
  return out;
}

export async function createFullRegistry(root: string): Promise<ModelRegistry> {
  const registry = createDefaultRegistry();
  for (const model of await loadGeneratedModels(root)) {
    if (model.spec.id !== "cash-cycle") registry.register(model);
  }
  return registry;
}
