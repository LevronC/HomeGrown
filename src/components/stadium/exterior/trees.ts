import * as T from "three";

const tau = Math.PI * 2;
const { sin, cos } = Math;

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// Tiny mipmapped cutouts, shared across every branch. No image request or canvas.
function cutout(
  size: number,
  draw: (x: number, y: number) => [number, number],
) {
  const bytes = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [light, alpha] = draw(
      ((i % size) + 0.5) / size,
      (Math.floor(i / size) + 0.5) / size,
    );
    bytes[4 * i] = bytes[4 * i + 1] = bytes[4 * i + 2] = light * 255;
    bytes[4 * i + 3] = alpha * 255;
  }
  const texture = new T.DataTexture(bytes, size, size);
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Smaller groups of sunlit leaves on the tips, clumps of shaded leaves behind.
function oakSpray() {
  const random = seeded(782);
  const size = 128;
  const pixels = new Uint8Array(size * size);
  for (let i = 0; i < 100; ++i) {
    const angle = i * 2.4;
    const r = Math.sqrt(random()) * 48;
    const x = 64 + cos(angle) * r;
    const y = 64 + sin(angle) * r;
    const value = 60 + 108 * random();
    for (let j = 0; j < 32; ++j) {
      const a = random() * tau;
      const d = random() * 13;
      const u = Math.round(x + d * cos(a));
      const v = Math.round(y + d * sin(a));
      const radius = 1 + 1.95 * random();
      const light = value + 12 * sin(a) + 73 * random();
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          if (dx * dx + 1.7 * dy * dy < radius * radius)
            pixels[(v + dy) * size + u + dx] = light;
    }
  }
  return cutout(size, (x, y) => {
    const value = pixels[Math.floor(y * size) * size + Math.floor(x * size)];
    return [value ? value / 255 : 0.48, value ? 1 : 0];
  });
}

function feather() {
  return cutout(128, (x, y) => {
    const d = Math.abs(x * 2 - 1);
    const w = Math.pow(sin(Math.PI * y), 0.63) * (1.27 - 0.58 * y);
    const rib = d < 0.054 * (1 - y) + 0.014;
    const phase = y * 18 - d * (1.5 + 0.8 * y) + (x < 0.5 ? 0.36 : 0);
    const split = phase - Math.floor(phase);
    const length = w * (0.81 + 0.19 * cos(8 * Math.floor(phase)));
    const leaflet = d < length && split > 0.18 + 0.65 * d;
    return [rib ? 0.84 : 1 - 0.5 * split, rib || leaflet ? 1 : 0];
  });
}

function barkTexture(palm: boolean) {
  const random = seeded(74);
  const texture = cutout(64, (u, v) => {
    const grain = random() * 0.36;
    const ridge = palm
      ? sin(9 * tau * v + 0.5 * cos(7 * tau * u))
      : sin(13 * tau * u + 1.2 * cos(18 * tau * u + tau * v));
    return [0.46 + 0.17 * ridge + grain, 1];
  });
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

function shade() {
  const random = seeded(138);
  return cutout(64, (u, v) => {
    const x = 2 * u - 1,
      y = 2 * v - 1;
    const a = Math.atan2(y, x);
    const lobes = 1 + 0.12 * sin(7 * a) + 0.08 * cos(13 * a);
    const radius =
      Math.hypot(x, y) * lobes + 0.06 * sin(x * 21 + y * 6) * cos(y * 18);
    return [
      1,
      (1 - T.MathUtils.smoothstep(radius, 0.17, 0.86)) *
        (0.78 + 0.22 * random()),
    ];
  });
}

class Surface {
  private points: number[] = [];
  private uv: number[] = [];
  private indices: number[] = [];

  vertex(point: T.Vector3, u: number, v: number) {
    this.points.push(point.x, point.y, point.z);
    this.uv.push(u, v);
    return this.points.length / 3 - 1;
  }

  quad(i: number, j: number, k: number, l: number) {
    this.indices.push(i, j, k, k, j, l);
  }

  // Buttress at the ground, a slight bend, and boughs tapering into twigs.
  limb(
    start: T.Vector3,
    end: T.Vector3,
    base: number,
    tip: number,
    sides: number,
  ) {
    const axis = end.clone().sub(start).normalize();
    // Keep the rings in the same horizontal plane at a trunk join.
    if (axis.y > 0.95) axis.set(0, 1, 0);
    const a = new T.Vector3(1, 0, 0).cross(axis).normalize();
    const b = axis.clone().cross(a);
    const offset = this.points.length / 3;
    for (let j = 0; j < sides; j++) {
      const t = (j * tau) / sides;
      const delta = a.clone().multiplyScalar(cos(t)).addScaledVector(b, sin(t));
      this.vertex(
        start.clone().addScaledVector(delta, base),
        cos(t),
        start.y * 0.45,
      );
      this.vertex(
        end.clone().addScaledVector(delta, tip),
        cos(t),
        end.y * 0.45,
      );
      const i = offset + j * 2,
        k = offset + ((j + 1) % sides) * 2;
      this.quad(i, k, i + 1, k + 1);
    }
  }

  finish() {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.Float32BufferAttribute(this.points, 3),
    );
    geometry.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    return geometry;
  }
}

