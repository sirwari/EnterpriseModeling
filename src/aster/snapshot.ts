import type { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { readdirSync } from "node:fs";
import { field, type Wiki } from "./knowledge.ts";
import { csv, fixtureRoot, loadWiki, openMirror, read } from "./load.ts";

// Group is the grain for every SQL series. Only supplied Forma watches set thresholds.
const domains: Record<string, string[]> = {
  Finance: ["revenue", "margin", "ebit", "fcf", "orders", "capex", "ocf"],
  Production: ["output", "availability", "oee", "energy", "carbon"],
  Quality: ["yield", "scrap"],
  "Supply chain": ["supplier_late", "punctuality", "stock", "shipped"],
  Workforce: ["ot", "absence"], Innovation: ["rd"], "IT operations": ["breach", "mttr"],
};

const bindings = {
  oee: ["line", "bars"], scrap: ["line", "table"], margin: ["plant", "table"],
  fcf: ["month", "trend"], orders: ["month", "trend"],
} as const;
export interface Watch {
  schema: "forma/1";
  name: string;
  metric: keyof typeof bindings;
  scope: -1;
  group: "month" | "line" | "plant";
  view: "table" | "trend" | "bars";
  target: number;
  alert: "below" | "above";
}

function loadTools(root: string) {
  const tools = readdirSync(join(root, "forma/tools")).filter(f => f.endsWith(".json")).sort().map(file => {
    const item: Watch = JSON.parse(read(root, "forma/tools/" + file));
    if (item.schema !== "forma/1" || item.scope !== -1 || typeof item.name !== "string" ||
      !Object.hasOwn(bindings, item.metric) || !["above", "below"].includes(item.alert) ||
      !Number.isFinite(item.target) || bindings[item.metric][0] !== item.group || bindings[item.metric][1] !== item.view) {
      throw new Error("Unsupported Forma tool " + file);
    }
    return item;
  });
  if (tools.length !== 5 || new Set(tools.map(t => t.metric)).size !== 5) throw new Error("Incomplete Forma tools");
  return tools;
}

function monthly(db: DatabaseSync, root: string, wiki: Wiki, tools: Watch[], months: string[]) {
  const definitions = read(root, "lab/metrics.sql").trim().split(/;\s*/).filter(Boolean);
  const contracts = definitions.map(definition => {
    const match = /^-- (\w+)\n(SELECT [\s\S]+)$/.exec(definition);
    if (!match) throw new Error("Invalid metric statement");
    const [, id, sql] = match;
    const page = wiki.concepts.find(c => c.id === "metrics/" + id);
    const domain = Object.keys(domains).find(key => domains[key].includes(id));
    if (!domain || page?.meta["x-aster-metric"] !== id || page.status !== "current") throw new Error("Unbound metric " + id);
    const values: Record<string, number> = {};
    for (const { month, value } of db.prepare(sql).all()) {
      if (typeof month !== "string" || !months.includes(month) || Object.hasOwn(values, month) ||
        typeof value !== "number" || !Number.isFinite(value)) throw new Error("Invalid monthly result " + id);
      values[month] = value;
    }
    if (Object.keys(values).length !== months.length) throw new Error("Missing observation " + id);
    const watch = tools.find(t => t.metric === id);
    return {
      id, domain, name: page.title, unit: field(page.meta, "x-aster-unit"), owner: page.owner,
      formula: page.description, sql, grain: "group", cadence: "monthly", values,
      source: page.sources.map(s => s.resource), evidence: page.id,
      watch: watch ? { target: watch.target, direction: watch.alert === "below" ? "higher" : "lower", grain: watch.group } : null,
    };
  });
  if (contracts.length !== 23 || new Set(contracts.map(c => c.id)).size !== 23) throw new Error("Expected 23 distinct metrics");
  return contracts;
}

function loadFeeds(db: DatabaseSync, root: string) {
  const lookup = db.prepare(`SELECT station_id, line_id, rated_uph, availability, performance
    FROM stations JOIN lines USING(line_id) JOIN plants USING(plant_id) JOIN station_month USING(station_id)
    WHERE period=? AND city=? AND forma_line_no=? AND stage=?`);
  const feeds = readdirSync(join(root, "forma")).filter(f => f.endsWith(".csv")).sort().map(file => {
    const match = /^(?:baseline-(2026-\d\d)|(2026-12)-([a-z]+))\.csv$/.exec(file);
    if (!match) throw new Error("Invalid feed filename " + file);
    const period = match[1] ?? match[2], id = match[3] ?? "baseline";
    const { header, rows } = csv(root, "forma/" + file);
    if (header.join() !== "period,plant,line,stage,availability_pct,performance_pct") throw new Error("Unexpected feed columns");
    const stations = rows.map(([month, plant, line, stage, a, p]) => {
      const row = lookup.get(month, plant, line, stage);
      const availability = Number(a) / 100, performance = Number(p) / 100;
      if (period !== month || !row || !(availability >= 0.4 && availability <= 1 && performance >= 0.1 && performance <= 1)) {
        throw new Error("Invalid station in " + file);
      }
      if (id === "baseline" && (Math.abs(availability - Number(row.availability)) > 1e-9 ||
        Math.abs(performance - Number(row.performance)) > 1e-9)) throw new Error("Baseline feed differs from station_month");
      return { station: String(row.station_id), line: String(row.line_id), stage, plant, availability, performance,
        rate: Number(row.rated_uph) * availability * performance };
    });
    if (stations.length !== 36 || new Set(stations.map(s => s.station)).size !== 36) throw new Error("Incomplete feed " + file);
    // Financial outcomes use the supplied full-precision snapshots, never a sum across cases.
    const lines = db.prepare(period === "2026-12"
      ? "SELECT * FROM scenario_lines WHERE case_id=? ORDER BY line_id"
      : "SELECT *, ebit_ct/100.0 ebit_eur, sales_ct/100.0 revenue_eur FROM results WHERE period=? ORDER BY line_id")
      .all(period === "2026-12" ? id : period);
    if (lines.length !== 9) throw new Error("Missing line results " + file);
    const outcomes = lines.map(r => {
      const line = String(r.line_id);
      const slow = stations.filter(s => s.line === line).reduce((a, b) => a.rate <= b.rate ? a : b);
      if (slow.station !== r.constraint_id || r.period !== period) throw new Error("Feed constraint mismatch " + file + "/" + line);
      return { line, constraint: slow.station, good: Number(r.good), ebit: Number(r.ebit_eur), revenue: Number(r.revenue_eur) };
    });
    const sum = (key: "good" | "ebit" | "revenue") => outcomes.reduce((n, r) => n + r[key], 0);
    return { file, id, period, stations, outcomes, good: sum("good"), ebit: sum("ebit"), revenue: sum("revenue") };
  });
  if (feeds.length !== 17 || feeds.filter(f => f.id === "baseline").length !== 12) throw new Error("Missing Forma feeds");
  return feeds;
}

export function buildSnapshot(root = fixtureRoot) {
  const wiki = loadWiki(root);
  const { db, counts } = openMirror(root);
  try {
    const months = db.prepare("SELECT period FROM group_month ORDER BY period").all().map(row => String(row.period));
    if (months.length !== 24) throw new Error("Expected 24 months");
    const tools = loadTools(root);
    const metrics = monthly(db, root, wiki, tools, months);
    const plants = db.prepare(`SELECT * FROM plant_month JOIN plants USING(plant_id) JOIN targets USING(period,plant_id)
      ORDER BY period,plant_id`).all().map(r => ({
        period: String(r.period), id: String(r.plant_id), name: String(r.city), output: Number(r.good),
        oee: Number(r.oee), revenue: Number(r.revenue_eur), margin: Number(r.margin), plan: Number(r.plan_sales_ct) / 100,
      }));
    const lines = db.prepare("SELECT period,line_id,oee,rejected*1.0/processed scrap FROM results ORDER BY period,line_id")
      .all().map(r => ({ period: String(r.period), id: String(r.line_id), oee: Number(r.oee), scrap: Number(r.scrap) }));
    return { wiki, counts, months, metrics, plants, lines, tools, feeds: loadFeeds(db, root) };
  } finally { db.close(); }
}

export type Snapshot = ReturnType<typeof buildSnapshot>;
