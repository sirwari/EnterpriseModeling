---
type: "Metric"
title: "Scrap rate"
description: "Rejected units divided by processed units."
tags: ["metrics", "quality", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "quality"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "scrap"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Scrap rate

Rejected units divided by processed units. The reporting unit is %. Each reject is counted once even when many defects are possible.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 1.98% |
| 2026-11 | 2.08% |
| 2026-10 | 2.16% |
| 2026-09 | 2.15% |

## Reproduce in SQLite

    SELECT period AS month, SUM(rejected)*1.0/NULLIF(SUM(processed),0) AS value
    FROM results
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Quality assurance](../organization/quality.md)
* [Management accounts](../catalog/finance.md)
* [Line operating results](../catalog/line_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Management accounts](../data/finance.csv)
* [Line operating results](../data/line_month.csv)
