---
type: "Station"
title: "JE-01-COA · Coating"
description: "Coating on JE-01, rated at 62.83 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# JE-01-COA · Coating

Position 3 of 4. In December the effective rate was 56.286 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-JE-01-COA-0 | Routine service | 4.362068 |
| WO-2026-12-JE-01-COA-1 | Sensor drift | 11.288932 |

## Diagnostic check

Compare scheduled service and interruption hours before attributing all lost capacity to reliability.

## Related knowledge

* [Jena · Line 01 · Precision lenses](../lines/je-01.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
