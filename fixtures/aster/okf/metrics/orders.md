---
type: "Metric"
title: "Book-to-bill"
description: "Order intake value divided by recognized sales."
tags: ["metrics", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
x-aster-unit: "×"
x-aster-metric: "orders"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Book-to-bill

Order intake value divided by recognized sales. The reporting unit is ×. A value above one means bookings exceed sales. No order-level history supports a backlog calculation.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 1.0630 × |
| 2026-11 | 1.0218 × |
| 2026-10 | 1.0250 × |
| 2026-09 | 1.0440 × |

## Reproduce in SQLite

    SELECT period AS month, SUM(bookings_ct)*1.0/NULLIF(SUM(sales_ct),0) AS value
    FROM results
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Commercial operations](../organization/sales.md)
* [Management accounts](../catalog/finance.md)
* [Line operating results](../catalog/line_month.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Management accounts](../data/finance.csv)
* [Line operating results](../data/line_month.csv)
