import { Ripples } from './ripples';
import { Color, type ColorRepresentation, Vector2, Vector3 } from 'three';
import type { MaterialLibrary } from '../materials/library';

/** Neblina presa ao mundo, mais densa perto do chão. */
export interface Fog {
  /** 0 desliga. Por volta de 0,3 é uma névoa leve; acima de 1 o chão some. */
  density: number;
  /** Altura em que a densidade cai a um terço. */
  height: number;
  /** Altura do mundo onde ela é mais densa. */
  base: number;
  /** Quanto ela se junta em bancos, 0..1. Em 0 é uniforme. */
  patches: number;
  color: Color;
}

export interface Rain {
  /** 0 desliga; 1 é chuva forte. */
  amount: number;
  /** Velocidade de queda, em unidades por segundo. */
  speed: number;
  /** Comprimento do risco, em unidades. */
  length: number;
  color: Color;
  /** Um círculo no chão onde não chove nem molha: x, z e raio. Com raio zero, não há. */
  readonly shelter: Vector3;
}

const color = (c: ColorRepresentation) => new Color(c);

/**
 * Material da neblina densa. O jogo pode definir o seu com este nome antes do primeiro quadro
 * com neblina.
 */
export const FOG_MATERIAL = 'neblina';

/** Clima da cena. O jogo muda os valores quando quiser; a engine lê a cada quadro. */
export class Weather {
  /** Relógio de tudo que se move sozinho: ondas, neblina e chuva. Quem avança é o jogo, em segundos. */
  time = 0;
  /** Vento no plano do chão (x, z), em unidades por segundo. Leva a neblina e inclina a chuva. */
  readonly wind = new Vector2(0.35, 0.1);
  readonly fog: Fog = { density: 0, height: 0.6, base: 0, patches: 0.6, color: color('#c3d2e6') };
  /** Chão molhado, 0..1: poças que espelham, onde a superfície está deitada. Precisa de `engine.optics.reflections`. */
  wet = 0;
  readonly rain: Rain = { shelter: new Vector3(), amount: 0, speed: 7, length: 0.42, color: color('#a9c1dc') };

  /** Os anéis e os rastros de quem anda na água. */
  readonly ripples = new Ripples();

  /** @internal */
  readonly uniforms = {
    uTime: { value: 0 }, uWind: { value: this.wind },
    uFogDensity: { value: 0 }, uFogShape: { value: new Vector2() }, uFogPatches: { value: 0 }, uFogColor: { value: this.fog.color },
    uRain: { value: 0 }, uFogMaterial: { value: -1 }, ...this.ripples.uniforms,
  };

  /** @internal */
  update(materials: MaterialLibrary): void {
    this.ripples.update(this.time);
    const u = this.uniforms;
    if (this.fog.density > 0 && !materials.has(FOG_MATERIAL)) {
      materials.define(FOG_MATERIAL, { glyphs: ' .`:~"=', color: '#fff', ink: [0.14, 0.72], gamma: 1.15, variety: 0.3, contour: 0, hold: 0.25 });
    }
    u.uFogMaterial.value = materials.has(FOG_MATERIAL) ? materials.get(FOG_MATERIAL).id : -1;
    u.uTime.value = this.time;
    u.uFogDensity.value = Math.max(0, this.fog.density);
    u.uFogShape.value.set(this.fog.base, Math.max(0.01, this.fog.height));
    u.uFogPatches.value = this.fog.patches;
    u.uRain.value = Math.min(1, Math.max(0, this.rain.amount));
  }
}

export type WeatherUniforms = Weather['uniforms'];

export const NOISE_GLSL = /* glsl */ `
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
}`;

/** Precisa de NOISE_GLSL e LIGHT_GLSL antes. */
export const WEATHER_GLSL = /* glsl */ `
uniform float uTime;
uniform vec2 uWind;
uniform float uFogDensity;
uniform vec2 uFogShape; // altura da base, espessura
uniform float uFogPatches;
uniform vec3 uFogColor;
uniform int uFogMaterial;
uniform float uRain;

/**
 * Neblina entre a câmera e o ponto. Com densidade que cai com a altura e câmera ortográfica, a
 * soma ao longo do olhar tem conta exata e só depende da altura do ponto. Em a, o quanto ela cobre.
 */
vec4 applyFog(vec3 color, vec3 world, float climb) {
  if (uFogDensity <= 0.0) return vec4(color, 0.0);
  float depth = uFogDensity * uFogShape.y * exp(-max(world.y - uFogShape.x, 0.0) / uFogShape.y) / climb;
  vec2 p = world.xz - uWind * uTime;
  float banks = valueNoise(vec3(p * 0.55, uTime * 0.05)) * 0.7 + valueNoise(vec3(p * 1.4, 7.0 + uTime * 0.08)) * 0.3;
  depth *= mix(1.0, smoothstep(0.3, 0.8, banks) * 2.0, uFogPatches);
  // Fiapos: sem eles um banco inteiro fica da mesma cor e vira linhas do mesmo glifo.
  float wisps = valueNoise(vec3(p.x * 2.6 + banks * 2.0, p.y * 4.2, uTime * 0.12));
  float clear = exp(-depth);
  return vec4(mix(uFogColor * scatteredLight(world) * mix(1.0, 0.3 + 1.25 * wisps, uFogPatches), color, clear), 1.0 - clear);
}`;
