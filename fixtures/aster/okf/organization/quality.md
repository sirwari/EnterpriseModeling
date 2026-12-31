---
type: "Department"
title: "Quality assurance"
description: "Reconcile final inspection with rejected parts and defect classes."
tags: ["organization", "quality", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "quality"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/defects.csv", "title": "Final inspection dispositions", "author": "process:aster-lab"}]
---

# Quality assurance

Reconcile at work-lot grain before computing the reject ratio.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 35 | 6307 | 270 |
| DR | 31 | 5452 | 168 |
| JE | 30 | 5283 | 177 |

## Handoff

The monthly owner reviews final inspection dispositions with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Final yield](../metrics/yield.md)
* [Final inspection dispositions](../catalog/defects.md)
* [Department capacity](../catalog/workforce.md)
* [QMS · Quality register](../systems/qms.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Final inspection dispositions](../data/defects.csv)
