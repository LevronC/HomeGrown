import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { MOMENTS, REPLAY_LABELS } from "@/content/firstHalf";
import { MATCH_SECTIONS, WIPE_SHOTS } from "@/lib/sections/registry";
import { buildMoveCurves, pointOnMove } from "@/lib/pitch/passingMove";
import { passedWipeCount, resolveCameraShot } from "@/lib/stadium/cameraShots";
import { resolveShotFor } from "@/lib/stadium/liveShot";
import type { ScrollState } from "@/lib/scroll/scrollStore";
import { CAMERA_PRESETS, canUsePresetInLivePlay, getPresetFrame } from "@/lib/stadium/presets";

const DESKTOP = 1440 / 900;
const PHONE = 390 / 844;
const FIRST_HALF = MATCH_SECTIONS.find((s) => s.id === "first-half")!;
const SHOTS = FIRST_HALF.shots ?? [];
const BEFORE = { "team-news": 1, "team-sheet": 1, "first-half": 1 };

function projectFrom(shot: { position: THREE.Vector3; target: THREE.Vector3; fov: number }, aspect: number, p: THREE.Vector3) {
  const cam = new THREE.PerspectiveCamera(shot.fov, aspect, 0.5, 2000);
  cam.position.copy(shot.position);
  cam.lookAt(shot.target);
  cam.updateMatrixWorld();
  return p.clone().project(cam);
}

function project(presetId: keyof typeof CAMERA_PRESETS, aspect: number, p: [number, number, number]) {
  const f = getPresetFrame(presetId, aspect);
  const cam = new THREE.PerspectiveCamera(f.fov, aspect, 0.5, 2000);
  cam.position.set(...f.position);
  cam.lookAt(new THREE.Vector3(...f.target));
  cam.updateMatrixWorld();
  return new THREE.Vector3(...p).project(cam);
}

describe("First half: broadcast camera grammar (BRIEF 6.5)", () => {
  it("each moment opens live on the main camera, then replays from a second preset", () => {
    for (const m of MOMENTS) {
      const live = SHOTS.find((s) => s.id === `${m.id}-live`)!;
      const replay = SHOTS.find((s) => s.id === `${m.id}-replay`)!;
      expect(live.preset).toBe("main");
      expect(live.replay).toBeFalsy();
      expect(replay.replay).toBe(true);
      expect(replay.preset).not.toBe("main");
      expect(SHOTS.indexOf(replay)).toBe(SHOTS.indexOf(live) + 1);
    }
  });

  it("live never crosses the 180-degree line: live shots stay west at every width", () => {
    for (const shot of SHOTS) {
      if (shot.replay) continue;
      for (const preset of [shot.preset, shot.portraitPreset ?? shot.preset]) {
        expect(canUsePresetInLivePlay(preset)).toBe(true);
        expect(CAMERA_PRESETS[preset].position[0]).toBeLessThan(0);
        expect((CAMERA_PRESETS[preset].portrait ?? CAMERA_PRESETS[preset]).position[0]).toBeLessThan(0);
      }
    }
  });

  it("replays may use any angle: 1440 keeps the reverse angle for Mukwano, portrait uses behind the goal for all three", () => {
    const replays = SHOTS.filter((s) => s.replay);
    expect(replays.find((s) => s.moveId === "mukwano")!.preset).toBe("reverse");
    for (const r of replays) expect(r.portraitPreset ?? r.preset).toBe("behind-goal-south");
    expect(REPLAY_LABELS.reverse.toLowerCase()).toContain("reverse-angle");
    for (const r of replays) {
      expect(REPLAY_LABELS[r.preset]).toBeTruthy();
      expect(REPLAY_LABELS[r.portraitPreset ?? r.preset]).toBeTruthy();
    }
    const enter = { ...BEFORE, "gripper-live": 1, "gripper-replay": 1, "mukwano-live": 1, "mukwano-replay": 1 };
    expect(resolveCameraShot(MATCH_SECTIONS, 1, enter, DESKTOP).presetId).toBe("reverse");
    expect(resolveCameraShot(MATCH_SECTIONS, 1, enter, PHONE).presetId).toBe("behind-goal-south");
  });

  it("wipes into and out of every replay; the section entry is a hard cut", () => {
    expect(FIRST_HALF.cameraTransition).toBe("cut");
    SHOTS.forEach((shot, i) => {
      const prev = SHOTS[i - 1];
      if (shot.replay || prev?.replay) expect(shot.transition).toBe("wipe");
    });
  });

  it("follows the scroll when no latch is given, and the latch when it is", () => {
    const enter = { ...BEFORE, "gripper-live": 1, "gripper-replay": 0.6 };
    expect(passedWipeCount(enter, MATCH_SECTIONS)).toBe(1);
    const scroll = resolveCameraShot(MATCH_SECTIONS, 1, enter, DESKTOP);
    expect(scroll.shotId).toBe("gripper-replay");
    expect(scroll.replay).toBe(true);
    expect(scroll.presetId).toBe("high-tactical");
    // Wipe still opening: the latch holds live play on screen.
    const held = resolveCameraShot(MATCH_SECTIONS, 1, enter, DESKTOP, 0);
    expect(held.shotId).toBe("gripper-live");
    expect(held.presetId).toBe("main");
    expect(held.replay).toBe(false);
  });

  it("never shows a section-3 replay before the section's own cut", () => {
    const enter = { "team-news": 1, "team-sheet": 1, "first-half": 0.4, "gripper-live": 1, "gripper-replay": 1 };
    expect(passedWipeCount(enter, MATCH_SECTIONS)).toBe(0);
    expect(resolveCameraShot(MATCH_SECTIONS, 1, enter, DESKTOP, WIPE_SHOTS.length).presetId).toBe("behind-goal-south");
  });

  it("walks every shot in order as the scroll passes them", () => {
    const enter: Record<string, number> = { ...BEFORE };
    for (const shot of SHOTS) {
      enter[shot.id] = 1;
      const r = resolveCameraShot(MATCH_SECTIONS, 1, enter, DESKTOP);
      expect(r.shotId).toBe(shot.id);
      expect(r.presetId).toBe(shot.preset);
      expect(r.position.toArray()).toEqual(getPresetFrame(shot.preset, DESKTOP).position);
    }
  });
});

