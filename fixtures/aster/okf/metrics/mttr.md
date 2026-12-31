---
type: "Metric"
title: "Mean restoration time"
description: "Arithmetic mean time to restore a logged service in minutes."
tags: ["metrics", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
x-aster-unit: "min"
x-aster-metric: "mttr"
sources: [{"resource": "/data/tickets.csv", "title": "IT service interruptions", "author": "process:aster-lab"}]
---

# Mean restoration time

Arithmetic mean time to restore a logged service in minutes. The reporting unit is min. Consider severity and the tail of the distribution before comparing services.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 110.5778 min |
| 2026-11 | 104.6098 min |
| 2026-10 | 128.3784 min |
| 2026-09 | 90.1277 min |

## Reproduce in SQLite

    SELECT substr(opened,1,7) AS month, AVG(restoration_min) AS value
    FROM tickets
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [IT service operations](../organization/it.md)
* [IT service interruptions](../catalog/tickets.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [IT service interruptions](../data/tickets.csv)
