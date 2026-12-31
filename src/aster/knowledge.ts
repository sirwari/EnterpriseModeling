export type Lifecycle = "current" | "draft" | "deprecated" | "expired";
export interface Concept {
  id: string;
  type: string;
  title: string;
  description: string;
  owner: string;
  status: Lifecycle;
  staleAfter?: string;
  replacement?: string;
  body: string;
  links: string[];
  sources: { resource: string; title: string; author: string }[];
  meta: Record<string, unknown>;
}

export interface Wiki {
  asOf: string;
  start: string[];
  concepts: Concept[];
}

// Aster's YAML profile uses one mapping entry per line and JSON-encoded values.
export function frontmatter(text: string) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, "\n"));
  if (!match) throw new Error("Missing OKF frontmatter");
  const meta: Record<string, unknown> = Object.create(null);
  for (const line of match[1].split("\n")) {
    const field = /^([\w-]+): (.+)$/.exec(line);
    if (!field || Object.hasOwn(meta, field[1])) throw new Error("Invalid or duplicate OKF field");
    meta[field[1]] = JSON.parse(field[2]);
  }
  return { meta, body: text.replace(/\r\n/g, "\n").slice(match[0].length).trim() };
}

export function field(meta: Record<string, unknown>, key: string) {
  const value = meta[key];
  if (typeof value !== "string" || !value.trim()) throw new Error("Expected OKF string " + key);
  return value;
}

function date(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error("Invalid snapshot date");
  }
  return value;
}

export function lifecycle(meta: Record<string, unknown>, asOf: string): Lifecycle {
  if (meta.status === "deprecated" || meta.status === "draft") return meta.status;
  if (meta.status !== "stable") throw new Error("Unsupported OKF status");
  return meta.stale_after && date(field(meta, "stale_after")) < date(asOf) ? "expired" : "current";
}
