import { parseContext } from "../src/workspace/context.ts";
import { createWorkspaceAgent } from "../src/workspace/agent.ts";
import type { Command } from "../src/workspace/state.ts";
import { createAsterAgent } from "../src/aster/agent.ts";
import { createFinanceAgent } from "../src/modules/finance/agent.ts";
import { ModuleRegistry } from "../src/core/modules.ts";
import { createServer, type IncomingMessage } from "node:http";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createProductionAgent } from "../src/modules/production/agent.ts";
import { createFullRegistry } from "../src/models/loadGenerated.ts";
import type { ChatMessage, Provider } from "../src/harness/provider.ts";
import type { AgentEvent } from "../src/harness/loop.ts";
import { compactHistory } from "../src/harness/history.ts";

class RequestError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function parseRequest(req: IncomingMessage) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") throw new RequestError(415, "expected JSON");
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    if ((size += chunk.length) > 32768) throw new RequestError(413, "request too large");
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { throw new RequestError(400, "invalid JSON"); }
  if (typeof body?.message !== "string" || !body.message.trim()) throw new RequestError(400, "message required");
  const sessionId: unknown = body.sessionId ?? randomUUID();
  if (typeof sessionId !== "string" || !/^[a-zA-Z0-9-]{8,64}$/.test(sessionId)) throw new RequestError(400, "invalid session");
  const module: unknown = body.module ?? "production";
  if (module === "workspace") {
    try { return { message: body.message as string, sessionId, module, context: parseContext(body.context) }; }
    catch { throw new RequestError(400, "invalid workspace context"); }
  }
  if (module !== "production" && module !== "finance" && module !== "aster") throw new RequestError(400, "unknown module");
  return { message: body.message as string, sessionId, module };
}

async function loadHistory(file: string): Promise<ChatMessage[]> {
  const raw = await fs.readFile(file, "utf8").catch((err: NodeJS.ErrnoException) => {
    if (err.code !== "ENOENT") throw err;
  });
  return raw === undefined ? [] : compactHistory(JSON.parse(raw).history);
}

async function listModels(root: string) {
  const registry = await createFullRegistry(root);
  return { models: registry.list().map((model) => {
    const { spec } = model;
    try {
      return { spec, result: model.simulate(Object.fromEntries(spec.params.map(p => [p.name, p.default])), { steps: spec.horizon }), error: null };
    } catch (error) {
      return { spec, result: null, error: String(error) };
    }
  }) };
}

export function createApi(root: string, provider?: Provider) {
  const modules = new ModuleRegistry();
  const agents = { production: createProductionAgent(provider), finance: createFinanceAgent(provider) };
  let aster: ReturnType<typeof createAsterAgent> | undefined;
  const data = path.join(root, "data");
  const sessions = path.join(data, "sessions");
  const active = new Set<string>();
  let catalog: Awaited<ReturnType<typeof listModels>> | undefined;

  return createServer(async (req, res) => {
    const send = (status: number, value: unknown) => {
      res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
      res.end(JSON.stringify(value));
    };
    const stream = req.url === "/api/agent/stream";
    const frame = (value: unknown) => "data: " + JSON.stringify(value) + "\n\n";
    try {
      if (req.method === "GET" && req.url === "/api/models") {
        catalog ??= await listModels(root);
        return send(200, catalog);
      }
      if (req.method !== "POST" || (!stream && req.url !== "/api/agent")) return send(404, { error: "not found" });
      const { sessionId, message, module, context } = await parseRequest(req);
      const analyst = () => aster ??= createAsterAgent(provider);
      const agent = context ? createWorkspaceAgent(context, {
        aster: () => analyst().registry,
        production: () => agents.production.registry,
        finance: () => agents.finance.registry,
      }, provider) : module === "aster" ? analyst() : agents[modules.active(module).agent!];
      if (!agent) throw new RequestError(400, "no module agent");
      let workspace: { proposals: Command[]; incomplete: boolean } | undefined;
      const directory = module === "production" ? sessions : path.join(sessions, module);
      // Case-insensitive filesystems may alias session names.
      const lock = module + "/" + sessionId.toLowerCase();
      if (active.has(lock)) return send(409, { error: "session busy" });
      active.add(lock);
      const runId = randomUUID();
      const start = Date.now();
      const file = path.join(directory, sessionId + ".json");
      const controller = new AbortController();
      res.on("close", () => { if (!res.writableEnded) controller.abort(); });
      const toolsUsed: { name: string; ok: boolean }[] = [];
      const calls = new Map<string, string>();
      let scenario: unknown = null;
      let steps = 0;
      let stopped = "error";
      const usage = { inputTokens: 0, outputTokens: 0 };
      let pending = Promise.resolve();
      const emit = (event: AgentEvent) => {
        steps = event.step;
        if (event.type === "assistant" && event.usage) {
          usage.inputTokens += event.usage.inputTokens;
          usage.outputTokens += event.usage.outputTokens;
        }
        if (event.type === "tool_start") calls.set(event.id, event.args);
        if (event.type === "tool_end") {
          toolsUsed.push({ name: event.name, ok: event.ok });
          if (event.name === "run_scenario" && event.ok) {
            scenario = { ...JSON.parse(calls.get(event.id)!), result: event.result };
          }
        }
        // Keep prompts, arguments and raw tool outputs out of the receipt log.
        const receipt = { runId, step: steps, type: event.type, elapsedMs: Date.now() - start,
          ...("name" in event && { name: event.name, id: event.id }),
          ...("ok" in event && { ok: event.ok }), ...("usage" in event && { usage: event.usage }),
          ...("stopped" in event && { stopped: event.stopped }) };
        pending = pending.then(() => fs.appendFile(path.join(data, "events.jsonl"), JSON.stringify(receipt) + "\n"));
        void pending.catch(() => controller.abort());
        if (stream && !res.destroyed) res.write(frame(event.type === "tool_end" && event.ok ? { ...event, result: "[omitted in stream]" } : event));
      };
      let reply: string | null = null;
      try {
        await fs.mkdir(directory, { recursive: true });
        const history = await loadHistory(file);
        if (stream) {
          res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
          res.write(": connected\n\n");
        }
        const result = await agent.run(message, { history, onEvent: emit, signal: controller.signal });
        await pending;
        if ("proposals" in result && Array.isArray(result.proposals) && "incomplete" in result && typeof result.incomplete === "boolean") {
          workspace = { proposals: result.proposals, incomplete: result.incomplete };
        }
        if (result.stopped !== "aborted") {
          const tmp = file + "." + runId;
          await fs.writeFile(tmp, JSON.stringify({ updatedAt: new Date().toISOString(), history: compactHistory(result.messages) }));
          await fs.rename(tmp, file);
        }
        stopped = result.stopped;
        reply = result.final;
      } finally {
        active.delete(lock);
        await pending.catch(() => {});
        const trace = { ts: new Date().toISOString(), runId, sessionId, module,
          durationMs: Date.now() - start, message: message.slice(0, 200), steps, stopped, usage, toolsUsed };
        await fs.appendFile(path.join(data, "runs.jsonl"), JSON.stringify(trace) + "\n");
      }
      const envelope = { runId, sessionId, steps, usage, toolsUsed, stopped, reply, scenario, ...workspace };
      if (stream) res.end(frame({ type: "done", ...envelope }));
      else send(200, envelope);
    } catch (error) {
      if (res.writableEnded || res.destroyed) return;
      const failure = { type: "error", error: error instanceof Error ? error.message : "agent failed" };
      if (res.headersSent) res.end(frame(failure));
      else send(error instanceof RequestError ? error.status : 500, failure);
    }
  });
}
