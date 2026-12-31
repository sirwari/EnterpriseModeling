import { useEffect, useMemo, useRef, useState } from "react";
import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE } from "../model/optics/simulator.ts";
import { Production3D } from "./Production3D.tsx";
import { oeeMonitorHtml } from "../microapps/oeeMonitor.ts";
import { isMicroappMessage } from "../runtime/protocol.ts";

type Tab = "executive" | "production" | "finance" | "studio";

const fmtInt = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n));
const pct = (x: number) => (x * 100).toFixed(1) + "%";

function MicroappFrame() {
  const ref = useRef<HTMLIFrameElement>(null);
  const flow = useMemo(() => simulateFlowLine(GLASSES_LINE), []);
  const shop = useMemo(() => simulateJobShop(MICROSCOPE_LINE), []);
  useEffect(() => {
    const rows = [
      { name: "Line A · eyeglasses", oee: flow.stations.reduce((a, s) => a + s.oee, 0) / flow.stations.length },
      { name: "Line B · microscopes", oee: shop.stations.reduce((a, s) => a + s.utilization * 0.4, 0) / shop.stations.length },
    ];
    const onMsg = (e: MessageEvent) => {
      if (isMicroappMessage(e.data) && e.data.type === "forma/ready") {
        ref.current?.contentWindow?.postMessage({ type: "forma/data", dataset: "oee-by-line", payload: { rows } }, "*");
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [flow, shop]);
  return (
    <div className="iframe-wrap">
      <iframe ref={ref} title="OEE monitor microapp" sandbox="allow-scripts" srcDoc={oeeMonitorHtml} />
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("executive");
  const [line, setLine] = useState<"a" | "b">("a");
  const [agentInput, setAgentInput] = useState("");
  const [agentReply, setAgentReply] = useState<string | null>(null);
  const [agentMeta, setAgentMeta] = useState<string | null>(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  const runModuleAgent = async () => {
    if (!agentInput.trim() || agentBusy) return;
    setAgentBusy(true); setAgentError(null); setAgentReply(null); setAgentMeta(null);
    try {
      const res = await fetch("/api/agent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: agentInput }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? ("HTTP " + res.status));
      setAgentReply(data.reply ?? "(no answer)");
      setAgentMeta("steps " + data.steps + " · tokens " + (data.usage?.inputTokens ?? 0) + "+" + (data.usage?.outputTokens ?? 0) + (data.toolsUsed?.length ? " · tools: " + data.toolsUsed.map((t: any) => t.name).join(", ") : ""));
    } catch (err) {
      setAgentError(String((err as Error)?.message ?? err));
    } finally {
      setAgentBusy(false);
    }
  };
  const flow = useMemo(() => simulateFlowLine(GLASSES_LINE), []);
  const shop = useMemo(() => simulateJobShop(MICROSCOPE_LINE), []);

  const avgOee = flow.stations.reduce((a, s) => a + s.oee, 0) / flow.stations.length;

  return (
    <div className="app">
      <header>
        <div className="brand">MERIDIAN<span>.</span></div>
        <div className="company">Nordlicht Optik · December 2026 · synthetic demo data</div>
        <div className="spacer" />
        <div className="pill">harness: deepseek-flash · live</div>
        <div className="pill">3 modules</div>
      </header>
      <nav>
        <button className={tab === "executive" ? "active" : ""} onClick={() => setTab("executive")}>Executive overview</button>
        <button className={tab === "production" ? "active" : ""} onClick={() => setTab("production")}>Production</button>
        <button className={tab === "finance" ? "active" : ""} onClick={() => setTab("finance")}>Financial insight</button>
        <button className={tab === "studio" ? "active" : ""} onClick={() => setTab("studio")}>Tool studio</button>
      </nav>
      <main>
        {tab === "executive" && (
          <>
            <h1>Executive overview</h1>
            <div className="sub">Model month · two production lines · figures from the deterministic kernel</div>
            <div className="kpis">
              <div className="kpi"><div className="label">Line A good output</div><div className="value mono">{fmtInt(flow.goodUnits)}</div><div className="hint">units / month · yield {pct(flow.yield)}</div></div>
              <div className="kpi"><div className="label">Line A avg OEE</div><div className="value mono">{pct(avgOee)}</div><div className="hint">bottleneck: {flow.bottleneck}</div></div>
              <div className="kpi"><div className="label">Line B completed orders</div><div className="value mono">{fmtInt(shop.completedUnits)}</div><div className="hint">{shop.completedPerDay}/day · WIP {shop.wip}</div></div>
              <div className="kpi"><div className="label">Line B on-time delivery</div><div className="value mono">{pct(shop.onTimeDelivery)}</div><div className="hint">avg cycle {(shop.avgCycleMin / 60 / 24).toFixed(1)} days</div></div>
            </div>
            <div className="row">
              <div className="panel">
                <h2>Line A · Klarblick eyeglasses (flow)</h2>
                <table>
                  <thead><tr><th>Station</th><th>Availability</th><th>Performance</th><th>Quality</th><th>OEE</th></tr></thead>
                  <tbody>
                    {flow.stations.map((s) => (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td className="mono">{pct(s.availability)}</td>
                        <td className="mono">{pct(s.performance)}</td>
                        <td className="mono">{pct(s.quality)}</td>
                        <td><div className="bar"><i style={{ width: pct(s.oee), background: s.oee >= 0.88 ? "var(--good)" : s.oee >= 0.82 ? "var(--warn)" : "var(--bad)" }} /></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="panel">
                <h2>Line B · Lumina microscopes (workshop)</h2>
                <table>
                  <thead><tr><th>Station</th><th>Utilization</th><th>Queue</th><th>Ops done</th></tr></thead>
                  <tbody>
                    {shop.stations.map((s) => (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td className="mono">{pct(s.utilization)}</td>
                        <td className="mono">{s.queueAvg.toFixed(1)}</td>
                        <td className="mono">{s.completed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>Rework operations: {shop.reworkOps} · shift-based capacity, stochastic service times.</div>
              </div>
            </div>
          </>
        )}

        {tab === "production" && (
          <>
            <h1>Production</h1>
            <div className="sub">Live plant view · switch between the mass-production flow line and the workshop job shop</div>
            <div className="tabs">
              <button className={line === "a" ? "active" : ""} onClick={() => setLine("a")}>Line A · eyeglasses</button>
              <button className={line === "b" ? "active" : ""} onClick={() => setLine("b")}>Line B · microscopes</button>
            </div>
            <Production3D line={line} flow={flow} shop={shop} />
            <div className="row" style={{ marginTop: 16 }}>
              <div className="panel agent">
                <h2>Module agent <span className="badge">deepseek-flash · live harness</span></h2>
                <div className="muted" style={{ fontSize: 12 }}>Ask for a scenario or a station detail. The agent calls the production tools (simulator-backed) — start the local API with <code>npm run agent</code>.</div>
                <textarea value={agentInput} onChange={(e) => setAgentInput(e.target.value)} placeholder={'e.g. "What happens to eyeglasses output if coating availability rises to 90%?"'} />
                <button type="button" onClick={runModuleAgent} disabled={agentBusy}>{agentBusy ? "Running harness…" : "Run with harness"}</button>
                {agentError && <div style={{ color: "var(--bad)", fontSize: 12 }}>{agentError}</div>}
                {agentReply && <div style={{ background: "var(--panel-2)", border: "1px solid var(--line)", borderRadius: 8, padding: 10, fontSize: 13, whiteSpace: "pre-wrap" }}>{agentReply}</div>}
                {agentMeta && <div className="muted mono" style={{ fontSize: 11 }}>{agentMeta}</div>}
              </div>
              <div className="panel">
                <h2>Generated microapp · OEE monitor</h2>
                <MicroappFrame />
                <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>Runs sandboxed in an iframe; receives scoped data over the forma/* message protocol.</div>
              </div>
            </div>
          </>
        )}

        {tab === "finance" && (
          <>
            <h1>Financial insight</h1>
            <div className="sub">Metric contracts, 8 KPI domains — finance view connects in a later phase</div>
            <div className="panel">
              <h2>Priority metrics</h2>
              <table>
                <thead><tr><th>Domain</th><th>Metrics</th></tr></thead>
                <tbody>
                  {[["Finance", "Revenue growth · EBIT · FCF · ROCE · working capital"], ["Production", "OEE · throughput · utilization · cycle time"], ["Quality", "First-pass yield · scrap · cost of poor quality"], ["Supply chain", "OTIF · inventory turnover · supplier risk"], ["Workforce", "Capacity · skills coverage · labor productivity"], ["Innovation", "R&D intensity · time to market · portfolio ROI"], ["IT operations", "Availability · MTTR · service cost · automation rate"], ["Strategy", "Scenario NPV · forecast accuracy · risk exposure"]].map(([d, m]) => (
                    <tr key={d}><td>{d}</td><td className="muted">{m}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "studio" && (
          <>
            <h1>Tool studio</h1>
            <div className="sub">Generated microapps and module manifests live here; import a manifest to bind a metric, grouping and renderer</div>
            <div className="panel">
              <h2>Example manifest (forma/1)</h2>
              <pre className="mono" style={{ fontSize: 12, color: "var(--muted)", margin: 0, whiteSpace: "pre-wrap" }}>{JSON.stringify({ schema: "forma/1", name: "Yield floor", metric: "yield", group: "line", scope: -1, view: "bars", alert: "below", target: 0.975 }, null, 2)}</pre>
            </div>
            <div className="panel">
              <h2>Harness capabilities</h2>
              <table>
                <tbody>
                  {[["Provider", "DeepSeek · OpenAI-compatible tool calling, retries"], ["Loop", "plan → act → observe, step + token budgets, event trace"], ["Tools", "typed JSON schema, risk classes, approval gate, truncation"], ["Workspace", "confined file tools + allowlisted command sandbox"], ["Validation", "schema, invariants, evals, immutable revisions"], ["3D / dynamic", "React Three Fiber scenes, iframe microapps via forma/* protocol"]].map(([k, v]) => (
                    <tr key={k}><td style={{ width: 140 }}>{k}</td><td className="muted">{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
