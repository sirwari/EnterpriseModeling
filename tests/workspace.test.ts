import { expect, it } from "vitest";
import { initialWorkspace, preview, approve, undo, routes } from "../src/workspace/state.ts";
import { workspaceContext, parseContext } from "../src/workspace/context.ts";
import { createWorkspaceAgent } from "../src/workspace/agent.ts";
import { createMockProvider } from "../src/harness/provider.ts";
import { createFinanceAgent } from "../src/modules/finance/agent.ts";
import { createProductionAgent } from "../src/modules/production/agent.ts";
import { simulateFlowLine, simulateJobShop } from "../src/model/optics/simulator.ts";
import { forecast } from "../src/modules/finance/scenario.ts";
import { asterTools } from "../src/aster/tools.ts";
import { buildSnapshot } from "../src/aster/snapshot.ts";

const resources = { aster: buildSnapshot(), models: ["cash-cycle"] };
const data = { flow: simulateFlowLine(), shop: simulateJobShop(), finance: forecast() };
const domains = {
  aster: () => asterTools(resources.aster),
  production: () => createProductionAgent().registry,
  finance: () => createFinanceAgent().registry,
};
const start = initialWorkspace();
const context = workspaceContext(start, data, resources, { count: 0, quarantined: 0 });
const monitor = { tool: "monitor", args: { name: "Output", id: "output", metrics: ["flow.oee", "finance.cash"] } };

it("drafts a batch without mutation, activates only the reviewed version and reverses the registry and layout", () => {
  const change = preview(start, [
    { tool: "appearance", args: { theme: "midnight", accent: "clay", density: "compact" } },
    { tool: "board", args: { panels: ["production", "indicators"] } }, monitor,
  ], resources);
  expect(start.registry.list()).toHaveLength(3);
  expect(() => approve({ ...start, route: "models" }, change)).toThrow(/changed/);
  const applied = approve(start, change);
  expect(applied.panels).toEqual(["production", "indicators", "monitors"]);
  expect(applied.registry.active("output")).toMatchObject({ agent: null, permissions: ["metrics.read"], dataScopes: ["production", "finance"] });
  expect(undo({ ...applied, route: "studio" }, change)).toEqual({ ...start, route: "studio" });
});

it("rejects malformed, unauthorized and stale data selections as a whole", () => {
  for (const bad of [
    { tool: "appearance", args: { css: "bad" } }, { tool: "board", args: { panels: ["production", "production"] } },
    { tool: "production", args: { line: "a", station: "alignment", availability: 0.9 } },
    { tool: "production", args: { line: "b", station: "alignment", servers: 0 } },
    { tool: "navigate", args: { route: "wiki", page: "governance/legacy" } },
    { tool: "navigate", args: { route: "models", model: "fake" } },
    { tool: "stations", args: { month: "2026-03", alternative: "dual" } },
    { tool: "forecast", args: { dsoDays: -1 } }, { tool: "monitor", args: { ...monitor.args, html: "<script>" } },
    monitor, { tool: "approve", args: {} }, null,
  ]) expect(() => preview(start, [monitor, bad], resources)).toThrow();
  expect(start.registry.list()).toHaveLength(3);
});

it("selects registered models, Aster cases, current wiki pages, metrics and validated forecast inputs", () => {
  const change = preview(start, [
    { tool: "navigate", args: { route: "models", model: "cash-cycle" } },
    { tool: "forecast", args: { dsoDays: 30 } },
    { tool: "close", args: { month: "2026-11", metric: "ebit", watch: "oee" } },
    { tool: "stations", args: { month: "2026-12", alternative: "inspection" } },
    { tool: "navigate", args: { route: "wiki", page: "cases/coating" } },
  ], resources);
  expect(change.next).toMatchObject({ route: "wiki", model: "cash-cycle", page: "cases/coating", params: { dsoDays: 30 },
    asterLine: "DR-03", month: "2026-11", metric: "ebit", alternative: "inspection" });
  expect(undo(approve(start, change), change)).toEqual(start);
});

