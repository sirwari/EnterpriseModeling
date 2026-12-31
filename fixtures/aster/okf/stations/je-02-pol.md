---
type: "Station"
title: "JE-02-POL · Polishing"
description: "Polishing on JE-02, rated at 73.04 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# JE-02-POL · Polishing

Position 2 of 4. In December the effective rate was 63.057 units per hour. This stage constrained the line in 24 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-JE-02-POL-0 | Routine service | 13.510548 |
| WO-2026-12-JE-02-POL-1 | Sensor drift | 18.457452 |

## Diagnostic check

Compare finish losses against the final inspection register.

## Related knowledge

* [Jena · Line 02 · Optical filters](../lines/je-02.md)
* [MES · Production dispatch](../systems/mes.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
