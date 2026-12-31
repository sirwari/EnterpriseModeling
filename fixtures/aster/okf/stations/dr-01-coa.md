---
type: "Station"
title: "DR-01-COA · Coating"
description: "Coating on DR-01, rated at 55.69 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# DR-01-COA · Coating

Position 3 of 4. In December the effective rate was 49.890 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-DR-01-COA-0 | Routine service | 8.283768 |
| WO-2026-12-DR-01-COA-1 | Setup delay | 7.367232 |

## Diagnostic check

Compare scheduled service and interruption hours before attributing all lost capacity to reliability.

## Related knowledge

* [Dresden · Line 01 · Precision lenses](../lines/dr-01.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
