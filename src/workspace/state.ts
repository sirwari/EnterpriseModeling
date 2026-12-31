import { ModuleRegistry } from "../core/modules.ts";
import { metric, metrics } from "../core/metrics.ts";
import { type JsonSchema, validateSchema } from "../harness/schema.ts";
import { GLASSES_LINE, MICROSCOPE_LINE } from "../model/optics/simulator.ts";
import { compareProduction, type Scenario } from "../modules/production/scenario.ts";
import { compareCash } from "../modules/finance/scenario.ts";
import { cashCycleModel } from "../../models/cash-cycle/model.ts";
import type { Snapshot } from "../aster/snapshot.ts";

export const routes = ["executive", "aster", "stations", "wiki", "production", "finance", "models", "ingestion", "studio"] as const;
export type Route = typeof routes[number];
export const panels = ["indicators", "performance", "production", "forecast", "monitors"] as const;
export type Panel = typeof panels[number];
const themes = ["paper", "midnight"] as const;
const accents = ["crimson", "indigo", "clay"] as const;
const densities = ["comfortable", "compact"] as const;
const defaultValue = (key: string) => Number(cashCycleModel.spec.params.find(p => p.name === key)!.default);
export const financeDefaults = { dsoDays: defaultValue("dsoDays"), growthRate: defaultValue("growthRate") };

export const indicators = {
  revenue: "Revenue", ebit: "Operating profit · EBIT", output: "Good units", oee: "Fleet OEE",
  fcf: "Free cash flow", margin: "EBIT margin", yield: "Final yield", shipped: "Shipped units",
};
type Indicator = keyof typeof indicators;
export interface Workspace {
  route: Route;
  theme: typeof themes[number];
  accent: typeof accents[number];
  density: typeof densities[number];
  panels: Panel[];
  indicators: Indicator[];
  controls: Record<"a" | "b", { station: string; value: number }>;
  line: "a" | "b";
  scenario: Scenario | null;
  params: typeof financeDefaults;
  month: string;
  metric: string;
  watch: string;
  feed: string;
  alternative: string;
  asterLine: string;
  page: string;
  model: string;
  registry: ModuleRegistry;
}

export function initialWorkspace(): Workspace {
  return {
    route: "executive", theme: "paper", accent: "crimson", density: "comfortable",
    panels: ["indicators", "performance", "production", "forecast"],
    indicators: ["revenue", "ebit", "output", "oee"],
    controls: { a: { station: "coating", value: 90 }, b: { station: "alignment", value: 3 } },
    line: "a", scenario: null, params: financeDefaults, month: "2026-12", metric: "oee", watch: "margin",
    feed: "2026-12", alternative: "baseline", asterLine: "AA-02", page: "briefs/2026-12",
    model: "", registry: new ModuleRegistry(),
  };
}

export const choice = (values: readonly string[]): JsonSchema => ({ type: "string", enum: [...values] });
export const text: JsonSchema = { type: "string", minLength: 1, maxLength: 64 };
export const object = (properties: Record<string, JsonSchema>, required: string[] = []): JsonSchema =>
  ({ type: "object", properties, additionalProperties: false, required });
const stationIds = [...GLASSES_LINE.stations, ...MICROSCOPE_LINE.stations].map(s => s.id);

export const commands = {
  navigate: ["Open a view. For wiki supply a current concept ID as page. For models use an available model ID or omit for all. Line applies only to production.",
    object({ route: choice(routes), page: text, model: text, line: choice(["a", "b"]) }, ["route"])],
  appearance: ["Set one or more design tokens across the whole studio.",
    object({ theme: choice(themes), accent: choice(accents), density: choice(densities) })],
  board: ["Set the complete ordered list of executive panels. Include each desired panel once. Opens the overview.",
    object({ panels: { type: "array", items: choice(panels), minItems: 1, maxItems: panels.length } }, ["panels"])],
  indicators: ["Set one to four ordered Aster KPI cards on the board.",
    object({ ids: { type: "array", items: choice(Object.keys(indicators)), minItems: 1, maxItems: 4 } }, ["ids"])],
  production: ["Open Nordlicht production and replace the active scenario. For a use availability as fraction, b use integer servers. Send reset alone to clear.",
    object({ line: choice(["a", "b"]), station: choice(stationIds), availability: { type: "number", minimum: 0, maximum: 1 },
      servers: { type: "integer", minimum: 1, maximum: 10 }, reset: { type: "boolean" } })],
  forecast: ["Open Finance and update independent cash assumptions. Growth is monthly in fractions. Send reset alone to clear.",
    object({ dsoDays: { type: "integer", minimum: 0, maximum: 120 }, growthRate: { type: "number", minimum: -0.05, maximum: 0.05 }, reset: { type: "boolean" } })],
  close: ["Select Aster reporting month (YYYY-MM) and optional metric and watch IDs. Use executive for the board.",
    object({ month: text, metric: text, watch: text, route: choice(["aster", "executive"]) }, ["month"])],
  stations: ["Show an Aster 2026 station feed (YYYY-MM). Alternatives only in December. Line is e.g. AA-02.",
    object({ month: text, line: text, alternative: choice(["baseline", "dual", "recovery", "extended", "inspection", "polish"]) }, ["month"])],
  monitor: ["Generate a read-only monitor from exact metric IDs, activate in Tool studio and pin to overview. Use a unique kebab-case ID.",
    object({ id: text, name: text, metrics: { type: "array", items: choice(metrics.map(m => m.id)), minItems: 1, maxItems: metrics.length } }, ["id", "name", "metrics"])],
} satisfies Record<string, [string, JsonSchema]>;

