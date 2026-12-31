import { useEffect, useRef } from "react";
import { monitorHtml } from "../microapps/oeeMonitor.ts";
import { isMicroappMessage, type HostToMicroapp } from "../runtime/protocol.ts";
import type { metricRows } from "../core/metrics.ts";

export const integer = (n: number) => Math.round(n).toLocaleString("en-US");
export const percent = (n: number) => (n * 100).toFixed(1) + "%";
export const euro = (n: number) => new Intl.NumberFormat("en-GB", {
  style: "currency", currency: "EUR", notation: "compact", maximumFractionDigits: 2,
}).format(n);
export const delta = (n: number) => (n > 0 ? "+" : "") + integer(n);

export function Kpi({ label, value, note }: { label: string; value: string; note: string }) {
  return <div className="kpi"><div>{label}</div><strong key={value}>{value}</strong><small>{note}</small></div>;
}

export function Chart({ data, baseline, label }: { data: number[]; baseline?: number[]; label: string }) {
  const values = data.concat(baseline ?? []);
  const min = Math.min(...values), max = Math.max(...values);
  const points = (series: number[]) => series.map((n, i) => (i * 400 / Math.max(1, series.length - 1)) + "," +
    (max === min ? 40 : 76 - 72 * (n - min) / (max - min))).join(" ");
  return <svg className="chart" role="img" aria-label={label} viewBox="0 0 400 80" preserveAspectRatio="none">
    {[4, 40, 76].map(y => <path key={y} d={`M0 ${y}H400`} stroke="currentColor" opacity=".14" />)}
    {baseline && <polyline stroke="currentColor" strokeDasharray="4 4" opacity=".65" points={points(baseline)} />}
    <polyline stroke="var(--plot)" strokeWidth="2.5" points={points(data)} />
  </svg>;
}

export function Monitor({ rows }: { rows: ReturnType<typeof metricRows> }) {
  return <Frame html={monitorHtml} title="Metric monitor" height={rows.length * 74 + 10} dataset="metrics" payload={rows} />;
}

export function Frame({ html, title, height, dataset, payload }: {
  html: string; title: string; height: number; dataset: "metrics" | "aster-watch"; payload: unknown;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const target = ref.current?.contentWindow;
    if (!target) return;
    const sync = () => {
      const css = getComputedStyle(document.documentElement);
      const tokens = Object.fromEntries(["ink", "muted", "accent", "line", "amber"].map(key => [key, css.getPropertyValue("--" + key)]));
      const messages: HostToMicroapp[] = [
        { type: "forma/theme", tokens },
        { type: "forma/data", dataset, payload },
      ];
      for (const message of messages) target.postMessage(message, "*");
    };
    const onMessage = (e: MessageEvent) => {
      if (e.source === target && isMicroappMessage(e.data) && e.data.type === "forma/ready") sync();
    };
    window.addEventListener("message", onMessage);
    sync();
    return () => window.removeEventListener("message", onMessage);
  }, [dataset, payload]);
  return <iframe ref={ref} title={title} sandbox="allow-scripts" srcDoc={html} height={height} />;
}
