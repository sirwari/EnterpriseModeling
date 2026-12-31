---
type: "Metric"
title: "Revenue"
description: "Sum shipped value in cents and divide by 100."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "€"
x-aster-metric: "revenue"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Revenue

Sum shipped value in cents and divide by 100. The reporting unit is €. Reconcile to dispatch totals after grouping by period and line.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | €49,509,978.77 |
| 2026-11 | €47,050,729.75 |
| 2026-10 | €46,888,062.54 |
| 2026-09 | €43,992,687.76 |

## Reproduce in SQLite

    SELECT period AS month, SUM(sales_ct)/100.0 AS value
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
