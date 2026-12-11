/**
 * Sentinel-2 cloudless plates over Kween for the opening and its pull-out: district, wide and ultra-wide,
 * each centred on the rounded point. EOX s2cloudless-2024, CC BY 4.0. Source tiles stay in .cache/eox.
 * The committed files are six feathered WebPs (three per breakpoint) and kween.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { EARTH_CIRCUMFERENCE, KWEEN, KWEEN_OPEN_FRAME_M, mercator, lngLat } from '../src/lib/descent/path.ts';

const CLOSE_Z = 12;
const WIDE_Z = 10;
// Finest source zoom still at or below each ultra plate's output resolution (z8 611 m/px, z7 1222 m/px at 1.41 N).
const ULTRA_Z = { desktop: 8, mobile: 7 };
const LAYER = 's2cloudless-2024_3857';
// Identifies the one-off build script; no personal contact details in outbound requests.
const UA = 'Matchday27-Portfolio-build/1.0 (one-off image preparation; low request rate)';
const cache = '.cache/eox';
const margin = 1.22;


function mercOf(eastM, northM) {
  const scale = EARTH_CIRCUMFERENCE * Math.cos(KWEEN[1] * Math.PI / 180);
  const c = mercator(KWEEN);
  return [c[0] + eastM / scale, c[1] - northM / scale];
}

function tileRange(z, west, north, east, south) {
  const n = 2 ** z;
  const x0 = Math.floor(west * n);
  const x1 = Math.floor((east - 1e-12) * n);
  const y0 = Math.floor(north * n);
  const y1 = Math.floor((south - 1e-12) * n);
  return { x0, x1, y0, y1, n };
}

const MAX_ATTEMPTS = 6;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fetched = 0;
let cached = 0;

/** Transient failures (network, body read, 408, 429, 5xx) back off and retry; anything else fails loudly. */
async function download(url) {
  let lastError = 'unknown';
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      const base = Math.min(30_000, 1000 * 2 ** (attempt - 1));
      await sleep(base + Math.random() * base * 0.25);
    }
    let response;
    try {
      response = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      lastError = `network: ${error?.cause?.code ?? error?.name ?? error}`;
      console.warn(`retry ${attempt + 1}/${MAX_ATTEMPTS} ${url} (${lastError})`);
      continue;
    }
    if (response.ok) {
      try {
        const buf = Buffer.from(await response.arrayBuffer());
        if (buf.length > 0) return buf;
        lastError = 'empty body';
      } catch (error) {
        lastError = `body read: ${error?.cause?.code ?? error?.name ?? error}`;
      }
      console.warn(`retry ${attempt + 1}/${MAX_ATTEMPTS} ${url} (${lastError})`);
      continue;
    }
    lastError = `HTTP ${response.status}`;
    if (![408, 429].includes(response.status) && response.status < 500) break;
    const retryAfter = Number(response.headers.get('retry-after'));
    if (retryAfter > 0) await sleep(Math.min(60, retryAfter) * 1000);
    console.warn(`retry ${attempt + 1}/${MAX_ATTEMPTS} ${url} (${lastError})`);
  }
  throw new Error(`${url} failed: ${lastError}`);
}

/** Cache-first, so an interrupted run resumes where it stopped. Writes are atomic: no half-written tiles. */
async function tile(z, x, y) {
  const file = path.join(cache, `${z}_${y}_${x}.jpg`);
  try {
    const buf = await fs.readFile(file);
    if (buf.length > 0) {
      cached++;
      return buf;
    }
  } catch {
    // Not cached yet.
  }
  const buf = await download(`https://tiles.maps.eox.at/wmts/1.0.0/${LAYER}/default/g/${z}/${y}/${x}.jpg`);
  await fs.mkdir(cache, { recursive: true });
  const tmp = `${file}.${process.pid}.part`;
  await fs.writeFile(tmp, buf);
  await fs.rename(tmp, file);
  fetched++;
  await sleep(250);
  return buf;
}

