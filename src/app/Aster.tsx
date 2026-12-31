import { useEffect, useState } from "react";
import type { Snapshot } from "../aster/snapshot.ts";
import { watchPayload } from "../aster/watches.ts";
import { asterWatchHtml } from "../microapps/asterWatch.ts";
import { AgentPanel } from "./AgentPanel.tsx";
import { AsterWiki } from "./AsterWiki.tsx";
import { Chart, delta, euro, Frame, integer, Kpi } from "./shared.tsx";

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
  useEffect(() => {
    const controller = new AbortController();
    fetch("/aster.json", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const snapshot: Snapshot = await response.json();
      if (!snapshot.wiki?.asOf || !snapshot.months?.length || snapshot.metrics?.length !== 23) throw new Error();
      setData(snapshot);
    }).catch(() => { if (!controller.signal.aborted) setError("Aster snapshot unavailable. Rebuild or restart Vite."); });
    return () => controller.abort();
  }, []);
  return { data, error };
}

export function AsterSummary({ data, open }: { data: Snapshot; open: () => void }) {
  const last = data.months.at(-1)!;
  const get = (id: string) => data.metrics.find(m => m.id === id)!.values[last];
  return <section className="strip summary">
    <div><div className="eyebrow">Aster Optics · {last}</div><h2>{integer(get("output"))} good units</h2></div>
    <div><div className="eyebrow">Group revenue</div><h2>{euro(get("revenue"))}</h2></div>
    <div><div className="eyebrow">Fleet OEE</div><h2>{pct(get("oee"))}</h2></div>
    <button onClick={open}>Explore Aster →</button>
  </section>;
}

type Read = (id: string) => void;
function Close({ data, month, read }: { data: Snapshot; month: string; read: Read }) {
  const [metricId, changeMetric] = useState("oee");
  const [watchId, changeWatch] = useState("margin");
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
        <table><thead><tr><th>Plant</th><th>Good</th><th>OEE</th><th>Revenue</th><th>vs plan</th></tr></thead>
          <tbody>{data.plants.filter(p => p.period === month).map(p => <tr key={p.id}>
            <td><button onClick={() => read("plants/" + p.id.toLowerCase())}>{p.name}</button></td>
            <td>{integer(p.output)}</td><td>{pct(p.oee)}</td><td>{euro(p.revenue)}</td><td>{money(p.revenue - p.plan)}</td>
          </tr>)}</tbody>
        </table>
        <p>Line postings are in euro cents. Monthly controls can differ by up to €0.05 after rounding.</p>
      </section>
      <section className="panel">
        <div className="eyebrow">Forma · baseline through {month}</div>
        <select aria-label="Forma watch" value={watchId} onChange={e => changeWatch(e.target.value)}>
          {data.tools.map(t => <option key={t.metric} value={t.metric}>{t.name}</option>)}
        </select>
        <Frame title="Aster watch" html={asterWatchHtml} dataset="aster-watch" payload={payload}
          height={watch.view === "trend" ? 300 : payload.rows.length * 38 + 32} />
      </section>
    </div>
    <section className="panel">
      <div className="between"><h2>Metric contracts</h2>
        <select aria-label="Aster metric" value={metricId} onChange={e => changeMetric(e.target.value)}>
          {data.metrics.map(m => <option key={m.id} value={m.id}>{m.domain} · {m.name}</option>)}
        </select>
      </div>
      <p>{metric.formula} · {metric.owner} · {metric.grain} · {metric.cadence}</p>
      <strong>{format(metric.values[month], metric.unit)}</strong>
      {history.length > 1 && <Chart label={metric.name} data={history.map(m => metric.values[m])} />}
      <div className="between"><small>{history[0]} – {month}</small><button onClick={() => read(metric.evidence)}>Definition and sources →</button></div>
      <details><summary>Reproduce in SQLite</summary><pre>{metric.sql}</pre>
        <small>{metric.source.join(" · ")} · SQL percentage results are fractions.</small>
      </details>
    </section>
  </>;
}

function Stations({ data, read }: { data: Snapshot; read: Read }) {
  const [month, setMonth] = useState(data.months.at(-1)!);
  const [id, setId] = useState("baseline");
  const [line, setLine] = useState("AA-02");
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
          <select aria-label="Feed period" value={month} onChange={e => { setMonth(e.target.value); setId("baseline"); }}>
            {data.feeds.filter(f => f.id === "baseline").map(f => <option key={f.period}>{f.period}</option>)}
          </select>
          <select aria-label="Alternative" value={id} onChange={e => {
            const next = feeds.find(f => f.id === e.target.value)!;
            setId(next.id);
            const changed = next.stations.find(s => {
              const base = baseline.stations.find(b => b.station === s.station)!;
              return s.availability !== base.availability || s.performance !== base.performance;
            });
            if (changed) setLine(changed.line);
          }}>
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
        <select aria-label="Aster line" value={line} onChange={e => setLine(e.target.value)}>
          {feed.outcomes.map(o => <option key={o.line}>{o.line}</option>)}
        </select>
        <small>forma/{feed.file}</small>
      </div>
      <table><thead><tr><th>Station</th><th>Availability</th><th>Performance</th><th>Effective units/h</th></tr></thead>
        <tbody>{feed.stations.filter(s => s.line === line).map(s => <tr key={s.station} className={lineResult.constraint === s.station ? "focus" : ""}>
          <td><button onClick={() => read("stations/" + s.station.toLowerCase())}>{s.stage} · {s.station}</button></td>
          <td>{pct(s.availability)}</td><td>{pct(s.performance)}</td><td>{s.rate.toFixed(3)}</td>
        </tr>)}</tbody>
      </table>
      <p>Station pages describe the baseline and December service history. Financial outcomes come from the matching monthly or scenario rows.</p>
      <div className="tools">
        <button onClick={() => read("lines/" + line.toLowerCase())}>Read line history</button>
        {id !== "baseline" && <button onClick={() => read("scenarios/" + id)}>Review alternative</button>}
        <button onClick={() => read("cases/coating")}>Why coating recovery plateaus →</button>
      </div>
    </section>
  </>;
}

const tabs = ["Monthly close", "Station feeds", "Knowledge", "Ask Aster"] as const;
export function Aster({ data }: { data: Snapshot }) {
  const [tab, open] = useState<typeof tabs[number]>("Monthly close");
  const [month, setMonth] = useState(data.months.at(-1)!);
  const [id, select] = useState(data.wiki.start[0]);
  const read = (key: string) => { select(key); open("Knowledge"); };
  return <>
    <div className="between switches">
      <div className="tools">{tabs.map(t => <button key={t} aria-pressed={tab === t} onClick={() => open(t)}>{t}</button>)}</div>
      {tab === "Monthly close" && <select aria-label="Reporting month" value={month} onChange={e => setMonth(e.target.value)}>
        {data.months.map(m => <option key={m}>{m}</option>)}
      </select>}
    </div>
    {tab === "Monthly close" && <Close data={data} month={month} read={read} />}
    {tab === "Station feeds" && <Stations data={data} read={read} />}
    {tab === "Knowledge" && <AsterWiki data={data} id={id} select={select} />}
    {tab === "Ask Aster" && <AgentPanel module="aster" />}
    <p>Snapshot · {data.wiki.asOf} · Below-monthly allocations are illustrative and cannot establish causality.</p>
  </>;
}
