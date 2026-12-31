// Local agent API for the studio.
//   POST /api/agent         { message, sessionId? }        -> JSON { reply, steps, usage, scenario, sessionId, toolsUsed }
//   POST /api/agent/stream  { message, sessionId? }        -> text/event-stream of AgentEvents + final "done" envelope
//   GET  /api/models                                       -> model registry + default run results
import { createServer, type ServerResponse } from "node:http";
import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProductionAgent } from "../src/modules/production/agent.ts";
import { createFullRegistry } from "../src/models/loadGenerated.ts";
import type { ChatMessage } from "../src/harness/provider.ts";
import type { AgentEvent } from "../src/harness/loop.ts";

const PORT = Number(process.env.AGENT_PORT ?? 8791);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SESSION_DIR = path.join(ROOT, "data", "sessions");
const RUN_LOG = path.join(ROOT, "data", "runs.jsonl");
const MAX_HISTORY = 30;

const agent = createProductionAgent();
let modelsCache: unknown = null;

async function listModels() {
  if (modelsCache) return modelsCache;
  const registry = await createFullRegistry(ROOT);
  const models = registry.list().map((m) => {
    let result: unknown = null;
    let error: string | null = null;
    try {
      const defaults: Record<string, unknown> = {};
      for (const p of m.spec.params) defaults[p.name] = p.default;
      result = m.simulate(defaults, { steps: m.spec.horizon });
    } catch (e) { error = String((e as Error)?.message ?? e); }
    return { spec: m.spec, result, error };
  });
  modelsCache = { models };
  return modelsCache;
}

// ---- session store (in-memory + JSON files) ----
const sessions = new Map<string, ChatMessage[]>();

async function loadSession(id: string): Promise<ChatMessage[]> {
  const cached = sessions.get(id);
  if (cached) return cached;
  try {
    const raw = await fs.readFile(path.join(SESSION_DIR, id + ".json"), "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.history)) { sessions.set(id, parsed.history); return parsed.history; }
  } catch { /* new session */ }
  return [];
}

async function saveSession(id: string, history: ChatMessage[]) {
  const trimmed = history.slice(-MAX_HISTORY);
  sessions.set(id, trimmed);
  await fs.mkdir(SESSION_DIR, { recursive: true });
  await fs.writeFile(path.join(SESSION_DIR, id + ".json"), JSON.stringify({ updatedAt: new Date().toISOString(), history: trimmed }, null, 1), "utf8");
}

async function logRun(entry: Record<string, unknown>) {
  await fs.mkdir(path.dirname(RUN_LOG), { recursive: true });
  await fs.appendFile(RUN_LOG, JSON.stringify(entry) + "\n", "utf8");
}

function extractScenario(events: AgentEvent[]) {
  const starts = new Map<string, any>();
  let scenario: any = null;
  for (const e of events as any[]) {
    if (e.type === "tool_start") starts.set(e.id, e);
    if (e.type === "tool_end" && e.name === "run_scenario" && e.ok) {
      let args: any = {};
      try { args = JSON.parse(starts.get(e.id)?.args ?? "{}"); } catch {}
      scenario = { ...args, result: e.result };
    }
  }
  return scenario;
}

const server = createServer(async (req, res) => {
  const headers: Record<string, string> = { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
  if (req.method === "OPTIONS") { res.writeHead(204, headers); res.end(); return; }

  if (req.method === "GET" && req.url?.startsWith("/api/models")) {
    try { res.writeHead(200, headers); res.end(JSON.stringify(await listModels())); }
    catch (err) { res.writeHead(500, headers); res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) })); }
    return;
  }

  const isStream = req.method === "POST" && !!req.url?.startsWith("/api/agent/stream");
  const isAgent = req.method === "POST" && !!req.url?.startsWith("/api/agent");
  if (!isAgent) { res.writeHead(404, headers); res.end(JSON.stringify({ error: "not found" })); return; }

  try {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { message, sessionId: incomingId } = JSON.parse(body || "{}");
    if (typeof message !== "string" || !message.trim()) { res.writeHead(400, headers); res.end(JSON.stringify({ error: "message required" })); return; }
    const sessionId = typeof incomingId === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(incomingId) ? incomingId : randomUUID();
    const history = await loadSession(sessionId);

    const events: AgentEvent[] = [];
    const t0 = Date.now();
    let streamOpen = false;
    const emit = (e: AgentEvent) => {
      events.push(e);
      if (isStream && streamOpen) {
        const payload = e.type === "tool_end" && typeof (e as any).result === "object" ? { ...e, result: "[omitted in stream]" } : e;
        try { res.write("data: " + JSON.stringify(payload) + "\n\n"); } catch { /* client gone */ }
      }
    };

    if (isStream) {
      res.writeHead(200, { ...headers, "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
      streamOpen = true;
      res.write(": connected\n\n");
    }

    const r = await agent.run(message, { onEvent: emit, history, maxSteps: 8 });
    const scenario = extractScenario(events);
    const toolsUsed = events.filter((e: any) => e.type === "tool_end").map((e: any) => ({ name: e.name, ok: e.ok }));
    const newHistory = r.messages.filter((m) => m.role !== "system");
    await saveSession(sessionId, newHistory);
    const envelope = { reply: r.final, steps: r.steps, stopped: r.stopped, usage: r.usage, scenario, toolsUsed, sessionId };
    await logRun({ ts: new Date().toISOString(), sessionId, module: "production", durationMs: Date.now() - t0, message: message.slice(0, 200), steps: r.steps, stopped: r.stopped, usage: r.usage, toolsUsed });

    if (isStream) {
      res.write("data: " + JSON.stringify({ type: "done", ...envelope }) + "\n\n");
      res.end();
    } else {
      res.writeHead(200, headers);
      res.end(JSON.stringify(envelope));
    }
  } catch (err) {
    if (!res.headersSent) res.writeHead(500, headers);
    try { res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) })); } catch { /* ignore */ }
  }
});

server.listen(PORT, "127.0.0.1", () => console.log("agent server on http://127.0.0.1:" + PORT));
