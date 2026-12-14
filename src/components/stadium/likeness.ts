import { lipRow, lipCorner, mouthInterior, rollLipEdges } from "./mouth";
import {
  facialMotion,
  faceUniforms,
  skinFinish,
  colourFace,
} from "./expression";
import * as T from "three";
import { facialShapes } from "./faceShapes";

// Cross sections measured on Levi's 4:5 portrait in a 360 × 450 coordinate
// system. Depth is estimated from the runner's original head and neck.
const profile = [
  // row, half-width, front, back (mm)
  [43, 1, 0, 0],
  [47, 23, 35, -43],
  [54, 39, 54, -68],
  [64, 51, 70, -84],
  [78, 61, 80, -95],
  [98, 68, 86, -102],
  [115, 68, 88, -106],
  [133, 65, 89, -105],
  [148, 64, 81, -102],
  [163, 64, 83, -95],
  [183, 63, 81, -81],
  [198, 61, 80, -66],
  [211, 56, 81, -45],
  [225, 47, 77, -22],
  [239, 35, 75, 10],
  [249, 23, 74, 30],
  [256, 9, 65, 46],
  [258, 0, 56, 56],
];
function shape(row: number) {
  const i = Math.max(0, profile.findIndex((v) => v[0] >= row) - 1);
  const a = profile[i],
    b = profile[i + 1];
  const t = (row - a[0]) / (b[0] - a[0]);
  // Interpolate tangents across rows so the temples and jaw have no hard bands.
  const prev = profile[Math.max(0, i - 1)],
    next = profile[Math.min(i + 2, profile.length - 1)];
  return a.map((v, j) => {
    const m0 = ((b[j] - prev[j]) / (b[0] - prev[0])) * (b[0] - a[0]);
    const m1 = ((next[j] - v) / (next[0] - a[0])) * (b[0] - a[0]);
    return (
      T.MathUtils.lerp(v, b[j], t * t * (3 - 2 * t)) +
      t * (1 - t) * ((1 - t) * m0 - t * m1)
    );
  });
}
function bump(x: number, y: number, w: number, h: number) {
  return Math.exp(-((x * x) / (w * w) + (y * y) / (h * h)));
}
export function headGeometry() {
  const vertices: number[] = [],
    coords: number[] = [],
    faces: number[] = [];
  const count = 144;
  const lipBands: number[] = [];
  const opening = new Map<number, number>();
  for (let row = 43; row <= 258; row++) {
    const [, width, front, back] = shape(row);
    for (let j = 0; j <= count; j++) {
      const angle = (j / count - 0.5) * Math.PI * 2;
      const c = Math.cos(angle),
        x = width * Math.sin(angle),
        w = Math.abs(x);
      let z = (front + back) * 0.5 + (front - back) * 0.5 * c;
      if (c > 0) {
        const features =
          12 * bump(x, row - 160, 10, 29) +
          15 * bump(x, row - 179, 15, 10) +
          10 * bump(w - 15, row - 181, 7, 7) +
          8.4 * bump(w - 39, row - 172, 19, 17) +
          2.7 * bump(w - 44, row - 190, 14, 17) -
          1.4 * bump(w - 50, row - 209, 14, 16) -
          3.25 * bump(w - 31, row - 150, 18, 10) +
          3.85 * bump(w - 31, row - (x < 0 ? 149 : 151), 10, 5.9) +
          5 * bump(x, row - 208, 30, 19) +
          4.9 * bump(x, row - 206, 22, 4.9) +
          1.45 * bump(w - 6, row - 204, 3.8, 5.4) +
          4.8 * bump(x, row - 216.5, 21, 6.1) -
          1.45 * bump(x, row - 211, 21, 2.7) -
          1.24 * bump(x, row - 227, 18, 5.5) -
          3.4 * bump(w - 28, row - 210, 6, 9) +
          5 * bump(x, row - 242, 24, 10);
        z += features * T.MathUtils.smoothstep(c, 0, 0.55);
      }
      const nose =
        c > 0
          ? 0.165 *
            (1 - T.MathUtils.smoothstep(w, 15, 34)) *
            bump(0, row - 178, 1, 19)
          : 0;
      vertices.push(
        x * (1 - nose) * 0.00109,
        1.814 -
          (row - 43) * 0.00108 +
          (c > 0
            ? 0.00057 * bump(w - 7, row - lipRow, 5, 7) +
              0.0036 * bump(w - 26, row - lipRow, 12, 12)
            : 0),
        z * 0.001,
      );
      coords.push((182 + x) / 360, 1 - row / 450);
      lipBands.push(0);
    }
  }
  // Split only the smile line. The same vertex is shared at both corners.
  for (let j = 0; j <= count; j++) {
    const id = (lipRow - 43) * (count + 1) + j;
    if (
      vertices[id * 3 + 2] < 0.04 ||
      Math.abs(coords[id * 2] * 360 - 182) >= lipCorner - 0.001
    )
      continue;
    opening.set(id, lipBands.length);
    lipBands[id] = 1;
    lipBands.push(-1);
    vertices.push(...vertices.slice(id * 3, id * 3 + 3));
    coords.push(coords[id * 2], coords[id * 2 + 1]);
  }
  for (let row = 44; row <= 258; row++) {
    for (let j = 1; j <= count; j++) {
      const a = (row - 43) * (count + 1) + j;
      const left = a - count - 2;
      const upperLeft = opening.get(left) ?? left;
      const upperRight = opening.get(left + 1) ?? left + 1;
      faces.push(upperLeft, a - 1, a, upperLeft, a, upperRight);
    }
  }
  rollLipEdges(opening, vertices, coords, lipBands, faces);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("lipBand", new T.Float32BufferAttribute(lipBands, 1));
  geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}
