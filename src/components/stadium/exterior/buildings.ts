import * as T from "three";
import { finish, makeFacade } from "./facade";

type Point = [number, number];
const halfPi = Math.PI / 2;
const sides = [-1, 1] as const;

// Metre coordinates traced on the bundled 30 cm USDA photograph. Keep its
// grass, dirt and warning tracks visible underneath the park structures.
export function makeBuildings(night: boolean) {
  const group = new T.Group();
  const plaques: {
    center: T.Vector3;
    yaw: number;
    width: number;
    height: number;
    caption: string;
  }[] = [];

  const facade = makeFacade(night);
  const finishes: number[] = [];
  group.name = "Spec Martin gates and neighboring ballparks";
  const matrices: T.Matrix4[] = [];
  const colors: T.Color[] = [];
  const faces: number[] = [];
  const tints: number[] = [];
  const shadows: number[] = [],
    opacity: number[] = [];
  const pools: number[] = [],
    lux: number[] = [];

  const steel = "#899393",
    dark = "#283635",
    stone = "#d9c9ab",
    trim = "#ece2ca";
  const pine = "#285645",
    tile = "#719689",
    pane = "#415762";
  const gold = "#6c807e";
  let frame = new T.Matrix4();

  function at(x: number, z: number, yaw: number, build: () => void) {
    const outer = frame;
    frame = new T.Matrix4()
      .makeRotationY(yaw)
      .setPosition(x, 0, z)
      .premultiply(outer);
    build();
    frame = outer;
  }
  // Run a structure along a surveyed segment. Local +x follows the segment.
  function along(
    [x, z]: Point,
    [endX, endZ]: Point,
    fn: (length: number) => void,
  ) {
    at((x + endX) / 2, (z + endZ) / 2, Math.atan2(z - endZ, endX - x), () =>
      fn(Math.hypot(endX - x, endZ - z)),
    );
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    lit = false,
    roll = 0,
    coating: keyof typeof finish = color === steel
      ? "steel"
      : color === pine || color === tile
        ? "enamel"
        : color === pane
          ? "window"
          : lit
            ? "lamp"
            : "render",
  ) {
    matrices.push(
      new T.Matrix4()
        .makeRotationZ(roll)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z)
        .premultiply(frame),
    );
    colors.push(new T.Color(color));
    finishes.push(finish[coating]);
  }
  function point(x: number, y: number, z: number) {
    return new T.Vector3(x, y, z).applyMatrix4(frame);
  }
  // Extrude the footprint along the sun vector. A second skirt softens the
  // silhouette without a shadow map reaching all the way across the district.
  function shadow(w: number, d: number, h: number) {
    const center = point(0, 0, 0);
    const dx = night ? 0 : h * 0.95,
      dz = night ? 0 : h * -0.58;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, z]) => point((x * w) / 2, 0, (z * d) / 2));
    const rim: T.Vector3[] = [];
    for (let i = 0; i < 4; i++) {
      const p = corners[i],
        q = corners[(i + 1) % 4];
      const shift = (q.x - p.x) * dz - (q.z - p.z) * dx < 0;
      for (const v of [p, q]) {
        const edge = v.clone();
        if (shift) {
          edge.x += dx;
          edge.z += dz;
        }
        if (!rim.length || edge.distanceToSquared(rim[rim.length - 1]) > 0.001)
          rim.push(edge);
      }
    }
    const alpha = night ? 0.54 : 0.31;
    const vertex = (p: T.Vector3, a: number) => {
      shadows.push(p.x, 0.004, p.z);
      opacity.push(0.003, 0.008, 0.015, a);
    };
    const outer = rim.map((p) =>
      p
        .clone()
        .sub(center)
        .normalize()
        .multiplyScalar(Math.min(1.7, h * 0.31))
        .add(p),
    );
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length;
      vertex(center, alpha);
      vertex(rim[i], alpha);
      vertex(rim[j], alpha);
      vertex(rim[i], alpha);
      vertex(rim[j], alpha);
      vertex(outer[i], 0);
      vertex(outer[i], 0);
      vertex(rim[j], alpha);
      vertex(outer[j], 0);
    }
  }
  // Modulate the grass and infield texture, with light falling off at the edges.
  function light(
    x: number,
    z: number,
    w: number,
    d: number,
    intensity: number,
  ) {
    if (!night) return;
    const vertex = (r: number, a: number) => {
      const pos = point(
        x + w * r * Math.cos(a),
        0.005,
        z + d * r * Math.sin(a),
      );
      pools.push(pos.x, pos.y, pos.z);
      const k = intensity * (1 - T.MathUtils.smoothstep(r, 0.05, 1));
      lux.push(k, k * 0.88, k * 0.6);
    };
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        b = ((i + 1) * Math.PI) / 12;
      for (let j = 0; j < 4; j++) {
        const r = j * 0.25;
        vertex(r, a);
        vertex(r + 0.25, a);
        vertex(r + 0.25, b);
        if (j) {
          vertex(r, a);
          vertex(r + 0.25, b);
          vertex(r, b);
        }
      }
    }
  }

  // A separate ridge length per building keeps the hips pitched correctly
  // over both long galleries and square pavilions.
  function hip(w: number, d: number, h: number, rise: number, color: string) {
    const x = w / 2,
      z = d / 2;
    const a = point(-x, h, -z),
      b = point(x, h, -z),
      c = point(x, h, z),
      e = point(-x, h, z);
    const rx = Math.max(0, x - z),
      rz = Math.max(0, z - x);
    const l = point(-rx, h + rise, -rz),
      r = point(rx, h + rise, rz);
    function facet(
      p: T.Vector3,
      q: T.Vector3,
      peak: T.Vector3,
      other?: T.Vector3,
    ) {
      const col = new T.Color(color);
      for (const v of other ? [p, q, peak, p, peak, other] : [p, q, peak]) {
        const k = v.y === h ? 0.9 : 1.08;
        faces.push(v.x, v.y, v.z);
        tints.push(col.r * k, col.g * k, col.b * k);
      }
    }
    facet(b, a, l, rx ? r : undefined);
    facet(c, b, rz ? l : r, rz ? r : undefined);
    facet(e, c, r, rx ? l : undefined);
    facet(a, e, rz ? r : l, rz ? l : undefined);
    box(0, h - 0.14, 0, w, 0.27, d, "#384f4b");
    box(0, h - 0.31, 0, w - 0.1, 0.12, d - 0.1, trim);
    if (rx + rz > 0.1)
      box(0, h + rise, 0, rx * 2 + 0.15, 0.13, rz * 2 + 0.15, color);
  }
  function pavilion(
    w: number,
    d: number,
    h: number,
    roof: string,
    wall: string,
    stories = 1,
    arcade = 0,
  ) {
    shadow(w + 0.5, d + 0.5, h);
    box(0, h / 2, 0, w, h, d, wall);
    box(0, 0.32, 0, w + 0.16, 0.64, d + 0.16, "#857e70");
    const floor = h / stories;
    for (let j = 0; j < stories; j++) {
      const y = floor * (j + 0.49);
      for (const s of sides) {
        for (let i = 0, n = Math.max(1, Math.floor(w / 3.5)); i < n; i++) {
          if (arcade === s) continue;
          const x = ((i + 0.5) / n - 0.5) * w;
          if (j === 0 && i === Math.floor(n / 2)) {
            box(x, 1.18, s * (d / 2 + 0.076), 1.34, 2.36, 0.17, dark);
            box(x, 1.68, s * (d / 2 + 0.18), 0.98, 0.95, 0.09, pane);
            box(x, 2.52, s * (d / 2 + 0.48), 2.12, 0.16, 1.14, roof);
            continue;
          }
          const on =
            night && Math.sin(frame.elements[12] + i * 7 + j * 3 + s) > 0.27;
          box(
            x,
            y,
            s * (d / 2 + 0.025),
            1.58,
            floor * 0.42,
            0.12,
            on ? "#e5b979" : pane,
            on,
            0,
            on ? "occupied" : "window",
          );
        }
        for (let i = 0, n = Math.floor(d / 4); i < n; i++) {
          const on =
            night &&
            stories > 1 &&
            Math.sin(frame.elements[14] + i * 1.79 + j * 3 + s) > 0.5;
          box(
            s * (w / 2 + 0.025),
            y,
            ((i + 0.5) / n - 0.5) * d,
            0.13,
            floor * 0.41,
            1.46,
            on ? "#db9964" : pane,
            on,
            0,
            on ? "occupied" : "window",
          );
        }
      }
      box(0, (j + 1) * floor - 0.65, 0, w + 0.13, 0.17, d + 0.13, trim);
    }
    hip(w + 1.1, d + 1.1, h, Math.min(w, d) * 0.18, roof);
  }

  // Gatehouses and the shaded ticket arcades under the green metal roofs.
  function gate(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    s: number,
  ) {
    at(x, z, 0, () => {
      pavilion(w, d, h, tile, stone, 1, s);
      const front = (offset: number) => s * (d / 2 + offset);
      box(
        0,
        0.065,
        front(1.4),
        w + 0.6,
        0.17,
        3.4,
        "#b7afa3",
        false,
        0,
        "paving",
      );
      box(
        0,
        0.18,
        front(1.26),
        w + 0.24,
        0.1,
        2.92,
        "#afa897",
        false,
        0,
        "paving",
      );

      // Metal drip edge and lip. The shader lays standing seams down every hip.
      box(
        0,
        h - 0.084,
        front(0.54),
        w + 1.16,
        0.158,
        0.13,
        "#3a6157",
        false,
        0,
        "enamel",
      );
      for (const side of sides) {
        box(
          side * (w * 0.5 + 0.036),
          h * 0.5,
          front(0.12),
          0.14,
          h - 0.1,
          0.16,
          "#5c766c",
          false,
          0,
          "enamel",
        );
        for (let i = 1; i < h - 1; i += 1.7)
          box(
            side * (w * 0.5 + 0.036),
            i,
            front(0.12),
            0.162,
            0.05,
            0.18,
            steel,
          );
      }
      if (h > 6) {
        box(0, 4.98, front(0.11), w - 0.72, 1.52, 0.35, trim);
        box(0, 4.99, front(0.36), w - 0.96, 1.27, 0.21, pine);
        box(0, 5.78, front(0.25), w - 0.46, 0.16, 0.68, trim);
      }
      const n = Math.round((w - 1) / 3.6);
      box(
        0,
        1.8,
        (s * d) / 2,
        w - 0.45,
        3.6,
        0.35,
        "#95644a",
        false,
        0,
        "brick",
      );
      box(0, 3.65, s * (d / 2 + 1), w + 0.44, 0.28, 2.46, pine);
      box(0, 3.38, s * (d / 2 + 2), w + 0.28, 0.32, 0.4, trim);
      box(
        0,
        3.815,
        front(2.2),
        w + 0.51,
        0.065,
        0.12,
        "#9faf95",
        false,
        0,
        "enamel",
      );
      box(0, 3.535, front(2.24), w + 0.45, 0.09, 0.058, "#153a30");
      const door = (w - 1) * ((Math.floor(n / 2) + 0.5) / n - 0.5);
      // Leave the threshold clear between the two runs of brick.
      for (const dir of sides) {
        const from = door + dir * 1.075,
          to = dir * (w / 2 - 0.125);
        box(
          (from + to) / 2,
          0.39,
          front(0.19),
          Math.abs(to - from),
          0.55,
          0.67,
          "#92604b",
          false,
          0,
          "brick",
        );
      }
      const firstTicket =
        s > 0 ? (x < 0 ? 1 : x > 10 ? 9 : 5) : x < 0 ? 10 : x > 10 ? 1 : 5;
      let ticket = 0;
      for (let i = 0; i <= n; i++) {
        const x = (w - 1) * (i / n - 0.5);
        box(x, 1.75, s * (d / 2 + 1.89), 0.42, 3.5, 0.42, stone);
        box(x, 0.82, front(1.89), 0.69, 0.15, 0.69, trim);
        box(
          x,
          0.36,
          s * (d / 2 + 1.89),
          0.65,
          0.72,
          0.65,
          "#995e44",
          false,
          0,
          "brick",
        );
        box(x, 0.934, front(1.89), 0.54, 0.09, 0.54, stone);
        box(x, 2.8, front(1.89), 0.58, 0.12, 0.58, stone);
        box(x, 3.02, s * (d / 2 + 1.89), 0.73, 0.35, 0.73, trim);
        if (i < n) {
          const middle = x + (w - 1) / (2 * n);
          const isDoor = i === Math.floor(n / 2);
          const number =
            s > 0 ? firstTicket + ticket : firstTicket + (n - 2 - ticket);
          const caption = isDoor
            ? "ENTRY"
            : "TICKETS   " + String(number).padStart(2, "0");
          if (!isDoor) ticket++;
          // Suspend the bay numbers from the lintel. On the back wall
          // the overhang and capitals obscured them from the approach.
          const plaqueWidth = isDoor ? 1.48 : 2.08;
          const plaqueHeight = 0.415;
          const plaqueY = 2.895;
          for (const side of sides)
            box(
              middle + side * plaqueWidth * 0.37,
              3.18,
              front(1.98),
              0.038,
              0.2,
              0.038,
              steel,
            );
          box(
            middle,
            plaqueY,
            front(1.98),
            plaqueWidth + 0.07,
            plaqueHeight + 0.06,
            0.136,
            dark,
          );
          plaques.push({
            center: point(middle, plaqueY, front(2.056)),
            yaw: s > 0 ? 0 : Math.PI,
            width: plaqueWidth,
            height: plaqueHeight,
            caption,
          });
          if (isDoor) {
            box(middle, 1.5, front(0.4), 2.15, 2.74, 0.2, dark);
            box(middle, 0.267, front(0.54), 2.28, 0.068, 0.76, steel);
            box(middle, 0.475, front(0.529), 0.153, 0.45, 0.08, dark);
            for (const side of sides) {
              box(
                middle + side * 0.17,
                1.3,
                front(0.65),
                0.043,
                0.48,
                0.086,
                steel,
              );
              box(
                middle + side * 0.51,
                0.413,
                front(0.528),
                0.87,
                0.28,
                0.08,
                steel,
              );
              box(
                middle + side * 0.51,
                1.28,
                front(0.6),
                0.92,
                0.094,
                0.047,
                dark,
              );
            }
            for (const side of sides)
              box(
                middle + side * 0.51,
                1.67,
                front(0.54),
                0.86,
                2.15,
                0.09,
                gold,
                true,
                0,
                "occupied",
              );
          } else {
            box(middle, 1.08, front(0.41), 2.13, 0.21, 0.72, trim);
            box(middle, 1.205, front(0.45), 2.11, 0.036, 0.712, steel);
            box(middle, 1.9, front(0.187), 1.82, 1.71, 0.124, dark);
            box(middle - 0.38, 1.32, front(0.348), 0.45, 0.23, 0.12, dark);
            box(middle - 0.38, 1.34, front(0.418), 0.39, 0.13, 0.03, steel);
            box(
              middle + 0.394,
              1.449,
              front(0.309),
              0.206,
              0.198,
              0.076,
              steel,
            );
            for (let j = -1; j <= 1; j++)
              box(
                middle + 0.394,
                1.449 + j * 0.039,
                front(0.352),
                0.136,
                0.014,
                0.026,
                dark,
              );
            for (const side of sides)
              box(
                middle + side * 0.863,
                1.915,
                front(0.309),
                0.051,
                1.49,
                0.109,
                "#30403b",
              );
            box(middle, 2.72, front(0.23), 1.89, 0.14, 0.37, trim);
            box(middle, 1.91, front(0.31), 0.063, 1.56, 0.064, dark);
            box(
              x + (w - 1) / (2 * n),
              1.95,
              s * (d / 2 + 0.22),
              1.65,
              1.61,
              0.095,
              gold,
              true,
              0,
              "ticket",
            );
            box(middle, 2.19, front(0.328), 1.72, 0.076, 0.083, dark);
            box(middle, 1.72, front(0.328), 1.72, 0.076, 0.083, dark);
          }
          box(
            x + (w - 1) / (2 * n),
            3.45,
            s * (d / 2 + 1.3),
            1.25,
            0.13,
            0.44,
            "#ffedc8",
            true,
          );
        }
      }
      light(0, s * (d / 2 + 1), w * 0.82, 5, 0.77);
    });
  }
  for (const s of sides) {
    gate(2 + s * 19.5, -79.1, 15.8, 6.2, 4.55, -1);
    gate(4 + s * 20, 87.5, 17.7, 11.9, 4.8, 1);
  }
  gate(2, -77.3, 19.2, 10.2, 6.6, -1);
  gate(4, 84.2, 19.6, 14.4, 7, 1);
  at(43, 83.6, 0, () => pavilion(18.2, 20.8, 5.85, tile, stone));
  // Press gallery sits on the back edge of the west roof. Angled standing
  // seams below are supplied by the existing stadium.
  at(-54.1, 1.4, halfPi, () => {
    box(0, 14.08, 0, 23.6, 3.72, 5.4, stone);
    box(0, 14.54, 2.74, 22.4, 1.94, 0.22, pane);
    box(0, 13.5, -2.84, 23.8, 1.05, 0.25, pine);
    box(0, 14.12, -2.87, 23.9, 0.18, 0.51, trim);
    for (let i = -5; i <= 5; i++) {
      box(
        i * 2.03,
        14.52,
        2.86,
        1.85,
        1.72,
        0.09,
        night && i % 3 !== 0 ? "#ecc689" : "#4e6a73",
        i % 3 !== 0,
        0,
        i % 3 !== 0 ? "occupied" : "window",
      );
      const occupied = i % 3 !== 0;
      box(
        i * 2.03,
        14.86,
        -2.73,
        1.54,
        1.25,
        0.12,
        occupied ? gold : pane,
        occupied,
        0,
        occupied ? "occupied" : "window",
      );
    }
    box(0, 13.57, 2.81, 23.9, 0.21, 0.55, pine);
    hip(25, 6.4, 16.05, 0.87, "#87a495");
    for (const i of [-9, 8]) {
      box(i, 18.4, 0, 0.08, 3.9, 0.08, steel);
      box(i, 19.35, 0, 1.48, 0.06, 0.06, steel);
    }
  });

  // West grandstand. The service bays hug the existing wall at x=-56.8.
  // Only the cantilevered canopies project over the pedestrian route.
  at(-56.8, 0, -halfPi, () => {
    const backing = "#c8baa2",
      panel = "#164a3d",
      brick = "#915b45";
    box(0, 5.52, 0.018, 99.97, 11.04, 0.066, backing);
    box(0, 0.67, 0.044, 99.96, 1.34, 0.065, brick, false, 0, "brick");
    box(0, 1.41, 0.04, 99.96, 0.17, 0.102, trim);
    box(0, 5.28, 0.078, 100, 0.46, 0.42, trim);
    box(0, 5.72, 0.06, 99.95, 0.34, 0.38, panel);
    box(0, 11.37, 0, 99.99, 2.86, 0.29, "#40544e");
    for (const y of [10.22, 10.91, 11.6, 12.29])
      box(0, y, 0.17, 100, 0.18, 0.61, pine);
    box(0, 12.81, 0.36, 100.6, 0.48, 0.86, "#215540");
    for (let j = -5; j <= 5; j++) {
      const x = j * 9.92;
      if (Math.abs(j) < 5) {
        if (j % 2 === 0) {
          box(x, 2.28, 0.093, 7.7, 4.56, 0.044, "#132525", false, 0, "entry");
          box(
            x,
            0.017,
            0.558,
            7.42,
            0.064,
            1.04,
            "#a6a598",
            false,
            0,
            "paving",
          );
          box(x, 0.045, 1.019, 7.38, 0.016, 0.074, steel);
          for (const side of sides) {
            box(x + side * 3.99, 2.22, 0.054, 0.37, 4.44, 0.17, trim);
            box(x + side * 3.38, 1.91, 0.117, 0.41, 3.82, 0.042, panel);
            box(
              x + side * 2.42,
              3.52,
              0.126,
              1.72,
              0.19,
              0.046,
              "#ead9b8",
              true,
            );
            for (const lane of [1, 2, 3]) {
              // Stainless tripods, with a common handrail height. The
              // rotating arms stay inside the bay clear of the footway.
              const dx = x + side * (lane - 0.17) * 1.02;
              box(dx, 0.079, 0.465, 0.346, 0.158, 0.632, dark);
              box(dx, 0.585, 0.465, 0.275, 1.032, 0.515, steel);
              box(dx, 0.537, 0.73, 0.185, 0.682, 0.025, "#495459");
              box(dx, 1.012, 0.465, 0.33, 0.19, 0.632, dark);
              box(dx, 1.14, 0.465, 0.319, 0.082, 0.618, steel);
              box(dx, 1.044, 0.789, 0.081, 0.039, 0.031, "#64c9a2", true);
              box(dx - side * 0.165, 0.82, 0.492, 0.167, 0.209, 0.225, steel);
              box(dx - side * 0.473, 0.87, 0.502, 0.605, 0.047, 0.049, steel);
              box(
                dx - side * 0.372,
                0.616,
                0.492,
                0.482,
                0.047,
                0.049,
                steel,
                false,
                side * 0.982,
              );
            }
          }
          box(x, 4.19, 0.13, 7.69, 0.4, 0.053, panel);
          // Match the jambs to the ticket-office bronze finish and add a
          // transom over the six narrow turnstiles.
          box(x, 2.95, 0.166, 7.03, 0.084, 0.054, steel);
          for (const i of [-2, -1, 0, 1, 2])
            box(x + i * 1.02, 1.46, 0.156, 0.052, 2.92, 0.072, dark);
          box(x, 3.6, 0.21, 2.54, 0.61, 0.12, panel);
          plaques.push({
            center: point(x, 3.6, 0.28),
            yaw: -halfPi,
            width: 2.43,
            height: 0.53,
            caption: "WEST GATE",
          });
          box(x, 4.69, 1.66, 8.52, 0.24, 3.46, panel, false, 0, "enamel");
          box(x, 4.44, 3.32, 8.61, 0.31, 0.2, pine);
          box(x, 4.61, 3.45, 8.59, 0.084, 0.084, "#dbc393");
          for (const side of sides) {
            at(x + side * 3.8, 1.67, -halfPi, () =>
              box(0, 3.81, 0, 3.47, 0.13, 0.13, steel, false, 0.41),
            );
            box(x + side * 2, 4.5, 2.48, 2.1, 0.14, 0.22, "#ffeed3", true);
          }
          light(x, 2.7, 5, 3.2, 0.28);
        } else {
          box(x, 2.56, 0.101, 6.78, 2.32, 0.067, dark);
          for (const i of [-1, 0, 1])
            box(
              x + i * 2.18,
              2.57,
              0.135,
              2.07,
              1.92,
              0.052,
              night && j !== -3 ? gold : pane,
              j !== -3,
              0,
              j !== -3 ? "occupied" : "window",
            );
          box(x, 1.57, 0.12, 6.86, 0.19, 0.08, stone);
          box(x, 1.46, 0.308, 6.97, 0.14, 0.625, trim);
          box(x, 3.06, 0.182, 6.67, 0.052, 0.086, dark);
          for (const i of [-1, 0, 1])
            box(x + i * 2.18, 2.57, 0.204, 0.043, 1.86, 0.077, panel);
          box(x, 3.91, 0.91, 7.2, 0.23, 1.89, "#458170", false, 0, "enamel");
          box(x, 3.72, 1.81, 7.2, 0.32, 0.11, pine);
          // Drain the awning into a leader pipe against the end pier.
          const dx = x + (j > 0 ? 3.58 : -3.58);
          box(dx, 3.721, 0.294, 0.207, 0.311, 0.253, pine);
          box(
            dx,
            1.88,
            0.233,
            0.121,
            3.47,
            0.148,
            "#52625a",
            false,
            0,
            "enamel",
          );
          for (const y of [0.43, 1.85, 3.32])
            box(dx, y, 0.204, 0.205, 0.052, 0.234, steel);
          box(dx, 0.152, 0.317, 0.149, 0.159, 0.32, pine);
          box(dx, 0.152, 0.481, 0.1, 0.102, 0.019, dark);
        }
      }
      if (j % 2) box(x, 2.43, 0.065, 0.66, 4.85, 0.15, trim);
      else box(x, 4.94, 0.065, 0.66, 0.84, 0.15, trim);
      box(x, 8.62, 0.21, 0.86, 7.61, 0.57, stone);
      box(x, 11.86, 0.21, 1.13, 0.54, 0.83, trim);
      box(x, 11.515, 0.21, 0.983, 0.151, 0.706, trim);
      if (Math.abs(j) >= 2) {
        const width = Math.abs(j) === 5 ? 3.85 : 7.74;
        const mid = x - (Math.abs(j) === 5 ? Math.sign(j) * 2.17 : 0);
        box(mid, 7.96, 0.142, width, 2.68, 0.21, panel);
        const n = width < 4 ? 2 : 4;
        for (let k = 0; k < n; k++)
          box(
            mid + width * ((k + 0.5) / n - 0.5),
            7.97,
            0.262,
            width / n - 0.16,
            2.16,
            0.13,
            night && (k + j) % 3 === 0 ? "#ceac74" : "#4f676a",
            (k + j) % 3 === 0,
            0,
            (k + j) % 3 === 0 ? "occupied" : "window",
          );
        box(mid, 6.58, 0.21, width + 0.44, 0.24, 0.58, trim);
      }
    }
    // Dimensional aluminum sign cabinet with an inset gold reveal.
    box(0, 8.01, 0.66, 30.48, 4.41, 0.52, panel);
    box(0, 8.01, 0.94, 30.17, 4.17, 0.18, "#d5b67b");
    box(0, 8.01, 1.04, 29.84, 3.85, 0.15, panel);
    box(0, 10.24, 1.11, 30.8, 0.24, 1.59, pine);
  });

  function mast(
    x: number,
    z: number,
    tx: number,
    tz: number,
    h: number,
    active: boolean,
  ) {
    const big = h > 22;
    const w = big ? 5.1 : 3.3;
    at(x, z, Math.atan2(tx - x, tz - z), () => {
      box(0, h / 2, 0, 0.32, h, 0.32, steel);
      box(0, 1.4, 0, 0.53, 2.8, 0.53, "#aca99c");
      for (const dy of [0, 0.75]) {
        box(0, h + dy, 0, w, 0.21, 0.27, dark);
        const n = big ? 7 : 4;
        for (let i = 0; i < n; i++) {
          const x = w * ((i + 0.5) / n - 0.5);
          box(x, h + dy, 0.23, 0.57, 0.58, 0.54, steel);
          box(
            x,
            h + dy,
            0.56,
            0.46,
            0.45,
            0.13,
            active ? "#fff4d6" : "#c5cacc",
            active,
          );
        }
      }
      if (active && big) box(0, h + 1.28, 0, 0.22, 0.28, 0.22, "#ff5d37", true);
    });
  }
  function fence(points: Point[], h: number, solid: boolean) {
    for (let i = 1; i < points.length; i++)
      along(points[i - 1], points[i], (length) => {
        if (solid) box(0, h / 2, 0, length + 0.08, h, 0.22, pine);
        box(0, h, 0, length + 0.1, 0.105, 0.13, solid ? "#d5ba6c" : steel);
        if (!solid) box(0, h * 0.4, 0, length, 0.06, 0.06, steel);
        const n = Math.ceil(length / 4.5);
        for (let k = 0; k < n; k++)
          box(length * (k / n - 0.5), h / 2, 0, 0.13, h, 0.14, dark);
      });
  }
  function stand(p: Point, q: Point, rows: number, covered: boolean) {
    along(p, q, (len) => {
      const width = rows * 0.83;
      shadow(len, width, rows * 0.49);
      for (let i = 0; i < rows; i++) {
        const z = width / 2 - (i + 0.5) * 0.83;
        box(
          0,
          (i * 0.47) / 2 + 0.27,
          z,
          len - 0.17,
          0.54 + i * 0.47,
          0.84,
          "#aab4b0",
        );
        box(
          0,
          i * 0.47 + 0.71,
          z,
          len - 0.36,
          0.27,
          0.45,
          i % 3 === 0 ? "#38685e" : "#306153",
        );
      }
      const n = Math.ceil(len / 5.5);
      const y = rows * 0.47 + 4.1;
      box(0, rows * 0.47 + 1, -width / 2, len, 0.1, 0.1, steel);
      for (let i = 0; i <= n; i++) {
        const x = len * (i / n - 0.5);
        const h = covered ? y : rows * 0.47 + 1;
        box(x, h / 2, -width / 2, 0.16, h, 0.16, steel);
        if (covered) box(x, y - 0.2, 0, 0.13, 0.18, width + 2.44, trim);
      }
      if (covered) hip(len + 0.6, width + 2.6, y + 0.1, 1.04, "#608378");
    });
  }
  // The three north diamonds share a concession building. Each fence meets
  // foul lines at the outfield, with the dugouts outside the playing area.
  at(1, -196.6, 0.18, () => pavilion(13.4, 12.2, 4.1, tile, stone));
  for (const [x, z, angle] of [
    [13, -184, 0],
    [-12.2, -184, -halfPi],
    [13, -207.5, halfPi],
  ]) {
    at(x, z, angle, () => {
      const arc: Point[] = [];
      for (let j = 0; j <= 21; j++)
        arc.push([
          67.4 * Math.cos((j * halfPi) / 21),
          67.4 * Math.sin((j * halfPi) / 21),
        ]);
      fence(arc, 2.28, true);
      fence(
        [
          [0, 67.4],
          [0, 4],
          [4, 0],
          [67.4, 0],
        ],
        2.81,
        false,
      );
      fence(
        [
          [0, 12],
          [0, 4],
          [4, 0],
          [12, 0],
        ],
        6.4,
        false,
      );
      for (const s of [0, 1]) {
        at(s ? -2.25 : 12, s ? 12 : -2.25, s ? halfPi : 0, () => {
          box(0, 1.25, 0, 11.8, 2.5, 3.25, "#657679");
          box(0, 2.54, 0, 12.6, 0.33, 4.15, "#426454");
        });
      }
      stand([21, -2.55], [31, -2.55], 4, true);
      stand([-2.55, 31], [-2.55, 21], 4, true);
      const active = z === -184;
      mast(-3, 49, 25, 26, 16.4, active);
      mast(49, -3, 25, 26, 16.4, active);
      if (active) light(26, 26, 42, 42, 1.14);
    });
  }
  // Enclosed west ballpark. The dark wall follows the actual asymmetrical
  // warning track and the fan of bleachers wraps around home plate.
  fence(
    [
      [-199, -29],
      [-153, -30],
      [-145, -22],
      [-139, -10],
      [-135, 1],
      [-134, 13],
      [-136, 27],
      [-141, 42],
      [-149, 55],
      [-158, 65],
      [-171, 75],
      [-184, 82],
      [-197, 87],
      [-214, 89],
      [-220, 89],
      [-230, 63],
    ],
    3.26,
    true,
  );
  fence(
    [
      [-230, 63],
      [-248, 26],
      [-259, 6],
      [-259, -10],
      [-253, -21],
      [-238, -29],
      [-199, -29],
    ],
    4.4,
    false,
  );
  fence(
    [
      [-254, 15],
      [-259, 6],
      [-259, -10],
      [-253, -21],
      [-238, -29],
      [-222, -29],
    ],
    10,
    false,
  );
  stand([-259, 32], [-269, 8], 10, false);
  stand([-269, 8], [-269, -10], 10, false);
  stand([-269, -10], [-258, -30], 11, true);
  stand([-258, -30], [-241, -39], 10, false);
  stand([-241, -39], [-215, -39], 9, false);
  for (const [a, b] of [
    [
      [-254, 22],
      [-260, 10],
    ],
    [
      [-238, -31.3],
      [-222, -31.3],
    ],
  ] as [Point, Point][])
    along(a, b, (len) => {
      shadow(len, 3.3, 2.1);
      box(0, 1.14, -1.47, len, 2.28, 0.21, "#5d6861");
      box(0, 1.04, -1.31, len, 0.82, 0.32, pine);
      box(0, 0.53, -0.74, len - 0.28, 0.3, 0.6, trim);
      box(0, 2.47, 0, len + 0.34, 0.37, 3.66, pine);
      for (const s of sides)
        box(s * (len / 2 - 0.17), 1.25, 0, 0.33, 2.5, 3.21, "#c6c3b0");
    });
  at(-240, 80, 0.42, () => pavilion(12.6, 26.8, 4.2, "#8bac9a", stone));
  at(-134, -63, 0, () => pavilion(18.6, 24.7, 6.3, "#b0c8d2", "#cad0c6"));
  at(-147, 58, -0.77, () => {
    for (const x of [-5, 5]) box(x, 3.35, 0, 0.37, 6.7, 0.37, dark);
    box(0, 8.37, 0, 13, 5.4, 0.63, pine);
    box(0, 8.36, -0.36, 11.9, 4.5, 0.16, "#283336");
    for (let j = -4; j <= 4; j++)
      box(j * 1.02, 8.46, -0.49, 0.49, 0.58, 0.12, "#e4ba65", true);
  });
  for (const [x, z] of [
    [-246, 56],
    [-266, 23],
    [-251, -25],
    [-209, -34],
    [-139, -2],
    [-129, 44],
  ])
    mast(x, z, -210, 20, 27.3, true);
  light(-202, 20, 83, 76, 0.85);
  light(-235, 3, 47, 42, 0.19);

  // Recreation building and the apartments east of the park.
  at(-61, -239.6, 0.016, () => {
    shadow(43, 39, 9);
    box(0, 4.2, 0, 41, 8.4, 38, "#d6d6c7");
    box(0, 8.39, 0, 42.4, 0.16, 39.6, "#9faaa8");
    hip(36.4, 30, 8.96, 2.1, "#adc4b8");
    for (const s of sides) {
      for (const x of [-18, -12, -6, 0, 6, 12, 18]) {
        box(x, 4.15, 19 * s, 0.52, 8.3, 0.65, "#a5a797");
        box(x + 1.6, 6.36, 19 * s, 2.2, 1.4, 0.19, pane);
      }
      box(s * 20.51, 4.1, 0, 0.18, 1.64, 30, pane);
      box(0, 1, 19 * s, 41, 2, 0.26, "#988775");
      box(0, 1.66, 19.4 * s, 4.5, 3.32, 0.64, dark);
      box(0, 3.5, 20 * s, 6.2, 0.32, 3.21, pine);
    }
    for (const s of sides)
      for (let i = -15; i < 17; i += 8)
        box(i, 9.13, s * 17.6, 3.4, 1.48, 2.38, "#d5d5c8");
  });
  at(-28, -327, 0, () => pavilion(9.2, 57, 4.2, tile, stone));
  at(-42, -348, 0, () => pavilion(33, 19, 5.2, tile, stone));
  // Open shelter on the park side of the south road.
  at(2, 116, 0, () => {
    shadow(14.5, 5, 3.5);
    box(0, 0.04, 0, 15, 0.12, 5.4, "#a7a397");
    // The shaded slab grounds the legs of the tables below the canopy.
    box(0.52, 0.099, -0.21, 13.61, 0.018, 4.98, night ? "#ad8f69" : "#777b78");
    for (const x of [-6, -2, 2, 6])
      for (const z of [-2, 2]) {
        box(x, 1.75, z, 0.19, 3.5, 0.19, pine);
        box(x, 0.41, z, 0.42, 0.82, 0.42, "#966851", false, 0, "brick");
      }
    for (const x of [-4, 0, 4]) {
      box(x, 0.109, 0, 2.78, 0.018, 1.97, night ? "#806c57" : "#666b68");
      box(x, 0.88, 0, 2.55, 0.09, 0.83, pine);
      for (const z of [-0.78, 0.78]) box(x, 0.51, z, 2.55, 0.09, 0.44, pine);
      for (const dx of [-0.94, 0.94]) {
        box(x + dx, 0.44, 0, 0.08, 0.88, 0.08, steel);
        box(x + dx, 0.36, 0, 0.08, 0.1, 1.68, steel);
        for (const z of [-0.78, 0.78])
          box(x + dx, 0.29, z, 0.08, 0.58, 0.08, steel);
      }
      box(x, 3.11, 0, 1.08, 0.09, 0.24, "#e1ce99", true);
    }
    hip(14.5, 5.2, 3.5, 0.87, tile);
    light(0, 0, 9, 4, 0.52);
  });
  at(60, 141, 0, () => pavilion(9.2, 8.6, 3.7, tile, stone));
  const apartments = [
    [122, -178, 14, 106, 0],
    [171, -230, 94, 15, 0],
    [186, -225, 8, 48, 0],
    [113, -327, 11, 35, 0.06],
    [148, -330, 11, 36, 0.38],
    [177, -319, 10, 20, 0.25],
    [129, -285, 38, 11, -0.32],
    [173, -279, 39, 12, 0],
    [208, -300, 11, 38, -0.08],
    [264, -151, 9, 89, -0.11],
    [282, -212, 9, 57, 0.28],
    [297, -234, 12, 51, 0.35],
    [315, -309, 63, 12, 0],
    [322, -273, 52, 11, -0.06],
    [332, -142, 52, 10, 0],
    [315, -110, 63, 10, 0],
    [330, -44, 16, 59, 0.015],
    [332, 207, 15, 63, 0],
    [331, 303, 15, 79, 0],
  ];
  for (const [i, [x, z, w, d, yaw]] of apartments.entries())
    at(x, z, yaw, () =>
      pavilion(
        w,
        d,
        7.54,
        i < 3 ? "#afa99c" : i < 8 ? "#a18570" : "#85817a",
        stone,
        2,
      ),
    );

  const homes = [
    [211, 46, 16, 9, 0],
    [166, 67, 13, 11, 0.27],
    [139, 71, 15, 10, 0.1],
    [122, 139, 17, 10, 0.18],
    [153, 127, 15, 11, 0.45],
    [174, 115, 19, 9, 0.41],
    [163, 170, 14, 10, -0.83],
    [154, 195, 14, 10, -0.5],
    [161, 149, 12, 8, 0.47],
    [183, 151, 14, 9, 0.59],
    [207, 139, 15, 10, 0.4],
    [228, 129, 16, 12, 0.07],
    [233, 178, 13, 14, 0.04],
    [239, 202, 12, 15, 0],
    [124, 218, 16, 12, 0],
    [-169, 201, 19, 13, 0],
    [-135, 211, 25, 35, 0.04],
    [-146, 226, 14, 11, 0],
    [-224, -120, 17, 13, 0],
    [-252, -125, 16, 10, 0],
    [-302, -56, 13, 9, 0],
    [-270, -306, 22, 16, 0.01],
    [-192, -264, 16, 9, 0],
    [-135, -207, 14, 7, 0],
    [-303, -241, 15, 10, 0],
    [-257, -185, 71, 7, 0],
    [-327, 27, 17, 20, 0],
    [-324, 235, 22, 18, 0],
    [-263, 263, 47, 11, 0],
    [-224, 251, 10, 30, 0],
  ];
  for (const x of [156, 201, 237, 282]) {
    for (let z = x === 156 ? 219 : 226; z <= 352; z += 23)
      homes.push([x, z, 11.6, 16.3, 0.02]);
  }
  const shingles = [
    "#706d6a",
    "#99978e",
    "#d2d4d2",
    "#9a8274",
    "#716862",
    "#8a6f61",
    "#c0c5c1",
  ];
  homes.forEach(([x, z, w, d, yaw], i) =>
    at(x, z, yaw, () => {
      pavilion(
        w,
        d,
        3.28 + (i % 4) * 0.2,
        shingles[(i * 13 + (i % 4)) % shingles.length],
        i % 3 ? stone : "#bdc1b2",
      );
      if (i % 3 === 0 && w > 12)
        at(w * 0.2, d * 0.5 + 0.45, 0, () =>
          pavilion(5, 4, 2.82, shingles[i % 7], stone),
        );
      else box(0, 3.95, 0, 1.04, 1.89, 1.07, "#926550");
    }),
  );

  // Six draws at night, five by day. No per-frame changes or per-lamp
  // lights. Local face normals stay aligned to each rotated structure.
  const masonry = new T.MeshBasicMaterial({ toneMapped: false });
  facade.coat(masonry, "masonry");
  const bulk = new T.InstancedMesh(
    new T.BoxGeometry(),
    masonry,
    matrices.length,
  );
  bulk.geometry.setAttribute(
    "covering",
    new T.InstancedBufferAttribute(new Float32Array(finishes), 1),
  );
  matrices.forEach((m, i) => {
    bulk.setMatrixAt(i, m);
    bulk.setColorAt(i, colors[i]);
  });
  group.add(bulk);
  const parts: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [bulk];
  function surface(
    verts: number[],
    colors: number[],
    options: T.MeshBasicMaterialParameters,
    rgba = false,
  ) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute(
      "color",
      new T.Float32BufferAttribute(colors, rgba ? 4 : 3),
    );
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      ...options,
    });
    if (verts === faces) {
      geo.computeVertexNormals();
      facade.coat(mat, "roof");
    }
    mat.forceSinglePass = true;
    const mesh = new T.Mesh(geo, mat);
    parts.push(mesh);
    group.add(mesh);
  }
  // The gatehouse, gallery and grandstand signs share one mipmapped atlas.
  let lettering: T.CanvasTexture | undefined;
  let paving: T.CanvasTexture | undefined;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    const labels = [...new Set(plaques.map((p) => p.caption))];
    const atlasHeight = 208 + Math.ceil(labels.length / 4) * 56;
    canvas.width = 2048;
    canvas.height = atlasHeight * 2;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(2, 2);
      const sign = ctx.createLinearGradient(0, 0, 0, 208);
      for (const t of [0, 0.385]) {
        sign.addColorStop(t, night ? "#071c19" : "#122e28");
        sign.addColorStop(t + 0.07, night ? "#10352c" : "#1e4b3e");
        sign.addColorStop(t + 0.36, night ? "#154436" : "#295c4f");
      }
      ctx.fillStyle = sign;
      ctx.fillRect(0, 0, 1024, atlasHeight);
      for (let i = 1; i < 8; i++) {
        ctx.fillStyle = "#00180d35";
        ctx.fillRect(128 * i, 0, 1.2, 208);
        ctx.fillStyle = "#b8c89826";
        ctx.fillRect(128 * i + 1.2, 0, 1.1, 208);
      }
      ctx.shadowColor = night ? "#ffbc789a" : "#08150ce8";
      ctx.shadowBlur = night ? 15 : 5;
      ctx.shadowOffsetX = night ? 0 : 4;
      ctx.shadowOffsetY = night ? 0 : 6;
      ctx.fillStyle = night ? "#ffebbd" : "#faf4da";
      ctx.font = "bold 62px Arial, sans-serif";
      const title = "SPEC MARTIN STADIUM";
      const widths = Array.from(title, (c) => ctx.measureText(c).width);
      const tracking =
        (876 - widths.reduce((a, b) => a + b, 0)) / (title.length - 1);
      let start = 74;
      for (let i = 0; i < title.length; i++) {
        ctx.fillText(title[i], start, 62);
        start += widths[i] + tracking;
      }
      ctx.font = "900 95px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#102e28";
      ctx.fillText("STETSON HATTERS", 516, 183, 945);
      ctx.fillStyle = night ? "#ffedc5" : "#f2f1df";
      ctx.fillText("STETSON HATTERS", 512, 178, 945);
      ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
      for (const [i, caption] of labels.entries()) {
        const x = (i % 4) * 256,
          y = 208 + Math.floor(i / 4) * 56;
        ctx.fillStyle = night ? "#0c312a" : "#153d34";
        ctx.fillRect(x, y, 256, 56);
        ctx.strokeStyle = night ? "#d5ab71" : "#c8b07e";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x + 7, y + 5, 242, 46);
        ctx.font = "bold 28px Arial, sans-serif";
        ctx.fillStyle = night ? "#ffe7ac" : "#eae4cf";
        ctx.fillText(caption, x + 128, y + 38, 214);
      }
      lettering = new T.CanvasTexture(canvas);
      lettering.anisotropy = 4;
      lettering.colorSpace = T.SRGBColorSpace;
      const vertices: number[] = [],
        uvs: number[] = [];
      function nameplate(
        x: number,
        y: number,
        z: number,
        yaw: number,
        width: number,
        height: number,
        hatters = false,
        label = -1,
      ) {
        at(x, z, yaw, () => {
          for (const [u, v] of [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
            [1, 1],
            [0, 1],
          ]) {
            const p = point((u - 0.5) * width, y + (v - 0.5) * height, 0);
            vertices.push(p.x, p.y, p.z);
            const atlasY =
              label >= 0
                ? 210 + 56 * Math.floor(label / 4) + (1 - v) * 52
                : hatters
                  ? 80 + (1 - v) * 128
                  : (1 - v) * 80;
            uvs.push(
              label >= 0 ? ((label % 4) * 256 + 2 + u * 252) / 1024 : u,
              1 - atlasY / atlasHeight,
            );
          }
        });
      }
      for (const { center, yaw, width, height, caption } of plaques)
        nameplate(
          center.x,
          center.y,
          center.z,
          yaw,
          width,
          height,
          false,
          labels.indexOf(caption),
        );
      nameplate(4, 4.99, 91.96, 0, 18.52, 1.26);
      nameplate(2, 4.99, -82.91, Math.PI, 18.08, 1.26);
      nameplate(-57.13, 13.5, 1.4, -halfPi, 15.2, 1);
      nameplate(-58.02, 8.01, 0, -halfPi, 29.7, 3.76, true);
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      const mesh = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ map: lettering, toneMapped: false }),
      );
      parts.push(mesh);
      group.add(mesh);
    }
  }
  // Offset the pavers in alternate courses. The textured forecourt
  // ends just shy of the sidewalk and stays under the ticket-office steps.
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#7c7063";
      ctx.fillRect(0, 0, 512, 512);
      const bricks = [
        "#b48d73",
        "#a9826d",
        "#bf937d",
        "#a17c62",
        "#986f5c",
        "#aa8571",
      ];
      let seed = 358;
      for (let row = 0; row < 64; row++)
        for (let col = -1; col < 32; col++) {
          seed = (seed * 16807) % 2147483647;
          ctx.fillStyle = bricks[seed % bricks.length];
          ctx.fillRect(col * 16 + (row % 2) * 8, row * 8, 15, 7);
        }
      ctx.fillStyle = "#d5c6a8";
      ctx.fillRect(0, 464, 512, 13);
      ctx.fillRect(0, 0, 14, 512);
      const gradient = ctx.createLinearGradient(0, 120, 0, 450);
      gradient.addColorStop(0, "#13161599");
      gradient.addColorStop(1, "#13161500");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 512, 512);
      paving = new T.CanvasTexture(canvas);
      paving.anisotropy = 4;
      paving.colorSpace = T.SRGBColorSpace;
      paving.wrapS = T.RepeatWrapping;
      paving.repeat.x = 12;
      const geo = new T.PlaneGeometry(88, 8.4)
        .rotateX(-halfPi)
        .translate(9, 0.001, 95.4);
      const mesh = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({
          map: paving,
          toneMapped: false,
        }),
      );
      facade.coat(mesh.material, "forecourt");
      parts.push(mesh);
      group.add(mesh);
    }
  }
  surface(faces, tints, {});
  surface(
    shadows,
    opacity,
    { side: T.DoubleSide, depthWrite: false, transparent: true },
    true,
  );
  if (night)
    surface(pools, lux, {
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendSrc: T.DstColorFactor,
      blendDst: T.OneFactor,
    });
  return {
    group,
    setReflection: facade.setReflection,
    setDetail: facade.setDetail,
    dispose() {
      facade.dispose();
      parts.forEach((p) => {
        p.geometry.dispose();
        p.material.dispose();
      });
      lettering?.dispose();
      paving?.dispose();
      bulk.dispose();
    },
  };
}
