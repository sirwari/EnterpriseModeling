---
type: "Metric"
title: "Shipments"
description: "Sum the lesser of output and demand on each line."
tags: ["metrics", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
x-aster-unit: "u"
x-aster-metric: "shipped"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Shipments

Sum the lesser of output and demand on each line. The reporting unit is u. A gain in capacity does not ensure a sale.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 150,465 units |
| 2026-11 | 144,646 units |
| 2026-10 | 144,605 units |
| 2026-09 | 135,237 units |

## Reproduce in SQLite

    SELECT period AS month, SUM(shipped) AS value
    FROM results
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Commercial operations](../organization/sales.md)
* [Management accounts](../catalog/finance.md)
* [Line operating results](../catalog/line_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Management accounts](../data/finance.csv)
* [Line operating results](../data/line_month.csv)
