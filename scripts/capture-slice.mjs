#!/usr/bin/env node
/**
 * Records the vertical slice (sections 0 to 2) for review:
 *   - <out>/slice-1440.webm and <out>/slice-390.webm (scripted scroll at a normal reading pace)
 *   - <out>/slice-1440-contact.jpg and <out>/slice-390-contact.jpg (24-frame contact sheets)
 *   - <out>/stills/<state>-<width>.png (key states)
 *   - <out>/fps.json (headless fps samples from ?debug=1 telemetry)
 *
 * Headless fps is a regression signal only. It is not a laptop or phone measurement:
 * the 390 run uses 4x CPU throttling on the same GPU, which does not model a phone GPU.
 *
 * Usage:
 *   node scripts/capture-slice.mjs --out docs/slice/v2 [--skip-build] [--no-video]
 */

import { execSync, spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const playwrightPath = [
  path.join(process.env.HOME ?? "", "Cheptoyek_Levi_Portfolio/node_modules/playwright"),
  "playwright",
].find((p) => {
  try {
    require.resolve(p);
    return true;
  } catch {
    return false;
  }
});
if (!playwrightPath) {
  console.error("Playwright not found.");
  process.exit(1);
}
const { chromium } = require(playwrightPath);

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const projDir = process.cwd();
const outDir = path.resolve(projDir, argValue("--out", "docs/slice/v2"));
const skipBuild = args.includes("--skip-build");
const recordVideo = !args.includes("--no-video");
const port = Number(argValue("--port", "3116"));
const base = `http://127.0.0.1:${port}`;

fs.mkdirSync(path.join(outDir, "stills"), { recursive: true });

if (!skipBuild) {
  execSync("npm run build", { cwd: projDir, stdio: "inherit" });
}

const srv = spawn("npx", ["next", "start", "-p", String(port)], {
  cwd: projDir,
  stdio: ["ignore", "pipe", "pipe"],
});

const VIEWPORTS = [
  { name: "1440", width: 1440, height: 900, mobile: false, dpr: 1, cpuThrottle: 1 },
  { name: "390", width: 390, height: 844, mobile: true, dpr: 2, cpuThrottle: 4 },
];

async function waitReady(url) {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Server timed out");
}

async function sectionMetrics(page) {
  return page.evaluate(() => {
    const m = {};
    for (const id of ["pre-match", "team-news", "team-sheet", "first-half"]) {
      const el = document.getElementById(id);
      m[id] = el ? { top: el.getBoundingClientRect().top + window.scrollY, h: el.offsetHeight } : null;
    }
    m.vh = window.innerHeight;
    return m;
  });
}

/** Smooth scripted scroll: wheel on desktop (Lenis), scrollTo on touch. */
async function scrollTo(page, vp, targetY, durationMs) {
  const startY = await page.evaluate(() => window.scrollY);
  const steps = Math.max(1, Math.round(durationMs / 33));
  for (let i = 1; i <= steps; i++) {
    const y = startY + ((targetY - startY) * i) / steps;
    if (vp.mobile) {
      await page.evaluate((pos) => window.scrollTo(0, pos), y);
    } else {
      const cur = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, y - cur);
    }
    await page.waitForTimeout(33);
  }
  await page.waitForTimeout(250);
}

async function jumpTo(page, y) {
  await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), y);
  await page.waitForTimeout(1200);
}

async function readFps(page) {
  await page.waitForTimeout(2200);
  return page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label="Renderer debug telemetry"]');
    if (!aside) return null;
    const spans = [...aside.querySelectorAll("span")].map((s) => s.textContent?.trim() ?? "");
    const i = spans.indexOf("FPS");
    return i >= 0 ? Number(spans[i + 1]) : null;
  });
}

function stillStates(m) {
  const pre = m["pre-match"];
  const news = m["team-news"];
  const sheet = m["team-sheet"];
  return [
    // Section 0 is a pinned stage: globe progress runs over (height - viewport).
    ["globe-start", pre.top],
    ["globe-mid", pre.top + (pre.h - m.vh) * 0.35],
    ["arrival", pre.top + (pre.h - m.vh) * 0.95],
    ["team-news", news.top + Math.max(0, (news.h - m.vh) / 2)],
    ["team-sheet-formation", sheet.top - m.vh * 0.05],
    ["team-sheet-list", sheet.top + sheet.h - m.vh],
  ];
}

const results = { capturedAt: new Date().toISOString(), note: "Headless Chromium, Metal ANGLE. Regression signal only.", runs: {} };