function oak() {
  const bark = new Surface(),
    leaves = new Surface();
  const random = seeded(68);
  const root = new T.Vector3();
  const trunk = new T.Vector3(0.09, 0.85, 0);
  const fork = new T.Vector3(-0.19, 3.52, -0.19);
  bark.limb(root, trunk, 0.67, 0.44, 7);
  bark.limb(trunk, fork, 0.46, 0.38, 7);
  // Intersecting sprays at different angles give a canopy from the pitch,
  // from the air and on the way between, without rotating toward the camera.
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const branch = new T.Vector3(sin(a), 0, cos(a));
    const elbow = fork.clone().addScaledVector(branch, i ? 2.7 : 0.62);
    elbow.y = 5.6 + random() * 1.5;
    const tip = branch.clone().multiplyScalar(i ? 4.1 + random() : 0.4);
    tip.y = i ? 8.6 + 2.3 * random() : 12;
    const split = fork.clone().lerp(trunk, 0.52 * random());
    const turn = new T.Vector3(cos(a), 0, -sin(a));
    elbow.addScaledVector(turn, sin(3.1 * a + 2) * 1.67);
    bark.limb(split, elbow.clone().lerp(split, -0.05), 0.27, 0.18, 4);
    bark.limb(elbow.clone().lerp(tip, -0.05), tip, 0.19, 0.05, 4);
    if (i % 2) {
      const twig = tip.clone().addScaledVector(turn, -2.55);
      bark.limb(elbow, twig, 0.12, 0.033, 3);
    }
    for (let j = 0; j < 6; j++) {
      const azimuth = a + j * 2.4;
      const r = 3.7 + random() * 1.5;
      const pitch = j < 3 ? random() - 0.6 : 0.9 + 0.9 * random();
      const right = new T.Vector3(
        cos(azimuth),
        0,
        -sin(azimuth),
      ).multiplyScalar(r);
      const up = new T.Vector3(
        sin(azimuth) * sin(pitch),
        cos(pitch),
        cos(azimuth) * sin(pitch),
      );
      up.multiplyScalar(r * (j < 3 ? 0.86 : 1));
      const p = tip.clone().addScaledVector(up, -1);
      p.y += j < 3 ? random() - 0.5 : j - 3.45;
      p.x += random() * 2 - 1;
      p.z += random() * 2 - 1;
      const q = p.clone().addScaledVector(up, 2);
      const start = leaves.vertex(p.clone().sub(right), 0, 0);
      leaves.vertex(p.add(right), 1, 0);
      leaves.vertex(q.clone().sub(right), 0, 1);
      leaves.vertex(q.add(right), 1, 1);
      leaves.quad(start, start + 1, start + 2, start + 3);
    }
  }
  return { bark: bark.finish(), leaves: leaves.finish(), map: oakSpray() };
}

