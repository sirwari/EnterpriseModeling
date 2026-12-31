# Meridian · Enterprise Modeling Suite

Meridian is a local modeling studio for Nordlicht Optik, a fictional optics manufacturer. The executive workspace combines two seeded plant simulations, a separate cash forecast, model packages and read-only metric monitors. All demo inputs and targets are synthetic.

## Run locally

Use npm and Node 26 for the full workflow. The package declares Node 20 as a floor, but the scripts also need native TypeScript execution, JSON import attributes and the Node permission flags used by the builder. Node 20 alone cannot run those scripts.

```sh
npm ci
npm run verify
npm run dev
```

Open [the studio](http://127.0.0.1:5173). To load installed model packages and use agents, run `npm run agent` in another terminal. Vite proxies `/api` to loopback port 8791. Restart the API after changing server code or promoting models. Changing `AGENT_PORT` also requires updating the proxy target.

The API reads the DeepSeek key from `DEEPSEEK_API_KEY` or `~/.openclaw/secrets/deepseek.key` only when needed. Optional overrides are `DEEPSEEK_MODEL`, `DEEPSEEK_BASE_URL` and `DEEPSEEK_EFFORT`. No provider is needed for the offline tests or manual scenarios. Agent requests send the prompt, retained history and tool observations to the provider. Use only synthetic data. This demo has no authentication or tenant boundary.

## Explore the studio

| View | Try it |
| --- | --- |
| Executive overview | Compare station OEE, utilization, queues and output over 30 days. |
| Production | Apply 90% coating availability to change output from 50,776 to 52,390. On Line B, use three alignment servers, pause playback and inspect daily queues. Each scenario starts from baseline. |
| Financial insight | Change collection days and growth. Compare the 24-month cash path to baseline and inspect the ledger and contracts. The finance agent compares explicit assumptions independently of the sliders. |
| Ingestion | Drop CSV, TSV or flat JSON up to 1 MB per file. Profiles, duplicate counts and possible PII flags stay in browser memory. No upload or knowledge write occurs. |
| Models | Inspect default runs, parameters and invariants. The local API adds installed packages such as the sales funnel to the three built-ins. |
| Tool studio | Validate the sample manifest, check its scope and approve the monitor. Disable or reactivate it during this page session. |

## Verify

- `npm run verify` runs strict typechecking, Vitest, both node:test model suites and the production build. `npm run sim` prints the seeded baselines.
- For a WebGL smoke check, build, run `npm run preview -- --port 4173`, then `node scripts/visual-check.mjs`. Set `CHROMIUM_PATH` to a Playwright-compatible Chromium binary if the local macOS default is unavailable. Optional `STUDIO_URL` and `SHOT_DIR` override the preview URL and screenshot directory.
- `node scripts/agent-ui-check.mjs` and `node scripts/scenario-ui-check.mjs` require dev, agent and a working provider. They make live calls. The [builder eval](docs/model-builder.md) also requires an explicit execution grant.

## Design and engineering notes

The studio uses lightweight CSS entry and press transitions, a reduced-motion mode and a lazy React Three Fiber view. Accent swatches including Venice Green and Calamine Blue come from the sibling Haishoku Soukan palette collection. Source colors are from the [Dictionary of Color Combinations archive](https://colorcombinations.org/data/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), based on Sanzo Wada's *Haishoku Soukan* (1933–34). Surfaces and contrast roles are adapted for the studio.

Read [AGENTS.md](AGENTS.md) for the current implementation and remaining roadmap. See [architecture](docs/architecture.md), [harness](docs/harness.md), [model builder](docs/model-builder.md), [demo physics](docs/demo-manufacturer.md), [KPI domains](docs/kpi-domains.md) and the [original proposal](docs/proposal.md).
