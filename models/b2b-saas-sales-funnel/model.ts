import { modelInputs, type Model, type ModelSpec } from '../../src/models/types.ts';

export interface FunnelParams {
  seasonMonths: number;
  initialLeads: number;
  leadGrowthRate: number;
  seasonalityAmplitude: number;
  leadToQualifiedRate: number;
  qualifiedToOpportunityRate: number;
  opportunityToWonRate: number;
  averageDealSize: number;
  qualificationLagMonths: number;
  opportunityLagMonths: number;
  closeLagMonths: number;
}

/** Pick value at index `t - lag`, returning 0 when negative (pre-history). */
const lagged = (xs: number[], t: number, lag: number): number => {
  const i = t - lag;
  return i >= 0 && i < xs.length ? xs[i] : 0;
};

import rawSpec from "./spec.json" with { type: "json" };
export const spec = rawSpec as ModelSpec & { params: Array<{ name: string; default: number; min: number; max: number }> };

export function simulate(
  rawParams: Partial<FunnelParams> = {},
  opts: { steps?: number; seed?: number } = {}
): { series: Record<string, number[]>; summary: Record<string, number | string> } {
  const p = modelInputs(spec, { ...rawParams }, opts) as Record<string, number>;
  const steps = opts.steps ?? spec.horizon;
  const { initialLeads, leadGrowthRate: growth, seasonalityAmplitude: amplitude,
    leadToQualifiedRate: rQ, qualifiedToOpportunityRate: rO, opportunityToWonRate: rW,
    averageDealSize: dealSize, qualificationLagMonths: lagQ, opportunityLagMonths: lagO, closeLagMonths: lagC } = p;

  // --- Stage 1: lead inflow with compound growth and 12-month seasonality ---
  const leads: number[] = [];
  for (let t = 0; t < steps; t++) {
    const trend = initialLeads * Math.pow(1 + growth, t);
    const season = 1 + amplitude * Math.sin((2 * Math.PI * t) / p.seasonMonths);
    leads.push(Math.max(0, trend * season));
  }

  // --- Stage 2: qualified leads (rate x lagged leads) ---
  const qualifiedLeads: number[] = [];
  for (let t = 0; t < steps; t++) {
    qualifiedLeads.push(Math.max(0, rQ * lagged(leads, t, lagQ)));
  }

  // --- Stage 3: opportunities (rate x lagged qualified leads) ---
  const opportunities: number[] = [];
  for (let t = 0; t < steps; t++) {
    opportunities.push(Math.max(0, rO * lagged(qualifiedLeads, t, lagO)));
  }

  // --- Stage 4: won deals (win rate x lagged opportunities) ---
  const wonDeals: number[] = [];
  for (let t = 0; t < steps; t++) {
    wonDeals.push(Math.max(0, rW * lagged(opportunities, t, lagC)));
  }

  // --- Bookings and open-pipeline value ---
  const bookings: number[] = wonDeals.map((d) => d * dealSize);
  const expectedValuePerOpp = dealSize * rW;
  const pipelineValue: number[] = [];
  for (let t = 0; t < steps; t++) {
    // Opportunities created at month s stay open while s <= t < s + lagC.
    let open = 0;
    const firstOpen = lagC === 0 ? t + 1 : t - lagC + 1; // empty window when lagC === 0
    for (let s = Math.max(0, firstOpen); s <= t; s++) {
      open += opportunities[s];
    }
    pipelineValue.push(open * expectedValuePerOpp);
  }

  const totalBookings = bookings.reduce((a, b) => a + b, 0);
  const totalLeads = leads.reduce((a, b) => a + b, 0);
  const totalQualified = qualifiedLeads.reduce((a, b) => a + b, 0);
  const totalOpportunities = opportunities.reduce((a, b) => a + b, 0);
  const totalWon = wonDeals.reduce((a, b) => a + b, 0);

  const summary: Record<string, number | string> = {
    horizonMonths: steps,
    totalLeads,
    totalQualifiedLeads: totalQualified,
    totalOpportunities,
    totalWonDeals: totalWon,
    totalBookings,
    pipelineValue: pipelineValue.length ? pipelineValue[pipelineValue.length - 1] : 0,
    winRate: totalOpportunities > 0 ? totalWon / totalOpportunities : 0,
    leadToWonRate: totalLeads > 0 ? totalWon / totalLeads : 0,
    averageBookingsPerMonth: totalBookings / steps,
    totalPipelineCreated: totalOpportunities * dealSize
  };

  return {
    series: { leads, qualifiedLeads, opportunities, wonDeals, pipelineValue, bookings },
    summary
  };
}

export const model: Model = { spec, simulate };

export default model;
