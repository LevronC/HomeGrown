import * as T from "three";

// Portrait landmarks in the same coordinates as the face. Two separate
// boundaries meet at rest, then roll apart to reveal a recessed dental arch.
export const lipRow = 211;
export const lipCorner = 28;
// Roll the lip borders inward so oblique views see the inside of the lips.
// The inner rings share the same expression weights as their outer edge.
export function rollLipEdges(
  opening: Map<number, number>,
  vertices: number[],
  coords: number[],
  bands: number[],
  faces: number[],
) {
  for (const sign of [-1, 1]) {
    const border = Array.from(sign > 0 ? opening.keys() : opening.values());
    let edge = border;
    for (const [ring, depth, rise] of [
      [2, 0.00135, 0.00024],
      [3, 0.0055, 0.00155],
    ]) {
      const inner: number[] = [];
      for (const [j, id] of edge.entries()) {
        const start = border[j];
        const next = bands.length;
        vertices.push(
          vertices[start * 3],
          vertices[start * 3 + 1] + sign * rise,
          vertices[start * 3 + 2] - depth,
        );
        coords.push(coords[start * 2], coords[start * 2 + 1]);
        bands.push(sign * ring);
        inner.push(next);
        if (j) {
          const a = edge[j - 1],
            b = inner[j - 1];
          if (sign > 0) faces.push(a, b, next, a, next, id);
          else faces.push(a, next, b, a, id, next);
        }
      }
      edge = inner;
    }
  }
}

const seamHeight = 1.814 - (lipRow - 43) * 0.00108;

