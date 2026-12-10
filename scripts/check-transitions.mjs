#!/usr/bin/env node
/**
 * Measures per-step WebGL canvas pixel coverage across Section 0 (120 steps)
 * and Team Sheet scroll (60 steps) in a real-GPU Metal ANGLE browser.
 *
 * Fails if any step exceeds 90% background paper (#ece8e0 within 2%), or if the
 * handover probe reports (a) globe and stadium geometry on screen in the same
 * frame, or (b) any visible globe or stadium material that is not opaque
 * (transparent or opacity < 1; the shadow catcher is exempt: it renders
 * shadows, not geometry).
 * Saves a plotted chart to docs/slice/transition-check.png.
 *
 * Usage:
 *   npm run check:transitions
 */

import { execSync, spawn } from "node:child_process";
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

const projDir = process.cwd();
const outChartPath = path.join(projDir, "docs/slice/transition-check.png");
fs.mkdirSync(path.dirname(outChartPath), { recursive: true });

const SECTION0_STEPS = 120;
const TEAMSHEET_STEPS = 60;
const PAPER_LIMIT = 0.9;

if (process.env.SKIP_BUILD !== "1") {
  console.log("Building test bundle with NEXT_PUBLIC_PRESERVE_BUFFER=1...");
  execSync("npm run build", {
    cwd: projDir,
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_PRESERVE_BUFFER: "1" },
  });
}

const port = 3115;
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
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Server timed out");
}

async function sampleCanvasPaperShare(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return { error: "No canvas element", paperShare: 1, w: 0, h: 0 };
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl || gl.isContextLost()) {
      return { error: gl ? "WebGL context lost" : "No WebGL context", paperShare: 1, w: 0, h: 0 };
    }

    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    if (w <= 0 || h <= 0) {
      return { error: `Zero drawingBuffer (${w}x${h})`, paperShare: 1, w, h };
    }
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    // #ece8e0 = rgb(236, 232, 224); 2% of 255 = 5.1 per channel
    const tol = 5.1;
    let paperCount = 0;
    const total = w * h;
    for (let i = 0; i < pixels.length; i += 4) {
      const dr = Math.abs(pixels[i] - 236);
      const dg = Math.abs(pixels[i + 1] - 232);
      const db = Math.abs(pixels[i + 2] - 224);
      if (dr <= tol && dg <= tol && db <= tol) {
        paperCount++;
      }
    }
    return { paperShare: paperCount / total, w, h };
  });
}

async function readProbe(page) {
  return page.evaluate(() => window.__handoverProbe ?? { missing: true });
}

function probeFailure(probe) {
  if (!probe || probe.missing) return "handover probe missing";
  const reasons = [];
  if (probe.globeVisible && probe.stadiumVisible) reasons.push("globe and stadium both visible");
  if (probe.translucent.length > 0) reasons.push(`non-opaque: ${probe.translucent.join(", ")}`);
  return reasons.join("; ") || null;
}

async function waitFrames(page, count = 2) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let i = 0;
        const tick = () => {
          i++;
          if (i >= n) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    count
  );
}

