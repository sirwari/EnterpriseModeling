// Browser check: live agent scenario -> applied to plant view; Models tab lists generated models.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { homedir } from "node:os";

const exe = process.env.CHROMIUM_PATH || (homedir() + "/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell");
const browser = await chromium.launch({ executablePath: exe, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:5173/", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Production", exact: true }).click();
await page.locator("textarea").fill("What happens to eyeglasses output if coating availability rises to 90%? One sentence.");
await page.getByRole("button", { name: "Run with harness" }).click();
await page.waitForFunction(() => document.body.innerText.includes("scenario:"), undefined, { timeout: 90000 });
await page.waitForTimeout(800);
await page.screenshot({ path: "/tmp/ems-scenario.png", fullPage: true });
const scenarioText = await page.locator("header").innerText();
await page.getByRole("button", { name: "Executive overview", exact: true }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: "/tmp/ems-scenario-exec.png", fullPage: true });
await page.getByRole("button", { name: "Models", exact: true }).click();
await page.waitForFunction(() => document.body.innerText.includes("b2b-saas-sales-funnel"), undefined, { timeout: 30000 });
await page.waitForTimeout(600);
await page.screenshot({ path: "/tmp/ems-models.png", fullPage: true });
console.log("errors:", JSON.stringify(errors));
console.log("header:", scenarioText.replace(/\n/g, " | ").slice(0, 200));
await browser.close();
assert.deepEqual(errors, []);
