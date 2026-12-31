# Company Modeling Suite — Proposal

Historical design proposal, 2026-12-31. See [the implementation summary](../AGENTS.md) for current scope. Working name: **Meridian** (directory `company-modeling-suite`).

## 1. What it is

A modular, agentic suite for modeling and monitoring a company or department end to end, presentable to an executive board. One shell hosts N modules; each module models one domain (Financial Insight, Production, Ingestion, ...) with its own agent harness, its own UI microapp, and its own place in the enterprise knowledge model.

Built on existing workspace work:
- **Design:** `micro-motion` (interactive animations + spring physics, reduced-motion safe) and `haishoku-soukan-palettes` (colour system, 378 palettes / 210 named colours) — together the "design queue".
- **Pipeline:** `small-project-pipeline` and `agent-studio` (module graph, artifact rail, approval gate).

## 2. Decisions (locked)

| Topic | Decision |
| --- | --- |
| Ingestion | Separate module with its own agent, permissions and audit trail; owns the inbox and exposes internal events. |
| OKF | Open Knowledge Format: interchange/export format for knowledge packages (ontology, metric catalog, wiki pages). |
| Design | micro-motion animations + haishoku-soukan palettes as design tokens. |
| Demo target | Manufacturer with two deliberately different lines: mass-production eyeglasses line and workshop-based microscope line. |
| Live data | Per-machine production telemetry emulated by a discrete-event simulator with accelerated time. |
| LLM | Existing DeepSeek provider (secret-ref managed); no key pasted in chat or repo. |
| Runtime | TypeScript web runtime; microapps sandboxed in iframes; three.js/R3F for 3D; Godot 4 only for heavy simulation modules. |

## 3. Architecture

### 3.1 Shell
Module registry, global enterprise knowledge model, design tokens, runtime host, agent router, permission/approval gate, artifact versioning, OKF import/export.

### 3.2 Module contract

```
module/
  manifest.json     # id, version, permissions, data scopes, metrics, UI entry, agent binding
  data/             # ontology fragment, metric definitions, connector config
  harness/          # agent: system prompt, tools, schemas, guardrails, evals
  ui/               # microapp bundle (or generator spec + generated output)
  tests/
```

Microapps get a typed message protocol (data queries, theme, resize, actions) from the host and cannot touch the data store directly.

### 3.3 Agent and generator model
- **Module agent:** bound to a module, tools scoped to that module's data and actions.
- **Harness generator:** natural-language spec -> module scaffold (manifest, ontology fragment, metric contracts, harness, UI from vetted component kit, eval suite, preview sandbox).
- **Approval gate:** generated or remodeled artifacts are versions; promotion is human-approved. Live modules never mutate in place.
- **Quality floor:** default board views are curated; generated variants are for "remodel this view" exploration.

### 3.4 Data model
- Entity ontology: OrgUnit, Department, Employee, Customer, Supplier, Product, Plant, Line, Station/Machine, Order, ... plus Metric, KPI, Risk, Initiative.
- Metric contracts: id, formula, unit, grain, source system, refresh cadence, owner, target/benchmark, direction.
- **LLM wiki:** generated + curated pages per entity and metric, backed by the graph, with provenance, lineage, confidence and versioning; agents cite pages.
- Storage for demo: DuckDB + SQLite + vector index. Postgres later.
- OKF packages for import/export.

### 3.5 Runtime
Web runtime hosts iframe microapps with design tokens and micro-motion injected. Charts via ECharts/Observable Plot; 3D via three.js/R3F. Godot optional sidecar for simulation-heavy modules.

## 4. Ingestion module (separate module)

Zero-friction inbox: drop files/folders/links, the ingestion agent vets and files.

