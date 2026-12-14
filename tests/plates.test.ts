import { describe, it, expect } from 'vitest';
import { cameraAt, groundMpp, KWEEN, STAGES } from '@/lib/descent/path';
import { levelBands, maxTileZoomAt, pullOutHandovers, tileMpp } from '@/lib/descent/plates';
import kween from '../public/aerial/kween.json';
import manifest from '../public/tiles/path-manifest.json';

const caps: Record<string, Record<string, number>> = {
  '1440': { district: 226_087, wide: 200_000, ultra: 150_000 },
  '390': { district: 69_056, wide: 100_000, ultra: 70_000 },
};
const views = [
  { w: 1440, h: 900, bp: '1440' },
  { w: 390, h: 844, bp: '390' },
] as const;
/** The pull-out runs from the opening frame to its widest view at t = 0.16, before the Atlantic crossing. */
const PULL_OUT_END = 0.16;

describe('Kween pull-out plates', () => {
  for (const { w, h, bp } of views) {
    const plates = kween.plates[bp];
    const globeZ = maxTileZoomAt(Object.keys(manifest[bp]), KWEEN);
    const pull = pullOutHandovers(KWEEN[1], plates.map((p) => p.sourceMpp), globeZ);

    describe(`${w} px`, () => {
      it('ships district, wide and ultra plates, feathered WebP, centred on the rounded point, within budget', () => {
        expect(plates.map((p) => p.key)).toEqual(['district', 'wide', 'ultra']);
        for (const p of plates) {
          expect(p.file.endsWith('.webp')).toBe(true);
          expect(p.bytes).toBeLessThanOrEqual(caps[bp][p.key]);
          expect(p.feather).toBeGreaterThanOrEqual(0.08);
          expect(p.feather).toBeLessThanOrEqual(0.12);
          const [west, south, east, north] = p.bounds;
          expect((west + east) / 2).toBeCloseTo(KWEEN[0], 6);
          expect(south < KWEEN[1] && KWEEN[1] < north).toBe(true);
        }
        const [, wide, ultra] = plates;
        expect(wide.frameKm[0]).toBeGreaterThanOrEqual(150);
        expect(Math.max(...wide.frameKm)).toBeLessThanOrEqual(300);
        expect(ultra.frameKm[0]).toBeCloseTo(1500, 0);
        // Ultra sits between the wide plate and the first globe tiles.
        expect(ultra.sourceMpp).toBeGreaterThan(wide.sourceMpp * 3);
        expect(ultra.sourceMpp).toBeLessThan(pull.globeMpp / 3);
      });

      it('hands each layer over where the next is at least as sharp on screen', () => {
        expect(pull.globeMpp).toBeCloseTo(tileMpp(KWEEN[1], globeZ), 6);
        const shown = (zoom: number, src: number) => Math.max(groundMpp(KWEEN[1], zoom), src);
        pull.plates.forEach((p, i) => {
          const next = pull.plates[i + 1]?.sourceMpp ?? pull.globeMpp;
          expect(groundMpp(KWEEN[1], p.minZoom)).toBeCloseTo(next, 6);
          const below = p.minZoom - 1e-6;
          expect(shown(below, next)).toBeLessThanOrEqual(shown(below, p.sourceMpp) * (1 + 1e-5));
          if (i > 0) expect(p.minZoom).toBeLessThan(pull.plates[i - 1].minZoom);
        });
      });

      it('covers each plate with contiguous copies, none shrunk more than 2x on screen', () => {
        for (const p of pull.plates) {
          const bands = p.bands;
          expect(bands[0].level).toBe(0);
          expect(bands[0].maxzoom).toBeUndefined();
          expect(bands.at(-1)!.minzoom).toBeCloseTo(p.minZoom, 9);
          for (let k = 1; k < bands.length; k++) expect(bands[k].maxzoom).toBeCloseTo(bands[k - 1].minzoom, 9);
          for (const b of bands) {
            const copyMpp = p.sourceMpp * 2 ** b.level;
            // Widest view in the band is at its minzoom.
            expect(groundMpp(KWEEN[1], b.minzoom) / copyMpp).toBeLessThanOrEqual(2 + 1e-9);
            if (b.maxzoom !== undefined) expect(groundMpp(KWEEN[1], b.maxzoom) / copyMpp).toBeCloseTo(1, 9);
          }
          // At least half and quarter copies.
          expect(bands.length).toBeGreaterThanOrEqual(3);
        }
      });

      it('crosses each handover once, in order, before the Atlantic crossing, with no closer view', () => {
        expect(PULL_OUT_END).toBeLessThan(STAGES.find(s => s.id === "arc")!.start);
        const crossings: number[][] = pull.plates.map(() => []);
        let last = cameraAt(0, w, h).zoom;
        for (let i = 1; i <= 4000; i++) {
          const t = (i / 4000) * PULL_OUT_END;
          const { zoom } = cameraAt(t, w, h);
          expect(zoom).toBeLessThanOrEqual(last + 1e-9);
          pull.plates.forEach((p, j) => {
            if (last >= p.minZoom && zoom < p.minZoom) crossings[j].push(t);
          });
          last = zoom;
        }
        crossings.forEach((c) => expect(c).toHaveLength(1));
        for (let j = 1; j < crossings.length; j++) expect(crossings[j][0]).toBeGreaterThan(crossings[j - 1][0]);
        // The opening frame starts at the district plate's own resolution, so its feather is off screen.
        expect(groundMpp(KWEEN[1], cameraAt(0, w, h).zoom)).toBeGreaterThanOrEqual(plates[0].sourceMpp * 0.99);
      });
    });
  }

  it('refuses layers that do not coarsen in order', () => {
    expect(() => pullOutHandovers(KWEEN[1], [200, 20], 5)).toThrow();
    expect(() => pullOutHandovers(KWEEN[1], [20, 200, 9000], 5)).toThrow();
  });

  it('needs no copies past the handover', () => {
    expect(levelBands(KWEEN[1], 100, 100)).toHaveLength(0);
    expect(levelBands(KWEEN[1], 100, 150)).toHaveLength(1);
  });
});
