import { modelInputs, type Model, type ModelSpec } from "../../src/models/types.ts";
import rawSpec from "./spec.json" with { type: "json" };

export const cashCycleModel: Model = {
  spec: rawSpec as ModelSpec,
  simulate(params, opts) {
    const p = modelInputs(this.spec, params, opts) as Record<string, number>;
    const months = opts?.steps ?? this.spec.horizon;
    const series: Record<string, number[]> = { revenue: [], ebit: [], ocf: [], fcf: [], cash: [], receivables: [], inventory: [], payables: [] };

    let cash = p.startingCash;
    let prevAr = p.monthlyRevenue * (p.dsoDays / p.daysPerMonth);
    let prevInv = p.monthlyRevenue * (1 - p.grossMargin) * (p.dioDays / p.daysPerMonth);
    let prevAp = p.monthlyRevenue * (1 - p.grossMargin) * (p.dpoDays / p.daysPerMonth);

    for (let m = 0; m < months; m++) {
      const revenue = p.monthlyRevenue * Math.pow(1 + p.growthRate, m);
      const cogs = revenue * (1 - p.grossMargin);
      const ar = revenue * (p.dsoDays / p.daysPerMonth);
      const inv = cogs * (p.dioDays / p.daysPerMonth);
      const ap = cogs * (p.dpoDays / p.daysPerMonth);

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
