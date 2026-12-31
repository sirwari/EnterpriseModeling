---
type: "Metric"
title: "Restoration breach rate"
description: "Tickets exceeding their restoration limit divided by total tickets."
tags: ["metrics", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "breach"
sources: [{"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# Restoration breach rate

Tickets exceeding their restoration limit divided by total tickets. The reporting unit is %. Use opened month. Overlapping tickets prevent a direct conversion to lost production hours.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 20.00% |
| 2026-11 | 17.07% |
| 2026-10 | 16.22% |
| 2026-09 | 14.89% |

## Reproduce in SQLite

    SELECT substr(opened,1,7) AS month, AVG(breached) AS value
    FROM tickets
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [IT service operations](../organization/it.md)
* [IT service interruptions](../catalog/tickets.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [IT service interruptions](../data/tickets.csv)
