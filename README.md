# Enterprise Modeling Suite (working name: Meridian)

Agentic company/department modeling suite — modular, plugin-based, board-presentable.

## Docs
- [docs/proposal.md](docs/proposal.md) — original proposal and decisions
- [docs/architecture.md](docs/architecture.md) — v2 architecture (Forma mockups + 8-domain KPIs)
- [docs/harness.md](docs/harness.md) — agent harness design (the core)
- [docs/kpi-domains.md](docs/kpi-domains.md) — 8 KPI domains and metric catalogue
- [docs/demo-manufacturer.md](docs/demo-manufacturer.md) — Nordlicht Optik demo (glasses flow line + microscope job shop)

## Foundation (runnable now, zero dependencies, Node >= 20)

    npm test            # harness + simulator tests
    npm run sim         # print a month of both demo lines

### Layout
- `src/harness/` — provider adapter (DeepSeek), agent loop, typed tools + risk policy, workspace tools/sandbox
- `src/model/optics/` — deterministic factory simulator for both demo lines
- `tests/` — node:test suites

Environment: `DEEPSEEK_API_KEY` (or `~/.openclaw/secrets/deepseek.key`), optional `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`.
