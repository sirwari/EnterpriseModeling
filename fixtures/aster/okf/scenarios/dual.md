---
type: "Scenario"
title: "Two-station improvement"
description: "AA-02 coating at 90% and polishing at 97%."
tags: ["scenarios", "engineering", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "engineering"
x-aster-synthetic: true
sources: [{"resource": "/data/scenario_lines.csv", "title": "December what-if outcomes", "author": "process:aster-lab"}]
---

# Two-station improvement

December 2026 only. AA-02 coating at 90% and polishing at 97%. Other assumptions retain baseline values. Coating becomes or remains the limiting stage.

| Group result | Baseline | Alternative | Difference |
| --- | --- | --- | --- |
| Production output | 150,465 units | 156,029 units | 5,564 units |
| Shipments | 150,465 units | 156,029 units | 5,564 units |
| Revenue | €49,509,978.77 | €50,650,634.10 | €1,140,655.34 |
| EBIT | €7,835,178.79 | €8,394,418.95 | €559,240.16 |
| Free cash flow | €4,398,698.50 | €4,773,975.69 | €375,277.19 |

In Forma select December 2026, reset earlier overrides and choose Company model, Station data. Import the file named 2026-12-dual.csv from the forma folder next to the OKF directory. Each alternative is a complete replacement for that month's 36 station observations.

## Related knowledge

* [Aalen · Line 02 · Optical filters](../lines/aa-02.md)
* [What the model can support](../governance/scope.md)
* [EBIT](../metrics/ebit.md)

## Data files

* [December what-if outcomes](../data/scenario_lines.csv)
