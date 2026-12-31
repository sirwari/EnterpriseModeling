---
type: "Department"
title: "IT service operations"
description: "Track application incidents and restoration against service targets."
tags: ["organization", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# IT service operations

Group incidents by system and site. A concurrent station loss alone does not establish a causal link.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 17 | 3007 | 64 |
| DR | 13 | 2267 | 39 |
| JE | 15 | 2753 | 109 |

## Handoff

The monthly owner reviews it service interruptions with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Restoration breach rate](../metrics/breach.md)
* [IT service interruptions](../catalog/tickets.md)
* [Department capacity](../catalog/workforce.md)
* [ITSM · Service operations](../systems/itsm.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [IT service interruptions](../data/tickets.csv)
