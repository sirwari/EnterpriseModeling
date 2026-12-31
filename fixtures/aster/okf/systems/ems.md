---
type: "Business service"
title: "EMS · Meter collection"
description: "Meter collection has a restoration target of 180 minutes."
tags: ["systems", "facilities", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "facilities"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# EMS · Meter collection

Service owner · Facilities and energy. No upstream application is listed. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 32 | 114.0 | 8 |
| DR | 31 | 110.5 | 6 |
| JE | 43 | 119.5 | 13 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Facilities and energy](../organization/facilities.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
