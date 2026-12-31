# Demo manufacturer — Nordlicht Optik

Nordlicht supplies the seeded plant simulations alongside the separate [Aster Optics monthly lab](aster.md). Two lines with deliberately different production physics, one proposed telemetry schema.

## Line A — Klarblick eyeglasses (mass production)

Flow line, fixed takt, buffers, automated stations. High volume, short cycles, deterministic routing.

Stations: frame molding → lens grinding → coating → edging → frame assembly → QC inspection → packaging.

Model: synchronous flow line with takt, station availability (failures/repairs), scrap rate, and buffer capacities. Primary story: OEE, throughput, bottleneck station, what-if availability changes.

## Line B — Lumina microscopes (workshop / job shop)

Discrete stations, manual assembly, skill-based labor, variable process times, rework loops, long cycle times, WIP queues.

Stations: optics bench → tube machining → stage assembly → electronics → final alignment → calibration/QC.

Model: discrete-event job shop with stochastic processing times (seeded), routing per product variant, rework probability, shifts and labor constraint, dispatch rules. Primary story: queue dynamics, WIP, cycle time, utilization, on-time delivery.

## Proposed live telemetry

The future event stream should emit per-machine events at accelerated time. The current kernel returns aggregates and workshop queue snapshots. Proposed event shape
`{ ts, lineId, machineId, state: running|idle|down|changeover|blocked, cycleCount, good, scrap, alarm, energyKw, tempC, queue, orderId }`
Both lines share the schema; parameters and dynamics differ. Replay, scrub and speed control for demos. Events feed Production, wiki and Financial Insight via metric contracts.

## Scenario comparison

A workshop run draws arrivals, routes, service requirements and rework plans
before dispatch, from one seeded generator. Changing only server counts keeps
that workload fixed. Each completed operation counts at its own station.
End-of-day waiting counts are snapshots, distinct from time-averaged queue
length and from WIP (which includes active jobs). The synthetic workshop
baseline changes when switching from dispatch-dependent draws to fixed demand.


## Current 30-day regression

| Case | Output | Mean cycle | Closing WIP |
| --- | ---: | ---: | ---: |
| Workshop baseline, seed 11 | 201 | 7,066 min | 81 |
| Three alignment servers, seed 11 | 203 | 6,859 min | 79 |

Both workshop cases receive 282 orders. The model uses minute ticks, daily
shifts, FIFO queues, route-specific rework and configurable service variation.
Service plans cap rework loops at the configured maximum (10 by default).
The flow line produces 50,776 good units at seed 7, or 52,390 with coating
availability set to 90%. Flow yield multiplies station quality ratios.
The 3D conveyor is illustrative. Workshop cubes represent groups of up to
five waiting orders from the selected daily snapshot.
