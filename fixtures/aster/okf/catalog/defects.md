---
type: "Dataset"
title: "Final inspection dispositions"
description: "Record definition for lot and nonzero defect category."
tags: ["catalog", "quality", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "quality"
x-aster-synthetic: true
resource: "urn:aster:table:defects"
sources: [{"resource": "/data/defects.csv", "title": "Final inspection dispositions", "author": "process:aster-lab"}]
---

# Final inspection dispositions

27,908 records. Grain is lot and nonzero defect category. The key is lot_id, defect_code.

Every rejected part is assigned one primary defect. Do not join quantities across this one-to-many relationship before grouping.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| lot_id | TEXT | Lot Identifier | AA-01-20250101-A |
| defect_code | TEXT | Defect Code | SURFACE |
| rejected | INTEGER | Rejected | 1 |
| disposition | TEXT | Disposition | scrap |

## Example

    SELECT * FROM defects LIMIT 5;

## Related knowledge

* [Quality assurance](../organization/quality.md)
* [Shift production journal](shifts.md)

## Data files

* [Final inspection dispositions](../data/defects.csv)