// One indexed batch per arch. Each crown is a stack of rounded sections,
// measured in mm from the biting edge to the gum. The sides and backs are
// closed so a grazing view sees the actual silhouette of each tooth.
export function dentalArch(lower: boolean) {
  const points: number[] = [],
    shades: number[] = [],
    indices: number[] = [];
  const widths = lower
    ? [5.6, 6.1, 6.9, 7.2, 7.1]
    : [8.65, 6.85, 7.6, 7.2, 7.15];
  const radius = lower ? 23 : 25;
  const front = lower ? 77.4 : 81.15;
  const sides = 24;
  const sections = [
    // height fraction, width, depth, forward offset, ambient occlusion
    [0, 0.75, 0.21, -0.54, 0.73],
    [0.035, 0.92, 0.35, -0.25, 0.91],
    [0.12, 0.98, 0.55, -0.12, 1],
    [0.35, 1, 0.82, 0, 1],
    [0.63, 0.985, 0.99, -0.05, 0.9],
    [0.88, 0.88, 1, -0.52, 0.69],
    [1, 0.72, 0.88, -1.18, 0.39],
  ];
  for (const side of [-1, 1]) {
    let start = 0;
    widths.forEach((span, index) => {
      // Slight differences in paired crowns, in mm, keep the centre contact intact.
      const skew = side * [0.08, -0.13, 0.09, -0.08, 0.04][index];
      span += skew;
      const rake = side * [0.12, -0.28, 0.31, 0.16, -0.14][index];
      const angle = (start + span * 0.5) / radius;
      start += span;
      const height = lower ? 8.4 : index === 0 ? 10.8 : 9.9;
      const edge = lower
        ? -2.47
        : -2.36 +
          [0, 0.74, 0.18, 0.62, 0.76][index] +
          side * [0.11, -0.17, 0.23, 0.13, -0.09][index];
      const depth = index < 2 ? 5.2 : 6.6;
      const base = points.length / 3;
      const power = (v: number) =>
        Math.sign(v) * Math.pow(Math.abs(v), index < 2 ? 0.54 : 0.73);
      for (const [ring, [h, w, d, offset, light]] of sections.entries()) {
        for (let j = 0; j < sides; j++) {
          const phi = (j * Math.PI * 2) / sides;
          const u = power(Math.sin(phi)),
            v = power(Math.cos(phi));
          const localX = span * 0.502 * w * u;
          const localZ =
            offset +
            rake * (0.38 + u) -
            (depth * d * (1 - v)) / 2 -
            0.51 * u * u -
            2.3 * h * h;
          const cusp =
            index === 2
              ? 1.24 * Math.abs(u - 0.12)
              : (0.44 + 0.21 * u) * u * u +
                rake * u +
                0.055 * Math.cos(8 * u + index + side);
          const y =
            edge + (lower ? -1 : 1) * (height * h + cusp * (1 - h) ** 3);
          const radial = radius + localZ;
          const x =
            side * (radial * Math.sin(angle) + localX * Math.cos(angle));
          const z =
            front -
            radius +
            radial * Math.cos(angle) -
            localX * Math.sin(angle);
          points.push(x * 0.001, seamHeight + y * 0.001, z * 0.001);
          const shade =
            light *
            (0.38 + 0.62 * Math.max(0, v)) *
            (1 - 0.098 * index) *
            (1 + skew * 0.24 - 0.075 * (1 - h) ** 3 * Math.cos(u * 8 + side)) *
            (lower ? 0.36 : 1);
          shades.push(
            shade * (0.82 + 0.02 * h),
            shade * (0.768 - 0.084 * h),
            shade * (0.734 - 0.16 * h - 0.025 * Math.min(index, 2)),
          );
          if (ring > 0) {
            const a = base + ring * sides + j,
              b = base + ring * sides + ((j + 1) % sides);
            indices.push(a - sides, b - sides, b, a - sides, b, a);
          }
        }
      }
      const last = base + (sections.length - 1) * sides;
      for (let j = 1; j < sides - 1; j++)
        indices.push(
          base,
          base + j + 1,
          base + j,
          last,
          last + j,
          last + j + 1,
        );
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function mouthInterior() {
  const root = new T.Group();
  root.name = "Mouth interior";
  const enamel = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    side: T.DoubleSide,
  });
  // The inner lips shade the cervical edge and the recesses toward the corners.
  enamel.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 crown;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncrown=position;",
      );
    s.fragmentShader =
      "varying vec3 crown;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 float rootShade=smoothstep(.001,.006,crown.y-${seamHeight});
 float recess=smoothstep(.011,.026,abs(crown.x));
 float grazing=1.-smoothstep(.02,.62,abs(dot(normalize(vNormal),normalize(vViewPosition))));
 diffuseColor.rgb*= (1.-.57*rootShade)*(1.-.66*recess)*(1.-.52*grazing);
 `,
      );
  };
  const upper = new T.Mesh(dentalArch(false), enamel);
  const lower = new T.Mesh(dentalArch(true), enamel);
  upper.name = "Upper teeth";
  lower.name = "Lower teeth";
  const throat = new T.Mesh(
    new T.SphereGeometry(1, 24, 14),
    new T.MeshBasicMaterial({ color: "#260d10" }),
  );
  throat.position.set(0, seamHeight, 0.047);
  throat.scale.set(0.041, 0.019, 0.023);
  const jaw = new T.Group();
  jaw.position.set(0, seamHeight + 0.046, -0.008);
  lower.position.copy(jaw.position).multiplyScalar(-1);
  jaw.add(lower);
  root.add(throat, upper, jaw);
  return {
    root,
    update(opening: number, breath: number) {
      jaw.rotation.x = 0.041 * breath + 0.022 * opening;
      const exposure = T.MathUtils.smoothstep(opening + 0.09 * breath, 0, 1);
      enamel.color.setRGB(
        0.04 + 0.79 * exposure,
        0.03 + 0.77 * exposure,
        0.026 + 0.78 * exposure,
      );
      root.visible = opening + breath > 0.001;
    },
    dispose() {
      upper.geometry.dispose();
      lower.geometry.dispose();
      enamel.dispose();
      throat.geometry.dispose();
      throat.material.dispose();
    },
  };
}
