import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { cashCycleModel } from "./model.ts";
import { validateModelSpec } from "../../src/models/types.ts";

test("spec.json validates as model/1", async () => {
  const spec = JSON.parse(await readFile(new URL("./spec.json", import.meta.url), "utf8"));
  assert.deepEqual(validateModelSpec(spec), []);
});

test("same params produce identical output (determinism)", () => {
  const a = cashCycleModel.simulate({}, { steps: 24 });
  const b = cashCycleModel.simulate({}, { steps: 24 });
  assert.deepEqual(a, b);
});

test("cash roll-forward invariant holds every month", () => {
  const p = { startingCash: 1_000_000 };
  const r = cashCycleModel.simulate(p, { steps: 24 });
  let prev = p.startingCash;
  r.series.cash.forEach((c, i) => {
    assert.ok(Math.abs((c - prev) - r.series.fcf[i]) < 1e-6, "month " + i);
    prev = c;
  });
});

test("fcf == ocf - capex and balances stay non-negative", () => {
  const r = cashCycleModel.simulate({}, { steps: 24 });
  r.series.fcf.forEach((f, i) => assert.ok(Math.abs(f - (r.series.ocf[i] - 180000)) < 1e-6));
  for (const k of ["receivables", "inventory", "payables"]) {
    assert.ok(r.series[k].every((v) => v >= 0), k);
  }
});

test("tighter collection (lower DSO) increases cash over the horizon", () => {
  const base = cashCycleModel.simulate({}, { steps: 24 });
  const fast = cashCycleModel.simulate({ dsoDays: 30 }, { steps: 24 });
  assert.ok((fast.summary.endingCash as number) > (base.summary.endingCash as number));
});

test("higher growth initially consumes working capital", () => {
  const base = cashCycleModel.simulate({ growthRate: 0 }, { steps: 24 });
  const grow = cashCycleModel.simulate({ growthRate: 0.03 }, { steps: 24 });
  assert.ok((grow.series.ocf[1] as number) < (base.series.ocf[1] as number));
});

test("day convention controls balances and impossible inputs fail before running", () => {
  const result = cashCycleModel.simulate({ dsoDays: 31, daysPerMonth: 31 }, { steps: 1 });
  assert.equal(result.series.receivables[0], result.series.revenue[0]);
  assert.throws(() => cashCycleModel.simulate({ daysPerMonth: 0 }));
  assert.throws(() => cashCycleModel.simulate({ taxRate: NaN }));
});
