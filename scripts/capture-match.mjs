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
/** Scroll y with the section's point at fraction f crossing the viewport centre (scorebug progress f). */
const secY = (id, f) => `(() => { const s = document.getElementById('${id}'); return Math.round(s.offsetTop - innerHeight/2 + ${f}*s.offsetHeight); })()`;
const spellY = (id) => `(() => { const a = document.querySelector('[data-spell=${id}]'); return Math.round(a.getBoundingClientRect().top + scrollY - innerHeight*0.25); })()`;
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
  "half-time": [
    ["01-arrive", secY("half-time", 0.08), 2200],
    ["02-copy", secY("half-time", 0.45), 1600],
    ["03-leave", secY("half-time", 0.9), 1400],
  ],
  "second-half": [
    ["01-restart", secY("second-half", 0.02), 2200],
    ["02-airtel", spellY("airtel"), 1600],
    ["03-transfer", spellY("stetson"), 1600],
    ["04-first-team", spellY("honors"), 1600],
    ["05-loan-salvation-army", spellY("salvation-army"), 1600],
    ["06-loan-adventhealth", spellY("adventhealth"), 1600],
    ["07-blocks", `document.getElementById('armband-heading').getBoundingClientRect().top + scrollY - innerHeight*0.3`, 1600],
  ],
  "home-end": [
    ["01-turn", secY("home-end", 0.06), 1200],
    ["02-stand", secY("home-end", 0.2), 2200],
    ["03-copy", secY("home-end", 0.55), 1600],
  ],
  "stoppage-time": [
    ["01-board", secY("stoppage-time", 0.15), 2200],
    ["02-90-plus", secY("stoppage-time", 0.6), 1400],
  ],
  "full-time": [
    ["01-lights-coming-up", `document.getElementById('full-time').offsetTop - innerHeight*0.6`, 1400],
    ["02-dusk", secY("full-time", 0.2), 2200],
    ["03-contact", secY("full-time", 0.62), 1800],
    ["04-footer", `document.documentElement.scrollHeight`, 1200],
  ],
};

/** Reduced-motion beats (still route): replays for section 3, the settled section otherwise. */
const REDUCED = {
  "first-half": ["gripper", "mukwano", "floor"].map((m) => [m, shotY(`${m}-replay`, 0.6)]),
  "half-time": [["still", secY("half-time", 0.45)]],
  "second-half": [["still", spellY("stetson")]],
  "home-end": [["still", secY("home-end", 0.55)]],
  "stoppage-time": [["still", secY("stoppage-time", 0.4)]],
  "full-time": [["still", secY("full-time", 0.62)]],
};

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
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
    const cols = Math.min(files.length, width === 390 ? 9 : 5);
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
    await rm.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    for (const [m, expr] of REDUCED[section]) {
      await rm.evaluate((y) => window.scrollTo(0, y), await rm.evaluate(expr));
      await rm.waitForTimeout(900);
      await sharp(await rm.screenshot({ type: "png" })).jpeg({ quality: 78 }).toFile(`${out}/${section}-${width}-reduced-${m}.jpg`);
    }
    await rm.close();
  }
} finally {
  await browser.close();
}
