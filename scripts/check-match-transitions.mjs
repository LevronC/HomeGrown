#!/usr/bin/env node
/**
 * Section 3 onwards transition gate (part of `npm run check:transitions`; BASE_URL default
 * http://127.0.0.1:3111, a `next start` of a production build).
 *
 * 1. Steps through every section 3 beat at 1440 and 390 (kickoff cut, live, wipe, replay, wipe out,
 *    board, HT) and checks each frame: no blank black or paper-only screenshot; the shot on screen
 *    follows the camera grammar (live play only on the main camera, west side; the east reverse
 *    angle only in a replay and labelled "Reverse-angle replay"); broadcast graphics match the shot;
 *    every replay cut landed while the wipe covered the whole frame; the clock starts at 0:00, never
 *    runs backwards, reads 12', 31' and 44' at the moments, shows 45+n and ends on HT.
 * 2. Settles on each replay and checks every telestration label is shown, in the viewport, and that
 *    labels do not overlap.
 * 3. Jump safety: scorebug section links (forward and back), reload mid-page in a replay (no wipe on
 *    load, right shot), resizing across 768 px while in a replay. No console errors or page errors.
 * 4. Reduced motion: the still route shows the replay still with every label as DOM text.
 *
 * Writes docs/match/transitions-<build>.json and exits 1 on any failure.
 */
import fs from "node:fs/promises";
import sharp from "sharp";
import { chromium } from "playwright";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3111";
const failures = [];
const report = { steps: {}, labels: {}, jumps: {}, reduced: {} };
const fail = (where, msg, extra) => failures.push({ where, msg, ...(extra ? { extra } : {}) });

// Warnings that are not ours to fix (three/R3F deprecation, GPU readback notes, font preload hints).
const BENIGN = [/THREE\.Clock: This module has been deprecated/, /performance warning: READ-usage buffer/, /was preloaded using link preload but not used/, /GPU stall due to ReadPixels/, /Automatic fallback to software WebGL/];
const MAIN = "main";
const FIRST_HALF_SHOTS = new Set(["first-half", "board", ...["gripper", "mukwano", "floor"].flatMap((m) => [`${m}-live`, `${m}-replay`])]);

async function shares(png) {
  const { data } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let paper = 0, black = 0, n = 0;
  for (let j = 0; j < data.length; j += 12) {
    n++;
    if (Math.abs(data[j] - 236) < 6 && Math.abs(data[j + 1] - 232) < 6 && Math.abs(data[j + 2] - 224) < 6) paper++;
    if (data[j] + data[j + 1] + data[j + 2] < 8) black++;
  }
  return { paper: paper / n, black: black / n };
}

function clockSeconds(label) {
  if (!label) return null;
  if (label === "HT") return 1e6;
  if (label.includes("+")) return 45 * 60 + Number(label.split("+")[1]) * 60;
  if (!label.includes(":")) return null;
  const [m, s] = label.split(":").map(Number);
  return m * 60 + s;
}

