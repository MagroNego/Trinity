import { DoubleSide, GLSL3, ShaderMaterial, Vector3 } from 'three';
import type { AsciiMaterialRecord } from './library';
import { MAX_DIRECTIONAL, type LightUniforms } from '../scene/lights';

/**
 * Material do passe de cena. Grava, por amostra: cor iluminada (linear), normal e
 * profundidade no espaço da câmera, e identificação de objeto e material.
 * Os chunks do Three.js entram só para ossos e instâncias.
 */
const vertexShader = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
out vec3 vWorldNormal;
out vec3 vViewNormal;
out vec3 vLocal;
out float vDepth;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 model = modelMatrix;
  #ifdef USE_INSTANCING
    model = modelMatrix * instanceMatrix;
  #endif
  // A inversa transposta mantém a normal certa mesmo com escala desigual.
  vWorldNormal = transpose(inverse(mat3(model))) * objectNormal;
  vViewNormal = mat3(viewMatrix) * vWorldNormal;
  // Posição local em unidades de mundo: o grão fica preso ao objeto e não muda com a escala.
  vLocal = position * vec3(length(model[0].xyz), length(model[1].xyz), length(model[2].xyz));
  vec4 view = viewMatrix * model * vec4(transformed, 1.0);
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oNormalDepth;
layout(location = 2) out vec4 oId;
in vec3 vWorldNormal;
in vec3 vViewNormal;
in vec3 vLocal;
in float vDepth;
uniform vec3 uAlbedo;
uniform vec3 uDetailSize;
uniform float uDetailStrength;
uniform int uMaterialId;
uniform int uObjectId;
uniform int uDirCount;
uniform vec3 uDirDirection[${MAX_DIRECTIONAL}];
uniform vec3 uDirColor[${MAX_DIRECTIONAL}];
uniform vec3 uSky;
uniform vec3 uGround;
// Oclusão da camada de personagens pelo cenário.
uniform bool uOcclude;
uniform sampler2D tOccluder;
uniform vec2 uOccluderScale;
uniform vec2 uOccluderShift;
uniform float uOccludeBias;

float hash3(ivec3 p) {
  uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u);
  uint n = (q.x ^ q.y ^ q.z) * 1597334673u;
  n ^= n >> 15;
  return float(n * 2246822519u >> 8) / 16777215.0;
}
float valueNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  ivec3 c = ivec3(i);
  vec4 a = vec4(hash3(c), hash3(c + ivec3(1,0,0)), hash3(c + ivec3(0,1,0)), hash3(c + ivec3(1,1,0)));
  vec4 b = vec4(hash3(c + ivec3(0,0,1)), hash3(c + ivec3(1,0,1)), hash3(c + ivec3(0,1,1)), hash3(c + ivec3(1,1,1)));
  vec4 z = mix(a, b, f.z);
  return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}
void main() {
  if (uOcclude) {
    ivec2 at = ivec2(floor(gl_FragCoord.xy * uOccluderScale + uOccluderShift));
    bool inside = all(greaterThanEqual(at, ivec2(0))) && all(lessThan(at, textureSize(tOccluder, 0)));
    float front = inside ? texelFetch(tOccluder, at, 0).a : 0.0;
    if (front > 0.0 && front < vDepth - uOccludeBias) discard;
  }
  float side = gl_FrontFacing ? 1.0 : -1.0;
  vec3 n = normalize(vWorldNormal) * side;
  vec3 light = mix(uGround, uSky, n.y * 0.5 + 0.5);
  for (int i = 0; i < uDirCount; i++) light += uDirColor[i] * max(0.0, dot(n, uDirDirection[i]));
  float grain = 1.0;
  if (uDetailStrength > 0.0) {
    vec3 p = vLocal / uDetailSize;
    grain += (valueNoise(p) * 0.65 + valueNoise(p * 2.7 + 11.0) * 0.35 - 0.5) * 2.0 * uDetailStrength;
  }
  oColor = vec4(uAlbedo * light * grain, 1.0);
  oNormalDepth = vec4(normalize(vViewNormal) * side, vDepth);
  oId = vec4(float(uMaterialId), float(uObjectId & 255), float(uObjectId >> 8), 255.0) / 255.0;
}`;

export interface OcclusionUniforms {
  uOcclude: { value: boolean };
  tOccluder: { value: unknown };
  uOccluderScale: { value: unknown };
  uOccluderShift: { value: unknown };
  uOccludeBias: { value: number };
}

export function createSurfaceMaterial(def: AsciiMaterialRecord, lights: LightUniforms, occlusion: OcclusionUniforms): ShaderMaterial {
  return new ShaderMaterial({
    name: `ascii:${def.name}`,
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    side: DoubleSide,
    uniforms: {
      uAlbedo: { value: def.color },
      uDetailSize: { value: new Vector3(...def.detail.size) },
      uDetailStrength: { value: def.detail.strength },
      uMaterialId: { value: def.id },
      uObjectId: { value: 0 },
      ...lights,
      ...occlusion,
    },
  });
}
