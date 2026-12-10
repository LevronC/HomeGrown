import { describe, expect, it, vi } from "vitest";
import { captionOpacity } from "@/components/overlays/SceneCaption";
import { ARC_LEAD, arcDrawShare } from "@/components/stadium/GlobeIntro";
import { globeRotationShare } from "@/lib/globe/geo";
import { revealedLineCount } from "@/lib/pitch/formation";
import {
  getScrollState,
  resetScrollState,
  setScrollState,
  setSectionProgress,
  subscribeScroll,
} from "@/lib/scroll/scrollStore";

describe("Scroll store", () => {
  it("notifies only on real changes and clamps section progress", () => {
    resetScrollState();
    const listener = vi.fn();
    const off = subscribeScroll(listener);
    setScrollState({ globe: 0.5 });
    setScrollState({ globe: 0.5 });
    setSectionProgress("enter", "team-sheet", 1.4);
    setSectionProgress("enter", "team-sheet", 1);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getScrollState().enter["team-sheet"]).toBe(1);
    off();
  });
});

describe("Section 0 timing", () => {
  it("starts drawing the arc on the first scroll pixel and keeps its tip near the rotation", () => {
    expect(arcDrawShare(0)).toBe(0);
    expect(arcDrawShare(0.02)).toBeGreaterThan(0.03);
    expect(arcDrawShare(0.88)).toBe(1);
    for (let t = 0; t < 1; t += 0.01) {
      expect(arcDrawShare(t + 0.01)).toBeGreaterThanOrEqual(arcDrawShare(t));
      // Never more than the lead ahead of the globe, so the arc stays on the visible face.
      expect(arcDrawShare(t) - globeRotationShare(t)).toBeLessThanOrEqual(ARC_LEAD + 1e-9);
    }
  });

  it("never shows both captions at full strength", () => {
    for (let t = 0; t <= 1; t += 0.01) {
      const origin = captionOpacity(t, undefined, [0.3, 0.52]);
      const arrival = captionOpacity(t, [0.62, 0.82]);
      expect(Math.min(origin, arrival)).toBe(0);
    }
  });
});

describe("Formation reveal", () => {
  it("reveals back to front", () => {
    expect(revealedLineCount(0)).toBe(1);
    expect(revealedLineCount(0.2)).toBe(2);
    expect(revealedLineCount(0.5)).toBe(3);
    expect(revealedLineCount(1)).toBe(4);
  });
});
