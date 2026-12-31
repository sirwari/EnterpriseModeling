---
type: "Incident review"
title: "Jena · Dispatch service interruption"
description: "Review a service breach without double-counting downtime."
tags: ["cases", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
sources: [{"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}, {"resource": "/data/station_month.csv", "title": "Station utilization", "author": "process:aster-lab"}]
---

# Jena · Dispatch service interruption

On October 14 at 09:10, ticket INC-2026-10-JE-00 reported delayed production route publication. The MES service was restored after 184 minutes against a 45-minute target.

## Attribution

The plant has three lines, but the incident lacks stop and restart timestamps for any of them. A cached route might have allowed work to continue. Only the 139-minute breach is demonstrated. Seek line state changes before calculating lost units or lost revenue.

## Related knowledge

* [MES · Production dispatch](../systems/mes.md)
* [Jena plant](../plants/je.md)
* [2026-10 · Group review](../briefs/2026-10.md)
* [Restoration breach rate](../metrics/breach.md)

## Data files

* [IT service interruptions](../data/tickets.csv)
* [Station utilization](../data/station_month.csv)
