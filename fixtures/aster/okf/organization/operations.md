---
type: "Department"
title: "Manufacturing"
description: "Allocate capacity across product lines and resolve the binding constraint."
tags: ["organization", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Manufacturing

Compare the slowest effective rate with scheduled hours and final inspection results.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 237 | 42122 | 1204 |
| DR | 188 | 33498 | 1339 |
| JE | 215 | 37149 | 1118 |

## Handoff

The monthly owner reviews line operating results with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Overall equipment effectiveness](../metrics/oee.md)
* [Line operating results](../catalog/line_month.md)
* [Department capacity](../catalog/workforce.md)
* [MES · Production dispatch](../systems/mes.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Line operating results](../data/line_month.csv)