function watchConsole(page, where) {
  const errors = [];
  page.on("console", (m) => {
    if (m.type() !== "error" && m.type() !== "warning") return;
    const text = m.text();
    if (BENIGN.some((re) => re.test(text))) return;
    errors.push(`${m.type()}: ${text.slice(0, 240)}`);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 240)}`));
  return () => {
    if (errors.length) fail(where, "console errors", errors.slice(0, 10));
    return errors;
  };
}

const frames = (page, n = 3) => page.evaluate((n) => new Promise((r) => { const s = (k) => (k ? requestAnimationFrame(() => s(k - 1)) : r()); s(n); }), n);

const sample = (page) =>
  page.evaluate(() => {
    const clock = document.querySelector("button[aria-controls] span.bg-black")?.textContent ?? null;
    const bc = document.querySelector("[data-broadcast]");
    const bug = document.querySelector("[data-replay-bug]")?.textContent ?? null;
    const ws = window.__wipeState?.();
    return { pending: ws ? ws.shown !== ws.target : false, shot: window.__liveShot ?? null, clock, broadcast: bc?.getAttribute("data-broadcast") ?? null, move: bc?.getAttribute("data-move") ?? null, bug, wipes: (window.__wipeLog ?? []).length, active: document.querySelector('button[aria-controls] span.truncate')?.textContent ?? null };
  });

/** Scroll y for a shot at play progress p (same window as the play trigger: top at 67.5% to bottom at the bottom). */
const shotY = (page, id, p) =>
  page.evaluate(([id, p]) => {
    const r = document.getElementById(`shot-${id}`).getBoundingClientRect();
    const top = r.top + scrollY, vh = innerHeight;
    const s0 = top - 0.675 * vh, s1 = top + r.height - vh;
    return Math.round(s0 + p * (s1 - s0));
  }, [id, p]);

await fs.mkdir("docs/match", { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal"] });
let build = "normal";
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const where = `${width}`;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
    const done = watchConsole(page, `${where} step-through`);
    await page.goto(base, { waitUntil: "networkidle" });
    const range = await page.evaluate(() => {
      const s = document.getElementById("first-half");
      return [s.offsetTop - innerHeight, s.offsetTop + s.offsetHeight - innerHeight * 0.4];
    });
    await page.evaluate((y) => window.scrollTo(0, y), range[0]);
    await page.waitForTimeout(1600);
    // The handover probe only exists in the NEXT_PUBLIC_PRESERVE_BUFFER=1 test build.
    if (await page.evaluate(() => window.__handoverProbe !== undefined)) build = "test-flag";

    // 1. Step through section 3.
    const STEPS = Number(process.env.STEPS ?? 220);
    const steps = [];
    let prevClock = -1;
    const minutesSeen = new Set();
    for (let i = 0; i <= STEPS; i++) {
      const y = Math.round(range[0] + ((range[1] - range[0]) * i) / STEPS);
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await frames(page, 3);
      const s = await sample(page);
      const png = await page.screenshot({ type: "png" });
      const sh = await shares(png);
      steps.push({ i, y, ...s, ...sh });
      const at = `${where} step ${i}`;
      if (sh.black > 0.95) fail(at, "blank black screenshot");
      if (sh.paper > 0.9) fail(at, "paper-only screenshot");
      const shot = s.shot;
      if (shot && s.active === "First half" && FIRST_HALF_SHOTS.has(shot.shotId)) {
        if (!shot.replay && shot.shotId !== "first-half" && shot.presetId !== MAIN) fail(at, `live play on ${shot.presetId}, not the main camera`);
        if (shot.presetId === "reverse" && !shot.replay) fail(at, "reverse angle used in live play");
        if (shot.moveId && s.broadcast !== (shot.replay ? "replay" : "live")) {
          // Graphics follow the latch through React; allow the one frame it takes to commit.
          await frames(page, 2);
          const again = await sample(page);
          if (again.broadcast !== (again.shot?.replay ? "replay" : "live")) fail(at, `graphics show ${again.broadcast} on a ${again.shot?.replay ? "replay" : "live"} shot`);
        }
        if (shot.presetId === "reverse" && s.bug && !/Reverse-angle replay/.test(s.bug)) fail(at, "reverse angle not labelled");
      }
      const c = clockSeconds(s.clock);
      if (s.active === "First half" && c !== null) {
        if (c < prevClock) fail(at, `clock ran backwards: ${s.clock}`);
        prevClock = Math.max(prevClock, c);
        if (s.shot?.shotId?.endsWith("-live")) minutesSeen.add(`${s.shot.moveId}:${Math.floor(c / 60)}`);
      }
    }
    report.steps[where] = steps;
    const firstHalfClocks = steps.filter((s) => s.active === "First half").map((s) => s.clock);
    if (!firstHalfClocks.some((c) => /^45\+\d$/.test(c ?? ""))) fail(where, "no 45+n stoppage on the clock");
    if (firstHalfClocks.at(-1) !== "HT") fail(where, `first half ends on ${firstHalfClocks.at(-1)}, not HT`);
    // Live beats read the moment's minute (12', 31', 44'). Samples taken while a wipe is still due
    // (the scroll has crossed a cut, the latch switches ~130 ms later) are left out.
    for (const [move, minute] of [["gripper", 12], ["mukwano", 31], ["floor", 44]]) {
      const live = steps.filter((st) => st.active === "First half" && !st.pending && st.shot?.shotId === `${move}-live`).map((st) => Math.floor(clockSeconds(st.clock) / 60));
      const onMinute = live.filter((m) => m === minute).length;
      if (!live.length || onMinute / live.length < 0.8) fail(where, `${move} live beat reads ${minute}' in ${onMinute} of ${live.length} samples`, live);
      if (live.some((m) => m < minute - 1 || m > minute + 1)) fail(where, `${move} live beat clock far off ${minute}'`, live);
    }
    // Kickoff: 0:00 as the section's top reaches the centre (the scorebug's phase start).
    await page.evaluate(() => { const s = document.getElementById("first-half"); window.scrollTo(0, s.offsetTop - innerHeight / 2 + 2); });
    await page.waitForTimeout(500);
    const kickoff = await sample(page);
    if (kickoff.active !== "First half" || !/^0:0\d$/.test(kickoff.clock ?? "")) fail(where, `kickoff clock reads ${kickoff.clock} (${kickoff.active})`);
    const log = await page.evaluate(() => window.__wipeLog ?? []);
    if (!log.length) fail(where, "no replay wipe ran");
    for (const w of log) if (!w.covered) fail(where, "a replay cut landed while the wipe did not cover the frame", w);
    report.steps[`${where}-wipes`] = log;

    // 2. Telestration labels on each settled replay.
    for (const move of ["gripper", "mukwano", "floor"]) {
      await page.evaluate((y) => window.scrollTo(0, y), await shotY(page, `${move}-replay`, 0.8));
      await page.waitForTimeout(2600);
      const labels = await page.evaluate((move) => {
        const out = [];
        document.querySelectorAll("[data-scene-labels] > div").forEach((el) => {
          const inner = el.firstElementChild?.firstElementChild;
          if (!inner || el.style.display !== "block") return;
          const r = inner.getBoundingClientRect();
          out.push({ state: el.dataset.state, text: inner.textContent, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
        });
        const key = document.querySelector("[data-move-key]");
        const keyShown = key && getComputedStyle(key).display !== "none" ? key.querySelectorAll('li[data-state="in"]').length : null;
        return { move, shot: window.__liveShot, labels: out, keyShown };
      }, move);
      report.labels[`${where}-${move}`] = labels;
      const expected = { gripper: 6, mukwano: 6, floor: 5 }[move];
      const shown = labels.labels.filter((l) => l.state === "in");
      if (!labels.shot?.replay || labels.shot.moveId !== move) fail(`${where} ${move}`, "replay not on screen", labels.shot);
      if (shown.length !== expected) fail(`${where} ${move}`, `${shown.length} of ${expected} telestration labels shown`);
      if (labels.keyShown !== null && labels.keyShown !== shown.length) fail(`${where} ${move}`, `phone key shows ${labels.keyShown} steps, pitch shows ${shown.length}`);
      for (const l of shown) if (l.left < 0 || l.top < 0 || l.right > width || l.bottom > height) fail(`${where} ${move}`, `label outside the viewport: ${l.text}`, l);
      for (let a = 0; a < shown.length; a++) for (let b = a + 1; b < shown.length; b++) {
        const A = shown[a], B = shown[b];
        if (A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1) fail(`${where} ${move}`, `labels overlap: "${A.text}" and "${B.text}"`);
      }
    }
    done();

    // 3. Jump safety.
    const jumps = [];
    const navTo = async (label) => {
      const bug = page.locator("button[aria-controls]").first();
      if ((await bug.getAttribute("tabindex")) === "-1") {
        fail(`${where} section links`, `scorebug hidden before jumping to ${label}`, await sample(page));
        return null;
      }
      await bug.click();
      await page.getByRole("navigation", { name: "Matchday sections" }).getByRole("button", { name: new RegExp(`^${label}`) }).click();
      await page.waitForTimeout(2600);
      const s = await sample(page);
      jumps.push({ to: label, ...s });
      return s;
    };
    const doneNav = watchConsole(page, `${where} section links`);
    // Pre-match last: by design the scorebug is hidden over the globe until the stadium arrives.
    for (const label of ["Team sheet", "First half", "Full time", "First half", "Half-time", "First half", "Pre-match"]) await navTo(label);
    doneNav();
    report.jumps[`${where}-links`] = jumps;

    const reloadWhere = `${where} reload mid-replay`;
    await page.evaluate((y) => window.scrollTo(0, y), await shotY(page, "mukwano-replay", 0.6));
    await page.waitForTimeout(1500);
    const doneReload = watchConsole(page, reloadWhere);
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    const afterReload = await sample(page);
    report.jumps[`${where}-reload`] = afterReload;
    if (afterReload.shot?.shotId !== "mukwano-replay") fail(reloadWhere, `shot after reload is ${afterReload.shot?.shotId}`);
    if (afterReload.wipes !== 0) fail(reloadWhere, `${afterReload.wipes} wipe(s) played on load`);
    doneReload();
    await page.close();
  }

  // Resize across 768 px while in a replay (one page, both directions).
  {
    const where = "resize across 768";
    const page = await browser.newPage({ viewport: { width: 900, height: 860 } });
    const done = watchConsole(page, where);
    await page.goto(base, { waitUntil: "networkidle" });
    await page.evaluate((y) => window.scrollTo(0, y), await shotY(page, "gripper-replay", 0.8));
    await page.waitForTimeout(2200);
    const seq = [];
    for (const w of [700, 900, 500, 1100, 760, 780]) {
      await page.setViewportSize({ width: w, height: 860 });
      await page.waitForTimeout(900);
      const s = await sample(page);
      seq.push({ width: w, ...s });
      if (!s.shot?.replay) fail(`${where} ${w}`, "replay lost after resize", s.shot);
    }
    report.jumps.resize = seq;
    done();
    await page.close();
  }

  // 4. Reduced motion: still route with DOM labels.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const where = `${width} reduced motion`;
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    const done = watchConsole(page, where);
    await page.goto(base, { waitUntil: "networkidle" });
    for (const move of ["gripper", "mukwano", "floor"]) {
      await page.evaluate((y) => window.scrollTo(0, y), await shotY(page, `${move}-replay`, 0.5));
      await page.waitForTimeout(900);
      const s = await page.evaluate(() => {
        const still = document.querySelector("[data-shot-still]");
        const labels = [...(still?.querySelectorAll(":scope > div") ?? [])].map((el) => {
          const r = el.getBoundingClientRect();
          return { text: el.textContent, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        });
        const img = still?.querySelector("img.still-in");
        const key = document.querySelector("[data-move-key]");
        const keyShown = key && getComputedStyle(key).display !== "none" ? key.querySelectorAll('li[data-state="in"]').length : null;
        return { keyShown, still: still?.getAttribute("data-shot-still"), labels, img: img?.getAttribute("src"), loaded: img?.complete && img?.naturalWidth > 0, contexts: document.querySelectorAll("canvas").length };
      });
      report.reduced[`${width}-${move}`] = s;
      const expected = { gripper: 6, mukwano: 6, floor: 5 }[move];
      if (s.still !== move) fail(`${where} ${move}`, `still route shows ${s.still}`);
      if (s.labels.length !== expected) fail(`${where} ${move}`, `${s.labels.length} of ${expected} DOM labels`);
      if (s.keyShown !== null && s.keyShown !== expected) fail(`${where} ${move}`, `phone key shows ${s.keyShown} of ${expected} steps`);
      if (!s.loaded) fail(`${where} ${move}`, `replay still not loaded (${s.img})`);
      for (const l of s.labels) if (l.left < 0 || l.top < 0 || l.right > width || l.bottom > height) fail(`${where} ${move}`, `label outside the viewport: ${l.text}`);
    }
    done();
    await page.close();
  }
} finally {
  await browser.close();
}

await fs.mkdir("docs/match", { recursive: true });
await fs.writeFile(`docs/match/transitions-${build}.json`, JSON.stringify({ build, failures, report }, null, 1) + "\n");
console.log(`Section 3 transitions (${build} build): ${failures.length} failures`);
if (failures.length) {
  console.log(JSON.stringify(failures.slice(0, 25), null, 1));
  process.exitCode = 1;
}
