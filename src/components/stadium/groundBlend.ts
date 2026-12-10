import * as THREE from "three";
import { GROUND, LINE_REVEAL_X_WEIGHT } from "@/lib/stadium/handover";

const srgb = (c: readonly number[]) => new THREE.Vector3(c[0] / 255, c[1] / 255, c[2] / 255);

/** Uniforms shared by every globe material, so one write blends the whole globe. */
export function createGroundBlendUniforms() {
  return {
    uGroundBlend: { value: 0 },
    uGroundInner: { value: srgb(GROUND.inner) },
    uGroundOuter: { value: srgb(GROUND.outer) },
    uGroundRadii: { value: new THREE.Vector2(GROUND.innerRadiusM, GROUND.outerRadiusM) },
  };
}

export type GroundBlendUniforms = ReturnType<typeof createGroundBlendUniforms>;

const WORLD_VARYING_VERTEX = /* glsl */ `
#include <project_vertex>
vGroundWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`;

/**
 * Blends a material's final colour into the ground plinth colour, by colour
 * only (the material stays opaque). The ground colour is looked up where the
 * view ray through the fragment meets the y = 0 ground plane, so at blend 1
 * each globe pixel is exactly the plinth pixel that replaces it: hiding the
 * globe and showing the plinth is then invisible.
 */
export function applyGroundBlend(material: THREE.Material, uniforms: GroundBlendUniforms) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vGroundWorld;\nvoid main() {")
      .replace("#include <project_vertex>", WORLD_VARYING_VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        /* glsl */ `varying vec3 vGroundWorld;
uniform float uGroundBlend;
uniform vec3 uGroundInner;
uniform vec3 uGroundOuter;
uniform vec2 uGroundRadii;
void main() {`
      )
      .replace(
        "#include <dithering_fragment>",
        /* glsl */ `#include <dithering_fragment>
if (uGroundBlend > 0.0) {
  vec3 ray = vGroundWorld - cameraPosition;
  float k = cameraPosition.y / max(1e-3, cameraPosition.y - vGroundWorld.y);
  vec2 groundXZ = cameraPosition.xz + ray.xz * k;
  float gs = clamp((length(groundXZ) - uGroundRadii.x) / (uGroundRadii.y - uGroundRadii.x), 0.0, 1.0);
  gs = gs * gs * gs * (gs * (gs * 6.0 - 15.0) + 10.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uGroundInner, uGroundOuter, gs), uGroundBlend);
}`
      );
  };
  material.customProgramCacheKey = () => "ground-blend";
  material.needsUpdate = true;
}

/**
 * Reveals pitch markings by discarding fragments past a growing metric
 * m = |z| + w|x| (centre first, then outward). Opaque throughout.
 */
export function applyLineReveal(material: THREE.Material, radius: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRevealRadius = radius;
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vGroundWorld;\nvoid main() {")
      .replace("#include <project_vertex>", WORLD_VARYING_VERTEX);
    shader.fragmentShader = shader.fragmentShader.replace(
      "void main() {",
      /* glsl */ `varying vec3 vGroundWorld;
uniform float uRevealRadius;
void main() {
  if (abs(vGroundWorld.z) + ${LINE_REVEAL_X_WEIGHT.toFixed(3)} * abs(vGroundWorld.x) > uRevealRadius) discard;`
    );
  };
  material.customProgramCacheKey = () => "line-reveal";
  material.needsUpdate = true;
}
