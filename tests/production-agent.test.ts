import { describe, it, expect } from "vitest";
import { createProductionTools, createProductionAgent, productionSystemPrompt } from "../src/modules/production/agent.ts";
import { ToolRegistry } from "../src/harness/tools.ts";

describe("production module agent tools", () => {
  it("returns plant summary and station detail", async () => {
    const reg = new ToolRegistry({ tools: createProductionTools() });
    const s = await reg.call("plant_summary", {});
    expect(s.ok).toBe(true);
    if (s.ok) {
      const r = s.result as any;
      expect(r.lineA.goodUnits).toBeGreaterThan(20000);
      expect(r.lineB.completedUnits).toBeGreaterThan(50);
    }
    const d = await reg.call("station_detail", { line: "a", station: "coating" });
    expect(d.ok).toBe(true);
    if (d.ok) expect((d.result as any).id).toBe("coating");
    const bad = await reg.call("station_detail", { line: "a", station: "nope" });
    expect(bad.ok).toBe(false);
  });

  it("runs a scenario deterministically with baseline vs scenario", async () => {
    const reg = new ToolRegistry({ tools: createProductionTools() });
    const res = await reg.call("run_scenario", { line: "a", station: "coating", availability: 0.9 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const r = res.result as any;
      expect(r.scenario.goodUnits).toBeGreaterThan(r.baseline.goodUnits);
      expect(r.deltaGoodUnits).toBeGreaterThan(1000);
    }
  });

  it("system prompt requires tool-backed numbers", () => {
    expect(productionSystemPrompt).toMatch(/never invent/i);
  });
});
