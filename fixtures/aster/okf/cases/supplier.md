---
type: "Investigation"
title: "Jena · A late prism batch"
description: "Investigate the June 2026 supply and quality signals."
tags: ["cases", "procurement", "synthetic"]
status: "stable"
generated: {"by": "process:aster-lab", "at": "2026-12-31T12:00:00Z"}
x-aster-owner: "procurement"
x-aster-synthetic: true
sources: [{"resource": "/data/receipts.csv", "title": "Inbound batches", "author": "process:aster-lab"}, {"resource": "/data/shifts.csv", "title": "Shift production journal", "author": "process:aster-lab"}, {"resource": "/data/defects.csv", "title": "Final inspection dispositions", "author": "process:aster-lab"}, {"resource": "/data/dispatch.csv", "title": "Customer deliveries", "author": "process:aster-lab"}]
---

# Jena · A late prism batch

Batch B-2026-06-JE-03 arrived 11 days beyond its 19-day target. Incoming inspection recorded 2,150 PPM. Final inspection classified many rejects as geometry errors.

## Trace

    SELECT d.defect_code, SUM(d.rejected) AS losses
    FROM shifts s JOIN defects d USING(lot_id)
    WHERE s.supplier_lot='B-2026-06-JE-03'
    GROUP BY 1 ORDER BY 2 DESC;

## Evidence gap

One batch feeds all prism shifts at this site for the month. That makes the batch and the production period inseparable in this sample. Compare sites, request a split-batch trial and obtain machine calibration records before attributing the defects to the supplier.

## Related knowledge

* [Northmill Glass](../supply/v03.md)
* [Jena · Line 03 · Prism assemblies](../lines/je-03.md)
* [Dispatch punctuality](../metrics/punctuality.md)
* [2026-06 · Group review](../briefs/2026-06.md)

## Data files

* [Inbound batches](../data/receipts.csv)
* [Shift production journal](../data/shifts.csv)
* [Final inspection dispositions](../data/defects.csv)
* [Customer deliveries](../data/dispatch.csv)
