import { useEffect, useMemo, useRef, useState } from "react";
import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE, type FlowLineConfig, type JobShopLineConfig } from "../model/optics/simulator.ts";
import { Production3D } from "./Production3D.tsx";
import { oeeMonitorHtml } from "../microapps/oeeMonitor.ts";
import { isMicroappMessage } from "../runtime/protocol.ts";

type Tab = "executive" | "production" | "finance" | "studio" | "models";
type Scenario = { line: "a" | "b"; station: string; availability?: number; servers?: number; result?: any };

const fmtInt = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n));
const pct = (x: number) => (x * 100).toFixed(1) + "%";

function Sparkline({ data, color = "#5fb3c9" }: { data: number[]; color?: string }) {
  if (!data?.length) return null;
  const min = Math.min(...data), max = Math.max(...data);
  const w = 140, h = 36;
  const pts = data.map((v, i) => ((i / Math.max(1, data.length - 1)) * w).toFixed(1) + "," + (h - ((v - min) / (max - min || 1)) * h).toFixed(1)).join(" ");
  return <svg width={w} height={h} viewBox={"0 0 " + w + " " + h}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" /></svg>;
}

function MicroappFrame({ flow, shop }: { flow: any; shop: any }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const rows = [
      { name: "Line A · eyeglasses", oee: flow.stations.reduce((a: number, s: any) => a + s.oee, 0) / flow.stations.length },
      { name: "Line B · microscopes", oee: shop.stations.reduce((a: number, s: any) => a + s.utilization * 0.4, 0) / shop.stations.length },
    ];
    const onMsg = (e: MessageEvent) => {
      if (isMicroappMessage(e.data) && e.data.type === "forma/ready") {
        ref.current?.contentWindow?.postMessage({ type: "forma/data", dataset: "oee-by-line", payload: { rows } }, "*");
      }
    };
    window.addEventListener("message", onMsg);
    ref.current?.contentWindow?.postMessage({ type: "forma/data", dataset: "oee-by-line", payload: { rows } }, "*");
    return () => window.removeEventListener("message", onMsg);
  }, [flow, shop]);
  return (
    <div className="iframe-wrap">
      <iframe ref={ref} title="OEE monitor microapp" sandbox="allow-scripts" srcDoc={oeeMonitorHtml} />
    </div>
  );
}

function patchConfig(scenario: Scenario | null): { flowCfg: FlowLineConfig; shopCfg: JobShopLineConfig } {
  const flowCfg: FlowLineConfig = scenario?.line === "a"
    ? { ...GLASSES_LINE, stations: GLASSES_LINE.stations.map((s) => (s.id === scenario.station ? { ...s, availability: scenario.availability ?? s.availability } : s)) }
    : GLASSES_LINE;
  const shopCfg: JobShopLineConfig = scenario?.line === "b"
    ? { ...MICROSCOPE_LINE, stations: MICROSCOPE_LINE.stations.map((s) => (s.id === scenario.station ? { ...s, servers: scenario.servers ?? s.servers } : s)) }
    : MICROSCOPE_LINE;
  return { flowCfg, shopCfg };
}

