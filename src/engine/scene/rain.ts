import { BufferAttribute, DoubleSide, GLSL3, InstancedBufferGeometry, Mesh, Scene, ShaderMaterial, type Texture, Vector2, Vector3 } from 'three';
import type { GridCamera } from '../camera/grid-camera';
import type { MaterialLibrary } from '../materials/library';
import { ID_GLSL } from '../ascii/ids';
import { LIGHT_GLSL, type LightRig } from './lights';
import type { Weather } from './weather';

/** Gotas no ar por unidade de área de chão, com a chuva no máximo. */
const DROPS_PER_AREA = 2.6;
const MAX_DROPS = 8192;
/** Duração do respingo, em segundos. */
const SPLASH = 0.16;

/** Materiais da chuva. O jogo pode definir os seus com estes nomes antes do primeiro quadro com chuva. */
export const RAIN_MATERIAL = 'chuva', SPLASH_MATERIAL = 'respingo';

const vertexShader = /* glsl */ `
uniform float uTime, uSpeed, uLength, uFall;
uniform vec2 uWind, uCenter, uArea, uSample;
uniform vec3 uRight, uAhead;
uniform vec3 uShelter; // x, z e raio
out vec3 vWorld;
out float vTip;
out float vDepth;
flat out int vSplash;
float hash(int i, int turn, int salt) {
  uint n = uint(i) * 1597334673u ^ uint(turn) * 3812015801u ^ uint(salt) * 2798796415u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; n *= 3266489917u; n ^= n >> 16;
  return float(n >> 8) / 16777216.0;
}
void main() {
  float falling = (uFall + uLength) / uSpeed, cycle = falling + ${SPLASH.toFixed(3)};
  float clock = uTime / cycle + hash(gl_InstanceID, 0, 0), t = fract(clock) * cycle;
  int turn = int(floor(clock));
  // Sorteia onde ela cai e repete o padrão pelo mundo: andar com a câmera não empurra a chuva.
  vec2 g = vec2(hash(gl_InstanceID, turn, 1), hash(gl_InstanceID, turn, 2)) * uArea;
  g = uCenter + mod(g - uCenter + uArea * 0.5, uArea) - uArea * 0.5;
  vec3 world = uRight * g.x + uAhead * g.y;
  vTip = position.y;
  // O lugar em que ela ia bater está abrigado: não há gota.
  if (distance(world.xz, uShelter.xy) < uShelter.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vWorld = world; vDepth = 0.0; vSplash = 0; return; }
  if (t < falling) {
    vSplash = 0;
    float h = max(uFall - uSpeed * t + position.y * uLength, 0.0);
    world += vec3(-uWind.x / uSpeed * h, h, -uWind.y / uSpeed * h) + uRight * position.x * uSample.x;
  } else {
    vSplash = 1;
    float age = (t - falling) / ${SPLASH.toFixed(3)};
    world += uRight * position.x * uSample.x * (1.2 + 1.3 * age) + vec3(0.0, position.y * uSample.y * 3.5, 0.0);
  }
  vWorld = world;
  vec4 view = viewMatrix * vec4(world, 1.0);
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}`;

const fragmentShader = /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oNormalDepth;
layout(location = 2) out vec4 oId;
in vec3 vWorld;
in float vTip;
in float vDepth;
flat in int vSplash;
uniform vec3 uRainColor;
uniform ivec2 uMaterialIds;
${ID_GLSL}uniform sampler2D tOccluder;
${LIGHT_GLSL}
void main() {
  // Mesma grade do cenário: a amostra de baixo está no mesmo lugar.
  float front = texelFetch(tOccluder, ivec2(gl_FragCoord.xy), 0).a;
  if (front > 0.0 && front < vDepth - 0.05) discard;
  oColor = vec4(uRainColor * scatteredLight(vWorld) * (vSplash == 1 ? 1.0 : mix(1.0, 0.35, vTip)), 1.0);
  oNormalDepth = vec4(0.0, 0.0, 1.0, vDepth);
  oId = vec4(packId(vSplash == 1 ? uMaterialIds.y : uMaterialIds.x, 0), 1.0);
}`;

/** Gotas em 3D, em cena separada: caem, somem atrás dos objetos e respingam no chão (y = 0). */
export class RainField {
  readonly scene = new Scene();
  private readonly geometry = new InstancedBufferGeometry();
  private readonly material: ShaderMaterial;

  constructor(private readonly weather: Weather, lights: LightRig) {
    this.geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.material = new ShaderMaterial({
      name: 'ascii:rain', glslVersion: GLSL3, vertexShader, fragmentShader, side: DoubleSide,
      uniforms: {
        uTime: weather.uniforms.uTime, uWind: weather.uniforms.uWind, uRainColor: { value: weather.rain.color }, uShelter: { value: weather.rain.shelter },
        uSpeed: { value: 1 }, uLength: { value: 1 }, uFall: { value: 1 },
        uCenter: { value: new Vector2() }, uArea: { value: new Vector2() }, uSample: { value: new Vector2() },
        uRight: { value: new Vector3() }, uAhead: { value: new Vector3() },
        uMaterialIds: { value: new Vector2() }, tOccluder: { value: null as Texture | null },
        ...lights.maps,
      },
      uniformsGroups: [lights.group],
    });
    const mesh = new Mesh(this.geometry, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  /** `sample`: tamanho de uma amostra no mundo; o risco tem sempre duas de largura. */
  update(camera: GridCamera, viewportW: number, viewportH: number, sample: { x: number; y: number }, materials: MaterialLibrary, occluder: Texture): void {
    if (!materials.has(RAIN_MATERIAL)) materials.define(RAIN_MATERIAL, { glyphs: "!i:;'`,.", color: '#fff', ink: [0.4, 0.85], variety: 0.2, contour: 0 });
    if (!materials.has(SPLASH_MATERIAL)) materials.define(SPLASH_MATERIAL, { glyphs: '.,"^*', color: '#fff', ink: [0.4, 0.85], variety: 0.6, contour: 0 });
    const { rain } = this.weather, u = this.material.uniforms, { target, pixelsPerUnit: ppu, yaw, pitch } = camera;
    const sin = Math.sin(pitch), cos = Math.cos(pitch), width = viewportW / ppu, height = viewportH / ppu;
    const right = u.uRight!.value as Vector3, ahead = u.uAhead!.value as Vector3;
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    ahead.set(Math.sin(yaw), 0, Math.cos(yaw));
    // Começa a cair acima da borda de cima da tela, e conta as gotas cujo ponto de queda fica abaixo dela.
    const fall = height / cos + 1, reach = (fall * cos) / sin;
    u.uFall!.value = fall;
    u.uSpeed!.value = Math.max(0.1, rain.speed);
    u.uLength!.value = rain.length;
    (u.uArea!.value as Vector2).set(width + 2, height / sin + reach + 1);
    (u.uCenter!.value as Vector2).set(target.dot(right), target.dot(ahead) - (target.y * cos) / sin + reach / 2);
    (u.uSample!.value as Vector2).set(sample.x, sample.y);
    (u.uMaterialIds!.value as Vector2).set(materials.get(RAIN_MATERIAL).id, materials.get(SPLASH_MATERIAL).id);
    u.tOccluder!.value = occluder;
    const area = u.uArea!.value as Vector2;
    this.geometry.instanceCount = Math.min(MAX_DROPS, Math.round(area.x * area.y * DROPS_PER_AREA * Math.min(1, rain.amount)));
  }

  dispose(): void { this.geometry.dispose(); this.material.dispose(); }
}
