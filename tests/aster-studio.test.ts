import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";
import { Aster } from "../src/app/Aster.tsx";
import { AsterWiki } from "../src/app/AsterWiki.tsx";
import { buildSnapshot } from "../src/aster/snapshot.ts";
import { watchPayload } from "../src/aster/watches.ts";

const data = buildSnapshot();

it("renders SQL-derived Aster close and station evidence outside the agent API", () => {
  const close = renderToStaticMarkup(createElement(Aster, { data }));
  expect(close).toContain("150,465");
  expect(close).toContain("49,509,978.77");
  expect(close).toContain("83.27%");
  expect(close).toContain('sandbox="allow-scripts"');
  const page = renderToStaticMarkup(createElement(AsterWiki, { data, id: "stations/aa-02-coa", select: () => {} }));
  expect(page).toContain("Vacuum alarm cluster");
  expect(page).toContain("data/maintenance.csv");
  expect(page).not.toContain("Expired supplier estimate");
});

it("scopes every watch to its declared baseline grain and compares fractional thresholds", () => {
  const payloads = data.tools.map(t => [t.metric, watchPayload(data, t, "2026-03")] as const);
  const views = Object.fromEntries(payloads);
  expect(views.oee.rows).toHaveLength(9);
  expect(views.margin.rows).toHaveLength(3);
  expect(views.fcf.rows).toHaveLength(15);
  expect(views.orders.rows.at(-1)?.label).toBe("2026-03");
  expect(views.scrap.rows).toHaveLength(9);
  for (const row of views.scrap.rows) expect(row.flag).toBe(row.value > 0.02);
  for (const row of views.oee.rows) expect(row.flag).toBe(row.value < 0.8);
  expect(JSON.stringify(payloads)).not.toContain("station_id");
});
