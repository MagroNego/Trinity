import { Color, DataTexture, NearestFilter, RedFormat, type Texture, UnsignedByteType, Vector2 } from 'three';
import type { GlyphAtlas } from '../atlas/glyph-atlas';
import { FullscreenPass } from './fullscreen';
import { MODE, toDefines } from './params';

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
uniform bool uRaining;
uniform sampler2D tRainGlyph, tRainInk;
uniform ivec2 uOffset, uCell, uActorOffset, uActorCell;
uniform vec3 uBackground;
${toDefines('MODE', MODE, true)}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) + uOffset;
  ivec2 cell = p / uCell;
  ivec2 local = p - cell * uCell;
  // Uma célula do cenário tocada pelo personagem some por inteiro: nada de glifo cortado.
  bool actor = false;
  ivec2 low = cell * uCell + uActorOffset - uOffset, high = low + uCell - 1;
  ivec2 from = max(low, ivec2(0)) / uActorCell, to = min(max(high, ivec2(0)) / uActorCell, textureSize(tActorGlyph, 0) - 1);
  for (int y = from.y; y <= to.y; y++) for (int x = from.x; x <= to.x; x++) {
    actor = actor || texelFetch(tActorGlyph, ivec2(x, y), 0).g > 0.0;
  }
  float ink; vec3 color;
  if (actor) {
    ivec2 q = ivec2(gl_FragCoord.xy) + uActorOffset;
    ivec2 at = q / uActorCell;
    int g = int(texelFetch(tActorGlyph, at, 0).r * 255.0 + 0.5);
    ink = texelFetch(tActorAtlas, ivec2(g * uActorCell.x, 0) + q - at * uActorCell, 0).r;
    color = texelFetch(tActorInk, at, 0).rgb;
  } else {
    // A chuva usa a grade do cenário e nunca cobre o personagem: a silhueta dele vem primeiro.
    vec4 glyph = texelFetch(tSceneGlyph, cell, 0);
    color = texelFetch(tSceneInk, cell, 0).rgb;
    if (uRaining) {
      // Um risco de água só se vê contra o que é mais escuro que ele, e não fura contornos.
      vec4 drop = texelFetch(tRainGlyph, cell, 0);
      vec3 wet = texelFetch(tRainInk, cell, 0).rgb;
      float behind = glyph.r > 0.0 ? max(color.r, max(color.g, color.b)) : 0.0; // glifo 0 é o espaço
      bool contour = int(glyph.g * 255.0 + 0.5) == MODE_contour;
      if (drop.g > 0.0 && !contour && max(wet.r, max(wet.g, wet.b)) > behind) { glyph = drop; color = wet; }
    }
    ink = texelFetch(tSceneAtlas, ivec2(int(glyph.r * 255.0 + 0.5) * uCell.x, 0) + local, 0).r;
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
    uRaining: { value: false }, tRainGlyph: tex(), tRainInk: tex(),
    uOffset: { value: new Vector2() },
    uCell: { value: new Vector2() },
    uActorOffset: { value: new Vector2() },
    uActorCell: { value: new Vector2() },
    uBackground: { value: new Color() },
  });
}
