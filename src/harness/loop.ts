import type { ChatMessage, Provider, Usage } from "./provider.ts";
import type { ToolRegistry } from "./tools.ts";

export type AgentEvent =
  | { type: "step"; step: number }
  | { type: "assistant"; step: number; content: string | null; toolCalls: { id: string; name: string; args: string }[]; usage?: Usage }
  | { type: "tool_start"; step: number; id: string; name: string; args: string }
  | { type: "tool_end"; step: number; id: string; name: string; ok: boolean; result?: unknown; error?: string }
  | { type: "final"; step: number; content: string | null; stopped: string; usage: Usage };

export interface RunAgentOptions {
  provider: Provider;
  registry?: ToolRegistry;
  system?: string;
  user?: string;
  history?: ChatMessage[];
  maxSteps?: number;
  onEvent?: (e: AgentEvent) => void;
  signal?: AbortSignal;
  temperature?: number;
}

export interface AgentResult {
  final: string | null;
  messages: ChatMessage[];
  steps: number;
  usage: Usage;
  stopped: "final" | "max_steps" | "aborted" | "loop_detected";
}

export async function runAgent({
  provider,
  registry,
  system,
  user,
  history = [],
  maxSteps = 12,
  onEvent = () => {},
  signal,
  temperature,
}: RunAgentOptions): Promise<AgentResult> {
  const messages: ChatMessage[] = [...history];
  if (system) messages.push({ role: "system", content: system });
  if (user) messages.push({ role: "user", content: user });

  const usage: Usage = { inputTokens: 0, outputTokens: 0 };
  const emit = (e: AgentEvent) => { try { onEvent(e); } catch { /* listener */ } };
  let step = 0;
  let stopped: AgentResult["stopped"] = "max_steps";
  let final: string | null = null;
  const callCounts = new Map<string, number>();

  while (step < maxSteps) {
    step++;
    emit({ type: "step", step });

    const resp = await provider.chat({
      messages,
      tools: registry?.toOpenAI() ?? [],
      temperature,
      signal,
    });
    usage.inputTokens += resp.usage?.inputTokens ?? 0;
    usage.outputTokens += resp.usage?.outputTokens ?? 0;
    emit({ type: "assistant", step, content: resp.content, toolCalls: resp.toolCalls, usage: resp.usage });

    const assistantMsg: ChatMessage = { role: "assistant", content: resp.content ?? null };
    if (resp.toolCalls?.length) {
      assistantMsg.tool_calls = resp.toolCalls.map((c) => ({
        id: c.id,
        type: "function" as const,
        function: { name: c.name, arguments: c.args },
      }));
    }
    messages.push(assistantMsg);

    if (!resp.toolCalls?.length) {
      final = resp.content ?? "";
      stopped = "final";
      break;
    }

    if (!registry) throw new Error("provider requested tools but no registry was provided");

    let looped = false;
    for (const call of resp.toolCalls) {
      const sig = call.name + ":" + call.args;
      const count = (callCounts.get(sig) ?? 0) + 1;
      callCounts.set(sig, count);
      if (count > 3) {
        emit({ type: "tool_end", step, id: call.id, name: call.name, ok: false, error: "loop detected" });
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify({ error: "loop detected: identical call repeated; stop and summarise or change approach" }) });
        looped = true;
        continue;
      }
      emit({ type: "tool_start", step, id: call.id, name: call.name, args: call.args });
      const res = await registry.call(call.name, call.args, { step, messages });
      let content = registry.formatResult(res);
      if (count >= 2) content = JSON.stringify({ note: "This exact call already succeeded. Do not repeat it; continue with the next step.", result: res.ok ? res.result : undefined, error: res.ok ? undefined : res.error });
      emit({ type: "tool_end", step, id: call.id, name: call.name, ok: res.ok, result: res.ok ? res.result : undefined, error: res.ok ? undefined : res.error });
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }

    if (looped) { stopped = "loop_detected"; break; }
    if (signal?.aborted) { stopped = "aborted"; break; }
  }

  emit({ type: "final", step, content: final, stopped, usage });
  return { final, messages, steps: step, usage, stopped };
}
