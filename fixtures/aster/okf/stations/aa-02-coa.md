---
type: "Station"
title: "AA-02-COA · Coating"
description: "Coating on AA-02, rated at 87.15 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# AA-02-COA · Coating

Position 3 of 4. In December the effective rate was 56.771 units per hour. This stage constrained the line in 24 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-AA-02-COA-0 | Routine service | 12.0 |
| WO-2026-12-AA-02-COA-1 | Vacuum alarm cluster | 90.230928 |

## Diagnostic check

Compare scheduled service and interruption hours before attributing all lost capacity to reliability.

## Related knowledge

* [Aalen · Line 02 · Optical filters](../lines/aa-02.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)
* [Aalen · The coating ceiling](../cases/coating.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
