import { it, expect } from "vitest";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fixture from "../evals/backlog.json";
import { createFullRegistry } from "../src/models/loadGenerated.ts";
import { validateModelSpec, validateModelResult } from "../src/models/types.ts";
import { ToolRegistry } from "../src/harness/tools.ts";
import { createModelBuilderTools } from "../src/model-builder/tools.ts";
import { createModelBuilderAgent } from "../src/modules/model-builder/agent.ts";
import { createMockProvider } from "../src/harness/provider.ts";

const spec = {
  schema: "model/1", id: fixture.id, version: "1.0.0", title: "Backlog", description: fixture.brief, timeBase: "week", horizon: 4,
  params: Object.entries({ opening: 12, arrivals: 7, capacity: 10 }).map(([name, value]) => ({ name, type: "integer", unit: "tickets", min: 0, default: value })),
  outputs: [{ id: "backlog", unit: "tickets" }, { id: "served", unit: "tickets" }],
  invariants: [{ id: "balance", description: "arrivals minus served gives change in queue" }],
};
const proposal = { id: spec.id, spec, implementation: `
import spec from "./spec.json" with { type: "json" };
export const model = { spec, simulate({opening, arrivals, capacity}, {steps}) {
  let n = opening;
  const backlog = [], served = [];
  for (let t = 0; t < steps; t++) {
    n += arrivals;
    const count = Math.min(n, capacity);
    n -= count;
    served.push(count);
    backlog.push(n);
  }
  return { series: { backlog, served }, summary: { remaining: n } };
} };`, test: `
import test from "node:test";
import assert from "node:assert/strict";
import { model } from "./model.ts";
test("balance", () => {
  const params = { opening: 12, arrivals: 7, capacity: 10 };
  const run = () => model.simulate(params, { steps: 4 });
  const result = run();
  assert.deepEqual(run(), result);
  assert.deepEqual(result.series, ${JSON.stringify(fixture.expected)});
  assert.equal(model.simulate({...params, capacity: 9}, {steps: 4}).summary.remaining, 4);
});` };

it("checks spec, overrides, declared outputs and time vs station series", async () => {
  expect(validateModelSpec(spec)).toEqual([]);
  expect(validateModelSpec({ ...spec, params: [...spec.params, { ...spec.params[0], default: -0.5 }] }).length).toBeGreaterThan(1);
  expect(validateModelResult({ series: [], summary: [] })).not.toEqual([]);
  expect(validateModelResult({ series: { x: [1, Infinity] }, summary: { y: NaN } }, { steps: 3 })).toHaveLength(3);
  const registry = await createFullRegistry(process.cwd());
  expect(registry.ids()).toContain("b2b-saas-sales-funnel");
  for (const model of registry.list()) {
    const result = model.simulate({}, { steps: 7 });
    expect(result).toEqual(model.simulate({}, { steps: 7 }));
    expect(() => model.simulate({ typo: 5 })).toThrow(/unknown parameter/);
    expect(() => model.simulate({}, { steps: 0 })).toThrow(/steps/);
  }
  expect(() => registry.get("cash-cycle")!.simulate({ taxRate: 1.1 })).toThrow(/taxRate/);
});

it("requires approval, exact revision, replay and passing tests for installation", async () => {
  const root = await mkdtemp(join(tmpdir(), "builder-"));
  try {
    const tools = new ToolRegistry({ tools: createModelBuilderTools({ root }), approve: () => true });
    const id = spec.id;
    expect((await tools.call("write_model", { ...proposal, id: "another" })).ok).toBe(false);
    expect((await tools.call("write_model", { ...proposal, implementation: "simulate(){ Math.random() }" })).ok).toBe(false);
    const staged = await tools.call("write_model", proposal);
    if (!staged.ok) throw new Error(staged.error);
    const { revision } = staged.result as { revision: string };
    expect((await tools.call("install_model", { id, revision })).ok).toBe(false);
    expect(await tools.call("run_model", { id })).toMatchObject({ ok: true, result: { series: fixture.expected } });
    expect(await tools.call("test_model", { id })).toMatchObject({ ok: true, result: { passed: true } });
    expect((await tools.call("install_model", { id, revision: "wrong" })).ok).toBe(false);
    expect((await tools.call("install_model", { id, revision })).ok).toBe(true);
    expect(await readdir(join(root, "models"))).toEqual([id]);
  } finally { await rm(root, { recursive: true }); }
});

it("resets workflow between runs and denies implicit writes", async () => {
  const script = [
    { toolCalls: [{ name: "validate_model_spec", args: { spec } }] },
    { toolCalls: [{ name: "write_model", args: proposal }] }, { content: "done" },
  ];
  const agent = createModelBuilderAgent({ root: process.cwd(), provider: createMockProvider([...script, ...script]) });
  for (let i = 0; i < 2; i++) {
    const result = await agent.run(fixture.brief);
    expect(result.verified).toBe(false);
    expect(result.messages.at(-2)?.content).toContain("denied by policy");
  }
});
