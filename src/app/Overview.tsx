import { useId, useState } from "react";
import type { Snapshot as Aster } from "../aster/snapshot.ts";
import { metric, metricRows, type Snapshot } from "../core/metrics.ts";
import { indicators, stationSelection, type Workspace } from "../workspace/state.ts";
import { Chart, delta, euro, integer, Monitor, percent } from "./shared.tsx";

export type Change = (patch: Partial<Workspace>) => void;
export const periodName = (period: string, short = false) => new Date(period + "-01T00:00Z")
  .toLocaleDateString("en-GB", { month: short ? "short" : "long", year: short ? undefined : "numeric", timeZone: "UTC" });
const amount = (value: number) => "€" + (value / 1e6).toFixed(2) + "M";
const sign = (value: number) => value < 0 ? "−" : value > 0 ? "+" : "";
const variance = (value: number) => sign(value) + euro(Math.abs(value));
function series(data: Aster, id: string, months: string[]) {
  const values = data.metrics.find(m => m.id === id)!.values;
  return months.map(month => values[month]);
}

function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values), span = Math.max(...values) - min || 1;
  const points = values.map((value, i) => [i * 80 / (values.length - 1), 26 - (value - min) / span * 22]);
  return <svg className="spark" aria-hidden="true" viewBox="-2 0 86 31">
    <path d={"M" + points.join(" L") + " V30 H0Z"} fill="currentColor" opacity=".09" />
    <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="80" cy={points.at(-1)![1]} r="2.6" fill="currentColor" />
  </svg>;
}

interface CloseProps { aster: Aster; months: string[]; change: Change }
function Indicators({ aster, months, change, ids }: CloseProps & { ids: Workspace["indicators"] }) {
  return <div className="indicators" data-count={ids.length}>{ids.map(id => {
    const title = indicators[id];
    const rate = aster.metrics.find(m => m.id === id)!.unit === "%";
    const values = series(aster, id, months);
    const current = values.at(-1)!;
    const previous = values.at(-2);
    const diff = previous === undefined || (!rate && !previous) ? null :
      (current - previous) * 100 / (rate ? 1 : Math.abs(previous));
    return <button className="indicator" key={id} onClick={() => change({ route: "aster", metric: id })}>
      <span>{title}<span aria-hidden="true">↗</span></span>
      <strong key={current}>{id === "output" || id === "shipped" ? integer(current) : rate ? (current * 100).toFixed(2) + "%" : amount(current)}</strong>
      <span>{diff === null ? <small>{previous === undefined ? "First close" : "No comparison"}</small> : <span className={diff < 0 ? "down" : "up"}>
        {sign(diff) + Math.abs(diff).toFixed(1) + (rate ? " pp" : "%")}</span>}
        <Spark values={values} /></span>
    </button>;
  })}</div>;
}

