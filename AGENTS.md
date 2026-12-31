# AGENTS.md — Enterprise Modeling Suite (working name: Meridian)

Instructions for coding agents (Claude Code, Codex, Antigravity, ...) continuing this project. Read this first, then `docs/harness.md`, `docs/model-builder.md`, `docs/workspace.md` and `docs/design.md`.

## Vision

An **agentic company/department modeling suite**: one board-grade shell hosting modular plugins ("modules"). Each module models one enterprise domain with its own **agent harness**, its own **UI microapp**, and its place in a shared enterprise knowledge model. Executives can see live KPIs, models, scenarios and 3D plant views; the suite's agents can reshape dataflows, simulators and views from natural language or diagrams — as capable inside the suite as Claude Code is inside a repository.

Core ideas:
- **Everything modeled is a deterministic simulator or metric contract**, never prompt arithmetic.
- **Open-ended model building**: agents generate new deterministic simulators from a description (text, image, table) for *any* dataflow — not just production lines.
- **Harness is the product**: typed tools, context engineering, verification, approvals, durable runs, evals.
- **Board-presentable design**: micro-motion animations + haishoku-soukan palettes as design tokens; 3D via three.js / React Three Fiber.
- **Zero-friction ingestion**: a dedicated module where users fling data in; an agent vets, classifies, routes and writes it into the LLM wiki + knowledge model with provenance, confidence and a review queue.

## Demo

**Aster Optics** is the enterprise knowledge demo. Start with the monthly close and follow evidence into the wiki and station feeds. Read [docs/aster.md](docs/aster.md) and [docs/kpi-domains.md](docs/kpi-domains.md) before changing this dataset.

**Nordlicht Optik** remains the separate seeded simulator demo with two deliberately different lines (see `docs/demo-manufacturer.md`):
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
| Demo | Aster Optics monthly lab alongside the independent Nordlicht Optik simulations |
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

## Current implementation

Use Node 26 and npm for the complete development workflow. The package floor is 20, but direct .ts execution and the builder permission flags require a newer runtime. See README for startup and verification.

### Harness and API

- `src/harness/` contains the JSON-schema subset, tool registry, provider adapters, loop, turn compaction and trusted-workspace tools. Read is the default approval class. Writes, execution and network need a policy. Result contracts are optional. Workspace tools reject symlink components and accept exact commands. Never treat these controls as OS isolation.
- DeepSeek uses low reasoning effort by default, 8192 output tokens, a 120-second request timeout and retries for transient errors. The loop retains canonical argument comparison, repeat guidance, limits of three identical calls, six consecutive calls to one tool and 40 total calls, explicit truncated-argument recovery, usage accounting and cancellation. The default total token budget is checked between responses.
- `server/api.ts` serves JSON and SSE on POST /api/agent and /api/agent/stream. Requests take message, optional sessionId and module (production by default, finance, aster or workspace). Sessions persist whole turns up to 30 messages and 48k characters in data/sessions, with separate subdirectories for finance, aster and workspace. The UI remembers the module's session ID. data/runs.jsonl retains summary traces including prompt prefixes. data/events.jsonl stores step and tool receipts keyed by run ID. Keep data local and ignored.
- GET /api/models serves validated specs and default runs. Installed packages are trusted application code. The API caches the catalogue until restart.

### Shared workspace

- `src/workspace/` defines view context, nine proposal tools, browser validation, SSE handling and undo. Ask Meridian stays mounted across views. Command K or Control K opens the dock. A single workspace session follows route changes. Existing module endpoints remain separate.
- Executive overview combines the Aster monthly close, revenue versus plant plans, December recovery, Nordlicht line drill-downs, independent forecast and optional monitors. Keep entity IDs, simulator inputs, selected panels and theme in shell state. Reuse shared token roles in frames and honor reduced motion.
- Use `src/workspace/close.ts` for the board and agent revenue comparison. Keep the reporting close separate from a pinned chart inspection. Never mix the inspected month into the headline or December recovery case. Preserve the month picker, keyboard inspection and mobile Menu.
- The shared styles and token definitions live in `src/app/styles.css` and the executive composition in `src/app/board.css`. See [docs/design.md](docs/design.md) for palette attribution, layouts and review steps. Keep station vectors categorical.
- Server tools can draft up to eight changes in a completed turn. Only explicit browser review can commit the resulting revision. Reject stale or invalid batches. Never act on assistant prose or implicit scenario results. Monitor installation uses exact metric bindings, an isolated registry fork and the fixed renderer. Keep the last 20 agent revisions for page-local undo.
- Only share bounded, typed context. Never include dropped files, filenames, draft manifests, secrets or answer keys. The local API is unauthenticated. Route-based tool selection is not access control. See [docs/workspace.md](docs/workspace.md) for scopes and verification.

### Aster data and knowledge

