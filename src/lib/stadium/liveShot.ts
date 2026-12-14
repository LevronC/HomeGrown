import * as THREE from "three";
import { MOMENTS_BY_ID } from "@/content/firstHalf";
import { buildMoveCurves, panTargetTo, pointOnMove } from "@/lib/pitch/passingMove";
import { MATCH_SECTIONS } from "@/lib/sections/registry";
import { getScrollState, type ScrollState } from "@/lib/scroll/scrollStore";
import { passedWipeCount, resolveCameraShot, type ResolvedShot } from "./cameraShots";
import { shownWipes } from "./wipeLatch";

/** Shot ids whose arrival is a cut (no damped follow): cut sections and every section shot. */
export const CUT_SHOT_IDS: ReadonlySet<string> = new Set(
  MATCH_SECTIONS.flatMap((s) => [...(s.cameraTransition === "cut" ? [s.id] : []), ...(s.shots ?? []).map((shot) => shot.id)])
);

const curveCache = new Map<string, THREE.QuadraticBezierCurve3[]>();

/** Raised passes of a moment's move (cached; the geometry never changes). */
export function moveCurves(moveId: string): THREE.QuadraticBezierCurve3[] {
  let curves = curveCache.get(moveId);
  if (!curves) {
    curves = buildMoveCurves(MOMENTS_BY_ID[moveId]?.move ?? []);
    curveCache.set(moveId, curves);
  }
  return curves;
}

/** Ball progress along the move in a live shot: the ball runs over the first 85% of the shot. */
export function liveBallProgress(play: number): number {
  return Math.max(0, Math.min(1, play / 0.85));
}

const ball = new THREE.Vector3();

/**
 * Camera shot for a scroll state: replay cuts held by the wipe latch, and during live play the main
 * camera pans with the ball. A pure function of the scroll state and the latch.
 */
export function resolveShotFor(s: Readonly<ScrollState>, aspect: number, latched?: number): ResolvedShot {
  const shot = resolveCameraShot(MATCH_SECTIONS, s.globe, s.enter, aspect, latched);
  if (!shot.replay && shot.moveId) {
    pointOnMove(moveCurves(shot.moveId), liveBallProgress(s.play[shot.shotId] ?? 0), ball);
    panTargetTo(shot.target, ball, shot.position, aspect);
  }
  return shot;
}

/** The shot on screen right now. Cheap enough to call from every `useFrame` that needs it. */
export function resolveLiveShot(aspect: number): ResolvedShot {
  const s = getScrollState();
  return resolveShotFor(s, aspect, shownWipes(passedWipeCount(s.enter, MATCH_SECTIONS)));
}

/** Keep the broadcast camera and No. 27 on the same path to the west stand. */
export function walkToHomeEnd(scroll: Readonly<ScrollState>) {
  const progress = scroll.activeSectionId === "second-half" ? scroll.phaseProgress :
    scroll.activeSectionId === "home-end" ? 1 : 0;
  return -15 - 8 * progress;
}
