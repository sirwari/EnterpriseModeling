import { validateSchema, type JsonSchema } from "../harness/schema.ts";
import { idPattern, versionPattern } from "../models/types.ts";
import { createDefaultRegistry } from "../models/registry.ts";
import { metric } from "./metrics.ts";
import production from "../modules/production/manifest.json" with { type: "json" };
import finance from "../modules/finance/manifest.json" with { type: "json" };
import ingestion from "../modules/ingestion/manifest.json" with { type: "json" };

export interface Manifest {
  schema: "module/1";
  id: string;
  version: string;
  name: string;
  permissions: ("metrics.read" | "scenario.run" | "file.profile")[];
  dataScopes: string[];
  metrics: string[];
  models: string[];
  ui: "plant" | "cash" | "inbox" | "monitor";
  agent: "production" | "finance" | null;
}

const text: JsonSchema = { type: "string", minLength: 1, maxLength: 64 };
const list: JsonSchema = { type: "array", items: text, maxItems: 32 };
const properties: Record<keyof Manifest, JsonSchema> = {
  schema: { enum: ["module/1"] }, id: text, version: text, name: text,
  permissions: list, dataScopes: list, metrics: list, models: list,
  ui: { enum: ["plant", "cash", "inbox", "monitor"] }, agent: { enum: ["production", "finance", null] },
};
export const manifestSchema: JsonSchema = {
  type: "object", properties, additionalProperties: false, required: Object.keys(properties),
};
const builtins = [production, finance, ingestion];
const models = createDefaultRegistry();

function same(a: string[], b: string[]) {
  return a.length === b.length && b.every(key => a.includes(key));
}

function parse(value: unknown, bundled = false): Manifest {
  const issues = validateSchema(manifestSchema, value);
  if (issues.length) throw new Error(issues.join("; "));
  const m = structuredClone(value) as Manifest;
  if (!idPattern.test(m.id) || !versionPattern.test(m.version) || !m.name.trim()) throw new Error("invalid module identity");
  for (const keys of [m.permissions, m.metrics, m.models, m.dataScopes]) {
    if (new Set(keys).size !== keys.length) throw new Error("duplicate manifest binding");
    Object.freeze(keys);
  }
  if (!bundled && (m.agent !== null || m.ui !== "monitor" || builtins.some(b => b.id === m.id))) {
    throw new Error("imports must be independent, unprivileged monitors");
  }
  if (m.ui === "inbox") {
    if (m.agent || m.models.length || m.metrics.length || !same(m.permissions, ["file.profile"]) ||
      !same(m.dataScopes, ["inbox"])) throw new Error("invalid inbox scope");
  } else {
    const expected = m.ui === "plant" ? "production" : m.ui === "cash" ? "finance" : null;
    if (m.agent !== expected || !same(m.permissions, expected ? ["metrics.read", "scenario.run"] : ["metrics.read"])) {
      throw new Error("invalid permissions or agent binding");
    }
    const bindings = m.metrics.map(metric);
    const sources = [...new Set(bindings.map(c => c.source))];
    const scopes = [...new Set(bindings.map(c => c.scope))];
    if (!bindings.length || !same(m.models, sources) || !same(m.dataScopes, scopes) || (expected && !same(scopes, [expected]))) {
      throw new Error("metrics must exactly match models and data scopes");
    }
    for (const c of bindings) {
      if (!models.get(c.source)?.spec.outputs.some(o => o.id === c.output && o.unit === c.unit)) throw new Error("unbound metric " + c.id);
    }
  }
  return Object.freeze(m);
}

type Status = "proposed" | "active" | "disabled";
type Entry = { manifest: Manifest; status: Status; bundled: boolean };
export class ModuleRegistry {
  private entries = new Map<string, Entry>();
  constructor() {
    for (const source of builtins) {
      const manifest = parse(source, true);
      if (this.entries.has(manifest.id)) throw new Error("duplicate built-in");
      this.entries.set(manifest.id, { manifest, status: "active", bundled: true });
    }
  }
  // Manifests and their binding arrays are frozen. Only lifecycle entries mutate.
  fork() {
    const next = new ModuleRegistry();
    for (const [id, entry] of this.entries) next.entries.set(id, { ...entry });
    return next;
  }
  // An undo receipt only covers its own installation, never a later reuse of the ID.
  removeInstallation(manifest: Manifest) {
    const entry = this.entries.get(manifest.id);
    if (entry && !entry.bundled && entry.manifest === manifest) this.entries.delete(manifest.id);
  }
  list() { return [...this.entries.values()].map(entry => ({ ...entry })); }
  active(id: string) {
    const entry = this.entries.get(id);
    if (entry?.status !== "active") throw new Error("inactive module");
    return entry.manifest;
  }
  propose(value: unknown) {
    const manifest = parse(value);
    if (this.entries.has(manifest.id)) throw new Error("duplicate module id");
    this.entries.set(manifest.id, { manifest, status: "proposed", bundled: false });
    return manifest;
  }
  transition(id: string, action: "approve" | "discard" | "disable") {
    const entry = this.entries.get(id);
    if (!entry || entry.bundled) throw new Error("unknown or protected module");
    if (action === "approve" && entry.status !== "active") entry.status = "active";
    else if (action === "disable" && entry.status === "active") entry.status = "disabled";
    else if (action === "discard" && entry.status === "proposed") this.entries.delete(id);
    else throw new Error("invalid lifecycle transition");
  }
}
