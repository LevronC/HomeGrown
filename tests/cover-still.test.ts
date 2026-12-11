import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { projectOntoCoverStill } from "@/lib/pitch/coverStill";
import { getPresetFrame } from "@/lib/stadium/presets";
import { FIELD_BEARING_DEG } from "@/lib/descent/path";

/** The three.js reference the plain-math version replaced. */
function reference(point: [number, number, number], frame: { position: [number, number, number]; target: [number, number, number]; fov: number }, still: { width: number; height: number }, view: { width: number; height: number }, bearingDeg: number) {
  const p = new THREE.Vector3(...point).applyAxisAngle(new THREE.Vector3(0, 1, 0), (-bearingDeg * Math.PI) / 180);
  const cam = new THREE.PerspectiveCamera(frame.fov, still.width / still.height, 0.5, 2000);
  cam.position.set(...frame.position);
  cam.lookAt(new THREE.Vector3(...frame.target));
  cam.updateMatrixWorld();
  const ndc = p.project(cam);
  if (ndc.z > 1) return null;
  const sx = ((ndc.x + 1) / 2) * still.width;
  const sy = ((1 - ndc.y) / 2) * still.height;
  const scale = Math.max(view.width / still.width, view.height / still.height);
  return { x: sx * scale + (view.width - still.width * scale) / 2, y: sy * scale + (view.height - still.height * scale) / 2 };
}

describe("projectOntoCoverStill without three.js", () => {
  it("matches the three.js projection for every preset still, both widths", () => {
    const presets = ["main", "high-tactical", "behind-goal-south", "reverse", "tight", "half-time", "second-half", "home-end", "dusk"] as const;
    for (const [still, view] of [[{ width: 1440, height: 900 }, { width: 1440, height: 900 }], [{ width: 390, height: 844 }, { width: 390, height: 844 }], [{ width: 1440, height: 900 }, { width: 1280, height: 1000 }]] as const) {
      for (const id of presets) {
        const frame = getPresetFrame(id, still.width / still.height);
        for (const pt of [[0, 0, 0], [30, 0, -20], [-40, 0, 25], [10, 2, 50]] as [number, number, number][]) {
          const a = projectOntoCoverStill(pt, frame, still, view, FIELD_BEARING_DEG);
          const b = reference(pt, frame, still, view, FIELD_BEARING_DEG);
          if (b === null) continue;
          expect(a, `${id} ${pt}`).not.toBeNull();
          expect(a!.x).toBeCloseTo(b.x, 3);
          expect(a!.y).toBeCloseTo(b.y, 3);
        }
      }
    }
  });
});
