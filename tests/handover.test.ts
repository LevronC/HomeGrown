import { describe, expect, it } from "vitest";
import { globeRotationShare } from "@/lib/globe/geo";
import { GLOBE_HIDE_AT, LINE_REVEAL_MAX_M, sampleHandover } from "@/lib/stadium/handover";

const STEPS = 10000;
const ts = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
const stadiumShown = (h: ReturnType<typeof sampleHandover>) =>
  h.groundVisible || h.pitchSurface > 0 || h.lineRadiusM > 0 || h.goals > 0 || h.stands > 0 || h.floodlights > 0;

describe("Globe-to-stadium handover (no translucency, no overlap)", () => {
  it("never shows globe and stadium in the same frame", () => {
    for (const t of ts) {
      const h = sampleHandover(t);
      expect(h.globeVisible && stadiumShown(h)).toBe(false);
    }
  });

  it("hides the globe only once it is exactly ground-coloured, after it has finished turning", () => {
    expect(sampleHandover(GLOBE_HIDE_AT - 1e-6).globeBlend).toBeGreaterThan(0.999);
    expect(sampleHandover(GLOBE_HIDE_AT).globeVisible).toBe(false);
    expect(globeRotationShare(GLOBE_HIDE_AT)).toBe(1);
  });

  it("assembles in order: surface, lines (centre out), goals and stands, then floodlights", () => {
    const firstAbove = (key: "pitchSurface" | "lineRadiusM" | "stands" | "floodlights") =>
      ts.find((t) => sampleHandover(t)[key] > 0) ?? 1;
    expect(firstAbove("pitchSurface")).toBeLessThan(firstAbove("lineRadiusM"));
    expect(firstAbove("lineRadiusM")).toBeLessThan(firstAbove("stands"));
    expect(firstAbove("stands")).toBeLessThan(firstAbove("floodlights"));
  });

  it("every stage is monotone and continuous in scroll (reversible, no pops)", () => {
    let prev = sampleHandover(0);
    for (const t of ts.slice(1)) {
      const h = sampleHandover(t);
      for (const key of ["globeBlend", "pitchSurface", "goals", "stands", "roof", "floodlights"] as const) {
        expect(h[key]).toBeGreaterThanOrEqual(prev[key]);
        expect(h[key] - prev[key]).toBeLessThan(0.02);
      }
      expect(h.lineRadiusM - prev.lineRadiusM).toBeLessThan(1);
      prev = h;
    }
  });

  it("ends fully assembled and starts fully globe", () => {
    const start = sampleHandover(0);
    expect(start.globeVisible).toBe(true);
    expect(start.globeBlend).toBe(0);
    const end = sampleHandover(1);
    expect([end.pitchSurface, end.goals, end.stands, end.roof, end.floodlights]).toEqual([1, 1, 1, 1, 1]);
    expect(end.lineRadiusM).toBeCloseTo(LINE_REVEAL_MAX_M, 6);
  });
});
