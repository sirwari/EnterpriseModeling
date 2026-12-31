---
type: "Department"
title: "Commercial operations"
description: "Own delivery promises, demand and shipment attribution."
tags: ["organization", "sales", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "sales"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/dispatch.csv", "title": "Customer deliveries", "author": "process:aster-lab"}]
---

# Commercial operations

Use promise dates to measure dispatch punctuality. Do not infer customer receipt time.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 22 | 4012 | 137 |
| DR | 18 | 3211 | 47 |
| JE | 17 | 3058 | 81 |

## Handoff

The monthly owner reviews customer deliveries with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Book-to-bill](../metrics/orders.md)
* [Customer deliveries](../catalog/dispatch.md)
* [Department capacity](../catalog/workforce.md)
* [CRM · Sales commitments](../systems/crm.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Customer deliveries](../data/dispatch.csv)
