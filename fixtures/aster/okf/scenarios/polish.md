---
type: "Scenario"
title: "Polishing disruption"
description: "JE-01 polishing at 65%."
tags: ["scenarios", "engineering", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "engineering"
x-aster-synthetic: true
sources: [{"resource": "/data/scenario_lines.csv", "title": "December what-if outcomes", "author": "process:aster-lab"}]
---

# Polishing disruption

December 2026 only. JE-01 polishing at 65%. Other assumptions retain baseline values. Polishing becomes or remains the limiting stage.

| Group result | Baseline | Alternative | Difference |
| --- | --- | --- | --- |
| Production output | 150,465 units | 145,149 units | -5,316 units |
| Shipments | 150,465 units | 145,149 units | -5,316 units |
| Revenue | €49,509,978.77 | €47,702,482.77 | €-1,807,495.99 |
| EBIT | €7,835,178.79 | €7,044,363.39 | €-790,815.39 |
| Free cash flow | €4,398,698.50 | €3,872,691.32 | €-526,007.18 |

In Forma select December 2026, reset earlier overrides and choose Company model, Station data. Import the file named 2026-12-polish.csv from the forma folder next to the OKF directory. Each alternative is a complete replacement for that month's 36 station observations.

## Related knowledge

* [Jena · Line 01 · Precision lenses](../lines/je-01.md)
* [What the model can support](../governance/scope.md)
* [EBIT](../metrics/ebit.md)

## Data files

* [December what-if outcomes](../data/scenario_lines.csv)
