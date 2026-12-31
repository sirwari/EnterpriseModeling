---
type: "Department"
title: "Asset reliability"
description: "Separate scheduled service from unplanned losses at station level."
tags: ["organization", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}]
---

# Asset reliability

Escalate repeated interruptions and verify the downtime partition before opening a project.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 42 | 7179 | 91 |
| DR | 33 | 5862 | 73 |
| JE | 35 | 6198 | 148 |

## Handoff

The monthly owner reviews maintenance job history with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Station availability](../metrics/availability.md)
* [Maintenance job history](../catalog/maintenance.md)
* [Department capacity](../catalog/workforce.md)
* [CMMS · Asset work orders](../systems/cmms.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Maintenance job history](../data/maintenance.csv)