export type Command = { tool: keyof typeof commands; args: Record<string, unknown> };
export interface Resources { aster?: Snapshot; models: string[] }

export function checkCommand(input: unknown): Command {
  const shape = object({ tool: choice(Object.keys(commands)), args: { type: "object" } }, ["tool", "args"]);
  if (validateSchema(shape, input).length) throw new Error("Unrecognized workspace action");
  const { tool, args } = input as Command;
  const issues = validateSchema(commands[tool][1], args);
  if (issues.length) throw new Error(issues.join(", "));
  if (!Object.keys(args).length) throw new Error("Choose at least one setting");
  if ("reset" in args && (args.reset !== true || Object.keys(args).length !== 1)) throw new Error("Send reset alone");
  if (tool === "production" && !args.reset && (!args.line || !args.station ||
    (args.line === "a" ? args.availability === undefined || args.servers !== undefined : args.servers === undefined || args.availability !== undefined))) {
    throw new Error("Specify a station with availability for A or servers for B");
  }
  if (tool === "indicators" && new Set(args.ids as string[]).size !== (args.ids as string[]).length) throw new Error("Duplicate KPI");
  if (tool === "board" && new Set(args.panels as Panel[]).size !== (args.panels as Panel[]).length) throw new Error("Duplicate panel");
  if (tool === "navigate" && (args.line && args.route !== "production" || args.page && args.route !== "wiki" || args.model && args.route !== "models")) {
    throw new Error("Selection does not match route");
  }
  return structuredClone(input) as Command;
}

function manifest(args: Record<string, unknown>) {
  const contracts = (args.metrics as string[]).map(metric);
  return { schema: "module/1", id: args.id, name: args.name, version: "1.0.0", ui: "monitor", agent: null,
    permissions: ["metrics.read"], metrics: args.metrics, models: [...new Set(contracts.map(m => m.source))],
    dataScopes: [...new Set(contracts.map(m => m.scope))] };
}

export function stationSelection(data: Snapshot, period: string, alternative: string, line?: string) {
  const feed = data.feeds.find(f => f.period === period && f.id === alternative);
  const base = data.feeds.find(f => f.period === period && f.id === "baseline");
  if (!feed || !base) throw new Error("Unknown station feed for that period");
  const changed = feed.stations.find(s => {
    const b = base.stations.find(b => b.station === s.station)!;
    return s.availability !== b.availability || s.performance !== b.performance;
  });
  const asterLine = line ?? changed?.line ?? "AA-02";
  if (!feed.outcomes.some(o => o.line === asterLine)) throw new Error("Unknown Aster line");
  return { feed: period, alternative, asterLine };
}

const labels: Record<keyof Workspace, string> = {
  route: "View", theme: "Theme", density: "Spacing", accent: "Accent", panels: "Board order", indicators: "Key indicators",
  line: "Nordlicht line", controls: "Station inputs", scenario: "Production", params: "Cash assumptions",
  month: "Reporting month", metric: "Group metric", watch: "Baseline watch", feed: "Feed period", alternative: "Station case",
  asterLine: "Aster line", page: "Wiki page", model: "Model", registry: "Monitors",
};

function setting(w: Workspace, key: keyof Workspace) {
  const format = (v: number) => Number((v * 100).toFixed(6)) + "%";
  switch (key) {
    case "params": return w.params.dsoDays + " days, " + format(w.params.growthRate) + " monthly growth";
    case "scenario": {
      const s = w.scenario;
      if (!s) return "baseline";
      return s.station + (s.line === "a" ? " at " + format(s.availability) : " with " + s.servers + " servers");
    }
    case "controls": return Object.values(w.controls).map(c => c.station + " " + c.value).join(", ");
    case "indicators": return w.indicators.map(id => indicators[id]).join(", ");
    case "panels": return w.panels.join(", ");
    case "line": return w.line.toUpperCase();
    default: return String(w[key] || "all");
  }
}

