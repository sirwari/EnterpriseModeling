---
type: "Dataset"
title: "Management accounts"
description: "Record definition for line and calendar month."
tags: ["catalog", "finance", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "finance"
x-aster-synthetic: true
resource: "urn:aster:table:finance"
sources: [{"resource": "/data/finance.csv", "title": "Management accounts", "author": "process:aster-lab"}]
---

# Management accounts

216 records. Grain is line and calendar month. The key is period, line_id.

Positive expenses. Tax is a plug for the rounded operating cash bridge and approximates 28% of positive line EBIT. Fixed expense absorbs the sub-cent operating bridge difference. This is a management view, not a balance sheet.

## Schema

| Field | SQLite | Meaning | Example |
| --- | --- | --- | --- |
| period | TEXT | Calendar month, YYYY-MM | 2025-01 |
| line_id | TEXT | Line Identifier | AA-01 |
| sales_ct | INTEGER | Sales In In Euroso Cents | 498604433 |
| variable_ct | INTEGER | Variable In In Euroso Cents | 286368000 |
| fixed_ct | INTEGER | Fixed In In Euroso Cents | 130560000 |
| rd_ct | INTEGER | Research expense in euro cents | 48960000 |
| ebit_ct | INTEGER | Ebit In In Euroso Cents | 32716433 |
| tax_ct | INTEGER | Tax In In Euroso Cents | 9160601 |
| depreciation_ct | INTEGER | Depreciation In In Euroso Cents | 22440000 |
| wc_ct | INTEGER | Working capital investment in euro cents | 11966506 |
| ocf_ct | INTEGER | Operating cash flow in euro cents | 34029326 |
| capex_ct | INTEGER | Capex In In Euroso Cents | 24480000 |
| fcf_ct | INTEGER | Free cash flow in euro cents | 9549326 |
| bookings_ct | INTEGER | Bookings In In Euroso Cents | 581108580 |

## Example

    SELECT * FROM finance LIMIT 5;

## Related knowledge

* [Controlling](../organization/finance.md)
* [Line operating results](line_month.md)

## Data files

* [Management accounts](../data/finance.csv)
