import * as THREE from "three";

export const GLOBE_RADIUS_M = 280;
export const DELAND_COORDS = { lat: 29.0201, lon: -81.3 } as const;
export const MOUNT_ELGON_COORDS = { lat: 1.42, lon: 34.55 } as const;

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

/** Share of the Elgon-to-DeLand rotation completed at Section 0 progress t. */
export function globeRotationShare(t: number): number {
  return smootherstep(Math.min(1, Math.max(0, t) / 0.88));
}

/**
 * Computes both the globe's rotation quaternion and the level-horizon camera
 * pose for Section 0 progress t in [0, 1].
 *
 * Rotating the sphere from Q_ELGON_TOP -> Q_DELAND_TOP keeps the camera above
 * the +Y hemisphere at all times, guaranteeing a strictly level horizon (no roll)
 * and a single smooth C2 descent into the `aerial` stadium preset.
 */
export function sampleGlobeToStadiumTransition(
  tRaw: number,
  aerialPos: [number, number, number],
  aerialTarget: [number, number, number],
  /** Scales the opening camera distance (portrait viewports pull back to show more globe). */
  startDistanceScale = 1
): {
  globeQuaternion: THREE.Quaternion;
  globeSinkY: number;
  globeOpacity: number;
  stadiumOpacity: number;
  stadiumVisible: boolean;
  cameraPosition: THREE.Vector3;
  cameraTarget: THREE.Vector3;
} {
  const t = Math.max(0, Math.min(1, tRaw));
  const easeGlobe = globeRotationShare(t);
  const easeCamera = smootherstep(t);

  const globeQuaternion = Q_ELGON_TOP.clone().slerp(Q_DELAND_TOP, easeGlobe);

  // Camera glides continuously from high above Mount Elgon down to `aerial`
  const startPos = new THREE.Vector3(0, 290, 165).multiplyScalar(startDistanceScale);
  const startTarget = new THREE.Vector3(0, -18, 0);
  const endPos = new THREE.Vector3(...aerialPos);
  const endTarget = new THREE.Vector3(...aerialTarget);

  const cameraPosition = startPos.lerp(endPos, easeCamera);
  const cameraTarget = startTarget.lerp(endTarget, easeCamera);

  // Stadium starts fading in at 0.44 (18% before globe fade-out at 0.62) and hits 1.0 at 0.72
  const stadiumStart = 0.44;
  const stadiumEnd = 0.72;
  const stadiumOpacity =
    t <= stadiumStart
      ? 0
      : t >= stadiumEnd
      ? 1
      : smootherstep((t - stadiumStart) / (stadiumEnd - stadiumStart));

  // Crossfade & sink globe subtly so the flat stadium ground never z-fights or pops
  const fadeStart = 0.62;
  const fadeEnd = 0.88;
  const fadeT = smootherstep((t - fadeStart) / (fadeEnd - fadeStart));
  const globeOpacity = t <= fadeStart ? 1 : t >= fadeEnd ? 0 : 1 - fadeT;
  const globeSinkY = t <= fadeStart ? 0 : -4.2 * fadeT;
  const stadiumVisible = t >= stadiumStart;

  return {
    globeQuaternion,
    globeSinkY,
    globeOpacity,
    stadiumOpacity,
    stadiumVisible,
    cameraPosition,
    cameraTarget,
  };
}
