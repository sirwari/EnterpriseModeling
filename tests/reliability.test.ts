import { it, expect, vi } from "vitest";
import { Socket } from "node:net";
import { IncomingMessage, ServerResponse } from "node:http";
import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApi } from "../server/api.ts";
import { createMockProvider, createDeepSeekProvider } from "../src/harness/provider.ts";
import { compactHistory } from "../src/harness/history.ts";
import { runAgent } from "../src/harness/loop.ts";
import { defineTool, ToolRegistry } from "../src/harness/tools.ts";
import { createWorkspaceTools } from "../src/harness/workspace.ts";

it("keeps whole turns and places current instructions first", async () => {
  const history = compactHistory([
    { role: "tool", content: "orphan" }, { role: "user", content: "old" },
    { role: "assistant", content: "ok" }, { role: "user", content: "retained" },
  ], 2);
  expect(history).toHaveLength(1);
  const provider = createMockProvider([{ content: "ok" }]);
  await runAgent({ history, provider, system: "rules", user: "hello" });
  expect(provider.calls[0].messages.map(m => m.content)).toEqual(["rules", "retained", "hello"]);
});

it("never dispatches the tail of stopped batches", async () => {
  const handler = vi.fn(() => "x".repeat(200));
  const registry = new ToolRegistry({ maxToolChars: 80, tools: ["echo", "other"].map(name => defineTool({ name, handler })) });
  const provider = createMockProvider([{ toolCalls: [...Array(4).fill({ name: "echo" }), { name: "other" }] }]);
  const run = await runAgent({ registry, provider });
  expect(run.stopped).toBe("loop_detected");
  expect(handler).toHaveBeenCalledTimes(3);
  expect(run.messages.filter(m => m.role === "tool")).toHaveLength(5);
  for (const m of run.messages) expect(m.content?.length ?? 0).toBeLessThanOrEqual(80);
  expect((await runAgent({ registry, provider, maxTotalTokens: 10 })).stopped).toBe("token_budget");
  expect((await runAgent({ registry, provider, signal: AbortSignal.abort() })).steps).toBe(0);
  expect(handler).toHaveBeenCalledTimes(3);
});

it("checks cancellation after approval and validates tool outputs and inherited names", async () => {
  const controller = new AbortController();
  const handler = vi.fn(() => "bad");
  const tool = defineTool({ name: "test", returns: { type: "integer" }, handler });
  const registry = new ToolRegistry({ tools: [tool], approve: () => { controller.abort(); return true; } });
  expect(await registry.call("test", {}, { signal: controller.signal })).toMatchObject({ error: "aborted" });
  expect(await registry.call("test", { constructor: true })).toMatchObject({ ok: false });
  expect(handler).not.toHaveBeenCalled();
  expect(await registry.call("test", {})).toMatchObject({ error: expect.stringContaining("output") });
});

it("does not retry or echo permanent provider errors", async () => {
  const fetchImpl = vi.fn(async () => new Response("sensitive", { status: 401 }));
  const provider = createDeepSeekProvider({ apiKey: "test", fetchImpl });
  await expect(provider.chat({ messages: [] })).rejects.toThrow(/^DeepSeek HTTP 401$/);
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});

it("rejects workspace symlinks and unrestricted command arguments", async () => {
  const root = await mkdtemp(join(tmpdir(), "workspace-"));
  try {
    await symlink(tmpdir(), join(root, "link"));
    const registry = new ToolRegistry({ tools: createWorkspaceTools(root), approve: () => true });
    expect(await registry.call("write_file", { path: "link/child", content: "no" })).toMatchObject({ error: "symlink not allowed" });
    expect(await registry.call("run_command", { command: "cat ../file" })).toMatchObject({ ok: false });
  } finally { await rm(root, { recursive: true }); }
});

it("streams a scenario, restores its session after restart and records provider failures", async () => {
  const root = await mkdtemp(join(tmpdir(), "api-"));
  const provider = createMockProvider([
    { toolCalls: [{ name: "run_scenario", args: { line: "b", station: "calibration", servers: 2 } }] },
    { content: "compared" }, { content: "follow-up" }, () => { throw new Error("offline"); },
  ]);
  const start = async () => {
    const server = createApi(root, provider);
    const post = async (stream: boolean, sessionId?: string) => {
      const req = new IncomingMessage(new Socket());
      req.method = "POST";
      req.url = "/api/agent" + (stream ? "/stream" : "");
      req.headers["content-type"] = "application/json";
      req.push(Buffer.from(JSON.stringify({ message: "question", sessionId })));
      req.push(null);
      const res = new ServerResponse(req);
      let body = "";
      res.write = (chunk: string) => { body += chunk; return true; };
      res.end = (chunk?: unknown) => { body += chunk ?? ""; return res; };
      await server.listeners("request")[0](req, res);
      return new Response(body, { status: res.statusCode });
    };
    return { server, post };
  };
  let api = await start();
  try {
    expect((await api.post(false, "../escape")).status).toBe(400);
    const frames = (await (await api.post(true)).text()).split("\n").filter(x => x.startsWith("data: ")).map(x => JSON.parse(x.slice(6)));
    const done = frames.at(-1);
    expect(done).toMatchObject({ type: "done", scenario: { line: "b", servers: 2 }, steps: 2 });
    expect(frames.find(e => e.type === "tool_end").result).toBe("[omitted in stream]");
    api.server.close();
    api = await start();
    expect(await (await api.post(false, done.sessionId)).json()).toMatchObject({ reply: "follow-up" });
    expect(provider.calls[2].messages.at(-2)?.content).toBe("compared");
    expect(await (await api.post(true, done.sessionId)).text()).toContain('"type":"error"');
    const log = (name: string) => readFile(join(root, "data", name + ".jsonl"), "utf8");
    expect((await log("runs")).trim().split("\n").map(x => JSON.parse(x).stopped)).toEqual(["final", "final", "error"]);
    expect(await log("events")).toContain(done.runId);
    expect(await log("events")).not.toContain("calibration");
  } finally {
    api.server.close();
    await rm(root, { recursive: true });
  }
});

it("rejects ambiguous provider tool IDs and preserves truncated JSON as an observation", async () => {
  const call = { id: "same", function: { name: "echo", arguments: '{"key":' } };
  const make = (count: number) => createDeepSeekProvider({ apiKey: "test",
    fetchImpl: async () => Response.json({
      choices: [{ message: { content: null, tool_calls: Array(count).fill(call) }, finish_reason: "length" }],
    }),
  });
  await expect(make(2).chat({ messages: [] })).rejects.toThrow("invalid provider tool call");
  expect(await make(1).chat({ messages: [] })).toMatchObject({
    finishReason: "length", toolCalls: [{ id: "same", args: '{"key":' }],
  });
});

it("uses the reviewed arguments even if the caller changes its object during approval", async () => {
  const args = { text: "original" };
  const registry = new ToolRegistry({
    tools: [defineTool({ name: "save", risk: "write", parameters: { type: "object" }, handler: input => input })],
    approve: () => { args.text = "changed"; return true; },
  });
  expect(await registry.call("save", args)).toEqual({ ok: true, result: { text: "original" } });
});
