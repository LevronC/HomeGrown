import * as T from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const cache = new Map<string, Promise<GLTF>>();
export function loadScan(name: string) {
  let task = cache.get(name);
  if (!task) {
    task = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync("/scans/" + name + ".glb")
      .catch((error) => {
        cache.delete(name);
        throw error;
      });
    cache.set(name, task);
  }
  return task;
}

// Artec's original scans contain the full vehicle including wheels and cabin.
// Leave them parked. Their base-colour maps are shared across lighting changes.
export function parkedScan(asset: GLTF, night: boolean, probe: T.IUniform) {
  const source = asset.scene.getObjectByProperty("isMesh", true) as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >;
  const material = new T.ShaderMaterial({
    uniforms: {
      paint: { value: source.material.map },
      night: { value: night ? 1 : 0 },
      camper: { value: source.name === "camper" },
      toCar: { value: new T.Matrix4() },
      probe,
    },
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 st;
    uniform mat4 toCar;
    varying vec3 point,axis,local;
    void main(){
      st=uv;
      point=(modelMatrix*vec4(position,1.)).xyz;
      local=(toCar*vec4(point,1.)).xyz;
      axis=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,
    fragmentShader: `
    #include <common>
    uniform sampler2D paint,probe;
    uniform float night;
    varying vec3 point,axis,local;
    uniform bool camper;
    varying vec2 st;
    void main(){
      vec3 v=normalize(cameraPosition-point);
      vec3 n=normalize(axis+v*.0001);
      if(dot(n,v)<0.)n=-n;
      vec3 r=reflect(-v,n);
      vec3 sun=normalize(vec3(-.95,1.,.58));
      vec3 base=texture2D(paint,st).rgb;
      float pane=0.;
      // The VW scan has patches of untextured white on the metal and
      // baked glare in the glass. Restore two-tone enamel in vehicle space.
      if(camper) {
        float x=abs(local.x),y=local.y,z=local.z;
        float front=smoothstep(1.83,2.04,z);
        float line=1.12-front*max(0.,.66-x*.86);
        float top=smoothstep(line-.009,line+.009,y);
        vec3 coat=mix(vec3(.009,.142,.091),vec3(.767,.728,.582),top);
        coat*=.77+.295*min(1.,base.g*2.);
        float windowBand=smoothstep(1.151,1.174,y)*(1.-smoothstep(1.642,1.673,y));
        float sidePane=(1.-smoothstep(1.61,1.675,abs(z-.036)))*
          smoothstep(.027,.061,abs(mod(z+.4,.826)-.413))*smoothstep(.678,.758,x);
        float windscreen=(1.-smoothstep(.719,.77,x))*smoothstep(.012,.034,x)*smoothstep(1.70,1.78,z);
        pane=windowBand*max(sidePane,windscreen);
        float lens=length(vec2(x-.582,y-.739));
        float lamp=front*(1.-smoothstep(.114,.131,lens));
        float emblem=front*(1.-smoothstep(.161,.181,length(vec2(x,y-.76))));
        float tyre=1.-smoothstep(.322,.363,length(vec2(min(abs(z+1.25),abs(z-1.13)),y-.314)));
        float bumper=step(y,.49)*step(2.05,abs(z));
        float mask=(1.-max(lamp,emblem))*(1.-tyre)*(1.-bumper)*smoothstep(.29,.41,y);
        base=mix(base*.76,coat,mask);
        vec3 reflector=mix(vec3(.095,.122,.134),vec3(.514,.536,.537),smoothstep(-.09,.074,y-.739));
        reflector+=.43*smoothstep(.078,.098,lens);
        base=mix(base,reflector,lamp);
        base=mix(base,vec3(.55,.161,.013),front*(1.-smoothstep(.029,.045,length(vec2(x-.591,y-.96)))));
        base=mix(base,vec3(.65,.45,.14),(1.-smoothstep(.012,.019,abs(y-1.10)))*mask);
      }else{
        // Replace the overcast sky photographed on the windscreen with
        // reflections that travel over the glass as the camera moves.
        pane=smoothstep(.915,.952,local.y)*smoothstep(.09,.17,local.z)*
          (1.-smoothstep(.736,.812,abs(local.x)))*smoothstep(.16,.38,base.b);
        base*=.83;
      }
      base=mix(base,vec3(.014,.025,.034),pane);
      vec3 day=vec3(.42,.475,.57)*(.98+.47*n.y)+vec3(.91,.815,.695)*max(dot(n,sun),0.);
      vec3 toLamp=vec3(-68.-point.x,6.-point.y,4.-point.z);
      float wash=1./(1.+dot(toLamp,toLamp)*.014);
      vec3 bulb=vec3(1.,.77,.53);
      vec3 lit=vec3(.064,.092,.136)+bulb*wash*(.28+.96*max(0.,dot(n,normalize(toLamp))));
      vec3 reflected=textureLod(probe,equirectUv(r),1.1).rgb;
      reflected=mix(reflected,reflected*.061+wash*bulb*pow(max(0.,dot(r,normalize(toLamp))),28.)*1.8,night);
      float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
      float gloss=smoothstep(.22,.68,point.y)*(.076+.43*fresnel);
      gloss=mix(gloss,.296+fresnel*.52,pane);
      vec3 color=mix(base*mix(day,lit,night),reflected,gloss);
      color+=vec3(1.,.93,.82)*pow(max(0.,dot(r,sun)),190.)*gloss*3.*(1.-night);
      color*=.32+.68*smoothstep(.01,.42,point.y);
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
  });
  source.updateWorldMatrix(true, false);
  const mesh = new T.Mesh(source.geometry, material);
  mesh.applyMatrix4(source.matrixWorld);
  mesh.frustumCulled = false;
  const pivot = new T.Group();
  pivot.add(mesh);
  return { pivot, material };
}
