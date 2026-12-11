/**
 * District-scale Sentinel-2 cloudless opening over Kween.
 * EOX s2cloudless-2024, CC BY 4.0. Source tiles stay in .cache/eox.
 * The committed files are the two JPEGs and kween.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { EARTH_CIRCUMFERENCE, KWEEN, KWEEN_OPEN_FRAME_M, mercator, lngLat } from '../src/lib/descent/path.ts';

const CLOSE_Z = 12;
const WIDE_Z = 10;
const LAYER = 's2cloudless-2024_3857';
const UA = 'Matchday27-Portfolio/1.0 (Kween district opening; kweritlevi@gmail.com)';
const cache = '.cache/eox';
const margin = 1.22;

function view(width, height) {
  const mpp = KWEEN_OPEN_FRAME_M / Math.min(width, height);
  return { mpp, widthM: width * mpp * margin, heightM: height * mpp * margin, outW: Math.round(width * margin), outH: Math.round(height * margin) };
}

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

async function tile(z, x, y) {
  const file = path.join(cache, `${z}_${y}_${x}.jpg`);
  try {
    return await fs.readFile(file);
  } catch {
    const url = `https://tiles.maps.eox.at/wmts/1.0.0/${LAYER}/default/g/${z}/${y}/${x}.jpg`;
    let response = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      response = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }).catch(() => null);
      if (response?.ok) break;
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
    if (!response?.ok) throw new Error(`${url} HTTP ${response?.status ?? 'network'}`);
    const buf = Buffer.from(await response.arrayBuffer());
    await fs.mkdir(cache, { recursive: true });
    await fs.writeFile(file, buf);
    await new Promise((r) => setTimeout(r, 250));
    return buf;
  }
}

async function render(name, width, height) {
  const frame = view(width, height);
  const halfW = frame.widthM / 2;
  const halfH = frame.heightM / 2;
  const nw = mercOf(-halfW, halfH);
  const se = mercOf(halfW, -halfH);
  const west = nw[0];
  const north = nw[1];
  const east = se[0];
  const south = se[1];
  const range = tileRange(CLOSE_Z, west, north, east, south);
  const tiles = [];
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) tiles.push(await tile(CLOSE_Z, x, y));
  }
  const cols = range.x1 - range.x0 + 1;
  const rows = range.y1 - range.y0 + 1;
  const composites = [];
  let i = 0;
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) {
      composites.push({ input: tiles[i++], left: (x - range.x0) * 256, top: (y - range.y0) * 256 });
    }
  }
  const sheetW = cols * 256;
  const sheetH = rows * 256;
  const left = Math.max(0, Math.min(sheetW - 2, Math.floor((west * range.n - range.x0) * 256)));
  const top = Math.max(0, Math.min(sheetH - 2, Math.floor((north * range.n - range.y0) * 256)));
  const right = Math.max(left + 1, Math.min(sheetW, Math.ceil((east * range.n - range.x0) * 256)));
  const bottom = Math.max(top + 1, Math.min(sheetH, Math.ceil((south * range.n - range.y0) * 256)));
  const sheetBuf = await sharp({
    create: { width: sheetW, height: sheetH, channels: 3, background: { r: 7, g: 27, b: 36 } },
  }).composite(composites).png().toBuffer();
  const extracted = await sharp(sheetBuf).extract({
    left,
    top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
  }).toBuffer();
  let quality = 76;
  let jpeg = await sharp(extracted).resize(frame.outW, frame.outH, { fit: 'fill' }).jpeg({ quality, mozjpeg: true }).toBuffer();
  const cap = width < 768 ? 500_000 : 800_000;
  while (jpeg.length > cap && quality > 52) {
    quality -= 6;
    jpeg = await sharp(extracted).resize(frame.outW, frame.outH, { fit: 'fill' }).jpeg({ quality, mozjpeg: true }).toBuffer();
  }
  const file = `public/aerial/kween-${width}.jpg`;
  await fs.writeFile(file, jpeg);
  const [wLon, nLat] = lngLat([west, north]);
  const [eLon, sLat] = lngLat([east, south]);
  console.log(name, { bytes: jpeg.length, quality, px: [frame.outW, frame.outH], km: [+(frame.widthM / 1000).toFixed(1), +(frame.heightM / 1000).toFixed(1)], tiles: tiles.length });
  const sourceMpp = frame.widthM / frame.outW;
  return { file: `/aerial/kween-${width}.jpg`, bytes: jpeg.length, quality, bounds: [wLon, sLat, eLon, nLat], frameKm: [frame.widthM / 1000, frame.heightM / 1000], sourceMpp };
}

/** Wider pull-out plate, 150 to 300 km, compressed under the hero-adjacent byte cap. */
async function renderWide(name, widthKm, heightKm, outW, outH, cap) {
  const widthM = widthKm * 1000;
  const heightM = heightKm * 1000;
  const nw = mercOf(-widthM / 2, heightM / 2);
  const se = mercOf(widthM / 2, -heightM / 2);
  const west = nw[0], north = nw[1], east = se[0], south = se[1];
  const range = tileRange(WIDE_Z, west, north, east, south);
  const tiles = [];
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) tiles.push(await tile(WIDE_Z, x, y));
  }
  const cols = range.x1 - range.x0 + 1;
  const rows = range.y1 - range.y0 + 1;
  const composites = [];
  let i = 0;
  for (let y = range.y0; y <= range.y1; y++) {
    for (let x = range.x0; x <= range.x1; x++) {
      composites.push({ input: tiles[i++], left: (x - range.x0) * 256, top: (y - range.y0) * 256 });
    }
  }
  const sheetW = cols * 256;
  const sheetH = rows * 256;
  const left = Math.max(0, Math.min(sheetW - 2, Math.floor((west * range.n - range.x0) * 256)));
  const top = Math.max(0, Math.min(sheetH - 2, Math.floor((north * range.n - range.y0) * 256)));
  const right = Math.max(left + 1, Math.min(sheetW, Math.ceil((east * range.n - range.x0) * 256)));
  const bottom = Math.max(top + 1, Math.min(sheetH, Math.ceil((south * range.n - range.y0) * 256)));
  const sheetBuf = await sharp({
    create: { width: sheetW, height: sheetH, channels: 3, background: { r: 7, g: 27, b: 36 } },
  }).composite(composites).png().toBuffer();
  const extracted = await sharp(sheetBuf).extract({ left, top, width: right - left, height: bottom - top }).toBuffer();
  let quality = 70;
  let jpeg = await sharp(extracted).resize(outW, outH, { fit: 'fill' }).jpeg({ quality, mozjpeg: true }).toBuffer();
  while (jpeg.length > cap && quality > 40) {
    quality -= 6;
    jpeg = await sharp(extracted).resize(outW, outH, { fit: 'fill' }).jpeg({ quality, mozjpeg: true }).toBuffer();
  }
  const file = `public/aerial/kween-wide-${name}.jpg`;
  await fs.writeFile(file, jpeg);
  const [wLon, nLat] = lngLat([west, north]);
  const [eLon, sLat] = lngLat([east, south]);
  const sourceMpp = widthM / outW;
  console.log('wide', name, { bytes: jpeg.length, quality, km: [widthKm, heightKm], sourceMpp: +sourceMpp.toFixed(1), tiles: tiles.length });
  return { file: `/aerial/kween-wide-${name}.jpg`, bytes: jpeg.length, quality, bounds: [wLon, sLat, eLon, nLat], frameKm: [widthKm, heightKm], sourceMpp };
}

await fs.mkdir('public/aerial', { recursive: true });
const desktop = await render('desktop', 1440, 900);
const mobile = await render('mobile', 390, 844);
const wideDesktop = await renderWide('1440', 240, 150, 1280, 800, 200_000);
const wideMobile = await renderWide('390', 160, 280, 560, 980, 100_000);
const metadata = {
  mosaic: 's2cloudless-2024_3857',
  tiles: `https://tiles.maps.eox.at/wmts/1.0.0/${LAYER}/default/g/{z}/{y}/{x}.jpg`,
  licence: 'CC BY 4.0',
  credit: 'Sentinel-2 cloudless by EOX (contains modified Copernicus Sentinel data 2024)',
  nativeMpp: 10,
  center: KWEEN,
  desktop,
  mobile,
  wideDesktop,
  wideMobile,
};
await fs.writeFile('public/aerial/kween.json', JSON.stringify(metadata, null, 2) + '\n');
console.log({ desktop: desktop.bytes, mobile: mobile.bytes });