function Revenue({ aster, months, change }: CloseProps) {
  const gradient = useId();
  const actual = series(aster, "revenue", months);
  const plan = months.map(month => aster.plants.filter(p => p.period === month).reduce((sum, p) => sum + p.plan, 0));
  const [hover, inspect] = useState<number>();
  const index = hover ?? months.length - 1;
  const period = months[index];
  const extent = [...actual, ...plan];
  const low = Math.floor(Math.min(...extent) / 1e6) - 1;
  const step = Math.max(1, Math.ceil((Math.max(...extent) / 1e6 - low) / 4));
  const x = (i: number) => months.length > 1 ? i / (months.length - 1) * 100 : 50;
  const y = (v: number) => 100 - (v / 1e6 - low) * 25 / step;
  const path = (rows: number[]) => "M" + rows.map((v, i) => x(i) + "," + y(v)).join(" L");
  return <section className="panel trend">
    <div className="between">
      <h2>Revenue vs plan</h2>
      <div className="legend"><span>Actual</span><span>Plan</span></div>
    </div>
    <div className="readout" aria-live="polite">
      {periodName(period)} · <b>{amount(actual[index])}</b> <span className={actual[index] >= plan[index] ? "up" : "down"}>
        {variance(actual[index] - plan[index])} vs plan</span>
    </div>
    <div className="plot" onMouseLeave={() => inspect(undefined)} onBlur={() => inspect(undefined)}>
      {[0, 1, 2, 3, 4].map(t => <div className="gridline" style={{ bottom: t * 25 + "%" }} key={t}>
        <small>€{low + step * t}M</small></div>)}
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity=".015"/>
        </linearGradient></defs>
        <path d={path(actual) + " V100 H0 Z"} fill={"url(#" + gradient + ")"} />
        <path d={path(plan)} stroke="var(--goal)" strokeDasharray="5 5" strokeWidth="2" fill="none" />
        <path d={path(actual)} stroke="currentColor" strokeWidth="3" strokeLinejoin="round" fill="none"/>
      </svg>
      {months.map((m, i) => <button key={m} className="point" data-active={index === i}
        style={{ left: x(i) + "%", width: Math.min(12, 100 / months.length) + "%" }}
        aria-label={periodName(m) + " revenue " + amount(actual[i]) + ", plan " + amount(plan[i]) + ". Open close"}
        onClick={() => change({ month: m, route: "aster", metric: "revenue" })} onMouseEnter={() => inspect(i)} onFocus={() => inspect(i)}>
        <i style={{ top: y(actual[i]) + "%" }} />
        <small>{periodName(m, true)}</small>
      </button>)}
    </div>
    <div className="between"><small>{months.length} monthly {months.length === 1 ? "close" : "closes"} · EUR</small>
      <button className="link" onClick={() => change({ route: "wiki", page: "briefs/" + months.at(-1) })}>Board review →</button>
    </div>
  </section>;
}

function Plants({ aster, months, change }: CloseProps) {
  const plants = aster.plants.filter(p => p.period === months.at(-1)).sort((a, b) => b.revenue - a.revenue);
  const max = Math.max(...plants.flatMap(p => [p.revenue, p.plan])) * 1.05;
  return <section className="panel plants">
    <h2>Plant performance</h2>
    <div className="readout">Revenue · variance to plan</div>
    {plants.map(p => <button key={p.id} onClick={() => change({ route: "wiki", page: "plants/" + p.id.toLowerCase() })}>
      <span>{p.name} <b>{amount(p.revenue)}</b> <strong className={p.revenue >= p.plan ? "up" : "down"}>{variance(p.revenue - p.plan)}</strong></span>
      <span className="track"><i style={{ width: p.revenue / max * 100 + "%" }} /><em style={{ left: p.plan / max * 100 + "%" }} /></span>
    </button>)}
    <div className="between"><small>│ Plan marker</small><button className="link" onClick={() => change({ route: "aster" })}>Explore Aster →</button></div>
  </section>;
}

function Recovery({ aster, months, change }: CloseProps) {
  const month = months.at(-1)!;
  const baseline = aster.feeds.find(f => f.period === month && f.id === "baseline");
  const recovery = aster.feeds.find(f => f.period === month && f.id === "recovery");
  if (!baseline || !recovery) return null;
  const selection = stationSelection(aster, month, recovery.id);
  const station = recovery.stations.find(s => s.line === selection.asterLine && s.availability !==
    baseline.stations.find(b => b.station === s.station)?.availability);
  if (!station) return null;
  return <section className="opportunity between">
    <div><div className="eyebrow">Aster · {selection.asterLine} {station.stage}</div>
      <b>{delta(recovery.good - baseline.good)} good units</b> at {Math.round(station.availability * 100)}% availability
      <small>Modeled EBIT {variance(recovery.ebit - baseline.ebit)} before costs · no investment approval</small>
    </div>
    <button onClick={() => change({ ...selection, route: "stations" })}>Review recovery →</button>
  </section>;
}

