import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat, type Texture, Vector2 } from 'three';
import type { GlyphAtlas } from '../atlas/glyph-atlas';
import { MATERIAL_HEADER } from '../materials/library';
import { FullscreenPass } from './fullscreen';
import { ID_GLSL } from './ids';
import { MODE, SELECT, toDefines } from './params';

/**
 * Passe ASCII: um fragmento por célula. Compara a imagem da célula com cada glifo permitido
 * e grava o vencedor. Espelhado em tests/select-reference.ts; mudou aqui, mude lá (o teste de GPU
 * compara os dois).
 *
 *   saída 0 (RGBA8):   glifo, modo, material, objeto (byte baixo) — também é o histórico
 *   saída 1 (RGBA16F): cor da tinta (pronta para tela), profundidade
 */
const fragment = (atlas: GlyphAtlas) => /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
#define SX ${atlas.samplesX}
#define SY ${atlas.samplesY}
#define NS ${atlas.sampleCount}
#define NV ${Math.ceil(atlas.sampleCount / 4)}
#define TEMPLATES ${atlas.contourTemplates.length}
#define MATERIAL_HEADER ${MATERIAL_HEADER}
${toDefines('P', SELECT)}
${toDefines('MODE', MODE, true)}
${ID_GLSL}layout(location = 0) out vec4 oGlyph;
layout(location = 1) out vec4 oInk;
uniform sampler2D tColor, tNormalDepth, tId, tEdge, tHistory, tShapes, tTemplates, tMaterials;
uniform bool uHistoryValid;
uniform ivec2 uHistoryShift;
uniform ivec2 uWorldCell;
// Uma em cada quantas amostras, e de onde: a grade de letras grandes lê a mesma cena.
uniform int uStep;
uniform ivec2 uFrom;
// Camada de personagens: onde ela cai na grade do cenário, em pixels.
uniform bool uHasParent;
uniform ivec2 uCellPx, uParentCellPx, uParentShift;
uniform sampler2D tParentGlyph, tParentInk;
// E onde cai na grade de detalhes, que pode ter células de outro tamanho.
uniform bool uHasDetail;
uniform ivec2 uDetailShift, uDetailCellPx;
uniform sampler2D tDetailGlyph, tDetailInk;
uniform float uParentBias;
// O que está além do foco vai se apagando e puxando para a cor do ar.
uniform float uFade, uHaze, uFocus, uFadeRange;
uniform vec3 uAir;

float brightness(vec3 c) {
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return pow(1.0 - exp(-P_exposure * max(y, 0.0)), 1.0 / 2.2);
}
float worldHash(ivec2 c, int g) {
  uint n = uint(c.x) * 1597334673u ^ uint(c.y) * 3812015801u ^ uint(g) * 2798796415u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float(n >> 8) / 16777215.0;
}
/** Média zero e norma 1, já empacotado em vec4. Devolve o desvio-padrão. */
float normalizeInto(in float v[NS], out vec4 packed_[NV]) {
  float m = 0.0;
  for (int i = 0; i < NS; i++) m += v[i];
  m /= float(NS);
  float s = 0.0;
  for (int i = 0; i < NS; i++) s += (v[i] - m) * (v[i] - m);
  float inv = s > 1e-12 ? inversesqrt(s) : 0.0;
  for (int i = 0; i < NV; i++) {
    int k = i * 4;
    packed_[i] = vec4(v[k] - m, k + 1 < NS ? v[k + 1] - m : 0.0, k + 2 < NS ? v[k + 2] - m : 0.0, k + 3 < NS ? v[k + 3] - m : 0.0) * inv;
  }
  return sqrt(s / float(NS));
}
float correlate(in vec4 v[NV], sampler2D table, int row) {
  float d = 0.0;
  for (int i = 0; i < NV; i++) d += dot(v[i], texelFetch(table, ivec2(i, row), 0));
  return d;
}
vec3 inkFor(vec3 c, vec4 style, float boost) {
  float v = min(1.0, mix(style.x, style.y, brightness(c)) * boost);
  return pow(c / max(max(c.r, max(c.g, c.b)), 1e-5), vec3(1.0 / 2.2)) * v;
}

