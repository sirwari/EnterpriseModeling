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
  if (!v || typeof v !== "object" || !("type" in v)) return false;
  switch (v.type) {
    case "forma/ready": return true;
    case "forma/query": return "dataset" in v && typeof v.dataset === "string" && "query" in v;
    case "forma/action": return "action" in v && typeof v.action === "string";
    default: return false;
  }
}