export function Operations({ data, change, state, baseline }: BoardProps) {
  const { flow, shop } = data;
  return <section>
    <div className="between section-heading"><h2>Nordlicht Optik</h2><small>30-day simulation · {state.scenario ? "Scenario" : "Baseline"}</small></div>
    <div className="line-cards">
      <button onClick={() => change({ route: "production", line: "a" })}>
        <svg aria-hidden="true" viewBox="0 0 64 48">
          <path d="M5 22l6-14h7m41 14L53 8h-7M27 24q5-4 10 0M3 19q13-4 24 1c2 22-24 23-24 0Zm34 1q12-5 24-1c0 23-26 23-24 1Z"/>
          <path d="M9 24l4-1m30 1 4-1" />
        </svg>
        <span><small>A · Klarblick eyeglasses</small><strong>{integer(flow.goodUnits)} <small>good units</small></strong>
          <small>{percent(metric("flow.oee").read(data))} mean OEE · {percent(flow.yield)} yield</small>
          {state.scenario?.line === "a" && <b>{delta(flow.goodUnits - baseline.flow.goodUnits)} vs baseline</b>}
        </span><span aria-hidden="true">↗</span>
      </button>
      <button onClick={() => change({ route: "production", line: "b" })}>
        <svg aria-hidden="true" viewBox="0 0 64 48">
          <path d="M15 45h35M19 45v-5h26v5M27 40C8 32 19 8 34 15M36 40q9-4 9-13M32 29h17M40 4l8 5-10 15-8-5zM41 3l8 5M33 21l-3 5M24 33h11"/>
          <circle cx="22" cy="21" r="3"/>
        </svg>
        <span><small>B · Lumina microscopes</small><strong>{integer(shop.completedUnits)} <small>orders</small></strong>
          <small>{percent(shop.onTimeDelivery)} on time · {shop.wip} in progress · {(shop.avgCycleMin / 1440).toFixed(1)} days</small>
          {state.scenario?.line === "b" && <b>{delta(shop.completedUnits - baseline.shop.completedUnits)} vs baseline</b>}
        </span><span aria-hidden="true">↗</span>
      </button>
    </div>
  </section>;
}

interface BoardProps {
  data: Snapshot; aster?: Aster; state: Workspace; change: Change; baseline: Pick<Snapshot, "flow" | "shop">;
}
export function Overview(props: BoardProps) {
  const { state, change, data, aster } = props;
  const months = aster?.months.filter(m => m <= state.month).slice(-12) ?? [];
  const monitors = state.registry.list().filter(m => !m.bundled && m.status === "active");
  return <div className="board">{state.panels.map(id => {
    switch (id) {
      case "indicators": return aster && <Indicators key={id} ids={state.indicators} {...{ aster, months, change }} />;
      case "performance": return aster && <div key={id} className="performance">
        <Revenue key={state.month} {...{ aster, months, change }} /><Plants {...{ aster, months, change }} />
        <Recovery {...{ aster, months, change }} />
      </div>;
      case "production": return <Operations key={id} {...props} />;
      case "forecast": return <section key={id} className="strip">
        <div><div className="eyebrow">Independent cash forecast</div><h2>{euro(data.finance.series.cash.at(-1)!)} at month 24</h2></div>
        <Chart data={data.finance.series.cash} label="24-month closing cash trend" />
        <button onClick={() => change({ route: "finance" })}>Explore forecast →</button>
      </section>;
      case "monitors": return <section key={id}>
        <div className="between section-heading"><h2>Monitors</h2><button onClick={() => change({ route: "studio" })}>Manage monitors →</button></div>
        {!monitors.length && <p>No active monitors. Activate one in Tool studio or ask Meridian to build one.</p>}
        <div className="row">{monitors.map(({ manifest }) => <section key={manifest.id} className="panel">
          <h2>{manifest.name}</h2><Monitor rows={metricRows(manifest.metrics, data)} />
        </section>)}</div>
      </section>;
    }
  })}</div>;
}
