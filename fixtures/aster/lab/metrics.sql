-- revenue
SELECT period AS month, SUM(sales_ct)/100.0 AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- output
SELECT period AS month, SUM(good) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- margin
SELECT period AS month, SUM(ebit_ct)*1.0/NULLIF(SUM(sales_ct),0) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- oee
SELECT period AS month, SUM(good)*1.0/NULLIF(SUM(ideal_units),0) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- ebit
SELECT period AS month, SUM(ebit_ct)/100.0 AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- fcf
SELECT period AS month, SUM(fcf_ct)/100.0 AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- orders
SELECT period AS month, SUM(bookings_ct)*1.0/NULLIF(SUM(sales_ct),0) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- yield
SELECT period AS month, SUM(good)*1.0/NULLIF(SUM(processed),0) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- rd
SELECT period AS month, SUM(rd_ct)*1.0/NULLIF(SUM(sales_ct),0) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- capex
SELECT period AS month, SUM(capex_ct)/100.0 AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- ocf
SELECT period AS month, SUM(ocf_ct)/100.0 AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- scrap
SELECT period AS month, SUM(rejected)*1.0/NULLIF(SUM(processed),0) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- stock
SELECT period AS month, SUM(unsold) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- shipped
SELECT period AS month, SUM(shipped) AS value
FROM results
GROUP BY 1 ORDER BY 1 DESC;

-- availability
SELECT period AS month, SUM(planned_h-downtime_h)/SUM(planned_h) AS value
FROM station_month
GROUP BY 1 ORDER BY 1 DESC;

-- supplier_late
SELECT period AS month, AVG(late_days>0) AS value
FROM receipts
GROUP BY 1 ORDER BY 1 DESC;

-- absence
SELECT period AS month, SUM(absent_h)*1.0/SUM(contracted_h) AS value
FROM workforce
GROUP BY 1 ORDER BY 1 DESC;

-- breach
SELECT substr(opened,1,7) AS month, AVG(breached) AS value
FROM tickets
GROUP BY 1 ORDER BY 1 DESC;

-- energy
SELECT period AS month, SUM(power_kwh)/SUM(good) AS value
FROM shifts
GROUP BY 1 ORDER BY 1 DESC;

-- punctuality
SELECT period AS month, AVG(on_time) AS value
FROM dispatch
GROUP BY 1 ORDER BY 1 DESC;

-- mttr
SELECT substr(opened,1,7) AS month, AVG(restoration_min) AS value
FROM tickets
GROUP BY 1 ORDER BY 1 DESC;

-- carbon
SELECT period AS month, SUM(co2e_kg) AS value
FROM energy
GROUP BY 1 ORDER BY 1 DESC;

-- ot
SELECT period AS month, SUM(overtime_h)*1.0/SUM(contracted_h) AS value
FROM workforce
GROUP BY 1 ORDER BY 1 DESC;