try {
  await waitReady(`http://127.0.0.1:${port}/`);
  const browser = await chromium.launch({
    args: ["--enable-webgl", "--use-gl=angle", "--use-angle=metal"],
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);

  const metrics = await page.evaluate(() => ({
    preTop: document.getElementById("pre-match").offsetTop,
    preH: document.getElementById("pre-match").offsetHeight,
    vh: window.innerHeight,
    teamSheetTop: document.getElementById("team-sheet").offsetTop,
    teamSheetH: document.getElementById("team-sheet").offsetHeight,
  }));

  // Section 0 is a pinned stage: its progress runs over (height - viewport).
  const sec0Range = Math.max(1, metrics.preH - metrics.vh);
  const sec0Results = [];
  const probeFails = [];
  for (let i = 0; i < SECTION0_STEPS; i++) {
    const t = i / (SECTION0_STEPS - 1);
    const y = Math.round(metrics.preTop + t * sec0Range);
    await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), y);
    await waitFrames(page, 3);
    const sample = await sampleCanvasPaperShare(page);
    const failure = probeFailure(await readProbe(page));
    if (failure) probeFails.push({ section: "Section 0", step: i, t, failure });
    sec0Results.push({ step: i, t, y, paperShare: sample.paperShare });
  }

  // Team sheet scroll: from 180px above team-sheet through 650px down (where cards pass)
  const tsStartY = Math.max(0, metrics.teamSheetTop - 180);
  const tsEndY = metrics.teamSheetTop + 650;
  await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), tsStartY);
  await page.waitForTimeout(900); // settle CameraRig to team-sheet / team-news baseline

  const tsResults = [];
  for (let i = 0; i < TEAMSHEET_STEPS; i++) {
    const t = i / (TEAMSHEET_STEPS - 1);
    const y = Math.round(tsStartY + t * (tsEndY - tsStartY));
    await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), y);
    await waitFrames(page, 3);
    const sample = await sampleCanvasPaperShare(page);
    const failure = probeFailure(await readProbe(page));
    if (failure) probeFails.push({ section: "Team sheet", step: i, t, failure });
    tsResults.push({ step: i, t, y, paperShare: sample.paperShare });
  }

  const sec0Max = sec0Results.reduce((m, r) => (r.paperShare > m.paperShare ? r : m));
  const tsMax = tsResults.reduce((m, r) => (r.paperShare > m.paperShare ? r : m));
  const sec0Fails = sec0Results.filter((r) => r.paperShare > PAPER_LIMIT);
  const tsFails = tsResults.filter((r) => r.paperShare > PAPER_LIMIT);

  console.log(
    `Section 0 (120 steps): max paper = ${(sec0Max.paperShare * 100).toFixed(2)}% at step ${sec0Max.step} (t=${sec0Max.t.toFixed(3)}), failing steps (>90%): ${sec0Fails.length}`
  );
  if (sec0Fails.length > 0) {
    console.log(
      "  Sec0 fails t range:",
      sec0Fails[0].t.toFixed(3),
      "..",
      sec0Fails[sec0Fails.length - 1].t.toFixed(3)
    );
  }
  console.log(
    `Team Sheet (60 steps): max paper = ${(tsMax.paperShare * 100).toFixed(2)}% at step ${tsMax.step} (y=${tsMax.y}), failing steps (>90%): ${tsFails.length}`
  );
  if (tsFails.length > 0) {
    console.log("  Team Sheet fails y:", tsFails.map((f) => `${f.y}(${(f.paperShare * 100).toFixed(1)}%)`).join(", "));
  }

  console.log(`Handover probe (${SECTION0_STEPS + TEAMSHEET_STEPS} steps): failing steps: ${probeFails.length}`);
  for (const f of probeFails.slice(0, 10)) {
    console.log(`  ${f.section} step ${f.step} (t=${f.t.toFixed(3)}): ${f.failure}`);
  }

  // Render chart to docs/slice/transition-check.png using a dedicated page
  const chartPage = await browser.newPage({ viewport: { width: 1200, height: 680 } });
  await chartPage.setContent(
    buildChartHtml(sec0Results, tsResults, sec0Max, tsMax, sec0Fails, tsFails, probeFails)
  );
  await chartPage.screenshot({ path: outChartPath });
  await chartPage.close();
  console.log(`Saved chart to ${outChartPath}`);

  await ctx.close();
  await browser.close();

  if (sec0Fails.length > 0 || tsFails.length > 0 || probeFails.length > 0) {
    process.exitCode = 1;
  }
} finally {
  srv.kill("SIGTERM");
}

