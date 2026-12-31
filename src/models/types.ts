// model/1 contract: generated simulators implement this fixed interface.
export type ParamType = "number" | "integer" | "boolean" | "string";

export interface ParamSpec {
  name: string;
  type: ParamType;
  unit?: string;
  default: number | boolean | string;
  min?: number;
  max?: number;
  description?: string;
}

export interface OutputSpec { id: string; unit?: string; description?: string; }
export interface InvariantSpec { id: string; description: string; }

export interface ModelSpec {
  schema: "model/1";
  id: string;
  version: string;
  title: string;
  description: string;
  domain?: string;
  timeBase: string;
  horizon: number;
  params: ParamSpec[];
  outputs: OutputSpec[];
  invariants: InvariantSpec[];
}

export interface ModelResult {
  series: Record<string, number[]>;
  summary: Record<string, number | string>;
}

export interface SimulateOptions { steps?: number; seed?: number; }

export interface Model {
  spec: ModelSpec;
  simulate(params: Record<string, unknown>, opts?: SimulateOptions): ModelResult;
}

const ID_RE = /^[a-z][a-z0-9-]{1,47}$/;

export function validateModelSpec(spec: unknown): string[] {
  const errors: string[] = [];
  if (!spec || typeof spec !== "object") return ["spec must be an object"];
  const s = spec as Record<string, any>;
  if (s.schema !== "model/1") errors.push("schema must be 'model/1'");
  if (typeof s.id !== "string" || !ID_RE.test(s.id)) errors.push("id must match " + ID_RE);
  if (typeof s.version !== "string" || !s.version) errors.push("version is required");
  if (typeof s.title !== "string" || !s.title) errors.push("title is required");
  if (typeof s.description !== "string" || s.description.length < 10) errors.push("description must explain the model");
  if (typeof s.timeBase !== "string" || !s.timeBase) errors.push("timeBase is required");
  if (!Number.isInteger(s.horizon) || s.horizon <= 0) errors.push("horizon must be a positive integer");
  if (!Array.isArray(s.params) || s.params.length === 0) errors.push("params must be a non-empty array");
  else s.params.forEach((p: any, i: number) => {
    if (!p || typeof p.name !== "string" || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(p.name)) errors.push("params[" + i + "].name invalid");
    if (!["number", "integer", "boolean", "string"].includes(p?.type)) errors.push("params[" + i + "].type invalid");
    if (p?.default === undefined) errors.push("params[" + i + "].default required");
    if (p?.type === "number" && typeof p.default !== "number") errors.push("params[" + i + "].default must be number");
  });
  if (!Array.isArray(s.outputs) || s.outputs.length === 0) errors.push("outputs must be a non-empty array");
  if (!Array.isArray(s.invariants) || s.invariants.length === 0) errors.push("invariants must be a non-empty array");
  return errors;
}

export function validateModelResult(res: unknown, opts: { steps?: number } = {}): string[] {
  const errors: string[] = [];
  if (!res || typeof res !== "object") return ["result must be an object"];
  const r = res as Record<string, any>;
  if (!r.series || typeof r.series !== "object") errors.push("result.series required");
  else for (const [k, v] of Object.entries(r.series)) {
    if (!Array.isArray(v)) { errors.push("series." + k + " must be an array"); continue; }
    if (v.some((x) => typeof x !== "number" || !Number.isFinite(x))) errors.push("series." + k + " must contain finite numbers");
    if (opts.steps && v.length !== opts.steps) errors.push("series." + k + " length " + v.length + " != steps " + opts.steps);
  }
  if (!r.summary || typeof r.summary !== "object") errors.push("result.summary required");
  return errors;
}
