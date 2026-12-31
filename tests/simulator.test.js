import test from "node:test";
import assert from "node:assert/strict";
import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE, mulberry32 } from "../src/model/optics/simulator.js";

test("rng is deterministic per seed", () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test("glasses flow line produces plausible board-demo numbers", () => {
  const r = simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 7 });
  assert.equal(r.kind, "flow");
  assert.ok(r.goodUnits > 20_000 && r.goodUnits < 60_000, "good units " + r.goodUnits);
  assert.ok(r.yield > 0.95 && r.yield <= 1);
  assert.ok(r.bottleneck, "bottleneck identified");
  for (const s of r.stations) {
    assert.ok(s.oee >= 0 && s.oee <= 1);
    assert.ok(s.runMin + s.downMin + s.blockedMin + s.starvedMin > 0);
  }
  const again = simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 7 });
  assert.deepEqual(again.goodUnits, r.goodUnits);
});

test("microscope job shop shows workshop dynamics", () => {
  const r = simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 11 });
  assert.equal(r.kind, "jobshop");
  assert.ok(r.completedUnits > 50 && r.completedUnits < 400, "completed " + r.completedUnits);
  assert.ok(r.avgCycleMin > 0);
  assert.ok(r.onTimeDelivery >= 0 && r.onTimeDelivery <= 1);
  assert.ok(r.wip >= 0);
  for (const s of r.stations) assert.ok(s.utilization >= 0 && s.utilization <= 1.0001);
  const again = simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 11 });
  assert.deepEqual(again.completedUnits, r.completedUnits);
});

test("flow line is an order of magnitude higher volume than the workshop", () => {
  const a = simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 3 });
  const b = simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 3 });
  assert.ok(a.goodUnits > b.completedUnits * 100);
});
