# AGENTS.md — Enterprise Modeling Suite (working name: Meridian)

Instructions for coding agents (Claude Code, Codex, Antigravity, ...) continuing this project. Read this first, then `docs/harness.md` and `docs/model-builder.md`.

## Vision

An **agentic company/department modeling suite**: one board-grade shell hosting modular plugins ("modules"). Each module models one enterprise domain with its own **agent harness**, its own **UI microapp**, and its place in a shared enterprise knowledge model. Executives can see live KPIs, models, scenarios and 3D plant views; the suite's agents can reshape dataflows, simulators and views from natural language or diagrams — as capable inside the suite as Claude Code is inside a repository.

Core ideas:
- **Everything modeled is a deterministic simulator or metric contract**, never prompt arithmetic.
- **Open-ended model building**: agents generate new deterministic simulators from a description (text, image, table) for *any* dataflow — not just production lines.
- **Harness is the product**: typed tools, context engineering, verification, approvals, durable runs, evals.
- **Board-presentable design**: micro-motion animations + haishoku-soukan palettes as design tokens; 3D via three.js / React Three Fiber.
- **Zero-friction ingestion**: a dedicated module where users fling data in; an agent vets, classifies, routes and writes it into the LLM wiki + knowledge model with provenance, confidence and a review queue.

## Demo

Fictional manufacturer **Nordlicht Optik** with two deliberately different lines (see `docs/demo-manufacturer.md`):
- Line A **Klarblick eyeglasses** — mass-production flow line (takt, buffers, automated stations).
- Line B **Lumina microscopes** — workshop job shop (variable times, queues, rework, shifts).
Per-machine live data emulated by deterministic simulators (same event schema). Synthetic data only.

## Locked decisions

| Topic | Decision |
| --- | --- |
| Language/tooling | TypeScript strict, Vite, React 19, Vitest, three.js/R3F; Node >= 20 (dev box Node 26) |
| Runtime UI | iframe microapps speaking `forma/*` postMessage protocol; host injects tokens/data |
| Ingestion | separate module with its own agent, permissions, audit trail |
| OKF | Open Knowledge Format for knowledge package import/export |
| Design | micro-motion animations + haishoku-soukan-palettes tokens |
| LLM | existing DeepSeek provider; model `deepseek-flash` (1M ctx, image input), key from `DEEPSEEK_API_KEY` or `~/.openclaw/secrets/deepseek.key`; never in repo |
| Demo | Nordlicht Optik two-line manufacturer, live emulated telemetry |
| Determinism | seeded PRNG, pure functions, no wall-clock/I/O inside models; same input+seed = identical output |
| Repo | https://github.com/sirwari/EnterpriseModeling |

## Architecture

```
ERP · MES · CRM · ITSM · QMS · PLM · files
        │
        ▼
Data ingestion & validation (separate module)
        │
        ├──► Enterprise data model (ontology, entities, metrics, contracts)
        └──► LLM wiki + OKF packages
                    │
                    ▼
            Agent orchestrator (harness per module + shared harness SDK)
                    │
                    ▼
            Harness / model / tool generator (scaffold from spec)
                    │
                    ▼
            Validation & approval (schema, invariants, evals, preview, revisions)
                    │
                    ▼
            Versioned tool runtime
        ┌───────────┬─────────────┬──────────────────┐
     Finance    Production    Custom microapps (+ Ingestion, Quality, ...)
        └───────────┴─────────────┴──────────────────┘
                    ▼
            Executive workspace (shell UI + design system)
```

## Current state (DONE — verified)

### Foundations
- `src/harness/schema.ts` — JSON-schema subset validator.
- `src/harness/tools.ts` — `defineTool`, `ToolRegistry` (validation, risk classes read/write/execute/network, approval hook, result truncation).
- `src/harness/provider.ts` — `Provider` interface, DeepSeek adapter (OpenAI-compatible `/chat/completions`, tool calling, retries, key resolution), deterministic `createMockProvider`.
- `src/harness/loop.ts` — `runAgent` loop: messages, tool calls, events, budgets, maxSteps, usage accounting. Live-tested against DeepSeek (tool call → answer in 2 steps).
- `src/harness/workspace.ts` — confined file tools + allowlisted command sandbox.
- `src/model/optics/simulator.ts` — deterministic factories: `simulateFlowLine` (glasses line: 7 stations, failures, buffers, scrap at QC) and `simulateJobShop` (microscope workshop: 6 stations, queued jobs, rework, shifts). Results: ~50.8k good/month glasses, bottleneck coating ~85.8% OEE; ~190 microscopes/month, cycle ~8.1k min, OTD 99%, WIP 84.

