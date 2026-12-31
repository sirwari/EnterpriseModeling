---
type: "Metric"
title: "Operating cash flow"
description: "EBIT less modeled tax plus depreciation less working capital investment."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "€"
x-aster-metric: "ocf"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Operating cash flow

EBIT less modeled tax plus depreciation less working capital investment. The reporting unit is €. Cash taxes apply to positive line EBIT individually.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | €6,243,801.24 |
| 2026-11 | €5,286,397.19 |
| 2026-10 | €5,070,560.35 |
| 2026-09 | €4,243,383.02 |

## Reproduce in SQLite

    SELECT period AS month, SUM(ocf_ct)/100.0 AS value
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
