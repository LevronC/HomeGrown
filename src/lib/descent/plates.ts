/**
 * Pull-out over Kween: district plate, wide plate, ultra-wide plate, then globe tiles.
 * No browser dependencies, so the numbers are unit-tested.
 *
 * Handovers. On screen a layer shows max(screenMpp, layer.sourceMpp) metres per screen pixel. With the map at
 * pixelRatio 1, screenMpp is groundMpp(lat, zoom). Pulling out, the next (coarser) layer is equal or sharper on
 * screen once screenMpp >= next.sourceMpp, so a plate hides below zoomForMpp(lat, next.sourceMpp).
 *
 * Levels. MapLibre image and canvas sources are not mipmapped, so a plate shrunk more than 2x aliases.
 * Each plate gets pre-filtered copies at 1/2, 1/4, ... size (made in the browser, no download). Copy k has
 * source resolution sourceMpp * 2^k and is shown while screenMpp is in [sourceMpp * 2^k, sourceMpp * 2^(k+1)),
 * so no copy is ever drawn shrunk by more than 2x. Copies are added only up to the plate's handover.
 */
import { groundMpp, mercator, zoomForMpp } from './path';

/** Metres per pixel of a 256 px raster tile at tile zoom z. groundMpp is for 512 px tiles, hence z - 1. */
export function tileMpp(lat: number, z: number) {
  return groundMpp(lat, z - 1);
}

/** Highest tile zoom in a `z/y/x` key set whose tile covers the point. */
export function maxTileZoomAt(keys: Iterable<string>, [lon, lat]: readonly [number, number]) {
  const [mx, my] = mercator([lon, lat]);
  let best = -1;
  for (const key of keys) {
    const [z, y, x] = key.split('/').map(Number);
    const n = 2 ** z;
    if (z > best && Math.floor(mx * n) === x && Math.floor(my * n) === y) best = z;
  }
  return best;
}

export type Band = {
  /** Copy k is the plate at 1 / 2^k of its size. */
  level: number;
  /** Shown while zoom >= minzoom ... */
  minzoom: number;
  /** ... and zoom < maxzoom. Undefined for the full-size copy. */
  maxzoom?: number;
};

export type PlateHandover = {
  sourceMpp: number;
  /** Screen m/px where the layer beneath is as sharp: the plate hides past it. */
  handoverMpp: number;
  /** The plate is visible while zoom >= minZoom. */
  minZoom: number;
  bands: Band[];
};

export type PullOut = { plates: PlateHandover[]; globeMpp: number };

/** Copies of a plate needed between its own resolution and its handover, each shrunk at most 2x on screen. */
export function levelBands(lat: number, sourceMpp: number, handoverMpp: number): Band[] {
  const bands: Band[] = [];
  for (let k = 0; sourceMpp * 2 ** k < handoverMpp; k++) {
    const upper = Math.min(sourceMpp * 2 ** (k + 1), handoverMpp);
    bands.push({ level: k, minzoom: zoomForMpp(lat, upper), maxzoom: k === 0 ? undefined : zoomForMpp(lat, sourceMpp * 2 ** k) });
  }
  return bands;
}

/** `plateMpp` sharpest first. Throws unless every layer, globe tiles last, is coarser than the one before. */
export function pullOutHandovers(lat: number, plateMpp: readonly number[], globeTileZoom: number): PullOut {
  const globeMpp = tileMpp(lat, globeTileZoom);
  const chain = [...plateMpp, globeMpp];
  for (let i = 1; i < chain.length; i++) {
    if (!(chain[i - 1] < chain[i])) throw new Error(`Pull-out layers must coarsen in order: ${chain.join(', ')} m/px`);
  }
  return {
    globeMpp,
    plates: plateMpp.map((sourceMpp, i) => {
      const handoverMpp = chain[i + 1];
      return { sourceMpp, handoverMpp, minZoom: zoomForMpp(lat, handoverMpp), bands: levelBands(lat, sourceMpp, handoverMpp) };
    }),
  };
}
