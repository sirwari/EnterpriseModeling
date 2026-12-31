---
type: "Metric"
title: "Capital expenditure"
description: "Sum cash purchases of equipment."
tags: ["metrics", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
x-aster-unit: "€"
x-aster-metric: "capex"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Capital expenditure

Sum cash purchases of equipment. The reporting unit is €. Project envelopes are proposals and should remain outside the ledger.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | €1,845,102.74 |
| 2026-11 | €1,798,509.75 |
| 2026-10 | €1,894,417.74 |
| 2026-09 | €2,044,649.42 |

## Reproduce in SQLite

    SELECT period AS month, SUM(capex_ct)/100.0 AS value
    FROM results
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Controlling](../organization/finance.md)
* [Management accounts](../catalog/finance.md)
* [Line operating results](../catalog/line_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Management accounts](../data/finance.csv)
* [Line operating results](../data/line_month.csv)
