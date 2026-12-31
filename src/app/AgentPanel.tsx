import { useEffect, useRef, useState } from "react";
import type { AgentEvent } from "../harness/loop.ts";
import type { Scenario } from "../modules/production/scenario.ts";

type Frame = AgentEvent | { type: "error"; error: string } | {
  type: "done"; reply: string | null; stopped: string; steps: number; toolsUsed: { name: string }[];
  scenario: Scenario | null; usage: { inputTokens: number; outputTokens: number }; sessionId: string;
};

function storage(key: string, value?: string) {
  if (typeof window === "undefined") return "";
  try {
    if (value === "") localStorage.removeItem(key);
    else if (value) localStorage.setItem(key, value);
    return localStorage.getItem(key) ?? "";
  } catch { return ""; }
}

export function AgentPanel({ module, apply }: { module: "production" | "finance" | "aster"; apply?: (scenario: Scenario) => void }) {
  const key = "ems-session-" + module;
  const [session, setSession] = useState(() => storage(key));
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [trace, setTrace] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  function clear() { setAnswer(""); setError(""); setTrace([]); }
  async function run() {
    clear();
    setBusy(true);
    const controller = new AbortController();
    active.current = controller;
    try {
      const response = await fetch("/api/agent/stream", {
        method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ message, module, sessionId: session || undefined }),
      });
      if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
        throw new Error("Agent unavailable. Check npm run agent and the API configuration.");
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      const log = (line: string) => setTrace(old => [...old, line]);
      while (true) {
        const { value, done } = await reader.read();
        if (done) throw new Error("Connection ended before completion");
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const event: Frame = JSON.parse(line.slice(6));
          if (event.type === "error") throw new Error(event.error);
          if (event.type === "step") log("Step " + event.step);
          if (event.type === "tool_start") log("→ " + event.name + " " + event.args.slice(0, 100));
          if (event.type === "tool_end") log(event.ok ? "✓ " + event.name : "× " + event.name + " " + event.error);
          if (event.type === "done") {
            setSession(event.sessionId);
            storage(key, event.sessionId);
            setAnswer(event.reply || "Stopped · " + event.stopped);
            log("steps " + event.steps + " · tokens " + event.usage.inputTokens + " + " + event.usage.outputTokens);
            if (event.scenario && event.stopped === "final") apply?.(event.scenario);
            await reader.cancel();
            return;
          }
        }
      }
    } catch (e) {
      setError(controller.signal.aborted ? "Run cancelled" : String(e));
    } finally { setBusy(false); }
  }
  return <section className="panel agent">
    <div className="between"><h2>Module agent</h2><button disabled={busy} onClick={() => {
      clear(); setMessage(""); setSession(""); storage(key, "");
    }}>New session</button></div>
    <p>{module === "aster" ? "Ask about the Aster snapshot. Include the period." : "Ask about the baseline or specify a scenario."} Requires the local API and DeepSeek.</p>
    <textarea aria-label="Agent request" rows={3} value={message} onChange={e => setMessage(e.target.value)}
      placeholder={module === "aster" ? "Why does AA-02 stop improving beyond 90% coating availability?" : module === "production" ? "What if final alignment has 3 servers?" : "Compare closing cash with 30 days outstanding."} />
    <div className="between"><small>Session · {session.slice(0, 8) || "new"}</small>
      {busy ? <button onClick={() => active.current?.abort()}>Cancel</button>
        : <button className="primary" onClick={run} disabled={!message.trim()}>Run with harness</button>}
    </div>
    {!!trace.length && <pre aria-live="polite">{trace.join("\n")}</pre>}
    {error && <p role="alert">{error}</p>}
    {answer && <div className="answer">{answer}</div>}
  </section>;
}
