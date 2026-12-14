import { fitLikeness } from "./likeness";
import { fitCleats } from "./cleats";
import clip from "./kick.json";
import * as T from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { useEffect, useMemo } from "react";
import { buildPlayer } from "./playerRig";

let asset: Promise<GLTF> | undefined;
function load() {
  return (asset ??= new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/capture/runner.glb"));
}

// Panels are cut in rest space. The skin and fabric use the same weights so
// lettering and cuffs stay attached during shoulder turns and follow-throughs.
function dress(mesh: T.SkinnedMesh, print: T.Texture) {
  const skin = (mesh.material as T.MeshStandardMaterial).clone();
  skin.color.set("#89533e");
  skin.roughness = 0.79;
  const shell = mesh.clone(false);
  shell.geometry = mesh.geometry.clone();
  const cloth = new T.MeshStandardMaterial({
    roughness: 0.87,
    side: T.DoubleSide,
  });
  const attr = shell.geometry.getAttribute("position");
  const rest = attr.clone();
  shell.geometry.setAttribute("pattern", rest);
  const normal = shell.geometry.getAttribute("normal");
  const v = new T.Vector3();
  for (let i = 0; i < attr.count; i++) {
    const x = rest.getX(i),
      y = rest.getY(i),
      z = rest.getZ(i);
    v.fromBufferAttribute(normal, i);
    let ease = 0.009;
    if (y > 0.96 && y < 1.34)
      ease +=
        0.025 * (1 - T.MathUtils.smoothstep(y, 1.04, 1.34)) +
        0.002 * Math.sin(108 * x + 12 * y);
    if (y > 0.63 && y < 0.96)
      ease += 0.018 * (1 - T.MathUtils.smoothstep(y, 0.7, 0.96));
    if (y < 0.53) ease = 0.004;
    let depth = z + ease * v.z;
    // Bridge the gap below the chest. A hanging jersey falls from the
    // sternum to the waistband instead of tracing each abdominal muscle.
    if (y > 1.01 && y < 1.47 && z > 0.02) {
      const panel =
        T.MathUtils.smoothstep(y, 1.01, 1.12) *
        (1 - T.MathUtils.smoothstep(y, 1.34, 1.47)) *
        (1 - T.MathUtils.smoothstep(Math.abs(x), 0.115, 0.19));
      const drape = 0.153 - 0.93 * x * x + 0.006 * Math.sin(74 * x + 4 * y);
      depth += panel * Math.max(0, drape - depth);
    }
    // Keep the shorts loose across the seat, away from the underlying anatomy.
    if (y > 0.81 && y < 1.02 && Math.abs(x) < 0.115 && z < -0.04) {
      const fill =
        T.MathUtils.smoothstep(y, 0.81, 0.91) *
        (1 - T.MathUtils.smoothstep(y, 0.975, 1.02));
      depth = T.MathUtils.lerp(
        depth,
        Math.min(depth, -0.154 + x * x * 0.65),
        fill,
      );
    }
    attr.setXYZ(i, x + ease * v.x, y + ease * v.y, depth);
  }
  // Relax the fabric over the deltoid and clavicle. Limit the displacement
  // to the outside of the skin, and pin the collar, print and sleeve ends.
  const edges = shell.geometry.index!;
  const neighbours = new Map<number, Set<number>>();
  for (let j = 0; j < edges.count; j += 3) {
    for (let k = 0; k < 3; k++) {
      const i = edges.getX(j + k);
      const width = Math.abs(rest.getX(i));
      if (
        width < 0.075 ||
        width > 0.36 ||
        rest.getY(i) < 1.28 ||
        rest.getY(i) > 1.56
      )
        continue;
      const ring = neighbours.get(i) ?? new Set<number>();
      ring
        .add(edges.getX(j + ((k + 1) % 3)))
        .add(edges.getX(j + ((k + 2) % 3)));
      neighbours.set(i, ring);
    }
  }
  // UV seams duplicate vertices. Share the neighbourhood on both sides.
  const rings = new Map<string, Set<number>>();
  for (const [i, ring] of neighbours) {
    const key = [rest.getX(i), rest.getY(i), rest.getZ(i)]
      .map((n) => Math.round(n * 100000))
      .join(",");
    const shared = rings.get(key) ?? ring;
    if (shared !== ring) for (const j of ring) shared.add(j);
    rings.set(key, shared);
    neighbours.set(i, shared);
  }
  const previous = attr.clone(),
    center = new T.Vector3(),
    point = new T.Vector3(),
    origin = new T.Vector3();
  for (let pass = 0; pass < 3; pass++) {
    previous.copyArray(attr.array);
    for (const [i, ring] of neighbours) {
      origin.fromBufferAttribute(rest, i);
      const w = Math.abs(origin.x);
      const amount =
        T.MathUtils.smoothstep(w, 0.075, 0.157) *
        (1 - T.MathUtils.smoothstep(w, 0.29, 0.36)) *
        T.MathUtils.smoothstep(origin.y, 1.28, 1.46);
      center.set(0, 0, 0);
      for (const j of ring) center.add(v.fromBufferAttribute(previous, j));
      point
        .fromBufferAttribute(previous, i)
        .lerp(center.divideScalar(ring.size), 0.34 * amount);
      v.fromBufferAttribute(normal, i).normalize();
      const gap = point.sub(origin).dot(v);
      point
        .addScaledVector(v, Math.max(0, 0.009 - 0.003 * amount - gap))
        .add(origin);
      attr.setXYZ(i, point.x, point.y, point.z);
    }
  }
  shell.geometry.computeVertexNormals();
  const motion = new T.Vector3();
  const folds = `
    float w=abs(pattern.x);
    float panel=smoothstep(1.12,1.4,pattern.y)*(1.-smoothstep(1.5,1.555,pattern.y))*(1.-smoothstep(.29,.355,w));
    float sleeve=smoothstep(.105,.24,w);
    float pull=motion.z*step(pattern.x,0.);
    float breath=sin(motion.x*1.92+.24*sin(.72*motion.x));
    float ripple=sin(w*97.+pattern.y*54.+motion.y*2.3*sin(motion.x*9.)+pull*3.);
    transformed+=normal*panel*(.003+.0024*breath*(1.-sleeve)+sleeve*(.0028+.001*motion.y)*ripple);
  `;
  // Lower the pronounced shoulder cap of the source superhero mesh.
  // Apply the same tailoring to skin and cloth before skeletal deformation.
  const slope = `
    float cap=smoothstep(.106,.234,abs(bindPoint.x))*(1.-smoothstep(.26,.36,abs(bindPoint.x)))*smoothstep(1.39,1.54,bindPoint.y);
    transformed.y-=.031*cap;
    transformed.z*=1.-.075*cap;
  `;
  // Tangent-free height gradients stay attached to the skinned panels,
  // including the folds radiating from the underarm and the tucked hem.
  const fabricLight = `
    if(shirt){
      vec3 dpX=dFdx(-vViewPosition), dpY=dFdy(-vViewPosition);
      vec3 sx=cross(dpY,normal),sy=cross(normal,dpX);
      float determinant=dot(dpX,sx);
      float facing=sign(determinant);
      float lift=fabricMotion.z*step(bindPoint.x,0.);
      float stride=fabricMotion.y*sin(fabricMotion.x*8.2+bindPoint.x*11.);
      float slack=.004*sin(fabricMotion.x*1.83)+.008*stride;
      float line=h+.44*w-.38*w*w+slack+lift*w*.21;
      float tuck=smoothstep(.978,1.04,h)*(1.-smoothstep(1.08,1.31,h));
      float pleat=sin(91.*bindPoint.x+8.*h+4.*sin(14.*h)+stride);
      float underarm=smoothstep(.04,.18,w)*(1.-smoothstep(.19,.31,w));
      float diagonal=h-.67*w+.17*bindPoint.z-.018*lift;
      float bump=tuck*(.0029*pleat+.0022*sin(123.*line+pleat))
         +.0024*underarm*sin(142.*diagonal+sin(line*43.))*
          (1.-smoothstep(.018,.149,abs(diagonal-1.238)))
         +.0013*underarm*sin(116.*line+cos(34.*line))*
          smoothstep(1.29,1.45,h);
      float hem=h-1.54-min(w,.1)*.16;
      bump+=.00086*exp(-abs(hem)*540.)+.00065*exp(-abs(w-.359)*680.);
      vec3 grad=dFdx(bump)*sx+dFdy(bump)*sy;
      normal=normalize(normal-facing*grad/max(abs(determinant),1.e-12));
    }
  `;
  const cut = `
 float h=bindPoint.y;
 float w=abs(bindPoint.x);
 bool shirt=h>.975&&w<.385&&h<1.555+min(w,.1)*.16;
 bool shorts=h>=.665&&h<=.975;
 bool socks=h<.506;
 bool kit=shirt||shorts||socks;
 `;
  for (const mat of [skin, cloth]) {
    mat.customProgramCacheKey = () => (mat === skin ? "leviSkin" : "leviKit");
    mat.onBeforeCompile = (s) => {
      s.uniforms.fabricMotion = { value: motion };
      s.uniforms.letters = { value: print };
      s.vertexShader =
        "varying vec3 bindPoint;\n" +
        (mat === cloth
          ? "attribute vec3 pattern; uniform vec3 fabricMotion;\n"
          : "") +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nbindPoint=" +
            (mat === cloth ? "pattern" : "position") +
            ";" +
            slope +
            (mat === cloth ? "vec3 motion=fabricMotion;" + folds : ""),
        );
      s.fragmentShader =
        "varying vec3 bindPoint; uniform sampler2D letters; uniform vec3 fabricMotion;\n" +
        s.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n" +
            cut +
            (mat === skin
              ? `
    if(kit)diffuseColor.rgb=shorts?vec3(.86,.86,.78):vec3(.004,.1,.05);

  `
              : `
   if(!kit)discard;
   vec3 green=vec3(.004,.145,.068);
   vec3 ivory=vec3(.94,.955,.86);
   vec3 gold=vec3(.69,.83,.28);
   vec3 dye=green;
   if(shirt){
     float seam=h+.46*w;
     float raglan=smoothstep(.09,.15,w)*(1.-smoothstep(.186,.237,w));
     float crease=sin(seam*156.+12.*sin(w*6.)+bindPoint.z*32.);
     dye*=.96+.035*cos(bindPoint.x*142.)+.085*raglan*crease;
     float piping=abs(seam-1.582);
     dye=mix(dye,vec3(.013,.24,.115),raglan*smoothstep(1.57,1.59,seam));
     dye=mix(dye,ivory,.29*raglan*(1.-smoothstep(.001,.0028,piping)));
     if(bindPoint.z>.04){
       vec2 chest=vec2(.5+(bindPoint.x-.091)/.063,(h-1.385)/.07);
       if(chest.y>.08&&chest.y<.775&&chest.x>.01&&chest.x<.99)
          dye=mix(dye,ivory,textureLod(letters,chest,2.).a);
     }
     if(w>.359||h<.988||h>1.54+min(w,.1)*.16)dye=ivory;
     if(w>.346&&w<.355)dye=gold;
     if(bindPoint.x>.298&&bindPoint.x<.342&&h>1.3)dye=gold;
     if(bindPoint.z<-.035&&w<.15){
       vec2 uv=vec2(.5-bindPoint.x/.302,(h-1.102)/.361);
       if(uv.y>.075&&uv.y<.978&&uv.x>.01&&uv.x<.99)dye=mix(dye,ivory,textureLod(letters,uv,1.65).a);
     }
   }else if(shorts){
     dye=ivory;
     if(h<.68||w>.187)dye=green;
   }else if(h<.11){
     dye=h<.015?gold:vec3(.011,.016,.018);
   }else if(h>.47||abs(h-.448)<.006)dye=ivory;
   // Staggered micro-mesh with distance filtering to avoid shimmer.
   vec2 weave=vec2(bindPoint.x+.54*bindPoint.z,h)*vec2(348.,456.);
   float detail=1.-smoothstep(.25,.82,max(fwidth(weave.x),fwidth(weave.y)));
   float knit=cos(6.283*weave.x+sin(3.142*weave.y))*sin(6.283*weave.y);
   dye*=1.+detail*.115*knit;
   if(shirt){
     float edge=abs(h-1.54-min(w,.1)*.16);
     float seam=min(edge,abs(w-.359));
     dye*=1.-.22*(1.-smoothstep(.0004,.0016,seam));
     if(edge<.013||w>.359)dye*=.94+.06*detail*cos(weave.x*5.+weave.y);
   }
   diffuseColor.rgb=dye;
  `),
        );
      if (mat === cloth)
        s.fragmentShader = s.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n" + fabricLight,
        );
    };
  }
  mesh.material = skin;
  shell.material = cloth;
  shell.name = "Stetson kit";
  mesh.parent!.add(shell);
  return motion;
}
function athlete(gltf: GLTF, print: T.Texture) {
  const model = clone(gltf.scene);
  const body = model.getObjectByName("SuperHero_Male") as T.SkinnedMesh;
  const face = fitLikeness(model, body);
  const fabric = dress(body, print);
  const removeCleats = fitCleats(model);
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = true;
      o.frustumCulled = false;
    }
  });
  const container = new T.Group();
  container.add(model);
  model.rotation.y = Math.PI;
  model.position.y = 0.012;
  const mixer = new T.AnimationMixer(model);
  const actions = ["idle", "walk", "jog", "sprint"].map((n) =>
    mixer.clipAction(T.AnimationClip.findByName(gltf.animations, n)!).play(),
  );
  const links = [
    "spine_01 spine_02",
    "spine_03 neck_01",
    "thigh_l calf_l",
    "calf_l foot_l",
    "foot_l ball_l",
    "thigh_r calf_r",
    "calf_r foot_r",
    "foot_r ball_r",
    "upperarm_l lowerarm_l",
    "lowerarm_l hand_l",
    "upperarm_r lowerarm_r",
    "lowerarm_r hand_r",
  ].map((pair) => pair.split(" ").map((name) => model.getObjectByName(name)!));
  const names = [
    "thigh_r",
    "calf_r",
    "foot_r",
    "upperarm_l",
    "upperarm_r",
    "lowerarm_r",
    "spine_03",
    "Head",
    ...new Set(links.map((pair) => pair[0].name)),
  ];
  // The library stance closes both fists. Relax finger curls at rest and open the waving hand.
  const fingers: { node: T.Object3D; rest: T.Quaternion }[] = [];
  model.traverse((node) => {
    if (/^(thumb|index|middle|ring|pinky)_0[123]_/.test(node.name)) {
      fingers.push({ node, rest: node.quaternion.clone() });
      names.push(node.name);
    }
  });
  const joints = [...new Set(names)].map((n) => model.getObjectByName(n)!);
  const base = joints.map((b) => b.quaternion.clone());
  let last = 0,
    speed = 0,
    wave = 0;
  const axis = new T.Vector3(),
    q = new T.Quaternion(),
    rotation = new T.Quaternion();
  // Convert the athlete's sagittal and lateral axes into each joint's parent space.
  function turn(i: number, x: number, z: number, amount: number) {
    if (!amount) return;
    const node = joints[i];
    node.parent!.getWorldQuaternion(q).invert();
    axis
      .set(x, 0, z)
      .applyQuaternion(container.getWorldQuaternion(rotation))
      .applyQuaternion(q);
    node.quaternion.premultiply(rotation.setFromAxisAngle(axis, amount));
  }

  const from = new T.Vector3(),
    to = new T.Vector3(),
    next = new T.Vector3(),
    anchor = new T.Vector3();
  function applyCapture(seconds: number) {
    const f = seconds * 45 + 24;
    if (f < 0 || f >= 48) return;
    const weight =
      T.MathUtils.smoothstep(f, 0, 10) *
      (1 - T.MathUtils.smoothstep(f, 34, 48));
    const i = Math.floor(f);
    container.getWorldQuaternion(rotation);
    for (const [j, [joint, end]] of links.entries()) {
      from.copy(end.position).normalize().applyQuaternion(joint.quaternion);
      to.fromArray(clip[i], j * 3)
        .lerp(next.fromArray(clip[i + 1], j * 3), f - i)
        .normalize()
        .applyQuaternion(rotation)
        .applyQuaternion(joint.parent!.getWorldQuaternion(q).invert());
      q.setFromUnitVectors(from, to);
      joint.quaternion.premultiply(q.slerp(new T.Quaternion(), 1 - weight));
    }
    // Hold the plant foot through the strike, independent of the source actor's proportions.
    container.worldToLocal(
      model.getObjectByName("foot_l")!.getWorldPosition(anchor),
    );
    model.position.addScaledVector(
      next.set(-0.16, 0.091, -0.13).sub(anchor),
      weight,
    );
  }
  return {
    body: container,
    pose(
      t: number,
      phase: number,
      target: number,
      kick: number,
      salute: boolean,
      strike?: number,
      greet = 0,
    ) {
      model.position.set(0, 0.012, 0);
      const dt = Math.min(0.08, Math.max(0, t - last));
      last = t;
      speed = T.MathUtils.damp(speed, target, 11, dt);
      wave = T.MathUtils.damp(wave, salute ? 1 : 0, 7, dt);
      fabric.set(t, speed, wave);
      face.update(t, dt, speed, kick, salute, strike, greet);
      const blend = speed * 3;
      joints.forEach((b, i) => b.quaternion.copy(base[i]));
      actions.forEach((a, i) => {
        a.setEffectiveWeight(Math.max(0, 1 - Math.abs(i - blend)));
        a.time =
          i === 0
            ? t % a.getClip().duration
            : T.MathUtils.euclideanModulo(phase / (2 * Math.PI), 1) *
              a.getClip().duration;
      });
      mixer.update(0);
      joints.forEach((b, i) => base[i].copy(b.quaternion));
      for (const { node, rest } of fingers) {
        const open = node.name.endsWith("_r") ? wave : 0;
        node.quaternion.slerp(rest, 0.68 - 0.28 * speed + 0.27 * open);
      }
      if (strike !== undefined && Math.abs(strike) < 0.54) {
        applyCapture(strike);
        return;
      }
      turn(0, 1, 0, kick * 1.16);
      turn(1, 1, 0, -Math.abs(kick) * 0.32);
      turn(2, 1, 0, -kick * 0.2);
      turn(3, 0, 1, -Math.abs(kick) * 0.74);
      turn(4, 0, 1, wave * 2.25 + Math.abs(kick) * 0.41);
      turn(5, 0, 1, wave * (0.48 + 0.32 * Math.sin(5 * t)));
      turn(6, 0, 1, -kick * 0.25);
      turn(7, 1, 0, 0.13 * speed);
    },
    dispose() {
      mixer.stopAllAction();
      face.dispose();
      removeCleats();
      mixer.uncacheRoot(model);
      body.skeleton.dispose();
      const kit = model.getObjectByName("Stetson kit") as T.Mesh;
      kit.geometry.dispose();
      (kit.material as T.Material).dispose();
      (body.material as T.Material).dispose();
    },
  };
}

function createRig(print: T.Texture) {
  const body = new T.Group(),
    fallback = buildPlayer(print);
  let active: ReturnType<typeof athlete> | undefined;
  body.add(fallback.body);
  return {
    body,
    pose(
      t: number,
      phase: number,
      target: number,
      kick: number,
      salute: boolean,
      strike?: number,
      greet = 0,
    ) {
      if (active) active.pose(t, phase, target, kick, salute, strike, greet);
      else fallback.pose(t, phase, target, kick, salute);
    },
    attach(g: GLTF) {
      active = athlete(g, print);
      body.clear().add(active.body);
      body.name = "matchday-runner";
    },
    dispose() {
      active?.dispose();
      fallback.dispose();
      print.dispose();
    },
  };
}
export function usePlayer(print: T.Texture) {
  const rig = useMemo(() => createRig(print), [print]);
  useEffect(() => {
    let mounted = true;
    load()
      .then((g) => {
        if (mounted) rig.attach(g);
      })
      .catch(() => {
        asset = undefined;
      });
    return () => {
      mounted = false;
      rig.dispose();
    };
  }, [rig]);
  return rig;
}
