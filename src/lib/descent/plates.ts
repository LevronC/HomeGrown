/**
 * Pull-out handovers over Kween: district plate, then wide plate, then globe tiles.
 * No browser dependencies, so the numbers are unit-tested.
 *
 * On screen a layer shows max(screenMpp, layer.sourceMpp) metres per screen pixel. With the map at
 * pixelRatio 1, screenMpp is groundMpp(lat, zoom). Pulling out, the next (coarser) layer is equal or
 * sharper on screen once screenMpp >= next.sourceMpp, so the handover zoom is zoomForMpp(lat, next.sourceMpp).
 * Layers hide below their handover zoom (MapLibre `minzoom`), so each switch lands on one scroll step.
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

export type PullOut = {
  /** District plate visible while zoom >= this. */
  districtMinZoom: number;
  /** Wide plate visible while zoom >= this. */
  wideMinZoom: number;
  /** On-screen source resolution of each layer, sharpest first. */
  mpp: { district: number; wide: number; globe: number };
};

export function pullOutHandovers(lat: number, districtMpp: number, wideMpp: number, globeTileZoom: number): PullOut {
  const globe = tileMpp(lat, globeTileZoom);
  if (!(districtMpp < wideMpp && wideMpp < globe)) {
    throw new Error(`Pull-out layers must coarsen in order: ${districtMpp}, ${wideMpp}, ${globe} m/px`);
  }
  return {
    districtMinZoom: zoomForMpp(lat, wideMpp),
    wideMinZoom: zoomForMpp(lat, globe),
    mpp: { district: districtMpp, wide: wideMpp, globe },
  };
}
