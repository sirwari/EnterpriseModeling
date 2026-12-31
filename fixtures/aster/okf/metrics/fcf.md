---
type: "Metric"
title: "Free cash flow"
description: "Operating cash flow less equipment investment."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "€"
x-aster-metric: "fcf"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Free cash flow

Operating cash flow less equipment investment. The reporting unit is €. This is a synthetic cash proxy. Do not equate it with the budget for a new project.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | €4,398,698.50 |
| 2026-11 | €3,487,887.44 |
| 2026-10 | €3,176,142.61 |
| 2026-09 | €2,198,733.60 |

## Reproduce in SQLite

    SELECT period AS month, SUM(fcf_ct)/100.0 AS value
    FROM results
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Controlling](../organization/finance.md)
* [Management accounts](../catalog/finance.md)
* [Line operating results](../catalog/line_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Management accounts](../data/finance.csv)
* [Line operating results](../data/line_month.csv)