/**
 * Colour match to the globe (ultra plates only). The globe that replaces the ultra plate draws USGS
 * Blue Marble tiles (public/tiles/usgs, z5 desktop, z3 mobile at Kween). Build the same Mercator crop
 * from those exact tiles, then keep EOX's fine detail but take Blue Marble's low-frequency colour:
 *   out = blur(BM) + (EOX - blur(EOX)),  sigma = one Blue Marble pixel in plate pixels.
 * Over water (dark in Blue Marble, e.g. Lake Victoria) use Blue Marble outright, so EOX's striped grey
 * lake becomes the globe's black lake. The correction ramps in outside the wide plate's footprint, so the
 * wide-to-ultra handover (EOX to EOX) is unchanged.
 */
async function globeReference({ z, west, north, east, south, outW, outH }) {
  const range = tileRange(z, west, north, east, south);
  const composites = [];
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) {
      composites.push({ input: await fs.readFile(`public/tiles/usgs/${z}/${y}/${x}.jpg`), left: (x - range.x0) * 256, top: (y - range.y0) * 256 });
    }
  }
  const sheetW = (range.x1 - range.x0 + 1) * 256;
  const sheetH = (range.y1 - range.y0 + 1) * 256;
  const sheet = await sharp({ create: { width: sheetW, height: sheetH, channels: 3, background: { r: 0, g: 0, b: 0 } } }).composite(composites).png().toBuffer();
  // Sub-pixel crop: scale the sheet up first so the crop lands on the exact Mercator bounds.
  const k = 8;
  const big = await sharp(sheet).resize(sheetW * k, sheetH * k, { kernel: 'cubic' }).png().toBuffer();
  const left = Math.round((west * range.n - range.x0) * 256 * k);
  const top = Math.round((north * range.n - range.y0) * 256 * k);
  const width = Math.round((east - west) * range.n * 256 * k);
  const height = Math.round((south - north) * range.n * 256 * k);
  return sharp(big).extract({ left, top, width, height }).resize(outW, outH, { fit: 'fill', kernel: 'cubic' }).removeAlpha().raw().toBuffer();
}

async function blurRaw(buf, w, h, sigma) {
  return sharp(buf, { raw: { width: w, height: h, channels: 3 } }).blur(sigma).raw().toBuffer();
}

async function matchToGlobe(rgb, { globeZ, west, north, east, south, outW, outH, widthM, heightM, keepM }) {
  const bm = await globeReference({ z: globeZ, west, north, east, south, outW, outH });
  const globeMpp = (EARTH_CIRCUMFERENCE * Math.cos(KWEEN[1] * Math.PI / 180)) / (256 * 2 ** globeZ);
  const sigma = Math.max(0.5, globeMpp / (widthM / outW));
  const lowE = await blurRaw(rgb, outW, outH, sigma);
  const lowB = await blurRaw(bm, outW, outH, sigma);
  const out = Buffer.alloc(rgb.length);
  const s = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  let waterPx = 0;
  for (let y = 0; y < outH; y++) {
    const ny = Math.abs((y + 0.5) / outH - 0.5) * heightM; // metres from centre
    for (let x = 0; x < outW; x++) {
      const nx = Math.abs((x + 0.5) / outW - 0.5) * widthM;
      // 0 inside the wide plate's footprint, 1 from 1.6x its half-size outward.
      const r = Math.max(nx / keepM[0], ny / keepM[1]);
      const c = s(1, 1.6, r);
      const i = (y * outW + x) * 3;
      const lum = 0.2126 * bm[i] + 0.7152 * bm[i + 1] + 0.0722 * bm[i + 2];
      const water = 1 - s(28, 52, lum);
      if (water > 0.5) waterPx++;
      for (let ch = 0; ch < 3; ch++) {
        const matched = lowB[i + ch] + (rgb[i + ch] - lowE[i + ch]);
        const target = water * bm[i + ch] + (1 - water) * matched;
        out[i + ch] = Math.max(0, Math.min(255, Math.round(rgb[i + ch] + (target - rgb[i + ch]) * c)));
      }
    }
  }
  console.log('  globe match', { globeZ, sigma: +sigma.toFixed(2), waterShare: +(waterPx / (outW * outH)).toFixed(3) });
  return out;
}

