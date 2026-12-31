---
type: "Metric"
title: "Late supplier batches"
description: "Share of inbound batches past their target lead time."
tags: ["metrics", "procurement", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "procurement"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "supplier_late"
sources: [{"resource": "/data/receipts.csv", "title": "Inbound batches", "author": "process:aster-lab"}]
---

# Late supplier batches

Share of inbound batches past their target lead time. The reporting unit is %. Each batch gets one vote, regardless of lot volume.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 11.11% |
| 2026-11 | 22.22% |
| 2026-10 | 11.11% |
| 2026-09 | 22.22% |

## Reproduce in SQLite

    SELECT period AS month, AVG(late_days>0) AS value
    FROM receipts
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Supply management](../organization/procurement.md)
* [Inbound batches](../catalog/receipts.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Inbound batches](../data/receipts.csv)
