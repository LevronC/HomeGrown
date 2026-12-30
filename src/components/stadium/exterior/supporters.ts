import * as T from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

export type Guest = {
  x: number;
  z: number;
  yaw: number;
  run: number;
  speed: number;
  phase: number;
  scale: number;
  elevation: number;
};

// The path, skeleton and contact shadows use the same travelled distance.
// The two straight lanes meet at 48 cm radius turns at both ends.
export function routeAt(g: Guest, seconds: number, out: T.Vector4) {
  if (!g.run) return out.set(g.x, g.z, g.yaw, 0);
  const t = g.phase + g.speed * seconds;
  const along = t + 0.27 * Math.sin(t * 0.47);
  const radius = 0.48;
  const leg = 2 * g.run + Math.PI * radius;
  const route = along % (2 * leg);
  const back = route >= leg;
  const progress = back ? route - leg : route;
  const turn = Math.max(0, progress - 2 * g.run) / radius;
  const offset = radius * Math.cos(turn);
  const distance =
    Math.min(progress, 2 * g.run) - g.run + radius * Math.sin(turn);
  const sign = back ? -1 : 1;
  const s = Math.sin(g.yaw),
    c = Math.cos(g.yaw);
  return out.set(
    g.x + sign * (s * distance - c * offset),
    g.z + sign * (c * distance + s * offset),
    g.yaw + (back ? Math.PI : 0) + turn,
    along,
  );
}

// Stride is the ground distance per *whole* clip, measured from the
// planted ankle. The Renderpeople walk contains two full gait cycles.
const people = [
  { file: "nathan-animated-walk", stride: 2.66, floor: 0.007 },
  { file: "carla-walking", stride: 2.55, floor: -0.018 },
  { file: "walk-japanese-man", stride: 1.47, floor: 0.002 },
  { file: "kana-office-walk", stride: 1.45, floor: 0.002 },
  { file: "claudia-walking", stride: 2.77, floor: -0.01 },
  { file: "sophia-animated", stride: 0, floor: 0.009 },
];
export const supporterFiles = people.map((p) => p.file);
const colours = [
  "#0d7255",
  "#dedbd0",
  "#b67b45",
  "#245368",
  "#09513e",
  "#794552",
  "#007756",
];
const denim = ["#344a5a", "#614e48", "#9c9181", "#30333b", "#557da6"];

