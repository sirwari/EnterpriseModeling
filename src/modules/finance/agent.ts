import { defineTool, ToolRegistry } from "../../harness/tools.ts";
import { createDeepSeekProvider } from "../../harness/provider.ts";
import { runAgent, type RunAgentOptions } from "../../harness/loop.ts";
import { metrics } from "../../core/metrics.ts";
import { compareCash } from "./scenario.ts";

export function createFinanceAgent(provider = createDeepSeekProvider()) {
  const contracts = metrics.filter(m => m.scope === "finance").map(({ read, ...contract }) => contract);
  const registry = new ToolRegistry({ tools: [
    defineTool({ name: "finance_contracts", description: "Read synthetic targets, definitions and sources.", handler: () => contracts }),
    defineTool({
      name: "cash_scenario", description: "Compare ending cash and cumulative flows to baseline. Omit overrides for baseline.",
      parameters: { type: "object", additionalProperties: false, properties: {
        dsoDays: { type: "number", minimum: 0, maximum: 180 }, growthRate: { type: "number", minimum: -0.5, maximum: 0.5 },
      } },
      handler: compareCash,
    }),
  ] });
  return {
    registry,
    run(message: string, opts: Pick<RunAgentOptions, "onEvent" | "history" | "signal"> = {}) {
      return runAgent({ provider, registry, system: "Finance analyst for a synthetic stand-alone cash cycle. Use tools for every number. Growth is monthly as a fraction. State assumptions and distinguish final month from cumulative amounts. No manufacturing linkage.",
        user: message, maxSteps: 8, ...opts });
    },
  };
}
