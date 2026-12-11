"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GROUND, photoPalette } from "@/lib/stadium/handover";
import { getScrollState } from "@/lib/scroll/scrollStore";

const PLINTH_PLANE_ARGS: [number, number] = [480, 480];
const SHADOW_PLANE_ARGS: [number, number] = [320, 320];

const FLOODLIGHT_TOWERS: ReadonlyArray<[number, number]> = [
  [-48, -62],
  [48, -62],
  [-48, 62],
  [48, 62],
];

const ROOF_RIB_Z = [-42, -28, -14, 0, 14, 28, 42];
const paletteScratch = new THREE.Color();

function boxAt(
  size: [number, number, number],
  pos: [number, number, number],
  euler: [number, number, number] = [0, 0, 0]
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(...size).toNonIndexed();
  if (g.hasAttribute("uv")) g.deleteAttribute("uv");
  const mat = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler)),
    new THREE.Vector3(1, 1, 1)
  );
  g.applyMatrix4(mat);
  return g;
}

function cylAt(
  rTop: number,
  rBot: number,
  height: number,
  segs: number,
  pos: [number, number, number],
  euler: [number, number, number] = [0, 0, 0]
): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rTop, rBot, height, segs).toNonIndexed();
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

/**
 * Generates a radial ground texture that smoothly dissolves from a warm
 * architectural plinth (#e4dfd6) under the stadium footprint into exact
 * #ece8e0 paper color by r = 155 m, leaving zero horizon seam in any preset.
 */