describe("First half: every passing move is in frame (desktop and 390 portrait)", () => {
  for (const [name, aspect] of [["1440", DESKTOP], ["390", PHONE]] as const) {
    for (const m of MOMENTS) {
      const presets = SHOTS.filter((s) => s.moveId === m.id && s.replay).map((s) => (aspect < 1 && s.portraitPreset) || s.preset);
      it(`${m.title}: replay on ${presets.join(", ")} holds all ${m.move.length} nodes (${name})`, () => {
        for (const preset of presets) {
          for (const n of m.move) {
            const p = project(preset, aspect, [n.x, 1, n.z]);
            expect(Math.abs(p.x), `${preset} ${n.id} x`).toBeLessThan(0.86);
            expect(Math.abs(p.y), `${preset} ${n.id} y`).toBeLessThan(0.8);
          }
        }
      });
    }
  }

  for (const [name, aspect] of [["1440", DESKTOP], ["390", PHONE]] as const) {
    it(`live play: the main camera pans so the ball never leaves the frame (${name})`, () => {
      for (const m of MOMENTS) {
        const curves = buildMoveCurves(m.move);
        for (let i = 0; i <= 50; i++) {
          const play = i / 50;
          const state = { globe: 1, enter: { ...BEFORE, [`${m.id}-live`]: 1 }, play: { [`${m.id}-live`]: play } } as unknown as ScrollState;
          // Earlier moments passed (live shots after the first need the replays before them).
          for (const s of SHOTS) {
            if (s.id === `${m.id}-live`) break;
            state.enter[s.id] = 1;
          }
          const shot = resolveShotFor(state, aspect);
          expect(shot.shotId).toBe(`${m.id}-live`);
          expect(shot.position.x).toBeLessThan(0);
          const ball = pointOnMove(curves, Math.min(1, play / 0.85));
          const p = projectFrom(shot, aspect, ball);
          expect(Math.abs(p.x), `${m.id} t=${play}`).toBeLessThan(0.8);
          expect(Math.abs(p.y)).toBeLessThan(0.8);
        }
      }
    });
  }

  it("the reverse angle flips the direction of attack (that is why it is labelled)", () => {
    const m = MOMENTS.find((x) => x.id === "mukwano")!;
    const first = m.move[0];
    const last = m.move[m.move.length - 1];
    const mainDx = project("main", DESKTOP, [last.x, 0, last.z]).x - project("main", DESKTOP, [first.x, 0, first.z]).x;
    const revDx = project("reverse", DESKTOP, [last.x, 0, last.z]).x - project("reverse", DESKTOP, [first.x, 0, first.z]).x;
    expect(Math.sign(mainDx)).toBe(-Math.sign(revDx));
  });
});

