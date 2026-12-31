---
type: "Station"
title: "DR-03-POL · Polishing"
description: "Polishing on DR-03, rated at 41.34 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# DR-03-POL · Polishing

Position 2 of 4. In December the effective rate was 36.084 units per hour. This stage constrained the line in 24 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-DR-03-POL-0 | Routine service | 11.300487 |
| WO-2026-12-DR-03-POL-1 | Sensor drift | 17.337513 |

## Diagnostic check

Compare finish losses against the final inspection register.

## Related knowledge

* [Dresden · Line 03 · Prism assemblies](../lines/dr-03.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
