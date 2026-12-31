// Local agent API for the studio: POST /api/agent { message } -> { reply, steps, usage }
import { createServer } from "node:http";
import { createProductionAgent } from "../src/modules/production/agent.ts";

const PORT = Number(process.env.AGENT_PORT ?? 8791);
const agent = createProductionAgent();

const server = createServer(async (req, res) => {
  const headers = { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
  if (req.method === "OPTIONS") { res.writeHead(204, headers); res.end(); return; }
  if (req.method !== "POST" || !req.url?.startsWith("/api/agent")) { res.writeHead(404, headers); res.end(JSON.stringify({ error: "not found" })); return; }
  try {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { message } = JSON.parse(body || "{}");
    if (typeof message !== "string" || !message.trim()) { res.writeHead(400, headers); res.end(JSON.stringify({ error: "message required" })); return; }
    const events: unknown[] = [];
    const r = await agent.run(message, { onEvent: (e) => events.push(e) });
    res.writeHead(200, headers);
    res.end(JSON.stringify({ reply: r.final, steps: r.steps, stopped: r.stopped, usage: r.usage, toolsUsed: events.filter((e: any) => e.type === "tool_end").map((e: any) => ({ name: e.name, ok: e.ok })) }));
  } catch (err) {
    res.writeHead(500, headers);
    res.end(JSON.stringify({ error: String((err as Error)?.message ?? err) }));
  }
});

server.listen(PORT, "127.0.0.1", () => console.log("agent server on http://127.0.0.1:" + PORT));
