// Host <-> microapp message protocol. Microapps run in sandboxed iframes and
// never access the data store directly; they receive scoped payloads from the host.
export type HostToMicroapp =
  | { type: "forma/theme"; tokens: Record<string, string> }
  | { type: "forma/data"; dataset: string; payload: unknown }
  | { type: "forma/resize"; height: number };

export type MicroappToHost =
  | { type: "forma/ready" }
  | { type: "forma/query"; dataset: string; query: unknown }
  | { type: "forma/action"; action: string; payload?: unknown };

export function isMicroappMessage(v: unknown): v is MicroappToHost {
  return !!v && typeof v === "object" && typeof (v as any).type === "string" && (v as any).type.startsWith("forma/");
}
