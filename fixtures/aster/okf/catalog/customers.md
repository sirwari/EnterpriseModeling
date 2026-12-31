---
type: "Dataset"
title: "Customer book"
description: "Record definition for one row per fictitious account."
tags: ["catalog", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
resource: "urn:aster:table:customers"
sources: [{"resource": "/data/customers.csv", "title": "Customer book", "author": "process:aster-lab"}]
---

# Customer book

18 records. Grain is one row per fictitious account. The key is customer_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| customer_id | TEXT | Customer Identifier | C01 |
| name | TEXT | Name | Cinder Vale |
| market | TEXT | Market | Metrology |
| region | TEXT | Region | DACH |

## Example

    SELECT * FROM customers LIMIT 5;

## Related knowledge

* [Commercial operations](../organization/sales.md)

## Data files

* [Customer book](../data/customers.csv)