describe("Telestration timing", () => {
  it("reveals nodes in order as the drawing reaches them", async () => {
    const { nodesReached } = await import("@/lib/pitch/passingMove");
    // The first label waits for the pen, so it rises in like the others.
    expect(nodesReached(6, 0)).toBe(0);
    expect(nodesReached(6, 0.03)).toBe(1);
    expect(nodesReached(6, 0.19)).toBe(1);
    expect(nodesReached(6, 0.2)).toBe(2);
    expect(nodesReached(6, 0.99)).toBe(5);
    expect(nodesReached(6, 1)).toBe(6);
  });

  it("a jump to a finished replay still draws over DRAW_SECONDS, and follows slow scroll exactly", async () => {
    const { stepDrawn, DRAW_SECONDS } = await import("@/lib/pitch/passingMove");
    let drawn = 0;
    let t = 0;
    while (drawn < 1 && t < 10) {
      drawn = stepDrawn(drawn, 1, 1 / 60);
      t += 1 / 60;
    }
    expect(t).toBeGreaterThan(DRAW_SECONDS - 0.05);
    expect(t).toBeLessThan(DRAW_SECONDS + 0.05);
    expect(stepDrawn(0.5, 0.505, 1 / 60)).toBe(0.505);
  });

  it("the ball dwells on each node and ends on the last one", () => {
    for (const m of MOMENTS) {
      const curves = buildMoveCurves(m.move);
      const end = pointOnMove(curves, 1);
      const last = m.move[m.move.length - 1];
      expect(end.x).toBeCloseTo(last.x, 5);
      expect(end.z).toBeCloseTo(last.z, 5);
      const start = pointOnMove(curves, 0.01);
      expect(start.x).toBeCloseTo(m.move[0].x, 5);
    }
  });
});

describe("Reduced-motion stills: DOM labels land on the baked telestration", () => {
  it("maps through object-fit: cover (centre stays centre, scale by the larger ratio)", async () => {
    const { projectOntoCoverStill } = await import("@/lib/pitch/passingMove");
    const frame = { position: [0, 50, 0.0001] as [number, number, number], target: [0, 0, 0] as [number, number, number], fov: 50 };
    const c = projectOntoCoverStill([0, 0, 0], frame, { width: 1440, height: 900 }, { width: 1440, height: 900 }, 0)!;
    expect(c.x).toBeCloseTo(720, 3);
    expect(c.y).toBeCloseTo(450, 3);
    // A 1280x900 viewport crops the sides of a 1440x900 still: scale 1, offset -80.
    const off = projectOntoCoverStill([10, 0, 0], frame, { width: 1440, height: 900 }, { width: 1280, height: 900 }, 0)!;
    const ref = projectOntoCoverStill([10, 0, 0], frame, { width: 1440, height: 900 }, { width: 1440, height: 900 }, 0)!;
    expect(off.x).toBeCloseTo(ref.x - 80, 3);
  });
});

describe("Portrait frames stay on their side of the 180-degree line (BRIEF 6.5)", () => {
  it("every portrait frame keeps the sign of its landscape x", () => {
    for (const p of Object.values(CAMERA_PRESETS)) {
      if (!p.portrait) continue;
      expect(Math.sign(p.portrait.position[0])).toBe(Math.sign(p.position[0]));
    }
  });
});
