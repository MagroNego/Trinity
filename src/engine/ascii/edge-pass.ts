import { type Texture, Vector2 } from 'three';
import { FullscreenPass } from './fullscreen';
import { ID_GLSL } from './ids';

/**
 * Marca, na resolução das amostras, onde existe contorno ou dobra de verdade.
 *   r: silhueta — salto de profundidade maior que a inclinação da superfície explica
 *   g: dobra    — quina entre normais, sem confundir com a curvatura suave
 *   b: oclusão  — quanto a amostra está encaixada num canto ou logo atrás de algo
 *   a: outro     — a silhueta é contra outro objeto ou contra o vazio, e não contra o próprio
 * Só o lado da frente é marcado; por isso o traço tem uma amostra de espessura e a cor
 * do objeto dono da borda.
 */
const fragment = (taps: number) => /* glsl */ `
precision highp float;
precision highp int;
#define TAPS ${taps}
layout(location = 0) out vec4 oEdge;
uniform sampler2D tNormalDepth;
uniform sampler2D tId;
${ID_GLSL}uniform vec2 uSampleWorld;
uniform float uDepthThreshold;
uniform float uCreaseThreshold;
uniform bool uOcclude;
uniform sampler2D tOccluder;
uniform vec2 uOccluderScale;
uniform vec2 uOccluderShift;
uniform float uReach;
uniform float uShade;
uniform ivec2 uCellSamples;

vec4 fetchAt(ivec2 p) {
  ivec2 size = textureSize(tNormalDepth, 0);
  if (any(lessThan(p, ivec2(0))) || any(greaterThanEqual(p, size))) return vec4(0.0, 0.0, 0.0, -1.0);
  return texelFetch(tNormalDepth, p, 0);
}
float bend(vec4 a, vec4 b) { return (a.w > 0.0 && b.w > 0.0) ? 1.0 - dot(a.xyz, b.xyz) : 0.0; }

/**
 * Procura em volta o que sai do plano desta amostra em direção à câmera. O que está encostado
 * escurece como um canto; o que está bem na frente, como um halo, que solta um objeto do outro.
 */
float shade(ivec2 p, vec4 me) {
  // Giro fixo por lugar na célula: a célula inteira soma direções variadas e nada treme com a câmera.
  ivec2 c = p % uCellSamples;
  float turn = float((c.x * 3 + c.y * 5) & 7) * 0.7854, sum = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float r = sqrt((float(i) + 0.5) / float(TAPS)), a = float(i) * 2.39996 + turn;
    vec2 d = r * uReach * vec2(cos(a), sin(a));
    vec4 other = fetchAt(p + ivec2(round(d / uSampleWorld)));
    if (other.w <= 0.0) continue;
    vec3 v = vec3(d, me.w - other.w);
    float far = length(v), above = max(0.0, dot(me.xyz, v) / far - 0.15);
    float halo = smoothstep(0.7, 1.6, far / uReach);
    sum += above * mix(1.0 - 0.4 * far / uReach, 0.9 * (1.0 - r), halo);
  }
  return clamp(sum / float(TAPS) * 2.6, 0.0, 1.0);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 me = texelFetch(tNormalDepth, p, 0);
  oEdge = vec4(0.0);
  if (me.w <= 0.0) return;
  if (uShade > 0.0) oEdge.b = shade(p, me) * uShade;
  float slope = length(me.xy) / max(me.z, 0.2);

  for (int i = 0; i < 4; i++) {
    ivec2 dir = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
    float dist = i < 2 ? uSampleWorld.x : uSampleWorld.y;
    vec4 next = fetchAt(p + dir);
    if (next.w < 0.0) continue; // fora da tela
    if (next.w == 0.0) {
      // Vazio ao lado: é silhueta, a menos que o vizinho esteja coberto por algo na frente.
      if (uOcclude) {
        ivec2 at = ivec2(floor((vec2(p + dir) + 0.5) * uOccluderScale + uOccluderShift));
        bool inside = all(greaterThanEqual(at, ivec2(0))) && all(lessThan(at, textureSize(tOccluder, 0)));
        float front = inside ? texelFetch(tOccluder, at, 0).a : 0.0;
        if (front > 0.0 && front < me.w) continue;
      }
      oEdge.ra = vec2(1.0);
      continue;
    }
    if (next.w - me.w > uDepthThreshold + dist * slope * 1.5) {
      oEdge.r = 1.0;
      if (objectOf(texelFetch(tId, p, 0).gb) != objectOf(texelFetch(tId, p + dir, 0).gb)) oEdge.a = 1.0;
      continue;
    }
    // Dobra: marcada uma vez por par de amostras, só para a direita e para cima.
    if (i == 1 || i == 3) continue;
    if (abs(next.w - me.w) > uDepthThreshold + dist * slope * 1.5) continue;
    float here = bend(me, next);
    if (here < uCreaseThreshold) continue;
    float around = max(bend(fetchAt(p - dir), me), bend(next, fetchAt(p + dir * 2)));
    if (around < here * 0.4) oEdge.g = 1.0;
  }
}`;

/** `taps`: em quantos pontos em volta de cada amostra se procura quem a encosta. */
export function createEdgePass(taps = 16) {
  return new FullscreenPass('ascii:edge', fragment(taps), {
    tNormalDepth: { value: null as Texture | null },
    tId: { value: null as Texture | null },
    uSampleWorld: { value: new Vector2() },
    uDepthThreshold: { value: 0.12 },
    uCreaseThreshold: { value: 0.12 },
    uOcclude: { value: false },
    tOccluder: { value: null as Texture | null },
    uOccluderScale: { value: new Vector2(1, 1) },
    uOccluderShift: { value: new Vector2() },
    uReach: { value: 0.3 },
    uShade: { value: 0 },
    uCellSamples: { value: new Vector2(1, 1) },
  });
}
