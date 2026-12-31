---
type: "Business service"
title: "ERP · Enterprise ledger"
description: "Enterprise ledger has a restoration target of 120 minutes."
tags: ["systems", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# ERP · Enterprise ledger

Service owner · Controlling. No upstream application is listed. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 54 | 74.6 | 9 |
| DR | 53 | 74.4 | 8 |
| JE | 42 | 76.7 | 6 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Controlling](../organization/finance.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
