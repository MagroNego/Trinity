import { Color, DataTexture, NearestFilter, RedFormat, type Texture, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';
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
// Luz e lente, uma cor por célula; ver optics.ts. Desligadas, não são lidas.
uniform bool uAired, uMirrored, uLensed, uMixed;
uniform sampler2D tAir, tMirror, tLetter, tLens, tPlace, tCoarseGlyph, tCoarseAtlas;
uniform ivec2 uParity;
uniform vec4 uFocus; // distância, alcance, faixa nítida, força
uniform vec2 uTone; // saturação, contraste
uniform vec3 uLight, uShadow;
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

/** Cor geral. Entra uma cor de célula, sai uma cor de célula. */
vec3 graded(vec3 c) {
  float y = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(y), c, uTone.x);
  c = mix(c, c * c * (3.0 - 2.0 * min(c, vec3(1.0))), uTone.y - 1.0);
  return max(c, vec3(0.0)) * uLight + uShadow * (1.0 - smoothstep(0.0, 0.5, y)) * smoothstep(0.0, 0.04, y);
}
float softness(float depth) { return uFocus.w * smoothstep(uFocus.z, 1.0 + uFocus.z * 0.5, abs(depth - uFocus.x) / uFocus.y); }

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
  float loose = 0.0; // quanto a letra se desfaz em tom
  vec4 lens = uLensed ? texelFetch(tLens, cell, 0) : vec4(0.0);
  if (actor || detail) {
    ivec2 q = ivec2(gl_FragCoord.xy) + uActorOffset, d = ivec2(gl_FragCoord.xy) + uDetailOffset;
    if (actor && texelFetch(tActorGlyph, q / uFine, 0).g > 0.0) { ink = fine(tActorGlyph, tActorInk, q, color); front = true; }
    // O mesmo entre as duas grades finas: detalhe tocado pelo personagem some por inteiro.
    else if (detail && !(actor && occupied(tActorGlyph, d / uFine * uFine - uDetailOffset + uActorOffset, uFine))) {
      ink = fine(tDetailGlyph, tDetailInk, d, color);
      color *= 1.0 - uHalo * mask.a;
      if (uLensed) loose = max(softness(texelFetch(tDetailInk, d / uFine, 0).a), lens.a - softness(texelFetch(tSceneInk, cell, 0).a));
    }
    if (detail && texelFetch(tDetailGlyph, d / uFine, 0).g > 0.0) {
      surface = texelFetch(tDetailGlyph, d / uFine, 0);
      small = true;
    }
  } else {
    // A chuva usa a grade do cenário e nunca cobre o personagem: a silhueta dele vem primeiro.
    vec4 glyph = texelFetch(tSceneGlyph, cell, 0);
    color = texelFetch(tSceneInk, cell, 0).rgb;
    bool wide = uMixed && texelFetch(tPlace, cell, 0).r > 0.5;
    ivec2 block = (cell + uParity) / 2;
    if (uLensed) { loose = lens.a; color = mix(color, lens.rgb, min(1.0, loose * 1.6)); }
    if (wide) glyph = texelFetch(tCoarseGlyph, block, 0);
    if (uRaining) {
      // Um risco de água só se vê contra o que é mais escuro que ele, e não fura contornos.
      vec4 drop = texelFetch(tRainGlyph, cell, 0);
      vec3 wet = texelFetch(tRainInk, cell, 0).rgb;
      float behind = glyph.r > 0.0 ? max(color.r, max(color.g, color.b)) : 0.0; // glifo 0 é o espaço
      bool contour = int(glyph.g * 255.0 + 0.5) == MODE_contour;
      if (drop.g > 0.0 && !contour && max(wet.r, max(wet.g, wet.b)) > behind) { glyph = drop; color = wet; wide = false; }
    }
    color *= 1.0 - uHalo * mask.b;
    int index = int(glyph.r * 255.0 + 0.5);
    ink = wide
      ? texelFetch(tCoarseAtlas, ivec2(index * uCell.x * 2, 0) + p - (block * 2 - uParity) * uCell, 0).r
      : texelFetch(tSceneAtlas, ivec2(index * uCell.x, 0) + local, 0).r;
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
  if (uLensed && loose > 0.0 && !front) {
    // Fora de foco a célula vira tom, contínuo com o das vizinhas, e a letra fica por cima, apagada.
    vec3 tone = texture(tLens, vec2(p) / vec2(uCell * textureSize(tLens, 0))).rgb;
    ground = mix(ground, tone * (0.12 + 0.4 * max(tone.r, max(tone.g, tone.b))), loose);
    color *= 1.0 - 0.62 * loose;
  }
  // Em superfície polida, quem está em cima aparece embaixo com as próprias letras, viradas.
  float flipped = 0.0, seenInk = 0.0;
  vec3 seenColor = vec3(0.0);
  if (uMirrored && !front) {
    // Pedra polida não é espelho: o reflexo se espalha para os lados, e a beira dele some em vez de cortar.
    vec2 one = 1.0 / vec2(textureSize(tMirror, 0)), here = vec2(p) / vec2(uFine) * one;
    // Quanto mais polida, menos ela espalha: o que era mancha vira figura.
    vec4 middle = texture(tMirror, here);
    float polish = smoothstep(0.3, 0.75, middle.a);
    one *= 1.0 - 0.62 * polish;
    vec4 seen = 0.26 * middle + 0.21 * (texture(tMirror, here + one * vec2(1.6, 0.5)) + texture(tMirror, here - one * vec2(1.6, 0.5)))
      + 0.16 * (texture(tMirror, here + one * vec2(3.7, -0.8)) + texture(tMirror, here - one * vec2(3.7, -0.8)));
    if (seen.a > 0.0) seen.rgb /= seen.a;
    // Atrás de uma letra refletida o fundo escurece, ou ela não se leria.
    ground = ground * (1.0 - seen.a) + seen.rgb * seen.a * mix(0.85, 0.3, flipped);
    ivec2 low = p / uFine;
    vec4 letter = texelFetch(tLetter, low, 0);
    if (letter.g > 0.0 && polish > 0.0) {
      ivec2 at = p - low * uFine;
      seenInk = texelFetch(tFineAtlas, ivec2(int(letter.r * 255.0 + 0.5) * uFine.x, 0) + ivec2(at.x, uFine.y - 1 - at.y), 0).r;
      // Junto do corpo o reflexo recua: a silhueta de quem está de pé vem primeiro.
      seenColor = graded(min(vec3(1.0), middle.rgb / middle.a * 1.6)) * (1.0 - 0.6 * max(mask.b, mask.a));
      flipped = polish;
    }
    // As letras do piso continuam as dele, e tomam a cor do que refletem.
    color = color * (1.0 - 0.72 * seen.a) + seen.rgb * seen.a * (0.5 + 0.3 * polish);
  }
  color = graded(color);
  ground = graded(ground);
  if (uAired) {
    vec3 air = texture(tAir, vec2(p) / vec2(uCell * textureSize(tAir, 0))).rgb * (front ? 0.3 : 1.0);
    ground += air;
    color += air * 0.5 * (1.0 - color);
  }
  color = mix(uBackground + ground, color, ink * (1.0 - 0.8 * flipped));
  oColor = vec4(mix(color, seenColor, seenInk * flipped), 1.0);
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
    uAired: { value: false }, uMirrored: { value: false }, uLensed: { value: false }, uMixed: { value: false },
    tAir: tex(), tMirror: tex(), tLetter: tex(), tLens: tex(), tPlace: tex(), tCoarseGlyph: tex(), tCoarseAtlas: tex(),
    uParity: { value: new Vector2() }, uFocus: { value: new Vector4(0, 1, 0, 0) },
    uTone: { value: new Vector2(1, 1) }, uLight: { value: new Vector3(1, 1, 1) }, uShadow: { value: new Vector3() },
  });
}
