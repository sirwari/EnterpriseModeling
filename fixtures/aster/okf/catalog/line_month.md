---
type: "Dataset"
title: "Line operating results"
description: "Record definition for line and calendar month."
tags: ["catalog", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
resource: "urn:aster:table:line_month"
sources: [{"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Line operating results

216 records. Grain is line and calendar month. The key is period, line_id.

The slowest station sets the gross rate. Good units and gross units are floored separately. Unsold units are local to the month.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| line_id | TEXT | Line Identifier | AA-01 |
| planned_h | REAL | Scheduled hours | 262.26 |
| ideal_units | REAL | Rate times planned hours before losses | 17833.68 |
| processed | INTEGER | Gross units before final inspection | 15072 |
| good | INTEGER | Conforming units | 14921 |
| rejected | INTEGER | Rejected | 151 |
| shipped | INTEGER | Shipped | 14921 |
| demand | INTEGER | Demand | 17049 |
| unsold | INTEGER | Good units less shipments within the month | 0 |
| constraint_id | TEXT | Constraint Identifier | AA-01-POL |
| oee | REAL | Good divided by ideal output | 0.8366753244422912 |
| final_yield | REAL | Good divided by processed units | 0.9899814225053079 |

## Example

    SELECT * FROM line_month LIMIT 5;

## Related knowledge

* [Manufacturing](../organization/operations.md)
* [Production routing](lines.md)
* [Station register](stations.md)

## Data files

* [Line operating results](../data/line_month.csv)
