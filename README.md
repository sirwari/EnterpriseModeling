# Meridian · Enterprise Modeling Suite

Meridian is a local studio for two fictional manufacturers. [Aster Optics](docs/aster.md) brings together monthly accounts, nine production lines, a linked knowledge base and 23 SQL metrics. Nordlicht Optik supplies two seeded plant simulations and an independent cash forecast. All inputs and targets are synthetic.

## Run locally

Use npm and Node 26 for the full workflow. The package declares Node 20 as a floor, but the scripts also need native TypeScript execution, built-in SQLite, JSON import attributes and the Node permission flags used by the builder. Node 20 alone cannot run those scripts.

```sh
npm ci
npm run verify
npm run dev
```

Open [the studio](http://127.0.0.1:5173). To load installed model packages and use agents, run `npm run agent` in another terminal. Vite proxies `/api` to loopback port 8791. Restart the API after changing server code or promoting models. Changing `AGENT_PORT` also requires updating the proxy target.

The API reads the DeepSeek key from `DEEPSEEK_API_KEY` or `~/.openclaw/secrets/deepseek.key` only when needed. Optional overrides are `DEEPSEEK_MODEL`, `DEEPSEEK_BASE_URL` and `DEEPSEEK_EFFORT`. No provider is needed for the offline tests or manual scenarios. Agent requests send the prompt, view context, retained history and tool observations to the provider. Use only synthetic data. This demo has no authentication or tenant boundary.

## Ask Meridian

Open the global dock with **Ask Meridian**, **⌘ K** or **Ctrl K** from any
view. Try “Move production to the top and use a compact indigo layout” or
“Build a closing cash and OEE monitor.” Review the proposed changes, then
approve, discard or undo. Local actions work without the API. Restart any
older agent server for the workspace endpoint. See the [workspace guide](docs/workspace.md)
for tools, context sharing and review limits.

## Explore the studio

| View | Try it |
| --- | --- |
| Executive overview | Choose a reporting month. Inspect the 6M or 12M chart to rank plant contributions, open a close, review December recovery or explore a Nordlicht line. |
| Aster Optics | Read a board review, follow evidence, switch Forma watches and compare AA-02 recovery with extended recovery in December 2026. Scenario gains exclude investment costs. |
| Knowledge wiki | Search the linked Aster evidence and optionally include lifecycle examples. |
| Production | Apply 90% coating availability to change output from 50,776 to 52,390. On Line B, use three alignment servers, pause playback and inspect daily queues. Each scenario starts from baseline. |
| Financial insight | Change collection days and growth. Compare the 24-month cash path to baseline and inspect the ledger and contracts. An approved forecast proposal updates the sliders and the ledger. |
| Ingestion | Drop CSV, TSV or flat JSON up to 1 MB per file. Profiles, duplicate counts and possible PII flags stay in browser memory. No upload or knowledge write occurs. |
| Models | Inspect default runs, parameters and invariants. The local API adds installed packages such as the sales funnel to the three built-ins. |
| Tool studio | Validate the sample manifest, check its scope and approve the monitor. Disable or reactivate it during this page session. |

## Verify

- `npm run verify` runs strict typechecking, Vitest, both node:test model suites and the production build. `npm run sim` prints the seeded baselines.
- `npm run eval:aster` compares plain and linked retrieval on 24 prompts and checks the SQL answer keys offline. See [Aster Optics](docs/aster.md) for regeneration, validation and the optional live evaluation.
- `node scripts/check-contrast.ts` reports the text, chart and field contrast ratios in both themes and every accent. See the [design guide](docs/design.md).
- For a WebGL smoke check, build, run `npm run preview -- --port 4173`, then `node scripts/visual-check.mjs`. Set `CHROMIUM_PATH` to a Playwright-compatible Chromium binary if the local macOS default is unavailable. Optional `STUDIO_URL` and `SHOT_DIR` override the preview URL and screenshot directory. The script captures both board themes and Finance at desktop and mobile widths, plus Aster and production views. The default destination is `/tmp`.
- `node scripts/agent-ui-check.mjs` and `node scripts/scenario-ui-check.mjs` require dev, agent and a working provider. They make live calls. The [builder eval](docs/model-builder.md) also requires an explicit execution grant.

## Design and engineering notes

The studio uses lightweight CSS entry and press transitions, a reduced-motion mode and a lazy React Three Fiber view. Accent swatches including Venice Green and Calamine Blue come from the sibling Haishoku Soukan palette collection. Source colors are from the [Dictionary of Color Combinations archive](https://colorcombinations.org/data/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), based on Sanzo Wada's *Haishoku Soukan* (1933–34). Surfaces and contrast roles are adapted for the studio.

Read [AGENTS.md](AGENTS.md) for the current implementation and remaining roadmap. See [architecture](docs/architecture.md), [harness](docs/harness.md), [model builder](docs/model-builder.md), [demo physics](docs/demo-manufacturer.md), [KPI domains](docs/kpi-domains.md) and the [original proposal](docs/proposal.md).