/** Feather band per edge, as a fraction of the plate's size along that axis. */
const FEATHER = { district: 0.08, wide: 0.1, ultra: 0.1 };

/** Alpha mask: opaque centre, smoothstep fade to zero at every edge. Corners multiply both axes. */
function featherMask(w, h, f) {
  const mask = Buffer.alloc(w * h);
  const bw = Math.max(1, f * w);
  const bh = Math.max(1, f * h);
  const s = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
  for (let y = 0; y < h; y++) {
    const ay = s(Math.min(y + 0.5, h - y - 0.5) / bh);
    for (let x = 0; x < w; x++) mask[y * w + x] = Math.round(255 * ay * s(Math.min(x + 0.5, w - x - 0.5) / bw));
  }
  return mask;
}

/**
 * One georeferenced plate: Web Mercator tiles at zoom z, cropped to widthM x heightM around KWEEN,
 * resized to outW x outH, feathered, and encoded as WebP with alpha under `cap` bytes.
 */
async function renderPlate({ key, bp, z, widthM, heightM, outW, outH, cap, quality: q0, minQuality, globeMatch }) {
  const nw = mercOf(-widthM / 2, heightM / 2);
  const se = mercOf(widthM / 2, -heightM / 2);
  const [west, north] = nw;
  const [east, south] = se;
  const range = tileRange(z, west, north, east, south);
  const composites = [];
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) {
      composites.push({ input: await tile(z, x, y), left: (x - range.x0) * 256, top: (y - range.y0) * 256 });
    }
  }
  const sheetW = (range.x1 - range.x0 + 1) * 256;
  const sheetH = (range.y1 - range.y0 + 1) * 256;
  const left = Math.max(0, Math.min(sheetW - 2, Math.floor((west * range.n - range.x0) * 256)));
  const top = Math.max(0, Math.min(sheetH - 2, Math.floor((north * range.n - range.y0) * 256)));
  const right = Math.max(left + 1, Math.min(sheetW, Math.ceil((east * range.n - range.x0) * 256)));
  const bottom = Math.max(top + 1, Math.min(sheetH, Math.ceil((south * range.n - range.y0) * 256)));
  const sheet = await sharp({ create: { width: sheetW, height: sheetH, channels: 3, background: { r: 7, g: 27, b: 36 } } })
    .composite(composites).png().toBuffer();
  let rgb = await sharp(sheet).extract({ left, top, width: right - left, height: bottom - top })
    .resize(outW, outH, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  if (globeMatch) rgb = await matchToGlobe(rgb, { ...globeMatch, west, north, east, south, outW, outH, widthM, heightM });
  const feather = FEATHER[key];
  const alpha = featherMask(outW, outH, feather);
  const rgba = Buffer.alloc(outW * outH * 4);
  for (let i = 0; i < outW * outH; i++) {
    rgba[i * 4] = rgb[i * 3];
    rgba[i * 4 + 1] = rgb[i * 3 + 1];
    rgba[i * 4 + 2] = rgb[i * 3 + 2];
    rgba[i * 4 + 3] = alpha[i];
  }
  const encode = (quality) => sharp(rgba, { raw: { width: outW, height: outH, channels: 4 } })
    .webp({ quality, alphaQuality: 100, effort: 6, smartSubsample: true }).toBuffer();
  let quality = q0;
  let webp = await encode(quality);
  while (webp.length > cap && quality > minQuality) {
    quality -= 4;
    webp = await encode(quality);
  }
  if (webp.length > cap) throw new Error(`${key} ${bp}: ${webp.length} bytes over the ${cap} cap at quality ${quality}`);
  // Reference only: the opaque JPEG this replaces, at the same quality, for the size comparison.
  const jpegBytes = (await sharp(rgb, { raw: { width: outW, height: outH, channels: 3 } }).jpeg({ quality, mozjpeg: true }).toBuffer()).length;
  const name = key === 'district' ? `kween-${bp}` : `kween-${key}-${bp}`;
  await fs.writeFile(`public/aerial/${name}.webp`, webp);
  const [wLon, nLat] = lngLat([west, north]);
  const [eLon, sLat] = lngLat([east, south]);
  const sourceMpp = widthM / outW;
  const plate = {
    key,
    file: `/aerial/${name}.webp`,
    bytes: webp.length,
    jpegBytesSameQuality: jpegBytes,
    quality,
    px: [outW, outH],
    bounds: [wLon, sLat, eLon, nLat],
    frameKm: [widthM / 1000, heightM / 1000],
    sourceMpp,
    sourceZoom: z,
    feather,
  };
  console.log(key, bp, { bytes: webp.length, jpeg: jpegBytes, quality, px: [outW, outH], km: plate.frameKm.map((v) => +v.toFixed(1)), sourceMpp: +sourceMpp.toFixed(1), tiles: composites.length });
  return plate;
}

