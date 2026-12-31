---
type: "Dataset"
title: "Business service inventory"
description: "Record definition for one row per application."
tags: ["catalog", "it", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "it"
x-aster-synthetic: true
resource: "urn:aster:table:services"
sources: [{"resource": "/data/services.csv", "title": "Business service inventory", "author": "process:aster-lab"}]
---

# Business service inventory

8 records. Grain is one row per application. The key is service_id.

A dependency is an upstream application code. Independent services have a blank value.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| service_id | TEXT | Service Identifier | ERP |
| system_name | TEXT | System Name | Enterprise ledger |
| owner_id | TEXT | Owner Identifier | finance |
| recovery_target_min | INTEGER | Recovery Target In Minutes | 120 |
| dependency | TEXT | Dependency |  |

## Example

    SELECT * FROM services LIMIT 5;

## Related knowledge

* [IT service operations](../organization/it.md)

## Data files

* [Business service inventory](../data/services.csv)
