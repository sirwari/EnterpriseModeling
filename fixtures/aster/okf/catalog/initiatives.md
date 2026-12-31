---
type: "Dataset"
title: "Improvement portfolio"
description: "Record definition for one investment concept."
tags: ["catalog", "engineering", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "engineering"
x-aster-synthetic: true
resource: "urn:aster:table:initiatives"
sources: [{"resource": "/data/initiatives.csv", "title": "Improvement portfolio", "author": "process:aster-lab"}]
---

# Improvement portfolio

4 records. Grain is one investment concept. The key is project_id.

A case ID identifies a possible operational sensitivity. Budget is a separate one-time envelope, excluded from simulated EBIT.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| project_id | TEXT | Project Identifier | PR-01 |
| station_id | TEXT | Station Identifier | AA-02-COA |
| sponsor_id | TEXT | Sponsor Identifier | maintenance |
| budget_ct | INTEGER | Budget In In Euroso Cents | 26000000 |
| stage | TEXT | Process stage or project approval phase | review |
| case_id | TEXT | Case Identifier | recovery |

## Example

    SELECT * FROM initiatives LIMIT 5;

## Related knowledge

* [Industrial engineering](../organization/engineering.md)
* [Station register](stations.md)
* [December what-if outcomes](scenario_lines.md)

## Data files

* [Improvement portfolio](../data/initiatives.csv)
