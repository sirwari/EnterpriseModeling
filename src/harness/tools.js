import { validateSchema } from "./schema.js";

// A tool is a typed capability. risk decides who must approve it before execution.
//   read      -> auto allowed
//   write     -> requires approval (or an explicit policy grant)
//   execute   -> requires approval, sandboxed
//   network   -> requires explicit grant
export function defineTool(def) {
  if (!def || !def.name || typeof def.handler !== "function") {
    throw new Error("defineTool requires name and handler");
  }
  return {
    risk: "read",
    description: "",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    ...def,
  };
}

const defaultApprove = async ({ risk }) => risk === "read";

export class ToolRegistry {
  #tools = new Map();
  #approve;
  #maxToolChars;

  constructor({ tools = [], approve = defaultApprove, maxToolChars = 8000 } = {}) {
    this.#approve = approve;
    this.#maxToolChars = maxToolChars;
    for (const t of tools) this.register(t);
  }

  register(tool) {
    const t = defineTool(tool);
    if (this.#tools.has(t.name)) throw new Error("duplicate tool: " + t.name);
    this.#tools.set(t.name, t);
    return this;
  }

  has(name) { return this.#tools.has(name); }
  get(name) { return this.#tools.get(name); }
  list() { return [...this.#tools.values()]; }

  toOpenAI() {
    return this.list().map((t) => ({
      type: "function",
      function: { name: t.name, description: t.description, parameters: t.parameters },
    }));
  }

  async call(name, rawArgs, ctx = {}) {
    const tool = this.#tools.get(name);
    if (!tool) return { ok: false, error: "unknown tool: " + name };

    let args = rawArgs;
    if (typeof args === "string") {
      try { args = args.trim() ? JSON.parse(args) : {}; }
      catch { return { ok: false, error: "arguments are not valid JSON" }; }
    }
    if (args == null) args = {};

    const errors = validateSchema(tool.parameters, args);
    if (errors.length) return { ok: false, error: "invalid arguments: " + errors.join("; ") };

    let allowed = false;
    try { allowed = await this.#approve({ tool: tool.name, risk: tool.risk, args, ctx }); }
    catch (err) { return { ok: false, error: "approval failed: " + String(err?.message ?? err) }; }
    if (!allowed) return { ok: false, error: "denied by policy: " + tool.name + " (" + tool.risk + ")" };

    try {
      const result = await tool.handler(args, ctx);
      return { ok: true, result };
    } catch (err) {
      return { ok: false, error: String(err?.message ?? err) };
    }
  }

  formatResult(res) {
    const text = res.ok ? JSON.stringify(res.result ?? null) : JSON.stringify({ error: res.error });
    if (typeof text !== "string") return String(text);
    if (text.length <= this.#maxToolChars) return text;
    return text.slice(0, this.#maxToolChars) + "\n...[truncated " + (text.length - this.#maxToolChars) + " chars]";
  }
}
