import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { applyDrift, peakDriftSpeedDeg } from "@/lib/stadium/drift";
import { getPresetFrame } from "@/lib/stadium/presets";

describe("half-time drift", () => {
  it("is barely perceptible: peak yaw speed under 0.25 degrees per second", () => {
    expect(peakDriftSpeedDeg()).toBeLessThan(0.25);
  });

  it("does nothing at weight 0", () => {
    const p = new THREE.Vector3(-74, 92, 18);
    applyDrift(p, new THREE.Vector3(0, 0, 2), 12, 0);
    expect(p.toArray()).toEqual([-74, 92, 18]);
  });

  it("keeps the camera on the West side and at the same height band, both orientations", () => {
    for (const aspect of [1440 / 900, 390 / 844]) {
      const f = getPresetFrame("half-time", aspect);
      const target = new THREE.Vector3(...f.target);
      for (let t = 0; t < 120; t += 0.5) {
        const p = applyDrift(new THREE.Vector3(...f.position), target, t, 1);
        expect(p.x).toBeLessThan(0.5);
        expect(Math.abs(p.y - f.position[1]) / f.position[1]).toBeLessThan(0.01);
        const base = new THREE.Vector3(...f.position).sub(target);
        const angle = THREE.MathUtils.radToDeg(base.angleTo(p.clone().sub(target)));
        expect(angle).toBeLessThan(1.6);
      }
    }
  });
});
