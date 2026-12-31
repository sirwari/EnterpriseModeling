---
type: "Dataset"
title: "IT service interruptions"
description: "Record definition for one support ticket."
tags: ["catalog", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
resource: "urn:aster:table:tickets"
sources: [{"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# IT service interruptions

957 records. Grain is one support ticket. The key is ticket_id.

Response target varies by service. Breach means restoration exceeded the target. Times use Central European local wall time.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| ticket_id | TEXT | Ticket Identifier | INC-2025-01-AA-00 |
| opened | TEXT | Local date and time | 2025-01-03T15:42 |
| service_id | TEXT | Service Identifier | EMS |
| plant_id | TEXT | Plant Identifier | AA |
| severity | TEXT | Severity | P3 |
| restoration_min | INTEGER | Restoration In Minutes | 104 |
| target_min | INTEGER | Target In Minutes | 180 |
| breached | INTEGER | 1 when restoration exceeds target | 0 |
| symptom | TEXT | Symptom | Unavailable report |

## Example

    SELECT * FROM tickets LIMIT 5;

## Related knowledge

* [IT service operations](../organization/it.md)
* [Business service inventory](services.md)
* [Plant register](plants.md)

## Data files

* [IT service interruptions](../data/tickets.csv)