it("shares proposal tools everywhere and limits domain reads by route", () => {
  for (const route of routes) {
    const { registry } = createWorkspaceAgent({ ...context, route }, domains, createMockProvider([]));
    expect(registry.has("propose_monitor")).toBe(true);
    expect(registry.has("propose_navigate")).toBe(true);
    expect(registry.has("cash_scenario")).toBe(["finance", "executive"].includes(route));
    expect(registry.has("read_aster")).toBe(["executive", "aster", "stations", "wiki"].includes(route));
    expect(registry.has("plant_summary")).toBe(["production", "executive"].includes(route));
    expect(registry.has("run_command")).toBe(false);
  }
  expect(() => parseContext({ ...context, files: ["private"] })).toThrow();
  expect(workspaceContext({ ...start, route: "ingestion" }, data, resources, { count: 2, quarantined: 1 }).visible)
    .toEqual(["Local files · 2", "Quarantined · 1"]);
});

it("runs scoped tools, preserves visible context and stages simulator-backed changes without parsing prose", async () => {
  const provider = createMockProvider([
    { toolCalls: [{ name: "propose_production", args: { line: "b", station: "alignment", servers: 3 } }] },
    { content: "Opening finance" },
  ]);
  const result = await createWorkspaceAgent(parseContext(context), domains, provider).run("Try three servers");
  expect(provider.calls[0].messages.at(-1)?.content).toContain("150465");
  expect(provider.calls[1].messages.at(-1)?.content).toContain('"completedUnits":203');
  const revision = preview(start, result.proposals, resources);
  expect(revision.next).toMatchObject({ line: "b", route: "production", scenario: { servers: 3 } });
  expect(revision.changes).toContain("203 orders");
  expect(start.scenario).toBeNull();
});

it("withholds partial drafts on failed or looped tools", async () => {
  for (const finish of [{ content: "done" }, { toolCalls: [{ name: "propose_navigate", args: { route: "models" } }] }]) {
    const provider = createMockProvider([{ toolCalls: [{ name: "propose_navigate", args: { route: "models" } },
      { name: "propose_board", args: { panels: [] } }] }, finish]);
    const result = await createWorkspaceAgent(context, domains, provider).run("Change board");
    expect(result.proposals).toEqual([]);
    expect(result.incomplete).toBe(true);
  }
});

it("reorders individual indicators and binds the displayed station and model results to context", () => {
  const change = preview(start, [{ tool: "indicators", args: { ids: ["margin", "fcf", "yield"] } }], resources);
  expect(change.next.indicators).toEqual(["margin", "fcf", "yield"]);
  expect(() => preview(start, [{ tool: "indicators", args: { ids: ["yield", "yield"] } }], resources)).toThrow();
  const production = preview(start, [{ tool: "production", args: { line: "b", station: "calibration", servers: 2 } }], resources);
  expect(workspaceContext(production.next, data, resources, { count: 0, quarantined: 0 }).entity).toContain("calibration");
  expect(undo(production.next, production)).toEqual(start);
});

it("keeps later Studio installations and valid feed pairs during undo", () => {
  const before = { ...start, feed: "2026-03" };
  const draft = preview(before, [monitor, { tool: "stations", args: { month: "2026-12", alternative: "recovery" } }], resources);
  const registry = draft.next.registry.fork();
  registry.propose({ ...registry.active("output"), id: "another" });
  const result = undo({ ...draft.next, alternative: "dual", registry }, draft);
  expect(result.feed).toEqual("2026-12");
  expect(result.alternative).toEqual("dual");
  expect(result.registry.list().map(e => e.manifest.id)).toContain("another");
  expect(() => result.registry.active("output")).toThrow();
  expect(draft.next.registry.active("output").id).toBe("output");
});

it("keeps a pinned comparison distinct from the reporting close in the dock", () => {
  const inspected = (selection: string) => parseContext(workspaceContext(start, data, resources,
    { count: 0, quarantined: 0 }, [], selection));
  expect(inspected("2026-03").entity).toBe("2026-12");
  expect(inspected("2026-03").visible.join(" ")).toContain("2026-03 Aalen vs plan EUR");
  expect(inspected("2026-03").visible.join(" ")).toContain("1044378.77");
  expect(inspected("2025-03")).toEqual(context);
  expect(inspected("2026-12")).toEqual(context);
});
