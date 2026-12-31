import type { Model } from "./types.ts";
import { validateModelSpec, runChecked } from "./types.ts";
import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE } from "../model/optics/simulator.ts";
import { cashCycleModel } from "../../models/cash-cycle/model.ts";

export class ModelRegistry {
  private models = new Map<string, Model[]>();

  register(model: Model): this {
    const errors = validateModelSpec(model.spec);
    if (errors.length) throw new Error("invalid model spec: " + errors.join("; "));
    if (typeof model.simulate !== "function") throw new Error("model must implement simulate()");
    const list = this.models.get(model.spec.id) ?? [];
    if (list.some((m) => m.spec.version === model.spec.version)) throw new Error("duplicate model " + model.spec.id + "@" + model.spec.version);
    list.push({ spec: model.spec, simulate: (params, opts) => runChecked(model, params, opts) });
    this.models.set(model.spec.id, list);
    return this;
  }

  get(id: string, version?: string): Model | undefined {
    const list = this.models.get(id);
    if (!list?.length) return undefined;
    return version ? list.find((m) => m.spec.version === version) : list[list.length - 1];
  }

  list(): Model[] {
    return [...this.models.values()].flat();
  }

  ids(): string[] { return [...this.models.keys()]; }
}

export function createDefaultRegistry(): ModelRegistry {
  const registry = new ModelRegistry();
  registry.register(opticsFlowModel());
  registry.register(opticsShopModel());
  registry.register(cashCycleModel);
  return registry;
}

function opticsFlowModel(): Model {
  return {
    spec: {
      schema: "model/1", id: "optics-flow", version: "1.0.0",
      title: "Klarblick eyeglasses flow line",
      description: "Deterministic discrete-time flow line for the Nordlicht Optik eyeglasses line: 7 serial stations, buffers, failures, scrap at QC.",
      domain: "production", timeBase: "minute", horizon: 43200, seriesAxis: "station",
      params: [
        { name: "minutes", type: "integer", min: 1, max: 100000, default: 43200, unit: "min", description: "Simulation horizon" },
        { name: "seed", type: "integer", unit: "seed", default: 7, description: "PRNG seed" },
      ],
      outputs: [
        { id: "goodUnits", unit: "units" }, { id: "goodPerHour", unit: "units/h" }, { id: "yield", unit: "ratio" }, { id: "oee", unit: "ratio" },
      ],
      invariants: [
        { id: "oee-bounds", description: "every station OEE in [0,1]" },
        { id: "yield-bounds", description: "yield in (0,1]" },
      ],
    },
    simulate(params, opts) {
      const minutes = Number(opts?.steps ?? params.minutes ?? 43200);
      const seed = Number(opts?.seed ?? params.seed ?? 7);
      const r = simulateFlowLine(GLASSES_LINE, { minutes, seed });
      return {
        series: { stationOee: r.stations.map((s) => s.oee) },
        summary: { goodUnits: r.goodUnits, goodPerHour: r.goodPerHour, yield: r.yield, oee: r.stations.reduce((a, s) => a + s.oee, 0) / r.stations.length, bottleneck: r.bottleneck },
      };
    },
  };
}

function opticsShopModel(): Model {
  return {
    spec: {
      schema: "model/1", id: "optics-jobshop", version: "1.0.0",
      title: "Lumina microscope workshop",
      description: "Deterministic discrete-event job shop for the Nordlicht Optik microscope workshop: 6 stations, queues, rework loops, shifts.",
      domain: "production", timeBase: "minute", horizon: 43200, seriesAxis: "station",
      params: [
        { name: "minutes", type: "integer", min: 1, max: 100000, default: 43200, unit: "min" },
        { name: "seed", type: "integer", unit: "seed", default: 11 },
      ],
      outputs: [
        { id: "meanUtilization", unit: "ratio" }, { id: "completedUnits", unit: "orders" }, { id: "avgCycleMin", unit: "min" }, { id: "onTimeDelivery", unit: "ratio" }, { id: "wip", unit: "orders" },
      ],
      invariants: [
        { id: "utilization-bounds", description: "station utilization in [0,1]" },
        { id: "otd-bounds", description: "on-time delivery in [0,1]" },
      ],
    },
    simulate(params, opts) {
      const minutes = Number(opts?.steps ?? params.minutes ?? 43200);
      const seed = Number(opts?.seed ?? params.seed ?? 11);
      const r = simulateJobShop(MICROSCOPE_LINE, { minutes, seed });
      return {
        series: { stationUtilization: r.stations.map((s) => s.utilization) },
        summary: { meanUtilization: r.stations.reduce((sum, s) => sum + s.utilization, 0) / r.stations.length, completedUnits: r.completedUnits, avgCycleMin: r.avgCycleMin, onTimeDelivery: r.onTimeDelivery, wip: r.wip },
      };
    },
  };
}
