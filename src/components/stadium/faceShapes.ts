import { lipRow, lipCorner } from "./mouth";
import * as T from "three";

// Relative offsets in millimetres. A shape also carries the change in
// surface normals, so highlights follow the jaw, brow and cheek muscles.
export function facialShapes(surface: T.BufferGeometry) {
  const p = surface.getAttribute("position");
  const uv = surface.getAttribute("uv");
  const n = surface.getAttribute("normal");
  const bands = surface.getAttribute("lipBand");
  const shapes = [
    "rest",
    "cheek",
    "lid",
    "brow",
    "jaw",
    "open",
    "press",
    "cornerLift",
  ] as const;
  const positions = shapes.map(() => new Float32Array(p.count * 3));
  const scratch = new T.BufferGeometry();
  scratch.setIndex(surface.index);
  for (let i = 0; i < p.count; i++) {
    const x = uv.getX(i) * 360 - 182,
      row = (1 - uv.getY(i)) * 450;
    const side = x < 0 ? -1 : 1,
      w = Math.abs(x);
    const front = T.MathUtils.smoothstep(p.getZ(i), 0.009, 0.05);
    if (!front) continue;
    const eyeY = x < 0 ? 148.5 : 151;
    const zone = (cx: number, cy: number, rx: number, ry: number) =>
      Math.exp(-(((w - cx) / rx) ** 2 + ((row - cy) / ry) ** 2));
    const cheek = zone(39, 177, 21, 19);
    const corner = zone(27, 209, 13, 11);
    const mouth = zone(0, 211, 38, 17);
    const eye = zone(31, eyeY, 14, 7);
    const jaw = T.MathUtils.smoothstep(row, 205, 233);
    const seam = bands.getX(i);
    const upper = seam > 0 || (!seam && row < lipRow);
    const arc = 1 - T.MathUtils.smoothstep(w, 8, lipCorner);
    const lip = arc * zone(0, lipRow, 47, upper ? 10 : 13);
    const fold = zone(18 + 0.49 * (row - 184), 193, 3.9, 15);
    const cheekPad = zone(42, 188, 18, 19);
    const bias = x < 0 ? 1.055 : 0.945;
    const brow = zone(22, eyeY - 15, 16, 9);
    const set = (j: number, dx: number, dy: number, dz: number) => {
      const mm = front * 0.001;
      positions[j][3 * i] = dx * mm;
      positions[j][3 * i + 1] = dy * mm;
      positions[j][3 * i + 2] = dz * mm;
    };
    set(
      0,
      -side * 3.2 * corner,
      -3.85 * corner * bias + 2.25 * jaw,
      -0.96 * mouth + 1.3 * corner,
    );
    set(
      1,
      side * (0.86 * cheek + 0.48 * cheekPad + 1.14 * corner),
      bias *
        (2.55 * cheek +
          1.48 * cheekPad +
          4.05 * corner +
          1.7 * zone(32, 158, 15, 7)),
      1.95 * cheek + 1.45 * cheekPad - 0.87 * fold - 1.34 * corner,
    );
    set(2, 0, -1.3 * zone(31, eyeY - 5, 14, 5), 1.65 * eye);
    set(3, -side * 0.92 * brow, -2 * brow, 1.25 * brow + 0.7 * eye);
    // Small rotation around the jaw hinge near the ears. Breathing
    // separates the lower lip without lifting the upper one into a grin.
    const hinge = Math.max(0, 1000 * p.getZ(i) + 8);
    const loose = upper ? 0 : Math.max(lip, jaw);
    set(
      4,
      -side * 0.52 * corner,
      -0.041 * hinge * loose,
      -0.041 * (row - 168) * loose - 1.2 * cheekPad,
    );
    set(
      5,
      side * 0.42 * corner,
      (upper ? 3.5 : -5.9) * lip - 1.3 * jaw,
      -(upper ? 2.45 : 2.08) * lip - 0.82 * jaw,
    );
    // Compression changes the lip volume without opening the seam.
    set(
      6,
      0,
      -0.2 * (lipRow - row) * zone(0, lipRow, 21, 8),
      -1.25 * mouth + 0.78 * zone(46, 207, 12, 17),
    );
    // Raise the leading corner with the cheek pad. The lip edges stay paired.
    set(
      7,
      0.84 * corner,
      side * (2.8 * corner + 1.25 * cheekPad + 0.62 * cheek),
      side * (1.12 * cheekPad - 0.52 * fold),
    );
  }
  surface.morphTargetsRelative = true;
  surface.morphAttributes.position = positions.map((offset, j) => {
    const attr = new T.BufferAttribute(offset, 3);
    attr.name = shapes[j];
    return attr;
  });
  const work = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
  scratch.setAttribute("position", work);
  surface.morphAttributes.normal = positions.map((offset) => {
    for (let k = 0; k < offset.length; k++)
      work.array[k] = p.array[k] + offset[k];
    scratch.computeVertexNormals();
    const normals = scratch.getAttribute("normal");
    const delta = new Float32Array(offset.length);
    for (let k = 0; k < offset.length; k++)
      delta[k] = normals.array[k] - n.array[k];
    return new T.BufferAttribute(delta, 3);
  });
  scratch.dispose();
}
