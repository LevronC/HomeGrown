import { describe, it, expect } from 'vitest';
import { cameraAt, groundMpp, KWEEN, STAGES } from '@/lib/descent/path';
import { maxTileZoomAt, pullOutHandovers, tileMpp } from '@/lib/descent/plates';
import kween from '../public/aerial/kween.json';
import manifest from '../public/tiles/path-manifest.json';

const widths = [
  { w: 1440, h: 900, bp: '1440', close: kween.desktop, wide: kween.wideDesktop },
  { w: 390, h: 844, bp: '390', close: kween.mobile, wide: kween.wideMobile },
] as const;

describe('Kween pull-out plates', () => {
  it('ships both wide plates with their source resolution, centred on the rounded point', () => {
    for (const { wide } of widths) {
      expect(wide.sourceMpp).toBeGreaterThan(0);
      const [west, south, east, north] = wide.bounds;
      expect((west + east) / 2).toBeCloseTo(KWEEN[0], 6);
      expect(wide.frameKm[0]).toBeGreaterThanOrEqual(150);
      expect(wide.frameKm[1]).toBeLessThanOrEqual(300);
      expect(south < KWEEN[1] && KWEEN[1] < north).toBe(true);
    }
    expect(kween.wideDesktop.bytes).toBeLessThanOrEqual(200_000);
    expect(kween.wideMobile.bytes).toBeLessThanOrEqual(100_000);
  });

  for (const { w, h, bp, close, wide } of widths) {
    describe(`${w} px`, () => {
      const globeZ = maxTileZoomAt(Object.keys(manifest[bp]), KWEEN);
      const p = pullOutHandovers(KWEEN[1], close.sourceMpp, wide.sourceMpp, globeZ);

      it('hands over where the next layer is at least as sharp on screen', () => {
        expect(globeZ).toBeGreaterThanOrEqual(0);
        expect(p.mpp.globe).toBeCloseTo(tileMpp(KWEEN[1], globeZ), 6);
        // On-screen m/px of a layer is max(screen, source). Just past each handover the next layer is no softer.
        const shown = (zoom: number, src: number) => Math.max(groundMpp(KWEEN[1], zoom), src);
        for (const [zoom, from, to] of [
          [p.districtMinZoom, p.mpp.district, p.mpp.wide],
          [p.wideMinZoom, p.mpp.wide, p.mpp.globe],
        ] as const) {
          const below = zoom - 1e-6;
          expect(shown(below, to)).toBeLessThanOrEqual(shown(below, from) * (1 + 1e-5));
          expect(groundMpp(KWEEN[1], zoom)).toBeCloseTo(to, 6);
        }
        expect(p.districtMinZoom).toBeGreaterThan(p.wideMinZoom);
      });

      it('crosses each handover once, inside the Kween stage, with no closer view', () => {
        // The pull-out runs from the opening frame to its widest view at t = 0.16, inside the Kween stage.
        const pullOutEnd = 0.16;
        expect(pullOutEnd).toBeLessThan(STAGES[0].end);
        const crossings = { district: [] as number[], wide: [] as number[] };
        let last = cameraAt(0, w, h).zoom;
        for (let i = 1; i <= 4000; i++) {
          const t = (i / 4000) * pullOutEnd;
          const { zoom } = cameraAt(t, w, h);
          expect(zoom).toBeLessThanOrEqual(last + 1e-9);
          if (last >= p.districtMinZoom && zoom < p.districtMinZoom) crossings.district.push(t);
          if (last >= p.wideMinZoom && zoom < p.wideMinZoom) crossings.wide.push(t);
          last = zoom;
        }
        expect(crossings.district).toHaveLength(1);
        expect(crossings.wide).toHaveLength(1);
        expect(crossings.district[0]).toBeLessThan(crossings.wide[0]);
        // The opening frame starts at the district plate's own resolution.
        expect(groundMpp(KWEEN[1], cameraAt(0, w, h).zoom)).toBeGreaterThanOrEqual(close.sourceMpp * 0.99);
      });
    });
  }

  it('refuses layers that do not coarsen in order', () => {
    expect(() => pullOutHandovers(KWEEN[1], 200, 20, 5)).toThrow();
  });
});
