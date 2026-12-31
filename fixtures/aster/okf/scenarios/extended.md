---
type: "Scenario"
title: "Coating at full availability"
description: "AA-02 coating at 100%."
tags: ["scenarios", "engineering", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "engineering"
x-aster-synthetic: true
sources: [{"resource": "/data/scenario_lines.csv", "title": "December what-if outcomes", "author": "process:aster-lab"}]
---

# Coating at full availability

December 2026 only. AA-02 coating at 100%. Other assumptions retain baseline values. Polishing becomes or remains the limiting stage.

| Group result | Baseline | Alternative | Difference |
| --- | --- | --- | --- |
| Production output | 150,465 units | 155,582 units | 5,117 units |
| Shipments | 150,465 units | 155,582 units | 5,117 units |
| Revenue | €49,509,978.77 | €50,558,996.26 | €1,049,017.50 |
| EBIT | €7,835,178.79 | €8,349,421.99 | €514,243.20 |
| Free cash flow | €4,398,698.50 | €4,743,777.19 | €345,078.69 |

In Forma select December 2026, reset earlier overrides and choose Company model, Station data. Import the file named 2026-12-extended.csv from the forma folder next to the OKF directory. Each alternative is a complete replacement for that month's 36 station observations.

## Related knowledge

* [Aalen · Line 02 · Optical filters](../lines/aa-02.md)
* [What the model can support](../governance/scope.md)
* [EBIT](../metrics/ebit.md)

## Data files

* [December what-if outcomes](../data/scenario_lines.csv)
