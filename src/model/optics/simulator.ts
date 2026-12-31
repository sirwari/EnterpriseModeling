// Discrete-time factory simulator for the Nordlicht Optik demo.
// Line A: flow line (eyeglasses mass production). Line B: job shop (microscope workshop).
// Deterministic for a given seed. All durations are in minutes.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rng: () => number): number {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface FlowStationConfig {
  id: string; name: string; capacityPerHour: number; availability: number; repairMin: number; scrapRate: number;
}
export interface FlowLineConfig {
  id: string; company: string; name: string; kind: "flow"; bufferCapacity: number; initialBuffer: number; stations: FlowStationConfig[];
}
export interface JobShopStationConfig {
  id: string; name: string; servers: number; serviceMin: { mean: number; cv: number };
}
export interface JobShopRoute { id: string; share: number; steps: string[]; reworkFrom: number; reworkTo: number; reworkProbability: number; }
export interface JobShopLineConfig {
  id: string; company: string; name: string; kind: "jobshop"; shiftMinutes: number; shiftStart: number; dueMinutes: number; arrivalPerHour: number;
  minServiceMinutes: number; dueSpread: number; maxReworks: number;
  stations: JobShopStationConfig[]; routes: JobShopRoute[];
}

export const GLASSES_LINE: FlowLineConfig = {
  id: "line-a", company: "Nordlicht Optik", name: "Klarblick eyeglasses", kind: "flow",
  bufferCapacity: 120, initialBuffer: 30,
  stations: [
    { id: "molding", name: "Frame molding", capacityPerHour: 96, availability: 0.95, repairMin: 20, scrapRate: 0 },
    { id: "grinding", name: "Lens grinding", capacityPerHour: 88, availability: 0.93, repairMin: 25, scrapRate: 0 },
    { id: "coating", name: "Coating", capacityPerHour: 84, availability: 0.86, repairMin: 30, scrapRate: 0 },
    { id: "edging", name: "Edging", capacityPerHour: 92, availability: 0.94, repairMin: 18, scrapRate: 0 },
    { id: "assembly", name: "Frame assembly", capacityPerHour: 90, availability: 0.95, repairMin: 15, scrapRate: 0 },
    { id: "qc", name: "QC inspection", capacityPerHour: 95, availability: 0.96, repairMin: 12, scrapRate: 0.022 },
    { id: "packaging", name: "Packaging", capacityPerHour: 100, availability: 0.97, repairMin: 10, scrapRate: 0 },
  ],
};

export const MICROSCOPE_LINE: JobShopLineConfig = {
  id: "line-b", company: "Nordlicht Optik", name: "Lumina microscopes", kind: "jobshop",
  minServiceMinutes: 5, dueSpread: 0.15, maxReworks: 10,
  shiftMinutes: 480, shiftStart: 360, dueMinutes: 14 * 1440, arrivalPerHour: 0.4,
  stations: [
    { id: "optics", name: "Optics bench", servers: 2, serviceMin: { mean: 95, cv: 0.22 } },
    { id: "tube", name: "Tube machining", servers: 1, serviceMin: { mean: 70, cv: 0.18 } },
    { id: "stage", name: "Stage assembly", servers: 2, serviceMin: { mean: 85, cv: 0.25 } },
    { id: "electronics", name: "Electronics", servers: 1, serviceMin: { mean: 60, cv: 0.2 } },
    { id: "alignment", name: "Final alignment", servers: 2, serviceMin: { mean: 115, cv: 0.3 } },
    { id: "calibration", name: "Calibration and QC", servers: 1, serviceMin: { mean: 55, cv: 0.15 } },
  ],
  routes: [
    { id: "compact", share: 0.55, steps: ["optics", "tube", "stage", "electronics", "alignment", "calibration"], reworkFrom: 5, reworkTo: 4, reworkProbability: 0.16 },
    { id: "research", share: 0.45, steps: ["optics", "stage", "electronics", "alignment", "calibration"], reworkFrom: 4, reworkTo: 3, reworkProbability: 0.22 },
  ],
};

