/**
 * USDA NAIP (public domain), 30 October 2025, 0.30 m, from the Microsoft
 * Planetary Computer public mirror. Anonymous signed read, no account and no
 * API key. The source GeoTIFF is never written into the repo.
 *
 * Writes a north-up Web Mercator JPEG centred on the measured field centre,
 * plus public/aerial/metadata.json. Re-running replaces those two files only.
 */
import fs from 'node:fs/promises';
import { fromUrl } from 'geotiff';
import proj4 from 'proj4';
import sharp from 'sharp';
import { EARTH_CIRCUMFERENCE, FIELD, groundMpp, lngLat, mercator, zoomForMpp } from '../src/lib/descent/path.ts';

const STAC = 'https://planetarycomputer.microsoft.com/api/stac/v1/search';
const search = await fetch(STAC, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    collections: ['naip'],
    intersects: { type: 'Point', coordinates: [-81.3, 29.0201] },
    datetime: '2025-10-30T00:00:00Z/2025-10-30T23:59:59Z',
    limit: 4,
  }),
}).then((r) => r.json());
const item = search.features?.find((f) => f.id === 'fl_m_2908162_se_17_030_20251030') ?? search.features?.[0];
if (!item) throw new Error('NAIP scene for 2025-10-30 was not in the public STAC response');
const asset = item.assets.image.href;
const signed = await fetch(
  `https://planetarycomputer.microsoft.com/api/sas/v1/sign?href=${encodeURIComponent(asset)}`,
).then((r) => r.json());
if (!signed.href) throw new Error('Anonymous Planetary Computer signing unavailable');

const tiff = await fromUrl(signed.href, { allowFullFile: false });
const image = await tiff.getImage();
const origin = image.getOrigin();
const resolution = image.getResolution();
const geoKeys = image.getGeoKeys();
const nativeMpp = Math.abs(resolution[0]);
if (geoKeys.ProjectedCSTypeGeoKey !== 26917) throw new Error(`Unexpected CRS ${geoKeys.ProjectedCSTypeGeoKey}`);
if (nativeMpp > 0.32 || nativeMpp < 0.2) throw new Error(`Unexpected resolution ${nativeMpp}`);

proj4.defs('EPSG:26917', '+proj=utm +zone=17 +datum=NAD83 +units=m +no_defs');

const measured = JSON.parse(await fs.readFile('.cache/field-measure.json', 'utf8').catch(() => 'null'));
const centerLonLat = measured?.center ?? FIELD;
const center = mercator(centerLonLat);
const cos = Math.cos(centerLonLat[1] * Math.PI / 180);
const unit = EARTH_CIRCUMFERENCE * cos;

// Square crop in local metres. 720 m covers the nadir frame (461 x 288 m at
// 1440 x 900, 0.32 m/px) with margin, and stays under a 1.5x upsample.
const halfM = measured?.halfMetres ?? 360;
const spacing = nativeMpp / unit;
const half = halfM / unit;
const west = center[0] - half;
const east = center[0] + half;
const north = center[1] - half;
const south = center[1] + half;
const corners = [
  [west, north],
  [east, north],
  [east, south],
  [west, south],
].map((p) => proj4('EPSG:4326', 'EPSG:26917', lngLat(p)));
const minx = Math.min(...corners.map((p) => p[0]));
const maxx = Math.max(...corners.map((p) => p[0]));
const miny = Math.min(...corners.map((p) => p[1]));
const maxy = Math.max(...corners.map((p) => p[1]));
const window = [
  Math.max(0, Math.floor((minx - origin[0]) / resolution[0]) - 2),
  Math.max(0, Math.floor((maxy - origin[1]) / resolution[1]) - 2),
  Math.min(image.getWidth(), Math.ceil((maxx - origin[0]) / resolution[0]) + 2),
  Math.min(image.getHeight(), Math.ceil((miny - origin[1]) / resolution[1]) + 2),
];
console.log({ id: item.id, datetime: item.properties.datetime, origin, resolution, nativeMpp, window, center: centerLonLat });

const raster = await image.readRasters({ window, samples: [0, 1, 2], interleave: true });
const rw = window[2] - window[0];
const rh = window[3] - window[1];

function sample(mx, my, out, i) {
  const [e, n] = proj4('EPSG:4326', 'EPSG:26917', lngLat([mx, my]));
  const px = (e - origin[0]) / resolution[0] - window[0] - 0.5;
  const py = (n - origin[1]) / resolution[1] - window[1] - 0.5;
  const x = Math.floor(px);
  const y = Math.floor(py);
  const dx = px - x;
  const dy = py - y;
  if (x < 1 || y < 1 || x + 1 >= rw || y + 1 >= rh) {
    out[i] = out[i + 1] = out[i + 2] = 0;
    return false;
  }
  for (let c = 0; c < 3; c++) {
    out[i + c] = Math.round(
      (1 - dy) * ((1 - dx) * raster[(y * rw + x) * 3 + c] + dx * raster[(y * rw + x + 1) * 3 + c]) +
        dy * ((1 - dx) * raster[((y + 1) * rw + x) * 3 + c] + dx * raster[((y + 1) * rw + x + 1) * 3 + c]),
    );
  }
  return true;
}

const size = Math.round((halfM * 2) / nativeMpp);
const buf = Buffer.alloc(size * size * 3);
let misses = 0;
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const ok = sample(west + (x + 0.5) * spacing, north + (y + 0.5) * spacing, buf, (y * size + x) * 3);
    if (!ok) misses++;
  }
}
if (misses > size * 8) throw new Error(`Crop left the source scene (${misses} pixels)`);

await fs.mkdir('public/aerial', { recursive: true });
await fs.mkdir('.cache', { recursive: true });
const jpeg = await sharp(buf, { raw: { width: size, height: size, channels: 3 } }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
await fs.writeFile('public/aerial/spec-martin.jpg', jpeg);
await sharp(jpeg).resize(1400, 1400, { fit: 'inside' }).jpeg({ quality: 80 }).toFile('.cache/naip-inspect.jpg');

const nw = lngLat([west, north]);
const se = lngLat([east, south]);
const handoverBounds = [nw[0], se[1], se[0], nw[1]];
const desktopMpp = groundMpp(centerLonLat[1], zoomForMpp(centerLonLat[1], 0.32));
const mobileMpp = groundMpp(centerLonLat[1], zoomForMpp(centerLonLat[1], 0.4));
const metadata = {
  sourceId: item.id,
  asset,
  acquired: item.properties.datetime,
  nativeMpp,
  crs: `EPSG:${geoKeys.ProjectedCSTypeGeoKey}`,
  licence: 'USDA NAIP, public domain',
  mirror: 'Microsoft Planetary Computer public STAC (anonymous SAS read, no account, no API key)',
  handoverFile: '/aerial/spec-martin.jpg',
  handoverBytes: jpeg.length,
  handoverSize: size,
  handoverMpp: nativeMpp,
  handoverBounds,
  field: centerLonLat,
  fieldBearingDeg: measured?.bearingDeg ?? null,
  mainStandSide: measured?.mainStand ?? null,
  screen: {
    desktop: { cssPxMpp: 0.32, upscale: nativeMpp / desktopMpp },
    mobile: { cssPxMpp: 0.4, upscale: nativeMpp / mobileMpp },
  },
};
await fs.writeFile('public/aerial/metadata.json', JSON.stringify(metadata, null, 2) + '\n');
console.log({ size, bytes: jpeg.length, misses, bearing: metadata.fieldBearingDeg, upscale: metadata.screen });
