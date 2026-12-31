---
type: "Station"
title: "JE-01-POL · Polishing"
description: "Polishing on JE-01, rated at 59.84 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# JE-01-POL · Polishing

Position 2 of 4. In December the effective rate was 53.375 units per hour. This stage constrained the line in 24 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-JE-01-POL-0 | Routine service | 6.747881 |
| WO-2026-12-JE-01-POL-1 | Interlock reset | 15.230119 |

## Diagnostic check

Compare finish losses against the final inspection register.

## Related knowledge

* [Jena · Line 01 · Precision lenses](../lines/je-01.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
