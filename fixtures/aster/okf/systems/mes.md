---
type: "Business service"
title: "MES · Production dispatch"
description: "Production dispatch has a restoration target of 45 minutes."
tags: ["systems", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# MES · Production dispatch

Service owner · Manufacturing. Upstream dependency · ERP. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 30 | 28.6 | 3 |
| DR | 41 | 28.6 | 6 |
| JE | 41 | 33.5 | 7 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Manufacturing](../organization/operations.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)
* [ERP · Enterprise ledger](erp.md)
* [Jena · Dispatch service interruption](../cases/mes.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
