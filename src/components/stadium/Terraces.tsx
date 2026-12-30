"use client";
import * as T from "three";
import { makeArrivals } from "./exterior/arrivals";
import { makeTrees } from "./exterior/trees";
import { makeBuildings } from "./exterior/buildings";
import { makeStreets } from "./exterior/streets";
import { Traffic } from "./exterior/traffic";
import { Landscape } from "./exterior/Landscape";
import { Suspense, useEffect, useMemo, useRef, useLayoutEffect } from "react";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { useFrame, useLoader } from "@react-three/fiber";
import { loadScan } from "./exterior/scans";

// Repeated structural members share one instanced draw, including railings and stairs.
class Batch {
  matrices: T.Matrix4[] = [];
  colors: T.Color[] = [];
  add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz));
    m.scale(new T.Vector3(w, h, d));
    m.setPosition(x, y, z);
    this.matrices.push(m);
    this.colors.push(new T.Color(color));
  }
  mesh(lit = true, geometry: T.BufferGeometry = new T.BoxGeometry()) {
    const panels = new T.InstancedMesh(
      geometry,
      lit
        ? new T.MeshStandardMaterial({ roughness: 0.79 })
        : new T.MeshBasicMaterial({ toneMapped: false }),
      this.colors.length,
    );
    this.matrices.forEach((m, i) => {
      panels.setMatrixAt(i, m);
      panels.setColorAt(i, this.colors[i]);
    });
    return panels;
  }
}
function construct() {
  const steel = "#486267",
    ivory = "#ccdbd3",
    pine = "#064c38",
    black = "#081912";
  const b = new Batch(),
    lamps = new Batch();
  for (const s of [-1, 1]) {
    // End bleachers with six blocks, entry aisles and steel barriers.
    for (let r = 0; r < 9; r++) {
      const y = 2.65 + r * 0.6,
        z = s * (61 + r * 1.08);
      b.add(0, y - 0.34, z, 76, 0.68, 1.1, r % 2 ? "#126646" : pine);
      for (let a = -36; a <= 36; a += 12) {
        b.add(a, y + 0.04, z, 1.32, 0.1, 1.08, "#859590");
        b.add(a, y - 0.13, z - s * 0.29, 1.32, 0.36, 0.53, "#859590");
        b.add(a + 0.62, y + 0.54, z, 0.048, 1.12, 0.048, steel);
        b.add(a + 0.62, y + 1.07, z, 0.06, 0.06, 1.25, ivory, -s * 0.51);
      }
    }
    b.add(0, 7.87, s * 70.3, 76, 1, 1, steel);
    for (let x = -36; x <= 36; x += 6) {
      b.add(x, 10.26, s * 70, 0.19, 5.5, 0.19, steel);
      b.add(x, 11.47, s * 66, 0.13, 0.13, 9, ivory, -s * 0.23);
      b.add(x, 12.55, s * 66, 0.18, 0.16, 9, steel);
      lamps.add(x, 12.32, s * 62, 4.5, 0.11, 0.24, "#fbffdf");
    }
    b.add(0, 12.85, s * 66, 78, 0.33, 10, "#204139");
    b.add(0, 12.71, s * 61, 78, 0.51, 0.16, pine);
    // Side gates, player entrances and covered benches outside the touchline.
    for (const z of [-38, -14, 14, 38]) {
      b.add(s * 40.7, 1.77, z, 3.1, 3.55, 4.25, steel);
      b.add(s * 39.1, 1.63, z, 0.16, 3.25, 3.86, black);
      lamps.add(s * 39, 3.2, z, 0.15, 0.1, 3.92, "#ffe7ae");
      for (const off of [-1, 1])
        b.add(s * 38.23, 0.6, z + off * 2, 1.8, 1.2, 0.1, pine);
    }
    for (const z of [-7, 7]) {
      b.add(s * 35.9, 1.18, z, 0.12, 2.3, 9, steel);
      b.add(s * 35.21, 2.28, z, 1.59, 0.14, 9, pine, 0, 0, s * 0.14);
      for (let i = -4; i <= 4; i++) {
        b.add(s * 35.25, 0.53, z + i, 0.7, 0.16, 0.8, ivory);
        b.add(s * 35.55, 0.91, z + i, 0.16, 0.85, 0.8, pine);
      }
    }
    for (const x of [-34, 34]) {
      b.add(x, 0.8, s * 52.5, 0.042, 1.6, 0.042, ivory);
      b.add(x + 0.28, 1.42, s * 52.5, 0.54, 0.36, 0.03, "#f0d250");
    }
    if (s === 1) continue;
    for (let z = -42; z <= 42; z += 12) {
      b.add(-55, 9.5, z, 0.17, 5.5, 0.17, steel);
      b.add(-49.7, 10.5, z, 12, 0.16, 0.16, steel, 0, 0, 0.17);
      for (let j = 0; j < 6; j++)
        b.add(
          -44.55 - j * 1.87,
          11.36 - j * 0.085,
          z,
          2.12,
          0.095,
          0.095,
          ivory,
          0,
          0,
          (j % 2 ? 1 : -1) * 0.55,
        );
      lamps.add(-43.1, 11.23, z, 0.2, 0.13, 7.4, "#f7ffef");
    }
  }
  return [b.mesh(), lamps.mesh(false)];
}
export function Terraces({ story = false }: { story?: boolean }) {
  const section = useRef<T.Group>(null);
  const lighting = useRef<T.InstancedMesh>(null);
  const [structure, lamps] = useMemo(() => construct(), []);
  useEffect(
    () => () => {
      for (const obj of [structure, lamps]) {
        obj.geometry.dispose();
        obj.material.dispose();
        obj.dispose();
      }
    },
    [structure, lamps],
  );
  useFrame(() => {
    if (section.current && story)
      section.current.scale.y = T.MathUtils.smoothstep(
        getScrollState().globe,
        0.963,
        1,
      );
    if (lighting.current)
      lighting.current.visible =
        document.documentElement.dataset.match === "night";
  });
  return (
    <group ref={section}>
      <primitive object={structure} />
      <primitive ref={lighting} object={lamps} />
    </group>
  );
}

