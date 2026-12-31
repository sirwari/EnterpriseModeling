import { useId, useRef, useState } from "react";
import { monthlyClose, revenueScale, type MonthlyClose } from "../workspace/close.ts";
import type { Snapshot } from "../aster/snapshot.ts";
import type { Change } from "./Overview.tsx";
import { euro } from "./shared.tsx";

export const periodName = (period: string, short = false) => new Date(period + "-01T00:00Z")
  .toLocaleDateString("en-GB", { month: short ? "short" : "long", year: short ? undefined : "numeric", timeZone: "UTC" });
export const amount = (value: number) => (value < 0 ? "−€" : "€") + (Math.abs(value) / 1e6).toFixed(2) + "M";
export const sign = (value: number) => value < 0 ? "−" : value > 0 ? "+" : "";
export const variance = (value: number) => sign(value) + euro(Math.abs(value)).replace(/m$/, "M").replace(/k$/, "K");
const absolute = (value: number) => variance(Math.abs(value)).replace(/^\+/, "");
const exact = (v: number) => v.toLocaleString("en-IE", { style: "currency", currency: "EUR" });

export interface Inspection {
  selection?: string;
  select: (month?: string) => void;
}
type CloseProps = { aster: Snapshot; months: string[]; change: Change; inspection: Inspection };

function Optics() {
  // Overlapping elliptical sections of a lens. Decorative, never a data trace.
  return <svg className="optics" aria-hidden="true" viewBox="0 0 560 180" fill="none">
    <g transform="rotate(-23 292 90)">
      {Array.from({ length: 38 }, (_, i) =>
        <ellipse key={i} cx={188 + i * 5} cy="91" rx={42 + i * 1.65} ry={147 - i * .72}
          stroke="currentColor" strokeWidth=".85" opacity={.18 + i * .012} />)}
    </g>
  </svg>;
}

export function Brief({ row, change }: { row: MonthlyClose; change: Change }) {
  const { actual, plan, variance: gap, period, fraction } = row;
  return <section className="brief" aria-label="Monthly revenue close">
    <Optics />
    <div>
      <div className="kicker">Aster Optics <span>/</span> {periodName(period)}</div>
      <h2>{gap === 0 ? "Revenue on plan" : <>Revenue <strong>{absolute(gap)}</strong> {gap > 0 ? "above" : "below"} plan</>}</h2>
      <div className="brief-values">{amount(actual)} actual <span>·</span> {amount(plan)} planned <span>·</span> {sign(gap)}{Math.abs(fraction * 100).toFixed(1)}%</div>
    </div>
    <button onClick={() => change({ route: "wiki", page: "briefs/" + period })}>Board review →</button>
  </section>;
}

function Plants({ row, change }: { row: MonthlyClose; change: Change }) {
  const scale = Math.max(...row.plants.map(p => Math.abs(p.variance)), 1);
  return <section className="plants">
    <div className="between"><h2>Plant contribution</h2><small>{periodName(row.period)}</small></div>
    <div className="plant-grid columns"><span>Plant</span><span>Revenue</span><span>vs plan</span></div>
    {row.plants.map(p => <button key={p.id} className="plant-grid"
      aria-label={p.name + " revenue " + exact(p.revenue) + ", plan " + exact(p.plan) + ", difference " + exact(p.variance) + ". Read plant profile"}
      onClick={() => change({ route: "wiki", page: "plants/" + p.id.toLowerCase() })}>
      <b>{p.name}</b><span>{amount(p.revenue)}</span>
      <span className="balance" aria-hidden="true">
        <i data-direction={p.variance < 0 ? "left" : "right"} style={{ width: Math.abs(p.variance) / scale * 50 + "%" }} />
      </span>
      <strong className={p.variance >= 0 ? "up" : "down"}>{variance(p.variance)}</strong>
    </button>)}
    <div className="plant-grid totals"><b>Group</b><b>{amount(row.actual)}</b>
      <strong className={row.variance >= 0 ? "up" : "down"}>{variance(row.variance)}</strong>
    </div>
    <div className="between plot-footer"><small>Ranked by variance</small>
      <button className="link" onClick={() => change({ route: "aster", month: row.period })}>Explore Aster →</button>
    </div>
  </section>;
}

