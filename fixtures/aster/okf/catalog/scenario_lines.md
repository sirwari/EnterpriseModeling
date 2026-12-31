---
type: "Dataset"
title: "December what-if outcomes"
description: "Record definition for one row per scenario and line."
tags: ["catalog", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
resource: "urn:aster:table:scenario_lines"
sources: [{"resource": "/data/scenario_lines.csv", "title": "December what-if outcomes", "author": "process:aster-lab"}]
---

# December what-if outcomes

54 records. Grain is one row per scenario and line. The key is case_id, line_id.

Independent alternatives. Filter by one case ID before aggregating. No project costs are included.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| case_id | TEXT | Case Identifier | baseline |
| line_id | TEXT | Line Identifier | AA-01 |
| period | TEXT | Calendar month, YYYY-MM | 2026-12 |
| constraint_id | TEXT | Constraint Identifier | AA-01-POL |
| good | INTEGER | Conforming units | 20086 |
| shipped | INTEGER | Shipped | 20086 |
| revenue_eur | REAL | Revenue In Euros | 6829451.569076096 |
| ebit_eur | REAL | Ebit In Euros | 1198515.9896308612 |
| fcf_eur | REAL | Fcf In Euros | 760223.8757309312 |

## Example

    SELECT * FROM scenario_lines LIMIT 5;

## Related knowledge

* [Controlling](../organization/finance.md)
* [Production routing](lines.md)

## Data files

* [December what-if outcomes](../data/scenario_lines.csv)
