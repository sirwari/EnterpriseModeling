---
type: "Station"
title: "DR-02-CUT · Cutting"
description: "Cutting on DR-02, rated at 71.86 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# DR-02-CUT · Cutting

Position 1 of 4. In December the effective rate was 66.227 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-DR-02-CUT-0 | Routine service | 4.133697 |
| WO-2026-12-DR-02-CUT-1 | Sensor drift | 9.186303 |

## Diagnostic check

Inspect the feed rate and blank supply before increasing cutting speed.

## Related knowledge

* [Dresden · Line 02 · Optical filters](../lines/dr-02.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
