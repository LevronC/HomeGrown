"use client";

import { ballY, stance } from "@/lib/pitch/touch";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getScrollState } from "@/lib/scroll/scrollStore";
import {
  resolveLiveShot,
  liveBallProgress,
  walkToHomeEnd,
} from "@/lib/stadium/liveShot";
import { MOMENTS_BY_ID } from "@/content/firstHalf";

import { usePlayer } from "./athlete";
import { warmup, resetRun } from "./warmup";
const white = "#fff";
export function kitPrint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = white;
  ctx.textAlign = "center";
  ctx.font = "bold 62px sans-serif";
  ctx.fillText("CHEPTOYEK", 256, 82, 470);
  ctx.font = "900 392px sans-serif";
  ctx.fillText("27", 256, 449, 445);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function Number27() {
  const root = useRef<THREE.Group>(null);
  const print = useMemo(() => kitPrint(), []);
  const rig = usePlayer(print);
  const walking = useRef(false);
  useFrame(({ clock, size }, delta) => {
    if (!root.current) return;
    const scroll = getScrollState();
    const shot = resolveLiveShot(size.width / size.height);
    const salute = shot.shotId === "home-end" || shot.shotId === "full-time";
    const close = salute || shot.shotId === "team-news";
    const live = shot.moveId && !shot.replay;
    root.current.visible = Boolean(
      close ||
      live ||
      shot.shotId === "first-half" ||
      shot.shotId === "second-half",
    );
    const tracking =
      shot.shotId === "second-half" && size.width / size.height >= 1.35;
    const startWalk = tracking && !walking.current;
    walking.current = tracking;
    if (!root.current.visible) return;
    const kickoffBall = root.current.getObjectByName("kickoff-ball");
    if (kickoffBall)
      kickoffBall.visible =
        shot.shotId === "team-news" || shot.shotId === "first-half";
    const t = clock.elapsedTime;
    const player =
      live && shot.moveId ? MOMENTS_BY_ID[shot.moveId].move[2] : null;
    const progress = liveBallProgress(scroll.play[shot.shotId] ?? 0);
    const swing = player
      ? Math.exp(
          -(
            ((progress - 2 / (MOMENTS_BY_ID[shot.moveId!].move.length - 1)) /
              0.055) **
            2
          ),
        )
      : 0;
    const x = tracking
      ? startWalk
        ? walkToHomeEnd(scroll)
        : THREE.MathUtils.damp(
            root.current.position.x,
            walkToHomeEnd(scroll),
            14,
            Math.min(delta, 0.05),
          )
      : (player?.x ?? (salute ? -23 : 0));
    if (shot.shotId !== "team-news") resetRun();
    const run = warmup();
    // Step wider in the touchline view so the right shin clears the centre mark.
    const clearance = stance.x + 0.18;
    const phase = tracking ? (-(x + 15) * Math.PI) / 0.7 : run.phase;
    root.current.position.set(
      x - run.distance + (kickoffBall?.visible ? stance.z : 0),
      0.012,
      player ? player.z + 0.45 : run.z + (kickoffBall?.visible ? clearance : 0),
    );
    root.current.rotation.y =
      close || tracking || kickoffBall?.visible ? Math.PI / 2 : 0.25;
    rig.pose(t, phase, tracking ? 0.34 : run.speed * 0.68, swing, salute);
    if (kickoffBall) {
      kickoffBall.position.set(
        clearance - run.speed * (0.26 + 0.15 * Math.cos(phase)),
        ballY - 0.012 + 0.04 * run.speed * Math.abs(Math.sin(phase)),
        -stance.z - run.speed * 0.18 * Math.cos(phase),
      );
      kickoffBall.rotation.x = run.distance / 0.112;
    }
  });
  return (
    <group ref={root} name="cheptoyek-27" visible={false}>
      <Football />
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={0.002}
        scale={[0.42, 0.23, 1]}
      >
        <circleGeometry args={[1, 28]} />
        <meshBasicMaterial
          transparent
          opacity={0.32}
          color="#04180d"
          depthWrite={false}
        />
      </mesh>
      <primitive object={rig.body} />
    </group>
  );
}

export function Football() {
  return (
    <group name="kickoff-ball">
      <mesh castShadow>
        <icosahedronGeometry args={[0.112, 2]} />
        <meshStandardMaterial color="#f9f5e8" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const angle = i * 2.4;
        const y = (i + 0.5) / 6 - 1;
        const r = Math.sqrt(1 - y * y);
        const direction = new THREE.Vector3(
          Math.cos(angle) * r,
          y,
          Math.sin(angle) * r,
        );
        return (
          <mesh
            key={i}
            position={direction.clone().multiplyScalar(0.11)}
            quaternion={new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0, 0, 1),
              direction,
            )}
          >
            <circleGeometry args={[0.029, 5]} />
            <meshStandardMaterial color="#132522" />
          </mesh>
        );
      })}
    </group>
  );
}
