"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildLaw1Markings, PITCH_DIMENSIONS } from "@/lib/pitch/law1";
import { applyLineReveal } from "./groundBlend";
import { photoPalette } from "@/lib/stadium/handover";
import { getScrollState } from "@/lib/scroll/scrollStore";

/** Shared reveal radius for the markings (metres of the |z| + w|x| metric). */
export const markingsReveal = { value: 1e6 };

function createMowingStripeTexture(rich:boolean): THREE.DataTexture {
  const stripeCount = 18;
  const width = rich ? 1024 : stripeCount * 4;
  const height = rich ? 1024 : 4;
  let seed = 27;
  const data = new Uint8Array(width * height * 4);

  const darkTurf = rich ? [13,72,46] : [48, 92, 52];
  const lightTurf = rich ? [19,86,51] : [53, 100, 57];

  for (let x = 0; x < width; x++) {
    const stripeIdx = Math.floor(x * stripeCount / width);
    const rgb = stripeIdx % 2 === 0 ? darkTurf : lightTurf;
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      seed = (seed * 16807) % 2147483647;
      const variation = rich ? (seed / 2147483647 - .5)*17 + 2*Math.sin(.4*x) + 1.6*Math.cos(.13*y) : 0;
      data[idx] = rgb[0]+variation;
      data[idx + 1] = rgb[1]+variation;
      data[idx + 2] = rgb[2]+variation;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.magFilter = rich ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Light mowing stripes sampled from the NAIP turf (#95a377 / #8c9a70), untonemapped so the value matches the photo. */
function createPhotoTurfTexture(): THREE.DataTexture {
  const stripeCount = 18;
  const width = stripeCount * 4;
  const height = 4;
  const data = new Uint8Array(width * height * 4);
  const dark = [140, 154, 112];
  const light = [149, 163, 119];
  for (let x = 0; x < width; x++) {
    const rgb = Math.floor(x / 4) % 2 === 0 ? dark : light;
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function transformGeo(
  geo: THREE.BufferGeometry,
  pos: [number, number, number],
  euler: [number, number, number] = [0, 0, 0]
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.hasAttribute("uv")) g.deleteAttribute("uv");
  const mat = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler)),
    new THREE.Vector3(1, 1, 1)
  );
  g.applyMatrix4(mat);
  return g;
}

function mergeBatch(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged;
}

export function PitchMesh({ lowDetail = false,richTurf=false }: { lowDetail?: boolean;richTurf?:boolean }) {
  const stripeTexture = useMemo(() => createMowingStripeTexture(richTurf), [richTurf]);
  const photoStripe = useMemo(() => createPhotoTurfTexture(), []);
  const photoTurf = useRef<THREE.MeshBasicMaterial>(null);
  const photoApron = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    const k = photoPalette(getScrollState().globe);
    for (const mat of [photoTurf.current, photoApron.current]) {
      if (!mat) continue;
      mat.opacity = k;
      mat.depthWrite = k > 0.98;
      mat.visible = k > 0.001;
    }
  });

  const { markingsGeo, postsGeo, stanchionsGeo, netsGeo } = useMemo(() => {
    const markings = buildLaw1Markings();
    const lineW = PITCH_DIMENSIONS.lineWidthM;

    const lineParts: THREE.BufferGeometry[] = [];
    for (const seg of markings.segments) {
      const dx = seg.x2 - seg.x1;
      const dz = seg.z2 - seg.z1;
      const len = Math.hypot(dx, dz) + lineW;
      const angle = Math.atan2(dx, dz);
      const cx = (seg.x1 + seg.x2) / 2;
      const cz = (seg.z1 + seg.z2) / 2;
      lineParts.push(
        transformGeo(new THREE.PlaneGeometry(lineW, len), [cx, 0.015, cz], [
          -Math.PI / 2,
          0,
          angle,
        ])
      );
    }

    for (const c of markings.circles) {
      lineParts.push(
        transformGeo(
          new THREE.RingGeometry(
            c.radius - lineW / 2,
            c.radius + lineW / 2,
            lowDetail ? 48 : 72
          ),
          [c.cx, 0.015, c.cz],
          [-Math.PI / 2, 0, 0]
        )
      );
    }

    for (const s of markings.spots) {
      lineParts.push(
        transformGeo(new THREE.CircleGeometry(s.radius, 16), [s.cx, 0.016, s.cz], [
          -Math.PI / 2,
          0,
          0,
        ])
      );
    }

    for (const arc of markings.arcs) {
      const sweep = arc.endAngle - arc.startAngle;
      lineParts.push(
        transformGeo(
          new THREE.RingGeometry(
            arc.radius - lineW / 2,
            arc.radius + lineW / 2,
            lowDetail ? 20 : 32,
            1,
            -arc.endAngle,
            sweep
          ),
          [arc.cx, 0.015, arc.cz],
          [-Math.PI / 2, 0, 0]
        )
      );
    }

    const postParts: THREE.BufferGeometry[] = [];
    const stanchionParts: THREE.BufferGeometry[] = [];
    const netParts: THREE.BufferGeometry[] = [];
    const postRadius = 0.06;
    const barLen = PITCH_DIMENSIONS.goalWidthM + postRadius * 2;

    for (const goal of markings.goals) {
      const depth = Math.abs(goal.zBack - goal.zLine);
      const midBackZ = (goal.zLine + goal.zBack) / 2;
      const sign = goal.end === "north" ? -1 : 1;

      postParts.push(
        transformGeo(
          new THREE.CylinderGeometry(postRadius, postRadius, goal.heightM, 10),
          [goal.leftPostX, goal.heightM / 2, goal.zLine]
        ),
        transformGeo(
          new THREE.CylinderGeometry(postRadius, postRadius, goal.heightM, 10),
          [goal.rightPostX, goal.heightM / 2, goal.zLine]
        ),
        transformGeo(
          new THREE.CylinderGeometry(postRadius, postRadius, barLen, 10),
          [0, goal.heightM, goal.zLine],
          [0, 0, Math.PI / 2]
        )
      );

      stanchionParts.push(
        transformGeo(
          new THREE.CylinderGeometry(0.04, 0.04, goal.heightM, 8),
          [goal.leftPostX, goal.heightM / 2, goal.zBack]
        ),
        transformGeo(
          new THREE.CylinderGeometry(0.04, 0.04, goal.heightM, 8),
          [goal.rightPostX, goal.heightM / 2, goal.zBack]
        )
      );

      netParts.push(
        transformGeo(
          new THREE.PlaneGeometry(PITCH_DIMENSIONS.goalWidthM, depth, 16, 6),
          [0, goal.heightM, midBackZ],
          [-Math.PI / 2, 0, 0]
        ),
        transformGeo(
          new THREE.PlaneGeometry(PITCH_DIMENSIONS.goalWidthM, goal.heightM, 16, 6),
          [0, goal.heightM / 2, goal.zBack],
          [0, sign > 0 ? Math.PI : 0, 0]
        ),
        transformGeo(
          new THREE.PlaneGeometry(depth, goal.heightM, 6, 6),
          [goal.leftPostX, goal.heightM / 2, midBackZ],
          [0, Math.PI / 2, 0]
        ),
        transformGeo(
          new THREE.PlaneGeometry(depth, goal.heightM, 6, 6),
          [goal.rightPostX, goal.heightM / 2, midBackZ],
          [0, Math.PI / 2, 0]
        )
      );
    }

    return {
      markingsGeo: mergeBatch(lineParts),
      postsGeo: mergeBatch(postParts),
      stanchionsGeo: mergeBatch(stanchionParts),
      netsGeo: mergeBatch(netParts),
    };
  }, [lowDetail]);

  const totalL = PITCH_DIMENSIONS.lengthM + PITCH_DIMENSIONS.apronWidthM * 2;
  const totalW = PITCH_DIMENSIONS.widthM + PITCH_DIMENSIONS.apronWidthM * 2;
  const apronPlaneArgs = useMemo<[number, number]>(
    () => [totalW + 8, totalL + 10],
    [totalW, totalL]
  );
  const turfPlaneArgs = useMemo<[number, number]>(
    () => [totalW, totalL],
    [totalW, totalL]
  );

  const markingsMaterial = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ color: "#f5f5f0" });
    applyLineReveal(m, markingsReveal);
    return m;
  }, []);

  // Handover stages (lib/stadium/handover.ts) drive the named groups; every material is opaque.
  return (
    <group name="pitch">
      <group name="pitch-surface">
        {/* Outer stadium turf apron */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow={!lowDetail}>
          <planeGeometry args={apronPlaneArgs} />
          <meshStandardMaterial color="#2c5631" roughness={0.97} metalness={0} />
        </mesh>

        {/* Main turf with subtle 18 mowing stripes */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={!lowDetail}>
          <planeGeometry args={turfPlaneArgs} />
          <meshStandardMaterial map={stripeTexture} roughness={0.95} metalness={0} />
        </mesh>
        {/* Photo-matched turf. Fades out as the photo fades, leaving the model stripes. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <planeGeometry args={apronPlaneArgs} />
          <meshBasicMaterial ref={photoApron} color="#7f8d68" toneMapped={false} transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <planeGeometry args={turfPlaneArgs} />
          <meshBasicMaterial ref={photoTurf} map={photoStripe} toneMapped={false} transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>

      {/* Merged Law 1 pitch markings (1 draw call), drawn centre first then outward */}
      <mesh name="pitch-markings" geometry={markingsGeo} material={markingsMaterial} />

      <group name="goals">
        {/* Merged goal frames (1 draw call) */}
        <mesh geometry={postsGeo} castShadow={!lowDetail}>
          <meshStandardMaterial color="#f8f8f5" roughness={0.78} metalness={0} />
        </mesh>

        {/* Merged back stanchions (1 draw call) */}
        <mesh geometry={stanchionsGeo}>
          <meshStandardMaterial color="#d9d9d4" roughness={0.85} metalness={0} />
        </mesh>

        {/* Merged goal nets as an opaque wire mesh (1 draw call) */}
        <mesh geometry={netsGeo}>
          <meshBasicMaterial color="#e9e9e4" wireframe />
        </mesh>
      </group>
    </group>
  );
}
