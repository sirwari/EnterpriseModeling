import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import fixture from "../evals/backlog.json" with { type: "json" };
import { createModelBuilderAgent } from "../src/modules/model-builder/agent.ts";
import type { ModelResult } from "../src/models/types.ts";

// Live generation is opt-in. Never install code from this eval.
if (!process.argv.includes("--execute-proposal")) throw new Error("Pass --execute-proposal to grant temporary writes and restricted model/test execution");
const root = await mkdtemp(join(tmpdir(), "meridian-eval-"));
try {
  const agent = createModelBuilderAgent({ root, approve: ({ tool }) =>
    ["validate_model_spec", "write_model", "run_model", "test_model"].includes(tool) });
  let series: ModelResult["series"] = {};
  const result = await agent.run(fixture.brief, { onEvent(event) {
    if (event.type !== "tool_end") return;
    console.log(event.name, event.ok ? "ok" : event.error);
    if (event.name === "run_model" && event.ok) series = (event.result as ModelResult).series;
  } });
  console.log(result.stopped, result.modelId, result.usage);
  if (!result.verified || result.stopped !== "final" || !result.final?.trim() || result.modelId !== fixture.id ||
    !Object.entries(fixture.expected).every(([key, values]) => isDeepStrictEqual(series[key], values))) {
    throw new Error("builder regression: expected verified fixture outputs and a final summary");
  }
} finally { await rm(root, { recursive: true }); }
