import { DoubleSide, GLSL3, GreaterDepth, ShaderMaterial, Vector2, Vector4 } from 'three';
import type { AsciiMaterialRecord } from './library';
import { ID_GLSL } from '../ascii/ids';
import { LIGHT_GLSL, type LightRig } from '../scene/lights';
import { NOISE_GLSL, WEATHER_GLSL, type WeatherUniforms } from '../scene/weather';
import { patternGlsl } from './patterns';
import { CLEAR_GLSL, CURRENT_GLSL, WATER_GLSL } from './water';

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
out vec3 vLocalNormal;
out vec3 vWorld;
out float vDepth;
#ifdef CURRENT
  in vec4 flow;
  out vec4 vFlow;
#endif
#ifdef CLEAR
  in float shoal;
  out float vShoal;
#endif
void main() {
  #ifdef CURRENT
    vFlow = flow;
  #endif
  #ifdef CLEAR
    vShoal = shoal;
  #endif
  #include <beginnormal_vertex>
  vLocalNormal = objectNormal;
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
  vec4 world = model * vec4(transformed, 1.0);
  vWorld = world.xyz;
  vec4 view = viewMatrix * world;
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}`;

const OCCLUDE_UNIFORMS = /* glsl */ `
uniform bool uOcclude;
uniform sampler2D tOccluder;
uniform vec2 uOccluderScale;
uniform vec2 uOccluderShift;
uniform float uOccludeBias;`;
/** Oclusão das grades finas pelo cenário, amostra por amostra. */
const OCCLUDE = /* glsl */ `
  if (uOcclude) {
    ivec2 at = ivec2(floor(gl_FragCoord.xy * uOccluderScale + uOccluderShift));
    bool inside = all(greaterThanEqual(at, ivec2(0))) && all(lessThan(at, textureSize(tOccluder, 0)));
    float front = inside ? texelFetch(tOccluder, at, 0).a : 0.0;
    if (front > 0.0 && front < vDepth - uOccludeBias) discard;
  }`;

const fragmentShader = ({ water, pattern }: AsciiMaterialRecord) => /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oNormalDepth;
layout(location = 2) out vec4 oId;
in vec3 vWorldNormal;
in vec3 vViewNormal;
in vec3 vLocal;
in vec3 vLocalNormal;
in vec3 vWorld;
in float vDepth;
uniform vec3 uAlbedo;
uniform vec3 uDetailSize;
uniform float uDetailStrength;
uniform vec3 uDetailFlow;
uniform float uGlow;
uniform vec3 uCore;
uniform int uMaterialId;
uniform int uObjectId;
${ID_GLSL}uniform vec4 uFlash; // cor e quanto: engine.look
uniform float uVanish;
uniform float uRim;
${OCCLUDE_UNIFORMS}

${NOISE_GLSL}
${LIGHT_GLSL}
${WEATHER_GLSL}
${water ? WATER_GLSL : ''}
${water?.current ? CURRENT_GLSL : ''}
${water?.clear ? CLEAR_GLSL : ''}
${pattern ? patternGlsl(pattern.kind) : ''}
void main() {
  ${OCCLUDE}
  // Some em pedaços, presos ao corpo: a borda que falta comer fica acesa logo antes de sumir.
  float eaten = 0.0;
  if (uVanish > 0.0) {
    float grain = valueNoise(vLocal * 7.0) * 0.7 + valueNoise(vLocal * 19.0 + 5.0) * 0.3;
    if (grain < uVanish * 1.05 - 0.02) discard;
    eaten = 1.0 - smoothstep(0.0, 0.12, grain - uVanish * 1.05 + 0.02);
  }
  float side = gl_FrontFacing ? 1.0 : -1.0;
  vec3 n = normalize(vWorldNormal) * side;
  vec3 toCamera = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float grain = 1.0;
  if (uDetailStrength > 0.0) {
    vec3 p = (vLocal - uDetailFlow * uTime) / uDetailSize;
    grain += (valueNoise(p) * 0.65 + valueNoise(p * 2.7 + 11.0) * 0.35 - 0.5) * 2.0 * uDetailStrength;
  }
  vec3 albedo = uAlbedo;
  float tile = 0.0;
  ${pattern ? 'vec3 facing = n;\n  grain *= applyPattern(vLocal, vLocalNormal, n, albedo, tile);' : 'vec3 facing = n;'}
  vec3 color = ${water?.fall && water.current ? 'fallColor(vWorld)' : water?.clear ? 'clearColor(vWorld, toCamera)' : water?.current ? 'riverColor(vWorld, toCamera)' : water ? 'waterColor(vWorld, toCamera, 1.0)' : 'albedo * diffuseLight(vWorld, n)'} * grain;
  if (!uOcclude) color *= contactShade(vWorld, n);
  // Luz de recorte: solta o personagem do fundo, sem depender de onde estão as lâmpadas.
  if (uRim > 0.0) color += (uSky + vec3(0.10, 0.13, 0.19)) * uRim * pow(1.0 - clamp(dot(facing, toCamera), 0.0, 1.0), 2.5);
  color += mix(uAlbedo, uCore, smoothstep(0.3, 0.8, abs(dot(facing, toCamera)))) * uGlow * grain;
  color = mix(color, uFlash.rgb, max(uFlash.a, eaten * 0.9));
  ${water?.clear ? '// Neblina em cima de água clara a deixaria leitosa: só chega nela a do alto.\n  vec4 seen = applyFog(color, vWorld + vec3(0.0, 0.7, 0.0), toCamera.y);' : 'vec4 seen = applyFog(color, vWorld, toCamera.y);'}
  oColor = vec4(seen.rgb, 1.0 + unlit); // de 1 a 2: existe superfície aqui, e quanto dela está na sombra
  oNormalDepth = vec4(normalize(vViewNormal) * side, vDepth);
  // Neblina densa vira material próprio, com glifos dela. No personagem não: a silhueta vem primeiro.
  bool veiled = !uOcclude && seen.a > 0.5;
  // No alfa, a peça do padrão, de 1 a 255; 0 é "sem padrão".
  oId = vec4(packId(veiled ? uFogMaterial : uMaterialId, uObjectId), (${pattern ? 'veiled ? 0.0 : 1.0 + floor(tile * 254.0)' : '0.0'}) / 255.0);
}`;

