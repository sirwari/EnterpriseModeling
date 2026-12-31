import { writeFileSync } from "node:fs";
const W = 1760, H = 1560;
const C = { bg: "#0b1118", panel: "#131b25", panel2: "#182230", stroke: "#2a3a4c", text: "#e8eef5", muted: "#8b9aab", accent: "#e0a045", teal: "#5fb3c9", green: "#5cc98a", purple: "#9b8ee0", red: "#e0645a" };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
let out = [];
const rect = (x, y, w, h, r, fill, stroke, sw = 1.2) => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`);
const text = (x, y, s, size, fill, weight = 400, anchor = "start") => out.push(`<text x="${x}" y="${y}" font-family="Inter, Helvetica Neue, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`);
function box(x, y, w, h, title, color, lines, tag = "") {
  rect(x, y, w, h, 10, C.panel, color, 1.4);
  out.push(`<rect x="${x}" y="${y}" width="6" height="${h}" rx="3" fill="${color}"/>`);
  text(x + 18, y + 26, title, 15, C.text, 700);
  if (tag) text(x + w - 12, y + 24, tag, 10.5, color, 600, "end");
  lines.forEach((l, i) => text(x + 18, y + 48 + i * 18, l, 11.5, C.muted));
}
function sectionLabel(x, y, s) { text(x, y, s, 11, C.muted, 700); out.push(`<line x1="${x}" y1="${y + 8}" x2="${W - 40}" y2="${y + 8}" stroke="${C.stroke}" stroke-width="1"/>`); }
function arrow(x1, y1, x2, y2, color = C.muted, label = "") {
  out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.6" marker-end="url(#arrow)"/>`);
  if (label) text((x1 + x2) / 2 + 6, (y1 + y2) / 2 + 2, label, 10, color);
}
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
out.push(`<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="${C.muted}"/></marker></defs>`);
rect(0, 0, W, H, 0, C.bg, C.bg);
text(40, 46, "MERIDIAN HARNESS — capability map", 26, C.text, 700);
text(W - 40, 44, "HEAD bcab43c · 2026-12-31", 12, C.muted, 400, "end");
text(40, 68, "What is implemented: provider gateway → loop → typed tools → validation/approval → deterministic models + data. Everything else is built from these pieces.", 12.5, C.muted);

// 1. clients
sectionLabel(40, 100, "1 · CLIENT SURFACES (browser shell)");
const cw = (W - 80 - 5 * 12) / 6;
const clients = [
  ["Executive overview", C.accent, ["Aster KPIs, sparklines,", "revenue-vs-plan chart,", "plant drill-downs,", "customizable board"]],
  ["Production", C.green, ["3D flow line + workshop,", "station tables,", "scenario apply,", "queue playback"]],
  ["Finance", C.teal, ["24-month cash forecast,", "ledger, metric contracts,", "finance agent"]],
  ["Aster + Knowledge", C.purple, ["monthly close, wiki", "with OKF concepts,", "stations, 5 Dec cases,", "5 Forma microapps"]],
  ["Models · Ingestion · Studio", "#9aa7b5", ["model registry,", "reusable tool/board", "monitors, local file", "profiling + review queue"]],
  ["Ask Meridian (⌘K)", C.accent, ["persistent global agent", "dock on every view;", "route-aware context;", "proposals + receipts"]],
];
clients.forEach((c, i) => box(40 + i * (cw + 12), 122, cw, 116, c[0], c[1], c[2]));

// API
rect(40, 258, W - 80, 64, 10, C.panel2, C.stroke, 1.4);
text(60, 284, "server/agent-server.ts + api.ts  —  local HTTP boundary", 14.5, C.text, 700);
text(60, 304, "POST /api/agent (JSON) · POST /api/agent/stream (SSE events + done envelope) · module routing: production | finance | aster | workspace · sessionId (8–64 chars) · 409 on overlap · cancellation on disconnect · GET /api/models", 11.5, C.muted);
arrow(880, 238, 880, 256, C.muted, "HTTP");

// 2. core
sectionLabel(40, 352, "2 · HARNESS CORE (src/harness)");
const kw = (W - 80 - 3 * 14) / 4;
const core = [
  ["Provider gateway", C.teal, ["provider.ts · DeepSeek (OpenAI-compatible)", "tool calling; mock provider for tests", "retries + 120s timeout + AbortSignal", "reasoning_effort=low (env DEEPSEEK_EFFORT)", "finishReason surfaced", "token usage accounting", "API key from env / secret file only"]],
  ["Agent loop", C.accent, ["loop.ts · plan → act → observe → verify", "budgets: maxSteps · 100k tokens · 40 calls", "loop detection: canonical args, 4 identical,", "  7 same-tool in a row", "truncation guidance (finish_reason=length)", "cancellation + AbortSignal", "event stream: step/assistant/tool/final", "tool errors fed back as observations"]],
  ["Context & sessions", C.purple, ["history.ts · system instruction first", "keep newest whole user turns; drop", "  incomplete leading turns", "last 30 msgs / 48k chars", "per-module + workspace session files", "atomic writes; 409 overlap guard", "route-aware context (selection + visible KPI)", "streaming sessions, run traces"]],
  ["Tool layer", C.green, ["tools.ts + schema.ts", "JSON-schema argument validation", "risk classes: read / write / execute / network", "approval hook per tool call", "result bounding / truncation (8k chars)", "read-only default", "typed tool registry → OpenAI tool schemas"]],
];
core.forEach((c, i) => box(40 + i * (kw + 14), 374, kw, 200, c[0], c[1], c[2]));
arrow(880, 322, 880, 372, C.muted);

// 3. tool surfaces
sectionLabel(40, 612, "3 · TOOL SURFACES (scoped registries per module / route)");
const tw = (W - 80 - 4 * 12) / 5;
const tools = [
  ["Global workspace agent", C.accent, ["Read tools by route (Aster · production ·", "finance · visible context).", "Proposal tools (draft only, no side effects):", "propose_navigate · propose_appearance", "propose_board · propose_indicators", "propose_production · propose_forecast", "propose_close · propose_stations", "propose_monitor", "Final envelope: proposals + incomplete"]],
  ["Production · Finance · Aster", C.green, ["production: plant_summary, station_detail,", "run_scenario (simulator-backed)", "finance: finance_contracts, cash_scenario", "aster (read-only analyst): search_aster,", "read_aster, aster_metric, aster_case,", "aster_report (fixed reports; no SQL/paths;", "lifecycle-aware freshness, explicit audit", "flag for non-current pages)"]],
  ["Model builder", C.teal, ["model-builder/tools.ts", "validate_model_spec (read)", "write_model (write) → models/<id>/", "  spec.json · model.ts · model.test.ts", "run_model (execute, subprocess, timeout)", "test_model (execute, node --test)", "install_model (write, gated)", "validate-once workflow enforcement"]],
  ["Workspace tools", C.purple, ["workspace.ts — trusted checkout root", "list_files · read_file (size bounded)", "write_file", "run_command (allowlist, no shell", "  metacharacters, timeout, output capped)", "symlink/path confinement", "not OS isolation"]],
  ["Ingestion", "#9aa7b5", ["modules/ingestion/manifest.json", "profile.ts — local browser profiling", "CSV / TSV / JSON: columns, types,", "missing values, duplicates,", "sensitive-field detection", "review queue; no automatic", "write to wiki"]],
];
tools.forEach((c, i) => box(40 + i * (tw + 12), 634, tw, 196, c[0], c[1], c[2]));
arrow(880, 578, 880, 632, C.muted);

// 4. governance
sectionLabel(40, 868, "4 · VALIDATION & APPROVAL (nothing mutates without it)");
const gw = (W - 80 - 3 * 12) / 4;
const gov = [
  ["Host validation", C.teal, ["browser shell validates schemas", "resolves selections against its snapshot", "re-simulates scenarios", "stages whole change on a fork", "generated monitors derive exact", "models/scopes — no generated HTML,", "arbitrary CSS or remote code"]],
  ["Operator approval", C.accent, ["diff preview → approve / discard", "stale approval invalidated if state", "  changed since request", "apply in one state update", "visible receipt", "undo last 20 revisions (reverse order,", "preserves later manual edits)"]],
  ["Model promotion gate", C.green, ["strict typecheck", "spec/model/1 validation", "deterministic replay + invariant tests", "mirror/self-test subprocess", "staged proposals + revision approval", "rollback by new revision"]],
  ["Microapp sandbox", C.purple, ["iframe sandbox (allow-scripts)", "forma/* postMessage protocol only", "host-injected data + theme tokens", "validated monitor templates", "OEE monitor + 5 Forma microapps"]],
];
gov.forEach((c, i) => box(40 + i * (gw + 12), 890, gw, 146, c[0], c[1], c[2]));
arrow(W - 60, 830, W - 60, 888, C.muted, "proposals");

// 5. observability
sectionLabel(40, 1072, "5 · OBSERVABILITY & EVALS");
const ow = (W - 80 - 2 * 12) / 3;
box(40, 1094, ow, 116, "Traces & receipts", C.teal, ["data/runs.jsonl — per-run summary (no prompts/args)", "data/events.jsonl — step/tool receipts (no results)", "data/sessions/<module>/<id>.json — atomic turn history", "step + tool receipts persisted even for failed runs", "per-request cancellation + error taxonomy"]);
box(40 + ow + 12, 1094, ow, 116, "Automated verification", C.green, ["Vitest 68 · model node:test 20 · tsc strict · vite build", "harness tests: loop detection, canonical args, truncation,", "  workspace sandbox, provider adapters", "Aster: dataset validator, seed 271828 exact regen,", "  SQL answers 16/16"]);
box(40 + 2 * (ow + 12), 1094, ow, 116, "Retrieval / agent evals", C.accent, ["Aster paired eval: 36/49 plain → 48/49 link-following", "  evidence IDs; blind live DeepSeek optional", "mock-provider in-process tests for streaming,", "  session continuity across views, workspace SSE", "DOM smoke walkthrough + visual check scripts"]);

// 6. foundation
sectionLabel(40, 1244, "6 · DETERMINISTIC FOUNDATION (what the tools operate on)");
const fw = (W - 80 - 2 * 12) / 3;
box(40, 1266, fw, 128, "Model registry (model/1)", C.green, ["src/models/registry.ts + loadGenerated.ts", "optics-flow · optics-jobshop · cash-cycle", "· b2b-saas-sales-funnel (agent-generated)", "params w/ defaults · outputs · invariants", "seeded PRNG · pure simulate() · replayable"]);
box(40 + fw + 12, 1266, fw, 128, "Aster Optics OKF dataset", C.purple, ["179 OKF concepts · 710 graph links", "45,777 records · 23 CSV tables (cents)", "SQLite mirror reconstructed in memory", "23 metric SQL contracts ↔ kpi-domains.md", "freshness/lifecycle metadata respected"]);
box(40 + 2 * (fw + 12), 1266, fw, 128, "Enterprise knowledge layer", C.teal, ["src/core/modules.ts — module manifest registry", "manifest.json per module (permissions, scope)", "metric contracts: id, unit, source, cadence", "OKF bundle readable as wiki + graph", "deterministic seed data for every view"]);

// footer
text(40, 1432, "Runtime: Node ≥ 20 · TypeScript strict · Vite/React/three.js shell · iframe microapps · DeepSeek-first provider abstraction (OpenAI-compatible tool calling)", 11.5, C.muted);
text(40, 1452, "Scope note: no multi-user auth, tenant boundary, or OS-level isolation yet — local single-operator tool; data/logs are synthetic and sensitive.", 11.5, C.muted);
out.push("</svg>");
writeFileSync(new URL("../docs/harness-capabilities.svg", import.meta.url), out.join("\n"));
console.log("wrote docs/harness-capabilities.svg");
