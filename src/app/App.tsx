import { Aster, AsterSummary, useAster } from "./Aster.tsx";
import { lazy, Suspense, useMemo, useState } from "react";
import { GLASSES_LINE, MICROSCOPE_LINE, simulateFlowLine, simulateJobShop } from "../model/optics/simulator.ts";
import { flowScenario, shopScenario, type Scenario } from "../modules/production/scenario.ts";
import { forecast } from "../modules/finance/scenario.ts";
import { metric, metricRows, type Snapshot } from "../core/metrics.ts";
import { ModuleRegistry } from "../core/modules.ts";
import { Chart, Kpi, Monitor, integer, percent, delta, euro } from "./shared.tsx";
import { AgentPanel } from "./AgentPanel.tsx";
import { Finance, financeDefaults } from "./Finance.tsx";
import { Models, Studio, Inbox, type Review } from "./Studio.tsx";

const Production3D = lazy(() => import("./Production3D.tsx").then(m => ({ default: m.Production3D })));
const baseFlow = simulateFlowLine();
const baseShop = simulateJobShop();
const views = {
  executive: ["Executive overview", "Synthetic enterprise snapshots and independent plant simulations", "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
  aster: ["Aster Optics", "Enterprise knowledge lab · January 2025 – December 2026", "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15"],
  production: ["Production", "Select a line and compare capacity against the 30-day baseline.", "M3 21V9l6 4V9l6 4V3h5l1 18z M7 17h1m4 0h1m4 0h1"],
  finance: ["Financial insight", "24-month cash cycle · independent synthetic assumptions · EUR", "M3 20V4m0 16h18 M7 15l4-5 4 2 6-8"],
  ingestion: ["Ingestion", "Local file review · inspect data quality before import", "M3 14v6h18v-6 M12 3v12m-5-5 5 5 5-5"],
  models: ["Models", "Default runs · parameters, outputs and invariant definitions", "M12 2 2 7l10 5 10-5z M2 12l10 5 10-5M2 17l10 5 10-5"],
  studio: ["Tool studio", "Review module permissions and activate read-only monitors.", "M3 6h6m4 0h8M3 18h10m4 0h4M9 3h4v6H9zM13 15h4v6h-4z"],
};
type Tab = keyof typeof views;

function Overview({ data, scenario, open }: { data: Snapshot; scenario: Scenario | null; open: (tab: Tab) => void }) {
  const { flow, shop, finance } = data;
  return <>
    <div className="kpis">
      <Kpi label="Good output · A" value={integer(flow.goodUnits)}
        note={scenario?.line === "a" ? delta(flow.goodUnits - baseFlow.goodUnits) + " vs baseline" : percent(flow.yield) + " yield"} />
      <Kpi label="Mean station OEE · A" value={percent(metric("flow.oee").read(data))} note={"Bottleneck · " + flow.bottleneck} />
      <Kpi label="Completed orders · B" value={integer(shop.completedUnits)}
        note={scenario?.line === "b" ? delta(shop.completedUnits - baseShop.completedUnits) + " vs baseline" : shop.wip + " in progress"} />
      <Kpi label="On-time delivery · B" value={percent(shop.onTimeDelivery)} note={(shop.avgCycleMin / 1440).toFixed(1) + " days per order"} />
    </div>
    <div className="row">
      <section className="panel">
        <div className="eyebrow">Line A · Flow line</div>
        <h2>Klarblick eyeglasses</h2>
        <table><thead><tr><th>Station</th><th>Avail.</th><th>Perf.</th><th>Quality</th><th>OEE</th></tr></thead>
          <tbody>{flow.stations.map(s => <tr key={s.id} className={s.id === flow.bottleneck ? "focus" : ""}>
            <td>{s.name}</td><td>{percent(s.availability)}</td><td>{percent(s.performance)}</td><td>{percent(s.quality)}</td><td><b>{percent(s.oee)}</b></td>
          </tr>)}</tbody>
        </table>
      </section>
      <section className="panel">
        <div className="eyebrow">Line B · Workshop</div>
        <h2>Lumina microscopes</h2>
        <table><thead><tr><th>Station</th><th>Utilization</th><th>Avg queue</th><th>Ops</th></tr></thead>
          <tbody>{shop.stations.map(s => <tr key={s.id}>
            <td>{s.name}</td><td><span className="bar"><i style={{ transform: "scaleX(" + s.utilization + ")" }} /></span>{percent(s.utilization)}</td>
            <td>{s.queueAvg.toFixed(1)}</td><td>{s.completed}</td>
          </tr>)}</tbody>
        </table>
        <p>{shop.arrived} arrivals · {shop.reworkOps} rework loops · {shop.wip} in progress</p>
      </section>
    </div>
    <section className="strip">
      <div><div className="eyebrow">Independent cash forecast</div><h2>{euro(finance.series.cash.at(-1)!)} at month 24</h2></div>
      <Chart data={finance.series.cash} label="24-month closing cash trend" />
      <button onClick={() => open("finance")}>Explore forecast →</button>
    </section>
  </>;
}

function ScenarioControls({ line, apply }: { line: "a" | "b"; apply: (input: Scenario) => void }) {
  const [station, setStation] = useState(line === "a" ? "coating" : "alignment");
  const [value, setValue] = useState(line === "a" ? 90 : 3);
  const stations = line === "a" ? GLASSES_LINE.stations : MICROSCOPE_LINE.stations;
  return <div className="tools controls">
    <select aria-label="Station" value={station} onChange={e => setStation(e.target.value)}>
      {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
    <label>{line === "a" ? "Availability " + value + "%" : value + " servers"}
      <input type="range" min={line === "a" ? 0 : 1} max={line === "a" ? 100 : 10} value={value}
        onChange={e => setValue(+e.target.value)} />
    </label>
    <button className="primary" onClick={() => apply(line === "a" ? { line, station, availability: value / 100 } : { line, station, servers: value })}>Apply scenario</button>
  </div>;
}

export default function App() {
  const aster = useAster();
  const [registry] = useState(() => new ModuleRegistry());
  const [tab, open] = useState<Tab>("executive");
  const [line, setLine] = useState<"a" | "b">("a");
  const [reviews, update] = useState<Review[]>([]);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [params, change] = useState(financeDefaults);
  const flow = useMemo(() => scenario?.line === "a" ? flowScenario(scenario) : baseFlow, [scenario]);
  const shop = useMemo(() => scenario?.line === "b" ? shopScenario(scenario) : baseShop, [scenario]);
  const finance = useMemo(() => forecast(params), [params]);
  const data = { flow, shop, finance };
  const apply = (input: Scenario) => { setScenario(input); setLine(input.line); };
  return <div className="app">
    <aside>
      <div className="brand"><svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1.6">
        {[0, 60, 120].map(a => <ellipse key={a} cx="15" cy="15" rx="7" ry="14" transform={`rotate(${a} 15 15)`} />)}
      </svg>Meridian</div>
      <nav aria-label="Workspace">{(Object.keys(views) as Tab[]).map(id => <button key={id}
        aria-current={tab === id ? "page" : undefined} onClick={() => open(id)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d={views[id][2]} /></svg>{views[id][0]}
      </button>)}</nav>
      <div className="foot">Enterprise Modeling Suite</div>
    </aside>
    <div className="workspace">
      <header>
        <strong>{tab === "aster" ? "Aster Optics" : tab === "executive" ? "Enterprise workspace" : "Nordlicht Optik"}</strong><span className="badge">Synthetic demo</span>
        {tab !== "aster" && scenario && <><span className="scenario">scenario: {scenario.station} · {scenario.line === "a" ? percent(scenario.availability) : scenario.servers + " servers"}</span>
          <button onClick={() => setScenario(null)}>Reset to baseline</button></>}
      </header>
      <main>
        <h1>{views[tab][0]}</h1><p className="sub">{views[tab][1]}</p>
        {(tab === "executive" || tab === "aster") && !aster.data && <p role="status">{aster.error || "Loading Aster Optics…"}</p>}
        {tab === "aster" && aster.data && <Aster data={aster.data} />}
        {tab === "executive" && <>
          {aster.data && <AsterSummary data={aster.data} open={() => open("aster")} />}
          <h2 className="sub">Nordlicht Optik · 30-day simulation</h2>
          <Overview data={data} open={open} scenario={scenario} />
        </>}
        {tab === "production" && <>
          <div className="between switches">
            <div className="tools">
              <button aria-pressed={line === "a"} onClick={() => setLine("a")}>Line A · Eyeglasses</button>
              <button aria-pressed={line === "b"} onClick={() => setLine("b")}>Line B · Microscopes</button>
            </div>
            <ScenarioControls line={line} key={line} apply={apply} />
          </div>
          <div className="plant">
            <div className="between">
              <strong>{line === "a" ? integer(flow.goodUnits) + " good units · " + delta(flow.goodUnits - baseFlow.goodUnits) + " vs baseline"
                : shop.completedUnits + " orders · " + delta(shop.completedUnits - baseShop.completedUnits) + " vs baseline · " + integer(shop.avgCycleMin) + " min cycle"}</strong>
              <span>{line === "a" ? "Bottleneck · " + flow.bottleneck : shop.wip + " in progress"}</span>
            </div>
            <Suspense fallback={<div className="stage">Loading plant…</div>}><Production3D line={line} flow={flow} shop={shop} /></Suspense>
          </div>
          <div className="row">
            <AgentPanel module="production" apply={apply} />
            <section className="panel"><h2>Line performance</h2>
              <p>Mean station readings · sandboxed monitor</p>
              <Monitor rows={metricRows(registry.active("production").metrics, data)} />
            </section>
          </div>
        </>}
        {tab === "finance" && <Finance params={params} change={change} result={finance} ids={registry.active("finance").metrics} />}
        {tab === "models" && <Models />}
        {tab === "ingestion" && <Inbox items={reviews} update={update} />}
        {tab === "studio" && <Studio registry={registry} data={data} />}
      </main>
    </div>
  </div>;
}
