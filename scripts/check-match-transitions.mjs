#!/usr/bin/env node
/**
 * Sections 3 to 8 transition gate (part of `npm run check:transitions`; BASE_URL default
 * http://127.0.0.1:3111, a `next start` of a production build).
 *
 * 1. Steps through every section 3 beat at 1440 and 390 (kickoff cut, live, wipe, replay, wipe out,
 *    board, HT) and checks each frame: no blank black or paper-only screenshot; the shot on screen
 *    follows the camera grammar (live play only on the main camera, west side; the east reverse
 *    angle only in a replay and labelled "Reverse-angle replay"); broadcast graphics match the shot;
 *    every replay cut landed while the wipe covered the whole frame; the clock starts at 0:00, never
 *    runs backwards, reads 12', 31' and 39' at the moments, shows 45+n and ends on HT.
 * 2. Settles on each replay and checks every telestration label is shown, in the viewport, and that
 *    labels do not overlap.
 * 3. Jump safety: scorebug section links (forward and back), reload mid-page in a replay (no wipe on
 *    load, right shot), resizing across 768 px while in a replay. No console errors or page errors.
 * 4. Reduced motion: the still route shows the replay still with every label as DOM text.
 * 5. Sections 4 to 8 at 1440 and 390: no blank frames; the clock holds HT, restarts at 45:00, runs
 *    without going backwards to 90:00, 90+1 to 90+3, then FT; each section settles on its camera;
 *    dusk only at full time, with the floodlights coming up part-way before fully on; the email copy
 *    button and the footer credits; jumps between every later section; reload mid-section; resize
 *    across 768 px at full time; the simulator embed shield (scroll passes over it, click, Done, Enter,
 *    Esc, pointer leave); reduced-motion stills for every later section.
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
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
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
    // Live beats read the moment's minute (12', 31', 39'). Samples taken while a wipe is still due
    // (the scroll has crossed a cut, the latch switches ~130 ms later) are left out.
    for (const [move, minute] of [["gripper", 12], ["mukwano", 31], ["floor", 39]]) {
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
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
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
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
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

  // 5. Sections 4 to 8: step-through, clock, cameras, floodlights, jumps, reload, resize, reduced motion.
  const LATER = ["half-time", "second-half", "home-end", "stoppage-time", "full-time"];
  const LABEL = { "half-time": "Half-time", "second-half": "Second half", "home-end": "Home end", "stoppage-time": "Stoppage time", "full-time": "Full time" };
  const PRESET = { "half-time": "half-time", "second-half": "second-half", "home-end": "home-end", "stoppage-time": "tight", "full-time": "dusk" };
  // Order of the clock from half-time on: HT, then 45:00 to 90:00, 90+n, FT.
  const laterSeconds = (label) => {
    if (!label) return null;
    if (label === "HT") return 2699;
    if (label === "FT") return 1e7;
    if (label.startsWith("90+")) return 5400 + Number(label.split("+")[1]) * 60;
    if (!label.includes(":")) return null;
    const [m, sec] = label.split(":").map(Number);
    return m * 60 + sec;
  };
  const sectionY = (page, id, f) =>
    page.evaluate(([id, f]) => { const s = document.getElementById(id); return Math.round(s.offsetTop - innerHeight / 2 + f * s.offsetHeight); }, [id, f]);
  const later = (report.later = {});
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const where = `${width} sections 4-8`;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, permissions: ["clipboard-read", "clipboard-write"] });
    const page = await ctx.newPage();
    const done = watchConsole(page, where);
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    const range = await page.evaluate(() => {
      const a = document.getElementById("half-time"), b = document.getElementById("full-time");
      return [a.offsetTop - innerHeight, b.offsetTop + b.offsetHeight - innerHeight];
    });
    await page.evaluate((y) => window.scrollTo(0, y), range[0]);
    await page.waitForTimeout(1600);
    const STEPS = Math.round(Number(process.env.STEPS ?? 220) * 0.6);
    const steps = [];
    let prev = -1;
    const seen = {};
    for (let i = 0; i <= STEPS; i++) {
      const y = Math.round(range[0] + ((range[1] - range[0]) * i) / STEPS);
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await frames(page, 3);
      const s = await sample(page);
      const sh = await shares(await page.screenshot({ type: "png" }));
      steps.push({ i, y, clock: s.clock, active: s.active, preset: s.shot?.presetId, ...sh });
      const at = `${where} step ${i}`;
      if (sh.black > 0.95) fail(at, "blank black screenshot");
      if (sh.paper > 0.9) fail(at, "paper-only screenshot");
      const id = Object.keys(LABEL).find((k) => LABEL[k] === s.active);
      if (!id) continue;
      (seen[id] ??= []).push(s.clock);
      const c = laterSeconds(s.clock);
      if (c === null) fail(at, `unreadable clock ${s.clock} in ${s.active}`);
      else {
        if (c < prev) fail(at, `clock ran backwards: ${s.clock}`);
        prev = Math.max(prev, c);
      }
    }
    later[`${width}-steps`] = steps;
    if (!(seen["half-time"] ?? []).every((c) => c === "HT")) fail(where, "half-time clock is not HT throughout", seen["half-time"]);
    // Restart: 45:00 as the second half's top reaches the centre (the scorebug's phase start).
    if (!(seen["second-half"] ?? []).length) fail(where, "no second-half samples");
    await page.evaluate(() => { const s = document.getElementById("second-half"); window.scrollTo(0, s.offsetTop - innerHeight / 2 + 2); });
    await page.waitForTimeout(500);
    const restart = await sample(page);
    later[`${width}-restart`] = restart.clock;
    if (restart.active !== "Second half" || !/^45:0\d$/.test(restart.clock ?? "")) fail(where, `second half restarts at ${restart.clock} (${restart.active}), not 45:00`);
    const homeEnd = seen["home-end"] ?? [];
    if (!homeEnd.length || laterSeconds(homeEnd.at(-1)) < 88 * 60) fail(where, `home end ends at ${homeEnd.at(-1)}, not near 90:00`);
    const stoppage = seen["stoppage-time"] ?? [];
    if (!stoppage.some((c) => c === "90+1") || stoppage.at(-1) !== "90+3") fail(where, "stoppage does not run 90+1 to 90+3", stoppage);
    if (!(seen["full-time"] ?? []).length || !(seen["full-time"] ?? []).every((c) => c === "FT")) fail(where, "full time is not FT throughout", seen["full-time"]);

    // Settled camera per section, and the floodlights at full time.
    for (const id of LATER) {
      await page.evaluate((y) => window.scrollTo(0, y), await sectionY(page, id, 0.45));
      await page.waitForTimeout(1800);
      const s = await sample(page);
      const light = await page.evaluate(() => window.__matchLight ?? null);
      const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--paper").trim());
      if (id === "full-time" && paper !== "#d6c3b6") fail(`${where} full time`, `page paper is ${paper}, not the dusk paper`);
      if (id !== "full-time" && paper !== "#ece8e0") fail(`${where} ${id}`, `page paper is ${paper} before full time`);
      later[`${width}-${id}`] = { ...s, light };
      if (s.active !== LABEL[id]) fail(`${where} ${id}`, `scorebug shows ${s.active}`);
      if (s.shot?.presetId !== PRESET[id]) fail(`${where} ${id}`, `camera on ${s.shot?.presetId}, not ${PRESET[id]}`);
      if (id === "full-time" && !(light && light.dusk > 0.99 && light.towers.every((t) => t > 0.99))) fail(`${where} full time`, "floodlights not fully on at full time", light);
      if (id !== "full-time" && light && light.dusk > 0.01) fail(`${where} ${id}`, `dusk already ${light.dusk.toFixed(2)} before full time`);
    }
    // Floodlights come up gradually: part-way through the full-time entry they are part-way on.
    await page.evaluate(() => { const s = document.getElementById("full-time"); window.scrollTo(0, s.offsetTop - innerHeight * 0.6); });
    await page.waitForTimeout(900);
    const mid = await page.evaluate(() => window.__matchLight ?? null);
    later[`${width}-dusk-mid`] = mid;
    if (!mid || !(mid.towers.some((t) => t > 0 && t < 1) || (mid.dusk > 0 && mid.dusk < 1))) fail(`${where} dusk`, "floodlights did not come up gradually (no part-way level)", mid);

    // Email copy button.
    await page.evaluate((y) => window.scrollTo(0, y), await sectionY(page, "full-time", 0.7));
    await page.waitForTimeout(1200);
    await page.locator("[data-copy-email]").click();
    await page.waitForTimeout(300);
    const copied = await page.evaluate(async () => ({ status: document.querySelector('#full-time [role="status"]')?.textContent, clip: await navigator.clipboard.readText().catch(() => null) }));
    later[`${width}-copy`] = { status: copied.status, clipboardMatches: copied.clip === "kweritlevi@gmail.com" };
    if (copied.clip !== "kweritlevi@gmail.com" || !/copied/i.test(copied.status ?? "")) fail(`${where} copy email`, "copy button did not copy the address", later[`${width}-copy`]);
    const footer = await page.evaluate(() => document.querySelector("footer")?.textContent ?? "");
    for (const credit of ["USGS", "NAIP", "Blue Marble", "Landsat", "EOX", "Copernicus", "CC BY 4.0", "s2maps.eu", "Census", "Built by Levi Cheptoyek."]) if (!footer.includes(credit)) fail(`${where} footer`, `footer is missing "${credit}"`);
    // At the very end of the page (footer in view) the full-time card clears the fixed chrome.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(1500);
    const endClear = await page.evaluate(() => {
      const card = document.querySelector("#full-time .reveal")?.getBoundingClientRect();
      const chrome = [document.querySelector("nav[aria-label='Matchday sections'] > button"), document.querySelector("a[href*='cheptoyek-levi-portfolio'].fixed")].filter(Boolean).map((e) => e.getBoundingClientRect().bottom);
      return { cardTop: card ? Math.round(card.top) : null, chromeBottom: Math.round(Math.max(0, ...chrome)) };
    });
    later[`${width}-end-clear`] = endClear;
    if (endClear.cardTop === null || endClear.cardTop < endClear.chromeBottom + 8) fail(`${where} page end`, "the full-time card is under the scorebug or Quick view at the end of the page", endClear);

    // Jumps through every later section and back.
    const jumps = [];
    for (const label of ["Half-time", "Full time", "Second half", "Stoppage time", "Home end", "First half", "Full time"]) {
      const bug = page.locator("button[aria-controls]").first();
      await bug.click();
      await page.getByRole("navigation", { name: "Matchday sections" }).getByRole("button", { name: new RegExp(`^${label}`) }).click();
      await page.waitForTimeout(2600);
      const s = await sample(page);
      jumps.push({ to: label, ...s });
      if (s.active !== label) fail(`${where} jump to ${label}`, `scorebug shows ${s.active}`);
      const id = Object.keys(LABEL).find((k) => LABEL[k] === label);
      if (id && s.shot?.presetId !== PRESET[id]) fail(`${where} jump to ${label}`, `camera on ${s.shot?.presetId}`);
    }
    later[`${width}-jumps`] = jumps;

    // Reload mid-section.
    for (const id of ["home-end", "stoppage-time"]) {
      await page.evaluate((y) => window.scrollTo(0, y), await sectionY(page, id, 0.45));
      await page.waitForTimeout(900);
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(2500);
      const s = await sample(page);
      later[`${width}-reload-${id}`] = s;
      if (s.active !== LABEL[id]) fail(`${where} reload in ${id}`, `scorebug shows ${s.active}`);
      if (s.shot?.presetId !== PRESET[id]) fail(`${where} reload in ${id}`, `camera on ${s.shot?.presetId}`);
      const c = laterSeconds(s.clock);
      if (id === "home-end" && !(c >= 68 * 60 && c <= 90 * 60)) fail(`${where} reload in ${id}`, `clock ${s.clock}`);
      if (id === "stoppage-time" && !/^90(\+\d|:00)$/.test(s.clock ?? "")) fail(`${where} reload in ${id}`, `clock ${s.clock}`);
    }
    done();
    await ctx.close();
  }

  // Resize across 768 px at full time (dusk and FT hold).
  {
    const where = "sections 4-8 resize across 768";
    const page = await browser.newPage({ viewport: { width: 900, height: 860 } });
    const done = watchConsole(page, where);
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    await page.evaluate(() => { const s = document.getElementById("full-time"); window.scrollTo(0, s.offsetTop - innerHeight / 2 + 0.45 * s.offsetHeight); });
    await page.waitForTimeout(2000);
    const seq = [];
    for (const w of [700, 900, 500, 1100, 760, 780]) {
      await page.setViewportSize({ width: w, height: 860 });
      await page.waitForTimeout(900);
      const s = await sample(page);
      seq.push({ width: w, clock: s.clock, active: s.active, preset: s.shot?.presetId });
      if (s.active !== "Full time" || s.clock !== "FT" || s.shot?.presetId !== "dusk") fail(`${where} ${w}`, "full time lost after resize", s);
    }
    later.resize = seq;
    done();
    await page.close();
  }

  // Simulator embed shield: the page scrolls over the frame until the visitor clicks in.
  {
    const where = "embed shield";
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const done = watchConsole(page, where);
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    const shield = page.locator("[data-embed-shield]").first();
    await shield.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const box = await shield.boundingBox();
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(700);
    const y1 = await page.evaluate(() => scrollY);
    if (y1 - y0 < 200) fail(where, `page did not scroll over the idle embed (${y0} to ${y1})`);
    await shield.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await page.locator("[data-embed-shield]").first().click();
    await page.waitForTimeout(300);
    const active = await page.evaluate(() => document.querySelector("[data-embed]")?.getAttribute("data-embed"));
    if (active !== "active") fail(where, `click did not activate the embed (${active})`);
    await page.getByRole("button", { name: /^Done/ }).first().click();
    await page.waitForTimeout(300);
    const afterDone = await page.evaluate(() => ({ state: document.querySelector("[data-embed]")?.getAttribute("data-embed"), focus: document.activeElement?.hasAttribute("data-embed-shield") }));
    if (afterDone.state !== "idle" || !afterDone.focus) fail(where, "Done did not return control to the page and focus to the shield", afterDone);
    // Keyboard: Enter on the shield activates; Esc (focus on the page) deactivates.
    await page.locator("[data-embed-shield]").first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    // Focus moves into the frame (or to Done if the frame cannot take it); never to the page body.
    const keyFocus = await page.evaluate(() => document.activeElement?.tagName === "IFRAME" || /^Done/.test(document.activeElement?.textContent ?? ""));
    if (!keyFocus) fail(where, "keyboard activation dropped focus to the page", await page.evaluate(() => document.activeElement?.tagName));
    await page.getByRole("button", { name: /^Done/ }).first().focus();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    const afterEsc = await page.evaluate(() => document.querySelector("[data-embed]")?.getAttribute("data-embed"));
    if (afterEsc !== "idle") fail(where, `Esc did not deactivate (${afterEsc})`);
    // Pointer leaving the panel deactivates.
    await page.locator("[data-embed-shield]").first().click();
    await page.waitForTimeout(200);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(300);
    const afterLeave = await page.evaluate(() => document.querySelector("[data-embed]")?.getAttribute("data-embed"));
    if (afterLeave !== "idle") fail(where, `pointer leaving did not deactivate (${afterLeave})`);
    report.embed = { y0, y1, active, afterDone, afterEsc, afterLeave };
    done();
    await page.close();
  }

  // Reduced motion: still route for sections 4 to 8.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const where = `${width} reduced motion sections 4-8`;
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    const done = watchConsole(page, where);
    await page.goto(new URL("/?story=1",base).href, { waitUntil: "networkidle" });
    for (const id of LATER) {
      await page.evaluate((y) => window.scrollTo(0, y), await sectionY(page, id, 0.45));
      await page.waitForTimeout(900);
      const s = await page.evaluate(() => {
        const still = document.querySelector("[data-shot-still]");
        const img = still?.querySelector("img.still-in");
        return { still: still?.getAttribute("data-shot-still"), img: img?.getAttribute("src"), loaded: img?.complete && img?.naturalWidth > 0, canvases: document.querySelectorAll("canvas").length, clock: document.querySelector("button[aria-controls] span.bg-black")?.textContent };
      });
      report.reduced[`${width}-${id}`] = s;
      if (s.still !== PRESET[id]) fail(`${where} ${id}`, `still route shows ${s.still}, not ${PRESET[id]}`);
      if (!s.loaded) fail(`${where} ${id}`, `still not loaded (${s.img})`);
      if (s.canvases) fail(`${where} ${id}`, `${s.canvases} canvas(es) on the still route`);
    }
    done();
    await page.close();
  }
} finally {
  await browser.close();
}

await fs.mkdir("docs/match", { recursive: true });
await fs.writeFile(`docs/match/transitions-${build}.json`, JSON.stringify({ build, failures, report }, null, 1) + "\n");
console.log(`Sections 3 to 8 transitions (${build} build): ${failures.length} failures`);
if (failures.length) {
  console.log(JSON.stringify(failures.slice(0, 25), null, 1));
  process.exitCode = 1;
}
