// Example generated microapp: OEE monitor by line, rendered inside a sandboxed iframe.
export const oeeMonitorHtml = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  body { margin:0; padding:16px; background:#0f151d; color:#e8eef5; font-family:Inter,Arial,sans-serif; }
  h1 { font-size:13px; font-weight:600; margin:0 0 12px; letter-spacing:.04em; color:#8b9aab; text-transform:uppercase; }
  .row { display:grid; grid-template-columns: 120px 1fr 64px; gap:10px; align-items:center; margin:9px 0; font-size:13px; }
  .track { height:10px; background:#223040; border-radius:5px; overflow:hidden; }
  .fill { height:100%; border-radius:5px; transition: width .8s cubic-bezier(.2,.9,.2,1); }
  .val { text-align:right; font-variant-numeric: tabular-nums; color:#e8eef5; }
</style></head><body>
<h1>OEE by line · microapp</h1><div id="bars"></div>
<script>
  function render(rows) {
    const el = document.getElementById("bars");
    el.innerHTML = rows.map(r => {
      const pct = Math.round(r.oee * 100);
      const color = pct >= 88 ? "#5cc98a" : pct >= 82 ? "#e0a045" : "#e0645a";
      return '<div class="row"><span>' + r.name + '</span><div class="track"><div class="fill" style="width:0%;background:' + color + '"></div></div><span class="val">' + pct + '%</span></div>';
    }).join("");
    requestAnimationFrame(() => { el.querySelectorAll(".fill").forEach((f, i) => { f.style.width = Math.round(rows[i].oee * 100) + "%"; }); });
  }
  addEventListener("message", (e) => {
    const msg = e.data;
    if (msg && msg.type === "forma/data" && msg.dataset === "oee-by-line") render(msg.payload.rows);
  });
  parent.postMessage({ type: "forma/ready" }, "*");
</script></body></html>`;