function palm() {
  const bark = new Surface(),
    leaves = new Surface();
  const random = seeded(112);
  let start = new T.Vector3();
  for (let i = 1; i <= 7; ++i) {
    const end = new T.Vector3(0.49 * sin(i * 0.42), 2 * i, 0.14 * i);
    bark.limb(start, end, i === 1 ? 0.38 : 0.21, i === 7 ? 0.31 : 0.2, 7);
    start = end;
  }
  // Each pinna follows a folded surface across the frond. Drooping old
  // fronds sit below shorter upright new growth.
  for (let i = 0; i < 23; ++i) {
    const a = i * 2.4;
    const reach = (3 + random() * 1.25) * (i < 16 ? 1 : 0.72);
    const rise = i * 0.265 + random() * 0.82 - 3.72;
    const turn = 0.34 * sin(i * 0.75);
    for (let j = 0; j <= 6; ++j) {
      const t = j / 6;
      const p = start.clone();
      p.x += reach * t * cos(a + t * turn);
      p.z += reach * t * sin(a + t * turn);
      p.y += 5.5 * t * (1 - t) + rise * t;
      const wing = new T.Vector3(-sin(a), 0, cos(a)).multiplyScalar(0.84);
      const mid = leaves.vertex(p, 0.5, t);
      p.y -= 0.36 * sin(Math.PI * t);
      leaves.vertex(p.clone().sub(wing), 0, t);
      leaves.vertex(p.add(wing), 1, t);
      if (j > 0) {
        leaves.quad(mid - 2, mid - 3, mid + 1, mid);
        leaves.quad(mid - 3, mid - 1, mid, mid + 2);
      }
    }
  }
  return { bark: bark.finish(), leaves: leaves.finish(), map: feather() };
}

type Tree = {
  x: number;
  z: number;
  height: number;
  width: number;
  yaw: number;
  hue: number;
};

