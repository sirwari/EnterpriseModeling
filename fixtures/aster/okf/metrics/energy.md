---
type: "Metric"
title: "Electricity intensity"
description: "Production electricity in kWh per conforming unit."
tags: ["metrics", "facilities", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "facilities"
x-aster-synthetic: true
x-aster-unit: "kWh/unit"
x-aster-metric: "energy"
sources: [{"resource": "/data/shifts.csv", "title": "Shift production journal", "author": "process:aster-lab"}]
---

# Electricity intensity

Production electricity in kWh per conforming unit. The reporting unit is kWh/unit. Product mix materially affects this number. Group by product before comparing shifts.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 1.4544 kWh/unit |
| 2026-11 | 1.4539 kWh/unit |
| 2026-10 | 1.4494 kWh/unit |
| 2026-09 | 1.4461 kWh/unit |

## Reproduce in SQLite

    SELECT period AS month, SUM(power_kwh)/SUM(good) AS value
    FROM shifts
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Facilities and energy](../organization/facilities.md)
* [Shift production journal](../catalog/shifts.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Shift production journal](../data/shifts.csv)
