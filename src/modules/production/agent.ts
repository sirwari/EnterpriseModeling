import { compareProduction } from "./scenario.ts";
import { ToolRegistry, defineTool } from "../../harness/tools.ts";
import { createDeepSeekProvider, type Provider } from "../../harness/provider.ts";
import { runAgent, type RunAgentOptions } from "../../harness/loop.ts";
import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE } from "../../model/optics/simulator.ts";

export const productionSystemPrompt = [
  "You are the Production module agent for Nordlicht Optik (fictional manufacturer, synthetic data).",
  "Lines: 'a' = Klarblick eyeglasses flow line (stations: molding, grinding, coating, edging, assembly, qc, packaging). 'b' = Lumina microscope workshop job shop (stations: optics, tube, stage, electronics, alignment, calibration).",
  "Rules: always use tools for numbers; never invent or estimate metrics yourself. When asked about a scenario, run_scenario and report before/after values with the delta. Answer concisely for an executive; mention assumptions and determinism when relevant.",
  "If a request needs a new model or dataflow beyond the available tools, say what model would be needed rather than making numbers up.",
].join("\n");

const MINUTES = 30 * 1440;

export function createProductionTools() {
  const summary = () => {
    const flow = simulateFlowLine(GLASSES_LINE, { minutes: MINUTES, seed: 7 });
    const shop = simulateJobShop(MICROSCOPE_LINE, { minutes: MINUTES, seed: 11 });
    return {
      period: "30 days",
      lineA: { name: GLASSES_LINE.name, goodUnits: flow.goodUnits, goodPerHour: flow.goodPerHour, yield: flow.yield, bottleneck: flow.bottleneck, avgOee: flow.stations.reduce((a, s) => a + s.oee, 0) / flow.stations.length },
      lineB: { name: MICROSCOPE_LINE.name, completedUnits: shop.completedUnits, avgCycleMin: shop.avgCycleMin, onTimeDelivery: shop.onTimeDelivery, wip: shop.wip, reworkOps: shop.reworkOps },
    };
  };

  return [
    defineTool({
      name: "plant_summary",
      description: "Return current 30-day KPIs for both production lines (Line A flow, Line B job shop).",
      parameters: { type: "object", properties: {}, additionalProperties: false },
      handler: () => summary(),
    }),
    defineTool({
      name: "station_detail",
      description: "Return detailed metrics for one station of one line. line 'a' = eyeglasses flow, 'b' = microscope job shop.",
      parameters: { type: "object", properties: { line: { type: "string", enum: ["a", "b"] }, station: { type: "string" } }, required: ["line", "station"], additionalProperties: false },
      handler: ({ line, station }: { line: "a" | "b"; station: string }) => {
        if (line === "a") {
          const r = simulateFlowLine(GLASSES_LINE, { minutes: MINUTES, seed: 7 });
          const s = r.stations.find((x) => x.id === station);
          if (!s) throw new Error("unknown station; valid: " + r.stations.map((x) => x.id).join(", "));
          return s;
        }
        const r = simulateJobShop(MICROSCOPE_LINE, { minutes: MINUTES, seed: 11 });
        const s = r.stations.find((x) => x.id === station);
        if (!s) throw new Error("unknown station; valid: " + r.stations.map((x) => x.id).join(", "));
        return s;
      },
    }),
    defineTool({
      name: "run_scenario",
      description: "Run a what-if scenario. For line 'a' set station availability (0-1); for line 'b' set station servers (integer >=1). Returns baseline, scenario and delta.",
      parameters: {
        type: "object",
        properties: { line: { type: "string", enum: ["a", "b"] }, station: { type: "string" }, availability: { type: "number", minimum: 0, maximum: 1 }, servers: { type: "integer", minimum: 1, maximum: 10 } },
        required: ["line", "station"],
        additionalProperties: false,
      },
      handler: compareProduction,
    }),
  ];
}

export function createProductionAgent(provider: Provider = createDeepSeekProvider()) {
  const registry = new ToolRegistry({ tools: createProductionTools() });
  return {
    registry,
    async run(message: string, opts: Pick<RunAgentOptions, "onEvent" | "maxSteps" | "history" | "signal"> = {}) {
      return runAgent({ provider, registry, system: productionSystemPrompt, user: message, maxSteps: opts.maxSteps ?? 8, onEvent: opts.onEvent, history: opts.history, signal: opts.signal });
    },
  };
}