### Studio app (Vite/React)
- `src/app/App.tsx` — shell: Executive overview, Production, Financial insight (domain table from docs), Tool studio.
- `src/app/Production3D.tsx` — R3F scenes: flow line (animated units, bottleneck marker, canvas-sprite labels) and job shop (queue cubes, utilization lighting).
- `src/app/styles.css` — dark executive theme tokens.
- `src/runtime/protocol.ts` — `forma/*` host↔microapp message protocol.
- `src/microapps/oeeMonitor.ts` — sandboxed iframe microapp example (bar chart driven by host data).
- `scripts/visual-check.mjs` — headless Chromium smoke check (screenshots in /tmp/ems-*.png, expects `vite preview --port 4173`). Currently 0 console errors.

### Model registry, model builder & generated simulators (DONE)
- `src/models/types.ts` — `model/1` spec schema + validation, `Model`, `ModelResult`.
- `src/models/registry.ts` — `ModelRegistry` (register/get/list/ids, spec + duplicate validation), `createDefaultRegistry()` with `optics-flow`, `optics-jobshop`, `cash-cycle`.
- `src/model-runtime/runCli.ts` — subprocess runner (`node runCli.ts <model.ts> '<opts>'`) printing model JSON.
- `src/model-builder/tools.ts` — harness tools `validate_model_spec` (read), `write_model` (write, approval-gated), `run_model` / `test_model` (execute, subprocess with timeout; result validated with `validateModelResult`).
- `models/cash-cycle/` — reference generated dataflow simulator: `spec.json`, `model.ts` (working-capital cash cycle: revenue growth, DSO/DIO/DPO, OCF, FCF, cash), `model.test.ts` (6 node:test invariants incl. cash roll-forward and determinism).
- `tests/models.test.ts` (4) covers registry + model-builder tools.

### Live module agent (DONE)
- `src/modules/production/agent.ts` — production module agent: system prompt + simulator-backed tools `plant_summary`, `station_detail`, `run_scenario` (what-if availability/servers, baseline vs scenario vs delta).
- `server/agent-server.ts` — local API `POST /api/agent {message}` → `{reply, steps, usage, toolsUsed}` (port 8791, env `AGENT_PORT`); Vite dev proxy `/api` → 8791.
- `src/app/App.tsx` Production tab: live agent textarea wired to `/api/agent`, shows reply + steps/tokens/tools.
- Verified live: DeepSeek calls tools and answers (e.g. scenario gives 50,776 → 52,390 units, +1,614); browser test `scripts/agent-ui-check.mjs` passes with 0 console errors.

### Model builder live eval & generated model (DONE)
- `src/modules/model-builder/agent.ts` — model-builder agent (system prompt + tools). Workflow hardening: validate tool is hidden after a valid spec; loop detection in `runAgent` (`loop_detected` after 4 identical calls); validate tool returns `next` guidance.
- `scripts/model-builder-eval.ts` — live eval: agent builds a model from a brief end-to-end (validate → write_model → run_model → test_model → summary). Verified: generated `models/b2b-saas-sales-funnel/` (spec + model.ts + model.test.ts, 12 node tests passing).
- `src/models/loadGenerated.ts` — loads `models/<id>/model.ts` into a merged registry; `GET /api/models` serves specs + default run results.
- UI **Models** tab — model cards with summary metrics, sparklines of series, params and invariants.

### Scenario apply in UI (DONE)
- `/api/agent` returns `scenario` (parsed from `run_scenario` tool call + result); Production tab applies it: browser re-runs patched line config through the simulator, 3D view + KPIs switch to scenario values, header shows scenario pill, Reset restores baseline.
- Verified in browser (`scripts/scenario-ui-check.mjs`): "coating availability 90%" → applied, good output 50,776 → 52,390, 0 console errors.

### Harness hardening (DONE)
- Provider: request timeout (120s default) via AbortSignal; `reasoning_effort` defaults to `low` (env `DEEPSEEK_EFFORT`; was burning 8k output tokens on hidden reasoning and returning no tool calls); default `max_tokens` 8192; `finishReason` surfaced on every response.
- Loop detection: argument signatures are canonicalised (key-order independent JSON); after 2 identical calls a reminder is injected; after 4 identical calls or 7 consecutive calls to the same tool with different args, or >40 tool calls total, the run stops as `loop_detected`.
- Truncation handling: if a tool call's JSON arguments are broken and `finish_reason=length`, the model receives an explicit "arguments truncated by output token limit, re-issue shorter" error instead of a generic JSON error.
- Events: `assistant` events carry `finishReason`; `tool_end` carries result/error; `final` carries stopped reason and usage.

### Sessions, streaming, observability (DONE)
- `POST /api/agent/stream` streams NDJSON-style SSE (`data: {AgentEvent}`) and ends with `{type:"done", reply, steps, stopped, usage, scenario, toolsUsed, sessionId}`; `POST /api/agent` remains for non-streaming callers.
- Sessions: `sessionId` in/out, history trimmed to last 30 messages, persisted to `data/sessions/<id>.json`; UI keeps the production session in localStorage with a "New session" button. Verified multi-turn: follow-up question answered from prior context.
- Run trace log: each run appends `{ts, sessionId, module, durationMs, message, steps, stopped, usage, toolsUsed}` to `data/runs.jsonl`.
- UI Production agent panel streams live trace lines (step, → tool, ✓/✗) while running, then shows the reply and token/tool meta.

