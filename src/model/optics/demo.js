import { simulateFlowLine, simulateJobShop, GLASSES_LINE, MICROSCOPE_LINE } from "./simulator.js";

const a = simulateFlowLine(GLASSES_LINE, { minutes: 30 * 1440, seed: 7 });
const b = simulateJobShop(MICROSCOPE_LINE, { minutes: 30 * 1440, seed: 11 });

console.log("Line A —", GLASSES_LINE.name);
console.log("  good units/month:", a.goodUnits, "| per hour:", a.goodPerHour, "| yield:", (a.yield * 100).toFixed(1) + "%");
console.log("  bottleneck:", a.bottleneck, "| station OEE:", a.stations.map((s) => s.id + " " + (s.oee * 100).toFixed(1) + "%").join(", "));
console.log("Line B —", MICROSCOPE_LINE.name);
console.log("  completed:", b.completedUnits, "| per day:", b.completedPerDay, "| avg cycle (min):", b.avgCycleMin, "| OTD:", (b.onTimeDelivery * 100).toFixed(0) + "% | WIP:", b.wip);
console.log("  station utilization:", b.stations.map((s) => s.id + " " + (s.utilization * 100).toFixed(0) + "%").join(", "));
