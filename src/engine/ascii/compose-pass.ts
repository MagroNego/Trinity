import { Color, DataTexture, NearestFilter, RedFormat, type Texture, UnsignedByteType, Vector2 } from 'three';
import type { GlyphAtlas } from '../atlas/glyph-atlas';
import { FullscreenPass } from './fullscreen';

/**
 * Imagem final. As únicas entradas são: índice do glifo, cor da tinta e bitmap do atlas.
 * As texturas da cena 3D não estão ligadas a este shader, então nenhum pixel delas pode sair.
 */
const FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
layout(location = 0) out vec4 oColor;
uniform sampler2D tSceneGlyph, tSceneInk, tSceneAtlas;
uniform sampler2D tActorGlyph, tActorInk, tActorAtlas;
uniform ivec2 uOffset, uCell, uActorCell;
uniform int uRatio;
uniform vec3 uBackground;

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) + uOffset;
  ivec2 cell = p / uCell;
  ivec2 local = p - cell * uCell;
  // Uma célula do cenário tocada pelo personagem some por inteiro: nada de glifo cortado.
  bool actor = false;
  for (int y = 0; y < uRatio; y++) for (int x = 0; x < uRatio; x++) {
    actor = actor || texelFetch(tActorGlyph, cell * uRatio + ivec2(x, y), 0).g > 0.0;
  }
  float ink; vec3 color;
  if (actor) {
    ivec2 sub = local / uActorCell;
    ivec2 at = cell * uRatio + sub;
    int g = int(texelFetch(tActorGlyph, at, 0).r * 255.0 + 0.5);
    ink = texelFetch(tActorAtlas, ivec2(g * uActorCell.x, 0) + local - sub * uActorCell, 0).r;
    color = texelFetch(tActorInk, at, 0).rgb;
  } else {
    int g = int(texelFetch(tSceneGlyph, cell, 0).r * 255.0 + 0.5);
    ink = texelFetch(tSceneAtlas, ivec2(g * uCell.x, 0) + local, 0).r;
    color = texelFetch(tSceneInk, cell, 0).rgb;
  }
  oColor = vec4(mix(uBackground, color, ink), 1.0);
}`;

/** Glifos lado a lado, um byte por pixel. */
export function bitmapTexture(atlas: GlyphAtlas): DataTexture {
  const { cellWidth: w, cellHeight: h, count } = atlas;
  const data = new Uint8Array(count * w * h);
  for (let g = 0; g < count; g++) for (let y = 0; y < h; y++) {
    data.set(atlas.bitmapOf(g).subarray(y * w, (y + 1) * w), y * count * w + g * w);
  }
  const t = new DataTexture(data, count * w, h, RedFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

export function createComposePass() {
  const tex = () => ({ value: null as Texture | null });
  return new FullscreenPass('ascii:compose', FRAGMENT, {
    tSceneGlyph: tex(), tSceneInk: tex(), tSceneAtlas: tex(),
    tActorGlyph: tex(), tActorInk: tex(), tActorAtlas: tex(),
    uOffset: { value: new Vector2() },
    uCell: { value: new Vector2() },
    uActorCell: { value: new Vector2() },
    uRatio: { value: 2 },
    uBackground: { value: new Color() },
  });
}
