---
type: "Station"
title: "AA-02-INS · Inspection"
description: "Inspection on AA-02, rated at 90.47 units per hour."
tags: ["stations", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# AA-02-INS · Inspection

Position 4 of 4. In December the effective rate was 85.114 units per hour. This stage constrained the line in 0 of 24 months.

## December service record

| Job | Reported reason | Hours |
| --- | --- | --- |
| WO-2026-12-AA-02-INS-0 | Routine service | 6.743296 |
| WO-2026-12-AA-02-INS-1 | Sensor drift | 6.576704 |

## Diagnostic check

Verify the test queue and quality register separately. A slow test changes throughput, whereas a failed test changes yield.

## Related knowledge

* [Aalen · Line 02 · Optical filters](../lines/aa-02.md)
* [QMS · Quality register](../systems/qms.md)
* [Station availability](../metrics/availability.md)

## Data files

* [Station utilization](../data/station_month.csv)
* [Maintenance job history](../data/maintenance.csv)