Pipeline stages (each an inspectable, re-runnable tool):
1. Sniff & parse — type detection, encoding, OCR, table extraction; immutable raw artifact.
2. Profile & vet — schema inference, column profiling, PII detection, freshness, duplicates, quarantine malformed rows.
3. Classify — semantic match against ontology using column semantics and samples, not filenames.
4. Route & canonicalise — map columns to entities/metrics, derive metrics from contracts, attach grain.
5. Wiki write — entity/metric pages with provenance, lineage, confidence.
6. Link & reconcile — dedupe, link, flag conflicts instead of overwriting.
7. Gate — high confidence auto-commits; medium goes to review queue; low/conflicting is quarantined. Re-ingest creates versions.

Principles: raw artifact immutable; knowledge versioned; agent proposes / deterministic code writes; confidence first-class; ontology extension is a reviewable proposal; PII scoping at ingestion; idempotent observable jobs.
Formats: csv/tsv, xlsx, json, parquet, pdf tables, email+attachments, URL/API pull. ERP connectors later.

## 5. Financial Insight module

Metric catalogue (contracts, not loose numbers):
- Financial/board: revenue, growth, ARR/MRR, bookings, backlog, gross margin, contribution margin, EBITDA + margin, operating/net margin, Rule of 40, OCF, FCF + margin, burn rate, burn multiple, runway, CCC (DSO/DPO/DIO), working capital, ROIC/ROE, net debt/EBITDA, interest coverage, current/quick ratio, budget variance, forecast accuracy.
- Unit economics: CAC, LTV, LTV/CAC, CAC payback, ACV/ASP, magic number.
- Retention: GRR, NRR, logo churn, revenue churn, expansion.
- Commercial: pipeline value/coverage, win rate, sales cycle, quota attainment, NPS/CSAT, market share.

## 6. Production module

ISO 22400-aligned KPIs: OEE (availability x performance x quality), availability, performance efficiency, quality ratio, throughput, cycle time vs design, schedule adherence/OTD, FPY, scrap/rework rate, defect PPM, MTBF, MTTR, capacity utilization, WIP, changeover time, energy per unit, labor productivity, maintenance compliance, inventory turns.

### 6.1 Demo manufacturer
Fictional optics manufacturer (working name **Nordlicht Optik**), two plants/lines:

**Line A — "Klarblick" eyeglasses (mass production)**
- Flow line with fixed takt, buffers, automated stations.
- Stations: injection molding frames, lens grinding, coating, edging, frame assembly, QC inspection, packaging.
- High volume, short cycle times, deterministic routing; OEE and throughput dominate.
- Simulator model: synchronous flow line with takt, station availability, scrap rates, buffer capacities.

**Line B — "Lumina" microscopes (workshop / job shop)**
- Discrete stations, manual assembly, skill-based labor, variable process times, rework loops, long cycle times, WIP queues.
- Workstations: optics bench, tube machining, stage assembly, electronics, final alignment, calibration/QC.
- Dispatch rules and queue dynamics dominate; modeled as discrete-event job shop with routing variability and rework.
- Simulator model: job shop with stochastic processing times, routing/rework, shift and labor constraints.

### 6.2 Live data emulation
- Discrete-event simulator runs the plant model and emits per-machine telemetry at accelerated time: state (running/idle/down/changeover), cycle events, produced/scrap counters, alarms, energy, temperature, queue/WIP, order progress.
- Stream feeds the Production module and (via ingestion/metric contracts) the wiki and Financial Insight.
- Same event schema for both lines; the two lines differ in model parameters and dynamics, not in interfaces.
- Replay/scrub and "what-if" speed controls for board demos.

## 7. Phasing

0. Foundation: shell, module protocol, runtime host, design pack, synthetic optics company dataset.
1. Financial Insight reference module (hand-built).
2. Production module: both lines in simulator, 3D line view, ISO 22400 metrics.
3. Ingestion module: inbox, agent pipeline, wiki write, review queue.
4. Module generator: generate a module from spec; validate by regenerating Production.
5. Connectors, permissions, OKF export/import, multi-company.

## 8. Open items

- Repository name / product name final choice.
- GitHub publishing (private repo) — requires explicit go-ahead.
- Exact DeepSeek model ID and quota for generator/agent runs.
- Which OKF package profile (datapackage.json + CSV + docs) to adopt.
