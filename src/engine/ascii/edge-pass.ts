import { type Texture, Vector2 } from 'three';
import { FullscreenPass } from './fullscreen';

/**
 * Marca, na resolução das amostras, onde existe contorno ou dobra de verdade.
 *   r: silhueta — salto de profundidade maior que a inclinação da superfície explica
 *   g: dobra    — quina entre normais, sem confundir com a curvatura suave
 * Só o lado da frente é marcado; por isso o traço tem uma amostra de espessura e a cor
 * do objeto dono da borda.
 */
const FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
layout(location = 0) out vec4 oEdge;
uniform sampler2D tNormalDepth;
uniform vec2 uSampleWorld;
uniform float uDepthThreshold;
uniform float uCreaseThreshold;
uniform bool uOcclude;
uniform sampler2D tOccluder;
uniform vec2 uOccluderScale;
uniform vec2 uOccluderShift;

vec4 fetchAt(ivec2 p) {
  ivec2 size = textureSize(tNormalDepth, 0);
  if (any(lessThan(p, ivec2(0))) || any(greaterThanEqual(p, size))) return vec4(0.0, 0.0, 0.0, -1.0);
  return texelFetch(tNormalDepth, p, 0);
}
float bend(vec4 a, vec4 b) { return (a.w > 0.0 && b.w > 0.0) ? 1.0 - dot(a.xyz, b.xyz) : 0.0; }

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 me = texelFetch(tNormalDepth, p, 0);
  oEdge = vec4(0.0);
  if (me.w <= 0.0) return;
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
      oEdge.r = 1.0;
      continue;
    }
    if (next.w - me.w > uDepthThreshold + dist * slope * 1.5) { oEdge.r = 1.0; continue; }
    // Dobra: marcada uma vez por par de amostras, só para a direita e para cima.
    if (i == 1 || i == 3) continue;
    if (abs(next.w - me.w) > uDepthThreshold + dist * slope * 1.5) continue;
    float here = bend(me, next);
    if (here < uCreaseThreshold) continue;
    float around = max(bend(fetchAt(p - dir), me), bend(next, fetchAt(p + dir * 2)));
    if (around < here * 0.4) oEdge.g = 1.0;
  }
}`;

export function createEdgePass() {
  return new FullscreenPass('ascii:edge', FRAGMENT, {
    tNormalDepth: { value: null as Texture | null },
    uSampleWorld: { value: new Vector2() },
    uDepthThreshold: { value: 0.12 },
    uCreaseThreshold: { value: 0.12 },
    uOcclude: { value: false },
    tOccluder: { value: null as Texture | null },
    uOccluderScale: { value: new Vector2(1, 1) },
    uOccluderShift: { value: new Vector2() },
  });
}
