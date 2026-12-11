"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { PAPER_HEX, paperAt } from "@/lib/stadium/paper";
import { DUSK_SUN_POSITION, KICKOFF_SUN_POSITION } from "@/lib/stadium/presets";

const HEMI_ARGS: [string, string, number] = ["#ffffff", "#d8d2c7", 0.62];
const SHADOW_MAP_SIZE: [number, number] = [1024, 1024];

/** Floodlight towers (StandsAndLights), lamp heads at 29.6 m. */
const TOWERS: ReadonlyArray<[number, number]> = [
  [-48, -62],
  [48, -62],
  [-48, 62],
  [48, 62],
];

const PAPER = new THREE.Color(PAPER_HEX);
const SUN_DAY = new THREE.Color("#fff5e4");
const SUN_DUSK = new THREE.Color("#ffb07a");
const SKY_DAY = new THREE.Color("#ffffff");
const SKY_DUSK = new THREE.Color("#c9bccc");
const GROUND_DAY = new THREE.Color("#d8d2c7");
const GROUND_DUSK = new THREE.Color("#8d8379");
const LAMP = new THREE.Color("#fff1d8");
const scratch = new THREE.Color();

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Dusk progress: 0 through the match, 1 at full time (the full-time section's entry scrubs it). */
export function duskProgress(enterFullTime: number): number {
  return smooth(0, 1, enterFullTime);
}

/**
 * Each tower's lamps warm up in turn as dusk falls, the way metal-halide floodlights come up over
 * a few seconds; here the scroll drives it. 0 = off, 1 = full.
 */
export function towerLevel(dusk: number, tower: number): number {
  const start = 0.3 + tower * 0.09;
  return smooth(start, start + 0.38, dusk);
}

/**
 * Match lighting (world space): daylight with the kickoff sun, turning to dusk at full time. The sun
 * drops and warms, the sky light dims, the paper around the stadium dims with it, and the lamp faces
 * glow as `Floodlights` come up. There is no bloom pass.
 */
export function MatchLighting({ forcedDusk = null, castShadow }: { forcedDusk?: number | null; castShadow: boolean }) {
  const { scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const last = useRef(-1);
  const sunPos = useMemo(() => new THREE.Vector3(), []);
  const day = useMemo(() => new THREE.Vector3(...KICKOFF_SUN_POSITION), []);
  const dusk = useMemo(() => new THREE.Vector3(...DUSK_SUN_POSITION), []);
  useFrame(() => {
    const d = forcedDusk ?? duskProgress(getScrollState().enter["full-time"] ?? 0);
    if (Math.abs(d - last.current) < 1e-4) return;
    last.current = d;
    // Read by scripts/check-match-transitions.mjs (dusk and floodlight levels on screen).
    (window as unknown as { __matchLight?: unknown }).__matchLight = { dusk: d, towers: TOWERS.map((_, i) => towerLevel(d, i)) };

    if (sun.current) {
      sunPos.copy(day).lerp(dusk, d);
      sun.current.position.copy(sunPos);
      sun.current.intensity = THREE.MathUtils.lerp(1.32, 0.3, d);
      sun.current.color.copy(SUN_DAY).lerp(SUN_DUSK, d);
    }
    if (hemi.current) {
      hemi.current.intensity = THREE.MathUtils.lerp(0.62, 0.24, d);
      hemi.current.color.copy(SKY_DAY).lerp(SKY_DUSK, d);
      hemi.current.groundColor.copy(GROUND_DAY).lerp(GROUND_DUSK, d);
    }

    // Background, fog and the paper plinth dim together so the horizon keeps no seam.
    // Same sRGB mix as the page's --paper (DuskPaper), so canvas and page agree at every step.
    scratch.set(paperAt(d));
    if (scene.background instanceof THREE.Color) scene.background.copy(scratch);
    if (scene.fog) scene.fog.color.copy(scratch);
    const plinth = scene.getObjectByName("plinth") as THREE.Mesh | undefined;
    const pm = plinth?.material as THREE.MeshBasicMaterial | undefined;
    if (pm) pm.color.setRGB(scratch.r / PAPER.r, scratch.g / PAPER.g, scratch.b / PAPER.b);

    // Lamp faces glow as their tower comes up (emissive, tone mapped; still no bloom).
    const heads = scene.getObjectByName("flood-heads") as THREE.Mesh | undefined;
    const hm = heads?.material as THREE.MeshStandardMaterial | undefined;
    if (hm) {
      const level = TOWERS.reduce((a, _, i) => a + towerLevel(d, i), 0) / TOWERS.length;
      hm.emissive.copy(LAMP);
      hm.emissiveIntensity = level * 1.6;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={HEMI_ARGS} />
      <directionalLight
        ref={sun}
        position={KICKOFF_SUN_POSITION}
        intensity={1.32}
        color="#fff5e4"
        castShadow={castShadow}
        shadow-mapSize={SHADOW_MAP_SIZE}
        shadow-radius={3}
        shadow-camera-near={10}
        shadow-camera-far={300}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
        shadow-bias={-0.0004}
      />
    </>
  );
}

/**
 * The four floodlights as real spot lights on the pitch (inside the stadium's rotated group, at the
 * tower heads). Always mounted at intensity 0, so turning them on never recompiles a shader.
 */
export function Floodlights({ forcedDusk = null }: { forcedDusk?: number | null }) {
  const spots = useRef<(THREE.SpotLight | null)[]>([]);
  // Each tower aims at a point between the centre spot and its own corner of the pitch.
  const targets = useMemo(
    () =>
      TOWERS.map(([x, z]) => {
        const o = new THREE.Object3D();
        o.position.set(x * 0.12, 0, z * 0.18);
        return o;
      }),
    []
  );
  useFrame(() => {
    const d = forcedDusk ?? duskProgress(getScrollState().enter["full-time"] ?? 0);
    spots.current.forEach((s, i) => {
      if (s) s.intensity = towerLevel(d, i) * 9000;
    });
  });
  return (
    <group name="floodlight-beams">
      {TOWERS.map(([x, z], i) => (
        <group key={`${x},${z}`}>
          <primitive object={targets[i]} />
          <spotLight
            ref={(el) => {
              spots.current[i] = el;
            }}
            position={[x, 29.6, z]}
            target={targets[i]}
            color="#fff4e0"
            intensity={0}
            angle={0.62}
            penumbra={0.75}
            decay={2}
            distance={0}
          />
        </group>
      ))}
    </group>
  );
}
