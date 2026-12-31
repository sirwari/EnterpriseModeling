import { cashCycleModel } from "../../../models/cash-cycle/model.ts";
import { runChecked } from "../../models/types.ts";

export interface Assumptions { dsoDays?: number; growthRate?: number }

export function forecast(params: Assumptions = {}) {
  return runChecked(cashCycleModel, { ...params });
}

export function compareCash(params: Assumptions) {
  const baseline = forecast().summary;
  const scenario = forecast(params).summary;
  return { baseline, scenario, deltaCash: Number(scenario.endingCash) - Number(baseline.endingCash),
    unit: "EUR", months: cashCycleModel.spec.horizon, assumptions: params };
}