function createRadialPaperPlinthTexture(): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const inner = GROUND.inner; // #e4dfd6
  const outer = GROUND.outer; // #ece8e0 (matches canvas background)

  const planeHalfM = 240; // plane is 480 x 480 m
  const innerR = GROUND.innerRadiusM;
  const outerR = GROUND.outerRadiusM;

  for (let y = 0; y < size; y++) {
    const ny = ((y + 0.5) / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const distM = Math.hypot(nx * planeHalfM, ny * planeHalfM);
      const t = Math.max(0, Math.min(1, (distM - innerR) / (outerR - innerR)));
      const s = t * t * t * (t * (t * 6 - 15) + 10);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(inner[0] + (outer[0] - inner[0]) * s);
      data[idx + 1] = Math.round(inner[1] + (outer[1] - inner[1]) * s);
      data[idx + 2] = Math.round(inner[2] + (outer[2] - inner[2]) * s);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function StandsAndLights({ lowDetail = false }: { lowDetail?: boolean }) {
  const plinthTexture = useMemo(() => createRadialPaperPlinthTexture(), []);

  const {
    concreteWarmGeo,
    concretePaperGeo,
    whiteTrimGeo,
    greenPrimaryGeo,
    greenSecondaryGeo,
    darkInkGeo,
    mastsGeo,
    floodArmsGeo,
    floodHeadsGeo,
    roofGeo,
    boardWhiteGeo,
    boardGreenGeo,
  } = useMemo(() => {
    const westTiers = lowDetail ? [0, 1, 2] : [0, 1, 2, 3, 4];
    const eastTiers = lowDetail ? [0, 1] : [0, 1, 2, 3];

    const warmParts: THREE.BufferGeometry[] = [];
    const paperParts: THREE.BufferGeometry[] = [];
    const whiteParts: THREE.BufferGeometry[] = [];
    const green1Parts: THREE.BufferGeometry[] = [];
    const green2Parts: THREE.BufferGeometry[] = [];
    const darkParts: THREE.BufferGeometry[] = [];
    const mastParts: THREE.BufferGeometry[] = [];
    const floodArmParts: THREE.BufferGeometry[] = [];
    const floodHeadParts: THREE.BufferGeometry[] = [];
    const roofParts: THREE.BufferGeometry[] = [];
    const boardWhiteParts: THREE.BufferGeometry[] = [];
    const boardGreenParts: THREE.BufferGeometry[] = [];

    // West main stand (offset -42, 0, 0)
    const wx = -42;
    warmParts.push(boxAt([1.2, 2.0, 102], [wx + 2, 1.0, 0]));
    whiteParts.push(boxAt([1.3, 0.14, 102], [wx + 2, 2.05, 0]));

    for (const tier of westTiers) {
      const target = tier % 2 === 0 ? green1Parts : green2Parts;
      target.push(boxAt([2.8, 1.4, 100], [wx - tier * 2.6 - 0.5, 1.6 + tier * 1.4, 0]));
      if (!lowDetail) {
        warmParts.push(boxAt([0.12, 0.06, 100], [wx - tier * 2.6 + 0.86, 2.31 + tier * 1.4, 0]));
      }
    }

    paperParts.push(boxAt([1.2, 11, 100], [wx - 14.2, 5.5, 0]));
    // Roof is its own stage so the seat tiers read from above before it covers them.
    roofParts.push(boxAt([15, 0.45, 102], [wx - 8.5, 12.2, 0], [0, 0, -0.08]));
    green1Parts.push(boxAt([0.25, 0.45, 102], [wx - 1.05, 11.6, 0]));

    if (!lowDetail) {
      for (const rz of ROOF_RIB_Z) {
        roofParts.push(boxAt([14.4, 0.28, 0.25], [wx - 8.5, 11.88, rz], [0, 0, -0.08]));
      }
      for (const mz of [-7.5, 0, 7.5]) {
        warmParts.push(boxAt([0.14, 1.55, 0.24], [wx - 12.2 + 2.66, 10.8, mz]));
      }
    }

    // West press box
    paperParts.push(boxAt([5.2, 3.2, 26], [wx - 12.2, 10.6, 0]));
    darkParts.push(boxAt([0.12, 1.5, 22], [wx - 12.2 + 2.62, 10.8, 0]));

    // East stand (offset +42, 0, 0)
    const ex = 42;
    warmParts.push(boxAt([1.2, 1.8, 96], [ex - 2, 0.9, 0]));
    whiteParts.push(boxAt([1.3, 0.14, 96], [ex - 2, 1.85, 0]));

    for (const tier of eastTiers) {
      const target = tier % 2 === 0 ? green1Parts : green2Parts;
      target.push(boxAt([2.8, 1.35, 94], [ex + tier * 2.6 + 0.5, 1.4 + tier * 1.35, 0]));
      if (!lowDetail) {
        warmParts.push(boxAt([0.12, 0.06, 94], [ex + tier * 2.6 - 0.86, 2.08 + tier * 1.35, 0]));
      }
    }
    paperParts.push(boxAt([1.2, 8.0, 94], [ex + 11.6, 4.0, 0]));

    // Pitch-side boards on both touchlines (plain Stetson green and white, no logos), 2.6 m beyond
    // the touchline, leaning back slightly; a paper walkway runs from the boards to each stand.
    for (const side of [-1, 1]) {
      const bx = side * 36.6;
      const lean: [number, number, number] = [0, 0, side * 0.17];
      for (let i = 0; i < 17; i++) {
        const bz = -49.3 + i * 6.16;
        const target = i % 2 === 0 ? boardGreenParts : boardWhiteParts;
        target.push(boxAt([0.12, 0.9, 5.96], [bx, 0.45, bz], lean));
      }
      paperParts.push(boxAt([2.6, 0.04, 104], [side * 38.4, 0.02, 0]));
    }

    // North & South simple ends
    for (const zPos of [-60, 60]) {
      paperParts.push(boxAt([76, 2.5, 1.4], [0, 1.25, zPos]));
      green1Parts.push(boxAt([76, 0.22, 1.5], [0, 2.58, zPos]));
    }

    // Four floodlight towers
    for (const [tx, tz] of FLOODLIGHT_TOWERS) {
      const yaw = Math.atan2(-tx, -tz);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
      const pTower = new THREE.Vector3(tx, 0, tz);

      const addInTower = (geo: THREE.BufferGeometry, localPos: [number, number, number]) => {
        const worldPos = new THREE.Vector3(...localPos).applyQuaternion(q).add(pTower);
        const m = new THREE.Matrix4().compose(worldPos, q, new THREE.Vector3(1, 1, 1));
        geo.applyMatrix4(m);
        return geo;
      };

      const mast = new THREE.CylinderGeometry(0.38, 0.55, 30, 8).toNonIndexed();
      mast.deleteAttribute("uv");
      mastParts.push(addInTower(mast, [0, 15, 0]));

      const arm = new THREE.BoxGeometry(4.6, 0.4, 0.5).toNonIndexed();
      arm.deleteAttribute("uv");
      floodArmParts.push(addInTower(arm, [0, 29.8, 0]));

      const head = new THREE.BoxGeometry(4.2, 1.7, 0.35).toNonIndexed();
      head.deleteAttribute("uv");
      head.rotateX(0.45);
      floodHeadParts.push(addInTower(head, [0, 29.6, 0.45]));
    }

    // Fallback unused cylAt import check avoided by using cylAt on masts directly? Keep clean:
    void cylAt;

    return {
      concreteWarmGeo: mergeBatch(warmParts),
      concretePaperGeo: mergeBatch(paperParts),
      whiteTrimGeo: mergeBatch(whiteParts),
      greenPrimaryGeo: mergeBatch(green1Parts),
      greenSecondaryGeo: mergeBatch(green2Parts),
      darkInkGeo: mergeBatch(darkParts),
      mastsGeo: mergeBatch(mastParts),
      floodArmsGeo: mergeBatch(floodArmParts),
      floodHeadsGeo: mergeBatch(floodHeadParts),
      roofGeo: mergeBatch(roofParts),
      boardWhiteGeo: mergeBatch(boardWhiteParts),
      boardGreenGeo: mergeBatch(boardGreenParts),
    };
  }, [lowDetail]);

  const warmMat = useRef<THREE.MeshStandardMaterial>(null);
  const paperMat = useRef<THREE.MeshStandardMaterial>(null);
  const green1Mat = useRef<THREE.MeshStandardMaterial>(null);
  const green2Mat = useRef<THREE.MeshStandardMaterial>(null);
  const roofMat = useRef<THREE.MeshStandardMaterial>(null);
  const modelWarm = useMemo(() => new THREE.Color("#ece7de"), []);
  const modelPaper = useMemo(() => new THREE.Color("#f5f1ec"), []);
  const modelGreen1 = useMemo(() => new THREE.Color("#095540"), []);
  const modelGreen2 = useMemo(() => new THREE.Color("#0b5e47"), []);
  const modelRoof = useMemo(() => new THREE.Color("#f8f6f2"), []);
  // Sampled from the 2025-10-30 NAIP crop: concrete bleachers and a darker tread.
  const photoWarm = useMemo(() => new THREE.Color("#b7bdb4"), []);
  const photoPaper = useMemo(() => new THREE.Color("#d5d8d0"), []);
  const photoGreen1 = useMemo(() => new THREE.Color("#c5c9be"), []);
  const photoGreen2 = useMemo(() => new THREE.Color("#8f968c"), []);
  const photoRoof = useMemo(() => new THREE.Color("#e4e6df"), []);
  useFrame(() => {
    const k = photoPalette(getScrollState().globe);
    const paint = (
      mat: THREE.MeshStandardMaterial | null,
      model: THREE.Color,
      photo: THREE.Color,
    ) => {
      if (!mat) return;
      paletteScratch.copy(model).lerp(photo, k);
      mat.color.copy(paletteScratch);
      const graded = k === 0;
      if (mat.toneMapped !== graded) {
        mat.toneMapped = graded;
        mat.needsUpdate = true;
      }
    };
    paint(warmMat.current, modelWarm, photoWarm);
    paint(paperMat.current, modelPaper, photoPaper);
    paint(green1Mat.current, modelGreen1, photoGreen1);
    paint(green2Mat.current, modelGreen2, photoGreen2);
    paint(roofMat.current, modelRoof, photoRoof);
  });

  // Handover stages (lib/stadium/handover.ts) drive the named groups; every material is opaque.
  return (
    <group name="stadium-structure">
      <group name="ground">
        {/* Paper plinth fading into exact #ece8e0 background (zero horizon edge). No fog,
            so it matches the globe's ground blend pixel for pixel at the handover. */}
        <mesh name="plinth" rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
          <planeGeometry args={PLINTH_PLANE_ARGS} />
          <meshBasicMaterial map={plinthTexture} toneMapped={false} fog={false} />
        </mesh>

        {/* Shadow catcher: renders cast shadows only (not stadium geometry). */}
        {!lowDetail && (
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.045, 0]}
            receiveShadow
            userData={{ shadowCatcher: true }}
          >
            <planeGeometry args={SHADOW_PLANE_ARGS} />
            <shadowMaterial transparent opacity={0.18} color="#2c2a24" />
          </mesh>
        )}
      </group>

      {/* Stands, press box and end walls (extrude up from the ground) */}
      <group name="stands">
        <mesh geometry={concreteWarmGeo} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <meshStandardMaterial ref={warmMat} color="#ece7de" roughness={0.92} metalness={0} />
        </mesh>
        <mesh geometry={concretePaperGeo} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <meshStandardMaterial ref={paperMat} color="#f5f1ec" roughness={0.92} metalness={0} />
        </mesh>
        <mesh geometry={whiteTrimGeo} castShadow={!lowDetail}>
          <meshStandardMaterial color="#f8f6f2" roughness={0.9} metalness={0} />
        </mesh>
        <mesh geometry={greenPrimaryGeo} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <meshStandardMaterial ref={green1Mat} color="#095540" roughness={0.92} metalness={0} />
        </mesh>
        <mesh geometry={greenSecondaryGeo} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <meshStandardMaterial ref={green2Mat} color="#0b5e47" roughness={0.92} metalness={0} />
        </mesh>
        {/* Pitch-side boards: lit panels, as real ones are. A little self-light keeps the white
            panels white in the stand's shadow; they still take the sun and shadows on top. */}
        <mesh name="pitch-boards-white" geometry={boardWhiteGeo} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <meshStandardMaterial color="#f8f7f3" emissive="#f8f7f3" emissiveIntensity={0.85} roughness={0.9} metalness={0} />
        </mesh>
        <mesh name="pitch-boards-green" geometry={boardGreenGeo} castShadow={!lowDetail} receiveShadow={!lowDetail}>
          <meshStandardMaterial color="#095540" emissive="#095540" emissiveIntensity={0.45} roughness={0.9} metalness={0} />
        </mesh>
        <mesh geometry={darkInkGeo}>
          <meshStandardMaterial color="#1b201d" roughness={0.7} metalness={0} />
        </mesh>
      </group>

      {/* West roof, after the seat tiers so the steps are what you see from above. */}
      <group name="stand-roof">
        <mesh geometry={roofGeo}>
          <meshStandardMaterial ref={roofMat} color="#f8f6f2" roughness={0.9} metalness={0} />
        </mesh>
      </group>

      {/* Four floodlight towers (rise last) */}
      <group name="floodlights">
        <mesh geometry={mastsGeo} castShadow={!lowDetail}>
          <meshStandardMaterial color="#e6e2da" roughness={0.78} metalness={0.12} />
        </mesh>
        <mesh geometry={floodArmsGeo}>
          <meshStandardMaterial color="#f5f1ec" roughness={0.92} metalness={0} />
        </mesh>
        <mesh name="flood-heads" geometry={floodHeadsGeo}>
          <meshStandardMaterial color="#1b201d" roughness={0.7} metalness={0} emissive="#000000" />
        </mesh>
      </group>
    </group>
  );
}
