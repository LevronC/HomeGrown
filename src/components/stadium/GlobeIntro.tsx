"use client";

import { useMemo } from "react";
import * as THREE from "three";
import countries110m from "@/lib/globe/ne-countries-110m.json";
import {
  buildEarthSpaceArcPoints,
  DELAND_COORDS,
  GLOBE_RADIUS_M,
  latLonToEarthUnit,
  MOUNT_ELGON_COORDS,
} from "@/lib/globe/geo";

const GLOBE_SPHERE_ARGS: [number, number, number] = [GLOBE_RADIUS_M, 56, 40];
const MARKER_SPHERE_ARGS: [number, number, number] = [2.0, 12, 12];

interface GlobeIntroProps {
  opacity: number;
  quaternion: THREE.Quaternion;
  sinkY?: number;
}

export function GlobeIntro({ opacity, quaternion, sinkY = 0 }: GlobeIntroProps) {
  // Static Earth-centered geometry: rotated via the parent <group> quaternion
  const countryGeometry = useMemo(() => {
    const positions: number[] = [];
    const rings = countries110m as number[][][];
    for (const ring of rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [lon1, lat1] = ring[i];
        const [lon2, lat2] = ring[i + 1];
        const p1 = latLonToEarthUnit(lat1, lon1).multiplyScalar(GLOBE_RADIUS_M + 0.35);
        const p2 = latLonToEarthUnit(lat2, lon2).multiplyScalar(GLOBE_RADIUS_M + 0.35);
        positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, []);

  const arcGeometry = useMemo(() => {
    const pts = buildEarthSpaceArcPoints(96, GLOBE_RADIUS_M);
    const positions: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      positions.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, []);

  const elgonPoint = useMemo(
    () =>
      latLonToEarthUnit(MOUNT_ELGON_COORDS.lat, MOUNT_ELGON_COORDS.lon).multiplyScalar(
        GLOBE_RADIUS_M + 1.0
      ),
    []
  );

  const delandPoint = useMemo(
    () =>
      latLonToEarthUnit(DELAND_COORDS.lat, DELAND_COORDS.lon).multiplyScalar(
        GLOBE_RADIUS_M + 1.0
      ),
    []
  );

  // Keep mounted continuously with opacity driven cleanly so shaders stay precompiled
  const isFading = opacity < 0.99;

  return (
    <group
      name="stylised-globe"
      position={[0, -GLOBE_RADIUS_M + sinkY, 0]}
      quaternion={quaternion}
    >
      {/* Matte paper sphere */}
      <mesh>
        <sphereGeometry args={GLOBE_SPHERE_ARGS} />
        <meshStandardMaterial
          color="#f5f1ec"
          emissive="#f5f1ec"
          emissiveIntensity={0.42}
          roughness={0.96}
          metalness={0}
          transparent
          opacity={opacity}
          depthWrite={!isFading}
        />
      </mesh>

      {/* Natural Earth public-domain country outlines */}
      <lineSegments geometry={countryGeometry}>
        <lineBasicMaterial
          color="#095540"
          transparent
          opacity={opacity * 0.68}
          depthWrite={false}
        />
      </lineSegments>

      {/* Thin Mount Elgon -> DeLand arc */}
      <lineSegments geometry={arcGeometry}>
        <lineBasicMaterial
          color="#3b8729"
          transparent
          opacity={opacity * 0.92}
          depthWrite={false}
        />
      </lineSegments>

      {/* Origin & destination markers */}
      <mesh position={elgonPoint}>
        <sphereGeometry args={MARKER_SPHERE_ARGS} />
        <meshBasicMaterial color="#095540" transparent opacity={opacity} depthWrite={false} />
      </mesh>
      <mesh position={delandPoint}>
        <sphereGeometry args={MARKER_SPHERE_ARGS} />
        <meshBasicMaterial color="#3b8729" transparent opacity={opacity} depthWrite={false} />
      </mesh>
    </group>
  );
}
