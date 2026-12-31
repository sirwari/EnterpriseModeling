---
type: "Business service"
title: "HCM · Capacity planning"
description: "Capacity planning has a restoration target of 360 minutes."
tags: ["systems", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}, {"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# HCM · Capacity planning

Service owner · Workforce planning. No upstream application is listed. The demo records restoration time at ticket level. Multiple tickets may overlap.

## Support history across 24 months

| Site | Tickets | Mean minutes | Breaches |
| --- | --- | --- | --- |
| AA | 46 | 248.6 | 12 |
| DR | 27 | 207.8 | 3 |
| JE | 37 | 202.4 | 6 |

A ticket count is insufficient to calculate service availability. Check for overlapping outages and user impact before publishing uptime.

## Related knowledge

* [Workforce planning](../organization/people.md)
* [Business service inventory](../catalog/services.md)
* [Restoration breach rate](../metrics/breach.md)

## Data files

* [Business service inventory](../data/services.csv)
* [IT service interruptions](../data/tickets.csv)
