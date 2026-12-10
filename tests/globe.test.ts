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

  it("arrives exactly on the aerial preset with a level, bump-free descent", () => {
    const aerial = CAMERA_PRESETS.aerial;
    const end = sampleGlobeToStadiumTransition(1, aerial.position, aerial.target);
    expect(end.cameraPosition.x).toBeCloseTo(aerial.position[0], 3);
    expect(end.cameraPosition.y).toBeCloseTo(aerial.position[1], 3);
    expect(end.cameraPosition.z).toBeCloseTo(aerial.position[2], 3);

    // No speed bumps: per-step camera travel rises then falls once (single quintic).
    const steps = 400;
    const speeds: number[] = [];
    let prev = sampleGlobeToStadiumTransition(0, aerial.position, aerial.target).cameraPosition;
    for (let i = 1; i <= steps; i++) {
      const p = sampleGlobeToStadiumTransition(i / steps, aerial.position, aerial.target).cameraPosition;
      speeds.push(p.distanceTo(prev));
      prev = p;
    }
    const peak = speeds.indexOf(Math.max(...speeds));
    for (let i = 1; i <= peak; i++) expect(speeds[i]).toBeGreaterThanOrEqual(speeds[i - 1] - 1e-9);
    for (let i = peak + 1; i < speeds.length; i++) expect(speeds[i]).toBeLessThanOrEqual(speeds[i - 1] + 1e-9);
  });
});
