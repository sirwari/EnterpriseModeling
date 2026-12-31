---
type: "Dataset"
title: "Shift production journal"
description: "Record definition for one completed work lot per shift and line."
tags: ["catalog", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
resource: "urn:aster:table:shifts"
sources: [{"resource": "/data/shifts.csv", "title": "Shift production journal", "author": "process:aster-lab"}]
---

# Shift production journal

9,396 records. Grain is one completed work lot per shift and line. The key is lot_id.

Two shifts on each weekday, ignoring public holidays. These are allocations of monthly controls. No unobserved timing should be inferred.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| lot_id | TEXT | Lot Identifier | AA-01-20250101-A |
| work_date | TEXT | Work Date | 2025-01-01 |
| shift | TEXT | A or B | A |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| line_id | TEXT | Line Identifier | AA-01 |
| supplier_lot | TEXT | Unique inbound batch code | B-2025-01-AA-01 |
| planned_min | REAL | Planned In Minutes | 342.079 |
| processed | INTEGER | Gross units before final inspection | 267 |
| good | INTEGER | Conforming units | 265 |
| rejected | INTEGER | Rejected | 2 |
| power_kwh | REAL | Shift electricity consumption | 381.04 |

## Example

    SELECT * FROM shifts LIMIT 5;

## Related knowledge

* [Manufacturing](../organization/operations.md)
* [Production routing](lines.md)
* [Inbound batches](receipts.md)

## Data files

* [Shift production journal](../data/shifts.csv)
