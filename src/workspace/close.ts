import type { Snapshot } from "../aster/snapshot.ts";

const cents = (euros: number) => Math.round(euros * 100);

// Finance postings and sales plans are integer cents upstream. Keep the
// reconciliation exact even though the browser snapshot exposes euros.
export function monthlyClose(data: Snapshot, period: string) {
  const actual = data.metrics.find(metric => metric.id === "revenue")?.values[period];
  const plants = data.plants.filter(p => p.period === period)
    .map(p => ({ ...p, variance: (cents(p.revenue) - cents(p.plan)) / 100 }))
    .sort((a, b) => b.variance - a.variance || a.id.localeCompare(b.id));
  const target = plants.reduce((sum, p) => sum + cents(p.plan), 0);
  if (actual === undefined || !Number.isFinite(actual) || !plants.length || !(target > 0)) {
    throw new Error("Missing monthly close for " + period);
  }
  const difference = cents(actual) - target;
  return { period, plants, actual, plan: target / 100, variance: difference / 100, fraction: difference / target };
}

export type MonthlyClose = ReturnType<typeof monthlyClose>;

export function revenueScale(rows: MonthlyClose[]) {
  const extent = rows.flatMap(row => [row.actual, row.plan]);
  const min = Math.min(...extent), max = Math.max(...extent);
  const step = Math.max(1, Math.ceil((max - min) / 4e6)) * 1e6;
  const low = Math.floor(min / step) * step;
  const high = Math.max(low + step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: 1 + (high - low) / step }, (_, i) => high - i * step);
  return { ticks, y: (value: number) => 100 * (high - value) / (high - low) };
}
