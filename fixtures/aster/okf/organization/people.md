---
type: "Department"
title: "Workforce planning"
description: "Balance training, absence and overtime by site and team."
tags: ["organization", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}]
---

# Workforce planning

Publish aggregated hours only. The lab has no person records.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 9 | 1590 | 52 |
| DR | 6 | 1047 | 14 |
| JE | 11 | 1961 | 85 |

## Handoff

The monthly owner reviews department capacity with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Absence rate](../metrics/absence.md)
* [Department capacity](../catalog/workforce.md)
* [HCM · Capacity planning](../systems/hcm.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
