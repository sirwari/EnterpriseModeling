---
type: "Business service"
title: "ITSM · Service operations"
description: "Service operations has a restoration target of 120 minutes."
tags: ["systems", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# ITSM · Service operations

Service owner · IT service operations. No upstream application is listed. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 46 | 78.7 | 5 |
| DR | 26 | 88.4 | 6 |
| JE | 35 | 73.9 | 7 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [IT service operations](../organization/it.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