// Continuous cap from the forehead over both temples to the nape. The
// silhouette uses the same cross sections as the skull, including at the back.
function cropGeometry() {
  const vertices: number[] = [],
    faces: number[] = [],
    colors: number[] = [];
  const around = 196,
    rows = 90;
  for (let r = 0; r <= rows; r++)
    for (let j = 0; j <= around; j++) {
      const a = (j / around - 0.5) * Math.PI * 2;
      const u = Math.abs(a),
        smooth = T.MathUtils.smoothstep;
      const edge =
        75 +
        4 * smooth(u, 0.18, 0.86) +
        40 * smooth(u, 0.8, 1.14) +
        19 * smooth(u, 1.08, 1.34) +
        53 * smooth(u, 1.56, 1.96) +
        20 * smooth(u, 1.93, 2.85) +
        0.34 * Math.sin(53 * a) +
        0.21 * Math.cos(88 * a);
      const row = 43 + ((edge - 43) * r) / rows;
      const [, w, f, b] = shape(row);
      const phase = Math.sin((j % around) * 12.47 + r * 47.87) * 7887.24;
      const curl = phase - Math.floor(phase);
      const thickness =
        (0.004 + 0.002 * curl) * (1 - 0.86 * smooth(r / rows, 0.925, 1));
      const top = smooth(row, 43, 72);
      vertices.push(
        (0.00109 * w + thickness * top) * Math.sin(a),
        1.814 - (row - 43) * 0.00108 - thickness * (top - 1),
        (f + b) * 0.0005 + ((f - b) * 0.0005 + thickness * top) * Math.cos(a),
      );
      const fade =
        smooth(r / rows, 0.91, 1) * (0.09 + 0.62 * smooth(u, 0.82, 2.1));
      const shade = 0.003 + curl * 0.008;
      colors.push(
        shade + 0.17 * fade,
        shade * 0.81 + 0.06 * fade,
        shade * 0.77 + 0.032 * fade,
      );
      const k = r * (around + 1) + j;
      if (r && j)
        faces.push(k - around - 2, k - 1, k, k - around - 2, k, k - around - 1);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

// Recessed bowl, antihelix, outer fold and a rounded lower lobe.
function pinna(side: number) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const rings = [
    [0, 1, 0.42],
    [0.23, 1.4, 0.5],
    [0.46, 4.9, 0.83],
    [0.57, 5.5, 0.96],
    [0.71, 3.2, 0.71],
    [0.84, 6.8, 1.08],
    [0.95, 5.7, 0.96],
    [1, 2, 0.83],
    [0.9, -2, 0.71],
    [0, -6, 0.56],
  ];
  for (const [i, [radius, depth, tone]] of rings.entries()) {
    for (let j = 0; j <= 48; j++) {
      const a = (j * Math.PI) / 24;
      const h = Math.sin(a) * radius;
      const width = (14.5 + 2.2 * h) * Math.cos(a) * radius;
      const lobe = bump(width - 1, h + 0.68, 8, 0.26);
      const tragus = bump(width - 6, h + 0.13, 3, 0.21);
      const ridge =
        bump(width + 3, h - 0.29, 3.4, 0.49) +
        bump(width - 1, h - 0.46, 5, 0.16);
      const outer =
        depth + 0.11 * h * width + 3 * lobe + 4 * tragus + 2.9 * ridge;
      positions.push(
        side * (72 + outer * 0.82 - width * 0.56 + 2 * h) * 0.001,
        1.683 + h * 0.025,
        (-4 + width * 0.82 + outer * 0.56 - 4 * h) * 0.001,
      );
      const tint = tone + 0.35 * ridge + 0.19 * lobe + 0.1 * tragus;
      colors.push(0.218 * tint, 0.064 * tint, 0.033 * tint);
      const k = i * 49 + j;
      if (i && j) indices.push(k - 50, k - 1, k, k - 50, k, k - 49);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function fitLikeness(model: T.Object3D, body: T.SkinnedMesh) {
  const head = model.getObjectByName("Head")!;
  model.updateMatrixWorld(true);
  for (const name of ["Eyes", "Eyebrows"])
    model.getObjectByName(name)!.visible = false;
  // Trim the stock head on a private copy, retaining the weighted neck.
  const geo = body.geometry.clone(),
    pos = geo.attributes.position;
  // Taper the old jaw into a continuous neck under the replacement head.
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      x = pos.getX(i),
      z = pos.getZ(i);
    if (y <= 1.55 || y >= 1.63) continue;
    const r = Math.hypot(x, z + 0.029);
    const taper = T.MathUtils.smoothstep(y, 1.55, 1.58);
    const upper = T.MathUtils.smoothstep(y, 1.575, 1.621);
    const scale = T.MathUtils.lerp(
      1,
      Math.min(1, (0.061 - 0.022 * upper) / Math.max(0.001, r)),
      taper,
    );
    pos.setXYZ(i, x * scale, y, (z + 0.029) * scale - 0.029 + 0.016 * upper);
  }
  geo.computeVertexNormals();
  const triangles: number[] = [];
  for (let i = 0; i < (geo.index?.count ?? pos.count); i += 3) {
    const ids = [0, 1, 2].map((j) => geo.index?.getX(i + j) ?? i + j);
    if (ids.every((id) => pos.getY(id) > 1.616)) continue;
    triangles.push(...ids);
  }
  geo.setIndex(triangles);
  body.geometry = geo;
  const group = new T.Group();
  group.name = "Levi";
  group.applyMatrix4(head.matrixWorld.clone().invert());
  head.add(group);
  const skull = new T.Group();
  group.add(skull);
  skull.position.set(0, 1.675, -0.014);
  skull.rotation.x = -0.194;
  const features = new T.Group();
  features.position.y = -1.68;
  skull.add(features);
  const photo = new T.TextureLoader().load("/capture/levi-portrait.png");
  photo.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({
    map: photo,
    roughness: 0.76,
    side: T.DoubleSide,
  });
  const expression = facialMotion();
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, expression.uniforms);
    s.vertexShader =
      "attribute float lipBand;\n" +
      faceUniforms +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrest=position;insideLip=max(0.,abs(lipBand)-1.);",
      );
    s.fragmentShader =
      faceUniforms +
      s.fragmentShader
        .replace("#include <map_fragment>", colourFace)
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n" + skinFinish,
        );
  };
  const surface = headGeometry();
  facialShapes(surface);
  const face = new T.Mesh(surface, material);
  const interior = mouthInterior();
  features.add(face, interior.root);
  const detail = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.98,
    side: T.DoubleSide,
  });
  const shapes = [cropGeometry(), pinna(-1), pinna(1)];
  shapes.forEach((shape) => features.add(new T.Mesh(shape, detail)));
  return {
    update(...args: Parameters<typeof expression.update>) {
      expression.update(...args);
      const { smile, cheek, blink, focus, breath, lift } = expression.uniforms;
      const weights = face.morphTargetInfluences!;
      weights[0] = 1 - smile.value;
      weights[1] = cheek.value;
      weights[2] = blink.value;
      weights[3] = focus.value;
      weights[4] = breath.value;
      weights[5] = expression.opening;
      interior.update(expression.opening, breath.value);
      weights[6] = focus.value * (1 - breath.value);
      weights[7] = expression.cornerLift;
      skull.rotation.z = 0.023 * expression.cornerLift + 0.009 * cheek.value;
      skull.rotation.y = expression.headTurn;
      skull.rotation.x =
        -0.222 +
        0.035 * focus.value -
        0.018 * cheek.value +
        0.006 * breath.value +
        0.017 * lift.value +
        0.008 * blink.value;
    },
    dispose() {
      geo.dispose();
      interior.dispose();
      photo.dispose();
      material.dispose();
      surface.dispose();
      shapes.forEach((shape) => shape.dispose());
      detail.dispose();
    },
  };
}