### Tests & verification (all passing at time of writing)
- Vitest: `tests/harness.test.ts` (11), `tests/simulator.test.ts` (4), `tests/models.test.ts` (4), `tests/production-agent.test.ts` (3) — 22 total. Node tests: `models/cash-cycle/model.test.ts` (6), `models/b2b-saas-sales-funnel/model.test.ts` (12). `npm run typecheck` clean, `npm run build` succeeds.
- Scripts: `npm run dev`, `npm run agent`, `node scripts/visual-check.mjs` (preview 4173), `node scripts/agent-ui-check.mjs` (dev 5173 + agent server), `node scripts/scenario-ui-check.mjs`, `node scripts/model-builder-eval.ts` (live, ~2–3 min).

### Commands
```bash
npm install
npm run dev          # http://127.0.0.1:5173
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run build        # vite build
npm run sim          # print a month of both demo lines
npm run agent        # local agent API on http://127.0.0.1:8791 (uses DeepSeek; run alongside dev)
```

## Still to implement (roadmap)

### Phase 1b — Model builder follow-ups (remaining)
- Record the model-builder eval as a repeatable regression check with saved briefs and pass criteria.
- Image/diagram input via `deepseek-flash` vision for model specs (model accepts image inputs).
- Bind generated model outputs to a generated microapp/chart automatically (currently Models tab renders summary + sparklines).

### Phase 2b — Scenario apply in UI (remaining)
- Apply job-shop (Line B) server scenarios visually beyond util lighting (queue animation changes with scenario).
- Per-module sessions beyond Production (finance/ingestion later) and a session list/history viewer.
- Move from in-memory + JSON session store to SQLite when persistence work starts (Phase 8).

### Phase 3 — Module manifest contract + registry
- `manifest.json` schema: id, version, permissions, data scopes, metrics, UI entry, agent binding, model refs.
- Module loader, validation, lifecycle states; Tool studio imports manifests; microapp registry hosts `ui/` bundles.

### Phase 4 — Ingestion module
- Inbox UI (drop zone) + ingestion agent harness (sniff/parse, profile/vet, classify, route, wiki write, link/reconcile, confidence gate).
- Immutable raw artifact store + versioned knowledge; review queue UI; PII tagging.
- File parsers: csv/tsv/xlsx/json/parquet/pdf tables/email.

### Phase 5 — Enterprise knowledge model + LLM wiki + OKF
- Entity ontology, metric contracts registry, lineage.
- Wiki pages generated from graph with provenance/confidence/versioning; hybrid search.
- OKF import/export packages (datapackage.json + CSV + Markdown).

### Phase 6 — More modules
- Financial Insight (financial metrics wired from models + wiki), Quality, Supply Chain, Workforce, Innovation, IT operations, Strategy (8 domains in `docs/kpi-domains.md`).
- Harness/tool generator: spec → module scaffold (manifest, ontology fragment, metrics, harness, UI, evals, preview) with approval gate.

### Phase 7 — Design & polish
- Integrate micro-motion patterns and haishoku-soukan palette tokens; reduced-motion fallbacks.
- Generate 3D scenes from model specs (auto-layout from stocks/flows); visual polish for board demo.

### Phase 8 — Production hardening
- Persistence (DuckDB/SQLite/Postgres), revision store, audit log; permissions/roles; auth; packaging (Tauri optional); CI.

## Conventions

- **TypeScript strict**; relative imports with `.ts` extension; no `any` unless isolated at boundaries.
- **Zero-dependency preference** in core; Vite/React/three allowed in app.
- **Tests for every kernel/model change**: invariants, determinism (same seed → identical output), bounds, conservation; add regression snapshots. Never weaken tests to pass.
- **Validation before mutation**: agent-generated models/manifests are proposals; validate schema + run tests + approval before writing/installing.
- **Determinism contract** for simulators: one seeded PRNG threaded through; no `Math.random`, `Date.now`, network/IO inside `simulate`; all constants are params with units/defaults.
- **Metric contracts**: id, formula, unit, grain, source, cadence, owner, target, direction.
- **UI**: microapps are sandboxed iframes; only the `forma/*` protocol, never direct data-store access. Use design tokens, not ad-hoc colors.
- **Secrets**: never commit keys; DeepSeek via env or the existing secret file.
- **Commits**: conventional, descriptive; keep unrelated changes out; push to `main` only with owner go-ahead (owner has given standing go-ahead for this repo's build-out — still verify before destructive ops).
- **Docs first**: update `docs/` and this file when decisions change.

## Open items / questions for the owner

- OKF import/export profile confirmation (datapackage.json + CSV + Markdown assumption).
- Demo dataset breadth beyond optics (synthetic company financials to feed Financial Insight).
- Packaging: keep web/local dev server or add Tauri desktop for board demo.
- Auth/roles for enterprise deployment (out of scope for demo).
