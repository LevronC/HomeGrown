import * as THREE from "three";
import { aerialHeight } from "@/lib/descent/alignment";
import { clamp, HANDOVER } from "@/lib/descent/path";
import { sampleGlobeToStadiumTransition, smootherstep } from "@/lib/globe/geo";
import type { CameraPresetId, MatchSectionDefinition } from "@/lib/sections/registry";
import { CAMERA_PRESETS, getPresetFrame } from "./presets";

/** Portrait viewports open further back so the globe reads as a globe, not a map. */
export function globeStartScale(aspect: number): number {
  return aspect < 1 ? 1.75 : 1;
}

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

export interface ResolvedShot extends CameraPose {
  /** Preset the camera is on or heading to (still fallback and debug label). */
  presetId: CameraPresetId;
  /** Shot on screen: a section id, or a section shot id once one has been passed. */
  shotId: string;
  /** True while a replay shot is on screen. */
  replay: boolean;
  /** Passing move of the shot on screen, if any. */
  moveId: string | null;
}

/** Wipe shots whose entry midpoint the scroll has passed (the latch's target). */
export function passedWipeCount(enter: Readonly<Record<string, number>>, sections: readonly MatchSectionDefinition[] = []): number {
  let n = 0;
  for (const section of sections) {
    if (section.cameraTransition !== "globe" && (enter[section.id] ?? 0) < 0.5) return n;
    for (const shot of section.shots ?? []) {
      if (shot.transition !== "wipe") continue;
      if ((enter[shot.id] ?? 0) >= 0.5) n++;
      else return n;
    }
  }
  return n;
}

/**
 * Resolves the camera pose from scroll state, walking the section registry in
 * order. Every section after the first blends from the pose before it into its
 * own preset by its entry progress, so scrolling back and forth retraces the
 * exact same path (scroll and camera never disconnect).
 */
export function resolveCameraShot(
  sections: readonly MatchSectionDefinition[],
  globeProgress: number,
  enter: Readonly<Record<string, number>>,
  aspect: number,
  /**
   * Wipe shots shown on screen (the replay wipe latch). Omitted: the scroll decides, as for
   * cuts. The latch only changes while the wipe covers the frame.
   */
  latchedWipes?: number
): ResolvedShot {
  const aerial = getPresetFrame("aerial", aspect);
  const height = typeof window === "undefined" ? 900 : window.innerHeight;
  const mpp = aspect < 1 ? 0.40 : 0.32;
  // Overhead at the swap, then an ease-out tilt so stand extrusion and the
  // floodlights are seen from the side while they rise. Settled on the aerial
  // preset by 0.96, as the photo finishes fading.
  const tilt = 1 - (1 - clamp((globeProgress - HANDOVER) / 0.1)) ** 3;
  const pose: ResolvedShot = {
    position: new THREE.Vector3(0, aerialHeight(height, mpp, aerial.fov), 0.00001).lerp(new THREE.Vector3(...aerial.position), tilt),
    target: new THREE.Vector3(...aerial.target),
    fov: aerial.fov,
    presetId: globeProgress < 0.86 ? "globe-elgon" : "aerial",
    shotId: "pre-match",
    replay: false,
    moveId: null,
  };
  let wipeIndex = 0;

  for (const section of sections) {
    if (section.cameraTransition === "globe") continue;
    const p = enter[section.id] ?? 0;
    if (p <= 0) break;

    const frame = getPresetFrame(section.defaultPreset, aspect);
    const to = {
      position: new THREE.Vector3(...frame.position),
      target: new THREE.Vector3(...frame.target),
    };

    if (section.cameraTransition === "cut") {
      if (p >= 0.5) {
        pose.position.copy(to.position);
        pose.target.copy(to.target);
        pose.fov = frame.fov;
        pose.presetId = section.defaultPreset;
      }
    } else {
      const e = smootherstep(p);
      pose.position.lerp(to.position, e);
      pose.target.lerp(to.target, e);
      pose.fov = THREE.MathUtils.lerp(pose.fov, frame.fov, e);
      if (p >= 0.5) pose.presetId = section.defaultPreset;
    }
    if (p >= 0.5) {
      pose.shotId = section.id;
      pose.replay = false;
      pose.moveId = null;
    }

    for (const shot of p >= 0.5 ? section.shots ?? [] : []) {
      const passed =
        shot.transition === "wipe" && latchedWipes !== undefined
          ? wipeIndex < latchedWipes
          : (enter[shot.id] ?? 0) >= 0.5;
      if (shot.transition === "wipe") wipeIndex++;
      if (!passed) break;
      const preset = aspect < 1 && shot.portraitPreset ? shot.portraitPreset : shot.preset;
      const f = getPresetFrame(preset, aspect);
      pose.position.set(...f.position);
      pose.target.set(...f.target);
      pose.fov = f.fov;
      pose.presetId = preset;
      pose.shotId = shot.id;
      pose.replay = Boolean(shot.replay);
      pose.moveId = shot.moveId ?? null;
    }
  }

  return pose;
}

/** Pose for a forced preset (still capture and `?preset=` previews). */
export function resolveForcedShot(id: CameraPresetId, aspect: number): ResolvedShot {
  if (id === "globe-elgon") {
    const aerial = getPresetFrame("aerial", aspect);
    const g = sampleGlobeToStadiumTransition(0, aerial.position, aerial.target, globeStartScale(aspect));
    return {
      position: g.cameraPosition,
      target: g.cameraTarget,
      fov: aerial.fov,
      presetId: id,
      shotId: id,
      replay: false,
      moveId: null,
    };
  }
  const frame = getPresetFrame(id, aspect);
  return {
    position: new THREE.Vector3(...frame.position),
    target: new THREE.Vector3(...frame.target),
    fov: frame.fov,
    presetId: CAMERA_PRESETS[id].id,
    shotId: id,
    replay: Boolean(CAMERA_PRESETS[id].replayOnly),
    moveId: null,
  };
}
