import { ToolRegistry } from "../../harness/tools.ts";
import { createDeepSeekProvider, type Provider } from "../../harness/provider.ts";
import { runAgent, type AgentEvent } from "../../harness/loop.ts";
import { createModelBuilderTools } from "../../model-builder/tools.ts";

export const modelBuilderSystemPrompt = [
  "You are the Model Builder agent for the Enterprise Modeling Suite. You create NEW deterministic simulators for arbitrary enterprise dataflows from a brief (text, diagram description or table) — not only production lines.",
  "Workflow (always in this order):",
  "1. Design the model spec (model/1) with EXACTLY this shape and field names: {\"schema\":\"model/1\",\"id\":\"kebab-id\",\"version\":\"1.0.0\",\"title\":\"...\",\"description\":\"...\",\"domain\":\"...\",\"timeBase\":\"month\",\"horizon\":24,\"params\":[{\"name\":\"p\",\"type\":\"number\",\"unit\":\"...\",\"default\":0,\"min\":0,\"max\":1,\"description\":\"...\"}],\"outputs\":[{\"id\":\"x\",\"unit\":\"...\"}],\"invariants\":[{\"id\":\"i\",\"description\":\"...\"}]}. All IDs match /^[a-z][a-z0-9-]{1,47}$/. Call validate_model_spec ONCE.",
  "   If validate_model_spec returns valid=true you MUST immediately call write_model next — never call validate_model_spec again for the same model.",
  "2. Call write_model with id (kebab-case), spec, implementation and test.",
  "   implementation: TypeScript ESM exporting a Model object with spec and simulate(params, opts) => { series: Record<string, number[]>, summary: Record<string, number|string> }. Import types ONLY with \"import type { Model } from '../../src/models/types.ts'\". Pure, deterministic, seeded RNG if stochastic; no Math.random/Date.now/network/IO in simulate; every constant is a parameter with a default.",
  "   test: node:test suite asserting invariants (conservation/bounds/roll-forward), determinism (same params twice deepEqual), and at least one directional behaviour check.",
  "3. Call run_model and test_model ONCE each. If validation/tests fail, fix with write_model, then re-run only the failing check.",
  "4. When tests pass, summarise: model id, key equations, parameters, outputs, invariant results. Be concise.",
  "Never compute model results in prose; always run the model.",
].join("\n");

export function createModelBuilderAgent({ root, provider = createDeepSeekProvider() }: { root: string; provider?: Provider }) {
  let validated = false;
  const tools = createModelBuilderTools({ root }).map((t) => {
    if (t.name !== "validate_model_spec") return t;
    return {
      ...t,
      handler: async (args: any, ctx: any) => {
        if (validated) throw new Error("validate_model_spec is disabled: the spec is already valid. Call write_model now.");
        const r: any = await t.handler(args, ctx);
        if (r?.valid) validated = true;
        return r;
      },
    } as typeof t;
  });
  const registry = new ToolRegistry({
    tools,
    approve: async ({ risk }) => risk === "read" || risk === "write" || risk === "execute",
  });
  // Once the spec validates, hide the validate tool so the model must proceed to write_model.
  const baseToOpenAI = registry.toOpenAI.bind(registry);
  registry.toOpenAI = () => baseToOpenAI().filter((t) => !(validated && t.function.name === "validate_model_spec"));
  return {
    registry,
    async run(brief: string, opts: { onEvent?: (e: AgentEvent) => void; maxSteps?: number } = {}) {
      return runAgent({ provider, registry, system: modelBuilderSystemPrompt, user: brief, maxSteps: opts.maxSteps ?? 14, onEvent: opts.onEvent });
    },
  };
}
