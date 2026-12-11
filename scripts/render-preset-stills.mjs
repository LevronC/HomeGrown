#!/usr/bin/env node
/**
 * Renders a static fallback still for every camera preset from the R3F scene
 * into public/stills/<preset>.png, plus 1440x900 and 390x844 gate screenshots
 * into docs/ref/presets/.
 *
 * Also renders the section 3 replay stills (telestration drawn, no text: labels stay DOM) into
 * public/stills/moves/<move>-<1440|390>.webp for the still route (reduced motion, no WebGL), and a
 * portrait still per preset (public/stills/<preset>-390.webp, the preset's portrait frame).
 *
 * Usage:
 *   node scripts/render-preset-stills.mjs            # presets and moves
 *   node scripts/render-preset-stills.mjs --moves    # section 3 move stills only
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const playwrightPath = [
  "/Users/levicheptoyek/Cheptoyek_Levi_Portfolio/node_modules/playwright",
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

const PRESETS = [
  "globe-elgon",
  "aerial",
  "main",
  "tight",
  "high-tactical",
  "18yd-south",
  "18yd-north",
  "behind-goal-south",
  "behind-goal-north",
  "reverse",
  "half-time",
  "second-half",
  "home-end",
  "dusk",
];

// Section 3 replays: move id -> replay preset at 1440 and on portrait screens
// (src/lib/sections/registry.ts, first-half shots: every portrait replay is from behind the goal).
const MOVES = {
  gripper: { 1440: "high-tactical", 390: "behind-goal-south" },
  mukwano: { 1440: "reverse", 390: "behind-goal-south" },
  floor: { 1440: "behind-goal-south", 390: "behind-goal-south" },
};
// Keep in step with PORTRAIT_STILL_PRESETS (src/lib/stadium/stills.ts); a test checks the files match.
const PORTRAIT_STILLS = new Set(["aerial", "main", "tight", "behind-goal-south", "half-time", "second-half", "home-end", "dusk"]);
const movesOnly = process.argv.includes("--moves");

const projDir = process.cwd();
const stillsDir = path.join(projDir, "public/stills");
const gateDir = path.join(projDir, "docs/ref/presets");
fs.mkdirSync(stillsDir, { recursive: true });
fs.mkdirSync(gateDir, { recursive: true });

const port = 3098;
if (!fs.existsSync(path.join(projDir, ".next/BUILD_ID"))) {
  const { execSync } = await import("node:child_process");
  execSync("npm run build", { cwd: projDir, stdio: "inherit" });
}
const srv = spawn("npx", ["next", "start", "-p", String(port)], {
  cwd: projDir,
  stdio: ["ignore", "pipe", "pipe"],
});

async function waitReady(url) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Dev server timed out");
}

try {
  await waitReady(`http://127.0.0.1:${port}/`);

  const browser = await chromium.launch({
    args: ["--enable-webgl"],
  });

  const ctxDesktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageDesktop = await ctxDesktop.newPage();

  const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pageMobile = await ctxMobile.newPage();

  const sharp = (await import("sharp")).default;
  const movesDir = path.join(stillsDir, "moves");
  fs.mkdirSync(movesDir, { recursive: true });
  for (const [move, presets] of Object.entries(MOVES)) {
    for (const [page, width] of [[pageDesktop, 1440], [pageMobile, 390]]) {
      const preset = presets[width];
      await page.goto(`http://127.0.0.1:${port}/?preset=${preset}&still=1&move=${move}`, { waitUntil: "networkidle" });
      await page.waitForSelector('[data-still-ready="true"]', { timeout: 15000 });
      await page.waitForTimeout(600);
      const png = await page.screenshot({ type: "png" });
      const file = path.join(movesDir, `${move}-${width}.webp`);
      await sharp(png).webp({ quality: 82 }).toFile(file);
      console.log(`Rendered move still: ${move} on ${preset} (${width}) ${fs.statSync(file).size} bytes`);
    }
  }

  for (const preset of movesOnly ? [] : PRESETS) {
    // 1. Clean still for public/stills/<preset>.png (fallback for reduced motion / no-WebGL)
    const stillUrl = `http://127.0.0.1:${port}/?preset=${preset}&still=1`;
    await pageDesktop.goto(stillUrl, { waitUntil: "networkidle" });
    await pageDesktop.waitForSelector('[data-still-ready="true"]', { timeout: 15000 });
    await pageDesktop.waitForTimeout(400);
    await pageDesktop.screenshot({ path: path.join(stillsDir, `${preset}.png`) });

    // 1b. Portrait still (390 x 844, the preset's portrait frame) for phones on the still route,
    // only for presets a phone can show (PORTRAIT_STILL_PRESETS in src/lib/stadium/stills.ts).
    if (PORTRAIT_STILLS.has(preset)) {
    await pageMobile.goto(stillUrl, { waitUntil: "networkidle" });
    await pageMobile.waitForSelector('[data-still-ready="true"]', { timeout: 15000 });
    await pageMobile.waitForTimeout(400);
    await sharp(await pageMobile.screenshot({ type: "png" })).webp({ quality: 82 }).toFile(path.join(stillsDir, `${preset}-390.webp`));
    }

    // 2. Desktop 1440 gate screenshot with full shell & overlays
    const extra =
      preset === "high-tactical" ? "&passingMove=1" : "";
    const gateUrl = `http://127.0.0.1:${port}/?preset=${preset}${extra}`;
    await pageDesktop.goto(gateUrl, { waitUntil: "networkidle" });
    await pageDesktop.waitForTimeout(550);
    await pageDesktop.screenshot({ path: path.join(gateDir, `${preset}-1440.png`) });

    // 3. Mobile 390 gate screenshot
    await pageMobile.goto(gateUrl, { waitUntil: "networkidle" });
    await pageMobile.waitForTimeout(550);
    await pageMobile.screenshot({ path: path.join(gateDir, `${preset}-390.png`) });

    console.log(`Rendered preset: ${preset}`);
  }

  await ctxDesktop.close();
  await ctxMobile.close();
  await browser.close();
} finally {
  srv.kill("SIGTERM");
}
