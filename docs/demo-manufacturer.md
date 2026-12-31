# Demo manufacturer — Nordlicht Optik

Fictional optics manufacturer used for the board demo. Two lines with deliberately different production physics, one shared event schema.

## Line A — Klarblick eyeglasses (mass production)

Flow line, fixed takt, buffers, automated stations. High volume, short cycles, deterministic routing.

Stations: frame molding → lens grinding → coating → edging → frame assembly → QC inspection → packaging.

Model: synchronous flow line with takt, station availability (failures/repairs), scrap rate, buffer capacities, changeovers. Primary story: OEE, throughput, bottleneck station, what-if availability changes.

## Line B — Lumina microscopes (workshop / job shop)

Discrete stations, manual assembly, skill-based labor, variable process times, rework loops, long cycle times, WIP queues.

Stations: optics bench → tube machining → stage assembly → electronics → final alignment → calibration/QC.

Model: discrete-event job shop with stochastic processing times (seeded), routing per product variant, rework probability, shifts and labor constraint, dispatch rules. Primary story: queue dynamics, WIP, cycle time, utilization, on-time delivery.

## Live telemetry

Discrete-event simulator emits per-machine events at accelerated time:
`{ ts, lineId, machineId, state: running|idle|down|changeover|blocked, cycleCount, good, scrap, alarm, energyKw, tempC, queue, orderId }`
Both lines share the schema; parameters and dynamics differ. Replay, scrub and speed control for demos. Events feed Production, wiki and Financial Insight via metric contracts.

## Scenario comparison

A workshop run draws arrivals, routes, service requirements and rework plans
before dispatch, from one seeded generator. Changing only server counts keeps
that workload fixed. Each completed operation counts at its own station.
End-of-day waiting counts are snapshots, distinct from time-averaged queue
length and from WIP (which includes active jobs). The synthetic workshop
baseline changes when switching from dispatch-dependent draws to fixed demand.
