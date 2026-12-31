import type { FlowLineResult, JobShopResult } from "../model/optics/simulator.ts";
import type { ModelResult } from "../models/types.ts";

export interface Snapshot {
  flow: FlowLineResult;
  shop: JobShopResult;
  finance: ModelResult;
}

export interface Metric {
  id: string;
  name: string;
  formula: string;
  unit: "ratio" | "EUR";
  grain: string;
  source: string;
  output: string;
  scope: "production" | "finance";
  cadence: string;
  owner: string;
  target: number;
  direction: "higher" | "lower";
  read: (snapshot: Snapshot) => number;
}

function monthly(output: string, name: string, formula: string, target: number): Metric {
  return {
    id: "finance." + output, name, formula, target, unit: "EUR", scope: "finance",
    grain: "company · final month", source: "cash-cycle", output, cadence: "monthly",
    owner: "Finance", direction: "higher", read: ({ finance }) => finance.series[output].at(-1)!,
  };
}

export const metrics: Metric[] = [
  monthly("revenue", "Revenue", "Opening monthly revenue × (1 + growth)^(month − 1)", 5_000_000),
  monthly("ebit", "EBIT", "Revenue − cost of goods − operating expenses", 750_000),
  monthly("fcf", "Free cash flow", "Operating cash flow − capital expenditure", 250_000),
  monthly("cash", "Closing cash", "Previous cash + free cash flow", 6_000_000),
  {
    id: "flow.oee", name: "Klarblick · mean OEE", formula: "Mean of station availability × performance × quality",
    unit: "ratio", grain: "line", source: "optics-flow", output: "oee", scope: "production",
    cadence: "30 days", owner: "Production", target: 0.9, direction: "higher",
    read: ({ flow }) => flow.stations.reduce((n, s) => n + s.oee, 0) / flow.stations.length,
  },
  {
    id: "shop.utilization", name: "Lumina · mean utilization", formula: "Mean of station busy minutes / staffed server minutes",
    unit: "ratio", grain: "line", source: "optics-jobshop", output: "meanUtilization", scope: "production",
    cadence: "30 days", owner: "Production", target: 0.85, direction: "lower",
    read: ({ shop }) => shop.stations.reduce((n, s) => n + s.utilization, 0) / shop.stations.length,
  },
];

export function metric(id: string) {
  const match = metrics.find(m => m.id === id);
  if (!match) throw new Error("unknown metric " + id);
  return match;
}

export function metricRows(ids: string[], snapshot: Snapshot) {
  return ids.map(id => {
    const { name, unit, read, target, direction } = metric(id);
    const value = read(snapshot);
    if (!Number.isFinite(value)) throw new Error("missing reading for " + id);
    return { name, value, unit, target, direction };
  });
}
