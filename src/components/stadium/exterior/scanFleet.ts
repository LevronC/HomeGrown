import * as T from "three";
import { vehicleLengths } from "./vehicles";

// Tyre centres measured from the two scans after scaling to the sedan slots.
// Rear, then front. Track is the lateral distance from centre to one tyre.
export const scanAxles = {
  wagon: [
    { z: -1.199672, radius: 0.313647, track: 0.74 },
    { z: 1.544706, radius: 0.313647, track: 0.74 },
  ],
  cabrio: [
    { z: -1.352175, radius: 0.323252, track: 0.752 },
    { z: 1.41709, radius: 0.326537, track: 0.768 },
  ],
} as const;

type Kind = keyof typeof scanAxles;

// Material IDs consumed by vehicleMaterial. Both source cars share a single
// paint colour per instance and retain their own glass, trim and optics.
const finishes: Record<string, number> = {
  body_paint: 0,
  window_glass: 1,
  wheels_tires: 2,
  "Quartz Grey leather": 2,
  "Cashmere leather": 2,
  "Machined forged alloy": 3,
  "Silver forged alloy": 3,
  "Satin aluminum": 3,
  "Caliper silver": 3,
  "Cast silver brake caliper": 3,
  Anthracite: 4,
  "Gloss black trim": 4,
  interior_maple: 4,
  interior_walnut: 4,
  "Polished Avantgarde chrome": 5,
  "Polished chrome": 5,
  "Mirror reflective glass": 5,
  "Clear reverse optics": 5,
  interior_screen: 6,
  "Iron rotor": 6,
  "Seatbelt release": 6,
  "White enamel": 7,
  "Warm white showroom enamel": 7,
  "Bi-Xenon convex glass": 9,
  "Red lamp reflector optics": 10,
  "Amber optics": 11,
  "Amber turn optics": 11,
  "Smoked reverse band": 11,
  taillight: 10,
  headlight: 13,
};

function rotates(name: string, kind: Kind, p: T.Vector3) {
  if (Math.abs(p.x) < 0.61) return false;
  const { z, radius } = scanAxles[kind][p.z < 0 ? 0 : 1];
  const r = Math.hypot(p.y - radius, p.z - z);
  // Some materials are shared with the body. Only include the bright rim,
  // hub fasteners and tyre treads. The arches and calipers stay stationary.
  if (name === "Anthracite")
    return r < 0.1 || (kind === "cabrio" && Math.abs(r - radius) < 0.019);
  if (kind === "wagon" ? name === "Satin aluminum" : name === "Polished chrome")
    return r < 0.25;
  return (
    name === "wheels_tires" ||
    name.endsWith("forged alloy") ||
    name === "Iron rotor"
  );
}

export function scanFleetGeometry(
  source: T.Group,
  kind: Kind,
): T.BufferGeometry {
  source.updateWorldMatrix(true, true);
  const bounds = new T.Box3().setFromObject(source, true);
  const origin = bounds.getCenter(new T.Vector3());
  origin.y = bounds.min.y;
  const scale = vehicleLengths.sedan / (bounds.max.z - bounds.min.z);
  const positions: number[] = [],
    normals: number[] = [],
    surfaces: number[] = [];
  const indices: number[] = [];
  const normal = new T.Vector3(),
    centre = new T.Vector3();

  source.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const geo = mesh.geometry as T.BufferGeometry;
    const name = mesh.material.name as string;
    const cover = name.includes("lamp_cover");
    const attribute = geo.getAttribute("position");
    const point = Array.from({ length: attribute.count }, (_, i) =>
      new T.Vector3()
        .fromBufferAttribute(attribute, i)
        .applyMatrix4(mesh.matrixWorld)
        .sub(origin)
        .multiplyScalar(scale),
    );
    const normalMatrix = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const moving = point.map((p) => rotates(name, kind, p));
    const vertex = new Map<number, number>();
    const index = geo.index;
    const count = index?.count ?? attribute.count;
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      const rolling = moving[a] && moving[b] && moving[c];
      let finish = finishes[name] ?? 4;
      if (cover) {
        // The instanced shader is opaque. Put the lamps and amber tips on
        // the outer lenses so the indicators are visible from the street.
        centre
          .copy(point[a])
          .add(point[b])
          .add(point[c])
          .multiplyScalar(1 / 3);
        const front = centre.z > 0;
        const tip = Math.abs(centre.x) > (front ? 0.74 : 0.69);
        finish = tip ? 11 : front ? 9 : 10;
      } else if (name === "taillight" && point[a].y > 0.91) finish = 12;

      // Share vertices within a finish, split them where the lens changes
      // material. Interpolating the IDs would light the wrong triangle.
      for (const id of [a, b, c]) {
        const key = id * 32 + finish * 2 + Number(rolling);
        let dest = vertex.get(key);
        if (dest === undefined) {
          dest = positions.length / 3;
          vertex.set(key, dest);
          const p = point[id];
          positions.push(p.x, p.y, p.z);
          normal
            .fromBufferAttribute(geo.getAttribute("normal"), id)
            .applyNormalMatrix(normalMatrix);
          normals.push(normal.x, normal.y, normal.z);
          const axle = scanAxles[kind][p.z < 0 ? 0 : 1];
          const sill = kind === "wagon" ? 0.844 : 0.909;
          surfaces.push(
            finish,
            rolling ? axle.z : 0,
            finish === 1 ? sill : axle.radius,
          );
        }
        indices.push(dest);
      }
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("surface", new T.Float32BufferAttribute(surfaces, 3));
  return geometry;
}
