import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

type RGB = number[];
const css = readFileSync(new URL("../src/app/styles.css", import.meta.url), "utf8");

function roles(selector: string): Record<string, RGB> {
  const block = css.split("\n" + selector + " {")[1]?.split("}")[0];
  if (!block) throw new Error("Missing theme selector " + selector);
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*#([\da-f]{6})\b/gi)]
    .map(([, key, hex]) => [key, hex.match(/../g)!.map(n => parseInt(n, 16))]));
}

function luminance(rgb: RGB) {
  const [r, g, b] = rgb.map(n => n / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}
function contrast(a: RGB, b: RGB) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

export function contrasts(theme: "paper" | "midnight", accent: "teal" | "indigo" | "clay") {
  const base = theme === "paper" ? ".app" : ".app[data-theme=midnight]";
  const c = { ...roles(":root"), ...roles(".app"), ...roles(base),
    ...(accent === "teal" ? {} : roles(base + "[data-accent=" + accent + "]")) };
  const strength = css.match(/--soft: color-mix\(in srgb,\s*var\(--accent\) (\d+)%,\s*var\(--panel\)\)/);
  if (!strength) throw new Error("Check soft background recipe");
  const share = Number(strength[1]) / 100;
  const soft = c.panel.map((n, i) => Math.round(n * (1 - share) + c.accent[i] * share));
  const surfaces = [c.panel, c.paper, soft, c.warm];
  const worst = (fg: RGB) => Math.min(...surfaces.map(bg => contrast(fg, bg)));
  return {
    ink: worst(c.ink), muted: worst(c.muted), link: worst(c.accent),
    action: contrast(c["on-accent"], c.accent), status: Math.min(...[c.amber, c.error, c.positive].map(worst)),
    hero: contrast(c["on-night"], c.deep), caption: contrast(c.rail, c.deep),
    stage: contrast(c.sea, c.stage), planStroke: contrast(c.goal, c.panel),
    fieldEdge: Math.min(contrast(c.field, c.panel), contrast(c.field, c.paper)),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const theme of ["paper", "midnight"] as const) {
    for (const accent of ["teal", "indigo", "clay"] as const) {
      console.log(theme, accent, Object.entries(contrasts(theme, accent)).map(([k, v]) => k + " " + v.toFixed(2)).join("  "));
    }
  }
}
