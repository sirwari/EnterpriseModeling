import { monthlyClose } from "../workspace/close.ts";
import { useEffect, useState } from "react";
import type { Snapshot } from "../aster/snapshot.ts";
import { watchPayload } from "../aster/watches.ts";
import { asterWatchHtml } from "../microapps/asterWatch.ts";
import { initialWorkspace, stationSelection, type Workspace } from "../workspace/state.ts";
import { AsterWiki } from "./AsterWiki.tsx";
import { DataTable, Chart, delta, euro, Frame, integer, Kpi } from "./shared.tsx";

const money = (value: number) => value.toLocaleString("en-IE", { style: "currency", currency: "EUR" });
const pct = (value: number) => (100 * value).toFixed(2) + "%";
function format(value: number, unit: string) {
  if (unit === "%") return pct(value);
  if (unit === "€") return money(value);
  return value.toLocaleString("en-US", { maximumFractionDigits: 4 }) + " " + unit;
}

export function useAster() {
  const [data, setData] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/aster.json", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const snapshot: Snapshot = await response.json();
      if (!snapshot.wiki?.asOf || !snapshot.wiki.concepts?.length || !snapshot.months?.includes("2026-12") ||
        snapshot.metrics?.length !== 23 || !snapshot.plants?.length || !snapshot.lines?.length ||
        snapshot.tools?.length !== 5 || snapshot.feeds?.length !== 17) throw new Error();
      for (const month of snapshot.months) monthlyClose(snapshot, month);
      setData(snapshot);
    }).catch(() => { if (!controller.signal.aborted) setError("Aster snapshot unavailable. Rebuild or restart Vite."); });
    return () => controller.abort();
  }, [attempt]);
  return { data, error, retry: () => { setError(""); retry(n => n + 1); } };
}

type Change = (patch: Partial<Workspace>) => void;
interface View { data: Snapshot; state: Workspace; change: Change; read: (id: string) => void }
function Close({ data, state, change, read }: View) {
  const { month, metric: metricId, watch: watchId } = state;
  const contract = (id: string) => data.metrics.find(m => m.id === id)!;
  const metric = contract(metricId);
  const watch = data.tools.find(t => t.metric === watchId)!;
  const payload = watchPayload(data, watch, month);
  const history = data.months.filter(m => m <= month);
  return <>
    <div className="kpis">{["output", "revenue", "oee", "ebit"].map(id => {
      const m = contract(id);
      const n = m.values[month];
      return <Kpi key={id} label={m.name} value={m.unit === "€" ? euro(n) : m.unit === "%" ? pct(n) : integer(n)}
        note={m.unit === "€" ? money(n) : id === "oee" ? "Weighted by ideal capacity" : "Conforming units"} />;
    })}</div>
    <div className="row wide">
      <section className="panel">
        <div className="between"><h2>Plant close</h2><button onClick={() => read("briefs/" + month)}>Board review →</button></div>
        <DataTable label="Plant results"><thead><tr><th>Plant</th><th>Good</th><th>OEE</th><th>Revenue</th><th>vs plan</th></tr></thead>
          <tbody>{data.plants.filter(p => p.period === month).map(p => <tr key={p.id}>
            <td><button className="link" onClick={() => read("plants/" + p.id.toLowerCase())}>{p.name}</button></td>
            <td>{integer(p.output)}</td><td>{pct(p.oee)}</td><td>{euro(p.revenue)}</td><td>{money(p.revenue - p.plan)}</td>
          </tr>)}</tbody>
        </DataTable>
        <p>Line postings are in euro cents. Monthly controls can differ by up to €0.05 after rounding.</p>
      </section>
      <section className="panel">
        <div className="eyebrow">Forma · baseline through {month}</div>
        <select aria-label="Forma watch" value={watchId} onChange={e => change({ watch: e.target.value })}>
          {data.tools.map(t => <option key={t.metric} value={t.metric}>{t.name}</option>)}
        </select>
        <Frame title="Aster watch" html={asterWatchHtml} dataset="aster-watch" payload={payload}
          height={watch.view === "trend" ? 300 : payload.rows.length * 38 + 32} />
      </section>
    </div>
    <section className="panel">
      <div className="between"><h2>Metric contracts</h2>
        <select aria-label="Aster metric" value={metricId} onChange={e => change({ metric: e.target.value })}>
          {data.metrics.map(m => <option key={m.id} value={m.id}>{m.domain} · {m.name}</option>)}
        </select>
      </div>
      <p>{metric.formula} · {metric.owner} · {metric.grain} · {metric.cadence}</p>
      <div className="readout"><strong>{format(metric.values[month], metric.unit)}</strong><small>{month}</small></div>
      {history.length > 1 && <Chart label={metric.name} data={history.map(m => metric.values[m])} />}
      <div className="between"><small>{history[0]} – {month}</small><button onClick={() => read(metric.evidence)}>Definition and sources →</button></div>
      <details><summary>Reproduce in SQLite</summary><pre>{metric.sql}</pre>
        <small>{metric.source.join(" · ")} · SQL percentage results are fractions.</small>
      </details>
    </section>
  </>;
}