// Original photographic colour and fine garment detail, lit by the same sun
// and pools of light as the ticket arcade. Only neutral fabric takes dye.
function fabric(map: T.Texture, night: boolean, index: number, bounds: T.Box3) {
  return new T.ShaderMaterial({
    uniforms: {
      photo: { value: map },
      dark: { value: Number(night) },
      restSize: {
        value: new T.Vector2(bounds.min.y, 1 / (bounds.max.y - bounds.min.y)),
      },
      kit: { value: new T.Color() },
      trousers: { value: new T.Color() },
      elevation: { value: 0 },
      style: { value: index },
    },
    side: T.DoubleSide,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      uniform vec2 restSize;
      varying vec3 clothPoint;
      varying vec2 st;
      varying vec3 point,axis;
      void main(){
        st=uv;
        vec3 bind=(bindMatrix*vec4(position,1.)).xyz;
        clothPoint=(bind-vec3(0.,restSize.x,0.))*restSize.y;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        axis=normalize(mat3(modelMatrix)*objectNormal);
        point=(modelMatrix*vec4(transformed,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 point,axis;
      uniform sampler2D photo;
      uniform vec3 kit,trousers;
      uniform float dark,elevation,style;
      varying vec3 clothPoint;
      float line(vec2 p,vec2 a,vec2 b,float aa){
        vec2 d=b-a;
        float dist=length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
        return 1.-smoothstep(.003,.006+aa,dist);
      }
      float number27(vec2 p){
        float aa=clamp(length(fwidth(p))*.29,.001,.007);
        vec2 a=vec2(-.045,.042),b=vec2(-.009,.042);
        vec2 c=vec2(-.045,-.042),d=vec2(-.009,-.042);
        float two=max(max(line(p,a,b,aa),line(p,b,c,aa)),line(p,c,d,aa));
        return max(two,max(line(p,-c,-d,aa),line(p,-c,-b,aa)));
      }
      void main(){
        vec4 sampleColor=texture2D(photo,st);
        if(sampleColor.a<.45)discard;
        vec3 albedo=sampleColor.rgb;
        // Bind-space seams and lettering stay on the shirt through a stride.
        float h=clothPoint.y;
        float hem=style==0.?.464:style==5.?.475:.535;
        float neutral=1.-smoothstep(.25,.57,(albedo.r-albedo.b)/(albedo.r+.018));
        float cloth=smoothstep(hem-.012,hem+.009,h)*(1.-smoothstep(.85,.873,h));
        float lightness=dot(albedo,vec3(.31,.55,.14));
        albedo=mix(albedo,kit*lightness*1.32,neutral*cloth);
        if(style==2.||style==3.||style==4.){
          float leg=smoothstep(.045,.097,h)*(1.-smoothstep(hem-.026,hem-.007,h));
          albedo=mix(albedo,trousers*lightness*1.42,leg*neutral);
        }
        if((style==0.||style==2.) && kit.g>kit.r*1.3){
          vec2 q=vec2(-clothPoint.x,h-.694);
          float print=number27(q)*step(clothPoint.z,-.01);
          if(clothPoint.z>.015 && abs(q.x-.054)<.014 && abs(q.y-.043)<.017)print=.86;
          albedo=mix(albedo,vec3(.88,.84,.67),print);
        }
        vec3 n=normalize(axis);
        vec3 sun=normalize(vec3(-.95,1.,.58));
        bool south=point.z>83.;
        float dx=south?mod(point.x-.4,7.2)-3.6:mod(point.z+10.,20.)-10.;
        vec3 lamp=south?vec3(-dx,3.48-point.y,94.-point.z):vec3(sign(point.x)*62.-point.x,4.5-point.y,-dx);
        if(point.z>109.)lamp=vec3(-dx,5.-point.y,-1.);
        float f=1./(1.+.051*dot(lamp,lamp));
        float cover=elevation>.1?.24:1.;
        vec3 day=vec3(.41,.475,.57)*(.98+.21*n.y)+vec3(.97,.86,.75)*max(0.,dot(n,sun))*cover;
        vec3 evening=vec3(.13,.179,.246)*(.99+.28*n.y)+vec3(1.48,.946,.515)*f*(.47+max(0.,dot(n,normalize(lamp))));
        vec3 rgb=albedo*mix(day,evening,dark)*(.64+.36*smoothstep(0.,.1,h));
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
}

function makeActor(
  source: GLTF,
  index: number,
  night: boolean,
  waiting: boolean,
) {
  const root = new T.Group();
  const scene = clone(source.scene);
  root.add(scene);
  const mesh = scene.getObjectByProperty(
    "isSkinnedMesh",
    true,
  ) as T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  const bind = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.bindMatrix);
  const material = fabric(mesh.material.map!, night, index, bind);
  (mesh as T.SkinnedMesh).material = material;
  mesh.frustumCulled = false;
  const mixer = new T.AnimationMixer(scene);
  const clip =
    source.animations[waiting && source.animations.length > 1 ? 1 : 0];
  mixer.clipAction(clip).play();
  const feet = mesh.skeleton.bones.filter((b) =>
    /foot_[lr]_0|LeftFoot_0|RightFoot_0/i.test(b.name),
  );
  const hands = mesh.skeleton.bones.filter((b) =>
    /hand_[lr]_0|LeftHand_0|RightHand_0/i.test(b.name),
  );
  const spine = [/hips?_0/i, /head_0/i].map((re) =>
    mesh.skeleton.bones.find((b) => re.test(b.name))!,
  );
  return {
    root,
    material,
    mixer,
    clip,
    feet,
    hands,
    spine,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      mesh.skeleton.dispose();
      material.dispose();
      root.removeFromParent();
    },
  };
}

export function makeSupporters(
  models: GLTF[],
  night: boolean,
  group: T.Group,
  guests: Guest[],
  detailed: T.InstancedBufferAttribute,
  joints: Record<"shoes" | "hipsHead" | "hands", T.InstancedBufferAttribute>,
) {
  const slots = people.map(() => ({
    walk: [] as ReturnType<typeof makeActor>[],
    idle: [] as ReturnType<typeof makeActor>[],
    moving: 0,
    standing: 0,
  }));
  let walkers = 0,
    queued = 0;
  const choices = guests.map((g) =>
    g.run
      ? [0, 3, 2, 1, 0, 4, 2, 3, 0, 1, 2, 4][walkers++ % 12]
      : [5, 2, 3, 2, 5, 3, 2][queued++ % 7],
  );
  const bounds = new T.Sphere(new T.Vector3(), 1.56);
  const frustum = new T.Frustum(),
    vp = new T.Matrix4();
  const a = new T.Vector3(),
    b = new T.Vector3();
  function project(
    dest: T.InstancedBufferAttribute,
    pair: T.Bone[],
    i: number,
    p: T.Vector4,
    toe = 0,
  ) {
    a.setFromMatrixPosition(pair[0].matrixWorld);
    b.setFromMatrixPosition(pair[1].matrixWorld);
    const x = toe * Math.sin(p.z) - p.x,
      z = toe * Math.cos(p.z) - p.y,
      s = guests[i].scale;
    dest.setXYZW(i, (a.x + x) / s, (a.z + z) / s, (b.x + x) / s, (b.z + z) / s);
  }
  return {
    start(camera: T.Camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      for (const pool of slots) {
        for (let i = 0; i < pool.moving; i++) pool.walk[i].root.visible = false;
        for (let i = 0; i < pool.standing; i++)
          pool.idle[i].root.visible = false;
        pool.moving = pool.standing = 0;
      }
      detailed.needsUpdate = true;
      for (const pair of Object.values(joints)) pair.needsUpdate = true;
    },
    pose(i: number, p: T.Vector4, t: number, camera: T.Camera) {
      const g = guests[i];
      bounds.center.set(p.x, 0.93, p.y);
      // Keep children in their original small rigs. Only allocate full
      // skeletons inside the camera's near field, recycling them at the edges.
      const active =
        g.scale > 0.827 &&
        camera.position.distanceToSquared(bounds.center) < 36 ** 2 &&
        frustum.intersectsSphere(bounds);
      detailed.setX(i, Number(active));
      if (!active) return;
      const choice = choices[i],
        spec = people[choice],
        pool = slots[choice];
      const list = g.run ? pool.walk : pool.idle;
      const slot = g.run ? pool.moving++ : pool.standing++;
      if (!list[slot]) {
        list[slot] = makeActor(models[choice], choice, night, !g.run);
        group.add(list[slot].root);
      }
      const { root, material, mixer, clip, feet, hands, spine } = list[slot];
      root.visible = true;
      const scale = 0.42 + 0.58 * g.scale;
      const y = g.elevation + scale * spec.floor;
      root.position.set(p.x, y, p.y);
      root.rotation.y = p.z;
      root.scale.setScalar(scale);
      material.uniforms.elevation.value = g.elevation;
      material.uniforms.kit.value.set(
        colours[(i * 3 + choice * 2) % colours.length],
      );
      material.uniforms.trousers.value.set(denim[(i + choice) % denim.length]);
      const cycle = g.run
        ? p.w / (spec.stride * scale)
        : (t * (0.9 + (i % 5) * 0.043)) / clip.duration;
      mixer.setTime(((cycle + i * 0.367) % 1) * clip.duration);
      root.updateMatrixWorld(true);
      project(joints.shoes, feet, i, p, 0.052);
      project(joints.hands, hands, i, p);
      project(joints.hipsHead, spine, i, p);
    },
    dispose() {
      for (const pool of slots)
        for (const actor of [...pool.walk, ...pool.idle]) actor.dispose();
      detailed.array.fill(0);
      detailed.needsUpdate = true;
    },
  };
}
