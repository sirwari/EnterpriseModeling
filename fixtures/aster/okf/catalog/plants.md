---
type: "Dataset"
title: "Plant register"
description: "Record definition for one row per plant."
tags: ["catalog", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
resource: "urn:aster:table:plants"
sources: [{"resource": "/data/plants.csv", "title": "Plant register", "author": "process:aster-lab"}]
---

# Plant register

3 records. Grain is one row per plant. The key is plant_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| plant_id | TEXT | Plant Identifier | AA |
| city | TEXT | City | Aalen |
| country | TEXT | Country | DE |
| currency | TEXT | Currency | EUR |
| manager_role | TEXT | Manager Role | Site director |

## Example

    SELECT * FROM plants LIMIT 5;

## Related knowledge

* [Manufacturing](../organization/operations.md)

## Data files

* [Plant register](../data/plants.csv)
