import * as T from "three";

import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  makeSupporters,
  routeAt,
  supporterFiles,
  type Guest,
} from "./supporters";

// The body and its soft shadow sample the same path and walk cycle. Everything
// moves in metres, including the planting leg while its foot is on the ground.
const gait = /* glsl */ `
 attribute vec4 path;
 attribute vec4 walk;
 attribute float elevation, detailed;
 uniform float seconds;
 uniform float dark;
 const float pi=3.14159265;
 mat2 rotate2(float a) {
   float s=sin(a), c=cos(a);
   return mat2(c,s,-s,c);
 }
 struct Pose {
   vec2 center;
   mat2 heading;
   float walking;
   float cycle;
   float bob;
   float sway;
 };
 Pose pose() {
   float reach=walk.x;
   float theta=path.z;
   vec2 origin=path.xy;
   float along=walk.z;
   float moving=step(1.,reach);
   float cycle=fract(along/(1.30*path.w)+walk.w);
   float lead=cos(2.*pi*cycle);
   float bob=mix(.004*sin(1.81*seconds+walk.w),-.005-.062*lead*lead,moving);
   float sway=mix(.03*sin(seconds*.73+walk.w*4.),.028*sin(2.*pi*cycle),moving);
   return Pose(origin,rotate2(-theta),moving,cycle,bob,sway);
 }
 // Local ankle height, depth and toe roll. During stance the shoe moves
 // exactly opposite the pelvis. Hermite interpolation keeps speed continuous
 // through toe-off and heel strike.
 vec3 ankle(Pose a, float side){
   float t=fract(a.cycle+step(0.,side)*.5);
   float lift=clamp((t-.54)/.46,0.,1.);
   float flex=sin(pi*lift);
   float d=1.30*(.27-t+smoothstep(0.,1.,lift));
   return vec3(.081+.149*flex*(1.-.5*lift)*a.walking,
     mix(.074*side*sin(walk.w*6.),d,a.walking),
     .53*flex*cos(pi*.87*lift)*a.walking);
 }
`;

