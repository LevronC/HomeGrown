"use client";
import * as T from "three";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { getScrollState } from "@/lib/scroll/scrollStore";
import { useFrame, useLoader } from "@react-three/fiber";

// Repeated structural members share one instanced draw, including railings and stairs.
class Batch {
  matrices: T.Matrix4[] = [];
  colors: T.Color[] = [];
  add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz));
    m.scale(new T.Vector3(w, h, d));
    m.setPosition(x, y, z);
    this.matrices.push(m);
    this.colors.push(new T.Color(color));
  }
  mesh(lit = true, geometry: T.BufferGeometry = new T.BoxGeometry()) {
    const panels = new T.InstancedMesh(
      geometry,
      lit
        ? new T.MeshStandardMaterial({ roughness: 0.79 })
        : new T.MeshBasicMaterial({ toneMapped: false }),
      this.colors.length,
    );
    this.matrices.forEach((m, i) => {
      panels.setMatrixAt(i, m);
      panels.setColorAt(i, this.colors[i]);
    });
    return panels;
  }
}
function construct() {
  const steel = "#486267",
    ivory = "#ccdbd3",
    pine = "#064c38",
    black = "#081912";
  const b = new Batch(),
    lamps = new Batch();
  for (const s of [-1, 1]) {
    // End bleachers with six blocks, entry aisles and steel barriers.
    for (let r = 0; r < 9; r++) {
      const y = 2.65 + r * 0.6,
        z = s * (61 + r * 1.08);
      b.add(0, y - 0.34, z, 76, 0.68, 1.1, r % 2 ? "#126646" : pine);
      for (let a = -36; a <= 36; a += 12) {
        b.add(a, y + 0.04, z, 1.32, 0.1, 1.08, "#859590");
        b.add(a, y - 0.13, z - s * 0.29, 1.32, 0.36, 0.53, "#859590");
        b.add(a + 0.62, y + 0.54, z, 0.048, 1.12, 0.048, steel);
        b.add(a + 0.62, y + 1.07, z, 0.06, 0.06, 1.25, ivory, -s * 0.51);
      }
    }
    b.add(0, 7.87, s * 70.3, 76, 1, 1, steel);
    for (let x = -36; x <= 36; x += 6) {
      b.add(x, 10.26, s * 70, 0.19, 5.5, 0.19, steel);
      b.add(x, 11.47, s * 66, 0.13, 0.13, 9, ivory, -s * 0.23);
      b.add(x, 12.55, s * 66, 0.18, 0.16, 9, steel);
      lamps.add(x, 12.32, s * 62, 4.5, 0.11, 0.24, "#fbffdf");
    }
    b.add(0, 12.85, s * 66, 78, 0.33, 10, "#204139");
    b.add(0, 12.71, s * 61, 78, 0.51, 0.16, pine);
    // Side gates, player entrances and covered benches outside the touchline.
    for (const z of [-38, -14, 14, 38]) {
      b.add(s * 40.7, 1.77, z, 3.1, 3.55, 4.25, steel);
      b.add(s * 39.1, 1.63, z, 0.16, 3.25, 3.86, black);
      lamps.add(s * 39, 3.2, z, 0.15, 0.1, 3.92, "#ffe7ae");
      for (const off of [-1, 1])
        b.add(s * 38.23, 0.6, z + off * 2, 1.8, 1.2, 0.1, pine);
    }
    for (const z of [-7, 7]) {
      b.add(s * 35.9, 1.18, z, 0.12, 2.3, 9, steel);
      b.add(s * 35.21, 2.28, z, 1.59, 0.14, 9, pine, 0, 0, s * 0.14);
      for (let i = -4; i <= 4; i++) {
        b.add(s * 35.25, 0.53, z + i, 0.7, 0.16, 0.8, ivory);
        b.add(s * 35.55, 0.91, z + i, 0.16, 0.85, 0.8, pine);
      }
    }
    for (const x of [-34, 34]) {
      b.add(x, 0.8, s * 52.5, 0.042, 1.6, 0.042, ivory);
      b.add(x + 0.28, 1.42, s * 52.5, 0.54, 0.36, 0.03, "#f0d250");
    }
    if (s === 1) continue;
    for (let z = -42; z <= 42; z += 12) {
      b.add(-55, 9.5, z, 0.17, 5.5, 0.17, steel);
      b.add(-49.7, 10.5, z, 12, 0.16, 0.16, steel, 0, 0, 0.17);
      for (let j = 0; j < 6; j++)
        b.add(
          -44.55 - j * 1.87,
          11.36 - j * 0.085,
          z,
          2.12,
          0.095,
          0.095,
          ivory,
          0,
          0,
          (j % 2 ? 1 : -1) * 0.55,
        );
      lamps.add(-43.1, 11.23, z, 0.2, 0.13, 7.4, "#f7ffef");
    }
  }
  return [b.mesh(), lamps.mesh(false)];
}
export function Terraces({ story = false }: { story?: boolean }) {
  const section = useRef<T.Group>(null);
  const lighting = useRef<T.InstancedMesh>(null);
  const [structure, lamps] = useMemo(() => construct(), []);
  useEffect(
    () => () => {
      for (const obj of [structure, lamps]) {
        obj.geometry.dispose();
        obj.material.dispose();
        obj.dispose();
      }
    },
    [structure, lamps],
  );
  useFrame(() => {
    if (section.current && story)
      section.current.scale.y = T.MathUtils.smoothstep(
        getScrollState().globe,
        0.963,
        1,
      );
    if (lighting.current)
      lighting.current.visible =
        document.documentElement.dataset.match === "night";
  });
  return (
    <group ref={section}>
      <primitive object={structure} />
      <primitive ref={lighting} object={lamps} />
    </group>
  );
}

