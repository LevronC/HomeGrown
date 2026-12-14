"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { getScrollState } from "@/lib/scroll/scrollStore";

// A common low-poly rig, drawn in one instanced batch. The vertex shader handles
// individual gestures so only the match clock and stadium cues change per frame.
const vertex = `
attribute vec4 seat;
attribute vec4 identity;
attribute vec3 jersey;
attribute vec3 complexion;
attribute float part;
uniform float seconds;
uniform float reaction;
uniform float home;

varying vec3 colour;
varying vec2 cloth;
varying float section;
varying float look;
varying vec3 character;
void main(){
  float phase=identity.x;
  float build=identity.y;
  float action=identity.z;
  float style=identity.w;
  // Neighbours share a cue but choose their own pace and recovery.
  float tempo=seconds*(.79+.39*fract(phase*5.7));
  float along=abs(seat.x)>40.?seat.z:seat.x;
  float block=floor(along/4.5);
  float local=seconds*1.23+block*1.33+phase*.08;
  float cue=reaction-.27*fract(phase*4.)-.009*abs(along)-.05*sin(block);
  float roar=smoothstep(0.,.36,cue)*(1.-smoothstep(1.1+.65*style,2.5+action,cue));
  float ripple=pow(max(0.,cos(seconds*.47+along*.127+phase*.015)),14.);
  float attention=smoothstep(.04,.76,sin(tempo*.77+phase)+.44*cos(local*.71));
  float chat=smoothstep(.56,.92,cos(tempo*.51+phase))*(1.-roar)*(1.-attention);
  float energy=max(roar,max(home*(.35+.39*attention),ripple*.57));
  float pulse=.5+.5*sin(tempo*5.2+phase+.4*sin(local));
  float cheering=energy*(.73+.27*pulse);
  float restless=smoothstep(.62,.95,sin(tempo*.37+phase));
  float stand=smoothstep(.43,.66,fract(phase*1.63)+roar*.66+restless*.29);
  // Short take-off with a planted interval, and knees dipping before the leap.
  float cycle=fract(tempo*1.85+phase);
  float air=max(0.,1.-pow(abs(cycle-.4)*3.3,2.));
  float jump=air*energy*(.08+.17*style)*stand*step(.25,action);
  float lift=.009*sin(tempo*2.+phase)+jump+.38*stand+.105-.035*energy*(1.-air);
  float lean=.029*sin(tempo*1.25+phase)+.019*sin(local)+.046*chat*sign(style-.5);
  float forward=.095*(1.-stand)+.041*attention-.035*cheering;
  vec3 p=position;
  vec3 base=jersey;
  float signX=sign(p.x);
  float gesture=clamp(cheering+attention*(.49+.29*sin(local+phase))+.18*chat,0.,1.);
  bool scarf=action>.87;
  bool clapping=action<.34;
  float up=scarf?.19+.45*attention+.12*sin(tempo*2.2+phase)+.34*cheering:
    clapping?0.:gesture*(action>.57?1.:step(0.,p.x));
  float side=signX;
  float cap=step(.74,style);
  float hair=fract(phase*2.37);
  vec3 hairColor=hair<.65?vec3(.021,.013,.009):hair<.9?vec3(.12,.043,.015):vec3(.38,.23,.08);
  float age=fract(phase*3.85);
  float cut=fract(phase*1.552);
  float chant=cheering*(.5+.5*sin(tempo*9.+phase));
  character=vec3(age,cut,chant);
  if(part<.5){
    float waist=smoothstep(.31,.55,p.y);
    p.x*=build*(.88+.12*waist+.11*cut*(1.-waist));
    p.z*=.87+.21*age+.12*cut;
    p.y+=.014*signX*sin(tempo*1.25+phase)*waist;
    p.z+=forward*smoothstep(.25,.79,p.y);
    if(p.y>.765)base=mix(jersey,complexion,.86);
    p.x+=lean;
    p.y+=lift;
  }else if(part<3.5){
    base=part<1.5?complexion:mix(hairColor,jersey,cap);
    if(part<1.5){
      p.x*=.83+.22*age+.06*build;
      p.y-=.013*chant*(1.-smoothstep(.78,.92,p.y));
      p.z+=.009*age;
    }
    if(part>2.5&&cap<.5)p=vec3(0.,.9,0.);
    if(part>1.5&&part<2.5){
      p.x*=.88+.19*cut+.065*build;
      if(cap<.5){
        float curls=step(.64,cut);
        p.y+=.017*curls*sin(phase+uv.x*34.)+.024*cut-.025*age;
        base=mix(base,vec3(.39,.34,.29),smoothstep(.86,1.,age));
        if(cut<.15)p.y=.96+(p.y-.96)*.55;
      }
      p.y+=hair*.027;
      if(cap<.5){
        p.y+=.033*hair;
        p.y-=smoothstep(.69,.84,cut)*(1.-smoothstep(-.06,.06,p.z))*(.19+.12*hair);
        p.x*=1.+.17*hair;
      }
    }
    float turn=(.14*sin(tempo*.83+phase)+.67*chat*sign(style-.5))*(1.-cheering);
    float nod=.09*sin(tempo*1.7+phase)+.21*chat*sin(tempo*5.)-.23*cheering;
    p.yz-=vec2(.81,.01);
    p.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*p.yz;
    p.yz+=vec2(.81,.01);
    p.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xz;
    p.z+=forward;
    p.x+=lean+.012*sin(tempo*1.9+phase);
    p.y+=lift+.012*cos(tempo*2.3+phase)+chat*.018*sin(tempo*6.2);
  }else if(part<6.5){
    vec3 shoulder=vec3(side*.185*build+lean,.675+lift,forward*.88);
    vec3 elbow;
    vec3 hand=shoulder+vec3(side*(.06+.089*up),-.32+.834*up,.2);
    if(clapping){
      float burst=max(attention,cheering);
      float clap=mix(.56,.5+.5*cos(tempo*13.8+phase+.46*sin(local)),burst);
      hand=vec3(lean+side*(.046+.13*clap),.42+lift+.29*burst+.19*cheering,.26+forward+.052*burst);

    }else if(scarf){
      hand=vec3(lean+side*.334, .77+.414*up+lift+side*.045*sin(local),.16);
    }else if(action>.6){
      hand.x+=.088*sin(tempo*5.1+phase)*up;
    }
    // Bend at the elbow instead of stretching the forearm to meet the hand.
    vec3 reach=hand-shoulder;
    float span=clamp(length(reach),.06,.524);
    vec3 axis=normalize(reach);
    vec3 pole=vec3(side*.54,-1.,-.58);
    vec3 bend=normalize(pole-axis*dot(pole,axis));
    hand=shoulder+axis*span;
    elbow=(shoulder+hand)*.5+bend*sqrt(max(0.,.265*.265-.25*span*span));
    vec3 a=part<4.5?shoulder:elbow;
    vec3 b=part<4.5?elbow:hand;
    if(part>4.5||(part<4.5&&p.y>.16+cut*.24))base=complexion;
    vec3 offset=vec3(p.x-side,p.y,p.z);
    offset.xz*=.82+.19*build;
    if(part>5.5)p=hand+offset;
    else{
      vec3 dir=normalize(b-a);
      vec3 right=normalize(cross(dir,vec3(0.,0.,1.)));
      p=mix(a,b,offset.y+.5)+right*offset.x+cross(right,dir)*offset.z;
    }
  }else if(part<7.5){
    p.x+=lean;
    p.y+=lift+ .77+.414*up+position.x*.135*sin(local)-(.09-.055*up)*cos(position.x*4.7);
    if(!scarf)p=vec3(0.,.8,0.);
    base=vec3(.008,.195,.085);
  }else if(part<8.5){
    base=vec3(.025,.045,.054);
    p.y*=1.+(lift-jump)*2.;p.y+=jump;
    p.z+=.22*(1.-stand)*(1.-abs(position.y-.18)*4.);
  }else if(part>9.5){
    base=fract(phase*4.8)>.45?vec3(.59,.6,.55):vec3(.013,.018,.016);
    p.z+=.105*(1.-stand);
    p.y+=jump;
  }else{
    base=mix(jersey,vec3(.88,.9,.71),step(.35,fract(phase*3.)));
    p.x+=lean;p.y+=lift;p.z+=forward*.88;
  }
  // Keep feet planted as seats vary from smaller children to tall adults.
  float youth=1.-smoothstep(.035,.105,age);
  p.y*=(.91+.2*fract(phase*.37))*(1.-.19*youth);
  p.x*=1.-.14*youth;
  p.z*=1.-.09*youth;
  float cs=cos(seat.w),sn=sin(seat.w);
  p.xz=mat2(cs,-sn,sn,cs)*p.xz;
  p+=seat.xyz;
  float shade=.62+.23*normal.y+.17*normal.z+.14*normal.x;
  colour=base*shade*(.76+.38*fract(phase*1.23))*(.65+.35*smoothstep(.12,.88,p.y));
  cloth=uv;section=part;look=style;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fragment = `
