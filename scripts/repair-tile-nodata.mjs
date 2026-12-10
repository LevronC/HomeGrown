/**
 * USGS MIXED tiles with transparent no-data were saved as black JPEG.
 * Fill those pixels from the nearest lower-zoom parent already on disk.
 * Idempotent: a second run changes nothing and does not refetch.
 * Raw responses and "this darkness is real water" notes stay in .cache/.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const manifest = JSON.parse(await fs.readFile('public/tiles/path-manifest.json', 'utf8'));
const keys = [...new Set(Object.values(manifest).flatMap((tiles) => Object.keys(tiles)))].sort(
  (a, b) => Number(a.split('/')[0]) - Number(b.split('/')[0]) || a.localeCompare(b),
);
const cacheDir = '.cache/usgs-raw';
const notesPath = '.cache/nodata-notes.json';
const headers = {
  'User-Agent': 'Matchday27-Portfolio/1.0 (nodata repair; kweritlevi@gmail.com)',
};
const delayMs = 300;

await fs.mkdir(cacheDir, { recursive: true });
const notes = await fs.readFile(notesPath, 'utf8').then(JSON.parse).catch(() => ({ natural: [], stable: [] }));
const natural = new Set(notes.natural);
const stable = new Set(notes.stable);

function nearBlack(data) {
  let n = 0;
  for (let i = 0; i < data.length; i += 3) {
    if (data[i] <= 2 && data[i + 1] <= 2 && data[i + 2] <= 2) n++;
  }
  return n;
}

async function rawFor(key) {
  const file = path.join(cacheDir, `${key.replaceAll('/', '_')}`);
  try {
    return await fs.readFile(file);
  } catch {
    const response = await fetch(
      `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${key}`,
      { headers, signal: AbortSignal.timeout(30000) },
    );
    if (!response.ok) throw new Error(`${key} source HTTP ${response.status}`);
    const buf = Buffer.from(await response.arrayBuffer());
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, buf);
    await new Promise((r) => setTimeout(r, delayMs));
    return buf;
  }
}

async function parentPatch(z, y, x) {
  let p = z - 1;
  while (p >= 0) {
    const scale = 2 ** (z - p);
    const file = `public/tiles/usgs/${p}/${Math.floor(y / scale)}/${Math.floor(x / scale)}.jpg`;
    try {
      return await sharp(file)
        .resize(256 * scale, 256 * scale, { kernel: 'nearest' })
        .extract({ left: (x % scale) * 256, top: (y % scale) * 256, width: 256, height: 256 })
        .toBuffer();
    } catch {
      p--;
    }
  }
  throw new Error(`Missing parent for ${z}/${y}/${x}`);
}

let scanned = 0;
let repaired = 0;
let skippedNatural = 0;
let skippedStable = 0;
let fetched = 0;

for (const key of keys) {
  const file = `public/tiles/usgs/${key}.jpg`;
  const pixels = await sharp(file).raw().toBuffer();
  scanned++;
  if (nearBlack(pixels) < 12) continue;
  if (natural.has(key)) {
    skippedNatural++;
    continue;
  }
  if (stable.has(key)) {
    skippedStable++;
    continue;
  }
  const before = await fs.readFile(file);
  const cached = await fs.access(path.join(cacheDir, key.replaceAll('/', '_'))).then(() => true).catch(() => false);
  const raw = await rawFor(key);
  if (!cached) fetched++;
  const meta = await sharp(raw).metadata();
  if (!meta.hasAlpha) {
    natural.add(key);
    continue;
  }
  const [z, y, x] = key.split('/').map(Number);
  const parent = await parentPatch(z, y, x);
  const filled = await sharp(parent).composite([{ input: raw }]).jpeg({ quality: 85 }).toBuffer();
  const filledPixels = await sharp(filled).raw().toBuffer();
  await fs.writeFile(file, filled);
  repaired++;
  if (nearBlack(filledPixels) >= 12 || filled.equals(before)) stable.add(key);
}

await fs.writeFile(
  notesPath,
  JSON.stringify({ natural: [...natural].sort(), stable: [...stable].sort() }, null, 2) + '\n',
);
console.log({ scanned, repaired, fetched, natural: natural.size, stable: stable.size, skippedNatural, skippedStable });
