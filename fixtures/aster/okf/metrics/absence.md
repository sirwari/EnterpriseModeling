---
type: "Metric"
title: "Absence rate"
description: "Absent hours divided by contracted hours."
tags: ["metrics", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
x-aster-unit: "%"
x-aster-metric: "absence"
sources: [{"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}]
---

# Absence rate

Absent hours divided by contracted hours. The reporting unit is %. No inference about individuals is supported.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 5.15% |
| 2026-11 | 4.48% |
| 2026-10 | 5.24% |
| 2026-09 | 5.72% |

## Reproduce in SQLite

    SELECT period AS month, SUM(absent_h)*1.0/SUM(contracted_h) AS value
    FROM workforce
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Workforce planning](../organization/people.md)
* [Department capacity](../catalog/workforce.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Department capacity](../data/workforce.csv)
