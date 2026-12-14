"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as T from "three";

// Each pole pivots about its holder. The leading edge stays fixed to the pole.
const locations = [
  [-22, 5.69, -66.4, 0],
  [-8.1, 4.47, -64.2, 0],
  [4, 5.08, -65.32, 0],
  [26, 6.28, -67.48, 0],
  [-17, 5.08, 65.32, Math.PI],
  [7, 4.47, 64.24, Math.PI],
  [28, 6.28, 67.48, Math.PI],
  [-47.2, 5.11, 5, Math.PI / 2],
  [-44.6, 3.71, -6, Math.PI / 2],
  [-47.2, 5.11, -24, Math.PI / 2],
  [44.6, 3.43, -19, -Math.PI / 2],
  [47.2, 4.78, -7, -Math.PI / 2],
];
export function HomeFlags({ reduced }: { reduced: boolean }) {
  const poles = useRef<(T.Group | null)[]>([]);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  const fabric = useRef<T.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (fabric.current) fabric.current.uniforms.time.value = t;
    poles.current.forEach((p, i) => {
      if (p)
        p.rotation.z =
          0.25 * Math.sin(t * (1.5 + (i % 4) * 0.31) + i * 4) +
          0.12 * Math.cos(2.2 * t + i);
    });
  });
  return (
    <>
      {locations.map(([x, y, z, yaw], i) => (
        <group key={i} position={[x, y + 0.71, z]} rotation-y={yaw}>
          <group
            ref={(e) => {
              poles.current[i] = e;
            }}
            scale={0.8 + (i % 3) * 0.13}
          >
            <mesh position-y={1.04}>
              <cylinderGeometry args={[0.021, 0.021, 2.08, 6]} />
              <meshStandardMaterial color="#aaa991" />
            </mesh>
            <mesh position={[0.78, 1.6, 0]}>
              <planeGeometry args={[1.56, 0.95, 14, 5]} />
              <shaderMaterial
                ref={i === 0 ? fabric : undefined}
                uniforms={uniforms}
                side={T.DoubleSide}
                vertexShader={`
 uniform float time;varying vec2 coord;varying float shade;
 void main(){
 coord=uv;
 float wave=time*5.+modelMatrix[3].x*.3-uv.x*7.+uv.y*.9;
 vec3 p=position;
 p.z+=uv.x*.28*sin(wave);
 p.y+=uv.x*(.127*cos(wave)-.14);
 shade=.78+.19*cos(wave);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`}
                fragmentShader={`
 varying vec2 coord;varying float shade;
 void main(){
 float stripe=abs(coord.y-.5)-abs(coord.x-.5)*.64;
 vec3 dye=abs(stripe)<.093?vec3(.93,.95,.77):vec3(.004,.21,.105);
 if(coord.x>.94)dye=vec3(.65,.85,.21);
 gl_FragColor=vec4(dye*shade,1.);
 #include <colorspace_fragment>
 }`}
              />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}
