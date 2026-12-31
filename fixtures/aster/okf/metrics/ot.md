---
type: "Metric"
title: "Overtime share"
description: "Overtime hours divided by contracted hours."
tags: ["metrics", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "ot"
sources: [{"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}]
---

# Overtime share

Overtime hours divided by contracted hours. The reporting unit is %. The people model is illustrative. Changes do not drive the capacity model.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 2.89% |
| 2026-11 | 2.40% |
| 2026-10 | 2.45% |
| 2026-09 | 3.13% |

## Reproduce in SQLite

    SELECT period AS month, SUM(overtime_h)*1.0/SUM(contracted_h) AS value
    FROM workforce
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Workforce planning](../organization/people.md)
* [Department capacity](../catalog/workforce.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Department capacity](../data/workforce.csv)