/** O que muda de uma grade para outra, igual para todos os materiais dela. */
export interface LayerUniforms {
  /** Tamanho da célula, em unidades de mundo. */
  uCellWorld: { value: Vector2 };
  /** Força da luz de recorte. */
  uRim: { value: number };
  uOcclude: { value: boolean };
  tOccluder: { value: unknown };
  uOccluderScale: { value: unknown };
  uOccluderShift: { value: unknown };
  uOccludeBias: { value: number };
}

export function createSurfaceMaterial(def: AsciiMaterialRecord, lights: LightRig, weather: WeatherUniforms, layer: LayerUniforms): ShaderMaterial {
  return new ShaderMaterial({
    name: `ascii:${def.name}`,
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader: fragmentShader(def),
    side: DoubleSide,
    defines: { ...(def.water?.current && { CURRENT: '' }), ...(def.water?.clear && { CLEAR: '' }) },
    uniforms: {
      ...def.live,
      uMaterialId: { value: def.id },
      uObjectId: { value: 0 },
      uFlash: { value: new Vector4(0, 0, 0, 0) },
      uVanish: { value: 0 },
      uWaves: { value: def.water?.waves ?? 0 },
      uShine: { value: def.water?.shine ?? 1 },
      uMirror: { value: def.water?.mirror ?? 1 },
      uCurrent: { value: def.water?.current ?? def.color },
      uCurrentSpeed: { value: def.water?.speed ?? 0 },
      ...(def.water?.clear && { uStone: { value: def.water.clear.stone }, uSand: { value: def.water.clear.sand }, uOpen: { value: def.water.clear.sky } }),
      ...lights.maps,
      ...weather,
      ...layer,
    },
    uniformsGroups: [lights.group],
  });
}

/**
 * O vulto de quem está tapado: uma cor só, sem luz nem volume. Só é desenhado onde já há algo mais perto (`GreaterDepth`) e
 * não grava profundidade, então o corpo, desenhado depois, continua valendo onde está à vista. A distância gravada é a de
 * algo na frente de todos: assim o contorno é do vulto, e não de quem o tapa.
 */
export function createSilhouetteMaterial(def: AsciiMaterialRecord, layer: LayerUniforms): ShaderMaterial {
  return new ShaderMaterial({
    name: `ascii:vulto:${def.name}`,
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader: /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oNormalDepth;
layout(location = 2) out vec4 oId;
in float vDepth;
uniform vec3 uTone;
uniform float uFront;
uniform int uMaterialId;
uniform int uObjectId;
${ID_GLSL}${OCCLUDE_UNIFORMS}
void main() {
  ${OCCLUDE}
  oColor = vec4(uTone, 1.0);
  oNormalDepth = vec4(0.0, 0.0, 1.0, uFront);
  oId = vec4(packId(uMaterialId, uObjectId), 0.0);
}`,
    side: DoubleSide,
    depthFunc: GreaterDepth,
    depthWrite: false,
    uniforms: { uTone: { value: def.color.clone().multiplyScalar(def.glow) }, uFront: { value: 1 }, uMaterialId: { value: def.id }, uObjectId: { value: 0 }, ...layer },
  });
}
