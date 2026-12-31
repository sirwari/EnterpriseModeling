---
type: "Dataset"
title: "Group controls"
description: "Record definition for one row per month."
tags: ["catalog", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
resource: "urn:aster:table:group_month"
sources: [{"resource": "/data/group_month.csv", "title": "Group controls", "author": "process:aster-lab"}]
---

# Group controls

24 records. Grain is one row per month. The key is period.

Unrounded model outputs used as controls. Bridge to integer cents within five cents per measure per month.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| good | INTEGER | Conforming units | 114220 |
| shipped | INTEGER | Shipped | 114220 |
| revenue_eur | REAL | Revenue In Euros | 36547384.35727999 |
| ebit_eur | REAL | Ebit In Euros | 1579196.3572799938 |
| ocf_eur | REAL | Ocf In Euros | 2050596.1526668754 |
| fcf_eur | REAL | Fcf In Euros | -17017.741542164702 |
| capex_eur | REAL | Capex In Euros | 2067613.89420904 |
| margin | REAL | EBIT divided by sales | 0.04320955890692704 |
| oee | REAL | Good divided by ideal output | 0.8025984097516637 |
| final_yield | REAL | Good divided by processed units | 0.9802777253299919 |
| book_to_bill | REAL | Bookings divided by sales | 1.108772805164515 |
| rd_intensity | REAL | Research expense divided by sales | 0.11041791556270862 |

## Example

    SELECT * FROM group_month LIMIT 5;

## Related knowledge

* [Controlling](../organization/finance.md)
* [Line operating results](line_month.md)
* [Management accounts](finance.md)

## Data files

* [Group controls](../data/group_month.csv)
