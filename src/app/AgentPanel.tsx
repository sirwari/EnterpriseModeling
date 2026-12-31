import { useEffect, useRef, useState } from "react";
import { approve, preview, undo, type Workspace, type Resources, type Revision, type Command } from "../workspace/state.ts";
import { streamWorkspace } from "../workspace/stream.ts";
import type { WorkspaceContext } from "../workspace/context.ts";

const key = "ems-session-workspace";
function storage(value?: string) {
  if (typeof window === "undefined") return "";
  try {
    if (value === "") window.localStorage.removeItem(key);
    else if (value) window.localStorage.setItem(key, value);
    return window.localStorage.getItem(key) ?? "";
  } catch { return ""; }
}

const suggestions = {
  executive: "Move production above the Aster panels and use a compact layout.",
  aster: "Open the December 2026 board review in the wiki.",
  stations: "Compare Aster recovery with baseline and show the recovery feed.",
  wiki: "Explain this page with sources. Which claims need review?",
  production: "Try three servers at alignment on line B. Show the difference.",
  finance: "Set collection days to 30 and show the change in ending cash.",
  models: "Show the cash-cycle model.",
  ingestion: "Open the knowledge index at the monthly reconciliation policy.",
  studio: "Build a monitor for mean OEE and closing cash.",
};

export function localActions(w: Workspace): [string, Command][] {
  const first = w.panels[0] === "production" ? "performance" : "production";
  const used = new Set(w.registry.list().map(e => e.manifest.id));
  let n = 1;
  while (used.has("operations-" + n)) n++;
  return [
    [w.theme === "paper" ? "Midnight theme" : "Paper theme", { tool: "appearance", args: { theme: w.theme === "paper" ? "midnight" : "paper" } }],
    [first === "production" ? "Lead with production" : "Lead with performance", { tool: "board", args: { panels: [first, ...w.panels.filter(p => p !== first)] } }],
    ["Try 90% coating", { tool: "production", args: { line: "a", station: "coating", availability: 0.9 } }],
    ["Aster recovery", { tool: "stations", args: { month: "2026-12", alternative: "recovery" } }],
    ["Cash & OEE monitor", { tool: "monitor", args: { id: "operations-" + n, name: "Cash and efficiency " + n, metrics: ["finance.cash", "flow.oee"] } }],
  ];
}

interface Props {
  notify?: (status: string) => void; open: boolean; close: () => void; context: WorkspaceContext; state: Workspace;
  resources: Resources; commit: (state: Workspace) => void;
}

