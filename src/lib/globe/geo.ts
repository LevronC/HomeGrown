import * as THREE from "three";

export const GLOBE_RADIUS_M = 280;
export const DELAND_COORDS = { lat: 29.0201, lon: -81.3 } as const;
export const MOUNT_ELGON_COORDS = { lat: 1.42, lon: 34.55 } as const;

const DEG = Math.PI / 180;

/**
 * Standard unit sphere direction on Earth before alignment:
 * +Y = North pole, +Z = lon 0 (Prime Meridian), +X = lon +90E.
 */
function latLonToEarthUnit(latDeg: number, lonDeg: number): THREE.Vector3 {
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
 * Builds the fixed rotation quaternion that rotates the Earth unit sphere
 * so DeLand sits at the top (+Y) with local North pointing along -Z
 * and local East pointing along +X — matching our stadium frame.
 */
export function getDeLandAlignmentQuaternion(): THREE.Quaternion {
  const up = latLonToEarthUnit(DELAND_COORDS.lat, DELAND_COORDS.lon); // local +Y
  const northPole = new THREE.Vector3(0, 1, 0);
  // Tangent North at DeLand: projection of North pole onto tangent plane
  const localNorth = northPole
    .clone()
    .sub(up.clone().multiplyScalar(northPole.dot(up)))
    .normalize();
  const localSouth = localNorth.clone().negate(); // +Z in stadium frame
  const localEast = new THREE.Vector3().crossVectors(up, localSouth).normalize(); // +X in stadium frame

  // Matrix whose columns in Earth space are (+X=East, +Y=Up, +Z=South);
  // its transpose maps Earth space -> Stadium space!
  const earthBasis = new THREE.Matrix4().makeBasis(localEast, up, localSouth);
  const earthToStadium = earthBasis.transpose();
  return new THREE.Quaternion().setFromRotationMatrix(earthToStadium);
}

const ALIGN_QUAT = getDeLandAlignmentQuaternion();

/**
 * Maps (lat, lon) onto the stylised globe positioned at center (0, -R, 0)
 * so DeLand (29.0201 N, -81.3000 W) touches (0, 0, 0).
 */
export function latLonToGlobePoint(
  latDeg: number,
  lonDeg: number,
  altitudeAboveSurfaceM = 0,
  radius = GLOBE_RADIUS_M
): THREE.Vector3 {
  const dir = latLonToEarthUnit(latDeg, lonDeg).applyQuaternion(ALIGN_QUAT);
  return dir.multiplyScalar(radius + altitudeAboveSurfaceM).add(new THREE.Vector3(0, -radius, 0));
}

/**
 * Samples the great-circle arc from Mount Elgon to DeLand with a smooth
 * parabolic altitude bulge for the thin visual arc on the globe.
 */
export function buildOriginArcPoints(segments = 96, radius = GLOBE_RADIUS_M): THREE.Vector3[] {
  const uStart = latLonToEarthUnit(MOUNT_ELGON_COORDS.lat, MOUNT_ELGON_COORDS.lon).applyQuaternion(ALIGN_QUAT);
  const uEnd = latLonToEarthUnit(DELAND_COORDS.lat, DELAND_COORDS.lon).applyQuaternion(ALIGN_QUAT);
  const center = new THREE.Vector3(0, -radius, 0);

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
    const arcLift = Math.sin(t * Math.PI) * 34 + 1.5;
    pts.push(dir.multiplyScalar(radius + arcLift).add(center));
  }
  return pts;
}

/**
 * Continuous scroll-driven camera pose for Section 0 (Pre-match):
 * t = 0.0 -> high above Mount Elgon on the stylised globe
 * t = 0.5 -> sweeping across the Atlantic following the arc
 * t = 1.0 -> exact match with the `aerial` stadium preset (-78, 86, 98) -> (0, 0, 0)
 */
export function sampleGlobeToStadiumCamera(
  tRaw: number,
  aerialPos: [number, number, number],
  aerialTarget: [number, number, number],
  radius = GLOBE_RADIUS_M
): { position: THREE.Vector3; target: THREE.Vector3 } {
  const t = Math.max(0, Math.min(1, tRaw));
  const uStart = latLonToEarthUnit(MOUNT_ELGON_COORDS.lat, MOUNT_ELGON_COORDS.lon).applyQuaternion(ALIGN_QUAT);
  const uEnd = latLonToEarthUnit(DELAND_COORDS.lat, DELAND_COORDS.lon).applyQuaternion(ALIGN_QUAT);
  const center = new THREE.Vector3(0, -radius, 0);

  const omega = Math.acos(Math.max(-1, Math.min(1, uStart.dot(uEnd))));
  const sinOmega = Math.sin(omega);

  // Smooth ease for travel along the globe arc, finishing slightly early so final 20% settles into aerial view
  const arcT = Math.min(1, t / 0.85);
  const smoothArc = arcT * arcT * (3 - 2 * arcT);

  const dir = new THREE.Vector3();
  if (sinOmega < 1e-4) {
    dir.copy(uStart).lerp(uEnd, smoothArc).normalize();
  } else {
    const a = Math.sin((1 - smoothArc) * omega) / sinOmega;
    const b = Math.sin(smoothArc * omega) / sinOmega;
    dir.copy(uStart).multiplyScalar(a).addScaledVector(uEnd, b).normalize();
  }

  // Camera altitude peaks over the Atlantic and descends smoothly toward aerial height
  const alt = 220 * (1 - smoothArc) + Math.sin(smoothArc * Math.PI) * 140 + 115;
  const globeCamPos = dir.clone().multiplyScalar(radius + alt).add(center);
  const globeTarget = dir.clone().multiplyScalar(radius * 0.72).add(center);

  // Blend smoothly into the exact aerial stadium preset over t in [0.68, 1.0]
  const blendRaw = Math.max(0, Math.min(1, (t - 0.68) / 0.32));
  const blend = blendRaw * blendRaw * (3 - 2 * blendRaw);

  const endPos = new THREE.Vector3(...aerialPos);
  const endTarget = new THREE.Vector3(...aerialTarget);

  return {
    position: globeCamPos.lerp(endPos, blend),
    target: globeTarget.lerp(endTarget, blend),
  };
}
