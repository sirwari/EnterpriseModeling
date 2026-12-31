---
type: "Station"
title: "DR-03-COA · Coating"
description: "Coating on DR-03, rated at 43.41 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# DR-03-COA · Coating

Position 3 of 4. In December the effective rate was 38.885 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-DR-03-COA-0 | Routine service | 4.203328 |
| WO-2026-12-DR-03-COA-1 | Setup delay | 11.447672 |

## Diagnostic check

Compare scheduled service and interruption hours before attributing all lost capacity to reliability.

## Related knowledge

* [Dresden · Line 03 · Prism assemblies](../lines/dr-03.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
