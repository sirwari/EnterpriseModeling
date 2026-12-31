import { it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import App from "../src/app/App.tsx";
import { Finance, financeDefaults } from "../src/app/Finance.tsx";
import { Inbox, Models, Studio } from "../src/app/Studio.tsx";
import { ModuleRegistry } from "../src/core/modules.ts";
import { forecast } from "../src/modules/finance/scenario.ts";
import { simulateFlowLine, simulateJobShop } from "../src/model/optics/simulator.ts";
import { isMicroappMessage } from "../src/runtime/protocol.ts";

it("renders the synthetic board, model fallback and finance ledger without the API", () => {
  const overview = renderToStaticMarkup(createElement(App));
  expect(overview).toContain("50,776");
  expect(overview).toContain("201");
  expect(overview).not.toMatch(/\blive\b/i);
  const registry = new ModuleRegistry();
  const finance = forecast();
  const markup = renderToStaticMarkup(createElement(Finance, {
    params: financeDefaults, change: () => {}, result: finance, ids: registry.active("finance").metrics,
  }));
  expect(markup).toContain("Monthly ledger");
  expect(markup).toContain(Math.round(Number(finance.summary.endingCash)).toLocaleString("en-US"));
  expect(renderToStaticMarkup(createElement(Models))).toContain("cash-cycle");
  const data = { flow: simulateFlowLine(), shop: simulateJobShop(), finance };
  expect(renderToStaticMarkup(createElement(Studio, { registry, data }))).toContain("module/1");
  expect(renderToStaticMarkup(createElement(Inbox, { items: [], update: () => {} }))).toContain("No upload");
});

it("limits inbound messages to known microapp shapes", () => {
  expect(isMicroappMessage({ type: "forma/ready" })).toBe(true);
  for (const type of ["forma/data", "forma/unknown", "forma/query", "forma/action"]) {
    expect(isMicroappMessage({ type })).toBe(false);
  }
});
