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
uniform sampler2D tSceneGlyph, tSceneInk, tSceneAtlas, tMaterials;
uniform sampler2D tActorGlyph, tActorInk;
uniform sampler2D tDetailGlyph, tDetailInk;
uniform sampler2D tFineAtlas; // o mesmo para detalhes e personagens
uniform sampler2D tMask; // ver mask-pass.ts
uniform float uHalo;
uniform float uWash; // quanto da cor do caractere tinge o fundo da célula dele
uniform bool uRaining;
uniform sampler2D tRainGlyph, tRainInk;
uniform ivec2 uOffset, uCell, uFine, uActorOffset, uDetailOffset;
uniform vec3 uBackground;
${toDefines('MODE', MODE, true)}

/** Há célula fina ocupada no retângulo que começa em \`low\`, em pixels da grade dela? */
bool occupied(sampler2D glyphs, ivec2 low, ivec2 size) {
  ivec2 from = max(low, ivec2(0)) / uFine, to = min(max(low + size - 1, ivec2(0)) / uFine, textureSize(glyphs, 0) - 1);
  for (int y = from.y; y <= to.y; y++) for (int x = from.x; x <= to.x; x++) {
    if (texelFetch(glyphs, ivec2(x, y), 0).g > 0.0) return true;
  }
  return false;
}
/** Tinta e cor do glifo de uma grade fina no pixel \`q\` dela. */
float fine(sampler2D glyphs, sampler2D inks, ivec2 q, out vec3 color) {
  ivec2 at = q / uFine;
  int g = int(texelFetch(glyphs, at, 0).r * 255.0 + 0.5);
  color = texelFetch(inks, at, 0).rgb;
  return texelFetch(tFineAtlas, ivec2(g * uFine.x, 0) + q - at * uFine, 0).r;
}
/**
 * Tom do fundo no pixel \`q\` de uma grade: mistura as quatro células em volta que são da mesma superfície, para a sombra
 * passar aos poucos em vez de em quadrados, e a borda se apagar em vez de virar degrau. Só entram tintas já escolhidas,
 * uma por célula. O tom cai mais depressa que a tinta: o claro fica claro, e a sombra, quase preta.
 */
vec3 toneAt(sampler2D glyphs, sampler2D inks, ivec2 size, ivec2 q, float surface) {
  vec2 at = (vec2(q) + 0.5) / vec2(size) - 0.5, f = fract(at);
  ivec2 low = ivec2(floor(at)), last = textureSize(glyphs, 0) - 1;
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    ivec2 o = ivec2(k & 1, k >> 1), c = clamp(low + o, ivec2(0), last);
    vec4 g = texelFetch(glyphs, c, 0);
    if (g.b != surface || int(g.g * 255.0 + 0.5) != MODE_volume) continue;
    vec3 ink = texelFetch(inks, c, 0).rgb;
    sum += ink * max(ink.r, max(ink.g, ink.b)) * (o.x == 0 ? 1.0 - f.x : f.x) * (o.y == 0 ? 1.0 - f.y : f.y);
  }
  return sum;
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) + uOffset;
  ivec2 cell = p / uCell;
  ivec2 local = p - cell * uCell;
  // Uma célula do cenário tocada por personagem ou detalhe some por inteiro: nada de glifo cortado.
  vec4 mask = texelFetch(tMask, cell, 0);
  bool actor = mask.r > 0.5, detail = mask.g > 0.5;
  float ink = 0.0; vec3 color = vec3(0.0);
  bool front = false; // há personagem neste pixel
  // De quem é a superfície daqui: do detalhe, se houver, ou do cenário.
  vec4 surface = texelFetch(tSceneGlyph, cell, 0);
  // Célula do cenário apagada por outra camada: sem glifo, mas com o fundo dela.
  vec3 under = texelFetch(tSceneInk, cell, 0).rgb * (1.0 - uHalo * mask.b);
  bool small = false; // a superfície daqui é da grade de detalhes
  if (actor || detail) {
    ivec2 q = ivec2(gl_FragCoord.xy) + uActorOffset, d = ivec2(gl_FragCoord.xy) + uDetailOffset;
    if (actor && texelFetch(tActorGlyph, q / uFine, 0).g > 0.0) { ink = fine(tActorGlyph, tActorInk, q, color); front = true; }
    // O mesmo entre as duas grades finas: detalhe tocado pelo personagem some por inteiro.
    else if (detail && !(actor && occupied(tActorGlyph, d / uFine * uFine - uDetailOffset + uActorOffset, uFine))) {
      ink = fine(tDetailGlyph, tDetailInk, d, color);
      color *= 1.0 - uHalo * mask.a;
    }
    if (detail && texelFetch(tDetailGlyph, d / uFine, 0).g > 0.0) {
      surface = texelFetch(tDetailGlyph, d / uFine, 0);
      small = true;
    }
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
    color *= 1.0 - uHalo * mask.b;
    ink = texelFetch(tSceneAtlas, ivec2(int(glyph.r * 255.0 + 0.5) * uCell.x, 0) + local, 0).r;
  }
  bool own = ink > 0.0 || color != vec3(0.0);
  vec3 ground = (own ? color : under) * uWash;
  // Superfície com \`fill\`: o tom dela enche o fundo, menos onde há personagem.
  if (!front && int(surface.g * 255.0 + 0.5) == MODE_volume) {
    float fill = texelFetch(tMaterials, ivec2(3, int(surface.b * 255.0 + 0.5)), 0).x;
    if (fill > 0.0) ground = fill * (small
      ? toneAt(tDetailGlyph, tDetailInk, uFine, ivec2(gl_FragCoord.xy) + uDetailOffset, surface.b) * (1.0 - uHalo * mask.a)
      : toneAt(tSceneGlyph, tSceneInk, uCell, p, surface.b) * (1.0 - uHalo * mask.b));
  }
  oColor = vec4(mix(uBackground + ground, color, ink), 1.0);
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
    tActorGlyph: tex(), tActorInk: tex(),
    tMaterials: tex(), tMask: tex(), uHalo: { value: 0 }, uWash: { value: 0 }, tDetailGlyph: tex(), tDetailInk: tex(),
    tFineAtlas: tex(),
    uRaining: { value: false }, tRainGlyph: tex(), tRainInk: tex(),
    uOffset: { value: new Vector2() },
    uCell: { value: new Vector2() },
    uActorOffset: { value: new Vector2() },
    uDetailOffset: { value: new Vector2() },
    uFine: { value: new Vector2() },
    uBackground: { value: new Color() },
  });
}
