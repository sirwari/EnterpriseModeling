---
type: "Department"
title: "Controlling"
description: "Reconcile shipments to recognized sales and maintain the cash bridge."
tags: ["organization", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}]
---

# Controlling

Approve a monthly close only after checking unrounded totals against the cent ledger.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 15 | 2702 | 98 |
| DR | 12 | 2050 | 17 |
| JE | 17 | 3111 | 118 |

## Handoff

The monthly owner reviews management accounts with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [EBIT margin](../metrics/margin.md)
* [Management accounts](../catalog/finance.md)
* [Department capacity](../catalog/workforce.md)
* [ERP · Enterprise ledger](../systems/erp.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Management accounts](../data/finance.csv)