export function preview(before: Workspace, inputs: unknown, resources: Resources) {
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > 8) throw new Error("Expected 1–8 workspace actions");
  const next = { ...before };
  const notes: string[] = [];
  const outcomes = new Map<string, string>();
  const installed: string[] = [];
  const { aster } = resources;
  for (const input of inputs) {
    const { tool, args } = checkCommand(input);
    switch (tool) {
      case "navigate": {
        next.route = args.route as Route;
        if (args.line) next.line = args.line as Workspace["line"];
        if (next.route === "models") {
          if (args.model && !resources.models.includes(String(args.model))) throw new Error("Model unavailable");
          next.model = String(args.model ?? "");
        }
        if (args.page) {
          if (!aster?.wiki.concepts.some(p => p.id === args.page && p.status === "current")) throw new Error("Unknown or non-current page");
          next.page = String(args.page);
        }
        break;
      }
      case "appearance": Object.assign(next, args); break;
      case "board":
        next.panels = args.panels as Panel[];
        next.route = "executive";
        break;
      case "indicators":
        if (!aster) throw new Error("Load Aster first");
        next.indicators = args.ids as Indicator[];
        if (!next.panels.includes("indicators")) next.panels = ["indicators", ...next.panels];
        next.route = "executive";
        break;
      case "production": {
        next.scenario = args.reset ? null : args as Scenario;
        next.route = "production";
        outcomes.delete(tool);
        if (next.scenario) {
          next.line = next.scenario.line;
          const result = compareProduction(next.scenario);
          const value = next.scenario.line === "a" ? Number((next.scenario.availability * 100).toFixed(6)) : next.scenario.servers;
          next.controls = { ...next.controls, [next.line]: { station: next.scenario.station, value } };
          outcomes.set(tool, "goodUnits" in result.scenario ? result.scenario.goodUnits + " good units" : result.scenario.completedUnits + " orders");
        }
        break;
      }
      case "forecast": {
        next.route = "finance";
        next.params = args.reset ? financeDefaults : { ...next.params, ...args };
        outcomes.set(tool, "Month 24 cash €" + Math.round(Number(compareCash(next.params).scenario.endingCash)).toLocaleString("en-US"));
        break;
      }
      case "close":
        if (!aster?.months.includes(String(args.month)) || args.metric && !aster.metrics.some(m => m.id === args.metric)
          || args.watch && !aster.tools.some(t => t.metric === args.watch)) throw new Error("Unavailable month, metric or watch");
        next.month = String(args.month);
        next.metric = String(args.metric ?? next.metric);
        next.watch = String(args.watch ?? next.watch);
        next.route = args.route === "executive" ? "executive" : "aster";
        break;
      case "stations":
        if (!aster) throw new Error("Load Aster first");
        Object.assign(next, stationSelection(aster, String(args.month), String(args.alternative ?? "baseline"), args.line as string | undefined));
        next.route = "stations";
        outcomes.set(tool, aster.feeds.find(f => f.period === next.feed && f.id === next.alternative)!.good + " modeled units · no approval implied");
        break;
      case "monitor": {
        next.registry = next.registry.fork();
        const m = next.registry.propose(manifest(args));
        next.registry.transition(m.id, "approve");
        installed.push(m.id);
        if (!next.panels.includes("monitors")) next.panels = [...next.panels, "monitors"];
        notes.push("Install " + m.name + " (" + m.id + ") · read only · " + m.metrics.join(", "));
        break;
      }
    }
  }
  if (["aster", "wiki", "stations"].includes(next.route) && !aster) throw new Error("Aster is unavailable");
  const keys = (Object.keys(next) as (keyof Workspace)[]).filter(key => key === "registry"
    ? before.registry !== next.registry : JSON.stringify(before[key]) !== JSON.stringify(next[key]));
  if (!keys.length) throw new Error("Already set · no change needed");
  const changes = keys.filter(k => k !== "registry" && (k !== "controls" || !keys.includes("scenario")))
    .map(k => labels[k] + " · " + setting(before, k) + " → " + setting(next, k));
  return { before, next, installed, keys, changes: [...changes, ...notes, ...outcomes.values()] };
}

export type Revision = ReturnType<typeof preview>;
export function approve(current: Workspace, revision: Revision) {
  if (current !== revision.before) throw new Error("Workspace changed. Request a fresh preview.");
  return revision.next;
}

// A later manual adjustment takes precedence. Navigation alone must never block undo.
export function undo(current: Workspace, revision: Revision) {
  const restored = { ...current };
  const feedEdited = current.feed !== revision.next.feed || current.alternative !== revision.next.alternative;
  for (const key of revision.keys) {
    // The pair is one selection. Never combine a January feed with a December-only case.
    if (feedEdited && (key === "feed" || key === "alternative")) continue;
    if (key === "registry" && current.registry !== revision.next.registry) {
      restored.registry = current.registry.fork();
      for (const id of revision.installed) restored.registry.removeInstallation(revision.next.registry.active(id));
      continue;
    }
    if (current[key] === revision.next[key]) Object.assign(restored, { [key]: revision.before[key] });
  }
  return restored;
}
