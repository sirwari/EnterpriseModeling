---
type: "Investigation"
title: "Dresden · September capacity"
description: "Compare workforce absence and overtime with output."
tags: ["cases", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
sources: [{"resource": "/data/workforce.csv", "title": "Department capacity", "author": "process:aster-lab"}, {"resource": "/data/line_month.csv", "title": "Line operating results", "author": "process:aster-lab"}]
---

# Dresden · September capacity

Manufacturing at Dresden recorded unusually high absence and overtime in September 2026. Review contracted, absent, training and overtime hours for August through October.

## Test

    SELECT period, contracted_h, absent_h, overtime_h, available_h
    FROM workforce WHERE plant_id='DR' AND team_id='operations'
    AND period BETWEEN '2026-08' AND '2026-10';

The staffing data is independent of the station rate model. A counterfactual staffing recommendation requires shift coverage, qualifications and labor-to-machine assignments that the lab does not contain.

## Related knowledge

* [Dresden plant](../plants/dr.md)
* [Absence rate](../metrics/absence.md)
* [Overtime share](../metrics/ot.md)
* [2026-09 · Group review](../briefs/2026-09.md)

## Data files

* [Department capacity](../data/workforce.csv)
* [Line operating results](../data/line_month.csv)
