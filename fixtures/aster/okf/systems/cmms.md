---
type: "Business service"
title: "CMMS · Asset work orders"
description: "Asset work orders has a restoration target of 180 minutes."
tags: ["systems", "maintenance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "maintenance"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# CMMS · Asset work orders

Service owner · Asset reliability. Upstream dependency · ERP. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 40 | 116.3 | 8 |
| DR | 32 | 143.6 | 8 |
| JE | 48 | 118.3 | 7 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Asset reliability](../organization/maintenance.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)
* [ERP · Enterprise ledger](erp.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
