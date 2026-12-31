---
type: "Metric"
title: "Unsold output"
description: "Sum the positive differences between output and shipments by line."
tags: ["metrics", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
x-aster-unit: "u"
x-aster-metric: "stock"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Unsold output

Sum the positive differences between output and shipments by line. The reporting unit is u. Period-local only. Summing months measures cumulative surplus production, not ending inventory.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 0 units |
| 2026-11 | 177 units |
| 2026-10 | 0 units |
| 2026-09 | 0 units |

## Reproduce in SQLite

    SELECT period AS month, SUM(unsold) AS value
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
