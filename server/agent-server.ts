// Local agent API for the studio: POST /api/agent { message } -> { reply, steps, usage }
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProductionAgent } from "../src/modules/production/agent.ts";
import { createFullRegistry } from "../src/models/loadGenerated.ts";

const PORT = Number(process.env.AGENT_PORT ?? 8791);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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

const server = createServer(async (req, res) => {
  const headers = { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
  if (req.method === "OPTIONS") { res.writeHead(204, headers); res.end(); return; }
  if (req.method === "GET" && req.url?.startsWith("/api/models")) {
    try { res.writeHead(200, headers); res.end(JSON.stringify(await listModels())); }
    catch (err) { res.writeHead(500, headers); res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) })); }
    return;
  }
  if (req.method !== "POST" || !req.url?.startsWith("/api/agent")) { res.writeHead(404, headers); res.end(JSON.stringify({ error: "not found" })); return; }
  try {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { message } = JSON.parse(body || "{}");
    if (typeof message !== "string" || !message.trim()) { res.writeHead(400, headers); res.end(JSON.stringify({ error: "message required" })); return; }
    const events: unknown[] = [];
    const r = await agent.run(message, { onEvent: (e) => events.push(e) });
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
    res.writeHead(200, headers);
    res.end(JSON.stringify({ reply: r.final, steps: r.steps, stopped: r.stopped, usage: r.usage, scenario, toolsUsed: events.filter((e: any) => e.type === "tool_end").map((e: any) => ({ name: e.name, ok: e.ok })) }));
  } catch (err) {
    res.writeHead(500, headers);
    res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) }));
  }
});

server.listen(PORT, "127.0.0.1", () => console.log("agent server on http://127.0.0.1:" + PORT));
