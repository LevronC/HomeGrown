import {
  BufferGeometry,
  DoubleSide,
  ShaderMaterial,
  type Texture,
  Float32BufferAttribute,
  MathUtils,
} from "three";

export const vehicleTypes = ["sedan", "suv", "pickup", "hatch"] as const;
export type VehicleType = (typeof vehicleTypes)[number];
export const vehicleLengths: Record<VehicleType, number> = {
  sedan: 4.68,
  suv: 4.84,
  pickup: 5.58,
  hatch: 4.1,
};
export const vehicleLights = {
  sedan: { x: 0.62, y: 0.71 },
  suv: { x: 0.67, y: 0.83 },
  pickup: { x: 0.74, y: 0.95 },
  hatch: { x: 0.6, y: 0.7 },
};

// All dimensions in metres, with the front towards +Z. Window rake and axle
// overhangs set the proportions independently of wheelbase and vehicle height.
export const profiles = {
  sedan: {
    width: 1.83,
    height: 1.455,
    belt: 0.912,
    wheel: 0.328,
    overhang: [1.02, 0.96],
    cabin: [-1.81, 1.22],
    rake: [0.88, 0.93],
  },
  suv: {
    width: 1.94,
    height: 1.76,
    belt: 1.11,
    wheel: 0.37,
    overhang: [1.07, 0.92],
    cabin: [-2.08, 1.18],
    rake: [0.39, 0.84],
  },
  pickup: {
    width: 2.04,
    height: 1.92,
    belt: 1.23,
    wheel: 0.397,
    overhang: [1.22, 0.97],
    cabin: [-1.0, 1.35],
    rake: [0.15, 0.74],
  },
  hatch: {
    width: 1.75,
    height: 1.5,
    belt: 0.91,
    wheel: 0.31,
    overhang: [0.74, 0.82],
    cabin: [-1.72, 1.14],
    rake: [0.36, 0.91],
  },
};

type Point = [x: number, y: number, z: number];
const { sin, cos, PI, abs } = Math;
const { lerp, clamp } = MathUtils;
// Surface codes packed alongside the wheel centres so the entire mesh can
// render in one pass. Each panel shares vertices within its smooth surface.
const paint = 0,
  glass = 1,
  rubber = 2,
  alloy = 3,
  black = 4,
  chrome = 5,
  shade = 6,
  plate = 7,
  grille = 8;
const headlight = 9,
  tail = 10,
  signal = 11,
  stop = 12,
  daylight = 13;
const samples = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);
const both = [-1, 1];

