# Architecture (v2 — incorporates Forma mockups and 8-domain KPI strategy)

Reference mockups: `Forma` prototype (inbound zip): single-page board demo with numerical kernel, tool studio generator, CSV ingestion, OKF export, deterministic agent intents. Concepts kept; runtime replaced with the modular suite design.

## Layers

```
ERP · MES · CRM · ITSM · QMS · PLM · HRIS · files
        │
        ▼
Data ingestion & validation  (separate module, own agent)
        │
        ├──────────────► Enterprise data model (ontology, entities, facts, metric contracts)
        │
        └──────────────► LLM wiki + OKF packages (evidence, definitions, lineage)
                                │
                                ▼
                      Agent orchestrator  (harness per module + shared harness SDK)
                                │
                                ▼
                      Harness generator (module scaffold from spec)
                                │
                                ▼
                      Validation & approval (schema, evals, preview, revision)
                                │
                                ▼
                      Versioned tool runtime
                     ┌──────────┬──────────┬─────────────────┐
                   Finance   Production   Custom microapps
                     └──────────┴──────────┴─────────────────┘
                                │
                                ▼
                      Executive workspace (shell + design system)
```

## Repo layout

```
docs/            proposal, architecture, harness, kpi-domains, demo-manufacturer
src/core/        manifests, metric contracts, module registry, ids, validation
src/harness/     provider adapters, agent loop, tools, workspace/sandbox, evals
src/model/       enterprise model, optics simulator (two lines), dataset generation
src/runtime/     host runtime, microapp protocol, design tokens
src/modules/     finance-insight, production, ingestion (each: manifest, harness, ui)
apps/studio/     shell UI
tests/           node:test suites
```

Runtime: zero-build ESM on Node for the foundation (fast, testable); UI in the browser with per-module iframe microapps; three.js for 3D where needed; Godot optional sidecar for heavy simulation.

## Demo manufacturer (from mockups + decisions)

Line A — **Klarblick eyeglasses** (mass production flow line): takt, buffers, automated stations.
Line B — **Lumina microscopes** (workshop job shop): discrete manual stations, variable times, queues, rework.
Live per-machine telemetry emulated by a discrete-event simulator, same event schema for both lines.

See [demo-manufacturer.md](demo-manufacturer.md) and [kpi-domains.md](kpi-domains.md).

## Local module/1 profile

Built-in JSON manifests declare an id, name, version, permissions, dataScopes,
metrics, ui, agent and models. The host resolves these against known model
outputs and a metric catalogue. Only bundled modules can name an agent or
privileged view. Imported modules are read-only metric monitors. Tool studio
validates before preview, asks for approval to activate, and allows disabling
or re-enabling a monitor in memory. Imports cannot load scripts or URLs.
Frames receive only the selected metrics and theme via forma messages.
