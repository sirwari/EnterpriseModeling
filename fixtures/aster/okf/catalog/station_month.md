---
type: "Dataset"
title: "Station utilization"
description: "Record definition for station and calendar month."
tags: ["catalog", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
resource: "urn:aster:table:station_month"
sources: [{"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}]
---

# Station utilization

864 records. Grain is station and calendar month. The key is period, station_id.

Downtime is scheduled time multiplied by one minus availability. Station downtime overlaps and cannot be summed as line downtime.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| station_id | TEXT | Station Identifier | AA-01-CUT |
| planned_h | REAL | Scheduled hours | 262.26 |
| downtime_h | REAL | Downtime H | 10.4904 |
| availability | REAL | Operating fraction of scheduled time | 0.96 |
| performance | REAL | Speed relative to rating | 0.96 |
| effective_uph | REAL | Rating × availability × performance | 69.562368 |
| is_constraint | INTEGER | 1 for the slowest station | 0 |

## Example

    SELECT * FROM station_month LIMIT 5;

## Related knowledge

* [Asset reliability](../organization/maintenance.md)
* [Station register](stations.md)

## Data files

* [Station utilization](../data/station_month.csv)
