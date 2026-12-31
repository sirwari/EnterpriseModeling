// Fixed offline renderer. Forma JSON selects a view, never code or HTML.
export const asterWatchHtml = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>
body{margin:0;color:var(--ink);font:13px system-ui;font-variant-numeric:tabular-nums}
div{display:flex;align-items:center;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)}
span{flex:1}strong{font-weight:550}small{color:var(--muted)}
i{display:block;width:55%;background:var(--line);border-radius:8px;overflow:hidden}
b{display:block;height:6px;background:var(--accent)}
.flag{color:var(--amber)}
svg{width:100%;height:100px;display:block;margin:10px 0}
</style>
<body><script>
function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text || "";
  return node;
}
addEventListener("message", event => {
  if (event.source !== parent) return;
  const msg = event.data;
  if (msg?.type === "forma/theme") {
    for (const [k,v] of Object.entries(msg.tokens)) document.body.style.setProperty("--" + k, v);
  }
  if (msg?.type !== "forma/data" || msg.dataset !== "aster-watch") return;
  const {rows, target, unit, alert, view} = msg.payload;
  const fmt = n => unit === "%" ? (n * 100).toFixed(2) + "%" :
    unit === "€" ? "€" + n.toLocaleString("en-US", {minimumFractionDigits:2,maximumFractionDigits:2}) : n.toFixed(3) + unit;
  document.body.replaceChildren(el("small", "Example watch · " + alert + " " + fmt(target)));
  if (view === "trend") {
    const values = rows.map(r => r.value);
    const lo = Math.min(target, ...values), hi = Math.max(target, ...values);
    const y = n => 96 - 92 * (n - lo) / (hi - lo || 1);
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 400 100");
    svg.setAttribute("preserveAspectRatio","none");
    const line = (points, color) => {
      const curve = document.createElementNS(svg.namespaceURI,"polyline");
      curve.setAttribute("points",points);
      curve.setAttribute("stroke",color);
      curve.setAttribute("stroke-width","2");
      curve.setAttribute("fill","none");
      svg.append(curve);
    };
    line("0,"+y(target)+" 400,"+y(target),"var(--amber)");
    line(values.map((v,i)=>400*i/Math.max(1,values.length-1)+","+y(v)).join(" "),"var(--accent)");
    document.body.append(svg);
  }
  for(const row of view === "trend" ? rows.slice(-4) : rows) {
    const item = el("div");
    item.append(el("span",row.label));
    if (view === "bars") {
      const track = el("i"), fill = el("b");
      fill.style.width = 100 * row.value + "%";
      if (row.flag) fill.style.background = "var(--amber)";
      track.append(fill); item.append(track);
    }
    const value = el("strong", (row.flag ? "Watch · " : "") + fmt(row.value));
    if (row.flag) value.className = "flag";
    item.append(value); document.body.append(item);
  }
});
parent.postMessage({ type: "forma/ready" }, "*");
</script></body>`;