function Plot({ rows, index, select, hover, open }: {
  rows: MonthlyClose[]; index: number; select: (i: number) => void; hover: (i?: number) => void; open: (row: MonthlyClose) => void;
}) {
  const gradient = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { ticks, y } = revenueScale(rows);
  const x = (i: number) => (i + .5) * 100 / rows.length;
  const path = (key: "actual" | "plan") => "M" + rows.map((r, i) => x(i) + "," + y(r[key])).join(" L");
  const row = rows[index];
  return <div className="plot" onPointerLeave={() => hover()} role="group" aria-label="Revenue in euros. Use arrow keys to inspect a month, Enter to open it.">
    {ticks.map(tick => <div key={tick} className="gridline" style={{ top: y(tick) + "%" }}>
      <small>€{tick / 1e6}M</small></div>)}
    {rows.length > 1 && <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="currentColor" stopOpacity=".17"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/>
      </linearGradient></defs>
      <path d={path("actual") + " V100 H" + x(0) + " Z"} fill={"url(#" + gradient + ")"} />
      <path d={path("plan")} stroke="var(--goal)" strokeDasharray="5 5" strokeWidth="1.8" fill="none" />
      <path d={path("actual")} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" fill="none"/>
    </svg>}
    <div className="cursor" style={{ left: x(index) + "%" }} aria-hidden="true">
      <i style={{ top: y(row.plan) + "%" }} /><i style={{ top: y(row.actual) + "%" }} />
    </div>
    {rows.map((r, i) => <button key={r.period} className="point" data-active={index === i}
      ref={el => { buttons.current[i] = el; }} tabIndex={i === index ? 0 : -1}
      aria-label={periodName(r.period) + " revenue " + exact(r.actual) + ", plan " + exact(r.plan) + ". Open close"}
      onClick={() => open(r)} onPointerEnter={e => { if (e.pointerType === "mouse") hover(i); }}
      onFocus={() => { hover(); select(i); }}
      onKeyDown={e => {
        const target = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: rows.length - 1 })[e.key];
        if (typeof target !== "number") return;
        e.preventDefault();
        buttons.current[target]?.focus();
      }}>
      <small>{periodName(r.period, true)}</small>
    </button>)}
  </div>;
}

export function Performance({ aster, months, change, inspection }: CloseProps) {
  const [windowSize, setWindow] = useState(12);
  const { selection, select } = inspection;
  const [preview, hover] = useState<number>();
  const rows = months.slice(-windowSize).map(m => monthlyClose(aster, m));
  const selected = rows.findIndex(row => row.period === selection);
  const index = preview ?? (selected < 0 ? rows.length - 1 : selected);
  const inspected = rows[index];
  const open = (r: MonthlyClose) => change({ month: r.period, route: "aster", metric: "revenue" });
  return <div className="spread">
    <section className="trend">
      <div className="between">
        <h2>Revenue vs plan</h2>
        {months.length > 6 && <div className="segmented" role="group" aria-label="Chart history">
          {[6, 12].map(size => <button key={size} aria-pressed={windowSize === size}
            onClick={() => { select(undefined); hover(undefined); setWindow(size); }}>{size}M</button>)}
        </div>}
      </div>
      <div className="legend">
        <span>Actual <b>{amount(inspected.actual)}</b></span>
        <span>Plan <b>{amount(inspected.plan)}</b></span>
      </div>
      <Plot rows={rows} index={index} hover={hover} select={i => select(rows[i].period)} open={open}/>
      <div className="between plot-footer">
        <label className="inspect">
          <select aria-label="Inspect month" value={inspected.period} onChange={e => select(e.target.value)}>
            {rows.map(r => <option key={r.period} value={r.period}>{periodName(r.period)}</option>)}
          </select>
        </label>
        <button className="link" onClick={() => open(inspected)}>Open close →</button>
      </div>
    </section>
    <Plants row={inspected} change={change} />
  </div>;
}
