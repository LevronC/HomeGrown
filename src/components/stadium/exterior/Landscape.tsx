import { useLoader } from "@react-three/fiber";
import * as T from "three";
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import { streets } from "./traffic";

// Two registered orthophotos, the 30 cm stadium survey and a wider mosaic
// of the bundled USGS zoom-16 tiles. Both use the same north-up metre grid.
const terrain = `
uniform sampler2D survey, district, grain, asphaltMap, grassMap, concreteMap;
uniform bool detailReady;
uniform float dark;
uniform vec2 axes[4];
varying vec2 world;
float noiseAt(vec2 p){return texture2D(grain,p/256.).r;}
float coverage(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
float rectangle(vec2 p,vec2 halfSize){vec2 d=abs(p)-halfSize;return max(d.x,d.y);}
float line(float d,float w,float aa){return coverage(abs(d)-w,aa);}
void main(){
 vec2 a=abs(world);
 float boundary=max(a.x-52.,a.y-67.);
 if(boundary<0.)discard;
 float aa=clamp(length(fwidth(world))*.4,.003,1.2);
 vec2 p=world*vec2(1.,-1.);
 float radius=length(world);
 vec3 tex=texture2D(survey,.5+p/720.).rgb;
 vec3 farTex=texture2D(district,.5+p/2560.).rgb;
 // Compress roof highlights and remove the haze in the source survey.
 vec3 ground=clamp((tex-.127)*1.09,0.,.94);
 ground=mix(ground,farTex*.94,smoothstep(296.,354.,max(a.x,a.y)));
 float grain1=noiseAt(p*3.35)-.5;
 float grain2=noiseAt(p*.24)-.5;
 float detail=grain1*.11+grain2*.068+(noiseAt(p*.055)-.5)*.084;
 vec3 grass=vec3(.329,.446,.246)+detail;
 vec3 slab=vec3(.695,.674,.611);
 vec3 tar=vec3(.345,.355,.371);
 // Metre-scale scans, kept in display space like the aerial survey. A second
 // rotated sampling grid keeps joins, cracks and worn patches from repeating.
 if(detailReady){
   mat2 rot=mat2(.8,.6,-.6,.8);
   vec2 q=rot*p;
   float verge=noiseAt(p*.132);
   vec3 blades=texture2D(grassMap,q*.36).rgb;
   grass+=vec3(.44,.73,.36)*(blades-vec3(.592,.514,.349));
   grass+=vec3(.03,-.06,-.054)*smoothstep(.32,.66,verge);
   vec3 cement=texture2D(concreteMap,p*.53).rgb;
   slab+=(cement-vec3(.722,.71,.612))*.83;
   slab+=.06*(noiseAt(floor(world/3.2+.5))-.5);
   vec3 aggregate=mix(texture2D(asphaltMap,q*.237).rgb,texture2D(asphaltMap,p*.176).rgb,
     smoothstep(.17,.74,noiseAt(p*.26)));
   tar+=(aggregate-vec3(.357,.353,.333))*.78;
   tar-=.018;
 }
 float apron=min(max(a.x-96.,a.y-88.),rectangle(world-vec2(1.,123.),vec2(83.,34.)));
 grass+=.047*(noiseAt(p*12.7)-.5)+.02*sin(p.x*.68+p.y*.27);
 ground=mix(ground,grass,1.-smoothstep(-1.,4.,apron));
 // A paved fan concourse around the perimeter with expansion joints.
 float belt=rectangle(a-vec2(59.,0.),vec2(6.8,78.));
 belt=min(belt,rectangle(a-vec2(0.,74.5),vec2(59.,4.1)));
 belt=min(belt,rectangle(a-vec2(0.,89.),vec2(33.,4.3)));
 belt=min(belt,rectangle(a-vec2(0.,95.),vec2(5.,6.)));
 belt=min(belt,rectangle(world-vec2(2.,150.),vec2(1.6,40.)));
 belt=min(belt,rectangle(world-vec2(0.,113.2),vec2(32.,1.3)));
 belt=min(belt,rectangle(world-vec2(29.,139.),vec2(28.,1.45)));
 belt=min(belt,rectangle(world-vec2(2.,117.),vec2(8.6,4.)));
 float seam=min(abs(mod(world.x,3.2)-1.6),abs(mod(world.y,3.2)-1.6));
 vec3 paving=slab+detail*.73-line(seam,.015,aa)*.202+line(seam-.022,.009,aa)*.052;
 ground=mix(ground,paving,coverage(belt,aa));
 ground*=1.-.39*coverage(rectangle(world-vec2(4.8,114.5),vec2(8.2,3.85)),.85);
 float roofShade=max(coverage(rectangle(world-vec2(-49.,-3.),vec2(8.,53.)),1.9),
  coverage(rectangle(a-vec2(0.,68.),vec2(40.,4.7)),1.85));
 ground*=1.-.23*roofShade;
 // Shadows of the canopy valances on the west and east plaza. The cast
 // moves inland by the same sun vector as the gatehouse and columns.
 vec2 booths=vec2(a.x-61.9,mod(world.y+9.,26.)-13.);
 if(a.y<64.){
   float roof=rectangle(booths-vec2(sign(world.x)*2.51,-1.51),vec2(2.18));
   float table=rectangle(booths-vec2(sign(world.x)*.41,-.27),vec2(1.48,.66));
   float contact=rectangle(booths,vec2(1.29,.45));
   ground*=1.-.41*coverage(roof,.22)*(1.-dark)-.19*coverage(table,.12)-.23*coverage(contact,.47);
 }
 // Trace the four local streets and blend into the real connecting streets.
 float west=world.x-dot(axes[0],vec2(1.,world.y));
 float east=world.x-dot(axes[1],vec2(1.,world.y));
 float north=world.y-dot(axes[2],vec2(1.,world.x));
 float south=world.y-dot(axes[3],vec2(1.,world.x))+28.*smoothstep(96.,218.,world.x);
 float vx=abs(west)<abs(east)?west:east;
 float hz=abs(north)<abs(south)?north:south;
 vec2 distances=abs(vec2(vx,hz));
 float crossDist=max(distances.x,distances.y);
 float side=min(distances.x,distances.y);
 bool vertical=distances.x<distances.y;
 float travel=vertical?world.y:world.x;
 float across=vertical?vx:hz;
 float curb=side-4.45;
 // Radiused corners at the junctions.
 float r=5.2;
 if(crossDist<4.45+r)curb=r-length(distances-(4.45+r));
 float drive=rectangle(a-vec2(76.25,0.),vec2(6.95,61.8));
 drive=min(drive,rectangle(a-vec2(78.75,80.),vec2(3.45,22.)));
 drive=min(drive,rectangle(a-vec2(80.,0.),vec2(12.,2.6)));

 drive=min(drive,rectangle(world-vec2(-89.,0.),vec2(12.,2.6)));
 float lot=rectangle(world-vec2(-179.,137.),vec2(46.,21.7));
 lot=min(lot,rectangle(world-vec2(-125.,137.),vec2(36.,3.5)));
 lot=min(lot,rectangle(world-vec2(-179.,115.),vec2(3.5,8.)));
 drive=min(drive,lot);
 float inside=coverage(curb,aa);
 float driveMask=coverage(drive,aa);
 float blend=1.-smoothstep(276.,353.,max(a.x,a.y));
 vec3 sidewalk=mix(grass,paving,line(curb-2.25,.9,aa));
 // The brick apron runs right up to the kerb at the ticket office.
 float plaza=coverage(rectangle(world-vec2(4.,98.6),vec2(34.,2.65)),aa);
 sidewalk=mix(sidewalk,paving,plaza);
 sidewalk=mix(sidewalk,slab+.056+detail,line(curb-.1,.235,aa));
 ground=mix(ground,sidewalk,coverage(curb-3.36,aa)*blend);
 // Asphalt mottling, tar seams and subtle paired tyre wear, all in metres.
 float tracks=line(abs(side-1.88)-.735,.245,aa+.16);
 float streak=noiseAt(vec2(across*2.,travel*.023))-.5;
 float seamDist=abs(mod(travel+streak*.3,24.2)-12.);
 vec3 asphalt=tar+detail*.35+.046*(noiseAt(p*12.5)-.5)+streak*.055-tracks*.039-line(seamDist,.018,aa)*.085;
 vec3 road=asphalt;
 float open=1.-smoothstep(0.,1.,10.-crossDist);
 float mid=line(side-.155,.062,aa)*open;
 float edge=line(side-3.68,.066,aa)*open*(1.-driveMask);
 float stripe=line(mod(across+.18,.78)-.39,.205,aa);
 float pedestrian=coverage(side-3.98,aa)*line(crossDist-6.12,.88,aa)*stripe;
 float stopBar=line(crossDist-7.75,.21,aa)*line(side-1.9,1.72,aa);
 float incoming=vertical?vx*hz:-vx*hz;
 stopBar*=step(0.,incoming);
 float wear=clamp(.83+detail+.16*grain1+(tar.g-.35)*1.6,0.,1.);
 road=mix(road,vec3(.89,.69,.275),mid*wear);
 road=mix(road,vec3(.962,.954,.887),max(max(edge,pedestrian),stopBar)*wear);
 road*=1.-.23*line(curb+.28,.24,aa);
 ground=mix(ground,asphalt+.055,driveMask*(1.-inside));
 ground=mix(ground,road,inside*blend);
 // A small gutter and alternating concrete slabs at the kerb. Keep drive
 // entries open and extend the pedestrian walk through parking accesses.
 float apronGap=1.-driveMask;
 ground*=1.-.26*line(curb+.085,.13,aa)*apronGap;
 ground+=vec3(.073)*line(curb-.18,.105,aa)*apronGap;
 float joint=abs(mod(travel+1.25,2.5)-1.25);
 ground-=vec3(.163)*line(curb-2.25,.9,aa)*line(joint,.016,aa)*blend;
 // Night lighting outside the pitch belongs to pools from actual fixtures.
 // Preserve a subdued cool ambient fill between them.
 vec3 unlit=ground*vec3(.16,.207,.274)+vec3(.018,.026,.04);
 float spill=1.-smoothstep(0.,28.,boundary);
 unlit+=vec3(.13,.159,.147)*spill;
 float windows=smoothstep(.48,.74,farTex.r)*smoothstep(225.,415.,radius);
 unlit+=windows*vec3(.33,.226,.123)*(.78+grain2);
 vec3 color=mix(ground,unlit,dark);
 vec3 horizon=mix(vec3(.835,.9,.908),vec3(.094,.148,.208),dark);
 float mist=smoothstep(205.,827.,radius);
 color=mix(color,horizon,mist*mist);
 gl_FragColor=vec4(color,1.);
}`;

