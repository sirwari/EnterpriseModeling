// Browser check for the live module agent (expects vite dev on 5173 and agent server on 8791).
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
await page.getByRole("button", { name: "Ask Meridian", exact: true }).click();
await page.getByLabel("Agent request").fill("What is the OEE of the coating station and the bottleneck? Brief.");
await page.getByRole("button", { name: "Run with harness" }).click();
await page.waitForFunction(() => document.body.innerText.includes("steps "), undefined, { timeout: 90000 });
await page.waitForTimeout(600);
await page.screenshot({ path: "/tmp/ems-agent.png", fullPage: true });
const answer = await page.locator(".agent").innerText();
console.log("errors:", JSON.stringify(errors));
console.log(answer.split("\n").slice(-6).join(" | ").slice(0, 900));
await browser.close();
assert.deepEqual(errors, []);
