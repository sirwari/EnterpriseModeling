---
type: "Metric"
title: "Production electricity emissions"
description: "Sum estimated kilograms of CO2 equivalent from production electricity."
tags: ["metrics", "facilities", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "facilities"
x-aster-synthetic: true
x-aster-unit: "kg CO2e"
x-aster-metric: "carbon"
sources: [{"resource": "/data/energy.csv", "title": "Plant utility estimate", "author": "process:aster-lab"}]
---

# Production electricity emissions

Sum estimated kilograms of CO2 equivalent from production electricity. The reporting unit is kg CO2e. The synthetic factors do not cover the full enterprise footprint.

## Recent values

| Month | Group result |
| --- | --- |
| 2026-12 | 81,289.0680 kg CO2e |
| 2026-11 | 76,923.6210 kg CO2e |
| 2026-10 | 74,260.0670 kg CO2e |
| 2026-09 | 66,540.2160 kg CO2e |

## Reproduce in SQLite

    SELECT period AS month, SUM(co2e_kg) AS value
    FROM energy
    GROUP BY 1 ORDER BY 1 DESC;

The results view, where used, matches one financial row to one production row on both period and line. Percentage values in SQL are fractions.

## Related knowledge

* [Facilities and energy](../organization/facilities.md)
* [Plant utility estimate](../catalog/energy.md)
* [Monthly reconciliation policy](../governance/grain.md)

## Data files

* [Plant utility estimate](../data/energy.csv)