uniform float daylight;
varying vec3 colour;
varying vec2 cloth;
varying float section;
varying float look;
varying vec3 character;
void main(){
 vec3 c=colour;
 float age=character.x;
 float cut=character.y;
 if(section<.5){
   float x=min(cloth.x,1.-cloth.x);
   float y=cloth.y;
   float fold=sin(45.*cloth.x+sin(y*7.+cut*12.));
   c*=.93+.07*fold;
   if(look>.76&&abs(y-.56)<.067)c=mix(c,vec3(.87,.89,.74),.64);
   if(look<.19&&fract(cloth.x*10.)<.34)c*=.55;
   float collar=.93-.17*(1.-smoothstep(.01,.13,x));
   if(abs(y-collar)<.026)c=mix(c,vec3(.81,.78,.64),.65);
   if(cut>.68&&x<.104&&y>.37&&y<.74)c*=.57;
   c*=.63+.37*smoothstep(.17,.43,y);
 }
 if(abs(section-1.)<.1){
   vec2 f=vec2(abs(cloth.x-.25),cloth.y);
   float chin=.32+.38*f.x;
   if(cut<.23&&age>.11&&f.y<chin)c*=.29;
   if(f.x>.158&&f.y>.42)c*=.53;
   if(f.y>.706+.25*f.x)c*=.41;
   float eye=length((f-vec2(.059,.527))*vec2(1.,.84));
   float brow=abs(f.y-.602+abs(f.x-.063)*.43);
   if(f.x<.104&&brow<.017)c*=.33;
   if(eye<.028)c*=.13;
   if(look>.84&&eye<.054)c=vec3(.014,.026,.029)+.042*smoothstep(.52,.57,f.y);
   if(f.x<.029&&f.y>.411&&f.y<.52)c*=1.24;
   if(f.x<.029&&abs(f.y-.413)<.013)c*=.44;
   float mouth=length(vec2(f.x/.061,(f.y-.335-f.x*.32)/(.019+.059*character.z)));
   if(mouth<1.)c*=.16;
   if(character.z>.41&&mouth<.8&&f.y>.353)c=vec3(.61,.54,.43);
   c*=.56+.48*smoothstep(.17,.48,f.y);
 }
 if(abs(section-7.)<.2&&fract(cloth.x*5.)<.38)c=vec3(.92,.93,.79);
 gl_FragColor=vec4(c*mix(.72,1.02,daylight),1.);
 #include <colorspace_fragment>
}`;

function geometry(compact: boolean, ends: boolean) {
  const g = new T.InstancedBufferGeometry();
  const positions: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    parts: number[] = [],
    indices: number[] = [];
  function piece(
    id: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    round = false,
  ) {
    const shape =
      id === 0 && h > 0.2
        ? new T.LatheGeometry(
            [
              [0.414, -0.5],
              [0.396, -0.14],
              [0.48, 0.24],
              [0.49, 0.34],
              [0.362, 0.438],
              [0.157, 0.5],
            ].map(([r, y]) => new T.Vector2(r, y)),
            10,
          )
        : id === 0
          ? new T.CylinderGeometry(0.5, 0.49, 1, 7, 1, true)
          : id === 4 || id === 5
            ? new T.CylinderGeometry(0.41, 0.5, 1, 6, 1, true)
            : round
              ? new T.SphereGeometry(0.5, id === 1 ? 12 : 7, id === 1 ? 8 : 5)
              : new T.BoxGeometry();
    // Shape a tapered jaw, cheekbones and nose directly in the shared
    // head topology so every seat retains a profile under side lighting.
    if (id === 1) {
      const p = shape.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const jaw = 1 - T.MathUtils.smoothstep(y, -0.44, -0.04);
        const nose = z > 0.38 && Math.abs(x) < 0.012 && y <= 0.01 && y > -0.22;
        p.setXYZ(
          i,
          x * (1 - 0.19 * jaw),
          y,
          z + 0.056 * jaw + (nose ? 0.102 : 0),
        );
      }
      shape.computeVertexNormals();
    }
    const start = parts.length;
    shape.scale(w, h, d);
    shape.translate(x, y, z);
    positions.push(...shape.attributes.position.array);
    normals.push(...shape.attributes.normal.array);
    uv.push(...shape.attributes.uv.array);
    for (let j = 0; j < shape.attributes.position.count; j++) parts.push(id);
    for (const j of shape.index!.array) indices.push(start + j);
    shape.dispose();
  }
  piece(0, 0, 0.517, 0, 0.445, 0.49, 0.306, true);
  piece(0, 0, 0.783, 0.014, 0.136, 0.105, 0.14);
  piece(1, 0, 0.912, 0.035, 0.217, 0.277, 0.238, true);
  piece(2, 0, 0.997, 0.012, 0.237, 0.154, 0.254, true);
  piece(3, 0, 0.99, 0.15, 0.258, 0.025, 0.145);
  for (const side of [-1, 1]) {
    piece(4, side, 0, 0, 0.132, 1, 0.132);
    piece(5, side, 0, 0, 0.086, 1, 0.088);
    piece(6, side, 0, 0, 0.095, 0.126, 0.095, true);
    piece(8, side * 0.105, 0.17, 0.043, 0.142, 0.34, 0.166, true);
    piece(10, side * 0.105, 0.044, 0.094, 0.14, 0.088, 0.242);
  }
  piece(7, 0, 0, 0.194, 0.76, 0.124, 0.028);
  piece(9, 0.085, 0.665, 0.14, 0.047, 0.055, 0.019);
  g.setIndex(indices);
  for (const [name, array, size] of [
    ["position", positions, 3],
    ["normal", normals, 3],
    ["uv", uv, 2],
    ["part", parts, 1],
  ] as const)
    g.setAttribute(name, new T.Float32BufferAttribute(array, size));
  let seed = 27319;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const seats: number[] = [],
    identity: number[] = [],
    shirts: number[] = [],
    faces: number[] = [];
  const palette = [
    "#f6efdc",
    "#145d43",
    "#258854",
    "#04452f",
    "#e2e7df",
    "#0f3033",
    "#365954",
    "#e7b843",
    "#768da1",
    "#952f38",
  ];
  const tones = [
    "#623a24",
    "#956349",
    "#d09b74",
    "#81462c",
    "#bd7960",
    "#e9b58e",
    "#543323",
    "#dfb493",
  ];
  function place(x: number, y: number, z: number, yaw: number) {
    seats.push(
      x + 0.094 * (random() - 0.5),
      y,
      z + 0.108 * (random() - 0.5),
      yaw + (random() - 0.5) * 0.63,
    );
    identity.push(random() * 41, 0.77 + 0.46 * random(), random(), random());
    const block = Math.floor((x + z + 110) / 8);
    const shirt =
      random() < 0.34
        ? block % 3
        : Math.floor(random() ** 1.6 * palette.length);
    shirts.push(...new T.Color(palette[shirt]).toArray());
    faces.push(
      ...new T.Color(tones[Math.floor(random() * tones.length)]).toArray(),
    );
  }
  for (const s of [-1, 1]) {
    for (let r = 0; r < (s < 0 ? 5 : 4) - (compact ? 2 : 0); r++) {
      for (let i = 0; i < 144; i++) {
        const z = i * 0.63 - 45;
        if (
          random() < (s < 0 ? 0.09 : 0.21) ||
          (Math.abs(Math.abs(z) - 14) < 2 && r === 0) ||
          (Math.abs(Math.abs(z) - 38) < 2 && r === 0)
        )
          continue;
        place(
          s * (42 + r * 2.6),
          (s < 0 ? 2.31 : 2.08) + r * (s < 0 ? 1.4 : 1.35),
          z,
          (-s * Math.PI) / 2,
        );
      }
    }
    if (ends)
      for (let r = 0; r < 9; r++)
        for (let j = 0; j < 116; j++) {
          const x = (j - 57.5) * 0.63;
          if (Math.abs(x - 12 * Math.round(x / 12)) < 0.86 || random() < 0.075)
            continue;
          place(x, 2.65 + r * 0.6, s * (61 + r * 1.08), s === 1 ? Math.PI : 0);
        }
  }
  for (const [name, array, size] of [
    ["seat", seats, 4],
    ["identity", identity, 4],
    ["jersey", shirts, 3],
    ["complexion", faces, 3],
  ] as const)
    g.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array(array), size),
    );
  g.instanceCount = seats.length / 4;
  return g;
}
export function StandCrowd({
  compact,
  preview,
  ends = false,
  reduced = false,
}: {
  compact: boolean;
  preview: boolean;
  ends?: boolean;
  reduced?: boolean;
}) {
  const bank = useMemo(() => geometry(compact, ends), [compact, ends]);
  const mesh =
    useRef<T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>>(null);
  const cheer = useRef(-Infinity);
  const uniforms = useMemo(
    () => ({
      seconds: { value: 0 },
      reaction: { value: -1 },
      home: { value: 0 },
      daylight: { value: 0 },
    }),
    [],
  );
  useEffect(() => {
    const rise = () => {
      cheer.current = performance.now();
    };
    window.addEventListener("match-cheer", rise);
    return () => {
      window.removeEventListener("match-cheer", rise);
      bank.dispose();
    };
  }, [bank]);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const scroll = getScrollState();
    mesh.current.visible = preview || scroll.globe >= 0.967;
    const u = mesh.current.material.uniforms;
    u.seconds.value = reduced ? 0 : clock.elapsedTime;
    u.reaction.value = reduced
      ? -1
      : (performance.now() - cheer.current) / 1000;
    u.home.value = scroll.activeSectionId === "home-end" ? 1 : 0;
    u.daylight.value =
      document.documentElement.dataset.match === "night" ? 0 : 1;
  });
  return (
    <mesh ref={mesh} geometry={bank} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        side={T.DoubleSide}
      />
    </mesh>
  );
}
