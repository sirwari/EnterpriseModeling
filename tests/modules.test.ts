import { it, expect } from "vitest";
import { ModuleRegistry } from "../src/core/modules.ts";
import { metricRows } from "../src/core/metrics.ts";
import { createFinanceAgent } from "../src/modules/finance/agent.ts";
import { compareCash, forecast } from "../src/modules/finance/scenario.ts";
import { profile } from "../src/modules/ingestion/profile.ts";
import { simulateFlowLine, simulateJobShop } from "../src/model/optics/simulator.ts";

const monitor = { schema: "module/1", id: "cash-view", name: "Cash", version: "1.0.0",
  permissions: ["metrics.read"], metrics: ["finance.cash"], models: ["cash-cycle"], dataScopes: ["finance"], agent: null, ui: "monitor" };

it("requires approval to activate, tracks lifecycle and protects built-ins", () => {
  const modules = new ModuleRegistry();
  expect(modules.list()).toHaveLength(3);
  const input = structuredClone(monitor);
  modules.propose(input);
  input.metrics.push("flow.oee");
  expect(() => modules.active(input.id)).toThrow();
  expect(() => modules.propose(monitor)).toThrow();
  modules.transition(input.id, "approve");
  expect(modules.active(input.id).metrics).toEqual(["finance.cash"]);
  modules.transition(input.id, "disable");
  expect(() => modules.active(input.id)).toThrow();
  expect(() => modules.transition("finance", "disable")).toThrow();
});

it("rejects escalation, unknown references and invalid scopes before mutation", () => {
  const modules = new ModuleRegistry();
  for (const fields of [{ ui: "plant" }, { agent: "production" }, { url: "file" }, { id: "../x" }, { metrics: ["unknown"] },
    { metrics: ["flow.oee"] }, { models: ["other"] }, { dataScopes: ["finance", "production"] }, { permissions: ["file.profile"] }]) {
    expect(() => modules.propose({ ...monitor, ...fields })).toThrow();
  }
  expect(modules.list()).toHaveLength(3);
});

it("binds only the requested readings and keeps finance tools scoped", async () => {
  const agent = createFinanceAgent();
  expect((await agent.registry.call("plant_summary", {})).ok).toBe(false);
  const args = { dsoDays: 30 };
  const expected = compareCash(args);
  expect(await agent.registry.call("cash_scenario", args)).toEqual({ ok: true, result: expected });
  expect(expected.deltaCash).toBeGreaterThan(0);
  const data = { flow: simulateFlowLine(), shop: simulateJobShop(), finance: forecast(args) };
  expect(metricRows(["finance.cash"], data)).toMatchObject([{ value: expected.scenario.endingCash }]);
  expect(metricRows(["shop.utilization"], data)[0].value).toBeCloseTo(data.shop.stations.reduce((n, s) => n + s.utilization, 0) / 6);
});

it("profiles local records without retaining values and quarantines malformed input", () => {
  const result = profile('id,contact,note\r\n1,a@b.de,"two, fields"\n1,a@b.de,"two, fields"\n2,,"a\nb"', "input.csv");
  expect(result).toMatchObject({ rows: 3, duplicates: 1 });
  expect(result.columns[1]).toMatchObject({ sensitive: true, missing: 1 });
  expect(JSON.stringify(result)).not.toContain("a@b.de");
  expect(profile('[{"x":3}]', "a.json")).toEqual(profile("x\n3", "a.tsv"));
  expect(() => profile("x,y\n3", "a.csv")).toThrow();
  expect(() => profile("x,x\n3,4", "a.csv")).toThrow();
  expect(() => profile('[{"x":[]}]', "a.json")).toThrow();
});
