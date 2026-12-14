/**
 * Contact sheet of the Kween pull-out (district, wide and ultra plates, then globe tiles) at 1440 and 390.
 * Uniform frames over the pull-out plus frames where plate edges are on screen, then one scroll pixel either
 * side of each handover with 1:1 centre crops. Labels: D/W/U plate and copy level (D2 = district at 1/4 size), G = globe only.
 * Usage: BASE_URL=http://127.0.0.1:3111 TAG=pullout-v3 node scripts/capture-pullout.mjs (against a running production server)
 */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { cameraAt } from '../src/lib/descent/path.ts';

const base = process.env.BASE_URL ?? 'http://127.0.0.1:3111';
const out = 'docs/slice/v4';
const tag = process.env.TAG ?? 'pullout-v2';
const PULL_OUT_END = 0.16;
const short = (visible) => visible.map((v) => v[0].toUpperCase() + v.split('-')[1]).join('+') || 'G';
const label = (text, w) =>
  Buffer.from(`<svg width="${w}" height="22"><rect width="100%" height="100%" fill="#071b24"/><text x="6" y="15" font-family="Menlo, monospace" font-size="12" fill="#ece8e0">${text}</text></svg>`);

/** Scroll progress where the camera zoom first drops below `zoom`. */
function crossing(zoom, w, h) {
  let lo = 0;
  let hi = PULL_OUT_END;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cameraAt(mid, w, h).zoom >= zoom) lo = mid;
    else hi = mid;
  }
  return hi;
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=metal'] });
const report = {};
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    await page.goto(new URL("/?story=1",base).href, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__descentMap?.loaded() && window.__platesReady, null, { timeout: 30_000 });
    const { range, pullOut } = await page.evaluate(() => ({
      range: document.getElementById('pre-match').offsetHeight - innerHeight,
      pullOut: window.__pullOut,
    }));
    if (!pullOut) throw new Error(`${width}: no pull-out handovers published`);
    // Stacking: coarser plates entirely beneath sharper ones (bottom to top: ultra, wide, district).
    const order = await page.evaluate(() => window.__descentMap.getStyle().layers.filter((l) => l.id.startsWith('plate-')).map((l) => l.id.split('-')[1]));
    const rank = { ultra: 0, wide: 1, district: 2 };
    if (order.some((k, i) => i > 0 && rank[k] < rank[order[i - 1]])) throw new Error(`${width}: plate layers out of order: ${order.join(', ')}`);
    console.log(width, 'plate stacking', order.join(' < '));
    const shot = async (t) => {
      const y = Math.round(range * t);
      const expected = cameraAt(y / range, width, height).zoom;
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForFunction((z) => Math.abs(window.__descentMap.getZoom() - z) < 1e-3, expected, { timeout: 10_000 });
      await page.evaluate(() => new Promise((r) => {
        const m = window.__descentMap;
        if (m.areTilesLoaded() && m.loaded()) requestAnimationFrame(() => requestAnimationFrame(r));
        else m.once('idle', () => requestAnimationFrame(r));
      }));
      const state = await page.evaluate(() => {
        const m = window.__descentMap;
        const z = m.getZoom();
        const visible = m.getStyle().layers.filter((l) => l.id.startsWith('plate-') && !m.getLayer(l.id).isHidden(z)).map((l) => l.id.replace('plate-', ''));
        return { zoom: z, visible };
      });
      const png = await page.locator('[data-map] canvas').screenshot();
      return { t: y / range, y, ...state, png };
    };

    const frames = [];
    // Ten uniform steps, plus the fast stretch where the wide plate's edges are on screen.
    const ts = [...Array.from({ length: 10 }, (_, i) => (i / 9) * PULL_OUT_END), ...[10, 8.5, 7, 5.5, 4, 3].map((z) => crossing(z, width, height))];
    for (const t of ts.sort((a, b) => a - b)) frames.push(await shot(t));
    const pairs = [];
    const names = ['district to wide', 'wide to ultra', 'ultra to globe'];
    for (const [name, zoom] of pullOut.plates.map((p, i) => [names[i], p.minZoom])) {
      const tc = crossing(zoom, width, height);
      const yc = Math.ceil(range * tc);
      pairs.push({ name, zoom, control: await shot((yc - 2) / range), before: await shot((yc - 1) / range), after: await shot(yc / range) });
    }

    // Sheet: uniform frames 4 across, then each handover pair as 1:1 centre crops side by side.
    const cellW = width === 1440 ? 360 : 195;
    const cellH = Math.round((cellW * height) / width);
    const cols = 4;
    const tiles = [];
    for (const [i, f] of frames.entries()) {
      const img = await sharp(f.png).resize(cellW, cellH).png().toBuffer();
      const text = `t=${f.t.toFixed(3)} z=${f.zoom.toFixed(2)} ${short(f.visible)}`;
      tiles.push({ input: img, left: 4 + (i % cols) * (cellW + 4), top: 4 + Math.floor(i / cols) * (cellH + 26) });
      tiles.push({ input: label(text, cellW), left: 4 + (i % cols) * (cellW + 4), top: 4 + Math.floor(i / cols) * (cellH + 26) + cellH });
    }
    const gridH = 4 + Math.ceil(frames.length / cols) * (cellH + 26);
    const sheetW = 4 + cols * (cellW + 4);
    const cropW = Math.floor((sheetW - 12) / 2);
    const cropH = Math.min(height, 260);
    let top = gridH + 4;
    for (const pair of pairs) {
      for (const [k, f] of [pair.before, pair.after].entries()) {
        const left = Math.max(0, Math.round(width / 2 - cropW / 2));
        const crop = await sharp(f.png).extract({ left, top: Math.round(height / 2 - cropH / 2), width: Math.min(cropW, width), height: cropH }).png().toBuffer();
        const text = `${pair.name} ${k ? 'after' : 'before'}: y=${f.y}px z=${f.zoom.toFixed(3)} ${short(f.visible)}`;
        tiles.push({ input: crop, left: 4 + k * (cropW + 4), top });
        tiles.push({ input: label(text, cropW), left: 4 + k * (cropW + 4), top: top + cropH });
      }
      top += cropH + 30;
    }
    await sharp({ create: { width: sheetW, height: top, channels: 3, background: '#ffffff' } })
      .composite(tiles)
      .jpeg({ quality: 82 })
      .toFile(`${out}/${tag}-${width}-contact.jpg`);

    // Pixel difference across each handover step, centre crop only (the plates sit at the centre).
    const diffs = {};
    for (const pair of pairs) {
      const region = { left: Math.round(width / 4), top: Math.round(height / 4), width: Math.round(width / 2), height: Math.round(height / 2) };
      const diff = async (x, y) => {
        const a = await sharp(x.png).extract(region).removeAlpha().raw().toBuffer();
        const b = await sharp(y.png).extract(region).removeAlpha().raw().toBuffer();
        let sum = 0;
        let max = 0;
        for (let i = 0; i < a.length; i++) {
          const d = Math.abs(a[i] - b[i]);
          sum += d;
          if (d > max) max = d;
        }
        return { mean: +(sum / a.length).toFixed(2), max };
      };
      const step = await diff(pair.before, pair.after);
      // Control: the same one-pixel scroll step just before the handover, with no layer change.
      const control = await diff(pair.control, pair.before);
      diffs[pair.name] = {
        zoom: pair.zoom,
        scrollPx: [pair.before.y, pair.after.y],
        layers: [pair.before.visible, pair.after.visible],
        handoverStep: step,
        controlStep: control,
      };
    }
    report[width] = { pullOut, handovers: diffs };
    console.log(width, JSON.stringify(report[width], null, 1));
    await page.close();
  }
} finally {
  await browser.close();
}
await fs.writeFile(`${out}/${tag}.json`, JSON.stringify(report, null, 2) + '\n');
