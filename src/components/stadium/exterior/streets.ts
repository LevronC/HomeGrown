import * as T from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { scanFleetGeometry, scanAxles } from "./scanFleet";
import { parkedScan } from "./scans";
import { junctions, lightPhase, streetPoint, Traffic } from "./traffic";
import {
  profiles,
  vehicleGeometry,
  vehicleLengths,
  vehicleMaterial,
  vehicleTypes,
  type VehicleType,
} from "./vehicles";

// Car bodies share one draw per shape and detail level. All of the remaining fixtures,
// moving brake lights, indicators and signals use the same instancing path.
class Instances {
  readonly mesh: T.InstancedMesh;
  readonly matrix = new T.Matrix4();
  private color = new T.Color();
  constructor(
    group: T.Group,
    geometry: T.BufferGeometry,
    material: T.Material,
    capacity: number,
  ) {
    this.mesh = new T.InstancedMesh(geometry, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    group.add(this.mesh);
  }
  add(
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    yaw = 0,
    color?: string,
  ) {
    const i = this.mesh.count++;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    this.matrix.set(
      c * w,
      0,
      s * d,
      x,
      0,
      h,
      0,
      y,
      -s * w,
      0,
      c * d,
      z,
      0,
      0,
      0,
      1,
    );
    this.mesh.setMatrixAt(i, this.matrix);
    if (color) this.mesh.setColorAt(i, this.color.set(color));
  }
  flush() {
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// Feathered pools of light and contact shadows project onto the road only.
// A plane is preferable to a point light per headlamp on mobile GPUs.
function decal(
  group: T.Group,
  kind: "shade" | "beam" | "pool" | "contact",
  capacity: number,
) {
  const shape =
    kind === "contact"
      ? "1.-smoothstep(.44,.98,dot(p,p))"
      : kind === "shade"
        ? "1.-smoothstep(.46,1.,length(pow(abs(p),vec2(2.))))"
        : kind === "pool"
          ? "pow(max(0.,1.-dot(p,p)),2.4)"
          : "(1.-smoothstep(.42,1.,abs(p.x)/(.29+.76*uv0.y)))*smoothstep(0.,.08,uv0.y)*pow(1.-uv0.y,1.55)";
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending:
      kind === "shade" || kind === "contact"
        ? T.NormalBlending
        : T.AdditiveBlending,
    vertexShader: `varying vec3 tint;varying vec2 uv0;
    void main(){uv0=vec2(uv.x,1.-uv.y);tint=instanceColor;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 tint;varying vec2 uv0;
    void main(){
     vec2 p=2.*uv0-1.;
     float mask=${shape};
     gl_FragColor=vec4(tint, mask*${kind === "contact" ? "0.93" : kind === "shade" ? "0.69" : kind === "pool" ? "0.47" : "0.68"});
     #include <colorspace_fragment>
    }`,
  });
  const planes = new Instances(
    group,
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    capacity,
  );
  planes.mesh.renderOrder = kind === "contact" ? 3 : kind === "shade" ? 2 : 1;
  return planes;
}

const fleet: [VehicleType, string][] = [
  ["sedan", "#d4d9db"],
  ["pickup", "#6b7981"],
  ["suv", "#28323b"],
  ["hatch", "#af3834"],
  ["suv", "#e4e3dc"],
  ["sedan", "#344f77"],
  ["pickup", "#e7e8dc"],
  ["hatch", "#aebbc0"],
  ["sedan", "#323536"],
  ["suv", "#7c3030"],
  ["sedan", "#acb2b6"],
  ["suv", "#306266"],
];

export function makeStreets(night: boolean) {
  const group = new T.Group();
  group.name = "DeLand · matchday streets";
  const basic = new T.MeshBasicMaterial({ toneMapped: false });
  const metal = vehicleMaterial(night);
  const hardware = new Instances(group, new T.BoxGeometry(), basic, 4600);
  const lamps = new Instances(group, new T.BoxGeometry(), basic, 950);
  const pools = night ? decal(group, "pool", 260) : null;
  const shadows = decal(group, "shade", 1000);
  const contact = decal(group, "contact", 4 * 280);
  const beams = night ? decal(group, "beam", 110) : null;
  const rear = night ? decal(group, "pool", 110) : null;

  const makeBatch = (geo: T.BufferGeometry) => {
    const capacity = 280;
    geo.setAttribute(
      "drive",
      new T.InstancedBufferAttribute(
        new Float32Array(capacity * 4),
        4,
      ).setUsage(T.DynamicDrawUsage),
    );
    const batch = new Instances(group, geo, metal, capacity);
    batch.mesh.setColorAt(0, new T.Color());
    return batch;
  };
  const fleetBatches = (detailed: boolean) =>
    vehicleTypes.map((kind) => makeBatch(vehicleGeometry(kind, detailed)));
  const near = fleetBatches(true),
    far = fleetBatches(false);
  const batches = [...near, ...far];
  const shape = fleet.map(([kind]) => vehicleTypes.indexOf(kind));
  // Parked cars keep their transforms, while moving entries use the remaining
  // slots. Camera culling also runs when reduced motion freezes the simulation.
  const cars = new Float32Array(280 * 8);
  // Use the same car records for both meshes. The two fixed wheel scans
  // stay in their own bays and never enter the moving traffic pool.
  const bays = new Map<number, "roadster" | "camper">();
  // Only parked cars can have an open, unoccupied cabin.
  const touring = (id: number, driving: boolean) =>
    !driving && (id === 0 || id === 8) ? "cabrio" : "wagon";
  let detail: {
    wagon: Instances;
    cabrio: Instances;
    roadster: ReturnType<typeof parkedScan>;
    camper: ReturnType<typeof parkedScan>;
  } | null = null;
  function install([wagon, cabrio, roadster, camper]: GLTF[]) {
    const loaded = {
      wagon: makeBatch(scanFleetGeometry(wagon.scene, "wagon")),
      cabrio: makeBatch(scanFleetGeometry(cabrio.scene, "cabrio")),
      roadster: parkedScan(roadster, night, metal.uniforms.surroundings),
      camper: parkedScan(camper, night, metal.uniforms.surroundings),
    };
    for (const [i, bay] of bays) {
      const { pivot } = loaded[bay];
      pivot.position.set(cars[i + 1], 0, cars[i + 2]);
      pivot.rotation.y = cars[i + 3];
      pivot.updateMatrix();
      loaded[bay].material.uniforms.toCar.value.copy(pivot.matrix).invert();
      group.add(pivot);
    }
    batches.push(loaded.wagon, loaded.cabrio);
    detail = loaded;
    return () => {
      detail = null;
      batches.splice(near.length + far.length);
      for (const batch of [loaded.wagon, loaded.cabrio]) {
        group.remove(batch.mesh);
        batch.mesh.geometry.dispose();
        batch.mesh.dispose();
      }
      for (const scan of [loaded.roadster, loaded.camper]) {
        group.remove(scan.pivot);
        scan.material.dispose();
      }
    };
  }
  let limit = 0;
  const vp = new T.Matrix4(),
    frustum = new T.Frustum(),
    bounds = new T.Sphere(new T.Vector3(), 3.32);
  function frame(camera: T.Camera) {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const batch of batches) batch.mesh.count = 0;
    if (detail)
      detail.camper.pivot.visible = detail.roadster.pivot.visible = false;
    for (let i = 0; i < limit; i += 8) {
      const id = cars[i],
        x = cars[i + 1],
        z = cars[i + 2],
        yaw = cars[i + 3];
      bounds.center.set(x, 0.92, z);
      if (!frustum.intersectsSphere(bounds)) continue;
      const close = bounds.center.distanceToSquared(camera.position) < 94 ** 2;
      const bay = bays.get(i);
      if (detail && close && bay) {
        detail[bay].pivot.visible = true;
        continue;
      }
      const batch =
        detail && close && fleet[id][0] === "sedan"
          ? detail[touring(id, cars[i + 5] === 1)]
          : (close ? near : far)[shape[id]];
      batch.mesh.geometry
        .getAttribute("drive")
        .setXYZW(
          batch.mesh.count,
          cars[i + 4],
          cars[i + 5],
          cars[i + 6],
          cars[i + 7],
        );
      batch.add(x, 0, z, 1, 1, 1, yaw, fleet[id][1]);
    }
    for (const batch of batches)
      if (batch.mesh.count) {
        batch.flush();
        batch.mesh.geometry.getAttribute("drive").needsUpdate = true;
      }
  }
  const pole = night ? "#1b2529" : "#56605f",
    concrete = night ? "#7b7973" : "#d8d6cb";
  let seed = 6449;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  const place = (
    id: number,
    x: number,
    z: number,
    yaw: number,
    rolled?: number,
    brake = false,
    indicator = false,
  ) => {
    const bay = bays.get(limit);
    const length = bay === "camper" ? 4.52 : vehicleLengths[fleet[id][0]];
    cars[limit++] = id;
    cars[limit++] = x;
    cars[limit++] = z;
    cars[limit++] = yaw;
    cars[limit++] = rolled ?? 0;
    cars[limit++] = Number(rolled !== undefined);
    cars[limit++] = Number(brake);
    cars[limit++] = Number(indicator);
    const { width, overhang } = profiles[fleet[id][0]];
    const axles =
      bay === "camper"
        ? [
            { z: -1.25, track: 0.69 },
            { z: 1.13, track: 0.69 },
          ]
        : bay === "roadster"
          ? [
              { z: -1.39, track: 0.82 },
              { z: 1.36, track: 0.81 },
            ]
          : fleet[id][0] === "sedan"
            ? scanAxles[touring(id, rolled !== undefined)]
            : null;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const lateral = side * (axles?.[k].track ?? width / 2 - 0.117);
        const longitudinal =
          axles?.[k].z ??
          (k ? length / 2 - overhang[1] : -length / 2 + overhang[0]);
        contact.add(
          x + lateral * c + longitudinal * s,
          0.029,
          z - lateral * s + longitudinal * c,
          0.45,
          1,
          0.68,
          yaw,
          "#020405",
        );
      }
    }
    shadows.add(x, 0.027, z, width + 0.66, 1, length + 0.55, yaw, "#04090b");
    if (!night)
      shadows.add(
        x + 0.94,
        0.024,
        z - 0.54,
        3,
        1,
        length + 1.25,
        yaw,
        "#1d242a",
      );
  };
  // Rows follow the hardstands on the west and south of the site. Leave
  // entrances, access aisles and a pair of blue accessible bays clear.
  function stalls(
    x: number,
    z: number,
    yaw: number,
    count: number,
    side: number,
  ) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (let i = 0; i <= count; i++) {
      const d = (i - count * 0.5) * 2.92,
        px = x + c * d,
        pz = z - s * d;
      const reserved = i < 2;
      hardware.add(
        px,
        0.006,
        pz,
        0.105,
        0.015,
        5.45,
        yaw,
        reserved ? "#4283ba" : concrete,
      );
      if (i === count) break;
      const cx = px + c * 1.46,
        cz = pz - s * 1.46;
      const stopX = cx + 2.23 * s * side,
        stopZ = cz + 2.23 * c * side;
      shadows.add(
        stopX + 0.046,
        0.02,
        stopZ - 0.033,
        2.12,
        1,
        0.47,
        yaw,
        "#0f1518",
      );
      hardware.add(
        stopX,
        0.068,
        stopZ,
        1.76,
        0.14,
        0.21,
        yaw,
        night ? "#3e4546" : "#8f8980",
      );
      hardware.add(
        stopX,
        0.144,
        stopZ,
        1.703,
        0.023,
        0.175,
        yaw,
        night ? "#747573" : "#c1bcae",
      );
      for (const off of [-0.58, 0.58])
        hardware.add(
          stopX + off * c,
          0.158,
          stopZ - off * s,
          0.033,
          0.012,
          0.033,
          yaw,
          "#494743",
        );
      if (random() > (reserved ? 0.38 : 0.78)) continue;
      const creep = random() * 0.4 - 0.2;
      const west = x === -73 && z === 15;
      if (west && i === 4) bays.set(limit, "roadster");
      if (west && i === 6) bays.set(limit, "camper");
      const model = Math.floor(random() * fleet.length);
      const reverse = random() < 0.38;
      place(
        west && i === 2 ? 0 : model,
        cx + creep * s,
        cz + creep * c,
        yaw +
          (reverse || bays.has(limit) ? Math.PI : 0) +
          (random() - 0.5) * 0.072,
      );
    }
  }
  for (const sign of [-1, 1]) {
    for (const z of [-43, -14, 15, 44])
      stalls(73 * sign, z, Math.PI / 2, 8, -sign);
    // Pedestrian paths across the drive aisles.
    for (const z of [-60, -29, 0, 30, 60]) {
      for (let j = 0; j < 9; j++)
        hardware.add(
          sign * (76 + j * 0.71),
          0.01,
          z,
          0.36,
          0.018,
          2.3,
          0,
          concrete,
        );
    }
  }
  for (const z of [119, 132, 142, 155]) {
    for (const x of [-202, -157])
      stalls(x, z, 0, 13, z === 119 || z === 142 ? -1 : 1);
  }
  // Cantilevered street lighting with alternating setbacks.
  function standard(
    x: number,
    z: number,
    yaw: number,
    h: number,
    reach: number,
  ) {
    const dx = Math.sin(yaw) * reach,
      dz = Math.cos(yaw) * reach;
    hardware.add(x, h * 0.5, z, 0.14, h, 0.14, 0, pole);
    hardware.add(x, 0.42, z, 0.36, 0.84, 0.36, 0, pole);
    hardware.add(x + dx * 0.5, h, z + dz * 0.5, 0.112, 0.12, reach, yaw, pole);
    hardware.add(x + dx, h, z + dz, 0.47, 0.19, 0.96, yaw, pole);
    hardware.add(
      x + dx,
      h - 0.118,
      z + dz,
      0.4,
      0.055,
      0.82,
      yaw,
      night ? "#fff4d3" : "#edece0",
    );
    pools?.add(
      x + dx * 1.52,
      0.012,
      z + dz * 1.52,
      h * 2.9,
      1,
      h * 2.68,
      0,
      "#d1ab78",
    );
    if (!night)
      shadows.add(
        x + h * 0.55,
        0.011,
        z - h * 0.32,
        0.23,
        1,
        h * 1.45,
        -1.04,
        "#343e43",
      );
  }
  for (let road = 0; road < 4; road++) {
    for (let j = -7; j <= 7; j++) {
      const dist = road === 3 && j === 0 ? 27 : j * 39 + 4;
      if (Math.abs(Math.abs(dist) - 96) < 14) continue;
      const side = (j + road) % 2 ? 1 : -1;
      const p = streetPoint(road, dist, 5.2 * side);
      standard(
        p.x,
        p.z,
        road < 2 ? (-side * Math.PI) / 2 : side === 1 ? Math.PI : 0,
        8.8,
        2.48,
      );
    }
  }
  standard(-13, 110.25, Math.PI, 8.8, 2.48);
  for (const side of [-1, 1]) {
    for (let j = -3; j <= 3; j++) {
      standard(69 * side, j * 19.7 + 4, (side * Math.PI) / 2, 6.6, 1.45);
      pools?.add(59 * side, 0.014, j * 20, 16, 1, 23, 0, "#dbb778");
    }
    for (const x of [-49, -30, -9, 9, 30, 49]) {
      pools?.add(x, 0.014, side * 75, 23, 1, 18, 0, "#ecbd7e");
      if (side > 0 && Math.abs(x) < 48)
        pools?.add(x, 0.014, 95, 19, 1, 17, 0, "#9b8967");
    }
  }
  for (const x of [-222, -183, -140])
    for (const z of [116, 139, 158]) standard(x, z, 0, 8, 1.75);
  // Mast arms on the far side face approaching traffic. Orient the heads
  // independently of the roadway so each driver sees the correct aspect.
  const signals: {
    junction: number;
    vertical: boolean;
    x: number;
    z: number;
    yaw: number;
  }[] = [];
  for (const j of junctions)
    for (let dir = 0; dir < 4; dir++) {
      const yaw = dir * Math.PI * 0.5,
        s = Math.sin(yaw),
        c = Math.cos(yaw);
      const x = j.x + 6 * s - 6.4 * c,
        z = j.z + 6 * c + 6.4 * s;
      hardware.add(x, 3.22, z, 0.17, 6.44, 0.17, 0, pole);
      hardware.add(
        x + 3.74 * c,
        6.32,
        z - 3.74 * s,
        7.6,
        0.14,
        0.14,
        yaw,
        pole,
      );
      for (const dx of [4.56, 7.1]) {
        const px = x + dx * c,
          pz = z - dx * s;
        hardware.add(px, 5.7, pz, 0.49, 1.34, 0.32, yaw, "#151a1a");
        hardware.add(
          px,
          5.71,
          pz,
          0.55,
          1.41,
          0.115,
          yaw,
          night ? "#3f3823" : "#d9a538",
        );
        signals.push({
          junction: j.index,
          vertical: dir % 2 === 0,
          x: px - s * 0.185,
          z: pz - c * 0.185,
          yaw,
        });
      }
      pools?.add(x, 0.013, z, 23, 1, 22, 0, "#b8aba0");
    }
  // Short cast-iron bollards and match pennants frame the plaza without
  // occupying the pedestrian lanes or obscuring the ticket signs.
  const black = night ? "#111c1c" : "#2c3937";
  for (let i = -10; i <= 12; i++) {
    if (Math.abs(i) <= 1 || i % 7 === 0) continue;
    const x = 4 + i * 3.5;
    hardware.add(x, 0.4, 99.87, 0.15, 0.82, 0.15, 0, black);
    hardware.add(x, 0.83, 99.87, 0.21, 0.11, 0.21, 0, black);
    hardware.add(x, 0.71, 99.87, 0.16, 0.063, 0.16, 0, concrete);
    shadows.add(x + 0.18, 0.025, 99.74, 0.24, 1, 0.77, -1.04, "#151f21");
  }
  // The low shelter and ticket-office canopies bounce light onto the walk.
  for (const x of [-4, 2, 8])
    pools?.add(x, 0.035, 115.6, 10, 1, 12, 0, "#826b46");
  for (const x of [-17, 4, 25])
    pools?.add(x, 0.035, 97, 18, 1, 10, 0, "#9d7744");
  const banners = matchPennants(group, night, hardware, shadows);
  const parked = limit;
  const parts = [shadows, contact, lamps];
  if (beams && rear) parts.push(beams, rear);
  const baseCount = parts.map((part) => part.mesh.count);
  function update(traffic: Traffic) {
    limit = parked;
    for (let i = 0; i < parts.length; i++) parts[i].mesh.count = baseCount[i];
    for (const light of signals) {
      const aspect = lightPhase(traffic.time, light.junction, light.vertical);
      lamps.add(
        light.x,
        5.7 + (aspect === "green" ? -0.392 : aspect === "red" ? 0.392 : 0),
        light.z,
        0.25,
        0.25,
        0.055,
        light.yaw,
        aspect === "green"
          ? "#44ffab"
          : aspect === "amber"
            ? "#ffce4e"
            : "#ff422e",
      );
    }
    if (banners) banners.uniforms.seconds.value = traffic.time;
    for (const driver of traffic.cars) {
      const { x, z, yaw, id, braking } = driver;
      const index = (id * 7 + Math.floor(id / 9)) % fleet.length;
      const kind = fleet[index][0],
        length = vehicleLengths[kind];
      const blink =
        driver.indicating && (traffic.time + id * 0.12) % 0.82 < 0.41;
      place(index, x, z, yaw, driver.rolled, braking, blink);
      const s = Math.sin(yaw),
        c = Math.cos(yaw);
      if (night)
        beams?.add(
          x + s * (length / 2 + 5.3),
          0.02,
          z + c * (length / 2 + 5.3),
          8,
          1,
          11.55,
          yaw,
          "#f9efd9",
        );
      const tail = length * 0.5 + 0.54;
      if (braking)
        rear?.add(
          x - s * tail,
          0.021,
          z - c * tail,
          4.5,
          1,
          3.5,
          yaw,
          "#d9260e",
        );
    }
    for (const batch of parts) batch.flush();
  }
  return {
    group,
    scans: ["wagon", "cabrio", "roadster", "camper"],
    install,
    update,
    frame,
    setReflection(texture: T.Texture | null) {
      metal.uniforms.surroundings.value = texture;
      metal.uniforms.hasProbe.value = !!texture;
    },
    dispose() {
      banners?.uniforms.print.value.dispose();
      const materials = new Set<T.Material>();
      for (const obj of group.children) {
        if (!(obj instanceof T.Mesh)) continue;
        const batch = obj as T.InstancedMesh<T.BufferGeometry, T.Material>;
        batch.dispose();
        batch.geometry.dispose();
        materials.add(batch.material);
      }
      materials.forEach((m) => m.dispose());
    },
  };
}