export function vehicleGeometry(kind: VehicleType, detailed = true) {
  const { width, height, belt, wheel, overhang, cabin, rake } = profiles[kind];
  const W = width / 2,
    L = vehicleLengths[kind] / 2;
  const [rear, front] = cabin,
    roofStart = rear + rake[0],
    roofEnd = front - rake[1];
  const axles = [-L + overhang[0], L - overhang[1]];
  const truck = kind === "pickup",
    utility = truck || kind === "suv";
  const positions: number[] = [],
    details: number[] = [],
    indices: number[] = [];
  let axle = 0;

  function panel(surface: number, rows: Point[][]) {
    const stride = rows[0].length;
    for (let i = 0; i < rows.length; i++)
      for (let j = 0; j < stride; j++) {
        const id = positions.length / 3;
        positions.push(...rows[i][j]);
        // The third channel is the rotation radius for wheels. On glass it
        // locates the window sill for the interior in vehicle space.
        details.push(surface, axle, surface === glass ? belt : wheel);
        if (i && j)
          indices.push(
            id - stride - 1,
            id - stride,
            id,
            id,
            id - 1,
            id - stride - 1,
          );
      }
  }
  const grid = (
    surface: number,
    us: number[],
    vs: number[],
    p: (u: number, v: number) => Point,
  ) =>
    panel(
      surface,
      vs.map((v) => us.map((u) => p(u, v))),
    );
  const unit = [0, 1];
  const across = detailed
    ? [-1, -0.93, -0.79, -0.55, 0, 0.55, 0.79, 0.93, 1]
    : [-1, -0.75, 0, 0.75, 1];
  const arc = samples(detailed ? 12 : 6).map((t) => PI * t);

  // A crowned cross-section with a narrowing planform around each bumper.
  // Allow room for the curved bumper, trim and badge inside the same
  // bounding box used to place the vehicle at a crossing.
  const edge = L - 0.17;
  const roll = (z: number) => clamp((abs(z) - edge + 0.51) / 0.51, 0, 1) ** 2.3;
  const crest = (z: number) =>
    belt -
    (z > 0 ? (utility ? 0.078 : 0.115) : 0.047) * roll(z) -
    (0.04 * z) / L;
  const foot = utility ? 0.196 : 0.153;
  const beam = (z: number) => W - 0.134 * roll(z) - 0.018 * (1 - (z / L) ** 2);
  const sideX = (z: number, t: number) => {
    const flare = Math.max(
      ...axles.map((a) => Math.exp(-(((z - a) / 0.56) ** 2))),
    );
    return (
      beam(z) -
      0.043 +
      0.048 * Math.sin(t * PI * 0.91) +
      0.015 * flare -
      0.014 * Math.exp(-(((t - 0.807) / 0.074) ** 2)) -
      0.036 * t ** 10 -
      0.012 * Math.exp(-(((t - 0.27) / 0.1) ** 2))
    );
  };
  const hood = (u: number) =>
    0.056 * (1 - u * u) +
    0.014 * Math.exp(-(((abs(u) - 0.79) / 0.1) ** 2)) -
    0.014 * Math.exp(-((0.21 / 0.1) ** 2));
  const pillar = lerp(roofStart, roofEnd, truck ? 0.35 : 0.51);

  for (const side of both) {
    // Recessed door skin, sill return and flared wheel arch. Cut the openings
    // into the panel itself, then close each well behind the tire.

    const rows: [number, number][] = [];
    const rib = (z: number, min = foot) => rows.push([z, min]);
    for (const k of detailed ? [0.51, 0.41, 0.25, 0] : [0.51, 0])
      if (-edge + 0.51 - k < axles[0] - wheel - 0.103) rib(-edge + 0.51 - k);
    const arch = wheel + 0.047;
    for (const [i, z] of axles.entries()) {
      if (i === 1)
        for (const t of detailed ? [0.32, 0.63] : [0.5])
          rib(lerp(axles[0], z, t));
      rib(z - arch - 0.055);
      for (const a of arc) rib(z - arch * cos(a), wheel + arch * sin(a));
      rib(z + arch + 0.055);
      const ring: Point[] = [];
      for (const a of arc) {
        const at = z - arch * cos(a),
          y = wheel + arch * sin(a);
        ring.push([side * sideX(at, (y - foot) / (crest(at) - foot)), y, at]);
      }
      const deep = ring.map(([, y, s]): Point => [side * (W - 0.285), y, s]);
      panel(black, [ring, deep]);
      panel(black, [deep, deep.map(([x, , s]): Point => [x, foot, s])]);
      if (detailed) {
        const bead = (off: number): Point[] =>
          arc.map((a) => {
            const at = z - (arch + off) * cos(a),
              y = wheel + (arch + off) * sin(a);
            return [
              side * (sideX(at, (y - foot) / (crest(at) - foot)) + 0.009),
              y,
              at,
            ];
          });
        panel(utility ? rubber : paint, [
          bead(0),
          bead(utility ? 0.039 : 0.026),
        ]);
      }
    }
    for (const k of detailed ? [0, 0.25, 0.41, 0.51] : [0, 0.51])
      if (edge - 0.51 + k > axles[1] + wheel + 0.103) rib(edge - 0.51 + k);
    const levels = detailed
      ? [0, 0.053, 0.16, 0.27, 0.43, 0.68, 0.78, 0.805, 0.85, 0.89, 0.947, 1]
      : [0, 0.22, 0.8, 1];
    const skin = (z: number, t: number, bias = 0): Point => [
      side * (sideX(z, t) + bias),
      lerp(foot, crest(z), t),
      z,
    ];
    panel(
      paint,
      rows.map(([z, y]) =>
        levels.map((t) => skin(z, Math.max(t, (y - foot) / (crest(z) - foot)))),
      ),
    );
    grid(
      utility ? rubber : shade,
      [axles[0] + arch + 0.06, axles[1] - arch - 0.06],
      [0, 0.078],
      (z, t) => skin(z, t, 0.004),
    );
    if (detailed) {
      // Door shut-lines bend around the rear fender. Handles sit in a
      // dark recess just below the shoulder's highlight.
      const cut = (lo: number, hi: number) =>
        grid(shade, [0, 0.012], levels.slice(1), (offset, t) =>
          skin(lerp(lo, hi, t ** 1.75) + offset, t, 0.005),
        );
      const backDoor = axles[0] + arch + 0.091;
      cut(pillar - 0.06, pillar);
      cut(Math.min(axles[1] - arch - 0.082, front - 0.16), front - 0.12);
      cut(backDoor, backDoor - 0.235);
      for (const z of [pillar + 0.15, backDoor - 0.021]) {
        const y = crest(z) - 0.14;
        const handle = (s: number, t: number, offset: number) =>
          skin(z + s, (y + t - foot) / (crest(z + s) - foot), offset);
        grid(shade, [-0.094, 0.094], [-0.026, 0.023], (s, t) =>
          handle(s, t, 0.01),
        );
        grid(
          utility ? alloy : paint,
          [-0.085, -0.05, 0.05, 0.085],
          [-0.012, 0.007, 0.019],
          (s, t) =>
            handle(s, t, abs(s) > 0.065 ? 0.015 : t > 0.01 ? 0.025 : 0.037),
        );
      }
    }

    for (const z of axles) {
      axle = z;
      const n = detailed ? 32 : 10;
      const circle = samples(n).map((t) => t * 2 * PI);
      const rim = (a: number, r: number, inset: number): Point => [
        side * (W - inset),
        wheel + r * wheel * cos(a),
        z + r * wheel * sin(a),
      ];
      const lathe = (code: number, points: number[][]) =>
        panel(
          code,
          points.map(([radius, depth]) =>
            circle.map((a) => rim(a, radius, depth)),
          ),
        );
      // Rounded tire shoulders, recessed rotor, a bright machined lip and
      // individual swept spokes. The complete wheel rolls about the axle.
      lathe(
        rubber,
        detailed
          ? [
              [0.648, 0.029],
              [0.821, 0.019],
              [0.94, 0.031],
              [1, 0.063],
              [1, 0.091],
              [0.971, 0.095],
              [1, 0.1],
              [1, 0.16],
              [0.97, 0.164],
              [1, 0.169],
              [1, 0.206],
              [0.924, 0.232],
              [0.1, 0.232],
            ]
          : [
              [0, 0.032],
              [0.98, 0.032],
              [1, 0.219],
              [0, 0.22],
            ],
      );
      if (detailed) {
        lathe(black, [
          [0, 0.083],
          [0.644, 0.083],
          [0.644, 0.033],
        ]);
        lathe(alloy, [
          [0.58, 0.041],
          [0.604, 0.024],
          [0.669, 0.032],
        ]);
        lathe(alloy, [
          [0, 0.015],
          [0.128, 0.015],
          [0.205, 0.028],
        ]);
        lathe(chrome, [
          [0.625, 0.025],
          [0.644, 0.019],
          [0.655, 0.025],
        ]);
        lathe(shade, [
          [0.19, 0.079],
          [0.49, 0.079],
        ]);
        lathe(chrome, [
          [0, 0.009],
          [0.077, 0.009],
          [0.093, 0.014],
        ]);
        const spokes = truck
          ? 6
          : kind === "hatch"
            ? 8
            : kind === "suv"
              ? 5
              : 10;
        for (let i = 0; i < spokes; i++) {
          const a = (2 * PI * i) / spokes;
          const blade = kind === "sedan" ? 0.035 : utility ? 0.075 : 0.047;
          grid(alloy, [-1, 0, 1], [0.166, 0.35, 0.62], (u, r) =>
            rim(
              a + (u * blade) / r + (r - 0.166) * (utility ? 0.19 : 0.32),
              r,
              0.016 + 0.014 * r + 0.01 * abs(u),
            ),
          );
          if (i < 5)
            grid(black, [-0.12, 0.12], [0.106, 0.152], (u, r) =>
              rim((i * 2 * PI) / 5 + u, r, 0.011),
            );
        }
      } else
        lathe(alloy, [
          [0, 0.013],
          [0.61, 0.024],
        ]);
      axle = 0;
    }
  }
  grid(black, [-W + 0.24, W - 0.24], [-edge, edge], (x, z) => [x, foot, z]);

  const roofW = W * (truck ? 0.82 : 0.776);
  const crown = (z: number) => {
    const t = (z - roofStart) / (roofEnd - roofStart);
    return height - 0.122 + 0.044 * 4 * t * (1 - t);
  };
  const roof = (u: number, z: number, bias = 0): Point => {
    const t = (z - roofStart) / (roofEnd - roofStart);
    return [
      u * roofW,
      crown(z) + 0.078 * (1 - u * u) + bias,
      z + (2 * t - 1) * 0.069 * (1 - u * u),
    ];
  };
  grid(
    paint,
    across,
    samples(detailed ? 6 : 3).map((r) => lerp(roofStart, roofEnd, r)),
    roof,
  );
  if (detailed && kind === "hatch")
    grid(
      glass,
      [-0.67, 0, 0.67],
      samples(6).map((r) => lerp(roofStart + 0.125, roofEnd - 0.129, r)),
      (u, z) => roof(u, z, 0.008),
    );
  if (kind === "suv" && detailed) {
    for (const side of both) {
      const rail = (x: number, t: number): Point => {
        const z = lerp(roofStart + 0.066, roofEnd - 0.066, t);
        return roof(x * side, z, 0.098 * clamp(Math.min(t, 1 - t) * 15, 0, 1));
      };
      const along = [0, 0.076, 0.5, 0.924, 1];
      grid(alloy, [0.786, 0.862], along, rail);
      grid(rubber, [0, 0.024], along, (dy, t) => {
        const p = rail(0.862, t);
        p[1] -= dy;
        return p;
      });
    }
  }

  function roofEdge(top: boolean, t: number): number {
    const a = top ? roofStart : roofEnd,
      b = top ? rear : front;
    return lerp(b, a, t);
  }
  const upper = (z: number, t: number): Point => {
    const rearZ = roofEdge(true, t),
      frontZ = roofEdge(false, t);
    const start =
      t > 0.999 ? z : lerp(rear, front, (z - rearZ) / (frontZ - rearZ));
    const end = lerp(roofStart, roofEnd, (z - rearZ) / (frontZ - rearZ));
    return [
      lerp(sideX(start, 1), roofW, t) + 0.026 * sin(PI * t),
      lerp(crest(start), crown(end), t) + 0.037 * sin(PI * t),
      z,
    ];
  };
  for (const side of both) {
    const post = (z0: number, z1: number, t: number): Point => {
      const p = upper(lerp(z0, z1, t), t);
      p[0] *= side;
      return p;
    };
    // Rounded upper corners and a slim, recessed black gasket on each pane.
    const cuts = [
      [rear, roofStart],
      [rear + (truck ? 0.095 : 0.16), roofStart + 0.111],
      ...(kind === "suv"
        ? [
            [rear + 0.64, roofStart + 0.47],
            [rear + 0.719, roofStart + 0.548],
          ]
        : []),
      [pillar - 0.064, pillar - 0.043],
      [pillar + 0.044, pillar + 0.07],
      [front - 0.145, roofEnd - 0.058],
      [front, roofEnd],
    ];
    for (let j = 1; j < cuts.length; j++) {
      const [a, b] = cuts[j - 1],
        [c, d] = cuts[j];
      const frame = j === 1 || j === cuts.length - 1;
      const point = (u: number, t: number) =>
        post(lerp(a, c, u), lerp(b, d, u), t);
      if (frame) {
        grid(paint, unit, [0, 0.54, 1], point);
      } else {
        grid(paint, unit, [0.87, 1], point);
        grid(black, unit, [0, 0.089], point);
        grid(j % 2 ? black : glass, unit, [0.089, 0.52, 0.87], point);
        if (detailed) {
          grid(black, unit, [0.846, 0.878], (u, t) => {
            const p = point(u, t);
            p[0] += 0.006 * side;
            return p;
          });
          grid(utility ? chrome : alloy, unit, [0.005, 0.033], (u, t) => {
            const p = point(u, t);
            p[0] += 0.007 * side;
            return p;
          });
        }
      }
    }
    if (detailed) {
      const mirror = (u: number, v: number, t: number): Point => [
        side * (W + 0.016 + 0.094 * u),
        crest(front) + 0.093 + 0.058 * v,
        front - 0.36 + 0.081 * t,
      ];
      const ring = (scale: number, t: number): Point[] =>
        samples(10).map((k) =>
          mirror(scale * cos(k * 2 * PI), scale * sin(k * 2 * PI), t),
        );
      panel(black, [ring(0, -0.73), ring(0.95, -0.73), ring(1, -0.58)]);
      panel(glass, [ring(0, -0.76), ring(0.82, -0.76)]);
      panel(paint, [
        ring(1, -0.58),
        ring(1, 0.44),
        ring(0.65, 0.864),
        ring(0, 1),
      ]);
      panel(black, [
        [mirror(-0.2, -0.83, -0.05), mirror(-0.4, -0.04, -0.05)],
        [mirror(-2, -1.4, 0.48), mirror(-2, -0.3, 0.48)],
      ]);
    }
  }

  for (const end of both) {
    const head =
      end > 0
        ? Math.min(vehicleLights[kind].y, crest(edge) - 0.106)
        : vehicleLights[kind].y;
    const start = end < 0 ? rear : front;
    const deck = (u: number, v: number, bias = 0): Point => {
      const z = lerp(start, end * edge, v);
      return [
        u * sideX(z, 1),
        crest(z) + hood(u) + bias,
        z + end * (1 - u * u) * (0.096 * (1 - v) + 0.105 * v),
      ];
    };
    const screen = (u: number, t: number, bias = 0): Point => {
      const z = roofEdge(end < 0, t);
      const [x, y] = upper(z, t);
      return [
        u * x,
        y + lerp(hood(u), 0.078 * (1 - u * u), t) + bias,
        z + end * (1 - u * u) * lerp(0.096, 0.069, t),
      ];
    };
    grid(glass, across, detailed ? [0, 0.15, 0.62, 1] : [0, 0.53, 1], screen);
    if (detailed) {
      grid(black, across, [0.004, 0.091], (u, t) => screen(u, t, 0.005));
      grid(black, across, [0.956, 0.999], (u, t) => screen(u, t, 0.005));
      for (const s of both)
        grid(paint, [0.916 * s, s], [0, 0.15, 0.62, 1], (u, t) =>
          screen(u, t, 0.009),
        );
    }
    if (truck && end < 0) {
      // Open cargo bed with a sunken, ribbed liner.
      const wall = (t: number) => [
        deck(-1, t),
        deck(-0.87, t),
        deck(0.87, t),
        deck(1, t),
      ];
      const bed = (t: number) =>
        wall(t)
          .slice(1, 3)
          .map(([x, y, z]): Point => [x, y - 0.405, z]);
      for (const side of both)
        grid(paint, [side, side * 0.87], [0, 0.94, 1], deck);
      for (const j of [0, 1]) panel(black, [wall(j).slice(1, 3), bed(j)]);
      panel(rubber, [bed(0), bed(1)]);
      for (const j of [0, 1])
        panel(
          black,
          unit.map((t) => [wall(t)[1 + j], bed(t)[j]]),
        );
    } else {
      const along = detailed ? [0, 0.43, 0.7, 0.86, 0.97, 1] : [0, 0.65, 1];
      grid(paint, across, along, deck);
      if (detailed) {
        for (const s of both)
          grid(shade, [0.776 * s, 0.791 * s], along, (u, t) =>
            deck(u, t, 0.004),
          );
        grid(shade, across, [0.896, 0.912], (u, t) => deck(u, t, 0.004));
      }
    }
    // Rounded nose and tail return into the fender. Glass, turn signals and
    // brake strips sit in their own housings on the actual bumper surface.
    const face = (u: number, v: number, bias = 0): Point => {
      const t = clamp((v - foot) / (crest(end * edge) - foot), 0, 1);
      const rounded =
        (1 - u * u) *
        (0.105 +
          0.028 * sin(t * PI) -
          0.027 * Math.exp(-(((t - 0.64) / 0.14) ** 2)) -
          0.036 * Math.exp(-((t / 0.12) ** 2)));
      return [u * sideX(end * edge, t), v, end * (edge + rounded + bias)];
    };
    const nose = (u: number, t: number): Point =>
      face(u, lerp(foot, crest(end * edge) + hood(u), t));
    grid(
      paint,
      across,
      detailed
        ? [0, 0.13, 0.27, 0.45, 0.62, 0.69, 0.82, 0.94, 1]
        : [0, 0.24, 0.82, 1],
      nose,
    );
    const strip = (
      id: number,
      x1: number,
      x2: number,
      y1: number,
      y2: number,
      bias = 0.018,
    ) => {
      grid(
        id,
        samples(detailed ? 6 : 2).map((t) => lerp(x1, x2, t)),
        [y1, y2],
        (x, y) => face(x, y, bias),
      );
    };
    strip(rubber, -0.94, 0.94, foot + 0.008, foot + 0.078);
    if (end > 0) {
      const size = utility ? 0.574 : 0.52;
      grid(grille, [-1, -0.5, 0, 0.5, 1], [0, 0.25, 0.5, 0.75, 1], (x, t) =>
        face(x * (size - 0.088 * (1 - t)), lerp(0.454, head + 0.031, t), 0.024),
      );
      strip(black, -0.597, 0.597, foot + 0.113, 0.411);
      if (detailed) {
        strip(chrome, -size, size, head + 0.028, head + 0.054, 0.031);
        for (let y = 0.48; y < head - 0.021; y += 0.053) {
          const w = size - 0.094 + (0.072 * (y - 0.454)) / (head - 0.454);
          strip(alloy, -w, w, y, y + 0.008, 0.038);
        }
        strip(chrome, -0.567, 0.567, foot + 0.107, foot + 0.122, 0.025);
        for (const side of both) {
          strip(rubber, side * 0.656, side * 0.873, 0.296, 0.442);
          strip(alloy, side * 0.692, side * 0.849, 0.335, 0.375, 0.027);
        }
      }
    } else {
      strip(black, -0.214, 0.214, head - 0.243, head - 0.095, 0.023);
      strip(plate, -0.194, 0.194, head - 0.233, head - 0.108, 0.032);
      strip(stop, -0.24, 0.24, head + 0.029, head + 0.062, 0.029);
      if (detailed) {
        strip(chrome, -0.478, 0.478, head - 0.078, head - 0.061, 0.029);
        // Small embossed supporter plates. Read from the rear (-Z).
        const glyphs = {
          H: [5, 5, 7, 5, 5],
          A: [2, 5, 7, 5, 5],
          T: [7, 2, 2, 2, 2],
          S: [7, 4, 7, 1, 7],
          L: [4, 4, 4, 4, 7],
          C: [7, 4, 4, 4, 7],
          F: [7, 4, 7, 4, 4],
          "2": [7, 1, 7, 4, 7],
          "7": [7, 1, 2, 2, 2],
        };
        const text = truck
          ? "FL 27"
          : kind === "sedan"
            ? "HAT27"
            : kind === "suv"
              ? "ST 27"
              : "LC 27";
        for (const [i, letter] of [...text].entries()) {
          if (letter === " ") continue;
          glyphs[letter as keyof typeof glyphs].forEach((bits, row) => {
            for (let j = 0; j < 3; j++)
              if (bits & (4 >> j)) {
                const left = (2 - i) * 0.062 + (0.5 - j) * 0.014,
                  y = head - 0.15 - 0.013 * row;
                grid(shade, [left, left + 0.014], [y, y + 0.013], (u, v) =>
                  face(u, v, 0.036),
                );
              }
          });
        }
        strip(shade, -0.925, 0.925, foot + 0.128, foot + 0.142, 0.023);
        for (const side of both) {
          strip(
            tail,
            side * 0.648,
            side * 0.849,
            foot + 0.159,
            foot + 0.187,
            0.024,
          );
          if (truck) {
            strip(
              black,
              side * 0.94,
              side * 0.955,
              foot + 0.213,
              head + 0.074,
              0.023,
            );
            strip(
              chrome,
              side * 0.252,
              side * 0.895,
              foot + 0.088,
              foot + 0.151,
              0.029,
            );
          }
        }
        if (truck)
          strip(black, -0.157, 0.157, head + 0.072, head + 0.127, 0.022);
      }
    }
    strip(chrome, -0.048, 0.048, head - 0.04, head + 0.009, 0.04);
    for (const s of both) {
      const lens = (u: number, v: number, bias: number): Point => {
        const h =
          head + v * (truck ? 0.18 : 0.128) * (0.85 + 0.15 * u) + 0.021 * u;
        return face(s * lerp(0.539 + 0.044 * (0.4 - v), 1, u), h, bias);
      };
      grid(black, [0, 0.5, 1], [-0.62, 0.53], (u, t) => lens(u, t, 0.022));
      grid(
        end > 0 ? headlight : tail,
        [0, 0.44, 0.86],
        [-0.455, 0.295],
        (u, t) => lens(u, t, 0.034),
      );
      grid(signal, [0.86, 1], [-0.46, 0.445], (u, t) => lens(u, t, 0.036));
      grid(end > 0 ? daylight : stop, [0, 0.5, 1], [0.279, 0.436], (u, t) =>
        lens(u, t, 0.036),
      );
      if (detailed) {
        for (const offset of [0.25, 0.64]) {
          grid(end > 0 ? chrome : stop, [0, 1], samples(12), (r, t) =>
            lens(
              offset + 0.128 * r * cos(t * 2 * PI),
              -0.075 + 0.307 * r * sin(t * 2 * PI),
              0.041,
            ),
          );
          grid(end > 0 ? headlight : tail, [0, 1], samples(12), (r, t) =>
            lens(
              offset + 0.094 * r * cos(t * 2 * PI),
              -0.075 + 0.223 * r * sin(t * 2 * PI),
              0.045,
            ),
          );
        }
      }
      const wrap = (u: number, v: number): Point => {
        if (u === 0) return lens(1, v, 0.036);
        const z = end * (edge - 0.298 * u),
          y =
            head +
            0.021 +
            0.087 * u +
            v * (truck ? 0.18 : 0.128) * (1 - 0.66 * u);
        return [
          s * (sideX(z, clamp((y - foot) / (crest(z) - foot), 0, 1)) + 0.013),
          y,
          z,
        ];
      };
      grid(
        end > 0 ? headlight : tail,
        [0, 0.08, 0.24, 0.47, 0.78, 1],
        [-0.44, 0.38],
        wrap,
      );
    }
  }
  const geo = new BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geo.setAttribute("surface", new Float32BufferAttribute(details, 3));
  geo.computeVertexNormals();
  return geo;
}

