---
type: "Metric"
title: "EBIT"
description: "Sales less variable expense, fixed expense and R&D."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "€"
x-aster-metric: "ebit"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# EBIT

Sales less variable expense, fixed expense and R&D. The reporting unit is €. Depreciation is already part of fixed costs.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | €7,835,178.79 |
| 2026-11 | €6,469,930.22 |
| 2026-10 | €6,118,280.36 |
| 2026-09 | €4,872,910.43 |

## Reproduce in SQLite

    SELECT period AS month, SUM(ebit_ct)/100.0 AS value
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
