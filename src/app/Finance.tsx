import { financeDefaults } from "../workspace/state.ts";
import { metric } from "../core/metrics.ts";
import { forecast, type Assumptions } from "../modules/finance/scenario.ts";
import type { ModelResult } from "../models/types.ts";
import { DataTable, Chart, Kpi, euro, integer } from "./shared.tsx";

export { financeDefaults };

const baseline = forecast();
export function Finance({ params, change, result, ids }: {
  params: Required<Assumptions>; change: (value: Required<Assumptions>) => void; result: ModelResult; ids: string[];
}) {
  const contracts = ids.map(metric);
  const difference = Number(result.summary.endingCash) - Number(baseline.summary.endingCash);
  return <>
    <div className="kpis">{contracts.map(m => <Kpi key={m.id} label={m.name}
      value={euro(result.series[m.output].at(-1)!)} note={"M24 · target " + euro(m.target)} />)}</div>
    <div className="row wide">
      <section className="panel">
        <h2>Closing cash · month 24</h2>
        <div className="readout">
          <strong>{euro(result.series.cash.at(-1)!)}</strong>
          <span className={difference ? difference > 0 ? "up" : "down" : undefined}>
            {difference > 0 && "+"}{euro(difference)} vs baseline
          </span>
        </div>
        <div className="legend"><span>Forecast</span><span>Baseline <b>{euro(baseline.series.cash.at(-1)!)}</b></span></div>
        <Chart data={result.series.cash} baseline={baseline.series.cash} label="Closing cash by month compared with baseline" />
        <div className="between"><small>M01 · {euro(result.series.cash[0])}</small><small>M24 · {euro(result.series.cash.at(-1)!)}</small></div>
      </section>
      <section className="panel controls">
        <h2>Forecast assumptions</h2>
        <label>Days sales outstanding · {params.dsoDays} days
          <input type="range" min="0" max="120" value={params.dsoDays} onChange={e => change({ ...params, dsoDays: +e.target.value })} />
        </label>
        <label>Monthly growth · {(params.growthRate * 100).toFixed(1)}%
          <input type="range" min="-50" max="50" value={Math.round(params.growthRate * 1000)}
            onChange={e => change({ ...params, growthRate: +e.target.value / 1000 })} />
        </label>
        <button onClick={() => change(financeDefaults)}>Reset assumptions</button>
      </section>
    </div>
    <div className="row">
      <section className="panel">
        <h2>Metric contracts</h2><p>Synthetic targets · monthly values in EUR</p>
        {contracts.map(m => <details key={m.id}><summary>{m.name}</summary><p>{m.formula}</p>
          <small>{m.id} · {m.grain} · {m.owner} · {m.source} / {m.output} · target ≥ {euro(m.target)}</small>
        </details>)}
        <details><summary>Monthly ledger · EUR</summary>
          <DataTable label="Monthly ledger in euros"><thead><tr><th>Month</th>{contracts.map(m => <th key={m.id}>{m.name}</th>)}</tr></thead>
            <tbody>{result.series.cash.map((_, i) => <tr key={i}><td>{i + 1}</td>
              {contracts.map(m => <td key={m.id}>{integer(result.series[m.output][i])}</td>)}
            </tr>)}</tbody>
          </DataTable>
        </details>
      </section>
      <section className="panel"><h2>Cash bridge</h2><p>Month 24 balances · compared with baseline</p>
        <DataTable label="Month 24 balances in euros"><thead><tr><th>Balance</th><th>Baseline</th><th>Forecast</th></tr></thead>
          <tbody>{contracts.map(m => <tr key={m.id}><td>{m.name}</td>
            <td>{euro(baseline.series[m.output].at(-1)!)}</td><td>{euro(result.series[m.output].at(-1)!)}</td>
          </tr>)}</tbody>
        </DataTable>
      </section>
    </div>
  </>;
}
