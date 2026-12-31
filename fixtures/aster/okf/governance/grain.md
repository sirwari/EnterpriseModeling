---
type: "Policy"
title: "Monthly reconciliation policy"
description: "Aggregate quantities and monetary amounts before dividing."
tags: ["governance", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
---

# Monthly reconciliation policy

Start with the line and period. Each has one operating row and one finance row. Aggregate dispatches to that same key before joining. Aggregate defects per lot before joining them to shift output.

## Units

Amounts ending in _ct are integer euro cents. Fields ending in _eur contain euros. SQL proportions range from zero to one for bounded rates. Forma CSV percentages range from zero to 100. Use the specific minimums in the import guide.

## Review criteria

A group close must preserve all unit counts. Permit up to five cents between summed line-level postings and full-precision group controls. Calculate margin as the ratio of sums and fleet OEE from total good units divided by total ideal output. Never sum scenarios together.

## Related knowledge

* [EBIT margin](../metrics/margin.md)
* [Overall equipment effectiveness](../metrics/oee.md)
* [Customer deliveries](../catalog/dispatch.md)
* [Shift production journal](../catalog/shifts.md)
* [Management accounts](../catalog/finance.md)
