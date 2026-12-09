"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { buildLaw1Markings, PITCH_DIMENSIONS } from "@/lib/pitch/law1";

function createMowingStripeTexture(): THREE.DataTexture {
  const stripeCount = 18;
  const width = stripeCount * 4;
  const height = 4;
  const data = new Uint8Array(width * height * 4);

  // Calm, matte editorial turf tones (no neon, no oversaturation)
  const darkTurf = [46, 98, 52];
  const lightTurf = [55, 112, 61];

  for (let x = 0; x < width; x++) {
    const stripeIdx = Math.floor(x / 4);
    const rgb = stripeIdx % 2 === 0 ? darkTurf : lightTurf;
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

export function PitchMesh({ lowDetail = false }: { lowDetail?: boolean }) {
  const markings = useMemo(() => buildLaw1Markings(), []);
  const stripeTexture = useMemo(() => createMowingStripeTexture(), []);

  const lineW = PITCH_DIMENSIONS.lineWidthM;
  const totalL = PITCH_DIMENSIONS.lengthM + PITCH_DIMENSIONS.apronWidthM * 2;
  const totalW = PITCH_DIMENSIONS.widthM + PITCH_DIMENSIONS.apronWidthM * 2;

  return (
    <group name="pitch">
      {/* Outer stadium apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow={!lowDetail}>
        <planeGeometry args={[totalW + 8, totalL + 10]} />
        <meshStandardMaterial color="#2b5a30" roughness={0.96} metalness={0} />
      </mesh>

      {/* Main turf with 18 mowing stripes */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow={!lowDetail}>
        <planeGeometry args={[totalW, totalL]} />
        <meshStandardMaterial map={stripeTexture} roughness={0.94} metalness={0} />
      </mesh>

      {/* Law 1 straight line segments (12 cm wide) */}
      {markings.segments.map((seg, idx) => {
        const dx = seg.x2 - seg.x1;
        const dz = seg.z2 - seg.z1;
        const len = Math.hypot(dx, dz) + lineW;
        const angle = Math.atan2(dx, dz);
        const cx = (seg.x1 + seg.x2) / 2;
        const cz = (seg.z1 + seg.z2) / 2;
        return (
          <mesh
            key={`seg-${idx}`}
            position={[cx, 0.015, cz]}
            rotation={[-Math.PI / 2, 0, angle]}
          >
            <planeGeometry args={[lineW, len]} />
            <meshBasicMaterial color="#f6f6f2" />
          </mesh>
        );
      })}

      {/* Centre circle */}
      {markings.circles.map((c, idx) => (
        <mesh
          key={`circle-${idx}`}
          position={[c.cx, 0.015, c.cz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[c.radius - lineW / 2, c.radius + lineW / 2, lowDetail ? 48 : 72]} />
          <meshBasicMaterial color="#f6f6f2" />
        </mesh>
      ))}

      {/* Centre & penalty spots */}
      {markings.spots.map((s, idx) => (
        <mesh
          key={`spot-${idx}`}
          position={[s.cx, 0.016, s.cz]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[s.radius, 16]} />
          <meshBasicMaterial color="#f6f6f2" />
        </mesh>
      ))}

      {/* Penalty arcs & corner arcs */}
      {markings.arcs.map((arc, idx) => {
        const sweep = arc.endAngle - arc.startAngle;
        return (
          <mesh
            key={`arc-${idx}`}
            position={[arc.cx, 0.015, arc.cz]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry
              args={[
                arc.radius - lineW / 2,
                arc.radius + lineW / 2,
                lowDetail ? 20 : 32,
                1,
                -arc.endAngle,
                sweep,
              ]}
            />
            <meshBasicMaterial color="#f6f6f2" />
          </mesh>
        );
      })}

      {/* Goals (7.32 m x 2.44 m with nets) */}
      {markings.goals.map((goal) => {
        const postRadius = 0.06;
        const barLen = PITCH_DIMENSIONS.goalWidthM + postRadius * 2;
        const depth = Math.abs(goal.zBack - goal.zLine);
        const midBackZ = (goal.zLine + goal.zBack) / 2;
        const sign = goal.end === "north" ? -1 : 1;

        return (
          <group key={`goal-${goal.end}`} name={`goal-${goal.end}`}>
            {/* Left post */}
            <mesh position={[goal.leftPostX, goal.heightM / 2, goal.zLine]} castShadow={!lowDetail}>
              <cylinderGeometry args={[postRadius, postRadius, goal.heightM, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.45} metalness={0.1} />
            </mesh>
            {/* Right post */}
            <mesh position={[goal.rightPostX, goal.heightM / 2, goal.zLine]} castShadow={!lowDetail}>
              <cylinderGeometry args={[postRadius, postRadius, goal.heightM, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.45} metalness={0.1} />
            </mesh>
            {/* Crossbar */}
            <mesh
              position={[0, goal.heightM, goal.zLine]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow={!lowDetail}
            >
              <cylinderGeometry args={[postRadius, postRadius, barLen, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.45} metalness={0.1} />
            </mesh>
            {/* Back stanchions */}
            <mesh position={[goal.leftPostX, goal.heightM / 2, goal.zBack]}>
              <cylinderGeometry args={[0.04, 0.04, goal.heightM, 8]} />
              <meshStandardMaterial color="#d9d9d4" roughness={0.6} />
            </mesh>
            <mesh position={[goal.rightPostX, goal.heightM / 2, goal.zBack]}>
              <cylinderGeometry args={[0.04, 0.04, goal.heightM, 8]} />
              <meshStandardMaterial color="#d9d9d4" roughness={0.6} />
            </mesh>
            {/* Net roof, back, and sides */}
            <mesh position={[0, goal.heightM, midBackZ]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[PITCH_DIMENSIONS.goalWidthM, depth]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.22} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, goal.heightM / 2, goal.zBack]} rotation={[0, sign > 0 ? Math.PI : 0, 0]}>
              <planeGeometry args={[PITCH_DIMENSIONS.goalWidthM, goal.heightM]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.22} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[goal.leftPostX, goal.heightM / 2, midBackZ]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[depth, goal.heightM]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.18} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[goal.rightPostX, goal.heightM / 2, midBackZ]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[depth, goal.heightM]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.18} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
