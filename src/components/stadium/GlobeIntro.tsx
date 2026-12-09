"use client";

import { useMemo } from "react";
import * as THREE from "three";
import countries110m from "@/lib/globe/ne-countries-110m.json";
import {
  buildOriginArcPoints,
  DELAND_COORDS,
  GLOBE_RADIUS_M,
  latLonToGlobePoint,
  MOUNT_ELGON_COORDS,
} from "@/lib/globe/geo";

export function GlobeIntro({ opacity }: { opacity: number }) {
  const countryGeometry = useMemo(() => {
    const positions: number[] = [];
    const rings = countries110m as number[][][];
    for (const ring of rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [lon1, lat1] = ring[i];
        const [lon2, lat2] = ring[i + 1];
        const p1 = latLonToGlobePoint(lat1, lon1, 0.4, GLOBE_RADIUS_M);
        const p2 = latLonToGlobePoint(lat2, lon2, 0.4, GLOBE_RADIUS_M);
        positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, []);

  const arcGeometry = useMemo(() => {
    const pts = buildOriginArcPoints(96, GLOBE_RADIUS_M);
    const positions: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      positions.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, []);

  const elgonPoint = useMemo(
    () => latLonToGlobePoint(MOUNT_ELGON_COORDS.lat, MOUNT_ELGON_COORDS.lon, 1.2, GLOBE_RADIUS_M),
    []
  );
  const delandPoint = useMemo(
    () => latLonToGlobePoint(DELAND_COORDS.lat, DELAND_COORDS.lon, 1.2, GLOBE_RADIUS_M),
    []
  );

  if (opacity <= 0.01) return null;

  return (
    <group name="stylised-globe">
      {/* Matte paper/stone sphere tangent to (0, 0, 0) at DeLand */}
      <mesh position={[0, -GLOBE_RADIUS_M, 0]}>
        <sphereGeometry args={[GLOBE_RADIUS_M, 48, 36]} />
        <meshStandardMaterial
          color="#f5f1ec"
          emissive="#f5f1ec"
          emissiveIntensity={0.45}
          roughness={0.96}
          metalness={0}
          transparent
          opacity={opacity}
        />
      </mesh>

      {/* Natural Earth public-domain country outlines in Stetson green */}
      <lineSegments geometry={countryGeometry}>
        <lineBasicMaterial color="#095540" transparent opacity={opacity * 0.72} />
      </lineSegments>

      {/* Thin great-circle arc from Mount Elgon to DeLand */}
      <lineSegments geometry={arcGeometry}>
        <lineBasicMaterial color="#3b8729" transparent opacity={opacity} />
      </lineSegments>

      {/* Origin & destination markers */}
      <mesh position={elgonPoint}>
        <sphereGeometry args={[2.2, 12, 12]} />
        <meshBasicMaterial color="#095540" transparent opacity={opacity} />
      </mesh>
      <mesh position={delandPoint}>
        <sphereGeometry args={[2.2, 12, 12]} />
        <meshBasicMaterial color="#3b8729" transparent opacity={opacity} />
      </mesh>
    </group>
  );
}
