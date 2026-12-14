#!/usr/bin/env node
/**
 * Final v1 captures (Phase 5): a screenshot of every section at 1440x900 and 390x844 (the opening
 * and the arrival for section 0; the live shot and the replay for the first half), a contact sheet
 * per width, and a 60-second full-scroll video per width (H.264 MP4 at 30 fps).
 * Against a production server: BASE_URL (default http://127.0.0.1:3111). Writes docs/final/.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import sharp from "sharp";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const out = "docs/final";
const VIDEO_MS = 60_000;
await fs.mkdir(`${out}/stills`, { recursive: true });

const shotY = (id, p) => `(() => { const r = document.getElementById('shot-${id}').getBoundingClientRect(); const top = r.top + scrollY, vh = innerHeight; return Math.round(top - 0.675*vh + ${p}*((top + r.height - vh) - (top - 0.675*vh))); })()`;
const secY = (id, f) => `(() => { const s = document.getElementById('${id}'); return Math.round(s.offsetTop - innerHeight/2 + ${f}*s.offsetHeight); })()`;
const preY = (t) => `(() => { const s = document.getElementById('pre-match'); return Math.round(${t} * (s.offsetHeight - innerHeight)); })()`;

const SHOTS = [
  ["00-pre-match-kween", preY(0), 2500],
  ["01-pre-match-arrival", preY(0.97), 3000],
  ["02-team-news", secY("team-news", 0.45), 2500],
  ["03-team-sheet", secY("team-sheet", 0.4), 3000],
  ["04-first-half-gripper-live", shotY("gripper-live", 0.55), 2200],
  ["05-first-half-gripper-replay", shotY("gripper-replay", 0.8), 3000],
  ["06-half-time", secY("half-time", 0.45), 3000],
  ["07-second-half", secY("second-half", 0.3), 2500],
  ["08-home-end", secY("home-end", 0.45), 3000],
  ["09-stoppage-time", secY("stoppage-time", 0.45), 2500],
  ["10-full-time", `document.documentElement.scrollHeight - innerHeight`, 3500],
];

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    // Stills.
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__descentMap?.loaded?.() ?? true, null, { timeout: 30_000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const files = [];
    for (const [name, expr, wait] of SHOTS) {
      await page.evaluate((y) => window.scrollTo(0, y), await page.evaluate(expr));
      await page.waitForTimeout(wait);
      const file = `${out}/stills/${name}-${width}.jpg`;
      await sharp(await page.screenshot({ type: "png" })).jpeg({ quality: 80 }).toFile(file);
      files.push(file);
    }
    await page.close();
    const cw = width === 390 ? 195 : 360;
    const ch = Math.round((cw * height) / width);
    const cols = width === 390 ? 6 : 4;
    const rows = Math.ceil(files.length / cols);
    const tiles = await Promise.all(files.map((f) => sharp(f).resize(cw, ch).toBuffer()));
    await sharp({ create: { width: cols * (cw + 4) + 4, height: rows * (ch + 4) + 4, channels: 3, background: "#ffffff" } })
      .composite(tiles.map((input, i) => ({ input, left: 4 + (i % cols) * (cw + 4), top: 4 + Math.floor(i / cols) * (ch + 4) })))
      .jpeg({ quality: 80 }).toFile(`${out}/contact-${width}.jpg`);

    // 60-second full scroll, one rAF clock, linear in page position.
    const dir = `.cache/final-video-${width}`;
    await fs.rm(dir, { recursive: true, force: true });
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, recordVideo: { dir, size: { width, height } } });
    const vp = await ctx.newPage();
    await vp.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    await vp.waitForTimeout(2000);
    const lead = await vp.evaluate(() => performance.now());
    await vp.evaluate((ms) => new Promise((resolve) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / ms);
        window.scrollTo(0, max * p);
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    }), VIDEO_MS);
    await vp.waitForTimeout(1500);
    const video = vp.video();
    await ctx.close();
    const raw = `${dir}/raw.webm`;
    await video.saveAs(raw);
    // Trim the load wait so the clip starts on the opening frame; 61.5 s keeps the full-time hold.
    const startS = Math.max(0, (lead - 200) / 1000).toFixed(2);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", startS, "-i", raw, "-t", "61.5", "-r", "30", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", width === 390 ? "26" : "28", "-preset", "slow", "-movflags", "+faststart", `${out}/full-scroll-${width}.mp4`]);
    console.log("captured", width);
  }
} finally {
  await browser.close();
}
