# Model builder — generated deterministic simulators from description

Requirement: an agent must be able to create **new deterministic simulators from open-ended input** — text, a picture/diagram, a table, or a conversation — for **any dataflow**, not only production lines. In other words, the harness should be able to do what a coding agent does: understand the domain, write the model as code, test it, show it, and install it.

## Pipeline

1. **Brief** — text, diagram/image, pasted table, uploaded dataset, or chat refinement. Vision-capable models read diagrams; otherwise the user describes flows in plain language. Output is an explicit brief, not an immediate guess at code.
2. **Model spec** (human-readable + JSON `model/1`):
   - purpose and decision it supports; time base (minute / day / month) and horizon
   - entities and state variables; stocks, flows, queues, stocks-with-feedback
   - transition rules / equations, units on every quantity
   - parameters: name, unit, default, plausible range, source
   - stochastic inputs: distribution, seed policy
   - outputs: series and summary KPIs, with metric contracts
   - invariants: conservation, non-negativity, capacity bounds, calibration targets
3. **Codegen** — TypeScript module implementing a small, fixed interface:
   ```
   export interface Model<P> {
     id: string; version: string; paramsSchema: JsonSchema;
     simulate(params: P, opts: { steps: number; seed: number }): ModelResult;
     step?(state: unknown, params: P, rng: () => number): unknown;
   }
   ```
   Pure functions, explicit step size, seeded RNG, no wall-clock, no I/O, no hidden constants.
4. **Validation** — typecheck; unit tests for invariants; determinism test (same seed → identical output; different seed → only stochastic parts differ); bounds; regression fixtures; calibration/backtest where data exists; sensitivity sanity (raising a price does not lower revenue, etc.).
5. **Register** — versioned model in the model registry with manifest and source; modules bind to it like they bind to metrics. UI renderer is chosen from the spec: KPI tiles, time-series, flows/Sankey, table, optional 3D.
6. **Iterate** — the same harness loop as code work: run tests, read failures, repair, re-run, bounded iterations, escalate to user when the spec is ambiguous. Install only after the validation gate.

## Determinism contract

- One seeded PRNG threaded through the model; no `Math.random`, no `Date.now`.
- Same inputs + same seed = byte-identical results and the same trace.
- All numbers adjustable via params; defaults documented with sources.
- The model is code in the repo, reviewable and diffable, not prompt arithmetic.

## Example dataflows (open-ended)

Cash-flow / working-capital cycle; sales funnel and pipeline conversion; supply-chain inventory and bullwhip; capacity expansion with lead times; R&D portfolio stage gates; service desk backlog; customer churn cohorts. Production lines are one instance of the general pattern.

## Antipatterns

- Model answers computed ad hoc in prose instead of by the simulator.
- Hard-coded constants buried in logic (must be parameters).
- Non-deterministic wall-clock/randomness or hidden environment reads.
- Shipping a model without invariant tests or before the approval gate.

## Local model/1 profile

Use a numeric three-part version and a horizon of 1–100000 steps. Numeric
parameters and declared outputs have units. Give each parameter, output and
invariant a unique key within its list. Time series have one finite value per
step. Set seriesAxis to "station" for cross-sectional optics vectors. Declare
each required output by its series or summary key.

The builder stages proposals separately from the trusted models directory.
Only an explicit execution grant permits test or simulation dispatch. A
successful default run, deterministic replay, passing node:test suite and
separate installation approval are required before promotion. Installation
never replaces an existing model. Review source before granting execution.
Node permissions and timeouts reduce exposure but do not isolate hostile code.

### Review and promotion

Each createModelBuilderAgent run owns its tool state. Pass an explicit
`approve` policy for staging and execution. Inspect the returned `proposal.dir`
and `proposal.revision`. Only a completed verified run exposes a usable
`result.review(approveInstallation)` path. Its separate approval callback
receives the exact model ID and digest. Promotion checks the files again and
moves the directory into models/. Restart the API to refresh the catalogue.
The proposal files survive restart but the run's verification state does not.
Staged test_model runs strict tsc before node:test. Model execution and tests
use Node permissions, bounded output, an empty child environment and timeouts.
The TypeScript compiler and installed catalogue are trusted host processes.
Use separate OS or container isolation before evaluating untrusted authors.

The offline fixture in tests/contracts.test.ts exercises the complete staged
workflow. The optional live command
`node scripts/model-builder-eval.ts --execute-proposal` sends evals/backlog.json's
brief to DeepSeek and grants temporary staging and execution. It fails unless
the expected backlog and service series match, replay and tests pass, and the
agent returns a final summary. The workspace is temporary and never promoted.
