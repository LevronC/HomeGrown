import { describe, expect, it } from "vitest";
import {
  DELAND_COORDS,
  GLOBE_RADIUS_M,
  latLonToEarthUnit,
  MOUNT_ELGON_COORDS,
  sampleGlobeToStadiumTransition,
} from "@/lib/globe/geo";
import { CAMERA_PRESETS } from "@/lib/stadium/presets";

describe("Section 0 globe-to-stadium transition", () => {
  it("aligns Mount Elgon to (0, 0, 0) at t = 0 and DeLand to (0, 0, 0) at t = 1", () => {
    const aerial = CAMERA_PRESETS.aerial;
    const start = sampleGlobeToStadiumTransition(0, aerial.position, aerial.target);
    const end = sampleGlobeToStadiumTransition(1, aerial.position, aerial.target);

    const elgonTop = latLonToEarthUnit(MOUNT_ELGON_COORDS.lat, MOUNT_ELGON_COORDS.lon)
      .multiplyScalar(GLOBE_RADIUS_M)
      .applyQuaternion(start.globeQuaternion);
    expect(elgonTop.x).toBeCloseTo(0, 3);
    expect(elgonTop.y).toBeCloseTo(GLOBE_RADIUS_M, 3);
    expect(elgonTop.z).toBeCloseTo(0, 3);

    const delandTop = latLonToEarthUnit(DELAND_COORDS.lat, DELAND_COORDS.lon)
      .multiplyScalar(GLOBE_RADIUS_M)
      .applyQuaternion(end.globeQuaternion);
    expect(delandTop.x).toBeCloseTo(0, 3);
    expect(delandTop.y).toBeCloseTo(GLOBE_RADIUS_M, 3);
    expect(delandTop.z).toBeCloseTo(0, 3);
  });

  it("crossfades smoothly from globe to stadium without popping and arrives at aerial", () => {
    const aerial = CAMERA_PRESETS.aerial;
    const start = sampleGlobeToStadiumTransition(0, aerial.position, aerial.target);
    const mid = sampleGlobeToStadiumTransition(0.75, aerial.position, aerial.target);
    const end = sampleGlobeToStadiumTransition(1, aerial.position, aerial.target);

    expect(start.globeOpacity).toBe(1);
    expect(start.stadiumVisible).toBe(false);

    expect(mid.globeOpacity).toBeGreaterThan(0);
    expect(mid.globeOpacity).toBeLessThan(1);
    expect(mid.stadiumVisible).toBe(true);
    expect(mid.globeSinkY).toBeLessThan(0);

    expect(end.globeOpacity).toBe(0);
    expect(end.stadiumVisible).toBe(true);
    expect(end.cameraPosition.x).toBeCloseTo(aerial.position[0], 3);
    expect(end.cameraPosition.y).toBeCloseTo(aerial.position[1], 3);
    expect(end.cameraPosition.z).toBeCloseTo(aerial.position[2], 3);
  });
});
