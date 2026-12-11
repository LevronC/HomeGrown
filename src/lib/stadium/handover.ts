import { smootherstep } from "@/lib/globe/geo";
import { smooth } from "@/lib/descent/path";

/**
 * Section 0 handover schedule: globe to stadium without any translucency.
 *
 * 1. Globe rotates Elgon -> DeLand while the camera descends (globe.ts).
 * 2. GLOBE_BLEND: every globe surface (sphere, outlines, arc, markers) blends
 *    its *colour* into the ground colour (the paper plinth), so the ground is
 *    already there. Nothing is ever see-through.
 * 3. At GLOBE_HIDE_AT the globe is exactly ground-coloured and is hidden; only
 *    then does any stadium geometry become visible (no overlap in frame).
 * 4. The stadium assembles like an architectural model: pitch surface, Law 1
 *    lines (centre first, then outward), goals and stands extrude up, then
 *    the floodlights. All stages scale from zero, so there are no pops.
 *
 * Every value is a pure function of Section 0 progress t, so scrolling back
 * plays the assembly in reverse.
 */

type Window = readonly [start: number, end: number];

export const GLOBE_ROTATION_END = 0.6;
export const GLOBE_BLEND: Window = [0.84, 0.86];
export const GLOBE_HIDE_AT = GLOBE_BLEND[1];

export const PITCH_SURFACE: Window = [0.86, 0.90];
export const PITCH_LINES: Window = [0.861, 0.93];
export const GOALS: Window = [0.92, 0.95];
export const STANDS: Window = [0.915, 0.965];
export const FLOODLIGHTS: Window = [0.95, 0.99];
/** West roof rises after the seat tiers, once the camera has tilted enough to see them. */
export const ROOF: Window = [0.945, 0.99];

/** 1 while the aerial photo is the colour reference, 0 once it has faded to paper. */
export function photoPalette(t: number): number {
  return 1 - smooth((Math.max(0, Math.min(1, t)) - 0.92) / 0.06);
}

/** Reveal metric for pitch markings: m = |z| + LINE_REVEAL_X_WEIGHT * |x| (metres). */
export const LINE_REVEAL_X_WEIGHT = 0.35;
/** Largest marking metric: goal line corner (52.5 + 0.35 * 34) plus line width. */
export const LINE_REVEAL_MAX_M = 52.5 + LINE_REVEAL_X_WEIGHT * 34 + 0.5;

function stage(t: number, [a, b]: Window): number {
  return smootherstep((t - a) / (b - a));
}

export interface HandoverState {
  /** 0: globe in its own colours; 1: globe is exactly ground-coloured. */
  globeBlend: number;
  globeVisible: boolean;
  /** Ground plinth and stadium root are shown only once the globe is hidden. */
  groundVisible: boolean;
  /** Pitch surface scale in x/z around the centre mark. */
  pitchSurface: number;
  /** Markings revealed up to this metric (metres); 0 hides them. */
  lineRadiusM: number;
  goals: number;
  stands: number;
  floodlights: number;
  /** West roof, after the seat tiers so the steps read from above. */
  roof: number;
}

export function sampleHandover(tRaw: number): HandoverState {
  const t = Math.max(0, Math.min(1, tRaw));
  const globeVisible = t < GLOBE_HIDE_AT;
  const lines = stage(t, PITCH_LINES);
  // The centre mark is on screen as soon as the map marker leaves, then the rest draws outward.
  const lineRadiusM = globeVisible || t < PITCH_LINES[0] ? 0 : Math.max(lines * LINE_REVEAL_MAX_M, 0.5);
  return {
    globeBlend: stage(t, GLOBE_BLEND),
    globeVisible,
    groundVisible: !globeVisible,
    pitchSurface: globeVisible ? 0 : stage(t, PITCH_SURFACE),
    lineRadiusM,
    goals: globeVisible ? 0 : stage(t, GOALS),
    stands: globeVisible ? 0 : stage(t, STANDS),
    floodlights: globeVisible ? 0 : stage(t, FLOODLIGHTS),
    roof: globeVisible ? 0 : stage(t, ROOF),
  };
}

/** Ground plinth colours (sRGB 0..255) and radii, shared by the plinth and the globe blend. */
export const GROUND = {
  inner: [228, 223, 214] as const, // #e4dfd6
  outer: [236, 232, 224] as const, // #ece8e0, the canvas background
  innerRadiusM: 72,
  outerRadiusM: 165,
};
