---
type: "Dataset"
title: "Qualified supply partners"
description: "Record definition for one row per vendor."
tags: ["catalog", "procurement", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "procurement"
x-aster-synthetic: true
resource: "urn:aster:table:suppliers"
sources: [{"resource": "/data/suppliers.csv", "title": "Qualified supply partners", "author": "process:aster-lab"}]
---

# Qualified supply partners

3 records. Grain is one row per vendor. The key is supplier_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| supplier_id | TEXT | Supplier Identifier | V01 |
| name | TEXT | Name | Meralux Works |
| supply_category | TEXT | Supply Category | Optical blanks |
| nominal_days | INTEGER | Nominal Days | 12 |

## Example

    SELECT * FROM suppliers LIMIT 5;

## Related knowledge

* [Supply management](../organization/procurement.md)

## Data files

* [Qualified supply partners](../data/suppliers.csv)
