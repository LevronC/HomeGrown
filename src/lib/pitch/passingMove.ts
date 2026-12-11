import * as THREE from "three";

export interface MovePoint {
  x: number;
  z: number;
}

/** Height of the telestration arcs above the grass at their ends (m). */
export const ARC_BASE_Y = 0.25;

/** One raised pass per pair of nodes. Shared by the scene, the camera pan and the tests. */
export function buildMoveCurves(nodes: readonly MovePoint[]): THREE.QuadraticBezierCurve3[] {
  const curves: THREE.QuadraticBezierCurve3[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const p0 = new THREE.Vector3(a.x, ARC_BASE_Y, a.z);
    const p2 = new THREE.Vector3(b.x, ARC_BASE_Y, b.z);
    const dist = p0.distanceTo(p2);
    const mid = p0.clone().lerp(p2, 0.5);
    mid.y += Math.min(5.5, Math.max(1.8, dist * 0.16));
    curves.push(new THREE.QuadraticBezierCurve3(p0, mid, p2));
  }
  return curves;
}

/**
 * Position along the whole move for t in [0, 1]. Each pass takes an equal share of t, with a short
 * dwell on each node (the receiver's touch) so the ball does not glide through players.
 */
export function pointOnMove(curves: readonly THREE.QuadraticBezierCurve3[], t: number, out = new THREE.Vector3()): THREE.Vector3 {
  if (curves.length === 0) return out.set(0, 0, 0);
  const n = curves.length;
  const scaled = Math.max(0, Math.min(1, t)) * n;
  const idx = Math.min(n - 1, Math.floor(scaled));
  const local = scaled - idx;
  const DWELL = 0.18;
  const u = Math.max(0, Math.min(1, (local - DWELL / 2) / (1 - DWELL)));
  const eased = u * u * (3 - 2 * u);
  return curves[idx].getPoint(idx === n - 1 && scaled >= n ? 1 : eased, out);
}

/**
 * How far the main camera pans with the ball during live play: fully on portrait screens, where the
 * landscape frame cannot hold the whole move, and a little on wide screens so live play feels live.
 */
export function livePanAmount(aspect: number): number {
  return aspect < 1 ? 1 : 0.5;
}

/**
 * Pans the camera toward the ball: the look-at point slides along the touchline (z) so its bearing
 * from the camera matches the ball's. The camera itself does not move.
 */
export function panTargetTo(target: THREE.Vector3, ball: THREE.Vector3, camera: THREE.Vector3, aspect: number): THREE.Vector3 {
  const reach = (target.x - camera.x) / Math.max(1e-3, ball.x - camera.x);
  const aimZ = camera.z + (ball.z - camera.z) * reach;
  target.z += (aimZ - target.z) * livePanAmount(aspect);
  return target;
}

/** Share of a replay shot's scroll over which the telestration draws (it then holds). */
export const TELESTRATION_DRAW_SHARE = 0.62;

/** Telestration target progress from replay scroll progress. */
export function telestrationTarget(play: number): number {
  return Math.max(0, Math.min(1, play / TELESTRATION_DRAW_SHARE));
}

/** The first node's label waits for the pen to start, so it rises in like the others. */
export const FIRST_NODE_AT = 0.02;

/** Nodes the drawing has reached at progress t. */
export function nodesReached(nodeCount: number, t: number): number {
  if (nodeCount <= 0 || t < FIRST_NODE_AT) return 0;
  return Math.min(nodeCount, 1 + Math.floor(Math.max(0, t) * (nodeCount - 1) + 1e-6));
}

/**
 * The drawn progress chases the scroll target at a capped speed: forward at most one full move per
 * `DRAW_SECONDS` (so a jump straight to a finished replay still draws, like a telestrator pen),
 * backward faster. Slow scrolling is followed exactly.
 */
export const DRAW_SECONDS = 1.6;
export function stepDrawn(drawn: number, target: number, dt: number): number {
  const d = target - drawn;
  const max = (d > 0 ? 1 / DRAW_SECONDS : 2.5) * Math.max(0, dt);
  return Math.abs(d) <= max ? target : drawn + Math.sign(d) * max;
}

/**
 * Screen position of a pitch point in a pre-rendered still shown with `object-fit: cover`.
 * `frame` is the camera frame the still was rendered with at `still` size; `bearingDeg` is the
 * stadium root's rotation (the field bearing). Returns CSS pixels in the viewport, or null if behind.
 */
export function projectOntoCoverStill(
  point: [number, number, number],
  frame: { position: [number, number, number]; target: [number, number, number]; fov: number },
  still: { width: number; height: number },
  view: { width: number; height: number },
  bearingDeg: number
): { x: number; y: number } | null {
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
  return {
    x: sx * scale + (view.width - still.width * scale) / 2,
    y: sy * scale + (view.height - still.height * scale) / 2,
  };
}
