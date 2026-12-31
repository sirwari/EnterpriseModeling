---
type: "Dataset"
title: "Inbound batches"
description: "Record definition for line and month."
tags: ["catalog", "procurement", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "procurement"
x-aster-synthetic: true
resource: "urn:aster:table:receipts"
sources: [{"resource": "/data/receipts.csv", "title": "Inbound batches", "author": "process:aster-lab"}]
---

# Inbound batches

216 records. Grain is line and month. The key is supplier_lot.

A synthetic monthly supply batch is consumed by all work lots of one line. Lead time is in calendar days. PPM is the supplier inspection rate.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| supplier_lot | TEXT | Unique inbound batch code | B-2025-01-AA-01 |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| line_id | TEXT | Line Identifier | AA-01 |
| supplier_id | TEXT | Supplier Identifier | V01 |
| lead_days | INTEGER | Lead Days | 13 |
| target_days | INTEGER | Target Days | 12 |
| late_days | INTEGER | Late Days | 1 |
| incoming_ppm | INTEGER | Incoming Ppm | 244 |

## Example

    SELECT * FROM receipts LIMIT 5;

## Related knowledge

* [Supply management](../organization/procurement.md)
* [Production routing](lines.md)
* [Qualified supply partners](suppliers.md)

## Data files

* [Inbound batches](../data/receipts.csv)