export function AgentPanel({ notify, open, close, context, state, resources, commit }: Props) {
  const [session, setSession] = useState(() => storage());
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [trace, setTrace] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [pending, review] = useState<Revision>();
  const [history, record] = useState<Revision[]>([]);
  const [receipt, report] = useState("");
  const last = history.at(-1);
  useEffect(() => {
    notify?.(busy ? "Working…" : pending ? "Review" : error ? "Check run" : "");
  }, [busy, pending, error, notify]);
  const active = useRef<AbortController | null>(null);
  const reviewBox = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open && pending) reviewBox.current?.focus();
  }, [pending, open]);
  const editor = useRef<HTMLTextAreaElement>(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => { if (open && !pending) editor.current?.focus(); }, [open, pending]);

  function clear() { setAnswer(""); setError(""); setTrace([]); review(undefined); report(""); }
  function stage(commands: Command[]) {
    try { review(preview(state, commands, resources)); }
    catch (e) { setError(e instanceof Error ? e.message : "Invalid proposal"); }
  }
  async function run() {
    if (busy || !message.trim() || pending) return;
    clear();
    setBusy(true);
    const controller = new AbortController();
    active.current = controller;
    try {
      const done = await streamWorkspace({ message, context, sessionId: session || undefined }, controller.signal,
        event => setTrace(old => [...old, event]));
      controller.signal.throwIfAborted();
      setSession(done.sessionId);
      storage(done.sessionId);
      setAnswer(done.reply || "Stopped · " + done.stopped);
      if (done.incomplete) setError("Incomplete proposal discarded. Try a smaller change.");
      else if (done.stopped === "final" && done.proposals.length) stage(done.proposals);
    } catch (e) {
      setError(controller.signal.aborted ? "Run cancelled" : e instanceof TypeError
        ? "Agent offline. Start npm run agent or use a local action." : String(e));
    } finally { setBusy(false); }
  }
  const stale = pending && pending.before !== state;
  return <section id="agent" aria-label="Meridian agent" className="agent" hidden={!open}>
    <div className="between agent-title">
      <h2>Ask Meridian</h2>
      <button aria-label="Close agent" onClick={close}>✕</button>
    </div>
    <div className="agent-scope"><span className="badge">{context.route}</span> {context.entity}</div>
    <details><summary>Context shared with DeepSeek</summary>
      <pre>{JSON.stringify(context, null, 2)}</pre>
    </details>
    <label htmlFor="request">Ask a question or change your workspace</label>
    <textarea aria-keyshortcuts="Control+Enter Meta+Enter" id="request" aria-label="Agent request" rows={3} ref={editor} value={message} maxLength={4000}
      disabled={busy} onChange={e => setMessage(e.target.value)}
      onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") void run(); }}
      placeholder={suggestions[state.route]} />
    <div className="between">
      <button disabled={busy || !!pending} onClick={() => setMessage(suggestions[state.route])}>Use example</button>
      {busy ? <button onClick={() => active.current?.abort()}>Cancel</button>
        : <button className="primary" onClick={run} disabled={!message.trim() || !!pending}>Run with harness</button>}
    </div>
    <small className="shortcut">⌘ or Ctrl + Enter to run · Esc to close</small>
    <div role="status">{busy && (trace.at(-1) || "Connecting…")}{receipt && <p className="receipt">{receipt}</p>}</div>
    {!!trace.length && <details className="trace"><summary>{trace.at(-1)}</summary><pre>{trace.join("\n")}</pre></details>}
    {error && <p role="alert">{error}</p>}
    {answer && <div role="status" className="answer">{answer}</div>}
    {pending && <section className="review" ref={reviewBox} tabIndex={-1} aria-label="Review changes">
      <h3>Review changes</h3>
      <p>Approval applies this entire revision. You can undo it in this tab.</p>
      <ul>{pending.changes.map((item, i) => <li key={i}>{item}</li>)}</ul>
      {stale && <p role="alert">Workspace changed. Discard and request a new preview.</p>}
      <div className="tools">
        <button className="primary" disabled={stale} onClick={() => {
          commit(approve(state, pending));
          record([...history.slice(-19), pending]);
          report("Applied · " + pending.changes.join(" · "));
          review(undefined);
        }}>Approve changes</button>
        <button onClick={() => { review(undefined); report("Discarded · workspace unchanged"); }}>Discard</button>
      </div>
    </section>}
    {last && !pending && <div className="between receipt">
      <details><summary>Last change</summary>{last.changes.map((c, i) => <p key={i}>{c}</p>)}</details>
      <button disabled={busy} onClick={() => {
        commit(undo(state, last));
        record(history.slice(0, -1));
        report("Undone · later manual edits kept");
      }}>Undo</button>
    </div>}
    <h3>Local actions</h3><p>Preview without an agent connection.</p>
    <div className="tools">{localActions(state).map(([label, action]) =>
      <button key={label} disabled={busy || !!pending} onClick={() => { clear(); stage([action]); }}>{label}</button>)}</div>
    <div className="between session"><small>Session · {session.slice(0, 8) || "new"}</small>
      <button disabled={busy || !!pending} onClick={() => { clear(); setMessage(""); setSession(""); storage(""); }}>New session</button>
    </div>
  </section>;
}