function buildChartHtml(sec0, ts, sec0Max, tsMax, sec0Fails, tsFails, probeFails) {
  const passed = sec0Fails.length === 0 && tsFails.length === 0 && probeFails.length === 0;
  const plotPanel = (title, subtitle, rows, xLabelStart, xLabelEnd, maxRow, failCount) => {
    const W = 1100;
    const H = 220;
    const padL = 58;
    const padR = 24;
    const padT = 16;
    const padB = 34;
    const pw = W - padL - padR;
    const ph = H - padT - padB;

    const pts = rows
      .map((r, idx) => {
        const x = padL + (idx / Math.max(1, rows.length - 1)) * pw;
        const y = padT + (1 - Math.min(1, Math.max(0, r.paperShare))) * ph;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    const limitY = (padT + (1 - PAPER_LIMIT) * ph).toFixed(1);
    const failDots = rows
      .map((r, idx) => {
        if (r.paperShare <= PAPER_LIMIT) return "";
        const x = padL + (idx / Math.max(1, rows.length - 1)) * pw;
        const y = padT + (1 - r.paperShare) * ph;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#c02626" />`;
      })
      .join("");

    return `
      <div style="margin-bottom:18px;border:1px solid rgba(0,0,0,0.12);border-radius:12px;background:#fff;padding:14px 18px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;">
          <div>
            <span style="font-size:15px;font-weight:700;color:#000;">${title}</span>
            <span style="font-size:12px;color:#555;margin-left:8px;">${subtitle}</span>
          </div>
          <div style="font-size:12px;font-weight:600;color:${failCount ? "#c02626" : "#095540"};">
            Max ${(maxRow.paperShare * 100).toFixed(1)}% · Fails (&gt;90%): ${failCount}
          </div>
        </div>
        <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
          ${[0, 0.25, 0.5, 0.75, 1]
            .map((v) => {
              const y = (padT + (1 - v) * ph).toFixed(1);
              return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
                      <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="11" fill="#555">${Math.round(v * 100)}%</text>`;
            })
            .join("")}
          <line x1="${padL}" y1="${limitY}" x2="${W - padR}" y2="${limitY}" stroke="#c02626" stroke-width="1.5" stroke-dasharray="6 4"/>
          <text x="${W - padR}" y="${Number(limitY) - 5}" text-anchor="end" font-size="11" font-weight="600" fill="#c02626">90% paper limit</text>
          <polyline fill="none" stroke="#095540" stroke-width="2.2" points="${pts}" />
          ${failDots}
          <text x="${padL}" y="${H - 10}" font-size="11" fill="#555">${xLabelStart}</text>
          <text x="${W - padR}" y="${H - 10}" text-anchor="end" font-size="11" fill="#555">${xLabelEnd}</text>
        </svg>
      </div>
    `;
  };

  return `<!doctype html>
  <html>
    <body style="margin:0;padding:22px;background:#ece8e0;font-family:Helvetica,Arial,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div>
          <h1 style="margin:0;font-size:20px;color:#000;">WebGL Transition Coverage Check (#ece8e0 share)</h1>
          <p style="margin:4px 0 0;font-size:13px;color:#454545;">Metal ANGLE · readPixels per step · fail if &gt;90% within 2% of #ece8e0 · handover probe: globe+stadium overlap or non-opaque material, failing steps: ${probeFails.length}</p>
        </div>
        <div style="padding:6px 14px;border-radius:999px;font-weight:700;font-size:13px;background:${passed ? "#095540" : "#c02626"};color:#fff;">
          ${passed ? "PASS" : "FAIL"}
        </div>
      </div>
      ${plotPanel(
        "Section 0: Pre-match globe-to-stadium handover",
        "120 even increments of the pinned globe stage (t = 0.00 -> 1.00)",
        sec0,
        "step 0 (t=0.000, Elgon)",
        "step 119 (t=1.000, stadium)",
        sec0Max,
        sec0Fails.length
      )}
      ${plotPanel(
        "Section 2: Team sheet scroll sweep",
        "60 even scroll increments (-180 px above section -> +650 px past cards)",
        ts,
        `y=${ts[0]?.y ?? 0}px`,
        `y=${ts[ts.length - 1]?.y ?? 0}px`,
        tsMax,
        tsFails.length
      )}
    </body>
  </html>`;
}
