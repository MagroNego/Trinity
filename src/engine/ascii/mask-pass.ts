import type { Texture } from 'three';
import { Vector2 } from 'three';
import { FullscreenPass } from './fullscreen';

/**
 * Um fragmento por célula do cenário: quem mais ocupa o lugar dela e quão perto, atrás do personagem, ela
 * está. A composição lê isso uma vez por pixel em vez de procurar de novo.
 *   r: personagem; g: detalhe; b e a: halo do personagem sobre o cenário e sobre o detalhe
 * A segunda saída é a gota de chuva da célula: a cor dela e, no alfa, 1 mais o índice do glifo; 0, não há gota.
 */
const FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
layout(location = 0) out vec4 oMask;
layout(location = 1) out vec4 oDrop;
uniform bool uRaining;
uniform sampler2D tRainGlyph, tRainInk;
uniform sampler2D tSceneInk, tActorGlyph, tActorInk, tDetailGlyph, tDetailInk;
uniform bool uDetailed;
uniform ivec2 uOffset, uCell, uFine, uActorCell, uActorOffset, uDetailOffset;

void main() {
  ivec2 corner = ivec2(gl_FragCoord.xy) * uCell - uOffset;
  oMask = oDrop = vec4(0.0);
  if (uRaining) {
    vec4 drop = texelFetch(tRainGlyph, ivec2(gl_FragCoord.xy), 0);
    if (drop.g > 0.0) oDrop = vec4(texelFetch(tRainInk, ivec2(gl_FragCoord.xy), 0).rgb, 1.0 + floor(drop.r * 255.0 + 0.5));
  }
  float scene = texelFetch(tSceneInk, ivec2(gl_FragCoord.xy), 0).a, detail = 0.0;
  if (uDetailed) {
    ivec2 low = corner + uDetailOffset, from = max(low, ivec2(0)) / uFine, to = min(max(low + uCell - 1, ivec2(0)) / uFine, textureSize(tDetailGlyph, 0) - 1);
    for (int y = from.y; y <= to.y; y++) for (int x = from.x; x <= to.x; x++) {
      if (texelFetch(tDetailGlyph, ivec2(x, y), 0).g == 0.0) continue;
      oMask.g = 1.0;
      detail = max(detail, texelFetch(tDetailInk, ivec2(x, y), 0).a);
    }
  }
  // Duas células para cada lado e uma para cima e para baixo: um raio igual em pixels.
  ivec2 low = corner + uActorOffset, wide = ivec2(2 * uCell.x, uCell.y), size = textureSize(tActorGlyph, 0) - 1;
  ivec2 from = max(low - wide, ivec2(0)) / uActorCell, to = min(max(low + uCell + wide - 1, ivec2(0)) / uActorCell, size);
  vec2 middle = vec2(low) + vec2(uCell) * 0.5;
  for (int y = from.y; y <= to.y; y++) for (int x = from.x; x <= to.x; x++) {
    ivec2 at = ivec2(x, y);
    if (texelFetch(tActorGlyph, at, 0).g == 0.0) continue;
    ivec2 px = at * uActorCell;
    if (all(lessThan(px, low + uCell)) && all(greaterThan(px + uActorCell, low))) oMask.r = 1.0;
    float near = 1.0 - smoothstep(0.35, 1.0, length(vec2(px) + vec2(uActorCell) * 0.5 - middle) / (1.5 * float(uCell.y))), depth = texelFetch(tActorInk, at, 0).a + 0.2;
    if (scene > depth) oMask.b = max(oMask.b, near);
    if (detail > depth) oMask.a = max(oMask.a, near);
  }
}`;

export function createMaskPass() {
  const tex = () => ({ value: null as Texture | null }), pair = () => ({ value: new Vector2() });
  return new FullscreenPass('ascii:mask', FRAGMENT, {
    tSceneInk: tex(), tActorGlyph: tex(), tActorInk: tex(), tDetailGlyph: tex(), tDetailInk: tex(),
    uDetailed: { value: false }, uRaining: { value: false }, tRainGlyph: tex(), tRainInk: tex(),
    uOffset: pair(), uCell: pair(), uFine: pair(), uActorCell: pair(), uActorOffset: pair(), uDetailOffset: pair(),
  });
}
