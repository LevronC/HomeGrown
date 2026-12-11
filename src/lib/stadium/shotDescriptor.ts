import type { CameraPresetId, MatchSectionDefinition } from "@/lib/sections/registry";

/**
 * Which shot is on screen, without the camera pose. The DOM chrome (scorebug graphics, replay wipe,
 * still route) needs only this, so it lives apart from `cameraShots.ts` and keeps three.js out of
 * the initial bundle. `resolveCameraShot` walks the registry the same way; tests/shot-descriptor.test.ts
 * checks the two agree over sampled scroll states.
 */
export interface ShotDescriptor {
  /** Preset the camera is on or heading to (still fallback and debug label). */
  presetId: CameraPresetId;
  /** Shot on screen: a section id, or a section shot id once one has been passed. */
  shotId: string;
  /** True while a replay shot is on screen. */
  replay: boolean;
  /** Passing move of the shot on screen, if any. */
  moveId: string | null;
}

/** Globe progress below which section 0 reports the globe preset (cameraShots uses the same value). */
export const GLOBE_PRESET_UNTIL = 0.86;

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

export function resolveShotDescriptor(
  sections: readonly MatchSectionDefinition[],
  globeProgress: number,
  enter: Readonly<Record<string, number>>,
  aspect: number,
  latchedWipes?: number
): ShotDescriptor {
  const d: ShotDescriptor = {
    presetId: globeProgress < GLOBE_PRESET_UNTIL ? "globe-elgon" : "aerial",
    shotId: "pre-match",
    replay: false,
    moveId: null,
  };
  let wipeIndex = 0;
  for (const section of sections) {
    if (section.cameraTransition === "globe") continue;
    const p = enter[section.id] ?? 0;
    if (p <= 0) break;
    if (p < 0.5) continue;
    d.presetId = section.defaultPreset;
    d.shotId = section.id;
    d.replay = false;
    d.moveId = null;
    for (const shot of section.shots ?? []) {
      const passed =
        shot.transition === "wipe" && latchedWipes !== undefined ? wipeIndex < latchedWipes : (enter[shot.id] ?? 0) >= 0.5;
      if (shot.transition === "wipe") wipeIndex++;
      if (!passed) break;
      d.presetId = aspect < 1 && shot.portraitPreset ? shot.portraitPreset : shot.preset;
      d.shotId = shot.id;
      d.replay = Boolean(shot.replay);
      d.moveId = shot.moveId ?? null;
    }
  }
  return d;
}
