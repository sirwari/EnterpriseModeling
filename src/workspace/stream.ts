import type { AgentEvent } from "../harness/loop.ts";
import type { WorkspaceContext } from "./context.ts";
import type { Command } from "./state.ts";

interface Done {
  type: "done"; runId: string; sessionId: string; reply: string | null; stopped: string; steps: number;
  usage: { inputTokens: number; outputTokens: number }; proposals: Command[]; incomplete: boolean;
}
type Frame = AgentEvent | Done | { type: "error"; error: string };

export async function streamWorkspace(input: { message: string; context: WorkspaceContext; sessionId?: string },
  signal: AbortSignal, log: (event: string) => void, send = fetch): Promise<Done> {
  const response = await send("/api/agent/stream", {
    method: "POST", headers: { "content-type": "application/json" }, signal,
    body: JSON.stringify({ ...input, module: "workspace" }),
  });
  if (response.status === 409) throw new Error("Session busy. Retry when the other run finishes.");
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new Error("Agent unavailable. Start npm run agent and check the API connection.");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) throw new Error("Stream interrupted. Retry your request.");
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const event: Frame = JSON.parse(line.slice(6));
        if (event.type === "error") throw new Error(event.error);
        if (event.type === "step") log("Step " + event.step);
        if (event.type === "tool_start") log("Running " + event.name);
        if (event.type === "tool_end") log(event.ok ? "✓ " + event.name : "× " + event.name + " " + event.error);
        if (event.type === "done") {
          if (!Array.isArray(event.proposals) || !event.sessionId) throw new Error("Restart the workspace agent server.");
          log("steps " + event.steps + " · tokens " + event.usage.inputTokens + " in / " + event.usage.outputTokens + " out");
          return event;
        }
      }
    }
  } finally { await reader.cancel(); }
}
