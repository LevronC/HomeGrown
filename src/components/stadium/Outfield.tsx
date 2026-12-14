"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MOMENTS_BY_ID } from "@/content/firstHalf";
import { resolveLiveShot } from "@/lib/stadium/liveShot";

const positions = [
  [0, 48],
  [-23, 29],
  [-9, 32],
  [9, 32],
  [23, 29],
  [-14, 9],
  [14, 8],
  [0, 16],
  [-22, -9],
  [0, -16],
  [22, -9],
];
const players = 22;
const parts = 8;

// At broadcast distance a single instanced batch supplies both sides and the keepers.
export function Outfield() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const shades = useMemo(
    () =>
      [
        "#164c35",
        "#fdf8df",
        "#af6335",
        "#663d2a",
        "#15201d",
        "#e4bc55",
        "#8fc7e6",
      ].map((c) => new THREE.Color(c)),
    [],
  );
  useFrame(({ size, clock }) => {
    const team = mesh.current;
    if (!team) return;
    const shot = resolveLiveShot(size.width / size.height);
    const live =
      shot.moveId && !shot.replay ? MOMENTS_BY_ID[shot.moveId].move : null;
    team.visible = Boolean(
      live ||
      ["first-half", "second-half", "board", "stoppage-time"].includes(
        shot.shotId,
      ),
    );
    if (!team.visible) return;
    let n = 0;
    const time = clock.elapsedTime;
    for (let i = 0; i < players; i++) {
      const slot = i % 11;
      const home = i < 11;
      const node = home && live ? live[slot - 1] : null;
      if (home && (live ? slot === 3 : slot === 7)) continue;
      const [baseX, baseZ] = positions[slot];
      const phase = time * 0.85 + i * 1.6;
      const x = node
        ? node.x + 0.36
        : baseX * (home ? 1 : -1) + Math.sin(phase) * 1.6;
      const z = node
        ? node.z + 0.26
        : baseZ * (home ? 1 : -1) + Math.cos(phase * 0.73) * 1.8;
      const shirt = slot === 0 ? (home ? 5 : 6) : home ? 0 : 1;
      const stride = Math.sin(phase * 4) * (node ? 0.025 : 0.15);
      function part(
        dx: number,
        y: number,
        dz: number,
        w: number,
        h: number,
        d: number,
        color: number,
      ) {
        dummy.position.set(x + dx, y, z + dz);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        team!.setMatrixAt(n, dummy.matrix);
        team!.setColorAt(n++, shades[color]);
      }
      part(0, 1.33, 0, 0.57, 0.81, 0.36, shirt);
      part(0, 1.805, 0, 0.28, 0.34, 0.29, 2 + (i % 2));
      part(0, 0.92, 0, 0.5, 0.4, 0.35, home ? 1 : 0);
      for (const side of [-1, 1]) {
        part(side * 0.26, 1.29, side * stride, 0.135, 0.62, 0.16, 2 + (i % 2));
        part(side * 0.118, 0.45, -side * stride, 0.16, 0.89, 0.17, shirt);
      }
      part(0, 0.034, 0, 0.83, 0.015, 0.54, 4);
    }
    team.count = n;
    team.instanceMatrix.needsUpdate = true;
    if (team.instanceColor) team.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, players * parts]}
      frustumCulled={false}
      castShadow
    >
      <sphereGeometry args={[0.5, 8, 6]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}
