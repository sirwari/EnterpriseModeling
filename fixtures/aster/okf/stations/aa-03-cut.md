---
type: "Station"
title: "AA-03-CUT · Cutting"
description: "Cutting on AA-03, rated at 58.83 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# AA-03-CUT · Cutting

Position 1 of 4. In December the effective rate was 54.218 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-AA-03-CUT-0 | Routine service | 3.505601 |
| WO-2026-12-AA-03-CUT-1 | Setup delay | 9.814399 |

## Diagnostic check

Inspect the feed rate and blank supply before increasing cutting speed.

## Related knowledge

* [Aalen · Line 03 · Prism assemblies](../lines/aa-03.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
