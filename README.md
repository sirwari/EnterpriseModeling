# Enterprise Modeling Suite (working name: Meridian)

Agentic company/department modeling suite — modular, plugin-based, board-presentable.

## Start here
- [AGENTS.md](AGENTS.md) — vision, full coding plan, done/next status, conventions (for coding agents)

## Docs
- [docs/proposal.md](docs/proposal.md) — original proposal and decisions
- [docs/architecture.md](docs/architecture.md) — v2 architecture (Forma mockups + 8-domain KPIs)
- [docs/harness.md](docs/harness.md) — agent harness design (the core)
- [docs/kpi-domains.md](docs/kpi-domains.md) — 8 KPI domains and metric catalogue
- [docs/demo-manufacturer.md](docs/demo-manufacturer.md) — Nordlicht Optik demo (glasses flow line + microscope job shop)

## Docs (cont.)
- [docs/model-builder.md](docs/model-builder.md) — generating deterministic simulators from description

## App (TypeScript/Vite/React + three.js)

    npm install
    npm run dev                # http://127.0.0.1:5173
    npm run typecheck && npm test && npm run build
    npm run sim                # print a month of both demo lines
    npm run agent              # local agent API (run alongside dev)

UI: executive overview, Production (3D flow line + workshop job shop), generated microapp in a sandboxed iframe, Tool studio.

## Foundation (runnable now, zero dependencies, Node >= 20)

    npm test            # harness + simulator tests
    npm run sim         # print a month of both demo lines

### Layout
- `src/harness/` — provider adapter (DeepSeek), agent loop, typed tools + risk policy, workspace tools/sandbox
- `src/model/optics/` — deterministic factory simulator for both demo lines
- `tests/` — node:test suites

Environment: `DEEPSEEK_API_KEY` (or `~/.openclaw/secrets/deepseek.key`), optional `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`.
