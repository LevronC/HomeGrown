import type { CustomLayerInterface, CustomRenderMethodInput } from 'maplibre-gl';
import { greatCircle, mercator, clamp } from './path';
/** Raised great-circle line in MapLibre's own context, using its globe projection shader. */
export function createArc(progress:()=>number): CustomLayerInterface {
  let buffer:WebGLBuffer|null=null;
  const programs=new Map<string,WebGLProgram>();
  const points=new Float32Array(Array.from({length:257},(_,i)=>{const t=i/256;return [...mercator(greatCircle(t)),Math.sin(Math.PI*t)*90000+5000];}).flat());
  return {id:'flight-arc',type:'custom',renderingMode:'3d',
    onAdd(_map,gl){buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);},
    render(raw,input:CustomRenderMethodInput){
      const t=progress();if(t<.192 || t>.36)return;
      const gl=raw as WebGL2RenderingContext,{shaderData:s,defaultProjectionData:d}=input;
      let p=programs.get(s.variantName);
      if(!p){
        const compile=(type:number,source:string)=>{const sh=gl.createShader(type)!;gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)??'Arc shader');return sh;};
        const vs=compile(gl.VERTEX_SHADER,`#version 300 es\n${s.vertexShaderPrelude}\n${s.define}\nin vec3 a_pos;void main(){gl_Position=projectTileFor3D(a_pos.xy,a_pos.z);}`);
        const fs=compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 color;void main(){color=vec4(1.0,1.0,1.0,1.0);}');
        p=gl.createProgram()!;gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)??'Arc program');programs.set(s.variantName,p);
      }
      gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);const a=gl.getAttribLocation(p,'a_pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,12,0);
      gl.uniformMatrix4fv(gl.getUniformLocation(p,'u_projection_matrix'),false,d.mainMatrix);
      gl.uniformMatrix4fv(gl.getUniformLocation(p,'u_projection_fallback_matrix'),false,d.fallbackMatrix);
      gl.uniform4fv(gl.getUniformLocation(p,'u_projection_tile_mercator_coords'),d.tileMercatorCoords);
      gl.uniform4fv(gl.getUniformLocation(p,'u_projection_clipping_plane'),d.clippingPlane);
      gl.uniform1f(gl.getUniformLocation(p,'u_projection_transition'),d.projectionTransition);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.lineWidth(1.5);gl.drawArrays(gl.LINE_STRIP,0,Math.max(2,Math.floor(clamp((t-.192)/.094)*257)));gl.depthMask(true);
    },onRemove(_map,gl){if(buffer)gl.deleteBuffer(buffer);for(const p of programs.values())gl.deleteProgram(p);programs.clear();}
  };
}
