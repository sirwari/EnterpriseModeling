import { mkdtemp, rm } from "node:fs/promises";
import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { createApi } from "../server/api.ts";
import App from "../src/app/App.tsx";
import { AgentPanel, localActions } from "../src/app/AgentPanel.tsx";
import { Overview } from "../src/app/Overview.tsx";
import { buildSnapshot } from "../src/aster/snapshot.ts";
import { createMockProvider } from "../src/harness/provider.ts";
import { simulateFlowLine, simulateJobShop } from "../src/model/optics/simulator.ts";
import { forecast } from "../src/modules/finance/scenario.ts";
import { workspaceContext } from "../src/workspace/context.ts";
import { approve, initialWorkspace, preview, routes } from "../src/workspace/state.ts";
import { streamWorkspace } from "../src/workspace/stream.ts";

const resources = { aster: buildSnapshot(), models: ["cash-cycle"] };
const data = { flow: simulateFlowLine(), shop: simulateJobShop(), finance: forecast() };
const state = initialWorkspace();
const context = workspaceContext(state, data, resources, { count: 0, quarantined: 0 });
const noop = () => {};

it("shows a keyboard launcher and renders the same dock on every route with offline actions", () => {
  const root = renderToStaticMarkup(createElement(App));
  expect(root).toContain('aria-controls="agent"');
  expect(root).toContain('aria-keyshortcuts="Meta+k Control+k"');
  for (const route of routes) {
    const markup = renderToStaticMarkup(createElement(AgentPanel, { open: true, context: { ...context, route },
      close: noop, commit: noop, state: { ...state, route }, resources }));
    expect(markup).toContain('aria-label="Agent request"');
    expect(markup).toContain("Local actions");
    expect(markup).toContain("Run with harness");
    expect(markup).not.toContain("Approve changes");
    expect(markup).toContain(">" + route + "</span>");
  }
  for (const [, action] of localActions(state)) expect(preview(state, [action], resources).changes.length).toBeGreaterThan(0);
});

it("renders monthly comparisons, coherent unit labels, drill-downs and an early history state", () => {
  const board = (month: string) => renderToStaticMarkup(createElement(Overview, {
    data, baseline: data, inspection: { select: noop }, state: { ...state, month }, aster: resources.aster, change: noop,
  }));
  const december = board("2026-12");
  for (const label of ["€49.51M", "150,465", "−2.3 pp", "December 2026 revenue", "Review recovery", "+5,117", "50,776"]) {
    expect(december.includes(label), label).toBe(true);
  }
  const first = board("2025-01");
  expect(first).toContain("First close");
  expect(first).not.toMatch(/NaN|Infinity|Review recovery/);
});

it("streams a real API turn through a mock provider and continues its session on a new view", async () => {
  const root = await mkdtemp(join(tmpdir(), "workspace-session-"));
  const provider = createMockProvider([
    { toolCalls: [{ name: "propose_appearance", args: { theme: "midnight" } },
      { name: "propose_navigate", args: { route: "finance" } }] },
    { content: "Review this proposal" }, { content: "Follow-up" },
  ]);
  const api = createApi(root, provider);
  // Feed the real SSE parser fragmented bytes, without opening a listening socket.
  const send: typeof fetch = async (url, init) => {
    const req = new IncomingMessage(new Socket());
    req.method = init?.method;
    req.url = String(url);
    req.headers["content-type"] = "application/json";
    req.push(Buffer.from(String(init?.body)));
    req.push(null);
    const res = new ServerResponse(req);
    const head = vi.spyOn(res, "writeHead");
    let body = "";
    res.write = (chunk: string) => { body += chunk; return true; };
    res.end = (chunk?: unknown) => { body += chunk ?? ""; return res; };
    await api.listeners("request")[0](req, res);
    const headers = head.mock.calls[0][1] as Record<string, string>;
    return new Response(new ReadableStream({
      start(controller) {
        const bytes = new TextEncoder().encode(body);
        for (let i = 0; i < bytes.length; i += 23) controller.enqueue(bytes.slice(i, i + 23));
        controller.close();
      },
    }), { status: res.statusCode, headers });
  };
  try {
    const log: string[] = [];
    const signal = new AbortController().signal;
    const result = await streamWorkspace({ context, message: "Dark finance" }, signal, line => log.push(line), send);
    expect(log).toContain("✓ propose_appearance");
    expect(result.proposals).toHaveLength(2);
    const revision = preview(state, result.proposals, resources);
    expect(state.theme).toBe("paper");
    const next = approve(state, revision);
    expect(next.theme).toBe("midnight");
    const nextContext = workspaceContext(next, data, resources, { count: 0, quarantined: 0 });
    const second = await streamWorkspace({ context: nextContext, message: "What do I see?", sessionId: result.sessionId }, signal, noop, send);
    expect(second.sessionId).toBe(result.sessionId);
    expect(second.proposals).toEqual([]);
    expect(provider.calls.at(-1)?.messages.at(-2)?.content).toContain("Review this proposal");
    expect(provider.calls.at(-1)?.messages.at(-1)?.content).toContain('"route":"finance"');
    const invalid = await send("/api/agent", { method: "POST", body: JSON.stringify({ message: "test", module: "workspace", context: { ...context, raw: "file" } }) });
    expect(invalid.status).toBe(400);
  } finally { api.close(); await rm(root, { recursive: true }); }
});

it("fails closed on offline, conflict and interrupted streams", async () => {
  const request = (response: Response) => streamWorkspace({ context, message: "Try it" }, new AbortController().signal, noop, async () => response);
  await expect(request(new Response(null, { status: 503 }))).rejects.toThrow("unavailable");
  await expect(request(new Response(null, { status: 409 }))).rejects.toThrow("busy");
  const truncated = 'data: {"type":"tool_start","name":"propose_navigate"}\n\n';
  await expect(request(new Response(truncated, { headers: { "content-type": "text/event-stream" } }))).rejects.toThrow("interrupted");
});

it("keeps a single board brief and chart tab stop when panels move or disappear", () => {
  const render = (panels: typeof state.panels) => renderToStaticMarkup(createElement(Overview, {
    data, baseline: data, inspection: { select: noop }, state: { ...state, panels }, aster: resources.aster, change: noop,
  }));
  for (const panels of [state.panels, [...state.panels].reverse(), ["performance"] as const]) {
    const html = render([...panels]);
    expect(html.match(/Monthly revenue close/g)).toHaveLength(1);
    expect(html.match(/class="point"/g)).toHaveLength(12);
    expect(html.match(/class="point"[^>]+tabindex="0"/gi)).toHaveLength(1);
    expect(html).toContain('aria-label="Inspect month"');
    expect(html).toContain("€1.04M");
    expect(html).toContain("−€13.95K");
  }
  expect(render(["indicators"])).not.toContain("Monthly revenue close");
  expect(render(["production"])).not.toContain("Aster Optics");
});
