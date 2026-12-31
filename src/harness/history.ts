import type { ChatMessage } from "./provider.ts";

// Evict entire turns so tool results never outlive their assistant request.
export function compactHistory(messages: ChatMessage[], limit = 30, chars = 48_000): ChatMessage[] {
  const turns: ChatMessage[][] = [];
  for (const m of messages) {
    if (m.role === "user") turns.push([]);
    if (m.role !== "system") turns.at(-1)?.push(m);
  }
  const retained: ChatMessage[] = [];
  for (const turn of turns.reverse()) {
    chars -= JSON.stringify(turn).length;
    if (chars < 0 || retained.length + turn.length > limit) break;
    retained.unshift(...turn);
  }
  return retained;
}
