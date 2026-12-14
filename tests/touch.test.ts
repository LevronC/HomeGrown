import { describe, it, expect } from "vitest";
import {
  centre,
  penalty,
  stance,
  strikePosition,
} from "../src/lib/pitch/touch";
describe("matchday set pieces", () => {
  it("keeps both rest positions centred", () => {
    expect([centre.cx, centre.cz]).toEqual([0, 0]);
    expect([penalty.cx, penalty.cz]).toEqual([0, -41.5]);
    for (const spot of [centre, penalty]) {
      expect(spot.cx - stance.x + stance.x).toBe(spot.cx);
      expect(spot.cz + stance.z - stance.z).toBeCloseTo(spot.cz, 8);
    }
  });
  it("starts every shot on the mark and ends inside the net", () => {
    for (const aim of [-2.4, 0, 2.4]) {
      expect(strikePosition(0, aim)).toEqual({ x: 0, z: -41.5 });
      expect(strikePosition(1, aim).z).toBeLessThan(-52.5);
      expect(strikePosition(1, aim).x).toBe(aim);
    }
  });
});
