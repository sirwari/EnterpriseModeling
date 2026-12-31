// Live eval: agent builds a brand-new deterministic simulator from a brief.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createModelBuilderAgent } from "../src/modules/model-builder/agent.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brief = process.argv[2] ?? "Build a deterministic monthly sales-funnel simulator for a B2B SaaS company: leads, qualified leads, opportunities, won deals, with stage conversion rates and average deal size as parameters. Output series for pipeline and bookings, plus summary (total bookings, win rate). Add invariants (all non-negative, conversion bounds) and tests.";

const agent = createModelBuilderAgent({ root });
const t0 = Date.now();
const r = await agent.run(brief, {
  onEvent: (e) => {
    if (e.type === "tool_start") console.log("[tool]", e.name, e.args.slice(0, 140));
    if (e.type === "tool_end") console.log("  ->", e.ok ? "ok " + JSON.stringify(e.name === "validate_model_spec" ? (e.result as any) : { ok: true }).slice(0, 300) : "ERROR: " + e.error?.slice(0, 200));
    if (e.type === "step") console.log("[step]", e.step);
  },
});
console.log("\n--- final ---\n" + (r.final ?? "(none)"));
console.log(JSON.stringify({ steps: r.steps, stopped: r.stopped, usage: r.usage, seconds: Math.round((Date.now() - t0) / 1000) }));