try {
  await waitReady(`${base}/`);
  const browser = await chromium.launch({
    args: ["--enable-webgl", "--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"],
  });

  for (const vp of VIEWPORTS) {
    // 1) Video + contact sheet
    if (recordVideo) {
      const videoDir = path.join(outDir, `.video-${vp.name}`);
      fs.rmSync(videoDir, { recursive: true, force: true });
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.mobile ? 1 : 1,
        isMobile: vp.mobile,
        hasTouch: vp.mobile,
        recordVideo: { dir: videoDir, size: { width: vp.width, height: vp.height } },
      });
      const page = await ctx.newPage();
      await page.goto(`${base}/`, { waitUntil: "networkidle" });
      await page.mouse.move(vp.width / 2, vp.height / 2);
      await page.waitForTimeout(1500);
      const m = await sectionMetrics(page);
      const end = m["team-sheet"].top + m["team-sheet"].h - m.vh;
      // Reading pace: about 2.2 s per viewport height of scroll.
      const pxPerMs = m.vh / 2200;
      const stops = [
        m["team-news"].top,
        m["team-news"].top + Math.max(0, m["team-news"].h - m.vh),
        m["team-sheet"].top,
        end,
      ];
      let prev = 0;
      for (const y of stops) {
        await scrollTo(page, vp, y, Math.max(400, (y - prev) / pxPerMs));
        await page.waitForTimeout(900);
        prev = y;
      }
      await page.waitForTimeout(800);
      const video = page.video();
      await ctx.close();
      const raw = await video.path();
      const webm = path.join(outDir, `slice-${vp.name}.webm`);
      fs.copyFileSync(raw, webm);
      fs.rmSync(videoDir, { recursive: true, force: true });

      const dur = Number(
        execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${webm}"`).toString().trim()
      ) || 20;
      const tile = vp.mobile ? "8x3" : "6x4";
      const scale = vp.mobile ? "240:-2" : "480:-2";
      execSync(
        `ffmpeg -y -loglevel error -i "${webm}" -vf "fps=24/${dur.toFixed(2)},scale=${scale},tile=${tile}:padding=6:margin=6:color=white" -frames:v 1 -q:v 3 "${path.join(outDir, `slice-${vp.name}-contact.jpg`)}"`
      );
      console.log(`[${vp.name}] video ${dur.toFixed(1)} s -> ${webm}`);
    }

    // 2) Key stills (no debug overlay)
    {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.dpr,
        isMobile: vp.mobile,
        hasTouch: vp.mobile,
      });
      const page = await ctx.newPage();
      await page.goto(`${base}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const m = await sectionMetrics(page);
      for (const [state, y] of stillStates(m)) {
        await jumpTo(page, Math.round(y));
        await page.screenshot({ path: path.join(outDir, "stills", `${state}-${vp.name}.png`) });
      }
      await ctx.close();
    }

    // 3) fps samples with ?debug=1
    {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.dpr,
        isMobile: vp.mobile,
        hasTouch: vp.mobile,
      });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      if (vp.cpuThrottle > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: vp.cpuThrottle });
      await page.goto(`${base}/?debug=1`, { waitUntil: "networkidle" });
      await page.waitForTimeout(1500);
      const m = await sectionMetrics(page);
      const pre = m["pre-match"];
      const samples = {};
      // Globe move: sample while scrolling through it, not parked.
      await jumpTo(page, pre.top);
      const moveStart = Date.now();
      const scrollPromise = scrollTo(page, vp, pre.top + (pre.h - m.vh) * 0.7, 3000);
      await page.waitForTimeout(1800);
      samples.globeMove = await page.evaluate(() => {
        const aside = document.querySelector('aside[aria-label="Renderer debug telemetry"]');
        const spans = aside ? [...aside.querySelectorAll("span")].map((s) => s.textContent?.trim() ?? "") : [];
        const i = spans.indexOf("FPS");
        return i >= 0 ? Number(spans[i + 1]) : null;
      });
      await scrollPromise;
      samples.globeMoveMs = Date.now() - moveStart;
      await jumpTo(page, m["team-sheet"].top);
      samples.teamSheet = await readFps(page);
      results.runs[vp.name] = { cpuThrottle: vp.cpuThrottle, dpr: vp.dpr, ...samples };
      console.log(`[${vp.name}] fps`, samples);
      await ctx.close();
    }
  }

  await browser.close();
  fs.writeFileSync(path.join(outDir, "fps.json"), JSON.stringify(results, null, 2) + "\n");
  console.log(`Saved capture to ${outDir}`);
} finally {
  srv.kill("SIGTERM");
}
