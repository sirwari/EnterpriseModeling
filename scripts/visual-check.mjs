// Headless visual smoke check of the built app (expects vite preview on 127.0.0.1:4173).
import { chromium } from "playwright-core";
import { homedir } from "node:os";

const exe = process.env.CHROMIUM_PATH || (homedir() + "/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell");
const outDir = process.env.SHOT_DIR || "/tmp";
const browser = await chromium.launch({ executablePath: exe, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await page.screenshot({ path: outDir + "/ems-exec.png" });
await page.getByRole("button", { name: "Production", exact: true }).click();
await page.waitForTimeout(1800);
await page.screenshot({ path: outDir + "/ems-prod.png" });
await page.getByRole("button", { name: /Line B/ }).click();
await page.waitForTimeout(1500);
await page.screenshot({ path: outDir + "/ems-prod-b.png" });
console.log("errors:", JSON.stringify(errors.slice(0, 8)));
await browser.close();
