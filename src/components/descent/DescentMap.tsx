'use client';
import { useEffect, useRef } from 'react';
import type { Map as LibreMap, GeoJSONSource, StyleSpecification } from 'maplibre-gl';
import { getScrollState, subscribeScroll } from '@/lib/scroll/scrollStore';
import { cameraAt, FIELD, KWEEN, HANDOVER, STAGES, clamp, stageAt } from '@/lib/descent/path';
import { maxTileZoomAt, pullOutHandovers, type PullOut } from '@/lib/descent/plates';
import { createArc } from '@/lib/descent/arc';
import { releaseMap } from '@/lib/descent/mapLifecycle';
import { TileQueue } from '@/lib/descent/tiles';
import manifest from '../../../public/tiles/path-manifest.json';

type AerialMeta = {
  handoverFile: string;
  handoverBounds: [number, number, number, number];
};

export function DescentMap({ onUnavailable }: { onUnavailable: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const fail = useRef(onUnavailable);
  useEffect(() => {
    fail.current = onUnavailable;
  });
  useEffect(() => {
    let cancelled = false;
    let map: LibreMap | undefined;
    let unsubscribe: (() => void) | undefined;
    let removeProtocol: (() => void) | undefined;
    let raf = 0;
    let queue: TileQueue | undefined;
    const start = async () => {
      const ml = await import('maplibre-gl');
      if (cancelled || !host.current) return;
      queue = new TileQueue();
      const width = innerWidth;
      const height = innerHeight;
      const bp = width < 768 ? '390' : '1440';
      const tiles = manifest[bp] as Record<string, number>;
      const allowed = new Set(Object.keys(tiles));
      // A missing edge tile resolves to a georeferenced parent, never a blank tile.
      const protocol = async ({ url }: { url: string }) => {
        let key = url.replace('usgs://', '');
        const original = key.split('/').map(Number);
        let [z, y, x] = original;
        while (!allowed.has(key) && z > 0) {
          z--;
          y = Math.floor(y / 2);
          x = Math.floor(x / 2);
          key = `${z}/${y}/${x}`;
        }
        const bytes = await queue!.request(`/tiles/usgs/${key}.jpg`, -1);
        if (z === original[0]) return { data: bytes };
        const image = await createImageBitmap(new Blob([bytes]));
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const scale = 2 ** (original[0] - z);
        const size = 256 / scale;
        canvas.getContext('2d')!.drawImage(image, (original[2] % scale) * size, (original[1] % scale) * size, size, size, 0, 0, 256, 256);
        image.close();
        const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/jpeg', 0.85));
        return { data: await blob.arrayBuffer() };
      };
      ml.addProtocol('usgs', protocol);
      removeProtocol = () => ml.removeProtocol('usgs');
      // The district JPEG is the hero. The wide plate follows it, then globe tiles stream as the camera pulls out.
      type Plate = { file: string; bounds: [number, number, number, number]; sourceMpp: number };
      let kweenShot: Plate | null = null;
      let wideShot: Plate | null = null;
      try {
        const kweenMeta = await fetch('/aerial/kween.json').then((r) => (r.ok ? r.json() : null));
        kweenShot = width < 768 ? kweenMeta?.mobile : kweenMeta?.desktop;
        wideShot = width < 768 ? kweenMeta?.wideMobile : kweenMeta?.wideDesktop;
        // Only this breakpoint's hero loads first. The wide plate is requested by its map source right after.
        if (kweenShot?.file) await fetch(kweenShot.file);
      } catch (error) {
        if (cancelled) return;
        console.error('Kween opening', error);
      }
      if (cancelled || !host.current) return;
      const sources: Record<string, unknown> = {
        base: { type: 'raster', tiles: ['usgs://{z}/{y}/{x}'], tileSize: 256, maxzoom: 0 },
        imagery: { type: 'raster', tiles: ['usgs://{z}/{y}/{x}'], bounds: [-125, -30, 65, 55], tileSize: 256, maxzoom: 16 },
      };
      const layers: Record<string, unknown>[] = [
        { id: 'space', type: 'background', paint: { 'background-color': '#071b24' } },
        { id: 'base', type: 'raster', source: 'base', paint: { 'raster-fade-duration': 0 } },
        { id: 'imagery', type: 'raster', source: 'imagery', paint: { 'raster-fade-duration': 0 } },
      ];
      const plate = (id: string, shot: Plate, minzoom?: number) => {
        const [west, south, east, north] = shot.bounds;
        sources[id] = {
          type: 'image',
          url: shot.file,
          coordinates: [
            [west, north],
            [east, north],
            [east, south],
            [west, south],
          ],
        };
        layers.push({ id, type: 'raster', source: id, ...(minzoom === undefined ? {} : { minzoom }), paint: { 'raster-fade-duration': 0 } });
      };
      // Each plate hides below the zoom where the layer under it is as sharp on screen (see plates.ts).
      let handovers: PullOut | null = null;
      if (kweenShot?.sourceMpp && wideShot?.sourceMpp) {
        try {
          handovers = pullOutHandovers(KWEEN[1], kweenShot.sourceMpp, wideShot.sourceMpp, maxTileZoomAt(allowed, KWEEN));
        } catch (error) {
          console.error('Kween pull-out', error);
        }
      }
      if (wideShot && handovers) plate('kween-wide', wideShot, handovers.wideMinZoom);
      if (kweenShot) plate('kween', kweenShot, handovers?.districtMinZoom);
      (window as unknown as { __pullOut?: PullOut | null }).__pullOut = handovers;
      try {
        map = new ml.Map({
          container: host.current,
          interactive: false,
          attributionControl: false,
          pixelRatio: 1,
          fadeDuration: 0,
          maxTileCacheSize: 1000,
          canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true },
          ...cameraAt(getScrollState().globe, width, height),
          style: {
            version: 8,
            projection: { type: 'globe' },
            sources,
            layers,
          } as StyleSpecification,
        });
      } catch (error) {
        console.error('Map initialization', error);
        fail.current();
        return;
      }
      const m = map;
      (window as unknown as { __descentMap?: LibreMap }).__descentMap = m;
      m.on('error', (e) => console.error('Map imagery:', e.error.message));
      m.once('load', async () => {
        if (cancelled) return;
        m.addLayer(createArc(() => getScrollState().globe));
        for (const name of ['florida', 'volusia', 'deland']) {
          m.addSource(name, { type: 'geojson', data: `/geo/${name}.json`, lineMetrics: true });
          for (const halo of [true, false]) {
            m.addLayer({
              id: `${name}-${halo ? 'halo' : 'line'}`,
              source: name,
              type: 'line',
              layout: { 'line-cap': 'round', 'line-join': 'round' },
              paint: { 'line-color': halo ? '#ffffff' : '#095540', 'line-width': halo ? 2.5 : 1.5, 'line-opacity': 0 },
            });
          }
        }
        m.addSource('marker', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: KWEEN } } });
        m.addLayer({
          id: 'marker',
          type: 'circle',
          source: 'marker',
          paint: { 'circle-radius': 4, 'circle-color': '#ffffff', 'circle-stroke-color': '#095540', 'circle-stroke-width': 1.5 },
        });
        const meta = await fetch('/aerial/metadata.json').then((r) => (r.ok ? (r.json() as Promise<AerialMeta>) : null)).catch(() => null);
        if (cancelled) return;
        let ortho = false;
        let lastStage = '';
        const update = () => {
          if (cancelled) return;
          const t = getScrollState().globe;
          m.jumpTo(cameraAt(t, innerWidth, innerHeight));
          const stage = stageAt(t);
          host.current?.setAttribute('data-stage', stage.id);
          if (meta && !ortho && t > 0.58) {
            ortho = true;
            const [west, south, east, north] = meta.handoverBounds;
            m.addSource('ortho', {
              type: 'image',
              url: meta.handoverFile,
              coordinates: [
                [west, north],
                [east, north],
                [east, south],
                [west, south],
              ],
            });
            m.addLayer({ id: 'ortho', type: 'raster', source: 'ortho', minzoom: 14, paint: { 'raster-fade-duration': 0 } }, 'marker');
          }
          for (const s of STAGES.filter((s) => ['florida', 'volusia', 'deland'].includes(s.id))) {
            const p = clamp((t - s.start) / 0.045);
            const opacity = t < s.start ? 0 : 1 - clamp((t - (s.end - 0.025)) / 0.025);
            for (const suffix of ['halo', 'line']) {
              m.setPaintProperty(`${s.id}-${suffix}`, 'line-opacity', opacity);
              m.setPaintProperty(`${s.id}-${suffix}`, 'line-gradient', [
                'step',
                ['line-progress'],
                suffix === 'halo' ? '#ffffff' : '#095540',
                Math.max(0.00001, p),
                'rgba(0,0,0,0)',
              ]);
            }
          }
          if (stage.id !== lastStage) {
            lastStage = stage.id;
            (m.getSource('marker') as GeoJSONSource)?.setData({
              type: 'Feature',
              properties: {},
              geometry: { type: 'Point', coordinates: t < 0.3 ? KWEEN : FIELD },
            });
          }
          const ahead = t === 0 ? 0.025 : Math.min(HANDOVER, t + 0.08);
          for (const [key, first] of Object.entries(tiles)) {
            if (first <= ahead) queue!.request(`/tiles/usgs/${key}.jpg`, first < t ? 1 : 2 + first).catch(() => {});
          }
        };
        const schedule = () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(update);
        };
        unsubscribe = subscribeScroll(schedule);
        update();
      });
    };
    start().catch((error) => {
      if (cancelled) return;
      console.error('Map startup', error);
      fail.current();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      unsubscribe?.();
      queue?.stop();
      removeProtocol?.();
      if (map) {
        const gl = releaseMap(map);
        (window as unknown as { __releasedMapContext?: WebGLRenderingContext | null }).__releasedMapContext = gl;
      }
      (window as unknown as { __descentMap?: LibreMap }).__descentMap = undefined;
    };
  }, []);
  return <div ref={host} className="descent-map" aria-hidden="true" data-map="descent" />;
}
