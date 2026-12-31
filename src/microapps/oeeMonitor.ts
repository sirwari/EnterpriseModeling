// Fixed bundle. Imported manifests supply no executable content.
export const monitorHtml = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>
body{margin:0;color:var(--ink);font:14px system-ui;font-variant-numeric:tabular-nums}
section{padding:10px 0}strong{float:right}small{color:var(--muted)}
div{height:5px;border-radius:4px;background:var(--line);margin:7px 0;overflow:hidden}
i{display:block;height:100%;transform-origin:left;animation:grow .45s ease-out}
@keyframes grow{from{transform:scaleX(0)}}@media(prefers-reduced-motion:reduce){i{animation:none}}
</style>
<body><script>
const create = (tag, text) => {
  const element = document.createElement(tag);
  element.textContent = text || "";
  return element;
};
addEventListener("message", event => {
  if (event.source !== parent) return;
  const msg = event.data;
  if (msg?.type === "forma/theme") {
    for (const [k,v] of Object.entries(msg.tokens)) document.body.style.setProperty("--" + k, v);
  }
  if (msg?.type !== "forma/data" || msg.dataset !== "metrics") return;
  document.body.replaceChildren(...msg.payload.map(({ name, value, target, unit, direction }) => {
    const fmt = n => unit === "ratio" ? (n * 100).toFixed(1) + "%" : "€" + Math.round(n).toLocaleString("en-US");
    const row = create("section");
    const track = create("div"), fill = create("i");
    const onTarget = direction === "higher" ? value >= target : value <= target;
    fill.style.width = 100 * Math.max(0, value) / (unit === "ratio" ? 1 : Math.max(value, target)) + "%";
    fill.style.background = onTarget ? "var(--accent)" : "var(--amber)";
    track.append(fill);
    row.append(create("strong", fmt(value)), create("span", name), track,
      create("small", "Demo target " + (direction === "higher" ? "≥ " : "≤ ") + fmt(target)));
    return row;
  }));
});
parent.postMessage({ type: "forma/ready" }, "*");
</script></body>`;
