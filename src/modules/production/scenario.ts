import { GLASSES_LINE, MICROSCOPE_LINE, simulateFlowLine, simulateJobShop } from "../../model/optics/simulator.ts";

export type Scenario =
  | { line: "a"; station: string; availability: number; servers?: never }
  | { line: "b"; station: string; servers: number; availability?: never };

export function flowScenario({ station, availability, servers }: Omit<Extract<Scenario, { line: "a" }>, "line">) {
  if (servers !== undefined || !(availability >= 0 && availability <= 1)) throw new Error("line a requires only availability (0–1)");
  if (!GLASSES_LINE.stations.some(s => s.id === station)) throw new Error("unknown flow station");
  return simulateFlowLine({ ...GLASSES_LINE, stations: GLASSES_LINE.stations.map(s => s.id === station ? { ...s, availability } : s) });
}

export function shopScenario({ station, servers, availability }: Omit<Extract<Scenario, { line: "b" }>, "line">) {
  if (availability !== undefined || !Number.isInteger(servers) || servers < 1 || servers > 10) throw new Error("line b requires only servers (1–10)");
  if (!MICROSCOPE_LINE.stations.some(s => s.id === station)) throw new Error("unknown workshop station");
  return simulateJobShop({ ...MICROSCOPE_LINE, stations: MICROSCOPE_LINE.stations.map(s => s.id === station ? { ...s, servers } : s) });
}

export function compareProduction(input: Scenario) {
  if (input.line === "a") {
    const summarize = ({ goodUnits, yield: yieldRatio, bottleneck }: ReturnType<typeof simulateFlowLine>) =>
      ({ goodUnits, yield: yieldRatio, bottleneck });
    const scenario = summarize(flowScenario(input));
    const baseline = summarize(simulateFlowLine());
    return { baseline, scenario, deltaGoodUnits: scenario.goodUnits - baseline.goodUnits,
      assumption: "availability " + input.station + " = " + input.availability };
  }
  const summarize = (r: ReturnType<typeof simulateJobShop>) => ({
    completedUnits: r.completedUnits, avgCycleMin: r.avgCycleMin, onTimeDelivery: r.onTimeDelivery,
    wip: r.wip, arrived: r.arrived, queues: Object.fromEntries(r.stations.map(s => [s.id, s.queueAvg])),
  });
  const scenario = summarize(shopScenario(input));
  const baseline = summarize(simulateJobShop());
  return { baseline, scenario, deltaUnits: scenario.completedUnits - baseline.completedUnits,
    deltaCycleMin: scenario.avgCycleMin - baseline.avgCycleMin,
    assumption: "servers at " + input.station + " = " + input.servers };
}