function grove() {
  const random = seeded(62);
  const palms: Tree[] = [],
    oaks: Tree[] = [];
  function add(x: number, z: number, height: number, isPalm = false) {
    const width = isPalm
      ? 0.86 + 0.28 * random()
      : (height / 15) * (0.8 + 0.48 * random());
    const species = isPalm ? palms : oaks;
    species.push({ x, z, height, width, yaw: random() * tau, hue: random() });
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      add(42 * side, 68 * end, 17 + random() * 2, true);
      add(52 * side, 54 * end, 14 + random() * 2, true);
      add(52 * side, 71 * end, 15);
      add(55 * side, 61 * end, 18);
    }
    for (let i = -5; i <= 5; i++) {
      if (side < 0 && Math.abs(i) < 2) continue;
      add(side * 65.3, 13 * i + 0.35 * random(), 10.3 + random() * 4.7, true);
    }
  }
  // Centre lines and widths of tree belts traced in metres from the same
  // orthophoto as the ground. Leave the road crossings and diamonds clear.
  function belt(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    spacing: number,
    height: number,
    scatter = 3,
  ) {
    const count = Math.max(
      1,
      Math.round(Math.hypot(x1 - x0, z1 - z0) / spacing),
    );
    for (let j = 0; j <= count; j++) {
      const t = (j + 0.33 * (random() - 0.5)) / count;
      const x = x0 + t * (x1 - x0) + scatter * (random() - 0.5);
      const z = z0 + t * (z1 - z0) + scatter * (random() - 0.5);
      add(x, z, height * (0.72 + random() * 0.52));
    }
  }
  belt(-92, -69, -85, 77, 13, 11);
  // Leave gaps in the street trees for the driveway and the sightline
  // from the west pavement to the main entrance.
  for (const tree of oaks) {
    if (tree.x > -81) continue;
    if (Math.abs(tree.z) < 7) tree.z = -7.4;
    if (tree.z > 7 && tree.z < 17) {
      tree.z = 8.9;
      tree.width *= 0.82;
      tree.height *= 0.84;
    }
    if (tree.z > 17 && tree.z < 29) tree.z = 30.8;
    if (tree.z > 36 && tree.z < 42) tree.z = 43.8;
  }
  belt(-121, -26, -120, 88, 14, 14, 6);
  belt(-146, 91, -136, 53, 13, 11);
  belt(-288, -83, -226, -78, 15, 11);
  belt(-303, 23, -288, -47, 14, 15, 8);
  belt(-68, -100, -29, -101, 17, 10);
  belt(28, -102, 68, -101, 16, 10);
  belt(69, 122, 70, 166, 12, 13);
  belt(-82, 163, -80, 245, 12, 15, 6);
  belt(-56, 235, 75, 244, 12, 16, 12);
  belt(-111, 131, -110, 228, 17, 13);
  belt(-115, 245, -118, 315, 14, 14);
  belt(-151, -209, -143, -319, 14, 16, 10);
  belt(-286, -259, -136, -306, 13, 17, 15);
  belt(-298, -279, -139, -319, 14, 17, 20);
  belt(-291, -144, -234, -134, 17, 15, 12);
  belt(109, 111, 110, 296, 16, 14, 7);
  belt(284, 95, 305, 291, 13, 17, 16);
  belt(250, -234, 225, -102, 11, 20, 18);
  belt(203, -201, 196, -108, 13, 18, 17);
  belt(148, -113, 221, -106, 14, 12, 12);
  // Dense woodland east of the stadium, tapering toward the southern homes.
  for (let row = 0; row < 10; row++) {
    const z = row * 12 - 72;
    belt(
      110 + Math.max(0, z - 14),
      z,
      305 - Math.max(0, z),
      z,
      13,
      18 + random() * 3,
      10,
    );
  }
  belt(105, 26, 115, 59, 11, 14);
  belt(117, 37, 170, 45, 12, 14, 6);
  // Shade trees between houses and along the school and apartment grounds.
  belt(172, 189, 172, 343, 20, 14, 9);
  belt(213, 221, 218, 337, 19, 12, 7);
  belt(250, 218, 250, 340, 23, 16, 8);
  belt(139, 237, 136, 341, 17, 14, 7);
  belt(100, -236, 102, -333, 19, 14, 5);
  belt(181, -145, 149, -139, 10, 13);
  belt(-235, 174, -280, 186, 14, 13);
  belt(-274, 214, -312, 198, 18, 16);
  belt(104, -64, 105, 8, 12, 7, 4);
  for (const [x, z] of [
    [133, 112],
    [157, 103],
    [142, 147],
    [186, 169],
    [135, 196],
    [251, 118],
    [262, 98],
  ]) {
    add(x, z, 8 + random() * 9);
  }
  add(41, 124, 10, true);
  add(44, 125, 8.2, true);
  add(-28, 119, 11.2, true);
  return { palms, oaks };
}

