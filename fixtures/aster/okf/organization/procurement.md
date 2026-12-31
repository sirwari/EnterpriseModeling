---
type: "Department"
title: "Supply management"
description: "Track batch delays, concentration and incoming quality."
tags: ["organization", "procurement", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "procurement"
x-aster-synthetic: true
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}, {"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/receipts.csv", "title": "Inbound batches", "author": "process:aster-lab"}]
---

# Supply management

Trace supplier lots before attributing a downstream defect to a vendor.

## December staffing

| Site | FTE | Available hours | Overtime hours |
| --- | --- | --- | --- |
| AA | 16 | 2873 | 81 |
| DR | 12 | 2147 | 49 |
| JE | 15 | 2687 | 61 |

## Handoff

The monthly owner reviews inbound batches with site directors before close. Keep the period and plant in the handoff so the receiving team can reproduce the result.

## Related knowledge

* [Aster Optics](group.md)
* [Late supplier batches](../metrics/supplier_late.md)
* [Inbound batches](../catalog/receipts.md)
* [Department capacity](../catalog/workforce.md)

## Data files

* [Functional ownership](../data/departments.csv)
* [Department capacity](../data/workforce.csv)
* [Inbound batches](../data/receipts.csv)
