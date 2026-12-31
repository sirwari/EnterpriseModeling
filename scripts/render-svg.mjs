// Render a local SVG to PNG with headless Chromium (playwright-core).
import { chromium } from "playwright-core";
import { homedir } from "node:os";
import path from "node:path";

const [input, output, w = "1760", h = "1560"] = process.argv.slice(2);
const exe = process.env.CHROMIUM_PATH || (homedir() + "/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell");
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
await page.goto("file://" + path.resolve(input));
await page.screenshot({ path: output });
await browser.close();
console.log("rendered", output);
