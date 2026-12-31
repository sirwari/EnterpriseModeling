import { monthlyClose } from "./close.ts";
import type { ModelResult, ModelSpec } from "../models/types.ts";
import { metricRows, type Snapshot } from "../core/metrics.ts";
import { validateSchema } from "../harness/schema.ts";
import { choice, commands, indicators, object, panels, routes, text, type Resources, type Workspace } from "./state.ts";

export function workspaceContext(w: Workspace, data: Snapshot, resources: Resources, queue: { count: number; quarantined: number },
  cards: { spec: ModelSpec; result: ModelResult | null }[] = [], inspectedMonth?: string) {
  const { route, line, month, page, asterLine, feed, alternative, model } = w;
  const { aster } = resources;
  const visible: string[] = [];
  const board = route === "executive";
  const add = (label: string, value: string | number) => visible.push(label + " · " + value);
  let entity = "";
  if ((board && (w.panels.includes("indicators") || w.panels.includes("performance"))) || route === "aster") {
    entity = month;
    if (aster) {
      const ids: string[] = board ? (w.panels.includes("indicators") ? [...w.indicators] : []) : ["output", "revenue", "oee", "ebit", w.metric];
      if (board && w.panels.includes("performance")) {
        ids.push("revenue");
        const close = monthlyClose(aster, month);
        add("Group revenue plan / variance EUR", close.plan + " / " + close.variance);
        if (inspectedMonth && inspectedMonth !== month && aster.months.filter(m => m <= month).slice(-12).includes(inspectedMonth)) {
          const inspected = monthlyClose(aster, inspectedMonth);
          add("Chart inspection " + inspectedMonth + " actual / plan EUR", inspected.actual + " / " + inspected.plan);
          for (const p of inspected.plants) add(inspectedMonth + " " + p.name + " vs plan EUR", p.variance);
        }
        for (const f of aster.feeds.filter(f => f.period === month && ["baseline", "recovery"].includes(f.id))) {
          add("Station feed " + f.id + " output / EBIT EUR", f.good + " / " + f.ebit);
        }
      }
      for (const m of aster.metrics.filter(m => ids.includes(m.id))) {
        add("Aster " + m.id + " " + (m.unit === "%" ? "fraction" : m.unit), m.values[month]);
      }
      if (!board || w.panels.includes("performance")) {
        for (const p of aster.plants.filter(p => p.period === month)) add(p.name + " sales / plan EUR", p.revenue + " / " + p.plan);
      }
      if (!board) add("Metric / Forma watch", w.metric + " / " + w.watch);
    } else visible.push("Aster unavailable");
  }
  if (route === "stations") {
    entity = [feed, alternative, asterLine].join(" ");
    const selected = aster?.feeds.find(f => f.period === feed && f.id === alternative);
    if (selected) {
      add("Group good units", selected.good);
      add("Group EBIT EUR", selected.ebit);
      for (const s of selected.stations.filter(s => s.line === asterLine)) add(s.station + " units/h", s.rate);
    }
  }
  if (route === "wiki") {
    entity = page;
    add("Page status", aster?.wiki.concepts.find(c => c.id === page)?.status ?? "unavailable");
  }
  if (route === "production" || board && w.panels.includes("production")) {
    if (!board) {
      const draft = w.controls[line];
      entity = "Nordlicht line " + line + " · " + draft.station;
      add("Control setting", draft.value + (line === "a" ? "% availability" : " servers"));
      for (const s of line === "a" ? data.flow.stations : data.shop.stations) {
        if ("oee" in s) add(s.id + " OEE fraction", s.oee);
        else add(s.id + " utilization / mean queue", s.utilization + " / " + s.queueAvg);
      }
    }
    const { flow, shop } = data;
    add("A good units / constraint", flow.goodUnits + " / " + flow.bottleneck);
    add("B orders / WIP / mean cycle min", shop.completedUnits + " / " + shop.wip + " / " + shop.avgCycleMin);
    add("Nordlicht scenario", w.scenario ? JSON.stringify(w.scenario) : "baseline");
  }
  if (route === "finance" || board && w.panels.includes("forecast")) {
    if (!board) entity = "cash-cycle";
    add("Independent cash assumptions", JSON.stringify(w.params));
    if (!board) for (const row of metricRows(w.registry.active("finance").metrics, data)) add(row.name + " M24 EUR", row.value);
    add("Ending cash EUR", data.finance.series.cash.at(-1)!);
  }
  if (route === "ingestion") {
    add("Local files", queue.count);
    add("Quarantined", queue.quarantined);
  }
  if (route === "models") {
    entity = model || "all";
    for (const { spec, result } of cards) {
      if (!result) continue;
      for (const [name, value] of Object.entries(result.summary)) {
        if (typeof value === "number") add(spec.id + " " + name.slice(0, 64), value);
      }
    }
  }
  if (route === "studio" || board && w.panels.includes("monitors")) {
    for (const { manifest, status, bundled } of w.registry.list()) {
      if (bundled) continue;
      add("Monitor " + manifest.id, status);
      if (status === "active") for (const r of metricRows(manifest.metrics, data)) add(r.name + " " + r.unit, r.value);
    }
  }
  return {
    route, entity, theme: w.theme, accent: w.accent, density: w.density, panels: w.panels, indicators: w.indicators,
    models: resources.models.slice(0, 40), visible: visible.slice(0, 40),
  };
}
export type WorkspaceContext = ReturnType<typeof workspaceContext>;
const properties = {
  route: choice(routes), entity: { type: "string" as const, maxLength: 128 },
  ...commands.appearance[1].properties,
  panels: { type: "array" as const, items: choice(panels), maxItems: panels.length },
  indicators: { type: "array" as const, items: choice(Object.keys(indicators)), maxItems: 4 },
  models: { type: "array" as const, items: text, maxItems: 40 },
  visible: { type: "array" as const, items: { type: "string" as const, maxLength: 256 }, maxItems: 40 },
};
export function parseContext(value: unknown): WorkspaceContext {
  const issues = validateSchema(object(properties, Object.keys(properties)), value);
  if (issues.length) throw new Error("Invalid workspace context");
  return value as WorkspaceContext;
}
