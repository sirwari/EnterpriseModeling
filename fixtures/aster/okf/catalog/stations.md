---
type: "Dataset"
title: "Station register"
description: "Record definition for one row per physical station."
tags: ["catalog", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
resource: "urn:aster:table:stations"
sources: [{"resource": "/data/stations.csv", "title": "Station register", "author": "process:aster-lab"}]
---

# Station register

36 records. Grain is one row per physical station. The key is station_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| station_id | TEXT | Station Identifier | AA-01-CUT |
| line_id | TEXT | Line Identifier | AA-01 |
| stage | TEXT | Process stage or project approval phase | Cutting |
| position | INTEGER | Position | 1 |
| rated_uph | REAL | Station capacity per hour | 75.48 |
| service_id | TEXT | Service Identifier | MES |

## Example

    SELECT * FROM stations LIMIT 5;

## Related knowledge

* [Asset reliability](../organization/maintenance.md)
* [Production routing](lines.md)
* [Business service inventory](services.md)

## Data files

* [Station register](../data/stations.csv)
