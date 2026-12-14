import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Cross sections of a firm-ground boot in the runner's bind space.
// Each row describes the distance along the foot, centre, half width and vamp height.
const last = [
  [-0.157, 0.115, 0.009, 0.049],
  [-0.144, 0.115, 0.037, 0.092],
  [-0.116, 0.115, 0.047, 0.109],
  [-0.075, 0.116, 0.047, 0.111],
  [-0.043, 0.118, 0.046, 0.094],
  [-0.01, 0.122, 0.048, 0.078],
  [0.03, 0.129, 0.057, 0.068],
  [0.072, 0.134, 0.063, 0.058],
  [0.107, 0.136, 0.057, 0.051],
  [0.13, 0.137, 0.04, 0.04],
  [0.143, 0.138, 0.016, 0.032],
  [0.145, 0.138, 0.002, 0.023],
];
export function fitCleats(model: T.Object3D) {
  model.updateMatrixWorld(true);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.43,
    side: T.DoubleSide,
  });
  const boots: T.Mesh[] = [];
  for (const side of [-1, 1]) {
    const joint = model.getObjectByName(side < 0 ? "foot_r" : "foot_l")!;
    const pieces: T.BufferGeometry[] = [];
    const ink = "#101c21",
      lime = "#d2fe50",
      white = "#ffffec";
    function add(shape: T.BufferGeometry, color: string) {
      const geo = shape.index ? shape.toNonIndexed() : shape;
      const c = new T.Color(color),
        attr = new T.BufferAttribute(
          new Float32Array(geo.attributes.position.count * 3),
          3,
        );
      for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b);
      geo.setAttribute("color", attr);
      geo.deleteAttribute("uv");
      pieces.push(geo);
    }
    const points: number[] = [],
      indices: number[] = [];
    last.forEach(([z, x, w, h], i) => {
      const toe = Math.max(0, z - 0.084) * 0.19;
      const ring = [
        [-0.86, -0.004],
        [0.86, -0.004],
        [1, 0.014],
        [0.94, h * 0.54],
        [0.68, h * 0.86],
        [0, h],
        [-0.68, h * 0.86],
        [-0.94, h * 0.54],
        [-1, 0.014],
      ];
      ring.forEach(([u, v], j) => {
        points.push(side * (x + u * w), v + toe, z);
        if (i) {
          const a = (i - 1) * 9 + j,
            b = (i - 1) * 9 + ((j + 1) % 9);
          indices.push(a, b, a + 9, b, b + 9, a + 9);
        }
      });
    });
    const upper = new T.BufferGeometry();
    upper.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    upper.setIndex(indices);
    upper.computeVertexNormals();
    add(upper, ink);
    function line(coords: number[][], radius: number, color: string) {
      const path = new T.CatmullRomCurve3(
        coords.map(([x, y, z]) => new T.Vector3(x * side, y, z)),
      );
      add(new T.TubeGeometry(path, 12, radius, 6, false), color);
    }
    for (const flank of [-1, 1]) {
      line(
        last.map(([z, x, w]) => [
          x + flank * w * 0.95,
          0.006 + Math.max(0, z - 0.084) * 0.19,
          z,
        ]),
        0.005,
        lime,
      );
      line(
        [
          [0.115 + flank * 0.044, 0.066, -0.121],
          [0.119 + flank * 0.05, 0.028, -0.029],
          [0.134 + flank * 0.062, 0.034, 0.073],
        ],
        0.006,
        white,
      );
      for (const [z, x, w] of [
        [-0.126, 0.115, 0.027],
        [-0.082, 0.116, 0.031],
        [0.018, 0.127, 0.036],
        [0.058, 0.133, 0.042],
        [0.096, 0.136, 0.033],
      ]) {
        add(
          new T.CylinderGeometry(0.011, 0.007, 0.018, 7).translate(
            side * (x + w * flank),
            -0.011,
            z,
          ),
          lime,
        );
      }
    }
    for (let i = 0; i < 5; i++) {
      const z = -0.026 + i * 0.018,
        y = 0.09 - i * 0.0059,
        x = 0.12 + i * 0.003;
      line(
        [
          [x - 0.026, y - 0.009, z],
          [x, y, z + 0.003],
          [x + 0.026, y - 0.01, z + 0.006],
        ],
        0.0028,
        white,
      );
    }
    const geometry = mergeGeometries(pieces);
    geometry.applyMatrix4(joint.matrixWorld.clone().invert());
    const boot = new T.Mesh(geometry, material);
    boot.name = "Firm ground cleat";
    joint.add(boot);
    boots.push(boot);
    pieces.forEach((g) => g.dispose());
  }
  return () => {
    boots.forEach((b) => b.geometry.dispose());
    material.dispose();
  };
}
