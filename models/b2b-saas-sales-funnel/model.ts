import type { Model } from '../../src/models/types.ts';

export interface FunnelParams {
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

const clamp = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;

const lagOf = (v: number, maxLag: number): number =>
  Math.max(0, Math.min(maxLag, Math.round(Number.isFinite(v) ? v : 0)));

/** Pick value at index `t - lag`, returning 0 when negative (pre-history). */
const lagged = (xs: number[], t: number, lag: number): number => {
  const i = t - lag;
  return i >= 0 && i < xs.length ? xs[i] : 0;
};

export const spec = {
  schema: 'model/1' as const,
  id: 'b2b-saas-sales-funnel',
  version: '1.0.0',
  title: 'B2B SaaS Monthly Sales Funnel Simulator',
  description:
    'Deterministic monthly sales-funnel model for a B2B SaaS company. Leads enter each month, flow through qualified-lead and opportunity stages at parameterised conversion rates, and close as won deals contributing bookings at an average deal size. Includes optional lead growth, stage dwell time (pipeline lag) and a monthly lead-volume seasonality factor.',
  domain: 'sales',
  timeBase: 'month' as const,
  horizon: 24,
  params: [
    { name: 'initialLeads', type: 'number' as const, unit: 'leads/month', default: 1000, min: 0, max: 100000, description: 'Leads entering the funnel in month 1 before growth and seasonality.' },
    { name: 'leadGrowthRate', type: 'number' as const, unit: 'fraction/month', default: 0.02, min: -0.5, max: 0.5, description: 'Compound monthly growth rate applied to lead inflow.' },
    { name: 'seasonalityAmplitude', type: 'number' as const, unit: 'fraction', default: 0.1, min: 0, max: 0.9, description: 'Amplitude of a 12-month sinusoidal seasonality factor applied to lead inflow.' },
    { name: 'leadToQualifiedRate', type: 'number' as const, unit: 'fraction', default: 0.3, min: 0, max: 1, description: 'Conversion rate from lead to qualified lead (MQL/SQL).' },
    { name: 'qualifiedToOpportunityRate', type: 'number' as const, unit: 'fraction', default: 0.5, min: 0, max: 1, description: 'Conversion rate from qualified lead to opportunity.' },
    { name: 'opportunityToWonRate', type: 'number' as const, unit: 'fraction', default: 0.25, min: 0, max: 1, description: 'Win rate from opportunity to won deal.' },
    { name: 'averageDealSize', type: 'number' as const, unit: 'currency', default: 12000, min: 0, max: 10000000, description: 'Average annual contract value per won deal in currency units.' },
    { name: 'qualificationLagMonths', type: 'number' as const, unit: 'months', default: 1, min: 0, max: 12, description: 'Pipeline lag before a lead is counted as qualified.' },
    { name: 'opportunityLagMonths', type: 'number' as const, unit: 'months', default: 1, min: 0, max: 12, description: 'Pipeline lag before a qualified lead becomes an opportunity.' },
    { name: 'closeLagMonths', type: 'number' as const, unit: 'months', default: 2, min: 0, max: 24, description: 'Sales-cycle lag before an opportunity closes as won.' }
  ],
  outputs: [
    { id: 'leads', unit: 'leads' },
    { id: 'qualifiedLeads', unit: 'leads' },
    { id: 'opportunities', unit: 'deals' },
    { id: 'wonDeals', unit: 'deals' },
    { id: 'pipelineValue', unit: 'currency' },
    { id: 'bookings', unit: 'currency' }
  ],
  invariants: [
    { id: 'non-negative-flows', description: 'All series values (leads, qualifiedLeads, opportunities, wonDeals, pipelineValue, bookings) are non-negative in every month.' },
    { id: 'conversion-bounds', description: 'Conversion rates lie in [0,1], so qualifiedLeads <= leads, opportunities <= qualifiedLeads and wonDeals <= opportunities in every month (conservation down the funnel).' },
    { id: 'bookings-roll-forward', description: 'bookings[t] equals wonDeals[t] * averageDealSize within floating-point tolerance, and cumulative bookings equals the sum of monthly bookings.' },
    { id: 'pipeline-value-identity', description: 'pipelineValue[t] equals open opportunities in month t multiplied by expected value (averageDealSize * opportunityToWonRate), so pipeline value is non-negative and bounded by total opportunity value.' }
  ]
};

export function simulate(
  rawParams: Partial<FunnelParams> = {},
  opts: { steps?: number; seed?: number } = {}
): { series: Record<string, number[]>; summary: Record<string, number | string> } {
  const p: FunnelParams = {
    initialLeads: 1000,
    leadGrowthRate: 0.02,
    seasonalityAmplitude: 0.1,
    leadToQualifiedRate: 0.3,
    qualifiedToOpportunityRate: 0.5,
    opportunityToWonRate: 0.25,
    averageDealSize: 12000,
    qualificationLagMonths: 1,
    opportunityLagMonths: 1,
    closeLagMonths: 2,
    ...rawParams
  };

  const steps = Math.max(1, Math.round(opts.steps ?? spec.horizon));

  const initialLeads = Math.max(0, p.initialLeads);
  const growth = clamp(p.leadGrowthRate, -0.99, 5);
  const amplitude = clamp(p.seasonalityAmplitude, 0, 0.99);
  const rQ = clamp(p.leadToQualifiedRate, 0, 1);
  const rO = clamp(p.qualifiedToOpportunityRate, 0, 1);
  const rW = clamp(p.opportunityToWonRate, 0, 1);
  const dealSize = Math.max(0, p.averageDealSize);
  const lagQ = lagOf(p.qualificationLagMonths, 12);
  const lagO = lagOf(p.opportunityLagMonths, 12);
  const lagC = lagOf(p.closeLagMonths, 24);

  // --- Stage 1: lead inflow with compound growth and 12-month seasonality ---
  const leads: number[] = [];
  for (let t = 0; t < steps; t++) {
    const trend = initialLeads * Math.pow(1 + growth, t);
    const season = 1 + amplitude * Math.sin((2 * Math.PI * t) / 12);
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
