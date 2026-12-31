---
type: "Station"
title: "DR-03-INS · Inspection"
description: "Inspection on DR-03, rated at 45.06 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# DR-03-INS · Inspection

Position 4 of 4. In December the effective rate was 42.393 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-DR-03-INS-0 | Routine service | 3.362667 |
| WO-2026-12-DR-03-INS-1 | Setup delay | 9.957333 |

## Diagnostic check

Verify the test queue and quality register separately. A slow test changes throughput, whereas a failed test changes yield.

## Related knowledge

* [Dresden · Line 03 · Prism assemblies](../lines/dr-03.md)
* [QMS · Quality register](../systems/qms.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
