import { useEffect, useState } from "react";
import { type ModuleRegistry } from "../core/modules.ts";
import { metricRows, metrics, type Snapshot } from "../core/metrics.ts";
import { createDefaultRegistry } from "../models/registry.ts";
import type { ModelResult, ModelSpec } from "../models/types.ts";
import { profile, type Profile } from "../modules/ingestion/profile.ts";
import { Chart, Monitor, integer } from "./shared.tsx";

const example = {
  schema: "module/1", id: "board-monitor", name: "Board monitor", version: "1.0.0",
  permissions: ["metrics.read"], dataScopes: ["finance", "production"],
  metrics: ["finance.cash", "flow.oee"], ui: "monitor", agent: null, models: ["cash-cycle", "optics-flow"],
};

export function Studio({ registry, data }: { registry: ModuleRegistry; data: Snapshot }) {
  const [draft, setDraft] = useState(JSON.stringify(example, null, 2));
  const [entries, refresh] = useState(() => registry.list());
  const [error, setError] = useState("");
  return <>
    <div className="row">
      <section className="panel">
        <h2>Import a monitor</h2>
        <p>Paste a module/1 manifest. Preview its bindings before enabling the monitor for this page session.</p>
        <textarea rows={18} aria-label="Manifest JSON" className="code" value={draft} onChange={e => setDraft(e.target.value)} />
        <button className="primary" onClick={() => {
          try { registry.propose(JSON.parse(draft)); refresh(registry.list()); setError(""); }
          catch (e) { setError(String(e)); }
        }}>Validate & preview</button>
        {error && <p role="alert">{error}</p>}
      </section>
      <div>
        {entries.filter(e => !e.bundled).map(({ manifest: m, status }) =>
          <section className="panel" key={m.id}>
            <div className="between"><h2>{m.name}</h2><span className="badge">{status}</span></div>
            <p>{m.id} · {m.dataScopes.join(" + ")} · read only</p>
            {status === "active" && <Monitor rows={metricRows(registry.active(m.id).metrics, data)} />}
            {status === "proposed" && <ul>{metricRows(m.metrics, data).map(r =>
              <li key={r.name}>{r.name} · {r.unit}</li>)}</ul>}
            <div className="tools">
              <button onClick={() => { registry.transition(m.id, status === "active" ? "disable" : "approve"); refresh(registry.list()); }}>
                {status === "active" ? "Disable" : "Approve & activate"}
              </button>
              {status === "proposed" && <button onClick={() => { registry.transition(m.id, "discard"); refresh(registry.list()); }}>Discard</button>}
            </div>
          </section>)}
        <section className="panel"><h2>Bundled modules</h2>
          {entries.filter(e => e.bundled).map(({ manifest: m }) => <details key={m.id}>
            <summary>{m.name} · v{m.version}</summary><pre>{JSON.stringify(m, null, 2)}</pre>
          </details>)}
        </section>
        <section className="panel"><h2>Metric bindings</h2>
          {metrics.map(m => <details key={m.id}><summary>{m.id}</summary>
            <p>{m.source} / {m.output} · {m.scope} · {m.unit}</p><p>{m.formula}</p>
          </details>)}
        </section>
      </div>
    </div>
  </>;
}

type Card = { spec: ModelSpec; result: ModelResult | null; error: string | null };
export function Models() {
  const [cards, setCards] = useState<Card[]>(() => createDefaultRegistry().list().map(model => ({
    spec: model.spec, result: model.simulate({}), error: null,
  })));
  const [notice, setNotice] = useState("Loading installed models…");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/models", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const payload = await response.json();
      if (!Array.isArray(payload.models)) throw new Error();
      setCards(payload.models);
      setNotice("");
    }).catch(() => { if (!controller.signal.aborted) setNotice("Showing built-ins. Start or check the local API for installed models."); });
    return () => controller.abort();
  }, []);
  return <>
    {notice && <p role="status">{notice}</p>}
    <div className="row">{cards.map(({ spec, result, error }) => <section key={spec.id + spec.version} className="panel model">
      <small>{spec.id} · v{spec.version} · {integer(spec.horizon)} {spec.timeBase}s</small>
      <h2>{spec.title}</h2><p>{spec.description}</p>
      {error && <p role="alert">{error}</p>}
      {result && <>
        <div className="metrics">{Object.entries(result.summary).map(([name, value]) => <div key={name}>
          <small>{name}</small><b>{typeof value === "number" ? value.toLocaleString("en-US", { maximumFractionDigits: 3 }) : value}</b>
        </div>)}</div>
        <div className="charts">{Object.entries(result.series).map(([name, values]) => <div key={name}>
          <small>{name} · {spec.seriesAxis ?? spec.timeBase}</small><Chart data={values} label={name} />
        </div>)}</div>
      </>}
      <details><summary>Inputs and invariants</summary>
        {spec.params.map(p => <p key={p.name}>{p.name} · {String(p.default)} {p.unit}</p>)}
        <ul>{spec.invariants.map(i => <li key={i.id}>{i.description}</li>)}</ul>
      </details>
    </section>)}</div>
  </>;
}

export type Review = { name: string; result?: Profile; error?: string };
export function Inbox({ items, update }: { items: Review[]; update: (items: Review[]) => void }) {
  const [busy, setBusy] = useState(false);
  async function inspect(files: FileList | null) {
    if (!files || busy) return;
    setBusy(true);
    const next: Review[] = [];
    for (const file of Array.from(files)) {
      try {
        if (file.size > 1_000_000) throw new Error("File exceeds 1 MB");
        next.push({ name: file.name, result: profile(await file.text(), file.name) });
      } catch (e) {
        next.push({ name: file.name, error: e instanceof SyntaxError ? "Invalid JSON" : String(e) });
      }
    }
    update([...next, ...items]);
    setBusy(false);
  }
  return <>
    <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => {
      e.preventDefault(); void inspect(e.dataTransfer.files);
    }}>
      <b>{busy ? "Profiling…" : "Drop files here or choose files"}</b>
      <p>CSV, TSV or flat JSON · 1 MB each · processed in this browser</p>
      <input type="file" multiple accept=".csv,.tsv,.json" disabled={busy}
        onChange={e => { void inspect(e.target.files); e.target.value = ""; }} />
    </label>
    <p>Only profiles stay in memory. Sensitive-field flags are heuristic. Review before sharing. No upload or knowledge write.</p>
    {items.map(({ name, result, error }, i) => <section className="panel" key={i}>
      <div className="between"><h2>{name}</h2><button disabled={busy} onClick={() => update(items.filter((_, n) => n !== i))}>Remove</button></div>
      {error && <p role="alert">Quarantined · {error}</p>}
      {result && <>
        <p>Needs review · {result.rows} rows · {result.duplicates} duplicate rows</p>
        <table><thead><tr><th>Field</th><th>Type</th><th>Missing</th><th>Review</th></tr></thead>
          <tbody>{result.columns.map(c => <tr key={c.name}>
            <td>{c.name}</td><td>{c.numeric ? "Numeric" : "Text / mixed"}</td><td>{c.missing}</td><td>{c.sensitive ? "Possible PII" : "—"}</td>
          </tr>)}</tbody>
        </table>
      </>}
    </section>)}
  </>;
}
