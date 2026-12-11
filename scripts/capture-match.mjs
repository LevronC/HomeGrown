#!/usr/bin/env node
/**
 * Review captures for Phase 4 sections, at 1440x900 and 390x844 (BASE_URL default
 * http://127.0.0.1:3111, a production `next start`). Writes docs/match/<section>-<width>-<beat>.jpg,
 * a contact sheet per section and width, and the reduced-motion replays.
 *
 * Usage: node scripts/capture-match.mjs [section=first-half]
 */
import fs from "node:fs/promises";
import sharp from "sharp";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const section = process.argv[2] ?? "first-half";
const out = "docs/match";
await fs.mkdir(out, { recursive: true });

/** Scroll y for a shot at play progress p (top at 67.5% to bottom at the bottom). */
const shotY = (id, p) => `(() => { const r = document.getElementById('shot-${id}').getBoundingClientRect(); const top = r.top + scrollY, vh = innerHeight; return Math.round(top - 0.675*vh + ${p}*((top + r.height - vh) - (top - 0.675*vh))); })()`;
const panelY = (m) => `(() => { const a = document.querySelector('[data-moment=${m}] .reveal'); return Math.round(a.getBoundingClientRect().top + scrollY - innerHeight*0.12); })()`;

const BEATS = {
  "first-half": [
    ["01-kickoff", `document.getElementById('first-half').offsetTop - innerHeight*0.15`, 2200],
    ...["gripper", "mukwano", "floor"].flatMap((m, i) => [
      [`${String(i * 5 + 2).padStart(2, "0")}-${m}-live`, shotY(`${m}-live`, 0.55), 1800],
      [`${String(i * 5 + 3).padStart(2, "0")}-${m}-replay-drawing`, shotY(`${m}-replay`, 0.3), 750],
      [`${String(i * 5 + 4).padStart(2, "0")}-${m}-replay`, shotY(`${m}-replay`, 0.8), 2600],
      [`${String(i * 5 + 5).padStart(2, "0")}-${m}-copy`, panelY(m), 1600],
    ]),
    ["17-added-time", shotY("board", 0.3), 1500],
    ["18-half-time", shotY("board", 0.95), 1500],
  ],
};

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    const files = [];
    for (const [name, expr, wait] of BEATS[section]) {
      await page.evaluate((y) => window.scrollTo(0, y), await page.evaluate(expr));
      await page.waitForTimeout(wait);
      const file = `${out}/${section}-${width}-${name}.jpg`;
      await sharp(await page.screenshot({ type: "png" })).jpeg({ quality: 78 }).toFile(file);
      files.push(file);
    }
    await page.close();

    // Contact sheet: every beat in order.
    const cw = width === 390 ? 195 : 360;
    const cols = width === 390 ? 9 : 5;
    const tiles = [];
    let th = 0;
    for (const [i, f] of files.entries()) {
      const img = await sharp(f).resize(cw).toBuffer();
      th = (await sharp(img).metadata()).height;
      tiles.push({ input: img, left: (i % cols) * (cw + 4), top: Math.floor(i / cols) * (th + 4) });
    }
    await sharp({ create: { width: cols * (cw + 4), height: Math.ceil(files.length / cols) * (th + 4), channels: 3, background: "#ffffff" } })
      .composite(tiles)
      .jpeg({ quality: 76 })
      .toFile(`${out}/${section}-${width}-sheet.jpg`);
    console.log(`${section} ${width}: ${files.length} beats + sheet`);

    // Reduced motion: the still route on each replay.
    const rm = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await rm.goto(base, { waitUntil: "networkidle" });
    for (const m of ["gripper", "mukwano", "floor"]) {
      await rm.evaluate((y) => window.scrollTo(0, y), await rm.evaluate(shotY(`${m}-replay`, 0.6)));
      await rm.waitForTimeout(900);
      await sharp(await rm.screenshot({ type: "png" })).jpeg({ quality: 78 }).toFile(`${out}/${section}-${width}-reduced-${m}.jpg`);
    }
    await rm.close();
  }
} finally {
  await browser.close();
}
