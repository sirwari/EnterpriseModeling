import { Aster, useAster } from "./Aster.tsx";
import { lazy, Suspense, useEffect, useRef, useMemo, useState } from "react";
import { GLASSES_LINE, MICROSCOPE_LINE, simulateFlowLine, simulateJobShop } from "../model/optics/simulator.ts";
import { flowScenario, shopScenario } from "../modules/production/scenario.ts";
import { forecast } from "../modules/finance/scenario.ts";
import { metricRows, type Snapshot } from "../core/metrics.ts";
import { initialWorkspace, panels, type Workspace, type Route } from "../workspace/state.ts";
import { workspaceContext } from "../workspace/context.ts";
import { periodName } from "./Performance.tsx";
import { Overview, type Change } from "./Overview.tsx";
import { DataTable, Monitor, integer, percent, delta } from "./shared.tsx";
import { AgentPanel } from "./AgentPanel.tsx";
import { Finance } from "./Finance.tsx";
import { ModelList, Studio, Inbox, useModels, type Review } from "./Studio.tsx";

const Production3D = lazy(() => import("./Production3D.tsx").then(m => ({ default: m.Production3D })));
const baseFlow = simulateFlowLine();
const baseShop = simulateJobShop();
const views = {
  executive: ["Executive overview", "Aster Optics · Monthly close and change from prior month", "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
  aster: ["Aster Optics", "Enterprise knowledge lab · January 2025 – December 2026", "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15"],
  stations: ["Station feeds", "Aster Optics · monthly operating assumptions and modeled sensitivities", "M4 20V8h4v12zm6 0V4h4v16zm6 0V11h4v9z"],
  wiki: ["Knowledge wiki", "Aster Optics · follow sources and inspect lifecycle status", "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"],
  production: ["Production", "Select a line and compare capacity against the 30-day baseline.", "M3 21V9l6 4V9l6 4V3h5l1 18z M7 17h1m4 0h1m4 0h1"],
  finance: ["Financial insight", "24-month cash cycle · independent synthetic assumptions · EUR", "M3 20V4m0 16h18 M7 15l4-5 4 2 6-8"],
  ingestion: ["Ingestion", "Local file review · inspect data quality before import", "M3 14v6h18v-6 M12 3v12m-5-5 5 5 5-5"],
  models: ["Models", "Default runs · parameters, outputs and invariant definitions", "M12 2 2 7l10 5 10-5z M2 12l10 5 10-5M2 17l10 5 10-5"],
  studio: ["Tool studio", "Review module permissions and activate read-only monitors.", "M3 6h6m4 0h8M3 18h10m4 0h4M9 3h4v6H9zM13 15h4v6h-4z"],
};

function StationTable({ data: { flow, shop }, line }: { data: Snapshot; line: "a" | "b" }) {
  return <section className="panel">
    <h2>{line === "a" ? "Klarblick eyeglasses" : "Lumina microscopes"}</h2>
    {line === "a" ? (
        <DataTable label="Flow station performance"><thead><tr><th>Station</th><th>Avail.</th><th>Perf.</th><th>Quality</th><th>OEE</th></tr></thead>
          <tbody>{flow.stations.map(s => <tr key={s.id} className={s.id === flow.bottleneck ? "focus" : ""}>
            <td>{s.name}</td><td>{percent(s.availability)}</td><td>{percent(s.performance)}</td><td>{percent(s.quality)}</td><td><b>{percent(s.oee)}</b></td>
          </tr>)}</tbody>
        </DataTable>
    ) : <>
        <DataTable label="Workshop station performance"><thead><tr><th>Station</th><th>Utilization</th><th>Avg queue</th><th>Ops</th></tr></thead>
          <tbody>{shop.stations.map(s => <tr key={s.id}>
            <td>{s.name}</td><td><span className="bar"><i style={{ transform: "scaleX(" + s.utilization + ")" }} /></span>{percent(s.utilization)}</td>
            <td>{s.queueAvg.toFixed(1)}</td><td>{s.completed}</td>
          </tr>)}</tbody>
        </DataTable>
        <p>{shop.arrived} arrivals · {shop.reworkOps} rework loops · {shop.wip} in progress</p>
    </>}
  </section>;
}

function ScenarioControls({ state, change }: { state: Workspace; change: Change }) {
  const { line, controls } = state;
  const { station, value } = controls[line];
  const edit = (patch: Partial<typeof controls.a>) =>
    change({ controls: { ...controls, [line]: { station, value, ...patch } } });
  const stations = line === "a" ? GLASSES_LINE.stations : MICROSCOPE_LINE.stations;
  return <div className="tools controls">
    <select aria-label="Station" value={station} onChange={e => edit({ station: e.target.value })}>
      {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
    <label>{line === "a" ? "Availability " + value + "%" : value + " servers"}
      <input type="range" min={line === "a" ? 0 : 1} max={line === "a" ? 100 : 10} value={value}
        onChange={e => edit({ value: +e.target.value })} />
    </label>
    <button className="primary" onClick={() => change({ scenario: line === "a" ? { line, station, availability: value / 100 } : { line, station, servers: value } })}>Apply scenario</button>
  </div>;
}

const groups: [string, Route[]][] = [
  ["Workspace", ["executive", "aster", "wiki"]],
  ["Simulations", ["production", "finance"]],
  ["Build", ["models", "ingestion", "studio"]],
];

function Sparkle() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
    <path d="M10 3Q10 12 1 13q9 1 9 10 1-9 10-10Q11 12 10 3ZM19 1v7m-3.5-3.5h7"/>
  </svg>;
}

export default function App() {
  const aster = useAster();
  const models = useModels();
  const [state, commit] = useState(initialWorkspace);
  const [reviews, update] = useState<Review[]>([]);
  const [selection, select] = useState<string>();
  const [menu, toggleMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const settings = useRef<HTMLDetailsElement>(null);
  const [agent, show] = useState(false);
  const [activity, notify] = useState("");
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { route: tab, line, scenario, registry, params } = state;
  const change: Change = patch => commit(previous => ({ ...previous, ...patch }));
  const flow = useMemo(() => scenario?.line === "a" ? flowScenario(scenario) : baseFlow, [scenario]);
  const shop = useMemo(() => scenario?.line === "b" ? shopScenario(scenario) : baseShop, [scenario]);
  const finance = useMemo(() => forecast(params), [params]);
  const data = { flow, shop, finance };
  const resources = { aster: aster.data, models: models.cards.map(card => card.spec.id) };
  const context = workspaceContext(state, data, resources, {
    count: reviews.length, quarantined: reviews.filter(r => r.error).length,
  }, models.cards.filter(c => !state.model || state.model === c.spec.id), selection);
  const asterView = ["aster", "stations", "wiki"].includes(tab);
  const overview = tab === "executive";
  const showClose = state.panels.some(p => p === "indicators" || p === "performance");
  const chartVisible = overview && state.panels.includes("performance");
  useEffect(() => { select(undefined); }, [state.month, chartVisible]);
  const [narrow, resize] = useState(false);
  useEffect(() => {
    const media = matchMedia("(max-width: 1120px)");
    const updateSize = () => resize(media.matches);
    updateSize();
    media.addEventListener("change", updateSize);
    return () => media.removeEventListener("change", updateSize);
  }, []);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (settings.current && !settings.current.contains(event.target as Node)) settings.current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  const modal = narrow && agent;
  const close = () => {
    show(false);
    requestAnimationFrame(() => launcher.current?.focus());
  };
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (agent) close(); else show(true);
      }
      if (e.key !== "Escape") return;
      if (agent) close();
      else if (settings.current?.open) {
        settings.current.open = false;
        settings.current.querySelector("summary")?.focus();
      } else if (menu) {
        toggleMenu(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [agent, menu]);
  useEffect(() => {
    toggleMenu(false);
    document.title = views[tab][0] + " · Meridian";
    window.scrollTo?.(0, 0);
    if (!document.activeElement?.closest("#agent")) heading.current?.focus({ preventScroll: true });
  }, [tab]);
  return <div className={"app" + (agent ? " docked" : "")} data-theme={state.theme} data-density={state.density} data-accent={state.accent}>
    <a className="skip" inert={modal} href="#content">Skip to content</a>
    <aside inert={modal} data-open={menu}>
      <div className="brand">
        <svg aria-hidden="true" width="31" height="31" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8">
          {[-6, 0, 6].map(dx => <ellipse key={dx} cx={16 + dx} cy="16" rx="6" ry="13" transform={`rotate(24 ${16 + dx} 16)`} />)}
        </svg>Meridian<small>Demo</small>
        <button ref={menuButton} aria-controls="routes" aria-expanded={menu} className="menu" onClick={() => toggleMenu(!menu)}>
          {menu ? "Close menu" : "Menu"}
        </button>
      </div>
      <nav id="routes" aria-label="Workspace">{groups.map(([group, ids]) => <div key={group}>
        <small>{group}</small>
        {ids.map(id => <button key={id}
          aria-current={(tab === "stations" ? "aster" : tab) === id ? "page" : undefined} onClick={() => { toggleMenu(false); change({ route: id }); }}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            <path d={views[id][2]} /></svg>{views[id][0]}
        </button>)}
      </div>)}</nav>
      <div className="foot"><b>Enterprise Modeling Suite</b><span>Synthetic demo</span></div>
    </aside>
    <div className="workspace" inert={modal}>
      <header>
        <div className="title">
          <h1 tabIndex={-1} ref={heading}>{views[tab][0]}</h1>
          {!overview && <p className="sub">{views[tab][1]}</p>}
        </div>
        {overview && <div className="tools board-tools">
            {aster.data && showClose && <select aria-label="Reporting month" value={state.month} onChange={e => change({ month: e.target.value })}>
              {aster.data.months.map(m => <option value={m} key={m}>{periodName(m)}</option>)}
            </select>}
            <details ref={settings} className="customize"><summary>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>
              </svg>Customize</summary>
              <section className="panel">
                <h2>Board panels</h2>
                {panels.map(id => <label key={id}><input type="checkbox" checked={state.panels.includes(id)}
                  disabled={state.panels.length === 1 && state.panels.includes(id)}
                  onChange={e => change({ panels: e.target.checked ? [...state.panels, id] : state.panels.filter(p => p !== id) })} />{id}</label>)}
                <button onClick={() => change({ panels: initialWorkspace().panels, indicators: initialWorkspace().indicators })}>Reset panels</button>
              </section>
            </details>
          </div>}
        <div className="header-actions">
          <button className="theme" aria-label="Toggle dark theme" aria-pressed={state.theme === "midnight"}
            title={state.theme === "paper" ? "Paper theme · Ao & White with Dark Tyrian Blue ink (Haishoku Soukan)" : "Midnight theme · Deep Indigo & Salvia Blue (Haishoku Soukan)"}
            onClick={() => change({ theme: state.theme === "paper" ? "midnight" : "paper" })}>
            <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.7">
              <path d="M21 14A9 9 0 0 1 10 3 9 9 0 1 0 21 14Z"/>
            </svg>
          </button>
          <button aria-label="Ask Meridian" ref={launcher} aria-controls="agent" aria-expanded={agent} aria-keyshortcuts="Meta+k Control+k" className="launcher"
            onClick={() => agent ? close() : show(true)}><Sparkle/>Ask Meridian {activity && <span role="status">{activity}</span>}<kbd>{typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</kbd></button>
        </div>
        {scenario && (overview || tab === "production") && <div className="scenario">
          Nordlicht scenario: {scenario.station} · {scenario.line === "a" ? percent(scenario.availability) : scenario.servers + " servers"}
          <button className="link" onClick={() => change({ scenario: null })}>Reset to baseline</button>
        </div>}
      </header>
      <main id="content" tabIndex={-1}>
        {((overview && showClose) || asterView) && !aster.data && (aster.error ?
          <div className="panel between" role="alert"><div><h2>Monthly close unavailable</h2>{aster.error}</div><button onClick={aster.retry}>Retry</button></div>
          : <div className="panel loading" role="status">Loading Aster Optics…
            <div aria-hidden="true"><i/><i/><i/><i/></div>
          </div>)}
        {asterView && aster.data && <Aster data={aster.data} state={state} change={change} ask={() => show(true)} />}
        {overview && <Overview inspection={{ selection, select }} state={state} aster={aster.data} data={data} baseline={{ flow: baseFlow, shop: baseShop }} change={change}/>}
        {tab === "production" && <>
          <div className="between switches simulator-tools">
            <div className="segmented" role="group" aria-label="Production line">
              <button aria-pressed={line === "a"} onClick={() => change({ line: "a" })}>Line A · Eyeglasses</button>
              <button aria-pressed={line === "b"} onClick={() => change({ line: "b" })}>Line B · Microscopes</button>
            </div>
            <ScenarioControls state={state} change={change} />
          </div>
          <div className="plant">
            <div className="between">
              <strong>{line === "a" ? integer(flow.goodUnits) + " good units · " + delta(flow.goodUnits - baseFlow.goodUnits) + " vs baseline"
                : shop.completedUnits + " orders · " + delta(shop.completedUnits - baseShop.completedUnits) + " vs baseline · " + integer(shop.avgCycleMin) + " min cycle"}</strong>
              <span>{line === "a" ? "Bottleneck · " + flow.bottleneck : shop.wip + " in progress"}</span>
            </div>
            <Suspense fallback={<div className="stage loading-plant" role="status">Loading plant…</div>}><Production3D line={line} flow={flow} shop={shop} /></Suspense>
          </div>
          <div className="row wide">
            <StationTable data={data} line={line} />
            <section className="panel"><h2>Line performance</h2>
              <p>Mean station readings · sandboxed monitor</p>
              <Monitor rows={metricRows(registry.active("production").metrics, data)} />
            </section>
          </div>
        </>}
        {tab === "finance" && <Finance params={params} change={params => change({ params })} result={finance} ids={registry.active("finance").metrics} />}
        {tab === "models" && <ModelList {...models} selected={state.model} select={model => change({ model })} />}
        {tab === "ingestion" && <Inbox items={reviews} update={update} />}
        {tab === "studio" && <Studio registry={registry} data={data} commit={registry => change({ registry })} />}
      </main>
    </div>
    <AgentPanel notify={notify} state={state} commit={commit} context={context} resources={resources} open={agent} close={close} />
  </div>;
}
