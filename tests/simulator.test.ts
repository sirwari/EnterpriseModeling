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

describe("workload and material balances", () => {
  it("preserves demand between capacity alternatives and reconciles every job", () => {
    const base = simulateJobShop();
    expect(base).toMatchObject({ arrived: 282, completedUnits: 201, avgCycleMin: 7066, wip: 81 });
    const alternative = simulateJobShop({ ...MICROSCOPE_LINE,
      stations: MICROSCOPE_LINE.stations.map(s => s.id === "alignment" ? { ...s, servers: 3 } : s) });
    expect(alternative).toMatchObject({ arrived: base.arrived, completedUnits: 203, avgCycleMin: 6859 });
    for (const result of [base, alternative]) {
      expect(result.arrived).toBe(result.completedUnits + result.wip);
      expect(result.stations.reduce((n, s) => n + s.queueHistory.at(-1)! + s.active, 0)).toBe(result.wip);
      for (const station of result.stations) {
        expect(station.completed).toBeGreaterThan(0);
        expect(station.queueHistory).toHaveLength(30);
        expect(station.queueHistory.every(n => n >= 0 && Number.isInteger(n))).toBe(true);
      }
    }
    expect(alternative.stations[4].queueHistory).not.toEqual(base.stations[4].queueHistory);
    expect(alternative.stations[4].queueAvg).toBeLessThan(base.stations[4].queueAvg);
  });

  it("balances opening buffers, input, scrap, output and closing WIP", () => {
    const flow = simulateFlowLine();
    expect(flow.goodUnits).toBe(50776);
    const opening = (flow.stations.length - 1) * GLASSES_LINE.initialBuffer;
    expect(opening + flow.stations[0].units).toBe(flow.goodUnits + flow.wip + flow.stations.reduce((sum, s) => sum + s.scrap, 0));
    for (const s of flow.stations) {
      expect(s.good + s.scrap).toBe(s.units);
      expect(s.runMin + s.blockedMin + s.downMin + s.starvedMin).toBe(flow.minutes);
    }
    expect(() => simulateFlowLine(undefined, { minutes: 0 })).toThrow();
    const stopped = simulateFlowLine({ ...GLASSES_LINE, stations: GLASSES_LINE.stations.map(s => ({ ...s, availability: 0 })) });
    expect(stopped.goodUnits).toBe(0);
  });
});

it("rejects impossible buffers, shifts and service times and accounts for scrap at multiple stages", () => {
  expect(() => simulateFlowLine({ ...GLASSES_LINE, initialBuffer: 121 })).toThrow();
  expect(() => simulateJobShop({ ...MICROSCOPE_LINE, shiftMinutes: 1441 })).toThrow();
  expect(() => simulateJobShop({ ...MICROSCOPE_LINE, minServiceMinutes: 0 })).toThrow();
  const result = simulateFlowLine({ ...GLASSES_LINE, stations: GLASSES_LINE.stations.map(s => ({ ...s, scrapRate: 0.1 })) });
  expect(result.yield).toBeCloseTo(result.stations.reduce((n, s) => n * s.good / s.units, 1));
  expect(result.yield).toBeLessThan(0.6);
});
