---
type: "Department"
title: "Facilities and energy"
description: "Monitor electricity use and operational emissions."
tags: ["organization", "facilities", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "facilities"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/energy.csv", "title": "Plant utility estimate", "author": "process:aster-lab"}]
---

# Facilities and energy

Separate production energy from any proposed site-wide footprint.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 13 | 2360 | 88 |
| DR | 12 | 2075 | 37 |
| JE | 11 | 1955 | 81 |

## Handoff

The monthly owner reviews plant utility estimate with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Electricity intensity](../metrics/energy.md)
* [Plant utility estimate](../catalog/energy.md)
* [Department capacity](../catalog/workforce.md)
* [EMS · Meter collection](../systems/ems.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Plant utility estimate](../data/energy.csv)
