import { describe, it, expect } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ToolRegistry, defineTool } from "../src/harness/tools.ts";
import { validateSchema } from "../src/harness/schema.ts";
import { createMockProvider } from "../src/harness/provider.ts";
import { runAgent, canonicalArgs } from "../src/harness/loop.ts";
import { createWorkspaceTools } from "../src/harness/workspace.ts";

describe("harness", () => {
  it("validates tool arguments", () => {
    const schema = { type: "object" as const, properties: { a: { type: "number" as const }, b: { type: "string" as const, enum: ["x", "y"] } }, required: ["a"], additionalProperties: false };
    expect(validateSchema(schema, { a: 1, b: "x" })).toEqual([]);
    expect(validateSchema(schema, { b: "z" })[0]).toMatch(/required/);
    expect(validateSchema(schema, { a: "n", b: "x" })[0]).toMatch(/expected number/);
    expect(validateSchema(schema, { a: 1, c: true })[0]).toMatch(/not allowed/);
  });

  it("rejects unknown tools, bad JSON, invalid args and denied risk", async () => {
    const registry = new ToolRegistry({
      tools: [defineTool({ name: "echo", risk: "write", parameters: { type: "object", properties: { s: { type: "string" } }, required: ["s"] }, handler: ({ s }: { s: string }) => s })],
    });
    expect((await registry.call("nope", "{}")).ok).toBe(false);
    expect(((await registry.call("echo", "{bad json")) as any).error).toMatch(/not valid JSON/);
    expect(((await registry.call("echo", "{}")) as any).error).toMatch(/required/);
    expect(((await registry.call("echo", { s: "hi" })) as any).error).toMatch(/denied by policy/);
    const allowed = new ToolRegistry({ tools: registry.list(), approve: async () => true });
    expect(await allowed.call("echo", { s: "hi" })).toEqual({ ok: true, result: "hi" });
  });

  it("runs tool calls and returns a final answer", async () => {
    const tool = defineTool({
      name: "add",
      parameters: { type: "object", properties: { a: { type: "number" }, b: { type: "number" } }, required: ["a", "b"] },
      handler: ({ a, b }: { a: number; b: number }) => a + b,
    });
    const provider = createMockProvider([
      { content: null, toolCalls: [{ name: "add", args: { a: 2, b: 3 } }] },
      (req) => {
        const toolMsg = req.messages.at(-1)!;
        expect(toolMsg.role).toBe("tool");
        expect(toolMsg.content).toBe("5");
        return { content: "2 + 3 = 5" };
      },
    ]);
    const events: any[] = [];
    const result = await runAgent({ provider, registry: new ToolRegistry({ tools: [tool] }), system: "test", user: "add 2 and 3", onEvent: (e) => events.push(e) });
    expect(result.final).toBe("2 + 3 = 5");
    expect(result.steps).toBe(2);
    expect(result.stopped).toBe("final");
    expect(events.some((e) => e.type === "tool_end" && e.ok)).toBe(true);
    expect(result.usage.inputTokens).toBeGreaterThan(0);
  });

  it("feeds tool errors back as observations", async () => {
    const provider = createMockProvider([
      { content: null, toolCalls: [{ name: "boom", args: {} }] },
      (req) => { expect(req.messages.at(-1)!.content).toMatch(/exploded/); return { content: "failed gracefully" }; },
    ]);
    const registry = new ToolRegistry({ tools: [defineTool({ name: "boom", handler: () => { throw new Error("exploded"); } })] });
    const r = await runAgent({ provider, registry, system: "s", user: "u" });
    expect(r.final).toBe("failed gracefully");
  });

  it("stops at maxSteps", async () => {
    const tool = defineTool({ name: "noop", handler: () => "ok" });
    const provider = createMockProvider([{ content: null, toolCalls: [{ name: "noop", args: {} }] }]);
    const r = await runAgent({ provider, registry: new ToolRegistry({ tools: [tool] }), system: "s", user: "u", maxSteps: 3 });
    expect(r.stopped).toBe("max_steps");
    expect(r.steps).toBe(3);
  });

  it("detects repeated identical tool calls and stops", async () => {
    const tool = defineTool({ name: "same", handler: () => "ok" });
    const provider = createMockProvider([{ content: null, toolCalls: [{ name: "same", args: { a: 1 } }] }]);
    const r = await runAgent({ provider, registry: new ToolRegistry({ tools: [tool] }), system: "s", user: "u", maxSteps: 10 });
    expect(r.stopped).toBe("loop_detected");
    expect(r.steps).toBe(4);
  });

  it("canonicalises argument key order for loop detection", () => {
    expect(canonicalArgs('{"a":1,"b":{"y":2,"x":3}}')).toBe(canonicalArgs('{"b":{"x":3,"y":2},"a":1}'));
  });

  it("detects identical calls regardless of key order", async () => {
    const tool = defineTool({ name: "same", handler: () => "ok" });
    const provider = createMockProvider([
      { content: null, toolCalls: [{ name: "same", args: { a: 1, b: 2 } }] },
      { content: null, toolCalls: [{ name: "same", args: { b: 2, a: 1 } }] },
      { content: null, toolCalls: [{ name: "same", args: { a: 1, b: 2 } }] },
      { content: null, toolCalls: [{ name: "same", args: { b: 2, a: 1 } }] },
    ]);
    const r = await runAgent({ provider, registry: new ToolRegistry({ tools: [tool] }), system: "s", user: "u", maxSteps: 10 });
    expect(r.stopped).toBe("loop_detected");
  });

  it("stops when the same tool repeats with changing arguments", async () => {
    const tool = defineTool({ name: "vary", parameters: { type: "object", properties: { n: { type: "integer" } } }, handler: ({ n }: any) => n });
    const provider = createMockProvider([(req) => ({ content: null, toolCalls: [{ name: "vary", args: { n: req.messages.length } }] })]);
    const r = await runAgent({ provider, registry: new ToolRegistry({ tools: [tool] }), system: "s", user: "u", maxSteps: 20 });
    expect(r.stopped).toBe("loop_detected");
    expect(r.steps).toBeLessThan(10);
  });

  it("explains truncated tool arguments when finish_reason is length", async () => {
    const tool = defineTool({ name: "needs_args", parameters: { type: "object", properties: { s: { type: "string" } }, required: ["s"] }, handler: () => "ok" });
    const provider = createMockProvider([
      { content: null, toolCalls: [{ name: "needs_args", args: "{broken" }], finishReason: "length" },
      (req) => { expect(req.messages.at(-1)!.content).toMatch(/truncated by the output token limit/); return { content: "retry understood" }; },
    ]);
    const r = await runAgent({ provider, registry: new ToolRegistry({ tools: [tool] }), system: "s", user: "u" });
    expect(r.final).toBe("retry understood");
  });

  it("confines workspace writes and blocks unsafe commands", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "ems-ws-"));
    try {
      const tools = createWorkspaceTools(dir);
      const registry = new ToolRegistry({ tools, approve: async () => true });
      expect((await registry.call("write_file", { path: "hello.txt", content: "hi" })).ok).toBe(true);
      expect(await readFile(path.join(dir, "hello.txt"), "utf8")).toBe("hi");
      expect(((await registry.call("read_file", { path: "../escape.txt" })) as any).error).toMatch(/escapes workspace/);
      expect(((await registry.call("run_command", { command: "node -e 'process.exit(0)' ; rm -rf /" })) as any).error).toMatch(/metacharacters|not allowed/);
      expect(((await registry.call("run_command", { command: "curl http://example.com" })) as any).error).toMatch(/not allowed/);
      const r = await registry.call("run_command", { command: "node --version" }) as any;
      expect(r.ok).toBe(true);
      expect(r.result.stdout).toMatch(/^v\d+/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
