import { validateSchema, type JsonSchema } from "./schema.ts";

export type Risk = "read" | "write" | "execute" | "network";

export interface ToolContext {
  step?: number;
  signal?: AbortSignal;
  messages?: unknown[];
  [key: string]: unknown;
}

export interface ToolDef<TArgs = Record<string, unknown>, TResult = unknown> {
  name: string;
  description: string;
  risk: Risk;
  parameters: JsonSchema;
  available?: () => boolean;
  returns?: JsonSchema;
  handler: (args: TArgs, ctx: ToolContext) => TResult | Promise<TResult>;
}

export type ToolCallResult<T = unknown> = { ok: true; result: T } | { ok: false; error: string };

export type ApproveFn = (req: { tool: string; risk: Risk; args: unknown; ctx: ToolContext }) => boolean | Promise<boolean>;

export function defineTool<TArgs = Record<string, unknown>, TResult = unknown>(def: Partial<ToolDef<TArgs, TResult>> & { name: string; handler: ToolDef<TArgs, TResult>["handler"] }): ToolDef<TArgs, TResult> {
  return {
    description: "",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    risk: "read",
    ...def,
  } as ToolDef<TArgs, TResult>;
}

const defaultApprove: ApproveFn = async ({ risk }) => risk === "read";

export class ToolRegistry {
  private tools = new Map<string, ToolDef<any, any>>();
  private approve: ApproveFn;
  private maxToolChars: number;

  constructor({ tools = [], approve = defaultApprove, maxToolChars = 8000 }: { tools?: ToolDef<any, any>[]; approve?: ApproveFn; maxToolChars?: number } = {}) {
    this.approve = approve;
    if (!Number.isSafeInteger(maxToolChars) || maxToolChars < 1) throw new Error("invalid observation budget");
    this.maxToolChars = maxToolChars;
    for (const t of tools) this.register(t);
  }

  register(tool: ToolDef<any, any>): this {
    const t = defineTool(tool);
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(t.name) || t.parameters.type !== "object") throw new Error("invalid tool contract");
    if (this.tools.has(t.name)) throw new Error("duplicate tool: " + t.name);
    this.tools.set(t.name, t);
    return this;
  }

  has(name: string): boolean { return this.tools.has(name); }
  get(name: string): ToolDef<any, any> | undefined { return this.tools.get(name); }
  list(): ToolDef<any, any>[] { return [...this.tools.values()]; }

  toOpenAI() {
    return this.list().filter((t) => t.available?.() !== false).map((t) => ({
      type: "function" as const,
      function: { name: t.name, description: t.description, parameters: t.parameters },
    }));
  }

  async call(name: string, rawArgs: unknown, ctx: ToolContext = {}): Promise<ToolCallResult> {
    const tool = this.tools.get(name);
    if (!tool) return { ok: false, error: "unknown tool: " + name };

    if (ctx.signal?.aborted) return { ok: false, error: "aborted" };
    if (tool.available?.() === false) return { ok: false, error: "tool unavailable at this step: " + name };
    let args: unknown = rawArgs;
    if (typeof args === "string") {
      try { args = args.trim() ? JSON.parse(args) : {}; }
      catch { return { ok: false, error: "arguments are not valid JSON" }; }
    } else {
      try { args = structuredClone(args); }
      catch { return { ok: false, error: "arguments must be structured data" }; }
    }

    const errors = validateSchema(tool.parameters, args);
    if (errors.length) return { ok: false, error: "invalid arguments: " + errors.join("; ") };

    let allowed = false;
    try { allowed = await this.approve({ tool: tool.name, risk: tool.risk, args: structuredClone(args), ctx }); }
    catch (err) { return { ok: false, error: "approval failed: " + String((err as Error)?.message ?? err) }; }
    if (ctx.signal?.aborted) return { ok: false, error: "aborted" };
    if (allowed !== true) return { ok: false, error: "denied by policy: " + tool.name + " (" + tool.risk + ")" };

    try {
      const result = await tool.handler(args as Record<string, unknown>, ctx);
      const issues = validateSchema(tool.returns, result);
      if (issues.length) throw new Error("invalid tool output: " + issues.join("; "));
      const serialized = JSON.stringify(result ?? null, (_, value) => {
        if (typeof value === "function" || typeof value === "symbol") throw new Error("non-JSON tool output");
        if (typeof value === "number" && !Number.isFinite(value)) throw new Error("non-finite tool output");
        return value;
      });
      return { ok: true, result: JSON.parse(serialized) };
    } catch (err) {
      return { ok: false, error: String((err as Error)?.message ?? err) };
    }
  }

  formatResult(res: ToolCallResult, note?: string): string {
    const value = res.ok ? { result: res.result ?? null } : { error: res.error };
    const text = JSON.stringify(note ? { note, ...value } : res.ok ? value.result : value);
    if (text.length <= this.maxToolChars) return text;
    const suffix = "…[truncated]";
    return (text.slice(0, Math.max(0, this.maxToolChars - suffix.length)) + suffix).slice(0, this.maxToolChars);
  }
}
