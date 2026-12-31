---
type: "Station"
title: "AA-02-POL · Polishing"
description: "Polishing on AA-02, rated at 83.00 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# AA-02-POL · Polishing

Position 2 of 4. In December the effective rate was 72.369 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-AA-02-POL-0 | Routine service | 11.985767 |
| WO-2026-12-AA-02-POL-1 | Setup delay | 16.985233 |

## Diagnostic check

Compare finish losses against the final inspection register.

## Related knowledge

* [Aalen · Line 02 · Optical filters](../lines/aa-02.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