export default function App() {
  const [tab, setTab] = useState<Tab>("executive");
  const [line, setLine] = useState<"a" | "b">("a");
  const [agentInput, setAgentInput] = useState("");
  const [agentReply, setAgentReply] = useState<string | null>(null);
  const [agentMeta, setAgentMeta] = useState<string | null>(null);
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [trace, setTrace] = useState<string[]>([]);
  const sessionRef = useRef<string | null>(typeof localStorage !== "undefined" ? localStorage.getItem("ems-session-production") : null);
  const [models, setModels] = useState<any[] | null>(null);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const baseFlow = useMemo(() => simulateFlowLine(GLASSES_LINE), []);
  const baseShop = useMemo(() => simulateJobShop(MICROSCOPE_LINE), []);
  const { flowCfg, shopCfg } = useMemo(() => patchConfig(scenario), [scenario]);
  const flow = useMemo(() => (scenario?.line === "a" ? simulateFlowLine(flowCfg) : baseFlow), [scenario, flowCfg, baseFlow]);
  const shop = useMemo(() => (scenario?.line === "b" ? simulateJobShop(shopCfg) : baseShop), [scenario, shopCfg, baseShop]);

  useEffect(() => {
    if (tab !== "models" || models) return;
    fetch("/api/models").then((r) => r.json()).then((d) => { if (d.models) setModels(d.models); else setModelsError(d.error ?? "no models"); }).catch((e) => setModelsError(String(e)));
  }, [tab, models]);

  const runModuleAgent = async () => {
    if (!agentInput.trim() || agentBusy) return;
    setAgentBusy(true); setAgentError(null); setAgentReply(null); setAgentMeta(null); setTrace([]);
    try {
      const res = await fetch("/api/agent/stream", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: agentInput, sessionId: sessionRef.current ?? undefined }) });
      if (!res.ok || !res.body) throw new Error("HTTP " + res.status);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let donePayload: any = null;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf("\n\n")) >= 0) {
          const chunk = buf.slice(0, idx); buf = buf.slice(idx + 2);
          for (const line of chunk.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            const ev = JSON.parse(line.slice(6));
            if (ev.type === "step") setTrace((t) => [...t, "step " + ev.step]);
            else if (ev.type === "tool_start") setTrace((t) => [...t, "→ " + ev.name + " " + String(ev.args ?? "").slice(0, 90)]);
            else if (ev.type === "tool_end") setTrace((t) => [...t, (ev.ok ? "✓ " : "✗ ") + ev.name + (ev.ok ? "" : " " + String(ev.error ?? "").slice(0, 90))]);
            else if (ev.type === "done") donePayload = ev;
          }
        }
      }
      if (!donePayload) throw new Error("stream ended without a result");
      if (donePayload.sessionId) { sessionRef.current = donePayload.sessionId; try { localStorage.setItem("ems-session-production", donePayload.sessionId); } catch {} }
      setAgentReply(donePayload.reply || "(no answer)");
      setAgentMeta("steps " + donePayload.steps + " · tokens " + (donePayload.usage?.inputTokens ?? 0) + "+" + (donePayload.usage?.outputTokens ?? 0) + (donePayload.toolsUsed?.length ? " · tools: " + donePayload.toolsUsed.map((t: any) => t.name).join(", ") : ""));
      if (donePayload.scenario) { setScenario(donePayload.scenario); setLine(donePayload.scenario.line); }
    } catch (err) {
      setAgentError(String((err as Error)?.message ?? err));
    } finally {
      setAgentBusy(false);
    }
  };

  const newSession = () => { sessionRef.current = null; try { localStorage.removeItem("ems-session-production"); } catch {} setTrace([]); setAgentReply(null); setAgentMeta(null); setAgentError(null); };

  const avgOee = flow.stations.reduce((a, s) => a + s.oee, 0) / flow.stations.length;
  const baseAvgOee = baseFlow.stations.reduce((a, s) => a + s.oee, 0) / baseFlow.stations.length;

  return (
    <div className="app">
      <header>
        <div className="brand">MERIDIAN<span>.</span></div>
        <div className="company">Nordlicht Optik · December 2026 · synthetic demo data</div>
        <div className="spacer" />
        {scenario && <div className="pill" style={{ color: "var(--accent)", borderColor: "var(--accent)" }}>scenario: {scenario.station} {scenario.line === "a" ? "availability " + Math.round((scenario.availability ?? 0) * 100) + "%" : "servers " + scenario.servers}</div>}
        <div className="pill">harness: deepseek-flash · live</div>
        <div className="pill">5 views</div>
      </header>
      <nav>
        <button className={tab === "executive" ? "active" : ""} onClick={() => setTab("executive")}>Executive overview</button>
        <button className={tab === "production" ? "active" : ""} onClick={() => setTab("production")}>Production</button>
        <button className={tab === "finance" ? "active" : ""} onClick={() => setTab("finance")}>Financial insight</button>
        <button className={tab === "models" ? "active" : ""} onClick={() => setTab("models")}>Models</button>
        <button className={tab === "studio" ? "active" : ""} onClick={() => setTab("studio")}>Tool studio</button>
      </nav>
      <main>
        {tab === "executive" && (
          <>
            <h1>Executive overview</h1>
            <div className="sub">Model month · two production lines · figures from the deterministic kernel{scenario ? " · scenario applied" : ""}</div>
            <div className="kpis">
              <div className="kpi"><div className="label">Line A good output</div><div className="value mono">{fmtInt(flow.goodUnits)}</div><div className="hint">units / month · yield {pct(flow.yield)}{scenario?.line === "a" ? " · base " + fmtInt(baseFlow.goodUnits) : ""}</div></div>
              <div className="kpi"><div className="label">Line A avg OEE</div><div className="value mono">{pct(avgOee)}</div><div className="hint">bottleneck: {flow.bottleneck}{scenario?.line === "a" ? " · base " + pct(baseAvgOee) : ""}</div></div>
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
                {trace.length > 0 && (
                  <div className="mono" style={{ background: "#0f151d", border: "1px solid var(--line)", borderRadius: 8, padding: 8, fontSize: 11, color: "var(--muted)", maxHeight: 120, overflow: "auto", whiteSpace: "pre-wrap" }}>{trace.map((l, i) => <div key={i}>{l}</div>)}</div>
                )}
                {scenario && (
                  <div className="muted" style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 10 }}>
                    Scenario applied to the plant view. <button type="button" onClick={() => setScenario(null)} style={{ background: "var(--panel-2)", color: "var(--text)", border: "1px solid var(--line)", padding: "4px 10px", borderRadius: 6, fontSize: 12 }}>Reset to baseline</button>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="muted mono" style={{ fontSize: 10 }}>session: {sessionRef.current ? sessionRef.current.slice(0, 8) : "new"}</span>
                  <button type="button" onClick={newSession} style={{ background: "none", color: "var(--muted)", border: "1px solid var(--line)", padding: "3px 9px", borderRadius: 6, fontSize: 11 }}>New session</button>
                </div>
                {agentError && <div style={{ color: "var(--bad)", fontSize: 12 }}>{agentError}</div>}
                {agentReply && <div style={{ background: "var(--panel-2)", border: "1px solid var(--line)", borderRadius: 8, padding: 10, fontSize: 13, whiteSpace: "pre-wrap" }}>{agentReply}</div>}
                {agentMeta && <div className="muted mono" style={{ fontSize: 11 }}>{agentMeta}</div>}
              </div>
              <div className="panel">
                <h2>Generated microapp · OEE monitor</h2>
                <MicroappFrame flow={flow} shop={shop} />
                <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>Runs sandboxed in an iframe; receives scoped data over the forma/* message protocol.</div>
              </div>
            </div>
          </>
        )}

        {tab === "models" && (
          <>
            <h1>Models</h1>
            <div className="sub">Registered deterministic simulators — built-ins plus agent-generated models from <code>models/&lt;id&gt;/model.ts</code></div>
            {modelsError && <div className="panel" style={{ color: "var(--bad)" }}>{modelsError}</div>}
            {!models && !modelsError && <div className="panel muted">Loading models… (needs <code>npm run agent</code>)</div>}
            {models && (
              <div className="row">
                {models.map((m) => {
                  const seriesKeys = Object.keys(m.result?.series ?? {});
                  return (
                    <div className="panel" key={m.spec.id}>
                      <h2>{m.spec.title} <span className="badge">{m.spec.id} v{m.spec.version}</span></h2>
                      <div className="muted" style={{ fontSize: 12, marginBottom: 10 }}>{m.spec.description}</div>
                      <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>{m.spec.domain} · time base {m.spec.timeBase} · horizon {m.spec.horizon}</div>
                      {m.result ? (
                        <>
                          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 10 }}>
                            {Object.entries(m.result.summary ?? {}).slice(0, 4).map(([k, v]) => (
                              <div key={k}>
                                <div className="muted" style={{ fontSize: 11 }}>{k}</div>
                                <div className="mono" style={{ fontSize: 16 }}>{typeof v === "number" ? (Math.abs(v) >= 1000 ? fmtInt(v) : v.toFixed(2)) : String(v)}</div>
                              </div>
                            ))}
                          </div>
                          <div className="row" style={{ gap: 10 }}>
                            {seriesKeys.slice(0, 3).map((k) => (
                              <div key={k} style={{ flex: "1 1 140px" }}>
                                <div className="muted" style={{ fontSize: 11 }}>{k}</div>
                                <Sparkline data={m.result.series[k]} />
                              </div>
                            ))}
                          </div>
                        </>
                      ) : <div style={{ color: "var(--bad)", fontSize: 12 }}>{m.error}</div>}
                      <div className="muted" style={{ fontSize: 11, marginTop: 10 }}>params: {m.spec.params.map((p: any) => p.name).join(", ")}</div>
                      <div className="muted" style={{ fontSize: 11 }}>invariants: {m.spec.invariants.map((i: any) => i.id).join(", ")}</div>
                    </div>
                  );
                })}
              </div>
            )}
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
                  {[["Provider", "DeepSeek · OpenAI-compatible tool calling, retries, request timeout"], ["Loop", "plan → act → observe, step + token budgets, event trace"], ["Tools", "typed JSON schema, risk classes, approval gate, truncation"], ["Workspace", "confined file tools + allowlisted command sandbox"], ["Model builder", "validate_model_spec, write_model, run_model, test_model (subprocess)"], ["3D / dynamic", "React Three Fiber scenes, iframe microapps via forma/* protocol"]].map(([k, v]) => (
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