const walker =
  gait +
  /* glsl */ `
 attribute vec2 surface;
 attribute vec3 shirt,skin,pants,hair;
 // width, hairstyle, outfit, accessories
 attribute vec4 look;
 varying vec3 rgb;
 varying vec3 rest;
 varying float region;
 varying vec3 printInk;
 varying vec2 outfit;
 void main() {
   if(detailed>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
   Pose a=pose();
   float part=surface.x;
   float side=sign(position.x);
   float phase=seconds*(.77+.06*walk.w)+walk.w*5.;
   float rocking=sin(2.*pi*a.cycle);
   float swing=a.walking*cos(2.*pi*a.cycle);
   vec3 n=normal;
   vec3 p=position;
   float width=look.x;
   float bag=step(.68,look.w);
   float shorts=step(.62,look.z);
   float cap=step(3.5,look.y);
   float extra=step(1.5,look.y)*(1.-cap);
   float sweater=1.-step(.19,look.z);
   float jersey=step(.19,look.z)*(1.-step(.58,look.z))+step(.88,look.z);
   float cut=fract(look.w*11.);
   vec3 ink=shirt.g>.44?vec3(.009,.127,.073):vec3(.9,.855,.675);
   vec3 color=shirt;
   float ao=surface.y;
   float idle=1.-a.walking;
   float atWindow=step(.1,elevation);
   float attention=idle*(.5+.5*sin(phase*.47+walk.w));
   attention=mix(attention,.76+.24*sin(phase),atWindow);
   float lean=a.sway+idle*.037*sin(phase*.63);
   mat2 shoulder=rotate2(-.152*swing+.055*sin(phase)+idle*.139*sin(phase*.65));
   // Torso, waist, arms, legs, shoes, head, hair, cap, ponytail, backpack.
   if(part<1.5 || part>8.5) {
     if(part>.5 && part<1.5)color=pants;
     if(part>8.5){
       if(bag<.5) p=vec3(0.,1.15,0.);
       color=mix(vec3(.021,.025,.03),vec3(.169,.09,.053),step(.88,look.w));
       if(p.y>1.17 && p.y<1.21)color=ink*.32;
     }
     p.x*=width;
     p.z*=width;
     if(part<.5) {
       // Vary the fit from a loose supporter shirt to a tucked-in tee.
       float hem=1.-smoothstep(.88,1.14,p.y);
       p.y+=hem*(cut-.46)*.112;
       p.xz*=1.+hem*(.08-.164*cut);
       p.z+=(.011*sin(phase*2.)+attention*.035)*smoothstep(1.,1.35,p.y);
       float fold=sin(65.*p.y+19.*p.x+walk.w)*sin(32.*p.x+14.*p.y);
       color*=1.+.147*fold;
       if(p.y>1.436) color=mix(color,ink,.82*jersey);
     }
     float twist=smoothstep(.85,1.27,p.y);
     p.xz=mix(p.xz,shoulder*p.xz,twist);
     n.xz=mix(n.xz,shoulder*n.xz,twist);
     p.y+=a.bob-.017*side*swing*twist;
     p.x+=lean;
   } else if(part<2.5) {
     // Shoulder and elbow rotate separately. Queues shift their weight,
     // occasionally gesturing with one hand while the other rests.
     float activeHand=step(0.,side*cos(walk.w*13.));
     float gesture=idle*mix(.2*attention,smoothstep(-.17,.93,sin(.89*phase)),activeHand);
     float resting=idle*step(.52,fract(walk.w))*(1.-activeHand);
     gesture=max(gesture,atWindow*activeHand*(.68+.19*sin(phase*.74)));
     float angle=mix(-.045+.092*sin(phase)-.28*gesture,+.116-.324*side*swing,a.walking);
     float bend=mix(.28+1.1*gesture+.71*resting,.335+.137*side*swing,a.walking);
     float arm=smoothstep(1.038,1.107,p.y);
     vec2 elbow=vec2(1.074,0.);
     mat2 lift=rotate2(angle), flex=rotate2(-bend*(1.-arm));
     p.yz=elbow+flex*(p.yz-elbow);
     p.yz=vec2(1.358,0.)+lift*(p.yz-vec2(1.358,0.));
     n.yz=lift*flex*n.yz;
     // Bring the sleeve head into the shoulder as the arm rotates.
     float seam=smoothstep(1.23,1.415,position.y);
     float freeArm=1.-smoothstep(.83,1.36,position.y);
     p.x=(p.x-side*.055*seam)*width+side*freeArm*(.023*gesture+.052*resting+.032*cut);
     p.y+=.013*seam;
     p.xz=shoulder*p.xz;
     p.x+=lean;
     n.xz=shoulder*n.xz;
     p.y+=a.bob-.017*side*swing;
     color=position.y<1.176 && (sweater<.5 || position.y<.829)?skin:shirt;
     if(position.y>1.177 && position.y<1.21)color=mix(color,ink,jersey);
   } else if(part<4.5) {
     vec3 foot=ankle(a,side);
     vec2 end=foot.xy;
     float legWidth=.093*side;
     if(part<3.5) {
       // Equal-length two-link IK. Pick the forward knee solution.
       vec2 hip=vec2(.946+a.bob,0.);
       vec2 axis=hip-end;
       vec2 knee=.5*(end+hip)+vec2(-axis.y,axis.x)*sqrt(max(0.,.44*.44/dot(axis,axis)-.25));
       float thigh=smoothstep(.46,.55,p.y);
       vec2 up=normalize(mix(knee-end,hip-knee,thigh));
       mat2 bone=mat2(up,vec2(-up.y,up.x));
       p.yz=knee+bone*(p.yz-vec2(.508,0.));
       n.yz=bone*n.yz;
       float waistband=smoothstep(.75,.91,p.y);
       p.x=legWidth+(p.x-legWidth)*width+lean*smoothstep(.08,.89,p.y);
       p.x=mix(p.x,.084*side*width+lean,waistband*.68);
       p.z*=1.-.86*waistband;
       color=shorts>.5 && position.y<.56 ? skin : pants;
       if(position.y<.224 && shorts>.5)color=vec3(.73,.715,.69);
     } else {
       mat2 roll=rotate2(foot.z);
       p.x=mix(legWidth,p.x,.86);
       p.yz=end+roll*(vec2(p.y,p.z*.93)-vec2(.081,0.));
       n.yz=roll*n.yz;
       color=position.y<.034?vec3(.71,.72,.69):mix(pants*.62,vec3(.55),step(.52,look.w));
     }
   } else {
     color=skin;
     if(part>5.5)color=hair;
     if(part<5.5){
       float skull=smoothstep(1.47,1.56,p.y);
       p.x*=1.+(.12*cut-.06)*skull;
       // Brow and cap occlusion. A softer, slightly warmer jaw in shadow.
       color*=1.-.49*cap*smoothstep(.025,.094,p.z)*smoothstep(1.54,1.65,p.y);
       if(p.z>.05 && look.y<1.5 && cut<.38)
         color*=.45+.55*smoothstep(1.5,1.573,p.y-.22*abs(p.x));
     }
     if(part>5.5 && part<6.5){
       float curl=sin(72.*position.x+1.)*cos(123.*position.z);
       p.xz*=1.+.055*curl+.17*step(.5,look.y)*(1.-extra-cap);
       p.y+=.013*curl+.045*step(.5,look.y)*(1.-extra-cap);
       p.y-=.145*extra*cut*(1.-smoothstep(1.55,1.687,p.y))*(1.-smoothstep(.01,.084,p.z));
       color*=1.+.24*curl;
       p.xz*=1.-.124*cap*smoothstep(1.60,1.66,p.y);
     }
     if(part>6.5 && part<7.5) {
       if(cap<.5)p=vec3(0.,1.67,0.);
       color=look.y>4.5?ink:mix(shirt,vec3(.018,.028,.046),step(.44,cut));
       if(position.z>.132) color*=.72;
     }
     if(part>7.5){
       if(extra<.5)p=vec3(0.,1.67,0.);
       p.y-=(1.-smoothstep(1.46,1.62,p.y))*step(2.5,look.y)*.15;
       p.x+=.045*rocking*a.walking*(1.-smoothstep(1.46,1.62,p.y));
     }
     mat2 glance=rotate2(.30*sin(.88*phase)+.118*sin(.39*phase+1.)+.05*swing);
     mat2 pitch=rotate2(.033+.048*sin(1.39*phase)+.093*attention);
     p.yz=vec2(1.46,0.)+pitch*(p.yz-vec2(1.46,0.));
     n.yz=pitch*n.yz;
     p.xz=glance*p.xz;
     n.xz=glance*n.xz;
     p.x+=lean;
     p.y+=a.bob*.72;
     p.z+=.025*a.walking;
   }
   p*=path.w;
   p.y+=elevation;
   p.xz=a.center+a.heading*p.xz;
   n.xz=a.heading*n.xz;
   n=normalize(n);
   // Cool skylight and sun, plus warm light leaking through the nearest
   // windows at night. Luminance changes as people walk under each fixture.
   vec3 sun=normalize(vec3(-.95,1.,.58));
   bool south=a.center.y>83.;
   float dx=south?mod(p.x-4.+3.6,7.2)-3.6:mod(p.z+10.,20.)-10.;
   vec3 lamp=south ? vec3(-dx,3.5-p.y,94.-p.z) : vec3(sign(p.x)*62.-p.x,4.5-p.y,-dx);
   if(p.z>109.)lamp=vec3(-dx,5.-p.y,-1.);
   float f=1./(1.+.049*dot(lamp,lamp));
   float ndl=max(0.,dot(n,sun));
   ndl*=1.-.74*atWindow;
   vec3 lighting=vec3(.363,.412,.486)*(.82+.28*n.y)+vec3(.946,.834,.667)*ndl;
   vec3 night=vec3(.112,.155,.224)*(.85+.4*n.y)+
      vec3(1.48,.968,.48)*f*(.36+max(0.,dot(n,normalize(lamp))));
   vec3 light=mix(lighting,night,dark)*ao;
   rgb=color*light;
   printInk=ink*light;
   outfit=vec2(jersey,bag);
   region=part;
   rest=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;

const cloth = /* glsl */ `
 varying vec3 rgb;
 varying vec3 rest;
 varying float region;
 varying vec3 printInk;
 varying vec2 outfit;
 float stroke(vec2 q,vec2 a,vec2 b,float aa) {
   vec2 d=b-a;
   float dist=length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.));
   return 1.-smoothstep(.009,.016+aa,dist);
 }
 void main(){
   vec3 color=rgb;
   // Keep fine wrinkles below the aliasing limit as the camera pulls away.
   float detail=1.-smoothstep(.009,.039,length(fwidth(rest)));
   if(region<.5 || (region>2.5 && region<3.5 && rest.y>.5)){
     float waist=abs(rest.y-.94);
     float fold=sin(rest.y*89.+13.*sin(rest.x*6.+rest.z*8.))*.55+
       sin(155.*rest.y+32.*rest.z+11.*sin(rest.x*4.))*.45;
     color*=1.+detail*(.069+.145*exp(-waist*13.))*fold;
   }
   if(region<.5) {
     float x=abs(rest.x);
     float y=rest.y;
     if(outfit.y>.5 && rest.z>.0 && abs(x-.115)<.022 && y>1.05)color*=.18;
     if(outfit.x>.5) {
       float aa=min(.018,fwidth(y)*.35);
       if(rest.z<-.08 && abs(y-1.203)<.117 && x<.127){
         vec2 q=vec2(-rest.x,rest.y-1.203);
         vec2 a=vec2(-.097,.081),b=vec2(-.022,.081);
         vec2 c=vec2(-.097,-.081),d=vec2(-.022,-.081);
         float two=max(max(stroke(q,a,b,aa),stroke(q,b,c,aa)),stroke(q,c,d,aa));
         float seven=max(stroke(q,-c,-d,aa),stroke(q,-c,-b,aa));
         color=mix(color,printInk,max(two,seven));
       }
       if(rest.z>.06 && abs(rest.x+.086)<.027-.46*max(0.,1.295-y) && y>1.259 && y<1.327)color=printInk;
       if(y>1.39 && x>.1)color=mix(color,printInk,.84);
       if(y<.91 && y>.887)color=mix(color,printInk,.55);
     }
   }
   if(region>3.5 && region<4.5 && rest.y>.049 && rest.y<.092 && rest.z>.08){
     if(abs(fract(rest.z*31.)-.5)<.133)color*=1.63;
   }
   if(region>4.5 && region<5.5 && rest.z>.077) {
     vec2 eye=vec2(abs(rest.x)-.035,rest.y-1.618);
     float blur=clamp(fwidth(rest.y)*.45,.002,.012);
     float lid=length(eye*vec2(1.,1.91));
     float brow=length(vec2(eye.x*.69,(eye.y-.019+abs(eye.x)*.19)*2.2));
     color*=.32+.68*smoothstep(.007,.015+blur,min(lid,brow));
     float lip=length(vec2(rest.x*.38,rest.y-1.552));
     color*=mix(vec3(.74,.34,.29),vec3(1.),smoothstep(.002,.008+blur,lip));
   }
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
 }`;

// Project ankle, hips and head onto one ground quad. Use a small penumbra
// under each shoe and a wider one where the silhouette is further up.
const cast =
  gait +
  /* glsl */ `
 attribute vec4 shoes, hipsHead, hands;
 varying vec4 spine,wrists;
 varying vec2 offset;
 varying vec4 feet;
 varying vec2 projection;
 void main() {
   Pose a=pose();
   vec2 sun=vec2(.95,-.58);
   vec2 lamp=a.center.y>83.?vec2(.18,.66):vec2(sign(a.center.x)*.61,.22);
   projection=mix(sun,lamp,dark);
   spine=vec4(.88*projection,1.62*projection);
   wrists=vec4(projection,projection);
   feet=vec4(a.heading*vec2(-.093,ankle(a,-1.).y+.045),a.heading*vec2(.093,ankle(a,1.).y+.045));
   if(detailed>.5){
     feet=shoes;
     spine+=hipsHead;
     wrists+=hands;
   }
   offset=projection*.8+position.xy*vec2(3.15,2.60);
   vec2 p=a.center+offset*path.w;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,elevation+.034,p.y,1.);
 }`;
const penumbra = /* glsl */ `
 varying vec2 offset;
 varying vec4 spine,wrists;
 varying vec4 feet;
 varying vec2 projection;
 uniform float dark;
 float shade(vec2 a, vec2 b,float w,float softness) {
   vec2 v=offset-a, d=b-a;
   float l=length(v-d*clamp(dot(v,d)/dot(d,d),0.,1.));
   return 1.-smoothstep(w*.58,w+softness,l);
 }
 void main(){
   vec2 hip=spine.xy, shoulder=mix(hip,spine.zw,.66);
   float legs=max(shade(feet.xy,hip,.077,.128),shade(feet.zw,hip,.077,.128));
   float arms=max(shade(wrists.xy,shoulder,.065,.105),shade(wrists.zw,shoulder,.065,.105));
   float trunk=shade(hip,shoulder,.197,.126);
   float head=shade(shoulder,spine.zw,.105,.13);
   float contact=1.-smoothstep(.04,.265,min(length(offset-feet.xy),length(offset-feet.zw)));
   float alpha=max(.62*contact,max(max(legs,arms),max(trunk,head))*(.47-.18*dark));
   gl_FragColor=vec4(.012,.017,.024,alpha);
 }`;
export function makeArrivals(night: boolean) {
  const group = new T.Group();
  const guests: Guest[] = [];
  let seed = 672;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  function person(
    x: number,
    z: number,
    yaw: number,
    run = 0,
    speed = 0,
    phase = 0,
    elevation = 0,
  ) {
    guests.push({
      x,
      z,
      yaw,
      run,
      speed,
      phase,
      elevation,
      scale: 0.88 + rand() * 0.18 - (rand() < 0.1 ? 0.16 : 0),
    });
  }
  // Approach from the parking aisles, leaving the booths and tent posts clear.
  for (const side of [-1, 1]) {
    // Use a shared average pace on each loop so faster groups never
    // overtake slower ones. Shorten and lengthen the stride in the shader.
    const pace = side < 0 ? 1.21 : 1.09;
    for (let i = 0; i < 16; i++) {
      const x = side * 58.72;
      const phase = 3 + i * 16.69 + rand() * 7;
      person(x, 0, 0, 66, pace, phase);
      if (rand() < 0.6) person(x + side * 0.21, 0, 0, 66, pace, phase + 1.14);
    }
    for (const z of [-48, -22, 4, 30, 56]) {
      person(side * 61.86, z - 0.83, 0);
      for (let j = 0; j < 3; j++)
        person(
          side * (61.05 + j * 0.83 + rand() * 0.14),
          z + 0.91 + rand() * 0.42,
          Math.PI + side * (j - 1) * 0.42,
        );
    }
  }
  // Pairs and families on the brick walk. Separate lanes for both directions.
  for (let i = 0; i < 10; i++) {
    const phase = 2 + i * 11.5 + rand() * 5;
    person(4, 98.54, Math.PI / 2, 28, 1.08, phase);
    if (i % 3 !== 2) person(4, 98.78, Math.PI / 2, 28, 1.08, phase + 1.17);
  }
  // Use the ticket bay spacing from the gatehouses, skipping the central
  // entry. The first two people stand on the raised concrete landing.
  for (const [center, width, wall, queue] of [
    [-16, 17.7, 93.45, [1, 2, 0, 1]],
    [4, 19.6, 91.4, [2, 1, 3, 1]],
    [24, 17.7, 93.45, [1, 2, 0, 1]],
  ] as const) {
    for (const [index, count] of queue.entries()) {
      const x =
        center + ((index < 2 ? index - 2 : index - 1) * (width - 1)) / 5;
      for (let i = 0; i < count; i++) {
        const z = wall + [1.18, 2.15, 3.56][i];
        const turn = (rand() - 0.5) * (i ? 1.72 : 0.36);
        person(
          x + (rand() - 0.5) * (i ? 0.74 : 0.26),
          z,
          Math.PI + turn,
          0,
          0,
          0,
          i < 2 ? 0.23 : 0,
        );
      }
    }
  }
  for (const x of [-28, 15.8, 36])
    for (let j = 0; j < 3; j++) {
      const theta = j * 2.094;
      person(
        x + Math.sin(theta) * 0.7,
        96.66 + Math.cos(theta) * 0.6,
        theta + Math.PI,
      );
    }
  for (const phase of [4, 29, 48, 72]) {
    person(4, 111.55, -Math.PI / 2, 20, 1.14, phase);
    if (phase < 48) person(4, 111.77, -Math.PI / 2, 20, 1.14, phase + 1.24);
  }
  const positions: number[] = [],
    surfaces: number[] = [],
    index: number[] = [];
  // Indexed, smoothly shaded cross sections. Each row specifies its height,
  // lateral and front-to-back radii, forward offset and a baked AO multiplier.
  type Ring = [number, number, number, number?, number?];
  function shape(part: number, x: number, rings: Ring[], sides = 7) {
    const base = positions.length / 3;
    for (const [i, [y, w, d, z = 0, ao = 1]] of rings.entries()) {
      for (let j = 0; j < sides; j++) {
        const a = (j * 2 * Math.PI) / sides;
        positions.push(x + w * Math.cos(a), y, z + d * Math.sin(a));
        surfaces.push(part, ao);
        if (!i) continue;
        const start = base + (i - 1) * sides;
        const here = start + j,
          next = start + ((j + 1) % sides);
        index.push(here, here + sides, next, next, here + sides, next + sides);
      }
    }
  }
  shape(
    0,
    0,
    [
      [0.86, 0.158, 0.101, 0, 0.53],
      [0.876, 0.198, 0.143, 0, 0.77],
      [0.892, 0.192, 0.137],
      [0.945, 0.181, 0.128, 0.004],
      [0.988, 0.171, 0.123, 0.003, 0.81],
      [1.019, 0.177, 0.123, 0.003],
      [1.029, 0.17, 0.113, 0.003, 0.79],
      [1.104, 0.161, 0.112, 0.008],
      [1.286, 0.199, 0.138, 0.006],
      [1.36, 0.225, 0.122, 0, 0.94],
      [1.401, 0.205, 0.096],
      [1.441, 0.099, 0.079, 0, 0.73],
      [1.452, 0.073, 0.071, 0, 0.76],
    ],
    12,
  );
  shape(
    1,
    0,
    [
      [0.746, 0.112, 0.085, -0.012, 0.61],
      [0.8, 0.167, 0.121, -0.01, 0.88],
      [0.894, 0.173, 0.121, -0.005, 0.82],
      [0.957, 0.149, 0.096, 0, 0.48],
    ],
    9,
  );
  for (const side of [-1, 1]) {
    shape(2, side * 0.23, [
      [0.668, 0.004, 0.006, 0.022, 0.7],
      [0.675, 0.014, 0.025, 0.023, 0.79],
      [0.712, 0.019, 0.038, 0.022],
      [0.753, 0.027, 0.044, 0.011],
      [0.795, 0.026, 0.037, 0.006],
      [0.816, 0.025, 0.035],
      [0.834, 0.032, 0.034],
      [0.959, 0.044, 0.049],
      [1.045, 0.046, 0.048, -0.005],
      [1.1, 0.045, 0.052],
      [1.169, 0.054, 0.057, 0, 0.69],
      [1.178, 0.073, 0.078, 0, 0.7],
      [1.207, 0.074, 0.082],
      [1.228, 0.074, 0.081],
      [1.304, 0.075, 0.087],
      [1.366, 0.068, 0.082],
      [1.398, 0.041, 0.054],
      [1.403, 0.003, 0.003],
    ]);
    shape(
      2,
      side * 0.212,
      [
        [0.716, 0.004, 0.004, 0.064, 0.66],
        [0.736, 0.013, 0.015, 0.058],
        [0.762, 0.016, 0.022, 0.042],
        [0.789, 0.008, 0.011, 0.025],
      ],
      5,
    );
    shape(3, side * 0.093, [
      [0.074, 0.039, 0.046, 0, 0.51],
      [0.126, 0.043, 0.046, 0.003],
      [0.194, 0.048, 0.048],
      [0.309, 0.059, 0.069, -0.013],
      [0.404, 0.057, 0.059, -0.005],
      [0.483, 0.055, 0.057, 0.006],
      [0.556, 0.062, 0.066, 0.004, 0.76],
      [0.568, 0.074, 0.076, 0, 0.93],
      [0.675, 0.081, 0.089],
      [0.784, 0.091, 0.111, 0, 0.93],
      [0.871, 0.084, 0.104, 0, 0.69],
      [0.912, 0.052, 0.067, 0, 0.38],
    ]);
    shape(
      4,
      side * 0.093,
      [
        [0.002, 0.054, 0.129, 0.047, 0.43],
        [0.028, 0.065, 0.144, 0.05],
        [0.034, 0.065, 0.143, 0.048],
        [0.067, 0.064, 0.129, 0.04],
        [0.101, 0.06, 0.085, -0.002],
        [0.119, 0.048, 0.057, -0.009, 0.55],
      ],
      8,
    );
    shape(
      5,
      side * 0.088,
      [
        [1.549, 0.009, 0.013, -0.006, 0.75],
        [1.581, 0.019, 0.022, -0.007],
        [1.625, 0.016, 0.021, -0.013],
        [1.641, 0.003, 0.008, -0.012, 0.78],
      ],
      5,
    );
  }
  // Neck and skull, with a separate tapered jaw, nose, temples and ears.
  shape(
    5,
    0,
    [
      [1.374, 0.062, 0.069, -0.004, 0.51],
      [1.47, 0.067, 0.068, -0.005, 0.8],
      [1.528, 0.058, 0.071, -0.009, 0.54],
      [1.581, 0.075, 0.076, -0.012, 0.72],
    ],
    8,
  );
  shape(
    5,
    0,
    [
      [1.493, 0.038, 0.049, 0.046, 0.58],
      [1.524, 0.062, 0.086, 0.024, 0.87],
      [1.559, 0.077, 0.103, 0.01],
      [1.603, 0.091, 0.107, 0.007],
      [1.628, 0.089, 0.109, 0.001, 0.76],
      [1.65, 0.089, 0.113, 0.005, 0.93],
      [1.699, 0.086, 0.094, 0, 0.63],
      [1.733, 0.046, 0.068],
    ],
    12,
  );
  shape(
    5,
    0,
    [
      [1.576, 0.012, 0.009, 0.109, 0.52],
      [1.588, 0.019, 0.021, 0.114],
      [1.637, 0.009, 0.012, 0.107],
    ],
    5,
  );
  shape(
    6,
    0,
    [
      [1.545, 0.058, 0.049, -0.058, 0.58],
      [1.603, 0.092, 0.081, -0.046],
      [1.661, 0.098, 0.119, -0.008],
      [1.712, 0.095, 0.115, -0.006],
      [1.748, 0.07, 0.09, -0.002],
      [1.768, 0.003, 0.003],
    ],
    10,
  );
  shape(
    7,
    0,
    [
      [1.644, 0.104, 0.129, -0.003, 0.65],
      [1.665, 0.11, 0.129],
      [1.74, 0.099, 0.119],
      [1.783, 0.061, 0.065],
      [1.791, 0.003, 0.003],
    ],
    9,
  );
  shape(
    7,
    0,
    [
      [1.649, 0.082, 0.084, 0.122, 0.62],
      [1.662, 0.086, 0.086, 0.122],
      [1.667, 0.004, 0.003, 0.122],
    ],
    8,
  );
  shape(8, 0, [
    [1.361, 0.02, 0.025, -0.168, 0.79],
    [1.456, 0.041, 0.063, -0.145],
    [1.577, 0.056, 0.064, -0.145],
    [1.65, 0.051, 0.062, -0.131],
    [1.682, 0.026, 0.036, -0.112],
  ]);
  shape(
    9,
    0,
    [
      [0.939, 0.096, 0.045, -0.151, 0.54],
      [0.963, 0.135, 0.098, -0.16],
      [1.163, 0.132, 0.089, -0.162],
      [1.189, 0.135, 0.086, -0.163],
      [1.213, 0.131, 0.079, -0.164],
      [1.32, 0.118, 0.08, -0.148],
      [1.371, 0.067, 0.044, -0.109],
      [1.382, 0.007, 0.015, -0.11],
    ],
    8,
  );
  const body = new T.InstancedBufferGeometry();
  body.setIndex(index);
  body.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  body.setAttribute("surface", new T.Float32BufferAttribute(surfaces, 2));
  body.computeVertexNormals();
  const paths: number[] = [],
    elevations: number[] = [],
    walks: number[] = [],
    shirts: number[] = [],
    faces: number[] = [],
    trousers: number[] = [],
    hair: number[] = [],
    styles: number[] = [];
  const uniform = { seconds: { value: 0 }, dark: { value: night ? 1 : 0 } };
  const pick = (palette: string[]) =>
    new T.Color(palette[Math.floor(rand() * palette.length)]).toArray();
  for (const { x, z, yaw, scale, run, speed, phase, elevation } of guests) {
    paths.push(x, z, yaw, scale);
    elevations.push(elevation);
    walks.push(run, speed, phase, rand() * Math.PI * 2);
    const outfit = rand();
    const jersey = (outfit > 0.19 && outfit < 0.58) || outfit > 0.88;
    shirts.push(
      ...pick(
        jersey
          ? ["#00714b", "#006347", "#f6f4ed", "#00543f"]
          : [
              "#f4f1e5",
              "#779989",
              "#19443d",
              "#d49753",
              "#688199",
              "#a6543d",
              "#25252e",
              "#bdbdc5",
              "#6d3953",
            ],
      ),
    );
    faces.push(
      ...pick([
        "#8b5235",
        "#653720",
        "#d59464",
        "#af6c49",
        "#edbb92",
        "#59301e",
        "#e2a279",
      ]),
    );
    trousers.push(
      ...pick([
        "#293748",
        "#493e39",
        "#161c1e",
        "#404960",
        "#bfa584",
        "#345978",
        "#192929",
      ]),
    );
    hair.push(
      ...pick([
        "#29190f",
        "#171513",
        "#271f19",
        "#553723",
        "#6f5940",
        "#be985f",
        "#251811",
      ]),
    );
    styles.push(0.82 + rand() * 0.31, Math.floor(rand() * 6), outfit, rand());
  }
  const route = new T.Vector4();
  const positionsNow = new T.InstancedBufferAttribute(
    new Float32Array(paths),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const pace = new T.InstancedBufferAttribute(
    new Float32Array(walks),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const detailed = new T.InstancedBufferAttribute(
    new Float32Array(guests.length),
    1,
  ).setUsage(T.DynamicDrawUsage);
  const jointPair = () =>
    new T.InstancedBufferAttribute(
      new Float32Array(guests.length * 4),
      4,
    ).setUsage(T.DynamicDrawUsage);
  const joints = {
    shoes: jointPair(),
    hipsHead: jointPair(),
    hands: jointPair(),
  };
  function rig(geo: T.InstancedBufferGeometry) {
    geo.setAttribute(
      "elevation",
      new T.InstancedBufferAttribute(new Float32Array(elevations), 1),
    );
    geo.setAttribute("path", positionsNow);
    geo.setAttribute("walk", pace);
    geo.setAttribute("detailed", detailed);
    geo.instanceCount = guests.length;
  }
  rig(body);
  for (const [key, values] of Object.entries({
    shirt: shirts,
    skin: faces,
    pants: trousers,
    hair,
    look: styles,
  })) {
    body.setAttribute(
      key,
      new T.InstancedBufferAttribute(
        new Float32Array(values),
        key === "look" ? 4 : 3,
      ),
    );
  }
  const personMat = new T.ShaderMaterial({
    uniforms: uniform,
    vertexShader: walker,
    fragmentShader: cloth,
  });
  const silhouette = new T.Mesh(body, personMat);
  silhouette.frustumCulled = false;
  group.add(silhouette);
  const ground = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  ground.setAttribute("position", quad.getAttribute("position"));
  ground.setIndex(quad.getIndex());
  rig(ground);
  for (const [name, pair] of Object.entries(joints))
    ground.setAttribute(name, pair);
  const shadow = new T.ShaderMaterial({
    uniforms: uniform,
    transparent: true,
    depthWrite: false,
    vertexShader: cast,
    fragmentShader: penumbra,
    side: T.DoubleSide,
  });
  shadow.forceSinglePass = true;
  const contact = new T.Mesh(ground, shadow);
  contact.frustumCulled = false;
  contact.renderOrder = 3;
  group.add(contact);
  let close: ReturnType<typeof makeSupporters> | null = null;
  return {
    group,
    scans: supporterFiles,
    install(models: GLTF[]) {
      const people = makeSupporters(
        models,
        night,
        group,
        guests,
        detailed,
        joints,
      );
      close = people;
      return () => {
        people.dispose();
        close = null;
      };
    },
    update: (t: number, camera: T.Camera) => {
      uniform.seconds.value = t;
      close?.start(camera);
      for (let i = 0; i < guests.length; i++) {
        const g = guests[i];
        routeAt(g, t, route);
        positionsNow.setXYZ(i, route.x, route.y, route.z);
        pace.setZ(i, route.w);
        close?.pose(i, route, t, camera);
      }
      positionsNow.needsUpdate = pace.needsUpdate = true;
    },
    dispose: () => {
      personMat.dispose();
      shadow.dispose();
      body.dispose();
      ground.dispose();
      quad.dispose();
    },
  };
}
