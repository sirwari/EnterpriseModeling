---
type: "Scenario"
title: "Inspection disruption"
description: "DR-03 inspection at 56%."
tags: ["scenarios", "engineering", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "engineering"
x-aster-synthetic: true
sources: [{"resource": "/data/scenario_lines.csv", "title": "December what-if outcomes", "author": "process:aster-lab"}]
---

# Inspection disruption

December 2026 only. DR-03 inspection at 56%. Other assumptions retain baseline values. Inspection becomes or remains the limiting stage.

| Group result | Baseline | Alternative | Difference |
| --- | --- | --- | --- |
| Production output | 150,465 units | 146,767 units | -3,698 units |
| Shipments | 150,465 units | 146,767 units | -3,698 units |
| Revenue | €49,509,978.77 | €47,697,902.63 | €-1,812,076.14 |
| EBIT | €7,835,178.79 | €7,078,961.52 | €-756,217.27 |
| Free cash flow | €4,398,698.50 | €3,897,711.90 | €-500,986.61 |

In Forma select December 2026, reset earlier overrides and choose Company model, Station data. Import the file named 2026-12-inspection.csv from the forma folder next to the OKF directory. Each alternative is a complete replacement for that month's 36 station observations.

## Related knowledge

* [Dresden · Line 03 · Prism assemblies](../lines/dr-03.md)
* [What the model can support](../governance/scope.md)
* [EBIT](../metrics/ebit.md)

## Data files

* [December what-if outcomes](../data/scenario_lines.csv)
