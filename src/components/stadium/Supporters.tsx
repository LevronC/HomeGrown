"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getScrollState } from "@/lib/scroll/scrollStore";

const COLS = 168;
const ROWS = 12;
const CELL = 4; // texels per card cell (3 card + 1 gap)
const STETSON: [number, number, number] = [9, 85, 64];
const WHITE: [number, number, number] = [246, 244, 238];

/**
 * Card colour at (col, row): the home end's display, a pattern only (no letters, no figures).
 * Broad green and white diagonal bands with a white chevron at halfway.
 */
export function supporterCard(col: number, row: number): "green" | "white" {
  const c = col - COLS / 2;
  const chevron = Math.abs(Math.abs(c) - (ROWS - 1 - row) * 1.6) < 2.2 && Math.abs(c) < 26;
  if (chevron) return "white";
  const band = Math.floor((col + row * 1.5) / 14) % 2;
  return band === 0 ? "green" : "white";
}

/** Reveal threshold per card: front rows first, with a little jitter, like cards going up. */
function revealAt(col: number, row: number): number {
  const jitter = ((Math.sin(col * 12.9898 + row * 78.233) * 43758.5453) % 1 + 1) % 1;
  return Math.min(0.92, (row / ROWS) * 0.62 + jitter * 0.22 + 0.04);
}

function createCardTexture(): THREE.DataTexture {
  const w = COLS * CELL;
  const h = ROWS * CELL;
  const data = new Uint8Array(w * h * 4);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const base = supporterCard(col, row) === "green" ? STETSON : WHITE;
      // Cards are held a little unevenly: a small per-card shade change reads as a crowd.
      const shade = 0.9 + (((col * 7 + row * 13) % 11) / 10) * 0.1;
      const alpha = Math.round((1 - revealAt(col, row)) * 255);
      for (let y = 0; y < CELL - 1; y++) {
        for (let x = 0; x < CELL - 1; x++) {
          // Texture rows run bottom to top; row 0 is the front (lowest) row of the stand.
          const i = (((row * CELL + y) * w) + col * CELL + x) * 4;
          data[i] = Math.round(base[0] * shade);
          data[i + 1] = Math.round(base[1] * shade);
          data[i + 2] = Math.round(base[2] * shade);
          data[i + 3] = alpha;
        }
      }
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Supporters in the home (west) stand as a card display in Stetson green and white. It goes up row by
 * row as the home-end section scrolls in and stays up to the final whistle. Cards are discarded
 * with alpha testing against each card's reveal threshold, so the mesh is opaque and never sorts.
 * Geometry follows the stand's tier steps (StandsAndLights: west tiers at 2.6 m by 1.4 m).
 */
export function Supporters({ lowDetail = false, forcedOn = false }: { lowDetail?: boolean; forcedOn?: boolean }) {
  const texture = useMemo(() => createCardTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const mesh = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const tiers = lowDetail ? 3 : 5;
    // Front-top corners of the tiers lie on one line; the cards sit 0.35 m above it.
    const front = new THREE.Vector3(-41.1, 2.3 + 0.35, 0);
    const back = new THREE.Vector3(-41.1 - 2.6 * tiers, 2.3 + 1.4 * tiers + 0.35, 0);
    const half = 48;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array([
      front.x, front.y, half, // front row, south end
      front.x, front.y, -half, // front row, north end
      back.x, back.y, half,
      back.x, back.y, -half,
    ]);
    // u runs along the stand (south to north as seen from the pitch), v from the front row up.
    const uv = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    g.computeVertexNormals();
    return g;
  }, [lowDetail]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const m = material.current;
    if (!m || !mesh.current) return;
    const s = getScrollState();
    const k = forcedOn ? 1 : Math.max(s.enter["home-end"] ?? 0, s.enter["stoppage-time"] ?? 0, s.enter["full-time"] ?? 0);
    mesh.current.visible = k > 0.001;
    // Visible where the card's alpha (1 - its reveal threshold) exceeds the test value.
    m.alphaTest = Math.max(0.004, 1 - k);
  });

  return (
    <mesh ref={mesh} name="supporters" geometry={geometry} visible={false}>
      {/* A little of the cards' own colour as emission keeps the white white under the roof's shadow. */}
      <meshStandardMaterial ref={material} map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.42} alphaTest={1} roughness={0.95} metalness={0} side={THREE.DoubleSide} />
    </mesh>
  );
}
