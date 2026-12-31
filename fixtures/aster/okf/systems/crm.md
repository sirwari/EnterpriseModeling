---
type: "Business service"
title: "CRM · Sales commitments"
description: "Sales commitments has a restoration target of 240 minutes."
tags: ["systems", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# CRM · Sales commitments

Service owner · Commercial operations. Upstream dependency · ERP. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 45 | 165.7 | 11 |
| DR | 45 | 136.2 | 5 |
| JE | 37 | 169.5 | 11 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Commercial operations](../organization/sales.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)
* [ERP · Enterprise ledger](erp.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
