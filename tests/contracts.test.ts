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
export const model = { spec, simulate({opening, arrivals, capacity}: Record<string, number>, {steps}: {steps: number}) {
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

it("verifies the scripted brief and keeps promotion outside the agent", async () => {
  const root = await mkdtemp(join(tmpdir(), "review-"));
  try {
    const provider = createMockProvider([
      { toolCalls: [{ name: "validate_model_spec", args: { spec } }] },
      { toolCalls: [{ name: "write_model", args: proposal }] },
      { toolCalls: [{ name: "run_model", args: { id: spec.id } }, { name: "test_model", args: { id: spec.id } }] },
      { content: "ready for review" },
    ]);
    const result = await createModelBuilderAgent({ root, provider, approve: () => true }).run(fixture.brief);
    expect(result.verified).toBe(true);
    expect(await result.review(() => false)).toMatchObject({ ok: false });
    expect(await result.review(({ tool, args }) => tool === "install_model" &&
      (args as { revision: string }).revision === result.proposal?.revision)).toMatchObject({ ok: true });
    expect(await readdir(join(root, "models"))).toEqual([fixture.id]);
  } finally { await rm(root, { recursive: true }); }
});

it("blocks non-typechecking proposals and failed suites even after a successful run", async () => {
  const root = await mkdtemp(join(tmpdir(), "gate-"));
  try {
    const registry = new ToolRegistry({ tools: createModelBuilderTools({ root }), approve: () => true });
    const id = spec.id;
    for (const suffix of ['\nconst bad: string = 1;', '\ntest("failure", () => assert.fail());']) {
      const staged = await registry.call("write_model", { ...proposal, test: proposal.test + suffix });
      if (!staged.ok) throw new Error(staged.error);
      expect((await registry.call("run_model", { id })).ok).toBe(true);
      const check = await registry.call("test_model", { id });
      if (suffix.includes("const bad")) expect(check).toMatchObject({ ok: false, error: expect.stringContaining("typecheck") });
      else expect(check).toMatchObject({ ok: true, result: { passed: false } });
      const { revision } = staged.result as { revision: string };
      expect((await registry.call("install_model", { id, revision })).ok).toBe(false);
    }
  } finally { await rm(root, { recursive: true }); }
});
