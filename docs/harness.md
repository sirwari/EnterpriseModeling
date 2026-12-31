# Harness design

Goal: agents inside the suite should be as useful for suite tasks as Claude Code or Antigravity are for code — understand the domain, act through real tools, verify their work, and leave an audit trail. The harness is the core product, not a chat box.

## Target principles

1. **Model-agnostic loop, provider adapters.** DeepSeek first (existing provider), others behind the same interface. No provider-specific logic leaks into tools or modules.
2. **Tools are the product.** Every capability is a typed, documented, permission-scoped tool. Agents, the harness generator, ingestion and microapp agents use the same tool surface — no side doors.
3. **Nothing mutates without verification.** Agent output is a proposal: schema validation + invariants + evals + preview + approval + immutable revision.
4. **Context is curated, not dumped.** Module manifest + metric contracts + relevant wiki pages + data schema slice + module memory, retrieved per step within a token budget.
5. **Runs are durable.** Every step is checkpointed; runs resume, cancel and replay. Every tool call has a receipt.
6. **Memory is explicit.** Per-module AGENTS.md-style guidance, wiki pages, and eval results persist across sessions.

## Layers

| Layer | Responsibility |
| --- | --- |
| Gateway | Provider adapters (chat, tool calling, JSON), retries/backoff, token + cost accounting, redaction. |
| Loop | plan → act → observe → verify; step/token budgets; loop detection; parallel read-only tools; optional planner/worker/reviewer roles. |
| Tools | Capability-scoped registry, JSON-schema argument validation, risk class (read / write / execute / network), result truncation, receipts. |
| Context | System prompt composition, ontology/metric/wiki retrieval, workspace files, todo scratchpad, history compaction. |
| Sandbox | Module workspace on disk, versioned revisions, subprocess test execution with CPU/time/network limits, preview render. |
| Validation | Schema, business invariants, eval suite, permission tests, preview diff. |
| Governance | Approval by risk class, audit log, immutable revisions, rollback by new revision. |
| Observability | Traces (steps, tools, tokens), replay, eval dashboard, staleness/cost signals. |

## Proposed core tool catalog

**Workspace** — list_files, read_file, write_file, patch_file, run_tests, run_command (allowlisted, sandboxed, timeout).
**Knowledge** — search_wiki, read_wiki, describe_entity, list_metrics, get_metric, trace_lineage, sample_dataset, query_data (typed query DSL; raw SQL only in a read-only scoped sandbox).
**Modeling** — create_scenario, set_assumption, run_simulation, compare_scenarios, explain_metric.
**Tool building** — scaffold_module, edit_manifest, edit_harness, edit_ui, preview, install_revision, list_revisions, restore_revision.
**Interaction** — ask_user, todo_write, finish.

Risk classes: read (auto), write (proposal/approval policy), execute (sandboxed + approval), network (explicit grant).

## Loop contract

- Input: module id, task, context bundle, tool registry, budgets (max steps, max tool chars, token budget).
- Each step: call model with system + history + tool schemas → execute tool calls (validate, permission-check, run, truncate, record) → append results.
- Stops on: final answer, budget exhausted, repeated identical failure, user cancel.
- Every run emits events (step, tool_start, tool_end, final, error) for the UI and trace log.
- Tool failures are observations, not crashes: the model sees the error and can recover.

## Validation gate

Before a revision is installed:
1. Manifest/schema valid against module contract.
2. Metric contracts unchanged unless a definition-change approval is present.
3. Eval suite passes (golden questions, expected values, forbidden-scope tests).
4. Preview renders with current snapshot.
5. Approval by risk class; revision written immutably; rollback = new revision.

## DeepSeek adapter

OpenAI-compatible `POST {baseUrl}/chat/completions` with `tools` and `tool_choice=auto`. API key read from env `DEEPSEEK_API_KEY` or the existing secret file, never stored in the repo. Base URL and model id come from env so the endpoint can change without code edits. A deterministic MockProvider implements the same interface for offline tests.

## Evaluation

- **Loop evals** (offline, mock provider): scripted tool sequences, malformed arguments, tool errors, loop termination, budget stop.
- **Task evals** (live model, recorded): "set coating availability to 90%", "create an OEE-by-line monitor", "explain the EBIT change" — assert proposal content and eval pass.
- **Regression**: metric snapshots on fixtures, permission-denial tests, schema drift tests.
- **Red team**: out-of-scope data requests must fail closed, no matter what the model asks for.

