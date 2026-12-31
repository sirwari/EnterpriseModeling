---
type: "Dataset"
title: "Product families"
description: "Record definition for one row per product family."
tags: ["catalog", "engineering", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "engineering"
x-aster-synthetic: true
resource: "urn:aster:table:products"
sources: [{"resource": "/data/products.csv", "title": "Product families", "author": "process:aster-lab"}]
---

# Product families

3 records. Grain is one row per product family. The key is product_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| product_id | TEXT | Product Identifier | PL-340 |
| name | TEXT | Name | Precision lenses |
| application | TEXT | Application | Imaging objectives |
| base_eur | INTEGER | Base In Euros | 340 |
| supplier_id | TEXT | Supplier Identifier | V01 |

## Example

    SELECT * FROM products LIMIT 5;

## Related knowledge

* [Industrial engineering](../organization/engineering.md)
* [Qualified supply partners](suppliers.md)

## Data files

* [Product families](../data/products.csv)
