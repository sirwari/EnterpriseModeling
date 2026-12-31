import type { Snapshot, Watch } from "./snapshot.ts";

// The five Forma definitions are scoped to the monthly baseline. No watch
// recomputes financial or quality observations for an alternative scenario.
export function watchPayload(data: Snapshot, tool: Watch, month: string) {
  const metric = data.metrics.find(m => m.id === tool.metric)!;
  const rows = tool.group === "month"
    ? data.months.filter(m => m <= month).map(m => ({ label: m, value: metric.values[m] }))
    : tool.group === "plant"
      ? data.plants.filter(p => p.period === month).map(p => ({ label: p.name, value: p.margin }))
      : data.lines.filter(l => l.period === month).map(l => ({ label: l.id, value: tool.metric === "oee" ? l.oee : l.scrap }));
  if (!rows.length || rows.some(r => !Number.isFinite(r.value))) throw new Error("Missing watch readings");
  return { view: tool.view, target: tool.target, alert: tool.alert, unit: metric.unit,
    rows: rows.map(r => ({ ...r, flag: tool.alert === "above" ? r.value > tool.target : r.value < tool.target })) };
}
