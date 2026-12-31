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

      class PermanentError extends Error {}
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
          const data = (await res.json()) as any;
          const msg = data.choices?.[0]?.message;
          if (!msg || (!msg.tool_calls?.length && !msg.content?.trim())) throw new PermanentError("empty provider response");
          return {
            content: msg.content ?? null,
            toolCalls: (msg.tool_calls ?? []).map((c: any) => ({
              id: c.id,
              name: c.function?.name,
              args: c.function?.arguments ?? "{}",
            })),
            usage: {
              inputTokens: data.usage?.prompt_tokens ?? 0,
              outputTokens: data.usage?.completion_tokens ?? 0,
            },
            finishReason: data.choices?.[0]?.finish_reason ?? null,
            raw: data,
          };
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
