#!/usr/bin/env node
/**
 * Headless frame-rate stand-in for the real-device ?debug=1 numbers (NOT a substitute for a laptop
 * and a phone). Against a production server (BASE_URL, default http://127.0.0.1:3111), measures
 * requestAnimationFrame intervals while the page scrolls steadily through three moments:
 *   globe (section 0 pull-out), the Gripper replay (section 3), full time (section 8, dusk).
 * 1440 x 900 runs unthrottled ("laptop"); 390 x 844 runs with 4x CPU throttling ("phone" proxy).
 * The GPU is this machine's (Metal ANGLE), so the phone proxy is optimistic on GPU-bound frames.
 * Writes docs/final/fps.json.
 */
import fs from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const MOMENTS = {
  globe: `(() => { const s = document.getElementById('pre-match'); const r = s.offsetHeight - innerHeight; return [s.offsetTop + r * 0.04, s.offsetTop + r * 0.2]; })()`,
  "gripper-replay": `(() => { const r = document.getElementById('shot-gripper-replay').getBoundingClientRect(); const top = r.top + scrollY; return [top - innerHeight * 0.6, top + r.height - innerHeight]; })()`,
  "full-time": `(() => { const s = document.getElementById('full-time'); return [s.offsetTop - innerHeight, s.offsetTop + s.offsetHeight * 0.6 - innerHeight]; })()`,
};

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
const report = { note: "Headless Chromium on the build machine, not real devices. 390 uses 4x CPU throttling.", runs: {} };
try {
  for (const [label, width, height, throttle] of [["laptop-1440", 1440, 900, 1], ["phone-proxy-390", 390, 844, 4]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width === 390 ? 2 : 1 });
    const cdp = await page.context().newCDPSession(page);
    await page.goto(`${base}/?debug=1`, { waitUntil: "networkidle" });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    for (const [moment, expr] of Object.entries(MOMENTS)) {
      const [from, to] = await page.evaluate(expr);
      await page.evaluate((y) => window.scrollTo(0, y), from);
      await page.waitForTimeout(2500);
      const r = await page.evaluate(([from, to]) => new Promise((resolve) => {
        const dts = [];
        const start = performance.now();
        let last = start;
        const DURATION = 4000;
        const step = (now) => {
          dts.push(now - last);
          last = now;
          const t = Math.min(1, (now - start) / DURATION);
          window.scrollTo(0, from + (to - from) * t);
          if (t < 1) requestAnimationFrame(step);
          else resolve(dts.slice(2));
        };
        requestAnimationFrame(step);
      }), [from, to]);
      const sorted = [...r].sort((a, b) => a - b);
      const mean = r.reduce((a, b) => a + b, 0) / r.length;
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      const long = r.filter((d) => d > 50).length;
      report.runs[`${label} ${moment}`] = { frames: r.length, fps: +(1000 / mean).toFixed(1), p95FrameMs: +p95.toFixed(1), framesOver50ms: long };
      console.log(label, moment, report.runs[`${label} ${moment}`]);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.mkdir("docs/final", { recursive: true });
await fs.writeFile("docs/final/fps.json", JSON.stringify(report, null, 1) + "\n");
