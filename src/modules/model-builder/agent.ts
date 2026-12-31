import { isDeepStrictEqual } from "node:util";
import { ToolRegistry, type ApproveFn } from "../../harness/tools.ts";
import { createDeepSeekProvider, type Provider } from "../../harness/provider.ts";
import { runAgent, type RunAgentOptions } from "../../harness/loop.ts";
import { createModelBuilderTools } from "../../model-builder/tools.ts";

export const modelBuilderSystemPrompt = [
  "You are the Model Builder agent for the Enterprise Modeling Suite. You create NEW deterministic simulators for arbitrary enterprise dataflows from a brief (text, diagram description or table) — not only production lines.",
  "Workflow (always in this order):",
  "1. Design the model spec (model/1) with EXACTLY this shape and field names: {\"schema\":\"model/1\",\"id\":\"kebab-id\",\"version\":\"1.0.0\",\"title\":\"...\",\"description\":\"...\",\"domain\":\"...\",\"timeBase\":\"month\",\"horizon\":24,\"params\":[{\"name\":\"p\",\"type\":\"number\",\"unit\":\"...\",\"default\":0,\"min\":0,\"max\":1,\"description\":\"...\"}],\"outputs\":[{\"id\":\"x\",\"unit\":\"...\"}],\"invariants\":[{\"id\":\"i\",\"description\":\"...\"}]}. Model IDs match /^[a-z][a-z0-9-]{1,47}$/. Call validate_model_spec ONCE.",
  "   If validate_model_spec returns valid=true you MUST immediately call write_model next — never call validate_model_spec again for the same model.",
  "2. Call write_model with id (kebab-case), spec, implementation and test.",
  "   implementation: TypeScript ESM exporting a Model object with spec and simulate(params, opts) => { series: Record<string, number[]>, summary: Record<string, number|string> }. Use self-contained strict TypeScript types. Pure, deterministic, seeded RNG if stochastic; no Math.random/Date.now/network/IO in simulate; every constant is a parameter with a default.",
  "   Use import spec from './spec.json' with { type: 'json' } and export const model. Declare units for every numeric parameter and output. Default opts.steps to spec.horizon. Use only erasable TypeScript.",
  "   test: node:test suite asserting invariants (conservation/bounds/roll-forward), determinism (same params twice deepEqual), and at least one directional behaviour check.",
  "3. Call run_model with only id, then test_model. If validation/tests fail, fix with write_model, then re-run both checks.",
  "4. When tests pass, leave the proposal staged for review. Summarise: model id, key equations, parameters, outputs, invariant results. Be concise.",
  "Never compute model results in prose; always run the model.",
].join("\n");

interface BuilderOptions { root: string; provider?: Provider; approve?: ApproveFn }

export function createModelBuilderAgent({ root, provider = createDeepSeekProvider(), approve }: BuilderOptions) {
  return {
    async run(brief: string, opts: Pick<RunAgentOptions, "onEvent" | "maxSteps" | "signal"> = {}) {
      let validated: unknown;
      let staged: { id: string; revision: string; dir: string } | undefined;
      let ran = false;
      let passed = false;
      const all = createModelBuilderTools({ root });
      const tools = all.filter(t => t.name !== "install_model").map(tool => ({
        ...tool,
        available: () => tool.name === "validate_model_spec" ? !validated
          : tool.name === "write_model" ? !!validated : !!staged,
        async handler(args: Record<string, unknown>, ctx: Parameters<typeof tool.handler>[1]) {
          if (tool.name === "write_model" && !isDeepStrictEqual(args.spec, validated)) throw new Error("use the validated spec");
          if (tool.risk === "execute" && args.id !== staged?.id) throw new Error("run only the staged model");
          if (tool.name === "write_model") { ran = false; passed = false; staged = undefined; }
          if (tool.name === "run_model") ran = false;
          if (tool.name === "test_model") passed = false;
          const result = await tool.handler(args, ctx);
          if (tool.name === "validate_model_spec" && result.valid) validated = args.spec;
          if (tool.name === "write_model") staged = result;
          if (tool.name === "run_model") ran = Object.keys(args).length === 1;
          if (tool.name === "test_model") passed = result.passed;
          return result;
        },
      }));
      const registry = new ToolRegistry({ tools, approve });
      const result = await runAgent({ provider, registry, system: modelBuilderSystemPrompt,
        user: brief, maxSteps: opts.maxSteps ?? 14, onEvent: opts.onEvent, signal: opts.signal });
      const verified = !!staged && ran && passed;
      // Preserve the proposal state for a reviewer. Never publish this tool to the provider.
      const review = (approval: ApproveFn) => {
        if (!verified || !staged || result.stopped !== "final") throw new Error("no completed verified proposal");
        const installer = new ToolRegistry({ tools: all.filter(t => t.name === "install_model"), approve: approval });
        return installer.call("install_model", { id: staged.id, revision: staged.revision });
      };
      return { ...result, verified, modelId: staged?.id, proposal: staged && { ...staged }, review };
    },
  };
}