function concourse(night: boolean) {
  const paving = new Batch(),
    windows = new Batch(),
    roofs = new Batch();
  const lit = night ? "#ffe1a6" : "#e5e8d9";
  for (const s of [-1, 1]) {
    for (let z = -65; z <= 65; z += 13) {
      paving.add(s * 63.5, 2.45, z, 0.14, 4.9, 0.14, "#364143");
      windows.add(s * 63.5, 4.93, z, 0.71, 0.27, 0.71, lit);
      paving.add(s * 63.5, 5.13, z, 0.87, 0.16, 0.87, "#1d282c");
      if (z % 26 === 0) {
        // A narrow counter leaves standing room on both sides for the
        // volunteer and visitors. The tent frame sits outside their paths.
        const x = s * 61.9,
          center = z + 4;
        const canvas = z === 0 ? "#e6dfc7" : "#126649";
        const valance = z === 0 ? "#cfc8ad" : "#134433";
        roofs.add(x, 3.05, center, 3.17, 1.15, 3.17, canvas, 0, Math.PI / 4);
        for (const end of [-1, 1]) {
          for (const dir of [-1, 1]) {
            const u = x + end * 2,
              v = center + dir * 2;
            paving.add(u, 1.24, v, 0.057, 2.48, 0.057, "#b1b9b8");
            paving.add(u, 0.12, v, 0.26, 0.24, 0.26, "#444944");
            paving.add(
              u,
              2.03,
              v,
              0.64,
              0.046,
              0.05,
              "#abb1af",
              0,
              0,
              -end * 0.81,
            );
            paving.add(u, 2.03, v, 0.05, 0.046, 0.64, "#abb1af", dir * 0.81);
            paving.add(
              x + end * 1.08,
              0.38,
              center + dir * 0.25,
              0.045,
              0.76,
              0.046,
              "#505b59",
            );
          }
          paving.add(x, 2.36, center + end * 2.2, 4.43, 0.26, 0.055, valance);
          paving.add(x + end * 2.2, 2.36, center, 0.055, 0.26, 4.4, valance);
          paving.add(
            x + end * 2.23,
            2.264,
            center,
            0.016,
            0.025,
            4.42,
            "#d9c58b",
          );
        }
        paving.add(x, 0.78, center, 2.53, 0.081, 0.74, "#e3d6b6");
        paving.add(x, 0.413, center + 0.34, 2.52, 0.697, 0.031, "#0c513c");
        for (let j = 0; j < 3; j++) {
          const px = x + (j - 1) * 0.87;
          // Folded supporter shirts and a small angled check-in terminal.
          if (j === 1) {
            paving.add(px, 0.89, center, 0.065, 0.16, 0.06, "#252c31");
            paving.add(px, 1.02, center, 0.33, 0.198, 0.024, "#23272c", -0.36);
          } else {
            for (let layer = 0; layer < 4; layer++)
              paving.add(
                px,
                0.842 + layer * 0.044,
                center,
                0.369,
                0.043,
                0.296,
                layer % 3 === 0 ? "#196348" : "#dedacb",
                0,
                0.04 * Math.sin(layer * 4 + j),
              );
          }
        }
        windows.add(x, 2.41, center, 1.21, 0.06, 0.096, lit);
      }
    }
  }
  // Break the long west roof into standing-seam metal panels.
  for (let z = -50; z <= 50; z += 2)
    paving.add(
      -50.5,
      12.46,
      z,
      14.95,
      0.058,
      0.064,
      night ? "#948f82" : "#959c95",
      0,
      0,
      -0.08,
    );
  for (const x of [-56.8, -44.2])
    paving.add(x, 12.49 - (x + 50.5) * 0.08, 0, 0.38, 0.074, 102, "#175744");
  return [
    paving.mesh(),
    windows.mesh(false),
    roofs.mesh(true, new T.ConeGeometry(1, 1, 4)),
  ];
}

