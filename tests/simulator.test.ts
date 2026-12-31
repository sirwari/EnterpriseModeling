import { describe, it, expect } from "vitest";
import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE, mulberry32 } from "../src/model/optics/simulator.ts";

describe("optics simulator", () => {
  it("seeded rng is deterministic", () => {
    const a = mulberry32(42), b = mulberry32(42);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
  });

  it("glasses flow line yields plausible board numbers", () => {
    const r = simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 7 });
    expect(r.kind).toBe("flow");
    expect(r.goodUnits).toBeGreaterThan(20_000);
    expect(r.goodUnits).toBeLessThan(60_000);
    expect(r.yield).toBeGreaterThan(0.95);
    expect(r.yield).toBeLessThanOrEqual(1);
    expect(r.bottleneck).toBeTruthy();
    for (const s of r.stations) {
      expect(s.oee).toBeGreaterThanOrEqual(0);
      expect(s.oee).toBeLessThanOrEqual(1);
      expect(s.runMin + s.downMin + s.blockedMin + s.starvedMin).toBeGreaterThan(0);
    }
    expect(simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 7 }).goodUnits).toBe(r.goodUnits);
  });

  it("microscope job shop shows workshop dynamics", () => {
    const r = simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 11 });
    expect(r.kind).toBe("jobshop");
    expect(r.completedUnits).toBeGreaterThan(50);
    expect(r.completedUnits).toBeLessThan(400);
    expect(r.avgCycleMin).toBeGreaterThan(0);
    expect(r.onTimeDelivery).toBeGreaterThanOrEqual(0);
    expect(r.onTimeDelivery).toBeLessThanOrEqual(1);
    for (const s of r.stations) {
      expect(s.utilization).toBeGreaterThanOrEqual(0);
      expect(s.utilization).toBeLessThanOrEqual(1.0001);
    }
    expect(simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 11 }).completedUnits).toBe(r.completedUnits);
  });

  it("flow line runs an order of magnitude higher volume than the workshop", () => {
    const a = simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 3 });
    const b = simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 3 });
    expect(a.goodUnits).toBeGreaterThan(b.completedUnits * 100);
  });
});
