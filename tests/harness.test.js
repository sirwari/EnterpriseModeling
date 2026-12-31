import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ToolRegistry, defineTool } from "../src/harness/tools.js";
import { validateSchema } from "../src/harness/schema.js";
import { createMockProvider } from "../src/harness/provider.js";
import { runAgent } from "../src/harness/loop.js";
import { createWorkspaceTools } from "../src/harness/workspace.js";

test("schema validation catches missing, wrong type, enum", () => {
  const schema = { type: "object", properties: { a: { type: "number" }, b: { type: "string", enum: ["x", "y"] } }, required: ["a"], additionalProperties: false };
  assert.deepEqual(validateSchema(schema, { a: 1, b: "x" }), []);
  assert.match(validateSchema(schema, { b: "z" })[0], /required/);
  assert.match(validateSchema(schema, { a: "n", b: "x" })[0], /expected number/);
  assert.match(validateSchema(schema, { a: 1, c: true })[0], /not allowed/);
});

test("tool registry rejects unknown tools, bad args, denied risk", async () => {
  const registry = new ToolRegistry({
    tools: [defineTool({ name: "echo", risk: "write", parameters: { type: "object", properties: { s: { type: "string" } }, required: ["s"] }, handler: ({ s }) => s })],
  });
  assert.equal((await registry.call("nope", "{}")).ok, false);
  assert.match((await registry.call("echo", "{bad json")).error, /not valid JSON/);
  assert.match((await registry.call("echo", "{}")).error, /required/);
  assert.match((await registry.call("echo", { s: "hi" })).error, /denied by policy/);
  const allowed = new ToolRegistry({ tools: registry.list(), approve: async () => true });
  assert.equal((await allowed.call("echo", { s: "hi" })).result, "hi");
});

test("agent loop executes tool calls and returns final answer", async () => {
  const history = [];
  const tool = defineTool({
    name: "add",
    parameters: { type: "object", properties: { a: { type: "number" }, b: { type: "number" } }, required: ["a", "b"] },
    handler: ({ a, b }) => a + b,
  });
  const provider = createMockProvider([
    { content: null, toolCalls: [{ name: "add", args: { a: 2, b: 3 } }] },
    (req) => {
      const toolMsg = req.messages.at(-1);
      assert.equal(toolMsg.role, "tool");
      assert.equal(toolMsg.content, "5");
      return { content: "2 + 3 = 5" };
    },
  ]);
  const events = [];
  const result = await runAgent({
    provider,
    registry: new ToolRegistry({ tools: [tool] }),
    system: "You are a test agent.",
    user: "add 2 and 3",
    onEvent: (e) => events.push(e),
  });
  assert.equal(result.final, "2 + 3 = 5");
  assert.equal(result.steps, 2);
  assert.equal(result.stopped, "final");
  assert.ok(events.some((e) => e.type === "tool_end" && e.ok));
  assert.ok(result.usage.inputTokens > 0);
});

test("agent loop feeds tool errors back as observations", async () => {
  const provider = createMockProvider([
    { content: null, toolCalls: [{ name: "boom", args: {} }] },
    (req) => {
      assert.match(req.messages.at(-1).content, /exploded/);
      return { content: "failed gracefully" };
    },
  ]);
  const registry = new ToolRegistry({
    tools: [defineTool({ name: "boom", handler: () => { throw new Error("exploded"); } })],
  });
  const r = await runAgent({ provider, registry, system: "s", user: "u" });
  assert.equal(r.final, "failed gracefully");
});

test("agent loop stops at maxSteps and reports it", async () => {
  const tool = defineTool({ name: "noop", handler: () => "ok" });
  const provider = createMockProvider([{ content: null, toolCalls: [{ name: "noop", args: {} }] }]);
  const r = await runAgent({
    provider, registry: new ToolRegistry({ tools: [tool] }), system: "s", user: "u", maxSteps: 3,
  });
  assert.equal(r.stopped, "max_steps");
  assert.equal(r.steps, 3);
});

test("workspace tools confine writes and block unsafe commands", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "ems-ws-"));
  try {
    const tools = createWorkspaceTools(dir);
    const registry = new ToolRegistry({ tools, approve: async () => true });
    const w = await registry.call("write_file", { path: "hello.txt", content: "hi" });
    assert.equal(w.ok, true);
    assert.equal(await readFile(path.join(dir, "hello.txt"), "utf8"), "hi");
    assert.match((await registry.call("read_file", { path: "../escape.txt" })).error, /escapes workspace/);
    assert.match((await registry.call("run_command", { command: "node -e 'process.exit(0)' ; rm -rf /" })).error, /metacharacters|not allowed/);
    assert.match((await registry.call("run_command", { command: "curl http://example.com" })).error, /not allowed/);
    const r = await registry.call("run_command", { command: "node --version" });
    assert.equal(r.ok, true);
    assert.match(r.result.stdout, /^v\d+/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
