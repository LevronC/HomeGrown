import * as T from "three";

// Bind-space profiles in metres. Two-bone blends at each joint keep the kit continuous.
export function buildPlayer(print: T.Texture) {
  const skin = "#693b2d",
    jersey = "#087253",
    trim = "#f5f5e7",
    boot = "#191d21";
  const bones: T.Bone[] = [];
  function joint(
    name: string,
    parent: T.Bone | null,
    x: number,
    y: number,
    z = 0,
  ) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent?.add(b);
    bones.push(b);
    return b;
  }
  const pelvis = joint("pelvis", null, 0, 0.95);
  const spine = joint("spine", pelvis, 0, 0.085);
  const neck = joint("neck", spine, 0, 0.548);
  const head = joint("head", neck, 0, 0.108);
  const pos: number[] = [],
    colors: number[] = [],
    ids: number[] = [],
    weights: number[] = [],
    indices: number[] = [];
  type Ring = [number, number, number, string, number?, number?];
  function profile(x: number, a: T.Bone, b: T.Bone, rings: Ring[]) {
    const sides = 24;
    rings.forEach(([y, w, d, c, mix = 0, z = 0], r) => {
      for (let j = 0; j < sides; j++) {
        const theta = (j * 2 * Math.PI) / sides;
        const i = pos.length / 3,
          next = j === sides - 1 ? i - j : i + 1;
        pos.push(x + w * Math.cos(theta), y, z + d * Math.sin(theta));
        const stripe = c === jersey && x === 0 && (j === 0 || j === 12);
        colors.push(...new T.Color(stripe ? "#b4d89b" : c).toArray());
        ids.push(bones.indexOf(a), bones.indexOf(b), 0, 0);
        weights.push(1 - mix, mix, 0, 0);
        if (r) indices.push(i - sides, i, next, next, next - sides, i - sides);
      }
    });
  }
  profile(0, pelvis, spine, [
    [0.83, 0.12, 0.082, trim],
    [0.89, 0.197, 0.129, trim],
    [0.99, 0.185, 0.128, trim, 0.25],
    [0.994, 0.196, 0.14, jersey, 0.3],
    [1.035, 0.203, 0.14, jersey, 0.55],
    [1.1, 0.181, 0.12, jersey, 0.8],
    [1.36, 0.228, 0.149, jersey, 1],
    [1.475, 0.245, 0.135, jersey, 1],
    [1.51, 0.202, 0.118, jersey, 1],
    [1.551, 0.1, 0.089, jersey, 1],
    [1.557, 0.096, 0.087, trim, 1],
    [1.57, 0.08, 0.077, trim, 1],
  ]);
  profile(0, neck, head, [
    [1.54, 0.079, 0.071, skin],
    [1.645, 0.068, 0.069, skin, 0.4],
    [1.68, 0.078, 0.08, skin, 1],
  ]);
  profile(0, head, head, [
    [1.592, 0.03, 0.04, skin, 0, -0.055],
    [1.62, 0.075, 0.084, skin, 0, -0.026],
    [1.69, 0.098, 0.117, skin],
    [1.757, 0.102, 0.12, skin],
    [1.807, 0.088, 0.1, skin],
    [1.846, 0.025, 0.025, skin],
  ]);
  profile(0, head, head, [
    [1.705, 0.092, 0.065, "#211817", 0, 0.063],
    [1.75, 0.104, 0.09, "#191515", 0, 0.037],
    [1.81, 0.091, 0.101, "#201918"],
    [1.843, 0.066, 0.079, "#201918"],
    [1.855, 0, 0, "#201918"],
  ]);
  function oval(
    parent: T.Bone,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) {
    const mesh = new T.Mesh(
      new T.SphereGeometry(1, 14, 10),
      new T.MeshStandardMaterial({ color }),
    );
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    parent.add(mesh);
  }
  oval(head, 0, -0.01, -0.117, 0.019, 0.026, 0.018, skin);
  oval(head, 0, -0.071, -0.095, 0.047, 0.021, 0.012, "#261819");
  const limbs = [-1, 1].map((s) => {
    oval(head, s * 0.099, 0.003, 0.004, 0.017, 0.036, 0.019, skin);
    oval(head, s * 0.041, 0.019, -0.11, 0.014, 0.006, 0.008, "#241819");
    oval(head, s * 0.042, 0.036, -0.11, 0.028, 0.006, 0.006, "#231718");
    const hip = joint("hip" + s, pelvis, s * 0.105, 0);
    const knee = joint("knee" + s, hip, 0, -0.45);
    const ankle = joint("ankle" + s, knee, 0, -0.413);
    const shoulder = joint("shoulder" + s, spine, s * 0.238, 0.425);
    const elbow = joint("elbow" + s, shoulder, 0, -0.319);
    const wrist = joint("wrist" + s, elbow, 0, -0.256);
    profile(s * 0.105, hip, knee, [
      [0.061, 0.046, 0.05, boot, 1],
      [0.13, 0.043, 0.054, jersey, 1],
      [0.29, 0.067, 0.079, jersey, 1, 0.018],
      [0.384, 0.067, 0.069, jersey, 1],
      [0.398, 0.069, 0.07, trim, 1],
      [0.414, 0.068, 0.07, jersey, 0.95],
      [0.419, 0.064, 0.067, skin, 0.94],
      [0.5, 0.069, 0.073, skin, 0.5],
      [0.57, 0.078, 0.084, skin, 0.03],
      [0.682, 0.093, 0.104, skin],
      [0.686, 0.106, 0.114, trim],
      [0.7, 0.106, 0.114, trim],
      [0.715, 0.106, 0.114, jersey],
      [0.727, 0.106, 0.114, trim],
      [0.866, 0.113, 0.134, trim],
      [0.94, 0.089, 0.108, trim],
      [0.976, 0.05, 0.08, trim],
    ]);
    oval(ankle, 0, -0.031, -0.052, 0.065, 0.061, 0.145, boot);
    oval(ankle, 0, -0.072, -0.055, 0.066, 0.018, 0.149, "#b6cf78");
    profile(s * 0.238, shoulder, elbow, [
      [0.866, 0.031, 0.034, skin, 1],
      [0.98, 0.043, 0.049, skin, 1],
      [1.075, 0.055, 0.062, skin, 0.95],
      [1.141, 0.049, 0.052, skin, 0.5],
      [1.22, 0.059, 0.067, skin],
      [1.272, 0.064, 0.07, skin],
      [1.275, 0.081, 0.088, trim],
      [1.291, 0.081, 0.089, trim],
      [1.3, 0.081, 0.09, jersey],
      [1.442, 0.092, 0.108, jersey],
      [1.492, 0.073, 0.092, jersey],
      [1.528, 0, 0, jersey],
    ]);
    oval(wrist, 0, -0.067, -0.003, 0.034, 0.087, 0.05, skin);
    oval(wrist, -s * 0.022, -0.054, -0.04, 0.018, 0.047, 0.022, skin);
    return { hip, knee, ankle, shoulder, elbow, wrist };
  });
  const geometry = new T.BufferGeometry();
  const attr = (name: string, data: number[], size: number) =>
    geometry.setAttribute(name, new T.Float32BufferAttribute(data, size));
  attr("position", pos, 3);
  attr("color", colors, 3);
  attr("skinWeight", weights, 4);
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const body = new T.SkinnedMesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      side: T.DoubleSide,
    }),
  );
  const label = new T.Mesh(
    new T.PlaneGeometry(0.318, 0.336),
    new T.MeshStandardMaterial({
      map: print,
      alphaTest: 0.45,
      emissiveMap: print,
      emissive: "#ffffff",
      emissiveIntensity: 0.55,
    }),
  );
  label.position.set(0, 0.257, 0.151);
  spine.add(label);
  body.add(pelvis);
  body.updateMatrixWorld(true);
  body.bind(new T.Skeleton(bones));
  body.frustumCulled = false;
  body.traverse((o) => {
    o.castShadow = true;
  });
  return {
    body,
    pose(
      t: number,
      phase: number,
      speed: number,
      kick: number,
      salute: boolean,
    ) {
      const stride = Math.sin(phase) * speed;
      pelvis.position.y =
        0.951 + 0.006 * Math.sin(t * 2) - 0.05 * stride * stride;
      pelvis.rotation.y = 0.105 * stride;
      spine.rotation.set(
        -0.095 * speed,
        -0.24 * stride - 0.28 * kick + 0.042 * Math.sin(t * 1.2),
        0.03 * Math.sin(t * 1.6),
      );
      neck.rotation.y = 0.24 * Math.sin(t * 0.91);
      head.rotation.x = 0.055 * Math.sin(t * 1.3);
      limbs.forEach(({ hip, knee, ankle, shoulder, elbow, wrist }, i) => {
        const s = i ? 1 : -1,
          wave = salute && i === 1;
        const bend = Math.max(0, s * Math.cos(phase)) * speed;
        hip.rotation.x =
          s * 0.37 * stride + 0.28 * bend + (i ? kick * 0.99 : 0);
        knee.rotation.x = -0.05 - 0.81 * bend;
        ankle.rotation.x = -hip.rotation.x - knee.rotation.x - 0.45 * bend;
        shoulder.rotation.z = wave
          ? 2.35 + 0.17 * Math.sin(t * 3)
          : s * (0.16 + 0.045 * Math.sin(t * 2) + kick * 0.55);
        shoulder.rotation.x =
          -s * 0.42 * stride - 0.13 + 0.052 * Math.sin(t * 1.8 + i);
        elbow.rotation.x = 0.28 + 0.59 * speed;
        elbow.rotation.z = wave ? 0.46 * Math.sin(t * 4) : 0;
        wrist.rotation.z = wave ? 0.26 * Math.sin(t * 5) : 0;
      });
    },
    dispose() {
      body.skeleton.dispose();
      body.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