const sky = `
 uniform float dark;
 uniform sampler2D grain, skyMap;
 uniform bool detailReady;
 varying vec3 direction;
 float n(vec2 st){return texture2D(grain,st/256.).r;}
 void main(){
  vec3 ray=normalize(direction);
  float height=max(0.,ray.y);
  float t=1.-exp(-height*3.6);
  vec3 sun=normalize(vec3(-109.,59.,66.));
  float glare=max(dot(ray,sun),0.);
  vec3 day=mix(vec3(.835,.9,.908),vec3(.198,.481,.767),t);
  day+=vec3(.3,.24,.16)*pow(glare,16.);
  day+=vec3(.85,.83,.73)*pow(glare,890.);
  vec3 night=mix(vec3(.094,.148,.208),vec3(.009,.025,.069),t);
  vec2 v=ray.xz/(.085+height)*5.;
  float field=.49*n(v)+.26*n(v*2.35)+.14*n(v*4.8)+.075*n(v*9.6)+.035*n(v*19.);
  float clouds=smoothstep(.46,.68,field)*smoothstep(.008,.19,height);
  day=mix(day,vec3(.928,.943,.96)+.38*(field-.61),clouds*.88);
  if(detailReady){
    // Match the photographed cloud dome to the lower afternoon sun.
    vec2 st=vec2(atan(ray.z,ray.x)*.15915494+.5,
      atan(height*2.31,length(ray.xz))*.63661977);
    vec3 dome=texture2D(skyMap,st).rgb;
    day=mix(day,dome*vec3(.97,1.,1.03),.93*smoothstep(.008,.125,height));
    clouds=dot(dome,vec3(.22,.72,.06))*smoothstep(.008,.23,height);
  }
  night+=vec3(.067,.064,.062)*clouds;
  gl_FragColor=vec4(mix(day,night,dark),1.);
 }`;

