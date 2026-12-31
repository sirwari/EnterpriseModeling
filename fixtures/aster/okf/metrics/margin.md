---
type: "Metric"
title: "EBIT margin"
description: "Divide aggregate EBIT by aggregate sales."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "margin"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# EBIT margin

Divide aggregate EBIT by aggregate sales. The reporting unit is %. Use percentage points when comparing months.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 15.83% |
| 2026-11 | 13.75% |
| 2026-10 | 13.05% |
| 2026-09 | 11.08% |

## Reproduce in SQLite

    SELECT period AS month, SUM(ebit_ct)*1.0/NULLIF(SUM(sales_ct),0) AS value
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
