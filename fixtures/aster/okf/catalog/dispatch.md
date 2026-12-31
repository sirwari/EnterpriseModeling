---
type: "Dataset"
title: "Customer deliveries"
description: "Record definition for one fulfilled shipment."
tags: ["catalog", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
resource: "urn:aster:table:dispatch"
sources: [{"resource": "/data/dispatch.csv", "title": "Customer deliveries", "author": "process:aster-lab"}]
---

# Customer deliveries

3,240 records. Grain is one fulfilled shipment. The key is dispatch_id.

Revenue is split by shipped units to the nearest cent, preserving each line total. The promise refers to dispatch date. No promised quantity is captured.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| dispatch_id | TEXT | Dispatch Identifier | SH-2025-01-AA-01-00 |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| line_id | TEXT | Line Identifier | AA-01 |
| customer_id | TEXT | Customer Identifier | C01 |
| promised | TEXT | Promised dispatch date | 2025-01-13 |
| shipped_on | TEXT | Actual dispatch date | 2025-01-13 |
| units | INTEGER | Units | 464 |
| sales_ct | INTEGER | Sales In In Euroso Cents | 15505158 |
| on_time | INTEGER | 1 when dispatch met its promise | 1 |

## Example

    SELECT * FROM dispatch LIMIT 5;

## Related knowledge

* [Commercial operations](../organization/sales.md)
* [Customer book](customers.md)
* [Production routing](lines.md)

## Data files

* [Customer deliveries](../data/dispatch.csv)
