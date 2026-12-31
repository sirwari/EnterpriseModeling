export interface JsonSchema {
  type?: "object" | "array" | "string" | "number" | "integer" | "boolean" | "null";
  enum?: unknown[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: boolean;
  items?: JsonSchema;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  description?: string;
}

export function validateSchema(schema: JsonSchema | undefined, value: unknown, path = "$"): string[] {
  const errors: string[] = [];
  if (!schema || typeof schema !== "object") return errors;
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    errors.push(path + ": must be one of " + schema.enum.join(", "));
  }
  const t = schema.type;
  const typeOk = (): boolean => {
    switch (t) {
      case "object": return value !== null && typeof value === "object" && !Array.isArray(value);
      case "array": return Array.isArray(value);
      case "string": return typeof value === "string";
      case "number": return typeof value === "number" && Number.isFinite(value);
      case "integer": return Number.isInteger(value);
      case "boolean": return typeof value === "boolean";
      case "null": return value === null;
      default: return true;
    }
  };
  if (t && !typeOk()) { errors.push(path + ": expected " + t); return errors; }

  if (t === "object" && value !== null && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(obj, key)) errors.push(path + "." + key + ": required");
    }
    for (const [key, val] of Object.entries(obj)) {
      if (schema.properties && Object.hasOwn(schema.properties, key)) {
        errors.push(...validateSchema(schema.properties[key], val, path + "." + key));
      } else if (schema.additionalProperties === false) {
        errors.push(path + "." + key + ": not allowed");
      }
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems != null && value.length < schema.minItems) errors.push(path + ": too few items");
    if (schema.maxItems != null && value.length > schema.maxItems) errors.push(path + ": too many items");
  }
  if (typeof value === "string" && schema.maxLength != null && value.length > schema.maxLength) errors.push(path + ": too long");
  if (t === "array" && Array.isArray(value) && schema.items) {
    value.forEach((item, i) => errors.push(...validateSchema(schema.items, item, path + "[" + i + "]")));
  }
  if (typeof value === "string" && schema.minLength != null && value.length < schema.minLength) {
    errors.push(path + ": must have at least " + schema.minLength + " characters");
  }
  if (typeof value === "number") {
    if (schema.minimum != null && value < schema.minimum) errors.push(path + ": must be >= " + schema.minimum);
    if (schema.maximum != null && value > schema.maximum) errors.push(path + ": must be <= " + schema.maximum);
  }
  return errors;
}