type Surface = RefObject<T.ShaderMaterial | null>;
function StreetSurfaces({ ground, sky }: { ground: Surface; sky: Surface }) {
  const maps = useLoader(T.TextureLoader, [
    "/surfaces/asphalt_02.webp",
    "/surfaces/leafy_grass.webp",
    "/surfaces/rough_concrete.webp",
    "/surfaces/sky.webp",
  ]);
  useLayoutEffect(() => {
    maps.forEach((map, i) => {
      if (map.wrapS === T.RepeatWrapping) return;
      map.wrapS = T.RepeatWrapping;
      if (i < 3) map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      map.needsUpdate = true;
    });
    // R3F copies the declarative uniforms, so bind the maps to the live
    // materials after both meshes have mounted, including after a theme swap.
    const targets = [ground.current, sky.current];
    for (const material of targets) {
      if (!material) continue;
      for (const [i, name] of [
        "asphaltMap",
        "grassMap",
        "concreteMap",
        "skyMap",
      ].entries()) {
        material.uniforms[name].value = maps[i];
      }
      material.uniforms.detailReady.value = true;
    }
    return () => {
      for (const material of targets) {
        if (material) material.uniforms.detailReady.value = false;
      }
    };
  }, [ground, sky, maps]);
  return null;
}

export function Landscape({
  night,
  exterior,
}: {
  night: boolean;
  exterior: boolean;
}) {
  const groundMaterial = useRef<T.ShaderMaterial>(null);
  const skyMaterial = useRef<T.ShaderMaterial>(null);
  const [survey, district] = useLoader(T.TextureLoader, [
    "/aerial/spec-martin.jpg",
    "/aerial/deland.webp",
  ]);
  const grain = useMemo(() => {
    let seed = 923;
    const pixels = new Uint8Array(256 * 256);
    for (let i = 0; i < pixels.length; i++) {
      seed = (seed * 16807) % 2147483647;
      pixels[i] = seed % 256;
    }
    const t = new T.DataTexture(pixels, 256, 256, T.RedFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipMapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => grain.dispose(), [grain]);
  const uniforms = useMemo(
    () => ({
      survey: { value: survey },
      district: { value: district },
      grain: { value: grain },
      asphaltMap: { value: null },
      grassMap: { value: null },
      concreteMap: { value: null },
      skyMap: { value: null },
      detailReady: { value: false },
      axes: { value: streets.map((s) => new T.Vector2(s.offset, s.slope)) },
      dark: { value: night ? 1 : 0 },
    }),
    [survey, district, night, grain],
  );
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.022} renderOrder={1}>
        <planeGeometry args={[2500, 2500]} />
        <shaderMaterial
          ref={groundMaterial}
          uniforms={uniforms}
          vertexShader={`
   varying vec2 world;
   void main(){world=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={terrain}
        />
      </mesh>
      <mesh frustumCulled={false} renderOrder={2}>
        <sphereGeometry args={[1, 32, 20]} />
        <shaderMaterial
          ref={skyMaterial}
          side={T.BackSide}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`varying vec3 direction;
    void main(){direction=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`}
          fragmentShader={sky}
        />
      </mesh>
      {exterior && (
        <Suspense fallback={null}>
          <StreetSurfaces
            key={night ? "night" : "day"}
            ground={groundMaterial}
            sky={skyMaterial}
          />
        </Suspense>
      )}
    </>
  );
}
