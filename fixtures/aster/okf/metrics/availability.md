---
type: "Metric"
title: "Station availability"
description: "Scheduled hours less downtime divided by scheduled hours."
tags: ["metrics", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "availability"
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}]
---

# Station availability

Scheduled hours less downtime divided by scheduled hours. The reporting unit is %. Simultaneous losses overlap, so never add station downtime to estimate a complete line outage.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 94.11% |
| 2026-11 | 94.68% |
| 2026-10 | 94.11% |
| 2026-09 | 93.64% |

## Reproduce in SQLite

    SELECT period AS month, SUM(planned_h-downtime_h)/SUM(planned_h) AS value
    FROM station_month
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Asset reliability](../organization/maintenance.md)
* [Station utilization](../catalog/station_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Station utilization](../data/station_month.csv)
