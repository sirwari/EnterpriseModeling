---
type: "Dataset"
title: "Department capacity"
description: "Record definition for plant, team and month."
tags: ["catalog", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
resource: "urn:aster:table:workforce"
sources: [{"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}]
---

# Department capacity

720 records. Grain is plant, team and month. The key is period, plant_id, team_id.

Team totals only. Available hours equal contracted less absence and training plus overtime. This is a separate resource lens with no payroll allocation.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| plant_id | TEXT | Plant Identifier | AA |
| team_id | TEXT | Team Identifier | finance |
| fte | INTEGER | Fte | 18 |
| contracted_h | INTEGER | Contracted H | 3312 |
| absent_h | INTEGER | Absent H | 190 |
| training_h | INTEGER | Training H | 35 |
| available_h | INTEGER | Available H | 3122 |
| overtime_h | INTEGER | Overtime H | 35 |

## Example

    SELECT * FROM workforce LIMIT 5;

## Related knowledge

* [Workforce planning](../organization/people.md)
* [Plant register](plants.md)

## Data files

* [Department capacity](../data/workforce.csv)