export function makeTrees(night: boolean) {
  const group = new T.Group();
  group.name = "DeLand live oaks and palms";
  const wind = { value: 0 };
  const { palms, oaks } = grove();
  const warm = new T.Color(0.36, 0.33, 0.28),
    cool = new T.Color(0.12, 0.18, 0.25);
  const shadowMap = shade();
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: shadowMap,
      color: "#08131b",
      opacity: night ? 0.47 : 0.58,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
    }),
    (oaks.length + palms.length) * 2,
  );
  group.add(shadow);
  const matrix = new T.Matrix4(),
    scale = new T.Vector3();
  let index = 0;
  function plant(trees: Tree[], isPalm: boolean) {
    const model = isPalm ? palm() : oak();
    const bark = barkTexture(isPalm);
    const trunks = new T.InstancedMesh(
      model.bark,
      new T.MeshBasicMaterial({
        map: bark,
        color: night ? "#393932" : isPalm ? "#87765d" : "#776657",
        toneMapped: false,
        side: T.DoubleSide,
      }),
      trees.length,
    );
    const canopy = new T.InstancedMesh(
      model.leaves,
      new T.MeshBasicMaterial({
        map: model.map,
        alphaTest: isPalm ? 0.45 : 0.38,
        toneMapped: false,
        side: T.DoubleSide,
      }),
      trees.length,
    );
    trunks.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <color_vertex>",
        `
        #include <color_vertex>
        vec3 outward = normalize(mat3(instanceMatrix)*normal);
        float shade = .42 + .32*dot(outward, vec3(-.85,.2,.48));
        float reach = min(1., position.y*.4);
        vColor.rgb *= shade * (.4+.6*reach) + vec3(.022,.026,.035);
      `,
      );
    };
    canopy.material.onBeforeCompile = (shader) => {
      shader.uniforms.wind = wind;
      shader.vertexShader =
        "uniform float wind;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
          #include <begin_vertex>
          vec3 origin = instanceMatrix[3].xyz;
          float phase = wind + .18*origin.x + .13*origin.z;
          float edge = min(length(position.xz)*.27, 1.);
          transformed.y += edge * (.075*sin(phase + position.x) + .046*cos(phase*1.74+position.z));
          transformed.x += .075*edge*sin(phase*.6);
          vec3 p = mat3(instanceMatrix)*position;
          float crown = smoothstep(5., 15., position.y);
          float direct = dot(normalize(p.xz + vec2(.01)), vec2(-.854, .52));
          float edgeLight = .98 + .29 * sin(position.x * 3.2 + position.z * 5.7);
          vColor.rgb *= (.15 + 1.28*crown + direct*(.13+.71*crown))*edgeLight;
          vec3 viewDir = normalize(cameraPosition - origin - p);
          float facing = abs(dot(normalize(mat3(instanceMatrix)*normal), viewDir));
          vColor.a *= .3 + .7*smoothstep(.0,.16,facing);
        `,
        );
    };
    const colors = isPalm
      ? ["#667b3a", "#546e3d", "#507343", "#657a3e"]
      : ["#6b8047", "#536e40", "#688255", "#718851", "#4d6b49"];
    trees.forEach(({ x, z, height, width, yaw, hue }, i) => {
      matrix.makeRotationY(yaw).scale(scale.set(width, height / 15, width));
      matrix.setPosition(x, -0.02, z);
      trunks.setMatrixAt(i, matrix);
      canopy.setMatrixAt(i, matrix);
      trunks.setColorAt(i, new T.Color().setScalar(0.65 + 0.59 * hue));
      const color = new T.Color(colors[Math.floor(hue * colors.length)]);
      if (night) {
        // Warm spill around the gates and cooler ambient light in woodland.
        const gate = Math.abs(x) < 82 && Math.abs(z) < 100;
        color.multiply(gate ? warm : cool);
      }
      canopy.setColorAt(i, color);

      // Two ground decals share one batch. Contact stays under the trunk,
      // while the broad projection follows the same sun as the streetlights.
      const radius = width * (isPalm ? 4.2 : 10);
      const offset = night ? 0 : height * 0.52;
      const contact = isPalm ? 1.05 : radius * 0.67;
      const stem = isPalm ? offset : 0;
      matrix
        .makeRotationY(0.55)
        .scale(scale.set(contact + stem * 0.73, 1, contact));
      matrix.setPosition(x + stem * 0.44, 0.016, z - stem * 0.27);
      shadow.setMatrixAt(index++, matrix);
      matrix
        .makeRotationY(0.55)
        .scale(scale.set(radius + offset * 0.22, 1, radius));
      matrix.setPosition(x + offset, 0.016, z - offset * 0.6);
      shadow.setMatrixAt(index++, matrix);
    });
    group.add(trunks, canopy);
    return () => {
      model.map.dispose();
      bark.dispose();
      for (const batch of [trunks, canopy]) {
        batch.geometry.dispose();
        batch.material.dispose();
        batch.dispose();
      }
    };
  }
  const disposePalms = plant(palms, true),
    disposeOaks = plant(oaks, false);
  return {
    group,
    update(time: number) {
      wind.value = time;
    },
    dispose() {
      disposePalms();
      disposeOaks();
      shadowMap.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
      shadow.dispose();
    },
  };
}
