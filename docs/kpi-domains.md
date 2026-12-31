# KPI domains

Eight domains, priority metrics (board-facing). Every metric is a contract with formula, unit, grain, source, cadence, owner, target, direction.

| Domain | Priority metrics |
| --- | --- |
| Finance | Revenue growth, EBIT, FCF, ROCE, working capital |
| Production | OEE, throughput, utilization, cycle time |
| Quality | First-pass yield, scrap, cost of poor quality |
| Supply chain | OTIF, inventory turnover, supplier risk |
| Workforce | Capacity, skills coverage, labor productivity |
| Innovation | R&D intensity, time to market, portfolio ROI |
| IT operations | Availability, MTTR, service cost, automation rate |
| Strategy | Scenario NPV, forecast accuracy, risk exposure |

## Implemented contracts

`src/core/metrics.ts` defines flow.oee, shop.utilization, finance.revenue,
finance.ebit, finance.fcf and finance.cash. Each references a declared output
with matching units. Production readings are unweighted station means over
30 days. The workshop target is a synthetic utilization ceiling. Financial
readings are final-month EUR values. The separate ledger contains monthly
observations. All targets are illustrative. No target is an industry benchmark.

## Aster monthly contracts

[Reference SQL](../fixtures/aster/lab/metrics.sql) defines the computation.
[OKF metrics](../fixtures/aster/okf/metrics/) supply the ID, explanation,
unit, owner and source paths. The loader joins them by metric ID and requires
one finite value per group month from January 2025 through December 2026.
The following IDs belong only to Aster.

| Domain | IDs | Interpretation |
| --- | --- | --- |
| Finance | revenue, ebit, margin, fcf, orders, capex, ocf | EUR flows, EBIT / sales and bookings / sales |
| Production | output, oee, availability, energy, carbon | Good units, good / ideal units, station uptime / planned hours, kWh / good unit, kg CO₂e |
| Quality | yield, scrap | Final good or rejected units / processed units. First-pass yield is unavailable. |
| Supply chain | supplier_late, punctuality, stock, shipped | Share of late receipts, share of on-time dispatches, unsold monthly units, shipped units. OTIF and ending inventory require more data. |
| Workforce | ot, absence | Overtime or absent hours / contracted hours |
| Innovation | rd | R&D expense / sales |
| IT operations | breach, mttr | Share of breached tickets and mean restoration minutes by opening month |
| Strategy | — | Scenario sensitivities exclude project costs. No NPV contract is supplied. |

Apply the [reconciliation policy](../fixtures/aster/okf/governance/grain.md).
Sum quantities and monetary amounts before dividing. Weight fleet OEE by
ideal output and keep Nordlicht station averages separate. Join finance
and production on line and month. Aggregate dispatches to this grain and
defects to lot before joining to production. Integer `*_ct` amounts use euro
cents and `*_eur` amounts use euros. Full-precision monthly controls allow
five cents of rounding difference from line postings. SQL ratios and Forma
tool thresholds are fractions. Station CSV percentages are points.

The five [Forma examples](../fixtures/aster/forma/tools/) specify alert
direction and target at their own grain. Line OEE below 80%, line scrap
above 2%, plant margin below 15%, monthly group FCF below €3 million and
monthly group book-to-bill below 1 trigger watches. All refer to baseline.
Metrics without a supplied watch have a null watch. Plant sales plans come
from the targets table. None of these examples constitutes a signed goal.

## Proposed broader catalogue

- Financial/board: revenue, growth, ARR/MRR, bookings, backlog, gross margin, contribution margin, EBITDA + margin, operating/net margin, Rule of 40, OCF, FCF + margin, burn, runway, CCC, ROIC/ROE, net debt/EBITDA, interest coverage, current ratio, budget variance, forecast accuracy.
- Unit economics/retention/commercial: CAC, LTV, LTV/CAC, payback, ACV, magic number, GRR, NRR, churn, pipeline coverage, win rate, sales cycle, NPS.
- Production (ISO 22400): OEE = availability × performance × quality, availability, performance, quality ratio, throughput, cycle time vs design, schedule adherence, OTD, FPY, scrap/rework, defect PPM, MTBF, MTTR, utilization, WIP, changeover, energy per unit, labor productivity.
- Supply chain, workforce, innovation, IT ops, strategy: as above plus supplier OTD, supplier PPM, lead time, inventory turns, days of supply, fill rate, forecast bias, attrition, time-to-hire, cost per hire, revenue per employee, eNPS, absenteeism, R&D spend, portfolio NPV, SLA availability, deployment frequency, change failure rate, incident MTTR, automation rate, scenario NPV, risk exposure.

Sources: ISO 22400-1/2, OEE methodology (oee.com), ZEISS/Siemens annual report key figures, Open Knowledge Format spec.
