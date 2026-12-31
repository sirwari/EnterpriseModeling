---
type: "Metric"
title: "R&D intensity"
description: "Research and development expense divided by sales."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "rd"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# R&D intensity

Research and development expense divided by sales. The reporting unit is %. Separately approved improvement budgets are excluded.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 8.15% |
| 2026-11 | 8.58% |
| 2026-10 | 8.61% |
| 2026-09 | 9.17% |

## Reproduce in SQLite

    SELECT period AS month, SUM(rd_ct)*1.0/NULLIF(SUM(sales_ct),0) AS value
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
