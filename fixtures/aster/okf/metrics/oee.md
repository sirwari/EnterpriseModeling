---
type: "Metric"
title: "Overall equipment effectiveness"
description: "Divide total accepted units by total ideal units."
tags: ["metrics", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "oee"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Overall equipment effectiveness

Divide total accepted units by total ideal units. The reporting unit is %. A simple mean of line percentages gives each line the same weight. Use capacity weights here.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 83.27% |
| 2026-11 | 85.54% |
| 2026-10 | 83.80% |
| 2026-09 | 82.41% |

## Reproduce in SQLite

    SELECT period AS month, SUM(good)*1.0/NULLIF(SUM(ideal_units),0) AS value
    FROM results
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Manufacturing](../organization/operations.md)
* [Management accounts](../catalog/finance.md)
* [Line operating results](../catalog/line_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Management accounts](../data/finance.csv)
* [Line operating results](../data/line_month.csv)
