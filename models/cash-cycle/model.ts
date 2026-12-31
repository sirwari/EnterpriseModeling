import type { Model } from "../../src/models/types.ts";

const DEFAULTS = {
  monthlyRevenue: 4_200_000, growthRate: 0.01, grossMargin: 0.42, dsoDays: 52, dioDays: 61,
  dpoDays: 45, opexPerMonth: 1_250_000, capexPerMonth: 180_000, taxRate: 0.28, startingCash: 3_000_000,
};

export const cashCycleModel: Model = {
  spec: {
    schema: "model/1", id: "cash-cycle", version: "1.0.0",
    title: "Working-capital cash cycle",
    description: "Deterministic monthly cash-flow simulator for a product company: revenue growth, DSO/DIO/DPO working-capital dynamics, operating cash flow, capex, tax and ending cash.",
    domain: "finance", timeBase: "month", horizon: 24,
    params: [
      { name: "monthlyRevenue", type: "number", unit: "EUR", default: 4_200_000, min: 0 },
      { name: "growthRate", type: "number", unit: "ratio/month", default: 0.01, min: -0.5, max: 0.5 },
      { name: "grossMargin", type: "number", unit: "ratio", default: 0.42, min: 0, max: 1 },
      { name: "dsoDays", type: "number", unit: "days", default: 52, min: 0 },
      { name: "dioDays", type: "number", unit: "days", default: 61, min: 0 },
      { name: "dpoDays", type: "number", unit: "days", default: 45, min: 0 },
      { name: "opexPerMonth", type: "number", unit: "EUR", default: 1_250_000, min: 0 },
      { name: "capexPerMonth", type: "number", unit: "EUR", default: 180_000, min: 0 },
      { name: "taxRate", type: "number", unit: "ratio", default: 0.28, min: 0, max: 1 },
      { name: "startingCash", type: "number", unit: "EUR", default: 3_000_000 },
    ],
    outputs: [
      { id: "revenue", unit: "EUR" }, { id: "ebit", unit: "EUR" }, { id: "ocf", unit: "EUR" }, { id: "fcf", unit: "EUR" },
      { id: "cash", unit: "EUR" }, { id: "receivables", unit: "EUR" }, { id: "inventory", unit: "EUR" }, { id: "payables", unit: "EUR" },
    ],
    invariants: [
      { id: "cash-rollforward", description: "cash[m] - cash[m-1] == fcf[m] for every month" },
      { id: "fcf-definition", description: "fcf == ocf - capex for every month" },
      { id: "non-negative-balances", description: "receivables, inventory and payables are never negative" },
      { id: "determinism", description: "same params + seed produce identical results" },
    ],
  },

  simulate(params, opts) {
    const p = { ...DEFAULTS, ...params } as typeof DEFAULTS;
    const months = opts?.steps ?? this.spec.horizon;
    const series: Record<string, number[]> = { revenue: [], ebit: [], ocf: [], fcf: [], cash: [], receivables: [], inventory: [], payables: [] };

    let cash = p.startingCash;
    let prevAr = p.monthlyRevenue * (p.dsoDays / 30);
    let prevInv = p.monthlyRevenue * (1 - p.grossMargin) * (p.dioDays / 30);
    let prevAp = p.monthlyRevenue * (1 - p.grossMargin) * (p.dpoDays / 30);

    for (let m = 0; m < months; m++) {
      const revenue = p.monthlyRevenue * Math.pow(1 + p.growthRate, m);
      const cogs = revenue * (1 - p.grossMargin);
      const ar = revenue * (p.dsoDays / 30);
      const inv = cogs * (p.dioDays / 30);
      const ap = cogs * (p.dpoDays / 30);

      const collections = revenue - (ar - prevAr);
      const purchases = cogs + (inv - prevInv);
      const payments = purchases - (ap - prevAp);
      const ebit = revenue - cogs - p.opexPerMonth;
      const tax = Math.max(0, ebit) * p.taxRate;
      const ocf = collections - payments - p.opexPerMonth - tax;
      const fcf = ocf - p.capexPerMonth;
      cash += fcf;

      series.revenue.push(revenue); series.ebit.push(ebit); series.ocf.push(ocf); series.fcf.push(fcf);
      series.cash.push(cash); series.receivables.push(ar); series.inventory.push(inv); series.payables.push(ap);
      prevAr = ar; prevInv = inv; prevAp = ap;
    }

    return {
      series,
      summary: {
        endingCash: cash,
        totalFcf: series.fcf.reduce((a, b) => a + b, 0),
        totalEbit: series.ebit.reduce((a, b) => a + b, 0),
        minCash: Math.min(...series.cash),
        monthsNegativeCash: series.cash.filter((c) => c < 0).length,
      },
    };
  },
};

export default cashCycleModel;