- `fixtures/aster/` is the self-contained text snapshot for 2026-12-31. `src/aster/` loads 179 OKF concepts, 710 directed links and 23 CSV tables, rebuilds SQLite in memory and runs all 23 monthly metric queries. Vite emits a derived /aster.json. Restart dev and agent servers after fixture changes.
- The Aster analyst has its own read-only binding. Search defaults to current pages. Keep expired, deprecated and draft evidence separate and preserve replacement links. Never put answer keys into the index, browser asset or provider prompt. Use `npm run eval:aster` offline. The optional --live flag sends evidence to DeepSeek for 48 blind runs.
- All records are synthetic. Submonthly allocations cannot establish causality. Keep cents, euros, CSV percentage points and SQL fractions distinct. Use ratio-of-sums OEE. Five Forma watches refer to baseline. Apply one supplied December case at a time. Modeled gains exclude project costs and confer no approval.
- The external lab is at `../aster-optics-okf/Aster-Optics`. Read START-HERE.md there. Use Python 3.10+ and seed 271828 with lab/generator/build.py, then run lab/validate.py on the generated tree. Import with `node scripts/import-aster.ts SOURCE NEW_DESTINATION` and review the diff including all SQL. Follow [the reproduction steps](docs/aster.md#reproduce-the-import). Keep the database binary outside the repo. This loader accepts trusted lab inputs only.

### Models and builder

- `src/models/` validates model/1 specs, inputs and outputs, with a separate station axis for optics. Built-ins are optics-flow, optics-jobshop and cash-cycle. The installed B2B SaaS funnel is also available through the API. Both financial and funnel models use spec.json as the default source.
- `src/model-builder/`, `src/model-runtime/` and `src/modules/model-builder/` support validation, proposal staging in .proposals/, restricted subprocess runs, default replay, strict typechecking and node:test. The agent has no installation tool. A separate reviewer can approve the exact verified revision using the returned review function. Never grant execution to unreviewed sources on a sensitive host. See docs/model-builder.md.
- For 30 days, seeds 7 and 11, Line A produces 50,776 good units. Line B receives 282 orders, completes 201, averages 7,066 minutes and closes with 81 WIP. Fixed workload sampling keeps workshop capacity comparisons paired. A third alignment server gives 203 completions and 6,859 minutes. These outputs supersede the old dispatch-dependent baseline.

### Modules and studio

- `src/core/` contains the module/1 schema, lifecycle registry and six synthetic metric contracts. Production and Finance expose separate read-only agent tools. Ingestion is local profiling only. Tool studio accepts scoped read-only monitor manifests with explicit approval. It cannot import executable code. Manifests and review profiles in the browser disappear on reload.
- `src/app/` implements the board, manual and agent-driven production scenarios, workshop queue playback, 24-month independent cash forecast, local ingestion review, models and Tool studio. The host supplies theme and selected metric rows to sandboxed frames. Workshop utilization and flow OEE are different measurements.
- The UI uses palette tokens, motion preferences, a lazy 3D chunk and a text fallback. Production views show seeded runs, not a live factory feed.

### Commands and tests

```sh
npm ci
npm run dev
npm run agent
npm run sim
npm run eval:aster
npm run verify
```

The offline check covers the app, server, models and scripts with strict tsc, 79 Vitest tests, 20 node:test cases and a Vite build. Run `node scripts/check-contrast.ts` to print the six tested theme and accent combinations. The browser scripts require Chromium. The visual check includes desktop and mobile captures of both board themes and Finance. Live agent checks and the opt-in model-builder eval use DeepSeek. See README and docs/model-builder.md for prerequisites.

## Remaining roadmap

1. **Harness and generation** — durable workspace receipts and review state, resumable checkpoints, redaction and retention policy, model revisions and rollback, evaluator diversity, diagram input, stronger isolation and independently authored invariants. Generalize beyond the fixed monitor renderer.
2. **Modules** — versioned installation, durable approvals and session history UI. Extend the manifest policy to additional reviewed UI bundles and capability grants. Keep arbitrary imports out of the host.
3. **Ingestion** — dedicated agent harness, immutable artifact store, audit trail, classification, routing, confidence gates, persistent review decisions and parsers for xlsx, parquet, PDF and email.
4. **Knowledge and domains** — generalize the Aster reader into reviewed OKF import/export, editable wiki, ontology, lineage and verified links between production and financial models. Expand into Quality, Supply Chain, Workforce, Innovation, IT Operations and Strategy. Generate complete module scaffolds through review.
5. **Studio** — common machine telemetry schema, replay beyond daily queues, generated scenes and further accessibility and board-device testing.
6. **Hardening** — SQLite or database persistence, roles, authentication, deployment packaging and CI. The current API is local and unauthenticated.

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

- OKF support beyond the supplied 0.3 Markdown and CSV profile, including export and review policy.
- Mapping Aster monthly accounts to Financial Insight forecast assumptions and approval rules.
- Packaging: keep web/local dev server or add Tauri desktop for board demo.
- Auth/roles for enterprise deployment (out of scope for demo).
