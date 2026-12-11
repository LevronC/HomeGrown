import { describe, expect, it } from "vitest";
import { scrollPositionFor, triggerStateAt } from "@/lib/scroll/triggers";

describe("scroll triggers (ScrollTrigger position syntax)", () => {
  const vh = 900;
  it("resolves element and viewport edges like ScrollTrigger", () => {
    // Element at 2000 px, 1200 px tall.
    expect(scrollPositionFor("top bottom", 2000, 1200, vh)).toBe(1100);
    expect(scrollPositionFor("top 35%", 2000, 1200, vh)).toBeCloseTo(2000 - 315);
    expect(scrollPositionFor("top 67.5%", 2000, 1200, vh)).toBeCloseTo(2000 - 607.5);
    expect(scrollPositionFor("top top", 2000, 1200, vh)).toBe(2000);
    expect(scrollPositionFor("bottom bottom", 2000, 1200, vh)).toBe(2300);
    expect(scrollPositionFor("top center", 2000, 1200, vh)).toBe(1550);
    expect(scrollPositionFor("bottom center", 2000, 1200, vh)).toBe(2750);
  });
  it("clamps progress and is active only between start and end", () => {
    expect(triggerStateAt(1000, 1100, 1685)).toEqual({ progress: 0, isActive: false });
    expect(triggerStateAt(1100, 1100, 1685).isActive).toBe(true);
    expect(triggerStateAt(1392.5, 1100, 1685).progress).toBeCloseTo(0.5);
    expect(triggerStateAt(5000, 1100, 1685)).toEqual({ progress: 1, isActive: false });
    expect(triggerStateAt(10, 20, 20)).toEqual({ progress: 0, isActive: false });
  });
});
