---
type: "Metric"
title: "Production output"
description: "Sum conforming units after inspection."
tags: ["metrics", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
x-aster-unit: "u"
x-aster-metric: "output"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Production output

Sum conforming units after inspection. The reporting unit is u. Good output may exceed shipped quantity.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 150,465 units |
| 2026-11 | 144,823 units |
| 2026-10 | 144,605 units |
| 2026-09 | 135,237 units |

## Reproduce in SQLite

    SELECT period AS month, SUM(good) AS value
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
