import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, spec } from './model.ts';

const out = simulate({}, { steps: 24 });
const approx = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} !~= ${b}`);

test('invariant: all series non-negative', () => {
  for (const [name, series] of Object.entries(out.series)) {
    for (const v of series) assert.ok(v >= 0, `${name} had negative value ${v}`);
  }
});

test('invariant: conversion conservation down the funnel (defaults)', () => {
  const { leads, qualifiedLeads, opportunities, wonDeals } = out.series;
  for (let t = 0; t < leads.length; t++) {
    assert.ok(qualifiedLeads[t] <= leads[t] + 1e-9, `qualified>leads at ${t}`);
    assert.ok(opportunities[t] <= qualifiedLeads[t] + 1e-9, `opps>qualified at ${t}`);
    assert.ok(wonDeals[t] <= opportunities[t] + 1e-9, `won>opps at ${t}`);
  }
});

test('invariant: conversion rate bounds and stage lag identities', () => {
  const params = { leadToQualifiedRate: 0.4, qualifiedToOpportunityRate: 0.25, opportunityToWonRate: 0.6 };
  const s = simulate(params, { steps: 18 });
  for (let t = 0; t < 18; t++) {
    const srcLead = t - 1 >= 0 ? s.series.leads[t - 1] : 0;
    approx(s.series.qualifiedLeads[t], 0.4 * srcLead);
    const srcQual = t - 1 >= 0 ? s.series.qualifiedLeads[t - 1] : 0;
    approx(s.series.opportunities[t], 0.25 * srcQual);
    const srcOpp = t - 2 >= 0 ? s.series.opportunities[t - 2] : 0;
    approx(s.series.wonDeals[t], 0.6 * srcOpp);
  }
});

test('invariant: bookings roll-forward equals wonDeals * averageDealSize', () => {
  const dealSize = 12000;
  let cum = 0;
  for (let t = 0; t < out.series.bookings.length; t++) {
    approx(out.series.bookings[t], out.series.wonDeals[t] * dealSize);
    cum += out.series.bookings[t];
  }
  approx(out.summary.totalBookings as number, cum);
  approx(out.summary.totalBookings as number, (out.summary.totalWonDeals as number) * dealSize);
});

test('invariant: pipeline value identity and bounds', () => {
  const expectedPerOpp = 12000 * 0.25;
  const { opportunities, pipelineValue } = out.series;
  const totalOppValue = opportunities.reduce((a, b) => a + b, 0) * 12000;
  for (let t = 0; t < pipelineValue.length; t++) {
    let open = 0;
    for (let s = Math.max(0, t - 2 + 1); s <= t; s++) open += opportunities[s];
    approx(pipelineValue[t], open * expectedPerOpp);
    assert.ok(pipelineValue[t] <= totalOppValue + 1e-6);
  }
});

test('determinism: identical params give deepEqual results', () => {
  const a = simulate({}, { steps: 24 });
  const b = simulate({}, { steps: 24 });
  assert.deepEqual(a, b);
  const c = simulate({ initialLeads: 500, leadGrowthRate: -0.02 }, { steps: 12 });
  const d = simulate({ initialLeads: 500, leadGrowthRate: -0.02 }, { steps: 12 });
  assert.deepEqual(c, d);
});

test('directional: higher conversion rates increase bookings monotonically', () => {
  const base = simulate({ leadToQualifiedRate: 0.2 }, { steps: 24 }).summary.totalBookings as number;
  const better = simulate({ leadToQualifiedRate: 0.4 }, { steps: 24 }).summary.totalBookings as number;
  assert.ok(better > base, `expected ${better} > ${base}`);

  const lowWin = simulate({ opportunityToWonRate: 0.15 }, { steps: 24 }).summary.totalBookings as number;
  const highWin = simulate({ opportunityToWonRate: 0.45 }, { steps: 24 }).summary.totalBookings as number;
  assert.ok(highWin > lowWin);
});

test('directional: longer close lag delays bookings in early months', () => {
  const fast = simulate({ closeLagMonths: 1 }, { steps: 24 });
  const slow = simulate({ closeLagMonths: 4 }, { steps: 24 });
  // Opportunities first appear at month index 2 (index 0-based), so with a 1-month
  // close lag the first bookings land at index 3; with a 4-month lag, at index 6.
  assert.ok(fast.series.opportunities[2] > 0);
  assert.ok(fast.series.bookings[3] > 0);
  assert.equal(slow.series.bookings[3], 0);
  assert.ok((slow.summary.totalBookings as number) <= (fast.summary.totalBookings as number));
});

test('directional: larger average deal size scales bookings proportionally', () => {
  const a = simulate({ averageDealSize: 10000 }, { steps: 12 }).summary.totalBookings as number;
  const b = simulate({ averageDealSize: 20000 }, { steps: 12 }).summary.totalBookings as number;
  approx(b, 2 * a, 1e-4);
});

test('win rate summary equals won deals over opportunities and stays in [0,1]', () => {
  const wr = out.summary.winRate as number;
  assert.ok(wr >= 0 && wr <= 1);
  const totalOpp = out.series.opportunities.reduce((a, b) => a + b, 0);
  const totalWon = out.series.wonDeals.reduce((a, b) => a + b, 0);
  if (totalOpp > 0) approx(wr, totalWon / totalOpp);
});

test('negative growth remains non-negative and seasonality amplitude affects lead variance', () => {
  const shrinking = simulate({ leadGrowthRate: -0.05, seasonalityAmplitude: 0 }, { steps: 24 });
  for (const v of shrinking.series.leads) assert.ok(v >= 0);
  const flat = simulate({ seasonalityAmplitude: 0 }, { steps: 24 }).series.leads;
  const wavy = simulate({ seasonalityAmplitude: 0.4 }, { steps: 24 }).series.leads;
  const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
  assert.ok(spread(wavy) > spread(flat));
});

test('spec sanity: ids, horizon and parameter defaults are consistent', () => {
  assert.equal(spec.id, 'b2b-saas-sales-funnel');
  assert.equal(spec.timeBase, 'month');
  for (const prm of spec.params) {
    assert.ok(prm.default >= prm.min && prm.default <= prm.max, `${prm.name} default out of range`);
  }
  assert.equal(out.series.leads.length, spec.horizon);
});

test('season length and zero-lag deals are parameterized', () => {
  const result = simulate({ seasonMonths: 4, leadGrowthRate: 0, closeLagMonths: 0 }, { steps: 5 });
  approx(result.series.leads[0], result.series.leads[4]);
  assert.ok(result.series.pipelineValue.every(value => value === 0));
  assert.throws(() => simulate({ qualificationLagMonths: 0.5 }));
});