// Load the reflection probe only for visitors exploring the streets.
function Reflections({
  streets,
  buildings,
}: {
  streets: ReturnType<typeof makeStreets>;
  buildings: ReturnType<typeof makeBuildings>;
}) {
  const [source, finish] = useLoader(T.TextureLoader, [
    "/surfaces/reflection.webp",
    "/surfaces/facade-detail.webp",
  ]);
  const detail = useMemo(() => {
    const map = finish.clone();
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }, [finish]);
  const texture = useMemo(() => {
    const map = source.clone();
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.needsUpdate = true;
    return map;
  }, [source]);
  useEffect(
    () => () => {
      texture.dispose();
      detail.dispose();
    },
    [texture, detail],
  );
  useLayoutEffect(() => {
    streets.setReflection(texture);
    buildings.setReflection(texture);
    buildings.setDetail(detail);
    return () => {
      streets.setReflection(null);
      buildings.setReflection(null);
      buildings.setDetail(null);
    };
  }, [texture, detail, streets, buildings]);
  return null;
}
export function City({
  night,
  reduced,
  exterior,
}: {
  night: boolean;
  reduced: boolean;
  exterior: boolean;
}) {
  const guests = useMemo(() => makeArrivals(night), [night]);
  const meshes = useMemo(() => concourse(night), [night]);
  const trees = useMemo(() => makeTrees(night), [night]);
  const buildings = useMemo(() => makeBuildings(night), [night]);
  const streets = useMemo(() => makeStreets(night), [night]);
  const traffic = useMemo(() => new Traffic(), []);
  const active = useRef<typeof streets | null>(null);
  const roadside = useRef<T.Group>(null);
  // The pitch and Quick View don't need any scan files. A slow or failed
  // download leaves the matching lightweight models and simulation in place.
  useEffect(() => {
    if (!exterior) return;
    let live = true;
    const remove: (() => void)[] = [];
    for (const district of [streets, guests]) {
      Promise.all(district.scans.map(loadScan))
        .then((models) => {
          if (live) remove.push(district.install(models));
        })
        .catch((error) => console.warn("Street detail unavailable", error));
    }
    return () => {
      live = false;
      for (const clean of remove) clean();
    };
  }, [exterior, streets, guests]);
  useEffect(
    () => () => {
      guests.dispose();
      trees.dispose();
      buildings.dispose();
      streets.dispose();
      meshes.forEach((obj) => {
        obj.geometry.dispose();
        obj.material.dispose();
        obj.dispose();
      });
    },
    [guests, meshes, buildings, streets, trees],
  );
  useFrame(({ camera, clock }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime;
    trees.update(t);
    // The field walls occlude the entire road network at player height.
    // Retain the simulation state across lighting changes and suspend hidden work.
    if (!roadside.current) return;
    roadside.current.visible =
      exterior ||
      camera.position.y > 4 ||
      Math.abs(camera.position.x) > 56 ||
      Math.abs(camera.position.z) > 72;
    if (!roadside.current.visible) return;
    guests.update(t, camera);
    if (!reduced) traffic.update(Math.min(0.1, dt));
    if (active.current !== streets || !reduced) {
      streets.update(traffic);
      active.current = streets;
    }
    streets.frame(camera);
  });
  return (
    <>
      <Suspense fallback={null}>
        <Landscape night={night} exterior={exterior} />
      </Suspense>
      {exterior && (
        <Suspense fallback={null}>
          <Reflections streets={streets} buildings={buildings} />
        </Suspense>
      )}
      <primitive object={trees.group} />
      <primitive object={buildings.group} />
      <group ref={roadside}>
        <primitive object={streets.group} />
        <primitive object={guests.group} />
      </group>
      {meshes.map((m) => (
        <primitive object={m} key={m.uuid} />
      ))}
    </>
  );
}
