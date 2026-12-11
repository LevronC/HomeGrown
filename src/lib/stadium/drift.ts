import * as THREE from "three";

/**
 * Half-time drift: a very slow orbit of the camera about its look-at target while the half-time
 * preset is on screen, so the still pitch reads as live, not frozen. It is time-based on purpose
 * (the reader stops scrolling to read), but it only offsets the rendered camera; the resolved pose
 * stays a pure function of scroll. Peak angular speed is about 0.2 degrees per second.
 */
export const DRIFT_YAW_DEG = 1.5;
export const DRIFT_YAW_PERIOD_S = 48;
export const DRIFT_DOLLY = 0.006;
export const DRIFT_DOLLY_PERIOD_S = 37;
/** Rate (1/s) at which the drift weight eases in and out, so entering or leaving never steps. */
export const DRIFT_EASE_RATE = 0.8;

const axis = new THREE.Vector3(0, 1, 0);

/** Offsets `position` about `target` for drift time `t` (seconds) at weight `w` (0 to 1). */
export function applyDrift(position: THREE.Vector3, target: THREE.Vector3, t: number, w: number): THREE.Vector3 {
  if (w <= 0) return position;
  const yaw = THREE.MathUtils.degToRad(DRIFT_YAW_DEG) * Math.sin((2 * Math.PI * t) / DRIFT_YAW_PERIOD_S) * w;
  const dolly = 1 + DRIFT_DOLLY * Math.sin((2 * Math.PI * t) / DRIFT_DOLLY_PERIOD_S) * w;
  return position.sub(target).applyAxisAngle(axis, yaw).multiplyScalar(dolly).add(target);
}

/** Peak angular speed of the yaw, degrees per second, at full weight. */
export function peakDriftSpeedDeg(): number {
  return (DRIFT_YAW_DEG * 2 * Math.PI) / DRIFT_YAW_PERIOD_S;
}
