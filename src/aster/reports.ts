import { defineTool } from "../harness/tools.ts";
import { openMirror } from "./load.ts";

// Reviewed groupings only. Bind the caller's period prefix, never SQL syntax.
const reports = {
  group: {
    sources: ["catalog/finance", "catalog/line_month"],
    sql: `SELECT sum(good) good, sum(sales_ct)/100.0 sales_eur, sum(ebit_ct)/100.0 ebit_eur,
      sum(ebit_ct)*1.0/sum(sales_ct) margin, sum(fcf_ct)/100.0 fcf_eur,
      sum(good)*1.0/sum(ideal_units) oee, avg(oee) unweighted_line_month_comparison_only
      FROM results WHERE period LIKE ?`,
  },
  plants: {
    sources: ["catalog/finance", "catalog/targets"],
    sql: `SELECT plant_id, sum(good) good, round(sum(revenue_eur),2) sales_eur,
      round(sum(revenue_eur)-sum(plan_sales_ct)/100.0,2) sales_variance_eur, round(sum(fcf_eur),2) fcf_eur
      FROM plant_month JOIN targets USING(period,plant_id) WHERE period LIKE ?
      GROUP BY plant_id ORDER BY sales_variance_eur DESC, plant_id`,
  },
  customers: {
    sources: ["catalog/dispatch", "catalog/customers"],
    sql: `SELECT customer_id, name, sum(units) units, sum(sales_ct)/100.0 sales_eur, avg(on_time) dispatch_punctuality
      FROM dispatch JOIN customers USING(customer_id) WHERE period LIKE ?
      GROUP BY customer_id ORDER BY sales_eur DESC, customer_id`,
  },
  products: {
    sources: ["catalog/shifts", "catalog/lines"],
    sql: `SELECT product_id, sum(good) good, sum(power_kwh)/sum(good) kwh_per_good_unit
      FROM shifts JOIN lines USING(line_id) WHERE period LIKE ? GROUP BY product_id ORDER BY kwh_per_good_unit DESC`,
  },
  services: {
    sources: ["catalog/tickets", "catalog/services"],
    sql: `SELECT service_id, plant_id, count(*) tickets, sum(breached) breaches, avg(restoration_min) mean_restore_min
      FROM tickets WHERE opened LIKE ? GROUP BY service_id, plant_id ORDER BY service_id, breaches DESC, plant_id`,
  },
  operations: {
    sources: ["catalog/workforce"],
    sql: `SELECT period, plant_id, absent_h*1.0/contracted_h absence, overtime_h*1.0/contracted_h overtime
      FROM workforce WHERE period LIKE ? AND team_id='operations' ORDER BY plant_id, absence DESC, period`,
  },
  defects: {
    sources: ["catalog/shifts", "catalog/defects"],
    sql: `WITH categories AS (
      SELECT supplier_lot, line_id, defect_code, sum(d.rejected) rejected FROM shifts JOIN defects d USING(lot_id)
      WHERE period LIKE ? GROUP BY supplier_lot, line_id, defect_code)
      SELECT *, sum(rejected) OVER (PARTITION BY line_id) line_total FROM categories
      ORDER BY supplier_lot, rejected DESC, defect_code`,
  },
};
type Report = keyof typeof reports;

export function reportTool(months: string[]) {
  return defineTool({
    name: "aster_report", risk: "read",
    description: "Read baseline group, plant, product, customer, IT service, operations staffing or defect reports by year or month. Defects require one month. Each category repeats the same line_total. Monetary outputs in EUR, ratios as fractions.",
    parameters: { type: "object", properties: {
      report: { type: "string", enum: Object.keys(reports) },
      period: { type: "string", enum: [...months, ...new Set(months.map(m => m.slice(0, 4)))] },
    }, required: ["report", "period"], additionalProperties: false },
    handler: ({ report, period }: { report: Report; period: string }) => {
      if (report === "defects" && period.length !== 7) throw new Error("Specify a single month for defect groupings");
      const { sql, sources } = reports[report];
      const { db } = openMirror();
      try {
        return { report, period, sources, rows: db.prepare(sql).all(period + "%"),
          caveat: "Allocations below month are illustrative. Dispatch punctuality is not OTIF. Service time does not measure lost production." };
      } finally { db.close(); }
    },
  });
}
