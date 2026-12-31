import type { ChatMessage, Provider, Usage } from "./provider.ts";
import type { ToolRegistry } from "./tools.ts";

export type AgentEvent =
  | { type: "step"; step: number }
  | { type: "assistant"; step: number; content: string | null; toolCalls: { id: string; name: string; args: string }[]; usage?: Usage; finishReason?: string | null }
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
  maxToolCalls?: number;
  maxTotalTokens?: number;
  onEvent?: (e: AgentEvent) => void;
  signal?: AbortSignal;
  temperature?: number;
}

export interface AgentResult {
  final: string | null;
  messages: ChatMessage[];
  steps: number;
  usage: Usage;
  stopped: "final" | "max_steps" | "aborted" | "token_budget" | "loop_detected";
}

// Key-order independent JSON signature so semantically identical calls are caught.
export function canonicalArgs(raw: string): string {
  try {
    const v = JSON.parse(raw);
    const sort = (x: unknown): unknown => {
      if (Array.isArray(x)) return x.map(sort);
      if (x && typeof x === "object") {
        return Object.fromEntries(Object.keys(x as object).sort().map((k) => [k, sort((x as Record<string, unknown>)[k])]));
      }
      return x;
    };
    return JSON.stringify(sort(v));
  } catch {
    return raw;
  }
}

export async function runAgent({
  provider,
  registry,
  system,
  user,
  history = [],
  maxSteps = 12,
  maxToolCalls = 40,
  maxTotalTokens = 100_000,
  onEvent = () => {},
  signal,
  temperature,
}: RunAgentOptions): Promise<AgentResult> {
  if (![maxSteps, maxToolCalls, maxTotalTokens].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error("budgets must be non-negative integers");
  }
  const messages: ChatMessage[] = [];
  if (system) messages.push({ role: "system", content: system });
  messages.push(...history);
  if (user) messages.push({ role: "user", content: user });

  const usage: Usage = { inputTokens: 0, outputTokens: 0 };
  const emit = (e: AgentEvent) => { try { onEvent(e); } catch { /* listener */ } };
  let step = 0;
  let stopped: AgentResult["stopped"] = "max_steps";
  let final: string | null = null;
  const callCounts = new Map<string, number>();
  let lastToolName: string | null = null;
  let sameToolStreak = 0;
  let totalToolCalls = 0;

  while (step < maxSteps) {
    if (signal?.aborted) { stopped = "aborted"; break; }
    const remaining = maxTotalTokens - usage.inputTokens - usage.outputTokens;
    if (remaining <= 0) { stopped = "token_budget"; break; }
    step++;
    emit({ type: "step", step });

    let resp;
    try {
      resp = await provider.chat({
        messages: [...messages],
        maxTokens: Math.min(8192, remaining),
        tools: registry?.toOpenAI() ?? [],
        temperature,
        signal,
      });
    } catch (error) {
      if (!signal?.aborted) throw error;
      stopped = "aborted";
      break;
    }
    usage.inputTokens += resp.usage?.inputTokens ?? 0;
    usage.outputTokens += resp.usage?.outputTokens ?? 0;
    emit({ type: "assistant", step, content: resp.content, toolCalls: resp.toolCalls, usage: resp.usage, finishReason: resp.finishReason });

    const assistantMsg: ChatMessage = { role: "assistant", content: resp.content ?? null };
    if (resp.toolCalls?.length) {
      assistantMsg.tool_calls = resp.toolCalls.map((c) => ({
        id: c.id,
        type: "function" as const,
        function: { name: c.name, arguments: c.args },
      }));
    }
    messages.push(assistantMsg);

    const exhausted = usage.inputTokens + usage.outputTokens >= maxTotalTokens;
    if (!resp.toolCalls?.length) {
      if (signal?.aborted) { stopped = "aborted"; break; }
      final = resp.content ?? "";
      stopped = "final";
      break;
    }

    if (!registry) throw new Error("provider requested tools but no registry was provided");

    let looped = false;
    for (const call of resp.toolCalls) {
      if (looped || signal?.aborted || exhausted) {
        const error = looped ? "loop detected" : signal?.aborted ? "aborted" : "token budget exhausted";
        emit({ type: "tool_end", step, id: call.id, name: call.name, ok: false, error });
        messages.push({ role: "tool", tool_call_id: call.id, content: registry.formatResult({ ok: false, error }) });
        continue;
      }
      totalToolCalls++;
      const key = call.name + ":" + canonicalArgs(call.args);
      const count = (callCounts.get(key) ?? 0) + 1;
      callCounts.set(key, count);

      if (call.name === lastToolName) sameToolStreak++;
      else { lastToolName = call.name; sameToolStreak = 1; }

      if (count > 3 || sameToolStreak > 6 || totalToolCalls > maxToolCalls) {
        const reason = count > 3 ? "identical call repeated" : sameToolStreak > 6 ? "same tool repeated without progress" : "tool call budget exhausted";
        emit({ type: "tool_end", step, id: call.id, name: call.name, ok: false, error: "loop detected: " + reason });
        messages.push({ role: "tool", tool_call_id: call.id, content: registry.formatResult({ ok: false, error: "loop detected (" + reason + "): stop repeating and summarise or change approach" }) });
        looped = true;
        continue;
      }

      emit({ type: "tool_start", step, id: call.id, name: call.name, args: call.args });
      let res = await registry.call(call.name, call.args, { step, messages: [...messages], signal });
      if (!res.ok && res.error === "arguments are not valid JSON" && resp.finishReason === "length") {
        res = { ok: false, error: "tool arguments were truncated by the output token limit (finish_reason=length). Re-issue the call with shorter arguments or split it into smaller calls." };
      }
      const note = sameToolStreak >= 3 ? "Repeated tool. Change approach or finish."
        : count < 2 ? undefined
        : res.ok ? "This exact call already succeeded. Continue with the next step."
        : "Repeated failure. Fix the arguments or change approach.";
      const content = registry.formatResult(res, note);
      emit({ type: "tool_end", step, id: call.id, name: call.name, ok: res.ok, result: res.ok ? res.result : undefined, error: res.ok ? undefined : res.error });
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }

    if (exhausted) { stopped = "token_budget"; break; }
    if (looped) { stopped = "loop_detected"; break; }
    if (signal?.aborted) { stopped = "aborted"; break; }
  }

  emit({ type: "final", step, content: final, stopped, usage });
  return { final, messages, steps: step, usage, stopped };
}