// Local +Z faces forward, so a right turn is towards local -X. Lamp status
// and wheel movement come from the same instance as the paint and chassis.
export function vehicleMaterial(night: boolean) {
  return new ShaderMaterial({
    uniforms: {
      night: { value: night ? 1 : 0 },
      surroundings: { value: null as Texture | null },
      hasProbe: { value: false },
    },
    side: DoubleSide,
    vertexShader: `
      attribute vec3 surface;
      attribute vec4 drive;
      varying vec3 point, axis, base;
      varying vec3 cabin, inward;
      varying vec4 finish;
      void main(){
        vec3 p=position,n=normal;
        if(surface.y!=0.){
          float angle=drive.x/surface.z;
          float c=cos(angle),s=sin(angle);
          mat2 turn=mat2(c,s,-s,c);
          p.yz=surface.zy+turn*(p.yz-surface.zy);
          n.yz=turn*n.yz;
          p.y=max(.012,p.y-.009);
        }
        point=(instanceMatrix*vec4(p,1.)).xyz;
        axis=mat3(instanceMatrix)*n;
        cabin=p-vec3(0.,surface.z,0.);
        inward=(point-cameraPosition)*mat3(instanceMatrix);
        base=instanceColor;
        finish=vec4(surface.x,drive.y,drive.z,step(position.x,0.)*drive.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      #include <common>
      uniform sampler2D surroundings;
      uniform bool hasProbe;
      uniform float night;
      varying vec3 point, axis, base;
      varying vec3 cabin, inward;
      varying vec4 finish;
      // Trace both upholstered seats from the glass. Their upper edges and
      // separate head restraints move relative to the frame during an orbit.
      float cushion(vec3 ray,vec3 centre,vec3 radius){
        vec3 o=(cabin-centre)/radius;
        vec3 d=normalize(ray/radius);
        vec3 closest=o-d*min(0.,dot(o,d));
        return 1.-smoothstep(.86,1.12,dot(closest,closest));
      }
      vec3 interior(vec3 ray){
        float seat=0.,rest=0.;
        for(int i=0;i<2;i++){
          float x=i==0?-.37:.37;
          seat=max(seat,cushion(ray,vec3(x,-.099,.07),vec3(.268,.285,.148)));
          rest=max(rest,cushion(ray,vec3(x,.212,.022),vec3(.144,.124,.089)));
        }
        vec3 colour=mix(vec3(.048,.064,.071),vec3(.009,.014,.017),smoothstep(.04,.49,-ray.y));
        colour=mix(colour,vec3(.005,.008,.01),max(seat,rest));
        colour*=.47+.53*smoothstep(0.,.15,cabin.y);
        return colour;
      }
      void main(){
        vec3 view=normalize(cameraPosition-point);
        vec3 n=normalize(axis+view*.0001);
        if(dot(n,view)<0.)n=-n;
        vec3 ray=reflect(-view,n);
        int id=int(finish.x+.5);
        vec3 sun=normalize(vec3(-.95,1.,.58));
        vec3 albedo=base;
        float spec=.119;
        float polish=.92;
        if(id==1){albedo=interior(normalize(inward));spec=.175;polish=1.;}
        if(id==2){albedo=vec3(.016,.018,.021);spec=.012;polish=.1;}
        if(id==3){albedo=vec3(.32,.34,.36);spec=.48;}
        if(id==4){albedo=vec3(.009,.012,.014);spec=.007;polish=.05;}
        if(id==5){albedo=vec3(.28);spec=.69;}
        if(id==6||id==8){albedo=vec3(.011,.013,.014);spec=.013;polish=.18;}
        if(id==7)albedo=vec3(.79,.784,.685);
        float lampAxis=abs(point.z)>82.&&abs(point.z)<116.?point.x:point.z;
        float lampGap=mod(lampAxis+15.5,39.)-19.5;
        if(point.z>100.&&point.z<110.&&abs(point.x)<32.)lampGap=point.x-(point.x<7.?-13.:27.);
        float wash=1.-smoothstep(0.,13.,abs(lampGap));
        if(abs(abs(point.x)-73.)<7.&&abs(point.z)<62.)wash=1.-smoothstep(0.,10.,abs(mod(point.z+5.85,19.7)-9.85));
        float crest=.06+.088*sin(point.x*.74+ray.x*6.)+.08*sin(point.z*.35+ray.z*8.);
        vec3 sky=mix(vec3(.092,.099,.105),vec3(.043,.075,.04),smoothstep(-.15,.02,ray.y));
        sky=mix(sky,mix(vec3(.81,.88,.93),vec3(.116,.368,.688),sqrt(max(0.,ray.y))),smoothstep(crest-.045,crest+.045,ray.y));
        // The azimuth wraps at the edge of an equirectangular map. Avoid
        // selecting its coarsest mip at the seam by using a roughness LOD.
        if(hasProbe)sky=textureLod(surroundings,equirectUv(ray),.68+(1.-polish)*5.).rgb;
        sky*=mix(.34,1.16,smoothstep(-.42,.14,ray.y));
        float strip=exp(-abs(ray.y-.21)*30.);
        vec3 environment=mix(sky,sky*.07+vec3(.014,.024,.048)+
          vec3(.94,.68,.43)*(wash*pow(max(ray.y,0.),7.)+strip*(.22+wash*.4)),night);
        float ambient=.37+.32*n.y;
        float exposed=max(dot(n,sun),0.);
        vec3 day=vec3(.89,.947,1.)*ambient+vec3(1.06,.93,.81)*exposed*.52;
        vec3 streetLight=vec3(.079,.102,.154)*ambient+vec3(.398,.29,.2)*wash*(.44+.49*n.y);
        vec3 rgb=albedo*mix(day,streetLight,night);
        // Metallic flake brightens the shoulder line, while the rocker
        // panel picks up much less light from the asphalt beneath it.
        if(id==0){
          float edge=1.-abs(dot(n,view));
          float shoulder=smoothstep(-.05,.32,n.y);
          rgb*=.77+.2*shoulder+.49*edge*edge;
          rgb+=base*.21*pow(max(dot(ray,sun),0.),9.)*(1.-night);
        }
        float fresnel=pow(clamp(1.-dot(n,view),0.,1.),4.);
        float coat=spec+(1.-spec)*fresnel*polish*.87;
        float hotspot=pow(max(0.,dot(ray,sun)),45.+polish*390.);
        environment+=vec3(6.,5.12,4.36)*hotspot*(1.-night);
        rgb=mix(rgb,environment,coat);
        rgb*=.31+.69*smoothstep(.0,.56,point.y);
        if(id>=9){
          float running=finish.y,brake=finish.z;
          float rib=.82+.18*cos(230.*point.y)*(1.-smoothstep(.006,.02,fwidth(point.y)));
          vec3 lamp=vec3(.083,.115,.129)+sky*.68+vec3(.13*abs(n.y));
          if(id==9||id==13) lamp=mix(lamp*(1.-night*.83),vec3(1.17,1.023,.865),running*(id==13?1.:night));
          if(id==10||id==12)lamp=mix(vec3(.34,.009,.013)*(1.-night*.8)+sky*.042,vec3(1.,.043,.012),max(brake,night*running*(id==12?.86:.61)));
          if(id==11)lamp=mix(vec3(.66,.178,.018)*(1.-.9*night),vec3(1.2,.55,.046),finish.w);
          rgb=lamp*rib+vec3(.121,.115,.109)*hotspot*(1.-night);
        }
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
}
