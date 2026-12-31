import { validateSchema, type JsonSchema } from "../harness/schema.ts";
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
  seriesAxis?: "time" | "station";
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

export const idPattern = /^[a-z][a-z0-9-]{1,47}$/;
export const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const keyPattern = /^[a-zA-Z_][a-zA-Z0-9_-]*$/;
const text: JsonSchema = { type: "string", minLength: 1 };
const list = (properties: Record<string, JsonSchema>, required: string[]): JsonSchema => ({
  type: "array", minItems: 1, items: { type: "object", properties, required, additionalProperties: false },
});
const schema: JsonSchema = {
  type: "object", additionalProperties: false,
  required: ["schema", "id", "version", "title", "description", "timeBase", "horizon", "params", "outputs", "invariants"],
  properties: {
    schema: { enum: ["model/1"] }, id: text, version: text, title: text,
    description: { type: "string", minLength: 10 }, timeBase: text, domain: text,
    horizon: { type: "integer", minimum: 1, maximum: 100000 },
    seriesAxis: { enum: ["time", "station"] },
    params: list({
      name: text, type: { enum: ["integer", "number", "string", "boolean"] },
      default: {}, unit: text, description: text, min: { type: "number" }, max: { type: "number" },
    }, ["name", "type", "default"]),
    outputs: list({ id: text, unit: text, description: text }, ["id", "unit"]),
    invariants: list({ id: text, description: text }, ["id", "description"]),
  },
};

function checkValue(param: ParamSpec, value: unknown) {
  return validateSchema({ type: param.type, minimum: param.min, maximum: param.max }, value, param.name);
}

export function validateModelSpec(value: unknown): string[] {
  const errors = validateSchema(schema, value);
  if (errors.length) return errors;
  const spec = value as ModelSpec;
  if (!idPattern.test(spec.id)) errors.push("invalid model id");
  if (!versionPattern.test(spec.version)) errors.push("version must be major.minor.patch");
  if (!spec.title.trim() || !spec.timeBase.trim() || spec.description.trim().length < 10) errors.push("blank model metadata");
  for (const group of [spec.params, spec.outputs, spec.invariants]) {
    const seen = new Set<string>();
    for (const item of group) {
      const key = "name" in item ? item.name : item.id;
      if (!keyPattern.test(key) || key in Object.prototype || key === "prototype") errors.push("invalid key: " + key);
      if (seen.has(key)) errors.push("duplicate key: " + key);
      seen.add(key);
      if (item.description !== undefined && !item.description.trim()) errors.push(key + ": blank description");
      if ("unit" in item && !item.unit?.trim()) errors.push(key + ": blank unit");
    }
  }
  for (const p of spec.params) {
    if (p.type === "number" || p.type === "integer") {
      if (!p.unit) errors.push(p.name + ": unit required");
      if (p.min !== undefined && p.max !== undefined && p.min > p.max) errors.push(p.name + ": inverted bounds");
    } else if (p.min !== undefined || p.max !== undefined) errors.push(p.name + ": nonnumeric bounds");
    errors.push(...checkValue(p, p.default));
  }
  return errors;
}

export function modelInputs(spec: ModelSpec, overrides: Record<string, unknown>, opts: SimulateOptions = {}) {
  const params: Record<string, unknown> = Object.fromEntries(spec.params.map(p => [p.name, p.default]));
  for (const [name, value] of Object.entries(overrides)) {
    const param = spec.params.find(p => p.name === name);
    if (!param) throw new Error("unknown parameter: " + name);
    const errors = checkValue(param, value);
    if (errors.length) throw new Error(errors.join("; "));
    params[name] = value;
  }
  if (opts.steps !== undefined && (!Number.isInteger(opts.steps) || opts.steps < 1 || opts.steps > 100000)) throw new Error("invalid steps");
  if (opts.seed !== undefined && !Number.isSafeInteger(opts.seed)) throw new Error("invalid seed");
  return params;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validateModelResult(res: unknown, opts: { steps?: number; spec?: ModelSpec } = {}): string[] {
  if (!record(res) || !record(res.series) || !record(res.summary)) return ["expected series and summary objects"];
  const errors: string[] = [];
  let length = opts.spec?.seriesAxis === "station" ? undefined : opts.steps;
  for (const [name, values] of Object.entries(res.series)) {
    if (!Array.isArray(values) || !values.length || !Array.from(values).every(Number.isFinite)) {
      errors.push("series." + name + " must contain finite numbers");
      if (!Array.isArray(values)) continue;
    }
    length ??= values.length;
    if (values.length !== length) errors.push("series." + name + " length must equal " + length);
  }
  for (const [name, value] of Object.entries(res.summary)) {
    if (!Number.isFinite(value) && typeof value !== "string") errors.push("invalid summary." + name);
  }
  for (const { id } of opts.spec?.outputs ?? []) {
    if (!Object.hasOwn(res.series, id) && !Object.hasOwn(res.summary, id)) errors.push("missing output: " + id);
  }
  return errors;
}

export function runChecked(model: Model, params: Record<string, unknown> = {}, opts: SimulateOptions = {}) {
  const inputs = modelInputs(model.spec, params, opts);
  const steps = opts.steps ?? model.spec.horizon;
  const result = model.simulate(inputs, opts);
  const errors = validateModelResult(result, { steps, spec: model.spec });
  if (errors.length) throw new Error(errors.join("; "));
  return result;
}
