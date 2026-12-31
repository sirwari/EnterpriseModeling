import { expect, it } from "vitest";
import { monthlyClose, revenueScale } from "../src/workspace/close.ts";
import { buildSnapshot } from "../src/aster/snapshot.ts";

const data = buildSnapshot();

it("reconciles all monthly revenue variances in cents without sorting the source", () => {
  const before = data.plants.slice();
  for (const month of data.months) {
    const row = monthlyClose(data, month);
    expect(row.plants.reduce((sum, p) => sum + Math.round(p.variance * 100), 0)).toBe(Math.round(row.variance * 100));
    expect(row.fraction).toBeCloseTo(row.variance / row.plan, 10);
  }
  expect(data.plants).toEqual(before);
  const dec = monthlyClose(data, "2026-12");
  expect(dec).toMatchObject({ actual: 49509978.77, plan: 48465600, variance: 1044378.77 });
  expect(dec.plants.map(p => [p.name, p.variance])).toEqual([["Jena", 532095.81], ["Dresden", 526229.08], ["Aalen", -13946.12]]);
  expect(() => monthlyClose(data, "2027-01")).toThrow();
});

it("keeps plan and actual inside the plot for every window, including a flat first close", () => {
  const history = data.months.map(month => monthlyClose(data, month));
  for (let end = 1; end <= history.length; end++) {
    for (const width of [6, 12]) {
      const rows = history.slice(Math.max(0, end - width), end);
      const axis = revenueScale(rows);
      expect(axis.ticks.length).toBeLessThanOrEqual(6);
      expect(axis.ticks.map(axis.y).at(-1)).toBe(100);
      for (const { plan, actual } of rows) for (const amount of [plan, actual]) {
        expect(axis.y(amount)).toBeGreaterThanOrEqual(0);
        expect(axis.y(amount)).toBeLessThanOrEqual(100);
      }
    }
  }
  expect(revenueScale([{ ...history[0], actual: 1000000, plan: 1000000 }]).y(1000000)).toBe(100);
});
