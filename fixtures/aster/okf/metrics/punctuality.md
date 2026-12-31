---
type: "Metric"
title: "Dispatch punctuality"
description: "Share of dispatches sent on or before the promised date."
tags: ["metrics", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "punctuality"
sources: [{"resource": "/data/dispatch.csv", "title": "Customer deliveries", "author": "process:aster-lab"}]
---

# Dispatch punctuality

Share of dispatches sent on or before the promised date. The reporting unit is %. This is not OTIF. Requested quantities and delivery confirmations are missing.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 93.33% |
| 2026-11 | 97.04% |
| 2026-10 | 88.15% |
| 2026-09 | 92.59% |

## Reproduce in SQLite

    SELECT period AS month, AVG(on_time) AS value
    FROM dispatch
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Commercial operations](../organization/sales.md)
* [Customer deliveries](../catalog/dispatch.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Customer deliveries](../data/dispatch.csv)
