---
type: "Business service"
title: "QMS · Quality register"
description: "Quality register has a restoration target of 90 minutes."
tags: ["systems", "quality", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "quality"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# QMS · Quality register

Service owner · Quality assurance. Upstream dependency · MES. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 43 | 59.4 | 7 |
| DR | 44 | 64.2 | 10 |
| JE | 39 | 51.8 | 4 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Quality assurance](../organization/quality.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)
* [MES · Production dispatch](mes.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