function Stations({ data, state, change, read }: View) {
  const { feed: month, alternative: id, asterLine: line } = state;
  const feeds = data.feeds.filter(f => f.period === month);
  const baseline = feeds.find(f => f.id === "baseline")!;
  const feed = feeds.find(f => f.id === id)!;
  const lineResult = feed.outcomes.find(o => o.line === line)!;
  const title = (key: string) => data.wiki.concepts.find(c => c.id === "scenarios/" + key)?.title ?? "Baseline";
  return <>
    <section className="panel">
      <div className="between">
        <h2>Production · station feeds</h2>
        <div className="tools">
          <select aria-label="Feed period" value={month} onChange={e => change(stationSelection(data, e.target.value, "baseline", line))}>
            {data.feeds.filter(f => f.id === "baseline").map(f => <option key={f.period}>{f.period}</option>)}
          </select>
          <select aria-label="Alternative" value={id} onChange={e => change(stationSelection(data, month, e.target.value))}>
            <option value="baseline">Baseline</option>
            {feeds.filter(f => f.id !== "baseline").map(f => <option key={f.id} value={f.id}>{title(f.id)}</option>)}
          </select>
        </div>
      </div>
      <p>Choose December for five alternatives. Each feed replaces all 36 station readings for its month.</p>
      <div className="notice">Modeled sensitivity before project costs. No investment approval or payback is implied.</div>
      <div className="kpis">
        <Kpi label="Group output" value={integer(feed.good)} note={delta(feed.good - baseline.good) + " vs baseline"} />
        <Kpi label="Group EBIT" value={euro(feed.ebit)} note={money(feed.ebit - baseline.ebit) + " vs baseline"} />
        <Kpi label={line + " · good units"} value={integer(lineResult.good)} note={"Constraint · " + lineResult.constraint} />
        <Kpi label="Group sales" value={euro(feed.revenue)} note={money(feed.revenue)} />
      </div>
      <div className="between">
        <select aria-label="Aster line" value={line} onChange={e => change({ asterLine: e.target.value })}>
          {feed.outcomes.map(o => <option key={o.line}>{o.line}</option>)}
        </select>
        <small>forma/{feed.file}</small>
      </div>
      <DataTable label="Station readings"><thead><tr><th>Station</th><th>Availability</th><th>Performance</th><th>Effective units/h</th></tr></thead>
        <tbody>{feed.stations.filter(s => s.line === line).map(s => <tr key={s.station} className={lineResult.constraint === s.station ? "focus" : ""}>
          <td><button className="link" onClick={() => read("stations/" + s.station.toLowerCase())}>{s.stage} · {s.station}</button></td>
          <td>{pct(s.availability)}</td><td>{pct(s.performance)}</td><td>{s.rate.toFixed(3)}</td>
        </tr>)}</tbody>
      </DataTable>
      <p>Station pages describe the baseline and December service history. Financial outcomes come from the matching monthly or scenario rows.</p>
      <div className="tools">
        <button onClick={() => read("lines/" + line.toLowerCase())}>Read line history</button>
        {id !== "baseline" && <button onClick={() => read("scenarios/" + id)}>Review alternative</button>}
        <button onClick={() => read("cases/coating")}>Why coating recovery plateaus →</button>
      </div>
    </section>
  </>;
}

export function Aster({ data, state, change, ask }: { data: Snapshot; state?: Workspace; change?: Change; ask?: () => void }) {
  const [local, setLocal] = useState(initialWorkspace);
  const current = state ?? local;
  const patch = change ?? (input => setLocal(previous => ({ ...previous, ...input })));
  const props: View = { data, state: current, change: patch, read: page => patch({ page, route: "wiki" }) };
  const tab = current.route === "executive" ? "aster" : current.route;
  return <>
    <div className="between switches">
      <div className="segmented" role="group" aria-label="Aster views">
        <button aria-pressed={tab === "aster"} onClick={() => patch({ route: "aster" })}>Monthly close</button>
        <button aria-pressed={tab === "stations"} onClick={() => patch({ route: "stations" })}>Station feeds</button>
        <button aria-pressed={tab === "wiki"} onClick={() => patch({ route: "wiki" })}>Knowledge</button>
      </div>
      <div className="tools">
        {tab === "aster" && <select aria-label="Reporting month" value={current.month} onChange={e => patch({ month: e.target.value })}>
          {data.months.map(m => <option key={m}>{m}</option>)}
        </select>}
        <button onClick={ask}>Ask Aster</button>
      </div>
    </div>
    {tab === "aster" && <Close {...props} />}
    {tab === "stations" && <Stations {...props} />}
    {tab === "wiki" && <AsterWiki data={data} id={current.page} select={props.read} />}
    <p>Snapshot · {data.wiki.asOf} · Below-monthly allocations are illustrative and cannot establish causality.</p>
  </>;
}
