"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { CameraPresetId } from "@/lib/sections/registry";
import { forcedGlobeProgress, useGlobeState } from "./useGlobeState";
import { getScrollState } from "@/lib/scroll/scrollStore";
import countries110m from "@/lib/globe/ne-countries-110m.json";
import {
  globeRotationShare,
  buildEarthSpaceArcPoints,
  DELAND_COORDS,
  GLOBE_RADIUS_M,
  latLonToEarthUnit,
  MOUNT_ELGON_COORDS,
} from "@/lib/globe/geo";

const GLOBE_SPHERE_ARGS: [number, number, number] = [GLOBE_RADIUS_M, 56, 40];
const MARKER_SPHERE_ARGS: [number, number, number] = [2.0, 12, 12];
const ARC_TUBULAR_SEGMENTS = 192;
const ARC_RADIAL_SEGMENTS = 6;
/** Thick enough to read as a 2 px line from the globe camera; WebGL lines are always 1 px. */
const ARC_TUBE_RADIUS_M = 1.4;

/** How far the arc tip runs ahead of the globe rotation (share of the arc). */
export const ARC_LEAD = 0.12;

/**
 * Share of the arc drawn at globe progress t. The tip tracks the globe
 * rotation with a small lead, so it stays on the visible hemisphere, and the
 * lead ramps in over the first few percent so the opening moves on the first
 * scroll pixel instead of sitting static.
 */
export function arcDrawShare(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  const lead = ARC_LEAD * Math.min(1, x / 0.06);
  return Math.min(1, globeRotationShare(x) + lead);
}

interface GlobeIntroProps {
  forcedPreset?: CameraPresetId | null;
}

export function GlobeIntro({ forcedPreset = null }: GlobeIntroProps) {
  const groupRef = useRef<THREE.Group>(null);
  const fadeMaterials = useRef<{ mat: THREE.Material; base: number }[]>([]);
  const arcRef = useRef<THREE.Mesh>(null);
  const globeState = useGlobeState(forcedPreset);
  const lastT = useRef(-1);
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
    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts),
      ARC_TUBULAR_SEGMENTS,
      ARC_TUBE_RADIUS_M,
      ARC_RADIAL_SEGMENTS,
      false
    );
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

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const t = forcedGlobeProgress(forcedPreset) ?? getScrollState().globe;
    if (t === lastT.current) return;
    lastT.current = t;

    const g = globeState();
    group.quaternion.copy(g.globeQuaternion);
    group.position.y = -GLOBE_RADIUS_M + g.globeSinkY;
    group.visible = g.globeOpacity > 0.001;

    if (fadeMaterials.current.length === 0) {
      group.traverse((obj) => {
        const mat = (obj as THREE.Mesh).material as THREE.Material | undefined;
        if (mat) fadeMaterials.current.push({ mat, base: mat.userData.baseOpacity ?? 1 });
      });
    }
    const fading = g.globeOpacity < 0.99;
    for (const { mat, base } of fadeMaterials.current) {
      mat.opacity = base * g.globeOpacity;
      if (mat.userData.isSphere) mat.depthWrite = !fading;
    }

    if (arcRef.current) {
      const perSegment = ARC_RADIAL_SEGMENTS * 6;
      const segments = Math.round(arcDrawShare(t) * ARC_TUBULAR_SEGMENTS);
      arcRef.current.geometry.setDrawRange(0, segments * perSegment);
    }
  });

  return (
    <group name="stylised-globe" ref={groupRef} position={[0, -GLOBE_RADIUS_M, 0]}>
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
          userData={{ baseOpacity: 1, isSphere: true }}
        />
      </mesh>

      {/* Natural Earth public-domain country outlines */}
      <lineSegments geometry={countryGeometry}>
        <lineBasicMaterial
          color="#095540"
          transparent
          depthWrite={false}
          userData={{ baseOpacity: 0.68 }}
        />
      </lineSegments>

      {/* Mount Elgon -> DeLand arc, drawn progressively with scroll */}
      <mesh ref={arcRef} geometry={arcGeometry}>
        <meshBasicMaterial
          color="#3b8729"
          transparent
          depthWrite={false}
          userData={{ baseOpacity: 0.95 }}
        />
      </mesh>

      {/* Origin & destination markers */}
      <mesh position={elgonPoint}>
        <sphereGeometry args={MARKER_SPHERE_ARGS} />
        <meshBasicMaterial color="#095540" transparent depthWrite={false} userData={{ baseOpacity: 1 }} />
      </mesh>
      <mesh position={delandPoint}>
        <sphereGeometry args={MARKER_SPHERE_ARGS} />
        <meshBasicMaterial color="#3b8729" transparent depthWrite={false} userData={{ baseOpacity: 1 }} />
      </mesh>
    </group>
  );
}
