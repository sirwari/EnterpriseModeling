---
type: "Model boundary"
title: "What the model can support"
description: "Scope, provenance and scenario boundaries."
tags: ["governance", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
---

# What the model can support

All organizations, accounts, events and amounts are synthetic. Place names identify fictional sites. No company records, personal records or production telemetry were used.

## Origin

The baseline and scenario totals come from Forma v0.1. The input snapshot preserves its monthly observations and station rates. The model limits sales to demand. It adds a 28% cash tax on positive EBIT per line, models working capital as unsold material cost plus 2.4% of sales, and applies no opening inventory.

## Additional evidence

The generator allocates monthly counts into synthetic shifts, defect categories, work orders and deliveries. Customer names, suppliers, staffing, support incidents, budgets, energy factors and project proposals were invented for this lab. They do not feed back into Forma. Related events support hypothesis testing only.

## Time

The reporting years follow the calendar. ISO dates and local work time identify operational records. The knowledge snapshot is dated 31 December 2026. Data from 2025 is available for year-over-year comparisons. Forma accepts only the 2026 monthly station files in this release.

## Related knowledge

* [Aster Optics](../organization/group.md)
* [Monthly reconciliation policy](grain.md)
* [Group controls](../catalog/group_month.md)
