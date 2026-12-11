import * as THREE from "three";

export const GLOBE_RADIUS_M = 280;
export const DELAND_COORDS = { lat: 29.0201, lon: -81.3 } as const;
/** Same rounded Cheminy point as KWEEN. Do not refine past 2 decimal degrees. */
export const MOUNT_ELGON_COORDS = { lat: 1.41, lon: 34.58 } as const;

const DEG = Math.PI / 180;

/** C2-continuous quintic smootherstep: zero 1st & 2nd derivative at 0 and 1. */
export function smootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Unit sphere direction on Earth before alignment:
 * +Y = North pole, +Z = lon 0 (Prime Meridian), +X = lon +90E.
 */
export function latLonToEarthUnit(latDeg: number, lonDeg: number): THREE.Vector3 {
  const phi = latDeg * DEG;
  const lam = lonDeg * DEG;
  const cosPhi = Math.cos(phi);
  return new THREE.Vector3(
    cosPhi * Math.sin(lam),
    Math.sin(phi),
    cosPhi * Math.cos(lam)
  ).normalize();
}

/**
 * Builds the rotation quaternion that places (lat, lon) at +Y (top of sphere),
 * with local North pointing along -Z and local East along +X.
 */
export function getAlignmentQuaternionForCoords(
  latDeg: number,
  lonDeg: number
): THREE.Quaternion {
  const up = latLonToEarthUnit(latDeg, lonDeg);
  const northPole = new THREE.Vector3(0, 1, 0);
  const localNorth = northPole
    .clone()
    .sub(up.clone().multiplyScalar(northPole.dot(up)))
    .normalize();
  const localSouth = localNorth.clone().negate();
  const localEast = new THREE.Vector3().crossVectors(up, localSouth).normalize();

  const earthBasis = new THREE.Matrix4().makeBasis(localEast, up, localSouth);
  return new THREE.Quaternion().setFromRotationMatrix(earthBasis.transpose());
}

export const Q_ELGON_TOP = getAlignmentQuaternionForCoords(
  MOUNT_ELGON_COORDS.lat,
  MOUNT_ELGON_COORDS.lon
);

export const Q_DELAND_TOP = getAlignmentQuaternionForCoords(
  DELAND_COORDS.lat,
  DELAND_COORDS.lon
);

/**
 * Samples the great-circle arc from Mount Elgon to DeLand in Earth-centered
 * coordinates (sphere radius R, centered at origin).
 */
export function buildEarthSpaceArcPoints(
  segments = 96,
  radius = GLOBE_RADIUS_M
): THREE.Vector3[] {
  const uStart = latLonToEarthUnit(MOUNT_ELGON_COORDS.lat, MOUNT_ELGON_COORDS.lon);
  const uEnd = latLonToEarthUnit(DELAND_COORDS.lat, DELAND_COORDS.lon);
  const omega = Math.acos(Math.max(-1, Math.min(1, uStart.dot(uEnd))));
  const sinOmega = Math.sin(omega);

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const dir = new THREE.Vector3();
    if (sinOmega < 1e-4) {
      dir.copy(uStart).lerp(uEnd, t).normalize();
    } else {
      const a = Math.sin((1 - t) * omega) / sinOmega;
      const b = Math.sin(t * omega) / sinOmega;
      dir.copy(uStart).multiplyScalar(a).addScaledVector(uEnd, b).normalize();
    }
    const arcLift = Math.sin(t * Math.PI) * 26 + 1.2;
    pts.push(dir.multiplyScalar(radius + arcLift));
  }
  return pts;
}

/** Section 0 progress at which the globe has finished turning DeLand to the top. */
export const GLOBE_ROTATION_END = 0.6;

/** Share of the Elgon-to-DeLand rotation completed at Section 0 progress t. */
export function globeRotationShare(t: number): number {
  return smootherstep(Math.min(1, Math.max(0, t) / GLOBE_ROTATION_END));
}

/**
 * Globe rotation and level-horizon camera pose for Section 0 progress t.
 *
 * Rotating the sphere from Q_ELGON_TOP -> Q_DELAND_TOP keeps the camera above
 * the +Y hemisphere at all times (strictly level horizon, no roll). The camera
 * follows one quintic (C2) descent into the `aerial` preset, so there are no
 * speed bumps; it is about 80% of the way down when the globe hands over to
 * the ground (see lib/stadium/handover.ts) and settles while the stadium
 * assembles.
 */
export function sampleGlobeToStadiumTransition(
  tRaw: number,
  aerialPos: [number, number, number],
  aerialTarget: [number, number, number],
  /** Scales the opening camera distance (portrait viewports pull back to show more globe). */
  startDistanceScale = 1
): {
  globeQuaternion: THREE.Quaternion;
  cameraPosition: THREE.Vector3;
  cameraTarget: THREE.Vector3;
} {
  const t = Math.max(0, Math.min(1, tRaw));
  const easeCamera = smootherstep(t);
  const globeQuaternion = Q_ELGON_TOP.clone().slerp(Q_DELAND_TOP, globeRotationShare(t));

  const startPos = new THREE.Vector3(0, 290, 165).multiplyScalar(startDistanceScale);
  const startTarget = new THREE.Vector3(0, -18, 0);
  const cameraPosition = startPos.lerp(new THREE.Vector3(...aerialPos), easeCamera);
  const cameraTarget = startTarget.lerp(new THREE.Vector3(...aerialTarget), easeCamera);

  return { globeQuaternion, cameraPosition, cameraTarget };
}
