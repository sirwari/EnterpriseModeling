# Architecture (v2 — incorporates Forma mockups and 8-domain KPI strategy)

Reference mockups: `Forma` prototype (inbound zip): single-page board demo with numerical kernel, tool studio generator, CSV ingestion, OKF export, deterministic agent intents. Concepts kept; runtime replaced with the modular suite design.

## Target layers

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

## Running implementation

| Path | Responsibility |
| --- | --- |
| src/aster/, fixtures/aster/ | Trusted OKF loader, in-memory SQLite, search, agent and Forma snapshot |
| src/core/ | Module manifests, scope validation, lifecycle, metric catalogue |
| src/harness/ | Tool policy, schema validation, providers, loop, history, workspace |
| src/model/optics/ | Seeded flow and workshop kernels |
| src/models/, models/ | Registry, runtime contracts and installed simulators |
| src/model-builder/, src/model-runtime/ | Proposal tools and subprocess runner |
| src/modules/ | Production and finance agents, ingestion profiler, builder workflow |
| src/runtime/, src/microapps/ | Typed host messages and bundled iframe renderer |
| src/app/ | React studio, design tokens, lazy R3F scenes |
| server/ | Node API, SSE, per-module sessions, run and event logs |
| tests/, evals/ | Offline Vitest suites and saved builder brief |

The studio runs manual scenarios in the browser. Production tools and the host
share scenario functions. Financial Insight reads a separate cash-cycle
simulation with synthetic assumptions. The API imports trusted installed
packages for the Models view. No ingestion-to-model or plant-to-cash feed
exists yet. The separate [Aster workspace](aster.md) reads a fixed OKF graph,
wiki and monthly SQL results. The browser receives a derived snapshot and
the API builds its own copy from the same fixture. General OKF import, export,
editable knowledge and database persistence remain design goals. See [demo physics](demo-manufacturer.md) and
[metric contracts](kpi-domains.md).

## Local module/1 profile

Built-in JSON manifests declare an id, name, version, permissions, dataScopes,
metrics, ui, agent and models. The host resolves these against known model
outputs and a metric catalogue. Only bundled modules can name an agent or
privileged view. Imported modules are read-only metric monitors. Tool studio
validates before preview, asks for approval to activate, and allows disabling
or re-enabling a monitor in memory. Imports cannot load scripts or URLs.
Frames receive only the selected metrics and theme via forma messages.
