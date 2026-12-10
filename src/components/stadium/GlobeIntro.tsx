"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { CameraPresetId } from "@/lib/sections/registry";
import { applyGroundBlend, createGroundBlendUniforms } from "./groundBlend";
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

/** One uniform set for every globe material, so the whole globe blends as one surface. */
const globeBlend = createGroundBlendUniforms();

interface GlobeIntroProps {
  forcedPreset?: CameraPresetId | null;
}

export function GlobeIntro({ forcedPreset = null }: GlobeIntroProps) {
  const groupRef = useRef<THREE.Group>(null);
  const arcRef = useRef<THREE.Mesh>(null);
  const globeState = useGlobeState(forcedPreset);
  const lastT = useRef(-1);

  const materials = useMemo(() => {
    const sphere = new THREE.MeshStandardMaterial({
      color: "#f5f1ec",
      emissive: "#f5f1ec",
      emissiveIntensity: 0.42,
      roughness: 0.96,
      metalness: 0,
    });
    const outlines = new THREE.LineBasicMaterial({ color: "#548777" });
    const arc = new THREE.MeshBasicMaterial({ color: "#3b8729" });
    const origin = new THREE.MeshBasicMaterial({ color: "#095540" });
    const destination = new THREE.MeshBasicMaterial({ color: "#3b8729" });
    const all = { sphere, outlines, arc, origin, destination };
    for (const m of Object.values(all)) applyGroundBlend(m, globeBlend);
    return all;
  }, []);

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
    group.visible = g.handover.globeVisible;
    globeBlend.uGroundBlend.value = g.handover.globeBlend;

    if (arcRef.current) {
      const perSegment = ARC_RADIAL_SEGMENTS * 6;
      const segments = Math.round(arcDrawShare(t) * ARC_TUBULAR_SEGMENTS);
      arcRef.current.geometry.setDrawRange(0, segments * perSegment);
    }
  });

  // Every globe material is opaque; the handover blends colour, never opacity.
  return (
    <group name="stylised-globe" ref={groupRef} position={[0, -GLOBE_RADIUS_M, 0]}>
      <mesh material={materials.sphere}>
        <sphereGeometry args={GLOBE_SPHERE_ARGS} />
      </mesh>

      {/* Natural Earth public-domain country outlines (Stetson green at 68% on paper, opaque) */}
      <lineSegments geometry={countryGeometry} material={materials.outlines} />

      {/* Mount Elgon -> DeLand arc, drawn progressively with scroll */}
      <mesh ref={arcRef} geometry={arcGeometry} material={materials.arc} />

      <mesh position={elgonPoint} material={materials.origin}>
        <sphereGeometry args={MARKER_SPHERE_ARGS} />
      </mesh>
      <mesh position={delandPoint} material={materials.destination}>
        <sphereGeometry args={MARKER_SPHERE_ARGS} />
      </mesh>
    </group>
  );
}
