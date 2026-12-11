#!/usr/bin/env node
/**
 * Full-site transfer, cold cache, full scroll (BRIEF 5: mobile under 25 MB; section 0 budgets from
 * PLAN: desktop under 15 MB, mobile under 8 MB), attributed per section by where the reader is when
 * each request starts. Also the initial JS before the 3D loads: every script the HTML references,
 * gzipped, plus a check that none of them carries three.js.
 * Usage: BASE_URL=http://127.0.0.1:3111 node scripts/measure-transfer.mjs  (writes docs/final/transfer.json)
 */
import fs from "node:fs/promises";
import zlib from "node:zlib";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const RUNS = [
  { label: "mobile-390-dpr3", width: 390, height: 844, dpr: 3, mobile: true },
  { label: "mobile-390-dpr1", width: 390, height: 844, dpr: 1, mobile: true },
  { label: "desktop-1440", width: 1440, height: 900, dpr: 1, mobile: false },
];

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
const report = { base, runs: {} };
try {
  for (const run of RUNS) {
    const ctx = await browser.newContext({ viewport: { width: run.width, height: run.height }, deviceScaleFactor: run.dpr, isMobile: run.mobile, hasTouch: run.mobile, reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    let section = "pre-match";
    const reqSection = new Map();
    const bySection = {};
    const byType = {};
    let total = 0;
    cdp.on("Network.requestWillBeSent", (e) => reqSection.set(e.requestId, { section, type: e.type ?? "Other", url: e.request.url }));
    cdp.on("Network.loadingFinished", (e) => {
      const r = reqSection.get(e.requestId) ?? { section, type: "Other" };
      bySection[r.section] = (bySection[r.section] ?? 0) + e.encodedDataLength;
      byType[r.type] = (byType[r.type] ?? 0) + e.encodedDataLength;
      total += e.encodedDataLength;
    });
    await page.goto(base, { waitUntil: "load" });
    const ids = await page.evaluate(() => [...document.querySelectorAll("main section[id]")].filter((s) => !s.parentElement.closest("section[id]")).map((s) => s.id));
    const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const step = Math.round(run.height / 14);
    for (let y = 0; y <= height + step; y += step) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.min(y, height));
      section = await page.evaluate((ids) => {
        let cur = ids[0];
        for (const id of ids) if (document.getElementById(id).getBoundingClientRect().top <= innerHeight * 0.5) cur = id;
        return cur;
      }, ids);
      await page.waitForTimeout(70);
    }
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(1500);
    const mb = (b) => +(b / 1e6).toFixed(2);
    report.runs[run.label] = {
      totalMB: mb(total),
      bySectionMB: Object.fromEntries(ids.map((id) => [id, mb(bySection[id] ?? 0)])),
      byTypeMB: Object.fromEntries(Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, mb(v)])),
    };
    console.log(run.label, JSON.stringify(report.runs[run.label]));
    await ctx.close();
  }
} finally {
  await browser.close();
}

// Initial JS: scripts referenced by the server HTML (before any dynamic import), gzipped at level 9.
const html = await (await fetch(base)).text();
// noModule scripts are the legacy polyfill: browsers that run modules never download them.
const srcs = [...new Set([...html.matchAll(/<script([^>]*)>/g)].filter((m) => !/nomodule/i.test(m[1])).map((m) => /src="([^"]+)"/.exec(m[1])?.[1]).filter(Boolean))];
let raw = 0;
let gz = 0;
let threeInInitial = [];
for (const src of srcs) {
  const body = Buffer.from(await (await fetch(new URL(src, base))).arrayBuffer());
  raw += body.length;
  gz += zlib.gzipSync(body, { level: 9 }).length;
  const text = body.toString("utf8");
  if (/WebGLRenderer|WEBGL_lose_context|maplibregl|three\.module/.test(text)) threeInInitial.push(src);
}
const inline = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join("");
report.initialJs = {
  scripts: srcs.length,
  rawKB: +(raw / 1024).toFixed(1),
  gzipKB: +(gz / 1024).toFixed(1),
  inlineGzipKB: +(zlib.gzipSync(Buffer.from(inline), { level: 9 }).length / 1024).toFixed(1),
  heavyLibsInInitial: threeInInitial,
};
console.log("initial JS", report.initialJs);
// Section 0 budget, measured exactly as when it was set (scripts/capture-descent.mjs): a fresh context,
// load to network idle, scroll the section 0 range in 15 s on one rAF clock, then 500 ms.
const s0 = {};
const s0Browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
try {
  for (const [width, height, budgetMB] of [[1440, 900, 15], [390, 844, 8]]) {
    const ctx = await s0Browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    let bytes = 0;
    cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__descentMap?.loaded());
    const range = await page.evaluate(() => document.getElementById("pre-match").offsetHeight - innerHeight);
    await page.evaluate(({ range }) => new Promise((resolve) => { const start = performance.now(); function step(now) { const p = Math.min(1, (now - start) / 15000); window.scrollTo(0, range * p); if (p < 1) requestAnimationFrame(step); else resolve(); } requestAnimationFrame(step); }), { range });
    await page.waitForTimeout(500);
    s0[width] = { MB: +(bytes / 1e6).toFixed(2), budgetMB, pass: bytes / 1e6 < budgetMB };
    console.log("section 0", width, s0[width]);
    await ctx.close();
  }
} finally {
  await s0Browser.close();
}
report.section0Budget = s0;
report.mobileFullScroll = { MB: report.runs["mobile-390-dpr3"].totalMB, budgetMB: 25, pass: report.runs["mobile-390-dpr3"].totalMB < 25 };
report.initialJs.budgetKB = 200;
report.initialJs.pass = report.initialJs.gzipKB < 200 && report.initialJs.heavyLibsInInitial.length === 0;
await fs.mkdir("docs/final", { recursive: true });
await fs.writeFile("docs/final/transfer.json", JSON.stringify(report, null, 1) + "\n");
