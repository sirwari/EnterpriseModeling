---
type: "Dataset"
title: "Functional ownership"
description: "Record definition for one functional department."
tags: ["catalog", "people", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "people"
x-aster-synthetic: true
resource: "urn:aster:table:departments"
sources: [{"resource": "/data/departments.csv", "title": "Functional ownership", "author": "process:aster-lab"}]
---

# Functional ownership

10 records. Grain is one functional department. The key is team_id.



## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| team_id | TEXT | Team Identifier | finance |
| department | TEXT | Department | Controlling |
| owned_table | TEXT | Owned Table | finance |
| mandate | TEXT | Mandate | Reconcile shipments to recognized sales and maintain the cash bridge. |

## Example

    SELECT * FROM departments LIMIT 5;

## Related knowledge

* [Workforce planning](../organization/people.md)

## Data files

* [Functional ownership](../data/departments.csv)
