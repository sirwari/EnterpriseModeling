// Agent loop: plan -> act -> observe -> verify, with durable message history.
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
}) {
  const messages = [...history];
  if (system) messages.push({ role: "system", content: system });
  if (user) messages.push({ role: "user", content: user });

  const usage = { inputTokens: 0, outputTokens: 0 };
  const emit = (e) => { try { onEvent(e); } catch {} };
  let step = 0;
  let stopped = "max_steps";
  let final = null;

  while (step < maxSteps) {
    step++;
    emit({ type: "step", step });

    const resp = await provider.chat({
      messages,
      tools: registry?.toOpenAI?.() ?? [],
      temperature,
      signal,
    });
    usage.inputTokens += resp.usage?.inputTokens ?? 0;
    usage.outputTokens += resp.usage?.outputTokens ?? 0;
    emit({ type: "assistant", step, content: resp.content, toolCalls: resp.toolCalls, usage: resp.usage });

    const assistantMsg = { role: "assistant", content: resp.content ?? null };
    if (resp.toolCalls?.length) {
      assistantMsg.tool_calls = resp.toolCalls.map((c) => ({
        id: c.id,
        type: "function",
        function: { name: c.name, arguments: c.args },
      }));
    }
    messages.push(assistantMsg);

    if (!resp.toolCalls?.length) {
      final = resp.content ?? "";
      stopped = "final";
      break;
    }

    if (!registry) {
      throw new Error("provider requested tools but no registry was provided");
    }

    for (const call of resp.toolCalls) {
      emit({ type: "tool_start", step, id: call.id, name: call.name, args: call.args });
      const res = await registry.call(call.name, call.args, { step, messages });
      const content = registry.formatResult(res);
      emit({ type: "tool_end", step, id: call.id, name: call.name, ok: res.ok, result: res.ok ? res.result : undefined, error: res.ok ? undefined : res.error });
      messages.push({ role: "tool", tool_call_id: call.id, content });
    }

    if (signal?.aborted) { stopped = "aborted"; break; }
  }


  emit({ type: "final", step, content: final, stopped, usage });
  return { final, messages, steps: step, usage, stopped };
}
