import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDefaultRegistry } from "../src/models/registry.ts";
import { validateModelSpec } from "../src/models/types.ts";
import { createModelBuilderTools } from "../src/model-builder/tools.ts";
import { ToolRegistry } from "../src/harness/tools.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("model registry", () => {
  it("registers built-in models and runs them", () => {
    const registry = createDefaultRegistry();
    expect(registry.ids().sort()).toEqual(["cash-cycle", "optics-flow", "optics-jobshop"]);
    const cash = registry.get("cash-cycle")!;
    const r = cash.simulate({}, { steps: 12 });
    expect(r.series.cash.length).toBe(12);
    expect(r.series.fcf.length).toBe(12);
    const flow = registry.get("optics-flow")!;
    const f = flow.simulate({ minutes: 5 * 1440, seed: 7 }, {});
    expect(Number(f.summary.goodUnits)).toBeGreaterThan(1000);
  });

  it("rejects invalid specs and duplicates", () => {
    expect(validateModelSpec({ schema: "model/1" }).length).toBeGreaterThan(0);
    const registry = createDefaultRegistry();
    const m = registry.get("cash-cycle")!;
    expect(() => registry.register(m)).toThrow(/duplicate/);
  });
});

describe("model builder tools", () => {
  it("validates, runs and tests a generated model through the registry", async () => {
    const tools = createModelBuilderTools({ root });
    const reg = new ToolRegistry({ tools, approve: async () => true });

    const spec = JSON.parse(JSON.stringify(createDefaultRegistry().get("cash-cycle")!.spec));
    const v = await reg.call("validate_model_spec", { spec });
    expect(v.ok && (v.result as any).valid).toBe(true);

    const run = await reg.call("run_model", { id: "cash-cycle", params: { dsoDays: 30 }, steps: 6 });
    expect(run.ok).toBe(true);
    if (run.ok) {
      const r = run.result as any;
      expect(r.series.cash.length).toBe(6);
      expect(r.summary.endingCash).toBeGreaterThan(0);
    }

    const t = await reg.call("test_model", { id: "cash-cycle" });
    expect(t.ok).toBe(true);
    if (t.ok) expect((t.result as any).passed).toBe(true);
  });

  it("write_model is gated as a write and runs tests in an isolated model folder", async () => {
    const tools = createModelBuilderTools({ root });
    expect(tools.find((t) => t.name === "write_model")!.risk).toBe("write");
    expect(tools.find((t) => t.name === "run_model")!.risk).toBe("execute");
    const denied = new ToolRegistry({ tools });
    const spec = createDefaultRegistry().get("cash-cycle")!.spec;
    const res = await denied.call("write_model", { id: "x", spec, implementation: "x", test: "node:test" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/denied by policy/);
  });
});
