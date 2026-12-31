---
type: "Dataset"
title: "Plant utility estimate"
description: "Record definition for one plant per month."
tags: ["catalog", "facilities", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "facilities"
x-aster-synthetic: true
resource: "urn:aster:table:energy"
sources: [{"resource": "/data/energy.csv", "title": "Plant utility estimate", "author": "process:aster-lab"}]
---

# Plant utility estimate

72 records. Grain is one plant per month. The key is period, plant_id.

Electricity at the machine boundary. Emission factors and tariffs are fictional. Carbon figures exclude facilities overhead and upstream materials.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| plant_id | TEXT | Plant Identifier | AA |
| kwh | REAL | Kwh | 60226.77 |
| grid_g_per_kwh | INTEGER | Synthetic emissions factor | 356 |
| energy_ct | INTEGER | Energy In In Euroso Cents | 1144309 |
| co2e_kg | REAL | Co2E Kg | 21440.73 |

## Example

    SELECT * FROM energy LIMIT 5;

## Related knowledge

* [Facilities and energy](../organization/facilities.md)
* [Shift production journal](shifts.md)
* [Plant register](plants.md)

## Data files

* [Plant utility estimate](../data/energy.csv)
