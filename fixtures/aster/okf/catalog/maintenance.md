---
type: "Dataset"
title: "Maintenance job history"
description: "Record definition for one maintenance job."
tags: ["catalog", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
resource: "urn:aster:table:maintenance"
sources: [{"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# Maintenance job history

1,728 records. Grain is one maintenance job. The key is job_id.

Jobs partition station downtime into planned maintenance and interruptions. Costs are a memorandum estimate and already assumed covered by operating expenses.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| job_id | TEXT | Job Identifier | WO-2025-01-AA-01-CUT-0 |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| station_id | TEXT | Station Identifier | AA-01-CUT |
| job_type | TEXT | Job Type | scheduled |
| downtime_h | REAL | Downtime H | 5.304363 |
| cause | TEXT | Cause | Routine service |
| cost_ct | INTEGER | Cost In In Euroso Cents | 72471 |

## Example

    SELECT * FROM maintenance LIMIT 5;

## Related knowledge

* [Asset reliability](../organization/maintenance.md)
* [Station register](stations.md)
* [Station utilization](station_month.md)

## Data files

* [Maintenance job history](../data/maintenance.csv)