export interface FlowStationResult {
  id: string; name: string; availability: number; performance: number; quality: number; oee: number;
  units: number; scrap: number; good: number; runMin: number; downMin: number; blockedMin: number; starvedMin: number;
}
export interface FlowLineResult {
  lineId: string; kind: "flow"; minutes: number; seed: number; goodUnits: number; goodPerHour: number; yield: number;
  wip: number; bottleneck: string; stations: FlowStationResult[];
}
export interface JobShopStationResult { id: string; name: string; utilization: number; busyMin: number; queueAvg: number; completed: number; servers: number; queueHistory: number[]; active: number; }
export interface JobShopResult {
  lineId: string; kind: "jobshop"; minutes: number; seed: number; completedUnits: number; completedPerDay: number; arrived: number;
  avgCycleMin: number; onTimeDelivery: number; reworkOps: number; wip: number; stations: JobShopStationResult[];
}

function checkRun(minutes: number, seed: number) {
  if (!Number.isSafeInteger(minutes) || minutes <= 0 || !Number.isSafeInteger(seed)) throw new Error("invalid minutes or seed");
}

const probability = (value: number) => value >= 0 && value <= 1;

export function simulateFlowLine(line: FlowLineConfig = GLASSES_LINE, { minutes = 30 * 1440, seed = 7 }: { minutes?: number; seed?: number } = {}): FlowLineResult {
  checkRun(minutes, seed);
  const rng = mulberry32(seed);
  if (!Number.isSafeInteger(line.bufferCapacity) || line.bufferCapacity < 1 ||
    !Number.isSafeInteger(line.initialBuffer) || line.initialBuffer < 0 || line.initialBuffer > line.bufferCapacity ||
    new Set(line.stations.map(s => s.id)).size !== line.stations.length) throw new Error("invalid flow configuration");
  if (!line.stations.length || line.stations.some(s => !probability(s.availability) || !probability(s.scrapRate) ||
    !Number.isFinite(s.capacityPerHour) || s.capacityPerHour <= 0 || !Number.isInteger(s.repairMin) || s.repairMin < 1)) {
    throw new Error("invalid flow station");
  }
  const stations = line.stations.map((s) => ({
    ...s,
    capPerMin: s.capacityPerHour / 60,
    remainingDown: 0,
    acc: 0,
    stats: { run: 0, down: 0, blocked: 0, starved: 0, units: 0, scrap: 0, good: 0 },
  }));
  const buffers: number[] = Array(Math.max(0, stations.length - 1)).fill(line.initialBuffer ?? 0);
  let good = 0;

  for (let t = 0; t < minutes; t++) {
    for (const st of stations) {
      if (st.availability === 0) st.remainingDown = 1;
      else if (st.remainingDown > 0) st.remainingDown--;
      else {
        const mtbf = (st.availability / Math.max(1e-6, 1 - st.availability)) * st.repairMin;
        if (rng() < (st.availability === 1 ? 0 : 1 / mtbf)) st.remainingDown = st.repairMin;
      }
    }
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      if (st.remainingDown > 0) { st.stats.down++; continue; }
      const upstreamHas = i === 0 || buffers[i - 1] > 0;
      const downstreamSpace = i === stations.length - 1 || buffers[i] < line.bufferCapacity;
      if (!upstreamHas) { st.stats.starved++; continue; }
      if (!downstreamSpace) { st.stats.blocked++; continue; }
      st.stats.run++;
      st.acc += st.capPerMin;
      while (st.acc >= 1) {
        if (i > 0 && buffers[i - 1] <= 0) break;
        if (i < stations.length - 1 && buffers[i] >= line.bufferCapacity) break;
        st.acc -= 1;
        if (i > 0) buffers[i - 1]--;
        st.stats.units++;
        if (st.scrapRate > 0 && rng() < st.scrapRate) {
          st.stats.scrap++;
        } else if (i === stations.length - 1) {
          st.stats.good++; good++;
        } else {
          buffers[i]++;
        }
      }
    }
  }

  const out: FlowStationResult[] = stations.map((st) => {
    const measured = st.stats.run + st.stats.down;
    const availability = measured ? st.stats.run / measured : 0;
    const performance = st.stats.run ? Math.min(1, st.stats.units / (st.capPerMin * st.stats.run)) : 0;
    const quality = st.stats.units ? (st.stats.units - st.stats.scrap) / st.stats.units : 1;
    return {
      id: st.id, name: st.name, availability, performance, quality,
      oee: availability * performance * quality,
      units: st.stats.units, scrap: st.stats.scrap, good: st.stats.units - st.stats.scrap,
      runMin: st.stats.run, downMin: st.stats.down, blockedMin: st.stats.blocked, starvedMin: st.stats.starved,
    };
  });

  const bottleneck = out.reduce((a, b) => (b.oee * b.units < a.oee * a.units ? b : a));
  const yieldRatio = out.reduce((ratio, s) => ratio * s.quality, 1);
  return {
    lineId: line.id, kind: "flow", minutes, seed,
    goodUnits: good,
    goodPerHour: Math.round((good / (minutes / 60)) * 100) / 100,
    yield: yieldRatio,
    wip: buffers.reduce((a, b) => a + b, 0),
    bottleneck: bottleneck.id,
    stations: out,
  };
}