// A shared fabric strip and canvas print keep these readable from both gates.
function matchPennants(
  group: T.Group,
  night: boolean,
  hardware: Instances,
  shadows: Instances,
) {
  if (typeof document === "undefined") return;
  const sheet = document.createElement("canvas");
  sheet.width = 256;
  sheet.height = 512;
  const ctx = sheet.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#075743";
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = "#dfc279";
  ctx.fillRect(0, 14, 256, 10);
  ctx.fillRect(0, 442, 256, 8);
  ctx.fillStyle = "#faf5dd";
  ctx.fillRect(0, 462, 256, 18);
  ctx.textAlign = "center";
  ctx.font = "bold 43px sans-serif";
  ctx.fillText("STETSON", 128, 104, 213);
  ctx.font = "bold 216px sans-serif";
  ctx.fillText("27", 128, 341, 212);
  const fabric = new T.CanvasTexture(sheet);
  fabric.colorSpace = T.SRGBColorSpace;
  fabric.anisotropy = 4;
  const material = new T.ShaderMaterial({
    uniforms: {
      seconds: { value: 0 },
      print: { value: fabric },
      brightness: { value: night ? 0.58 : 1 },
    },
    side: T.DoubleSide,
    vertexShader: `uniform float seconds;varying vec2 st;varying float folds;
   void main(){
    st=uv;
    vec3 p=position;
    float roll=seconds*2.1+instanceMatrix[3].x+uv.x*4.+uv.y*2.;
    p.z+=sin(roll)*.12*(1.-uv.y);
    folds=.93+.09*cos(roll);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
   }`,
    fragmentShader: `uniform sampler2D print;uniform float brightness;varying vec2 st;varying float folds;
   void main(){
    vec2 uv=vec2(gl_FrontFacing?st.x:1.-st.x,st.y);
    gl_FragColor=vec4(texture2D(print,uv).rgb*brightness*folds,1.);
    #include <colorspace_fragment>
   }`,
  });
  const flags = new Instances(
    group,
    new T.PlaneGeometry(1, 1, 6, 8),
    material,
    12,
  );
  function flag(x: number, z: number, yaw: number, side: number) {
    const c = Math.cos(yaw) * side,
      s = Math.sin(yaw) * side;
    const steel = night ? "#39443e" : "#707775";
    hardware.add(x, 2.84, z, 0.098, 5.68, 0.098, 0, steel);
    hardware.add(x, 0.36, z, 0.21, 0.72, 0.21, 0, steel);
    hardware.add(x, 5.73, z, 0.14, 0.14, 0.14, 0, "#d4ba75");
    hardware.add(
      x + 0.65 * c,
      5.54,
      z - 0.65 * s,
      1.42,
      0.067,
      0.067,
      yaw,
      steel,
    );
    flags.add(x + 0.69 * c, 4.19, z - 0.69 * s, 1.26, 2.65, 1, yaw);
    if (!night)
      shadows.add(x + 2.74, 0.033, z - 1.62, 0.15, 1, 6.8, -1.04, "#172126");
  }
  for (const side of [-1, 1]) {
    for (const d of [10.1, 29.75]) flag(4 + side * d, 96.3, 0, side);
    for (const z of [-38, -12, 14, 40])
      flag(66.9 * side, z, (side * Math.PI) / 2, 1);
  }
  return material;
}