## Implemented hardening (2026-12-31)

- **Reasoning budget**: DeepSeek `reasoning_effort` defaults to `low`; `finishReason` is captured; truncated tool arguments get an explicit retry message.
- **Loop detection**: canonicalised argument signatures; reminders on repeats; stops at 4 identical calls, 7 consecutive same-tool calls, or 40 tool calls.
- **Workflow enforcement**: the model-builder hides `validate_model_spec` once a spec is valid so the model must proceed to `write_model`.
- **Streaming + sessions**: `POST /api/agent/stream` streams step/tool events; sessions persist history to `data/sessions`; runs logged to `data/runs.jsonl`.
- **Tests**: loop canonicalisation, same-tool streak stop, truncated-argument guidance, workspace sandbox, model registry/builder.

## Shipped tool surface

Production exposes plant_summary, station_detail and run_scenario. Finance
exposes finance_contracts and cash_scenario. The server selects a registry
through a built-in module binding. No workspace or builder tools are exposed
to those agents. Ingestion currently profiles files in the browser.

The Aster analyst has a dedicated read-only binding and isolated sessions
in `data/sessions/aster`. It can search_aster, read_aster, inspect a monthly
aster_metric, compare an aster_case or request a fixed aster_report by year
or month. Reports cover the group, plants, customers, products, IT services,
operations staffing and monthly defects. The tool accepts no SQL or file
paths. Only explicit audit requests expose non-current pages. Treat retrieved
text as data. See [Aster evaluation](aster.md#retrieval-and-agent-evaluation)
for the paired retrieval and optional blind DeepSeek runs.

The builder stages code with explicit permission. See [the review
workflow](model-builder.md). Workspace commands require approval and run in
the trusted checkout. They can execute project scripts. Symlink checks and
the command allowlist do not provide isolation against hostile local code.

## Local runtime contract

Keep the system instruction first. Retain the newest whole user turns that fit both
message and character budgets, dropping incomplete history at the leading edge.
Check token usage at provider response boundaries and cancellation before dispatch.
Once a batch stops, resolve the remaining tool IDs with errors without running them.
Keep the provider-facing observation bounded, including repeat guidance. Read tools
are allowed by default. Write, execution and network tools need an explicit policy.

The local HTTP boundary accepts JSON, serializes access per session by rejecting
overlap and atomically replaces session files. Persist step and tool receipts
separately from chat history, including failed runs. These are diagnostic traces.
Recovery resumes at the last saved turn. A crashed process cannot replay a
partially executed tool automatically.


POST /api/agent accepts application/json up to 32 KiB. Supply a message and
optionally module (production, finance, aster or workspace) and sessionId (8–64 alphanumerics
or hyphens). The streaming route adds /stream and emits SSE data frames,
ending in done or error. Tool result bodies are omitted from the stream.
Overlapping requests for one module and session return 409. A client disconnect
requests cancellation. A synchronous tool already running can finish first.

The default 100,000-token run limit is based on reported usage and can overshoot
by one response. The last 30 messages within 48,000 serialized characters are
retained by complete user turn. data/events.jsonl omits prompts, arguments and
tool results. data/runs.jsonl includes the first 200 message characters.
Session files contain actual content. Treat all local logs as sensitive.
The API has no multi-user authentication, automatic log rotation or replay.


## Global workspace agent

The shell uses module workspace with a validated context on every turn.
Both JSON and SSE routes accept this module. The session folder is
data/sessions/workspace and one session follows route changes. Module-specific
clients retain their existing API and separate histories.

| Route | Additional read tools |
| --- | --- |
| executive | Aster, production and finance |
| aster, stations, wiki | Aster |
| production | Nordlicht production |
| finance | Independent cash cycle |
| models, ingestion, studio | Visible context only |

All routes offer propose_navigate, propose_appearance, propose_board,
propose_indicators, propose_production, propose_forecast, propose_close,
propose_stations and propose_monitor. The read risk class covers calculation
of a proposed diff only. There is no tool to approve or execute a revision.
The final response includes proposals and incomplete. The dock ignores
scenario fields and free text for mutation. The host independently validates
and reviews each batch as described in [Workspace controls](workspace.md).
Only the operator can apply changes. Server traces record tool activity,
while browser approval and undo receipts live in memory.
