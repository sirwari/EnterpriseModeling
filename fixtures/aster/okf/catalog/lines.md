---
type: "Dataset"
title: "Production routing"
description: "Record definition for one row per line."
tags: ["catalog", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
resource: "urn:aster:table:lines"
sources: [{"resource": "/data/lines.csv", "title": "Production routing", "author": "process:aster-lab"}]
---

# Production routing

9 records. Grain is one row per line. The key is line_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| line_id | TEXT | Line Identifier | AA-01 |
| plant_id | TEXT | Plant Identifier | AA |
| product_id | TEXT | Product Identifier | PL-340 |
| forma_line_no | INTEGER | Forma Line No | 1 |
| nominal_uph | REAL | Ideal hourly rate for the line | 68.0 |

## Example

    SELECT * FROM lines LIMIT 5;

## Related knowledge

* [Manufacturing](../organization/operations.md)
* [Plant register](plants.md)
* [Product families](products.md)

## Data files

* [Production routing](../data/lines.csv)