/** Alguma célula de outra grade está na frente desta, em qualquer pixel dela? */
bool behind(sampler2D glyphs, sampler2D inks, ivec2 size, ivec2 low, float depth, float bias) {
  ivec2 from = max(low, ivec2(0)) / size, to = min(max(low + uCellPx - 1, ivec2(0)) / size, textureSize(glyphs, 0) - 1);
  for (int y = from.y; y <= to.y; y++) for (int x = from.x; x <= to.x; x++) {
    if (texelFetch(glyphs, ivec2(x, y), 0).g > 0.0 && texelFetch(inks, ivec2(x, y), 0).a < depth - bias) return true;
  }
  return false;
}

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  ivec2 base = cell * ivec2(SX, SY);
  oGlyph = vec4(0.0);
  oInk = vec4(0.0);

  int prevGlyph = 0, prevMode = MODE_empty, prevKey = -1;
  ivec2 hp = cell + uHistoryShift;
  if (uHistoryValid && all(greaterThanEqual(hp, ivec2(0))) && all(lessThan(hp, textureSize(tHistory, 0)))) {
    ivec4 h = ivec4(texelFetch(tHistory, hp, 0) * 255.0 + 0.5);
    prevGlyph = h.r; prevMode = h.g;
    if (prevMode != MODE_empty) prevKey = h.b + h.a * 256;
  }

  vec3 color[NS]; float light[NS]; float edge[NS]; float depth[NS]; int key[NS]; int tile[NS]; float outer[NS]; float unlit[NS];
  int covered = 0;
  float mass = 0.0, nearest = 1e9;
  int edgeKey = -1;
  for (int i = 0; i < NS; i++) {
    ivec2 s = (base + ivec2(i % SX, i / SX)) * uStep + uFrom;
    vec4 c = texelFetch(tColor, s, 0);
    light[i] = 0.0; edge[i] = 0.0; depth[i] = 0.0; key[i] = -1; tile[i] = 0; outer[i] = 0.0; unlit[i] = 0.0;
    color[i] = c.rgb;
    if (c.a < 0.5) continue;
    covered++;
    unlit[i] = c.a - 1.0;
    vec4 e = texelFetch(tEdge, s, 0);
    outer[i] = e.a;
    c.rgb *= 1.0 - e.b;
    color[i] = c.rgb;
    ivec4 id = ivec4(texelFetch(tId, s, 0) * 255.0 + 0.5);
    key[i] = id.r + id.g * 256;
    tile[i] = id.a;
    light[i] = brightness(c.rgb);
    depth[i] = texelFetch(tNormalDepth, s, 0).a;
    edge[i] = e.r;
    vec4 lines = texelFetch(tMaterials, ivec2(2, key[i] & ROW_MASK), 0);
    if (e.r > 0.0) edge[i] = e.a > 0.0 ? e.r : e.r * lines.z;
    else if (e.g > 0.0) edge[i] = lines.x;
    mass += edge[i];
    if (edge[i] > 0.0 && depth[i] < nearest) { nearest = depth[i]; edgeKey = key[i]; }
  }
  if (float(covered) < (prevMode != MODE_empty ? P_coverOut : P_coverIn) * float(NS)) return;

  vec4 shape[NV];
  int glyph = 0, mode = MODE_empty, owner = -1;
  float cellDepth = 0.0;
  vec3 ink = vec3(0.0);

  // 1. Contorno: a máscara de borda contra os traços, deslocados e desfocados.
  if (edgeKey >= 0 && mass >= float(min(SX, SY)) * (prevMode == MODE_contour ? P_contourOut : P_contourIn)) {
    vec4 style = texelFetch(tMaterials, ivec2(1, edgeKey & ROW_MASK), 0);
    if (style.w > 0.0) {
      normalizeInto(edge, shape);
      float best = 1e9, kept = 1e9;
      int bestGlyph = 0;
      for (int t = 0; t < TEMPLATES; t++) {
        vec4 info = texelFetch(tTemplates, ivec2(NV, t), 0);
        float cost = 1.0 - correlate(shape, tTemplates, t) + info.y;
        int g = int(info.x);
        if (cost < best) { best = cost; bestGlyph = g; }
        if (g == prevGlyph) kept = min(kept, cost);
      }
      bool same = prevMode == MODE_contour && prevKey == edgeKey;
      if (same && best >= kept - P_contourMargin) { best = kept; bestGlyph = prevGlyph; }
      if (best <= (same ? P_contourMaxCostKeep : P_contourMaxCost)) {
        glyph = bestGlyph; mode = MODE_contour; owner = edgeKey; cellDepth = nearest;
        // Traço entre objetos, forte; dobra ou tufo do próprio objeto, discreto; e tudo mais fraco ao longe.
        float w = 0.0, other = 0.0, away = smoothstep(0.0, uFadeRange, nearest - uFocus);
        for (int i = 0; i < NS; i++) if (key[i] == edgeKey && edge[i] > 0.0) { ink += color[i]; w += 1.0; other += outer[i]; }
        ink = inkFor(ink / w, style, style.w * mix(0.75, 1.12, min(1.0, 2.0 * other / w)) * (1.0 - 0.7 * uFade * away));
      }
    }
  }

  // 2. Volume: densidade pela luz média, forma pela distribuição da luz na célula.
  if (mode == MODE_empty) {
    int probes[6] = int[6](key[NS / 2], key[0], key[SX - 1], key[NS - SX], key[NS - 1], prevKey);
    float bestShare = 0.0;
    for (int p = 0; p < 6; p++) {
      if (probes[p] < 0) continue;
      float n = 0.0;
      for (int i = 0; i < NS; i++) if (key[i] == probes[p]) n += 1.0;
      float share = n / float(NS);
      // O que é mais fino que uma letra pode pesar mais, para não virar pontilhado.
      if (n > 0.0) share *= 1.0 + texelFetch(tMaterials, ivec2(MATERIAL_HEADER, probes[p] & ROW_MASK), 0).z;
      if (n > 0.0 && probes[p] == prevKey) share += P_ownerMargin;
      if (share > bestShare) { bestShare = share; owner = probes[p]; }
    }
    if (owner < 0) {
      for (int i = 0; i < NS; i++) if (key[i] >= 0) { owner = key[i]; break; }
    }
    float n = 0.0, mean = 0.0, dark = 0.0;
    float mine[NS];
    for (int i = 0; i < NS; i++) {
      mine[i] = 0.0;
      if (key[i] != owner) continue;
      mine[i] = light[i];
      mean += light[i]; dark += unlit[i]; ink += color[i]; cellDepth += depth[i]; n += 1.0;
    }
    mean /= n; dark /= n; ink /= n; cellDepth /= n;
    int row = owner & ROW_MASK;
    vec4 head = texelFetch(tMaterials, ivec2(0, row), 0);
    vec4 style = texelFetch(tMaterials, ivec2(1, row), 0), more = texelFetch(tMaterials, ivec2(2, row), 0);
    float range = max(head.z - head.y, 1e-4);
    float target = pow(mean, head.w) * mix(0.6, 1.0, float(covered) / float(NS));
    // Na sombra a letra afina e o tom escurece: ela continua lá, miúda, para o desenho não abrir buraco.
    float lit = 1.0 - (1.0 - P_shadeLeast) * texelFetch(tMaterials, ivec2(3, row), 0).y * smoothstep(P_shadeFrom, P_shadeTo, dark);
    target *= lit;
    float contrast = min(1.0, normalizeInto(mine, shape) / P_shapeFullContrast) * lit;
    float best = 1e9, kept = 1e9;
    int count = int(head.x);
    // Peça do padrão no meio da célula; sem padrão, o sorteio é por célula do mundo.
    int piece = key[NS / 2] == owner ? tile[NS / 2] : 0;
    ivec2 place = cell + uWorldCell, seed = ivec2(piece, -1 - row);
    float grain = piece > 0 ? more.w : 1.0;
    for (int k = 0; k < count; k++) {
      vec2 g = texelFetch(tMaterials, ivec2(MATERIAL_HEADER + k, row), 0).xy;
      float miss = target - (g.y - head.y) / range;
      float luck = grain < 1.0 ? (1.0 - grain) * worldHash(seed, int(g.x)) : 0.0;
      if (grain > 0.0) luck += grain * worldHash(place, int(g.x));
      float cost = miss * miss
        - P_shapeWeight * contrast * correlate(shape, tShapes, int(g.x))
        + P_varietyWeight * style.z * lit * luck;
      if (cost < best) { best = cost; glyph = int(g.x); }
      if (int(g.x) == prevGlyph) kept = cost;
    }
    if (prevMode == MODE_volume && prevKey == owner && best >= kept - P_volumeMargin * more.y) glyph = prevGlyph;
    mode = MODE_volume;
    ink = inkFor(ink, style, 1.0);
  }

  // 3. Célula inteira de outra grade na frente desta: ela vence, sem glifo cortado.
  // Superfície de fundo cheio, como a água, cede menos à margem: meia célula cedida deixaria um retângulo preto nela.
  float bias = uParentBias * (1.0 + 1.5 * texelFetch(tMaterials, ivec2(3, owner & ROW_MASK), 0).x);
  if (uHasParent && behind(tParentGlyph, tParentInk, uParentCellPx, cell * uCellPx + uParentShift, cellDepth, bias)) return;
  if (uHasDetail && behind(tDetailGlyph, tDetailInk, uDetailCellPx, cell * uCellPx + uDetailShift, cellDepth, uParentBias)) return;
  oGlyph = vec4(float(glyph), float(mode), float(owner & 255), float((owner >> 8) & 255)) / 255.0;
  // Só a tinta: o glifo não pode depender de onde a câmera está, ou trocaria com ela andando.
  float away = smoothstep(0.0, uFadeRange, cellDepth - uFocus);
  ink = mix(ink, uAir * dot(ink, vec3(0.299, 0.587, 0.114)), uHaze * away);
  oInk = vec4(ink * (1.0 - uFade * away), cellDepth);
}`;

function table(data: Float32Array, width: number, height: number): DataTexture {
  const t = new DataTexture(data, width, height, RGBAFormat, FloatType);
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** Uma linha por glifo, quatro amostras por texel. */
export function shapeTexture(atlas: GlyphAtlas): DataTexture {
  const nv = Math.ceil(atlas.sampleCount / 4);
  const data = new Float32Array(nv * 4 * atlas.count);
  for (let g = 0; g < atlas.count; g++) data.set(atlas.shapeOf(g), g * nv * 4);
  return table(data, nv, atlas.count);
}

/** Uma linha por molde de contorno; o último texel guarda glifo e penalidade. */
export function templateTexture(atlas: GlyphAtlas): DataTexture {
  const nv = Math.ceil(atlas.sampleCount / 4), width = nv + 1;
  const data = new Float32Array(width * 4 * atlas.contourTemplates.length);
  atlas.contourTemplates.forEach((t, i) => {
    data.set(t.shape, i * width * 4);
    data.set([t.glyph, t.penalty], i * width * 4 + nv * 4);
  });
  return table(data, width, atlas.contourTemplates.length);
}

export function createSelectPass(atlas: GlyphAtlas) {
  const tex = () => ({ value: null as Texture | null });
  return new FullscreenPass('ascii:select', fragment(atlas), {
    tColor: tex(), tNormalDepth: tex(), tId: tex(), tEdge: tex(), tHistory: tex(),
    tShapes: { value: shapeTexture(atlas) as Texture }, tTemplates: { value: templateTexture(atlas) as Texture },
    tMaterials: tex(),
    uHistoryValid: { value: false },
    uHistoryShift: { value: new Vector2() },
    uWorldCell: { value: new Vector2() },
    uStep: { value: 1 }, uFrom: { value: new Vector2() },
    uHasParent: { value: false },
    uCellPx: { value: new Vector2(1, 1) },
    uParentCellPx: { value: new Vector2(1, 1) },
    uParentShift: { value: new Vector2() },
    tParentGlyph: tex(), tParentInk: tex(),
    uHasDetail: { value: false }, uDetailShift: { value: new Vector2() }, uDetailCellPx: { value: new Vector2(1, 1) }, tDetailGlyph: tex(), tDetailInk: tex(),
    uParentBias: { value: 0.2 },
    uFade: { value: 0 }, uHaze: { value: 0 }, uAir: { value: new Color(1, 1, 1) }, uFocus: { value: 0 }, uFadeRange: { value: 1 },
  });
}
