---
type: "Investigation"
title: "Aalen · The coating ceiling"
description: "Trace a station interruption through the income statement."
tags: ["cases", "operations", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "operations"
x-aster-synthetic: true
sources: [{"resource": "/data/maintenance.csv", "title": "Maintenance job history", "author": "process:aster-lab"}, {"resource": "/data/scenario_lines.csv", "title": "December what-if outcomes", "author": "process:aster-lab"}, {"resource": "/data/initiatives.csv", "title": "Improvement portfolio", "author": "process:aster-lab"}]
---

# Aalen · The coating ceiling

The December job record for AA-02-COA describes a vacuum alarm cluster. Scheduled service absorbed 12 hours. The rest of the downtime is assigned to interruptions. The monthly station rate is the binding constraint.

## Compare the interventions

| Case | Line output | Binding stage | Group EBIT |
| --- | --- | --- | --- |
| Baseline | 18624 | Coating | €7,835,178.79 |
| 90% availability | 23741 | Polishing | €8,349,421.99 |
| 100% availability | 23741 | Polishing | €8,349,421.99 |
| 90% plus polishing at 97% | 24188 | Coating | €8,394,418.95 |

Moving coating to 90% adds 5,117 good units. Incremental group EBIT is €514,243.20. The 100% alternative yields no additional units because polishing caps gross hourly output. Improving both stations makes coating binding again.

## Decision

Ask engineering for a sustained availability estimate, incremental operating expense and project lead time. A single month's simulated gain does not establish a payback period.

## Related knowledge

* [AA-02-COA · Coating](../stations/aa-02-coa.md)
* [AA-02-POL · Polishing](../stations/aa-02-pol.md)
* [PR-01 · Coating recovery](../projects/pr-01.md)
* [PR-02 · Two-station improvement](../projects/pr-02.md)
* [EBIT](../metrics/ebit.md)
* [Coating recovery](../scenarios/recovery.md)

## Data files

* [Maintenance job history](../data/maintenance.csv)
* [December what-if outcomes](../data/scenario_lines.csv)
* [Improvement portfolio](../data/initiatives.csv)