/** The opening frame, with a margin so the feather sits outside the first view. */
function districtFrame(width, height) {
  const mpp = KWEEN_OPEN_FRAME_M / Math.min(width, height);
  const outW = Math.round(width * margin);
  const outH = Math.round(height * margin);
  return { widthM: width * mpp * margin, heightM: height * mpp * margin, outW, outH };
}

await fs.mkdir('public/aerial', { recursive: true });
const plates = {
  1440: [
    await renderPlate({ key: 'district', bp: 1440, z: CLOSE_Z, ...districtFrame(1440, 900), cap: 226_000, quality: 84, minQuality: 52 }),
    await renderPlate({ key: 'wide', bp: 1440, z: WIDE_Z, widthM: 240_000, heightM: 150_000, outW: 1280, outH: 800, cap: 200_000, quality: 70, minQuality: 40 }),
    await renderPlate({ key: 'ultra', bp: 1440, z: ULTRA_Z.desktop, widthM: 1_500_000, heightM: 937_500, outW: 1560, outH: 975, cap: 150_000, quality: 66, minQuality: 30, globeMatch: { globeZ: 5, keepM: [120_000, 75_000] } }),
  ],
  390: [
    await renderPlate({ key: 'district', bp: 390, z: CLOSE_Z, ...districtFrame(390, 844), cap: 69_000, quality: 84, minQuality: 52 }),
    await renderPlate({ key: 'wide', bp: 390, z: WIDE_Z, widthM: 160_000, heightM: 280_000, outW: 560, outH: 980, cap: 100_000, quality: 70, minQuality: 40 }),
    await renderPlate({ key: 'ultra', bp: 390, z: ULTRA_Z.mobile, widthM: 1_500_000, heightM: 2_600_000, outW: 635, outH: 1100, cap: 70_000, quality: 66, minQuality: 30, globeMatch: { globeZ: 3, keepM: [80_000, 140_000] } }),
  ],
};
const metadata = {
  mosaic: 's2cloudless-2024_3857',
  tiles: `https://tiles.maps.eox.at/wmts/1.0.0/${LAYER}/default/g/{z}/{y}/{x}.jpg`,
  licence: 'CC BY 4.0',
  credit: 'Sentinel-2 cloudless by EOX (contains modified Copernicus Sentinel data 2024)',
  nativeMpp: 10,
  center: KWEEN,
  format: 'WebP with a baked feather alpha; plates listed sharpest first',
  plates,
};
await fs.writeFile('public/aerial/kween.json', JSON.stringify(metadata, null, 2) + '\n');
console.log({ tilesFromCache: cached, tilesFetched: fetched });
