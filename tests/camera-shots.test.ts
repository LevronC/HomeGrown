import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { STARTING_XI } from "@/lib/pitch/formation";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { resolveCameraShot, resolveForcedShot } from "@/lib/stadium/cameraShots";
import { CAMERA_PRESETS, fitFovToAspect, getPresetFrame } from "@/lib/stadium/presets";

const DESKTOP = 1440 / 900;
const PHONE = 390 / 844;

function screen(shot: { position: THREE.Vector3; target: THREE.Vector3; fov: number }, aspect: number, p: [number, number, number]) {
  const cam = new THREE.PerspectiveCamera(shot.fov, aspect, 0.5, 2000);
  cam.position.copy(shot.position);
  cam.up.set(0, 1, 0);
  cam.lookAt(shot.target);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return new THREE.Vector3(...p).project(cam); // NDC: +x right, +y up
}

describe("Registry-driven camera shots (shared camera rig)", () => {
  it("ends the globe move exactly on the aerial preset", () => {
    for (const aspect of [DESKTOP, PHONE]) {
      const shot = resolveCameraShot(MATCH_SECTIONS, 1, {}, aspect);
      const aerial = getPresetFrame("aerial", aspect);
      expect(shot.position.toArray()).toEqual(aerial.position.map((v) => expect.closeTo(v, 4)));
      expect(shot.fov).toBeCloseTo(aerial.fov, 4);
    }
  });

  it("settles on the team-sheet preset once the team sheet has arrived", () => {
    const shot = resolveCameraShot(MATCH_SECTIONS, 1, { "team-news": 1, "team-sheet": 1 }, DESKTOP);
    const frame = getPresetFrame("behind-goal-south", DESKTOP);
    expect(shot.position.distanceTo(new THREE.Vector3(...frame.position))).toBeLessThan(1e-6);
    expect(shot.presetId).toBe("behind-goal-south");
  });

  it("is continuous in scroll: small scroll steps never jump the camera (scrub sections)", () => {
    let prev = resolveCameraShot(MATCH_SECTIONS, 1, { "team-news": 1, "team-sheet": 0 }, DESKTOP);
    for (let i = 1; i <= 200; i++) {
      const p = i / 200;
      const next = resolveCameraShot(MATCH_SECTIONS, 1, { "team-news": 1, "team-sheet": p }, DESKTOP);
      expect(next.position.distanceTo(prev.position)).toBeLessThan(2.5);
      prev = next;
    }
  });

  it("hard-cuts live sections at the midpoint of their entry window", () => {
    const base = { "team-news": 1, "team-sheet": 1 };
    const before = resolveCameraShot(MATCH_SECTIONS, 1, { ...base, "first-half": 0.49 }, DESKTOP);
    const after = resolveCameraShot(MATCH_SECTIONS, 1, { ...base, "first-half": 0.5 }, DESKTOP);
    expect(before.presetId).toBe("behind-goal-south");
    expect(after.presetId).toBe("main");
    expect(after.position.toArray()).toEqual(CAMERA_PRESETS.main.position);
  });

  it("retraces the same path scrolling back up (pose is a pure function of scroll)", () => {
    const a = resolveCameraShot(MATCH_SECTIONS, 1, { "team-news": 1, "team-sheet": 0.37 }, DESKTOP);
    resolveCameraShot(MATCH_SECTIONS, 1, { "team-news": 1, "team-sheet": 0.9 }, DESKTOP);
    const b = resolveCameraShot(MATCH_SECTIONS, 1, { "team-news": 1, "team-sheet": 0.37 }, DESKTOP);
    expect(a.position.equals(b.position)).toBe(true);
  });
});

describe("Team sheet camera keeps the 4-3-3 the right way up (BRIEF 6.4)", () => {
  const byId = Object.fromEntries(STARTING_XI.map((s) => [s.id, s]));
  for (const [name, aspect] of [["desktop", DESKTOP], ["phone", PHONE]] as const) {
    it(`own goal at the bottom, right side on the right, whole XI in frame (${name})`, () => {
      const shot = resolveForcedShot("behind-goal-south", aspect);
      const at = (id: string) => screen(shot, aspect, [byId[id].x, 0, byId[id].z]);
      expect(at("GK").y).toBeLessThan(at("DM").y);
      expect(at("DM").y).toBeLessThan(at("ST").y);
      expect(at("RB").x).toBeGreaterThan(at("LB").x);
      expect(at("RW").x).toBeGreaterThan(at("LW").x);
      expect(at("RCM").x).toBeGreaterThan(at("LCM").x);
      for (const s of STARTING_XI) {
        const p = at(s.id);
        expect(Math.abs(p.x)).toBeLessThan(1);
        expect(Math.abs(p.y)).toBeLessThan(1);
      }
    });
  }
});

describe("Portrait framing", () => {
  it("widens landscape presets on narrow viewports and leaves landscape alone", () => {
    expect(fitFovToAspect(42, DESKTOP)).toBe(42);
    expect(fitFovToAspect(42, PHONE)).toBeGreaterThan(42);
    expect(fitFovToAspect(42, 0.1)).toBeLessThanOrEqual(75);
  });

  it("uses a preset's portrait frame when it has one", () => {
    expect(getPresetFrame("behind-goal-south", PHONE)).toEqual(CAMERA_PRESETS["behind-goal-south"].portrait);
  });
});