function city(night: boolean) {
  const blocks = new Batch(),
    windows = new Batch(),
    beacons = new Batch();
  let seed = 288;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  // Local axes and distances traced from the bundled USDA orthophoto
  // (720 m across). Roads are asymmetric. North is negative Z.
  const street = (side: number) => (side < 0 ? -103 : 90);
  const facade = night ? "#443c34" : "#d4c3a2";
  const tile = night ? "#143832" : "#47786b";
  const glass = night ? "#ffdc92" : "#415559";
  function pavilion(x: number, z: number, w: number, d: number, h: number) {
    blocks.add(x, h / 2, z, w, h, d, facade);
    for (const side of [-1, 1]) {
      blocks.add(
        x,
        h + d * 0.08,
        z + side * d * 0.26,
        w + 1.2,
        0.38,
        d * 0.59,
        tile,
        side * 0.31,
      );
      for (let k = -w / 2 + 2; k < w / 2 - 1; k += 3.6)
        windows.add(
          x + k,
          h * 0.49,
          z + side * (d / 2 + 0.06),
          1.68,
          h * 0.51,
          0.14,
          glass,
        );
    }
  }
  // Green-roofed entry buildings at either end and the west press box.
  for (const s of [-1, 1]) {
    for (const x of [-26, 26]) pavilion(x, s * 81, 17, 10, 4.3);
    pavilion(0, s * 82, 16, 11, 6.4);
    for (const x of [-13, 13]) {
      blocks.add(x, 3.8, s * 80, 10, 0.33, 3, tile);
      for (const dx of [-3, 0, 3])
        blocks.add(x + dx, 1.9, s * 80, 0.29, 3.8, 0.29, facade);
    }
  }
  pavilion(-68, 0, 13, 19, 9);
  // Neighbouring ballpark and youth fields. Keep the outfields clear.
  for (const [x, z, r] of [
    [-226, 2, 96],
    [26, -174, 52],
    [-27, -176, 49],
    [28, -230, 47],
  ]) {
    for (let j = 0; j < 5; j++) {
      const a = ((j + 0.5) * Math.PI * 2) / 5;
      const px = x + r * Math.cos(a),
        pz = z + r * 0.78 * Math.sin(a),
        h = r > 60 ? 26 : 16;
      blocks.add(px, h / 2, pz, 0.34, h, 0.34, "#849195");
      windows.add(
        px,
        h,
        pz,
        3.7,
        1.28,
        0.48,
        night ? "#ffecc2" : "#afb7b3",
        0,
        -a,
      );
      beacons.add(px, h + 1, pz, 0.22, 0.24, 0.22, "#ff7250");
    }
  }
  for (const [x, z, w, d] of [
    [-259, -4, 15, 46],
    [-73, -238, 37, 31],
    [123, -177, 14, 64],
    [19, 169, 16, 12],
    [-146, -63, 16, 25],
  ])
    pavilion(x, z, w, d, 6.4);

  // Concourse, tree belts and access roads remain in the same locations at dusk.
  const paving = new Batch(),
    leaves = new Batch(),
    palms = new Batch(),
    roofs = new Batch(),
    shadows = new Batch();
  const path = night ? "#485051" : "#c6bca6";
  const tarmac = night ? "#202a31" : "#545f63";
  const trunk = night ? "#352e26" : "#796554";
  const green = night
    ? ["#133c30", "#204339", "#152e27"]
    : ["#54834b", "#37693e", "#255143"];
  const lit = night ? "#ffe1a6" : "#e5e8d9";
  function tree(x: number, z: number, height: number, palm: boolean) {
    const h = height * (palm ? 1 : 0.69);
    paving.add(x, h / 2, z, palm ? 0.36 : 0.74, h, palm ? 0.36 : 0.74, trunk);
    shadows.add(
      x + (night ? 0 : 2),
      0.035,
      z + (night ? 0 : 1),
      palm ? 2.6 : 5,
      0.018,
      palm ? 2 : 4,
      night ? "#0b1c1a" : "#415e3d",
    );
    if (palm) {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + h;
        const length = 3.2 + random() * 1.65;
        const slope = 0.44 - (i % 4) * 0.34;
        palms.add(
          x + Math.cos(a) * length * 0.5 * Math.cos(slope),
          h + Math.sin(slope) * length * 0.5,
          z - Math.sin(a) * length * 0.5 * Math.cos(slope),
          length * 0.5,
          1,
          0.67,
          green[i % 3],
          0,
          a,
          slope,
        );
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const radius = 2.4 + random() * 2;
        leaves.add(
          x + Math.cos(i) * 3,
          h + random() * 3,
          z + Math.sin(i) * 3,
          radius,
          radius * 0.93,
          radius,
          green[i % 3],
          0,
          random() * 6,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    paving.add(s * 60, -0.024, 0, 8, 0.05, 154, path);
    paving.add(0, -0.023, s * 74, 112, 0.05, 6, path);
    paving.add(street(s), -0.024, 0, 9, 0.05, 284, tarmac);
    paving.add(street(s), 0.01, 0, 0.12, 0.015, 284, "#c7ad64");
    for (let z = -126; z <= 126; z += 6) {
      for (const lane of [-1, 1])
        paving.add(street(s) + lane * 3, 0.012, z, 0.11, 0.012, 2.4, path);
    }
    for (let z = -65; z <= 65; z += 13) {
      paving.add(60 * s, 0.013, z, 8, 0.025, 0.17, "#948975");
      paving.add(s * 63.5, 2.45, z, 0.14, 4.9, 0.14, "#364143");
      windows.add(s * 63.5, 4.93, z, 0.71, 0.27, 0.71, lit);
      paving.add(s * 63.5, 5.13, z, 0.87, 0.16, 0.87, "#1d282c");
      if (night) shadows.add(s * 62, 0.054, z, 2.15, 0.02, 2.9, "#6b6048");
      if (s > 0 || Math.abs(z) > 14)
        tree(s * (68 + random() * 2), z, 9 + random() * 6, true);
      if (z % 26 === 0) {
        paving.add(
          s * 61.9,
          1.12,
          z + 4,
          3.9,
          0.28,
          3.9,
          z === 0 ? "#ede4bd" : "#006040",
        );
        roofs.add(
          s * 61.9,
          3.32,
          z + 4,
          3.5,
          1.8,
          3.5,
          z === 0 ? "#e2dec4" : "#15825f",
          0,
          Math.PI / 4,
        );
        for (const dx of [-2, 2])
          for (const dz of [-2, 2])
            paving.add(
              s * 61.9 + dx,
              1.27,
              z + 4 + dz,
              0.085,
              2.54,
              0.085,
              "#dedcc9",
            );
        windows.add(s * 61.9, 2.43, z + 4, 4.45, 0.17, 4.45, lit);
      }
    }
    for (let z = -71; z < 72; z += 11) {
      if (s === 1) {
        for (let k = 0; k < 6; k++)
          tree(
            105 + random() * 130,
            z + random() * 9,
            12 + random() * 12,
            false,
          );
      } else {
        tree(-91 + random() * 7, z, 7 + random() * 6, false);
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = s < 0 ? -77 + random() * 45 : random() * 93 - 50;
      tree(
        x,
        s < 0 ? -114 + random() * 12 : 127 + random() * 8,
        6 + random() * 7,
        false,
      );
    }
    // Planted corner pockets visible from the pitch between the stands.
    for (let j = 0; j < 2; j++) {
      const end = j ? 1 : -1;
      tree(42 * s, 74 * end, 19, true);
      tree(52 * s, 54 * end, 14, true);
      tree(52 * s, 71 * end, 16, false);
      tree(55 * s, 61 * end, 18, false);
    }
  }
  // Break the long west roof into standing-seam metal panels.
  for (let z = -50; z <= 50; z += 2)
    paving.add(
      -50.5,
      12.46,
      z,
      14.95,
      0.058,
      0.064,
      night ? "#948f82" : "#959c95",
      0,
      0,
      -0.08,
    );
  for (const x of [-56.8, -44.2])
    paving.add(x, 12.49 - (x + 50.5) * 0.08, 0, 0.38, 0.074, 102, "#175744");
  const crown = new T.IcosahedronGeometry(1, 1);
  const positions = crown.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const pt = new T.Vector3().fromBufferAttribute(positions, i);
    pt.multiplyScalar(1 + 0.17 * Math.sin(17 * pt.x + 53 * pt.z + 23 * pt.y));
    positions.setXYZ(i, pt.x, pt.y, pt.z);
  }
  const canopy = leaves.mesh(false, crown);
  // A rib and serrated leaflets bend down from the stem to the tip.
  const leaf = new T.PlaneGeometry(2, 2, 22, 2);
  const points = leaf.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      side = points.getY(i);
    const width = Math.sqrt(Math.max(0, 1 - x * x)) * (i % 2 ? 0.68 : 1);
    points.setXYZ(
      i,
      x + 0.12 * Math.abs(side) * width,
      0.72 * (1 - x * x) - Math.abs(side) * width * 0.46,
      side * width,
    );
  }
  const fronds = palms.mesh(false, leaf);
  fronds.material.side = T.DoubleSide;
  const wind = { value: 0 };
  for (const treeMesh of [canopy, fronds]) {
    treeMesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.wind = wind;
      shader.fragmentShader =
        "varying float leafShade;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n diffuseColor.rgb*=leafShade;",
        );

      shader.vertexShader =
        "uniform float wind; varying float leafShade;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
       #include <begin_vertex>
       leafShade=clamp(.81+.42*position.y+.14*position.x+.19*sin(53.*position.z+11.*position.x+position.y*8.),.36,1.3);
       float phase=wind+instanceMatrix[3].x*.21+instanceMatrix[3].z*.09;
       transformed.y+=.068*sin(phase)*position.x+.035*cos(phase*1.7)*position.z;
      `,
        );
    };
  }
  // Visitors walk between the gate tents in small parties, with a clear
  // gap down the middle of the concourse.
  const visitors = new Batch();
  for (let i = 0; i < 72; i++) {
    const x = (i % 2 ? 1 : -1) * (57.2 + random() * 1.7);
    const z = random() * 144 - 72;
    const h = 0.84 + random() * 0.29;
    visitors.add(
      x,
      0.91 * h,
      z,
      0.49,
      0.75 * h,
      0.37,
      ["#048257", "#f6eedb", "#166847", "#d3ad54", "#7ba9bb"][i % 5],
    );
    visitors.add(
      x,
      1.46 * h,
      z,
      0.31,
      0.34 * h,
      0.32,
      ["#a86642", "#5b392c", "#dcac84"][i % 3],
    );
    for (const leg of [-1, 1])
      visitors.add(
        x + leg * 0.12,
        0.29 * h,
        z,
        0.17,
        0.59 * h,
        0.22,
        "#202c38",
      );
  }
  const people = visitors.mesh();
  people.frustumCulled = false;
  people.material.onBeforeCompile = (shader) => {
    shader.uniforms.walkTime = wind;
    shader.vertexShader =
      "uniform float walkTime;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
      vec4 world=instanceMatrix*vec4(transformed,1.);
      float id=floor(float(gl_InstanceID)/4.);
      float pace=.85+fract(id*.317)*.56;
      float progress=walkTime*pace;
      float dir=mod(id,4.)<2.?1.:-1.;
      world.z=mod(world.z+72.+dir*progress,144.)-72.;
      world.y+=.035*sin(progress*10.+id);
      if(mod(float(gl_InstanceID),4.)>=2.)world.z+=sin(progress*5.+id)*(.5-position.y)*.28*(mod(float(gl_InstanceID),2.)*2.-1.);
      vec4 mvPosition=modelViewMatrix*world;
      gl_Position=projectionMatrix*mvPosition;
    `,
      );
  };
  // Two-way traffic on the access roads. Keep each car and its running
  // lights together even as it wraps out of sight behind the tree belt.
  const vehicles = new Batch();
  for (const s of [-1, 1])
    for (const direction of [-1, 1]) {
      const x = street(s) + direction * 1.6;
      for (let j = 0; j < 5; j++) {
        const z = -116 + j * 56 + random() * 21;
        vehicles.add(
          x,
          0.58,
          z,
          1.91,
          0.81,
          4.36,
          ["#a24231", "#afc8cb", "#2e4f63", "#ddd9ce", "#417665"][j],
        );
        vehicles.add(x, 1.22, z, 1.67, 0.61, 2.42, "#23383e");
        vehicles.add(x, 1.55, z, 1.65, 0.1, 2.22, "#839aa1");
        for (const side of [-1, 1]) {
          vehicles.add(
            x + 0.63 * side,
            0.68,
            z + 2.2 * direction,
            0.45,
            0.23,
            0.14,
            lit,
          );
          vehicles.add(
            x + 0.63 * side,
            0.73,
            z - 2.2 * direction,
            0.42,
            0.25,
            0.14,
            night ? "#ff5536" : "#9e201b",
          );
        }
      }
    }
  const cars = vehicles.mesh(false);
  cars.frustumCulled = false;
  cars.material.onBeforeCompile = (shader) => {
    shader.uniforms.driveTime = wind;
    shader.vertexShader =
      "uniform float driveTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float lane=instanceMatrix[3].x-(instanceMatrix[3].x<0.?-103.:90.);
      float direction=sign(lane);
      float id=floor(float(gl_InstanceID)/7.);
      float z=-116.+mod(id,5.)*56.;
      float travel=mod(z+140.+driveTime*direction*(5.7+sign(instanceMatrix[3].x)*.67),280.)-140.-z;
      transformed.z+=travel/length(instanceMatrix[2].xyz);
    `,
      );
  };
  const pools = shadows.mesh(false, new T.CylinderGeometry(1, 1, 1, 24));
  pools.material.transparent = true;
  pools.material.depthWrite = false;
  pools.material.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 spot;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n spot=position.xz;",
      );
    s.fragmentShader =
      "varying vec2 spot;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.a*=.85*(1.-smoothstep(.06,1.,length(spot)));",
      );
  };
  return {
    setTime(t: number) {
      wind.value = t;
    },
    meshes: [
      blocks.mesh(false),
      windows.mesh(false),
      beacons.mesh(false),
      paving.mesh(false),
      canopy,
      fronds,
      roofs.mesh(false, new T.ConeGeometry(1, 1, 4)),
      pools,
      people,
      cars,
    ],
  };
}
// Mask the photographed field beneath the live pitch without replacing
// the hardstands, diamonds and tree cover outside the venue.
function Neighbourhood({ night }: { night: boolean }) {
  const image = useLoader(T.TextureLoader, "/aerial/spec-martin.jpg");
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.022}>
      <planeGeometry args={[720, 720]} />
      <shaderMaterial
        uniforms={{ aerial: { value: image }, dark: { value: night ? 1 : 0 } }}
        vertexShader={`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`uniform sampler2D aerial; uniform float dark; varying vec2 st;
      void main(){
        vec2 metre=abs(st-.5)*720.;
        float boundary=max(metre.x-52.,metre.y-67.);
        if(boundary<0.)discard;
        vec3 tex=pow(texture2D(aerial,st).rgb,vec3(2.2));
        vec3 grass=mix(vec3(.13,.224,.084),vec3(.006,.021,.017),dark);
        tex*=mix(vec3(1.),vec3(.095,.14,.195),dark);
        gl_FragColor=vec4(mix(grass,tex,smoothstep(0.,8.,boundary)),1.);
        #include <colorspace_fragment>
      }`}
      />
    </mesh>
  );
}
export function City({ night, reduced }: { night: boolean; reduced: boolean }) {
  const { meshes, setTime } = useMemo(() => city(night), [night]);
  const light = useRef<T.InstancedMesh>(null);
  useEffect(
    () => () =>
      meshes.forEach((obj) => {
        obj.geometry.dispose();
        obj.material.dispose();
        obj.dispose();
      }),
    [meshes],
  );
  useFrame(({ clock }) => {
    setTime(reduced ? 0 : clock.elapsedTime);
    if (light.current)
      light.current.visible =
        night && (reduced || clock.elapsedTime % 2.5 < 0.54);
  });
  return (
    <>
      <Suspense fallback={null}>
        <Neighbourhood night={night} />
      </Suspense>
      <mesh>
        <sphereGeometry args={[580, 32, 24]} />
        <shaderMaterial
          side={T.BackSide}
          depthWrite={false}
          uniforms={{ dusk: { value: night ? 1 : 0 } }}
          vertexShader={`varying float altitude;
          void main(){altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`uniform float dusk; varying float altitude;
          void main(){
            float t=smoothstep(-.025,.48,altitude);
            vec3 day=mix(vec3(.82,.9,.89),vec3(.16,.51,.86),t);
            vec3 night=mix(vec3(.041,.086,.129),vec3(.003,.009,.028),t);
            gl_FragColor=vec4(mix(day,night,dusk),1.);
            #include <colorspace_fragment>
          }`}
        />
      </mesh>
      {meshes.slice(3).map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
      <primitive object={meshes[0]} />
      <primitive object={meshes[1]} />
      <primitive ref={light} object={meshes[2]} />
    </>
  );
}
