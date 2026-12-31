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

## Proposed broader catalogue

- Financial/board: revenue, growth, ARR/MRR, bookings, backlog, gross margin, contribution margin, EBITDA + margin, operating/net margin, Rule of 40, OCF, FCF + margin, burn, runway, CCC, ROIC/ROE, net debt/EBITDA, interest coverage, current ratio, budget variance, forecast accuracy.
- Unit economics/retention/commercial: CAC, LTV, LTV/CAC, payback, ACV, magic number, GRR, NRR, churn, pipeline coverage, win rate, sales cycle, NPS.
- Production (ISO 22400): OEE = availability × performance × quality, availability, performance, quality ratio, throughput, cycle time vs design, schedule adherence, OTD, FPY, scrap/rework, defect PPM, MTBF, MTTR, utilization, WIP, changeover, energy per unit, labor productivity.
- Supply chain, workforce, innovation, IT ops, strategy: as above plus supplier OTD, supplier PPM, lead time, inventory turns, days of supply, fill rate, forecast bias, attrition, time-to-hire, cost per hire, revenue per employee, eNPS, absenteeism, R&D spend, portfolio NPV, SLA availability, deployment frequency, change failure rate, incident MTTR, automation rate, scenario NPV, risk exposure.

Sources: ISO 22400-1/2, OEE methodology (oee.com), ZEISS/Siemens annual report key figures, Open Knowledge Format spec.
