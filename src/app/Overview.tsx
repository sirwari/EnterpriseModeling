import type { Snapshot as Aster } from "../aster/snapshot.ts";
import { metric, metricRows, type Snapshot } from "../core/metrics.ts";
import { indicators, stationSelection, type Workspace } from "../workspace/state.ts";
import { monthlyClose } from "../workspace/close.ts";
import { type Inspection, Brief, Performance, amount, sign, variance, periodName } from "./Performance.tsx";
import { Chart, delta, euro, integer, Monitor, percent } from "./shared.tsx";

export type Change = (patch: Partial<Workspace>) => void;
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
    const title = id === "ebit" ? "Operating profit (EBIT)" : indicators[id];
    const rate = aster.metrics.find(m => m.id === id)!.unit === "%";
    const values = series(aster, id, months);
    const current = values.at(-1)!;
    const previous = values.at(-2);
    const diff = previous === undefined || (!rate && !previous) ? null :
      (current - previous) * 100 / (rate ? 1 : Math.abs(previous));
    return <button className="indicator" key={id} onClick={() => change({ route: "aster", metric: id })}>
      <span className="metric-name">{title}</span>
      <strong>{id === "output" || id === "shipped" ? integer(current) : rate ? (current * 100).toFixed(2) + "%" : amount(current)}</strong>
      <span className="metric-change">{diff === null ? <small>{previous === undefined ? "First close" : "No comparison"}</small> : <span className={diff < 0 ? "down" : "up"}>
        {sign(diff) + Math.abs(diff).toFixed(1) + (rate ? " pp" : "%")}</span>}
        {diff !== null && <small>vs {periodName(months.at(-2)!, true)}</small>}
        <Spark values={values} /></span>
    </button>;
  })}</div>;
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
  return <section className="opportunity">
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 19h4c5 0 6-14 11-14h5m-4-4 4 4-4 4M2 5h4c2 0 3 2 4 4m4 6q1 4 4 4h4m-4-4 4 4-4 4"/>
    </svg>
    <div><b>{selection.asterLine} {station.stage}</b> ·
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
  inspection: Inspection;
  data: Snapshot; aster?: Aster; state: Workspace; change: Change; baseline: Pick<Snapshot, "flow" | "shop">;
}
export function Overview(props: BoardProps) {
  const { state, change, data, aster } = props;
  const months = aster?.months.filter(m => m <= state.month).slice(-12) ?? [];
  const monitors = state.registry.list().filter(m => !m.bundled && m.status === "active");
  const first = state.panels.find(p => p === "performance" || p === "indicators");
  const summary = aster && state.panels.includes("performance") &&
    <Brief row={monthlyClose(aster, state.month)} change={change} />;
  return <div className="board">{state.panels.map(id => {
    switch (id) {
      case "indicators": return aster && <section key={id} className="scorecard">
        {first === id && summary}
        {!summary && <h2>Aster Optics · {periodName(state.month)}</h2>}
        <Indicators ids={state.indicators} {...{ aster, months, change }} />
      </section>;
      case "performance": return aster && <section key={id} className="performance">
        {first === id && summary}
        <Performance inspection={props.inspection} key={state.month} {...{ aster, months, change }} />
        <Recovery {...{ aster, months, change }} />
      </section>;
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