export function simulateJobShop(line: JobShopLineConfig = MICROSCOPE_LINE, { minutes = 30 * 1440, seed = 11 }: { minutes?: number; seed?: number } = {}): JobShopResult {
  checkRun(minutes, seed);
  const rng = mulberry32(seed);

  interface Operation { station: string; duration: number; rework: boolean }
  interface Job { id: string; plan: Operation[]; stepIndex: number; arrivedAt: number; dueAt: number; completedAt?: number }
  interface ActiveEntry { job: Job; remaining: number; }

  const stations = line.stations.map((s) => ({
    ...s, queue: [] as Job[], active: new Map<string, ActiveEntry>(),
    queueHistory: [] as number[], busyMinutes: 0, openMinutes: 0, queueSample: 0, completed: 0,
  }));
  const stationById = new Map(stations.map((s) => [s.id, s]));
  const routes = line.routes;
  const jobs: Job[] = [];
  let reworkOps = 0;
  const completed: Job[] = [];
  const sampleService = (st: typeof stations[number]) => Math.max(line.minServiceMinutes, Math.round(st.serviceMin.mean * (1 + st.serviceMin.cv * gauss(rng))));
  const day = 1440;
  const inShift = (t: number) => { const m = t % day; return m >= line.shiftStart && m < line.shiftStart + line.shiftMinutes; };
  const pickRoute = (): JobShopRoute => {
    let x = rng();
    for (const r of routes) { if (x < r.share) return r; x -= r.share; }
    return routes[routes.length - 1];
  };
  if (stationById.size !== stations.length || !stations.length || !routes.length ||
    !Number.isInteger(line.shiftStart) || line.shiftStart < 0 || !Number.isInteger(line.shiftMinutes) ||
    line.shiftMinutes <= 0 || line.shiftStart + line.shiftMinutes > day ||
    !Number.isInteger(line.minServiceMinutes) || line.minServiceMinutes <= 0 ||
    !Number.isFinite(line.dueMinutes) || line.dueMinutes < 0 ||
    !Number.isSafeInteger(line.maxReworks) || line.maxReworks < 0 || !probability(line.dueSpread) ||
    !probability(line.arrivalPerHour / 60) || Math.abs(routes.reduce((n, r) => n + r.share, 0) - 1) > 1e-9 ||
    stations.some(s => !Number.isInteger(s.servers) || s.servers < 1 ||
      !Number.isFinite(s.serviceMin.mean) || s.serviceMin.mean <= 0 ||
      !Number.isFinite(s.serviceMin.cv) || s.serviceMin.cv < 0) ||
    routes.some(r => !probability(r.share) || !probability(r.reworkProbability) ||
      !r.steps[r.reworkFrom] || !r.steps[r.reworkTo] || r.reworkTo > r.reworkFrom ||
      r.steps.some(step => !stationById.has(step)))) throw new Error("invalid workshop configuration");

  const enqueue = (job: Job) => stationById.get(job.plan[job.stepIndex].station)!.queue.push(job);
  // Draw a fixed workload before dispatch so capacity comparisons share the same orders.
  for (let t = 0; t < minutes; t++) {
    if (rng() >= line.arrivalPerHour / 60) continue;
    const route = pickRoute();
    const dueAt = t + Math.round(line.dueMinutes * (1 + line.dueSpread * (2 * rng() - 1)));
    const plan: Operation[] = [];
    let repeats = 0;
    for (let i = 0; i < route.steps.length;) {
      const station = route.steps[i];
      const duration = sampleService(stationById.get(station)!);
      const rework = i === route.reworkFrom && repeats < line.maxReworks && rng() < route.reworkProbability;
      if (rework) repeats++;
      plan.push({ station, duration, rework });
      i = rework ? route.reworkTo : i + 1;
    }
    jobs.push({ id: "MO-" + (jobs.length + 1), plan, stepIndex: 0, arrivedAt: t, dueAt });
  }
  let next = 0;
  for (let t = 0; t < minutes; t++) {
    if (jobs[next]?.arrivedAt === t) enqueue(jobs[next++]);
    const shiftNow = inShift(t);
    if (shiftNow) {
      for (const st of stations) {
        while (st.queue.length && st.active.size < st.servers) {
          const job = st.queue.shift()!;
          st.active.set(job.id, { job, remaining: job.plan[job.stepIndex].duration });
        }
      }
    }
    for (const st of stations) {
      if (shiftNow) st.openMinutes++;
      st.queueSample += st.queue.length;
      if (st.active.size === 0) continue;
      if (shiftNow) st.busyMinutes += st.active.size;
      for (const [jobId, entry] of [...st.active.entries()]) {
        if (!shiftNow) continue;
        entry.remaining--;
        if (entry.remaining > 0) continue;
        st.active.delete(jobId);
        const job = entry.job;
        st.completed++;
        if (job.plan[job.stepIndex].rework) reworkOps++;
        job.stepIndex++;
        if (job.stepIndex === job.plan.length) {
          job.completedAt = t + 1;
          completed.push(job);
        } else enqueue(job);
      }
    }
    if ((t + 1) % day === 0 || t + 1 === minutes) {
      for (const st of stations) st.queueHistory.push(st.queue.length);
    }
  }

  const out: JobShopStationResult[] = stations.map((st) => ({
    id: st.id, name: st.name,
    utilization: st.openMinutes ? Math.min(1, st.busyMinutes / (st.openMinutes * st.servers)) : 0,
    busyMin: st.busyMinutes,
    queueAvg: minutes ? st.queueSample / minutes : 0,
    completed: st.completed, servers: st.servers, queueHistory: st.queueHistory, active: st.active.size,
  }));
  const cycleTimes = completed.map((j) => (j.completedAt ?? 0) - j.arrivedAt);
  const avg = cycleTimes.length ? cycleTimes.reduce((a, b) => a + b, 0) / cycleTimes.length : 0;
  const onTime = completed.filter((j) => (j.completedAt ?? 0) <= j.dueAt).length;
  const wip = jobs.length - completed.length;

  return {
    lineId: line.id, kind: "jobshop", minutes, seed,
    completedUnits: completed.length,
    completedPerDay: Math.round((completed.length / (minutes / day)) * 100) / 100,
    avgCycleMin: Math.round(avg),
    onTimeDelivery: completed.length ? onTime / completed.length : 0,
    arrived: jobs.length, reworkOps,
    wip,
    stations: out,
  };
}

export const LINES = { glasses: GLASSES_LINE, microscope: MICROSCOPE_LINE };
