import { setTimeout as delay } from "node:timers/promises";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

export interface ToolCallRequest { id: string; name: string; args: string; }

export interface Usage { inputTokens: number; outputTokens: number; }

export interface ProviderResponse {
  content: string | null;
  toolCalls: ToolCallRequest[];
  usage: Usage;
  finishReason?: string | null;
  raw?: unknown;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: Array<{ id: string; type: "function"; function: { name: string; arguments: string } }>;
  tool_call_id?: string;
}

export interface Provider {
  name: string;
  model: string;
  chat(req: {
    messages: ChatMessage[];
    tools?: unknown[];
    temperature?: number;
    maxTokens?: number;
    signal?: AbortSignal;
  }): Promise<ProviderResponse>;
}

function toMessageForApi(m: ChatMessage) {
  const out: Record<string, unknown> = { role: m.role, content: m.content ?? "" };
  if (m.role === "assistant" && m.tool_calls?.length) {
    out.tool_calls = m.tool_calls;
    out.content = m.content ?? null;
  }
  if (m.role === "tool") out.tool_call_id = m.tool_call_id;
  return out;
}

class PermanentError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && !!value && !Array.isArray(value);
}

function decodeCompletion(data: unknown): ProviderResponse {
  if (!isRecord(data) || !Array.isArray(data.choices)) throw new PermanentError("missing provider choices");
  const choice: unknown = data.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) throw new PermanentError("missing provider message");
  const { content, tool_calls } = choice.message;
  const calls: unknown = tool_calls ?? [];
  if (!Array.isArray(calls) || (content != null && typeof content !== "string")) throw new PermanentError("invalid provider message");
  if (!calls.length && !content?.trim()) throw new PermanentError("empty provider response");
  const ids = new Set<string>();
  const toolCalls = calls.map((call: unknown) => {
    if (!isRecord(call) || typeof call.id !== "string" || !call.id || ids.has(call.id) ||
        !isRecord(call.function) || typeof call.function.name !== "string" || typeof call.function.arguments !== "string") {
      throw new PermanentError("invalid provider tool call");
    }
    ids.add(call.id);
    return { id: call.id, name: call.function.name, args: call.function.arguments };
  });
  const usage = isRecord(data.usage) ? data.usage : {};
  const count = (value: unknown) => {
    if (value === undefined) return 0;
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new PermanentError("invalid usage");
    return value;
  };
  return { content: content ?? null, toolCalls,
    usage: { inputTokens: count(usage.prompt_tokens), outputTokens: count(usage.completion_tokens) },
    finishReason: typeof choice.finish_reason === "string" ? choice.finish_reason : null, raw: data };
}

export function createDeepSeekProvider({
  apiKey,
  baseUrl = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
  model = process.env.DEEPSEEK_MODEL || "deepseek-flash",
  fetchImpl = fetch,
  requestTimeoutMs = 120_000,
  reasoningEffort = process.env.DEEPSEEK_EFFORT ?? "low",
}: { apiKey?: string; baseUrl?: string; model?: string; fetchImpl?: typeof fetch; requestTimeoutMs?: number; reasoningEffort?: string } = {}): Provider {
  let key = apiKey;
  const resolveKey = async (): Promise<string> => {
    if (key) return key;
    if (process.env.DEEPSEEK_API_KEY) { key = process.env.DEEPSEEK_API_KEY; return key; }
    try {
      key = (await readFile(path.join(homedir(), ".openclaw/secrets/deepseek.key"), "utf8")).trim();
      return key!;
    } catch { throw new Error("no DeepSeek API key: set DEEPSEEK_API_KEY or provide apiKey"); }
  };

  return {
    name: "deepseek",
    model,
    async chat({ messages, tools, temperature = 0.1, maxTokens = 8192, signal }) {
      const k = await resolveKey();
      const body: Record<string, unknown> = {
        model,
        messages: messages.map(toMessageForApi),
        temperature,
        max_tokens: maxTokens,
      };
      if (tools?.length) { body.tools = tools; body.tool_choice = "auto"; }
      if (reasoningEffort && reasoningEffort !== "none") body.reasoning_effort = reasoningEffort;

      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetchImpl(baseUrl.replace(/\/$/, "") + "/chat/completions", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: "Bearer " + k },
            body: JSON.stringify(body),
            signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)]) : AbortSignal.timeout(requestTimeoutMs),
          });
          if (!res.ok) {
            await res.body?.cancel();
            const ErrorType = res.status === 429 || res.status >= 500 ? Error : PermanentError;
            throw new ErrorType("DeepSeek HTTP " + res.status);
          }
          return decodeCompletion(await res.json());
        } catch (err) {
          lastErr = err;
          if (signal?.aborted || err instanceof PermanentError) throw err;
          if (attempt < 2) await delay(400 * (attempt + 1), undefined, { signal });
        }
      }
      throw lastErr;
    },
  };
}

export interface MockStep { content?: string | null; toolCalls?: Array<{ id?: string; name: string; args?: unknown }>; usage?: Usage; finishReason?: string | null; }

export function createMockProvider(script: Array<MockStep | ((req: { messages: ChatMessage[] }) => MockStep | Promise<MockStep>)>) {
  let i = 0;
  const calls: Array<{ messages: ChatMessage[] }> = [];
  return {
    name: "mock",
    model: "mock",
    calls,
    async chat(req: { messages: ChatMessage[]; tools?: unknown[] }): Promise<ProviderResponse> {
      calls.push(req);
      const step = script[Math.min(i++, script.length - 1)];
      const r = typeof step === "function" ? await step(req) : step;
      const out: ProviderResponse = {
        content: r.content ?? null,
        toolCalls: (r.toolCalls ?? []).map((c, idx) => ({
          id: c.id ?? "call_" + i + "_" + idx,
          name: c.name,
          args: typeof c.args === "string" ? c.args : JSON.stringify(c.args ?? {}),
        })),
        usage: r.usage ?? { inputTokens: 10, outputTokens: 5 },
        finishReason: r.finishReason ?? "stop",
      };
      if (!out.content && !out.toolCalls.length) out.content = "";
      return out;
    },
  };
}
