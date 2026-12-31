---
type: "Dataset"
title: "Operating plan"
description: "Record definition for one plant per calendar month."
tags: ["catalog", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
resource: "urn:aster:table:targets"
sources: [{"resource": "/data/targets.csv", "title": "Operating plan", "author": "process:aster-lab"}]
---

# Operating plan

72 records. Grain is one plant per calendar month. The key is period, plant_id.

Illustrative targets derived from a fixed calendar ramp and nominal capacity. They are distinct from the Forma baseline.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| plant_id | TEXT | Plant Identifier | AA |
| plan_sales_ct | INTEGER | Plan Sales In In Euroso Cents | 1518000000 |
| plan_ebit_ct | INTEGER | Plan Ebit In In Euroso Cents | 227700000 |
| plan_good | INTEGER | Plan Good | 46060 |
| target_oee | REAL | Target Oee | 0.84 |
| target_yield | REAL | Target Yield | 0.98 |

## Example

    SELECT * FROM targets LIMIT 5;

## Related knowledge

* [Controlling](../organization/finance.md)
* [Plant register](plants.md)

## Data files

* [Operating plan](../data/targets.csv)
