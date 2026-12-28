import { HalfFloatType, LinearFilter, NearestFilter, type Texture, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { GlyphAtlas, type FontWeight } from '../atlas/glyph-atlas';
import type { GridCamera, GridFrame } from '../camera/grid-camera';
import { LIGHT_GLSL, type LightRig } from '../scene/lights';
import { NOISE_GLSL, type WeatherUniforms } from '../scene/weather';
import { FullscreenPass } from './fullscreen';
import { ID_GLSL } from './ids';
import type { AsciiLayer } from './layer';
import { MODE, toDefines } from './params';
import { createSelectPass } from './select-pass';

/**
 * Luz e lente, em contas por célula. Tudo aqui lê o que as grades já escolheram (glifo, tinta e distância por célula) e
 * devolve no máximo quatro números por meia célula: a composição usa isso como tom de fundo e como cor da letra. Nenhum
 * pixel da imagem pronta é borrado, e a letra continua inteira.
 */
export interface Optics {
  /** Quanto o que tem brilho próprio (`glow`) vaza para as células em volta, 0..1. */
  glow: number;
  /** Quanto as superfícies com `mirror`, e o chão molhado, espelham o que está em cima delas, 0..1. */
  reflections: number;
  /** Desfoque do que está longe do foco, 0..1: letras maiores e apagadas, e o tom das células misturado. */
  blur: number;
  /** Meia largura da faixa nítida, em fração do que a tela alcança. 0,45 é jogo; 0,15 é retrato. */
  sharp: number;
  /** Rastro da cor na direção em que a câmera anda, 0..1. */
  motion: number;
  /** Feixes da luz principal no ar, com as sombras recortadas neles, 0..1. */
  shafts: number;
  /** Bruma em volta das lâmpadas, 0..1. */
  halos: number;
  /**
   * Mistura de tamanhos de célula, 0..1: onde quatro células vizinhas são da mesma superfície e estão fora de foco, uma letra
   * do dobro do tamanho toma o lugar delas. Quanto maior, mais perto do foco isso começa.
   */
  mix: number;
}
export const NO_OPTICS: Readonly<Optics> = { glow: 0, reflections: 0, blur: 0, sharp: 0.45, motion: 0, shafts: 0, halos: 0, mix: 0 };

/** Cor geral: vale por célula, para a tinta e para o fundo dela. */
export interface Grade {
  /** 1 é a cor como saiu; 0, cinza. */
  saturation: number;
  /** 1 é como saiu; acima, escuros mais escuros e claros mais claros. */
  contrast: number;
  /** Multiplica os claros. Branco não muda nada. */
  light: Vector3;
  /** Somado nos escuros. Preto não muda nada. */
  shadow: Vector3;
}

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;
precision highp sampler2DArray;
precision highp samplerCube;
layout(location = 0) out vec4 oColor;
${toDefines('MODE', MODE, true)}
uniform sampler2D tSceneGlyph, tSceneInk, tActorGlyph, tActorInk, tDetailGlyph, tDetailInk, tMaterials;
uniform bool uDetailed;
uniform ivec2 uCell, uFine, uActorCell, uActorShift, uDetailShift; // de pixel da grade do cenário para pixel das outras
uniform vec2 uCorner; // pixel de mundo onde a grade começa
uniform vec3 uRight, uUp, uBack;
uniform float uEye, uPpu;
vec3 worldAt(vec2 px, float depth) { vec2 p = (px + uCorner) / uPpu; return uRight * p.x + uUp * p.y + uBack * (uEye - depth); }
bool within(sampler2D t, ivec2 c) { return all(greaterThanEqual(c, ivec2(0))) && all(lessThan(c, textureSize(t, 0))); }
${ID_GLSL}vec4 optical(vec2 id) { return texelFetch(tMaterials, ivec2(3, rowOf(id)), 0); }
`;

/** Luz própria de cada célula do cenário, contando o que as grades finas têm no lugar dela. */
const emissionShader = `${HEAD}
vec3 fine(sampler2D glyphs, sampler2D inks, ivec2 low, ivec2 size) {
  vec3 sum = vec3(0.0);
  // Quatro pontos espalhados na célula do cenário, seja qual for o tamanho das de lá.
  for (int k = 0; k < 4; k++) {
    ivec2 c = (low + ivec2(k & 1, k >> 1) * uCell / 2) / size;
    if (!within(glyphs, c)) continue;
    vec4 g = texelFetch(glyphs, c, 0);
    if (g.g == 0.0) continue;
    vec3 ink = texelFetch(inks, c, 0).rgb;
    sum += ink * ink * optical(g.ba).z;
  }
  return sum * 0.25;
}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy), low = cell * uCell;
  vec4 g = texelFetch(tSceneGlyph, cell, 0);
  vec3 ink = texelFetch(tSceneInk, cell, 0).rgb;
  vec3 sum = g.g > 0.0 ? ink * ink * optical(g.ba).z : vec3(0.0);
  sum += fine(tActorGlyph, tActorInk, low + uActorShift, uActorCell);
  if (uDetailed) sum += fine(tDetailGlyph, tDetailInk, low + uDetailShift, uFine);
  oColor = vec4(sum, 1.0);
}`;

/** Uma direção por vez. Miolo curto e cauda longa: perto da fonte a luz é forte, e o resto é bruma. */
const spreadShader = /* glsl */ `
precision highp float;
precision highp sampler2D;
layout(location = 0) out vec4 oColor;
uniform sampler2D tFrom;
uniform ivec2 uWay;
uniform float uReach; // células
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(tFrom, 0) - 1;
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = -10; i <= 10; i++) {
    float d = float(i) / uReach, w = exp(-d * d * 3.0) + 0.22 * exp(-abs(d) * 1.4);
    sum += texelFetch(tFrom, clamp(at + uWay * i, ivec2(0), last), 0).rgb * w;
    total += w;
  }
  oColor = vec4(sum / total, 1.0);
}`;

/** Bruma: o brilho espalhado, os feixes da luz principal e a luz das lâmpadas no ar. Uma cor por célula. */
const airShader = `${HEAD}
uniform sampler2D tGlow;
uniform float uGlow, uShafts, uHalos, uTime;
${NOISE_GLSL}
${LIGHT_GLSL}
/** Desenho que a luz atravessa antes de chegar: vãos que passam devagar, iguais ao longo de cada raio. */
float gaps(vec3 p, vec3 x, vec3 y) {
  vec2 q = vec2(dot(p, x), dot(p, y));
  float n = valueNoise(vec3(q.x * 0.85, q.y * 0.55, uTime * 0.045)) * 0.65 + valueNoise(vec3(q * 2.1, 5.0 + uTime * 0.07)) * 0.35;
  return smoothstep(0.5, 0.78, n);
}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec2 px = (vec2(cell) + 0.5) * vec2(uCell);
  float depth = texelFetch(tSceneInk, cell, 0).a;
  vec3 light = uGlow * 2.4 * texelFetch(tGlow, cell, 0).rgb;
  vec3 world = worldAt(px, depth > 0.0 ? depth : uEye);
  if (uShafts > 0.0 && uShadowLight >= 0) {
    vec3 to = uDirDirection[uShadowLight], x = normalize(cross(vec3(0.0, 1.0, 0.0), to)), y = cross(to, x);
    float top = max(0.0, (4.6 - world.y) / uBack.y), sum = 0.0;
    for (int i = 0; i < 9; i++) {
      vec3 p = world + uBack * top * (float(i) + 0.5) / 9.0;
      sum += gaps(p, x, y) * sunlit(uShadowLight, p, vec3(0.0)) * (1.0 - 0.6 * float(i) / 9.0);
    }
    light += uDirColor[uShadowLight] * uShafts * 0.9 * (sum / 9.0) * min(1.0, top / 4.0);
  }
  if (uHalos > 0.0) for (int i = 0; i < uPointCount; i++) {
    vec3 to = uPointPosition[i] - world;
    float ahead = dot(to, uBack), away = length(to - uBack * ahead), far = uPointRange[i].x > 0.0 ? uPointRange[i].x * 0.55 : 6.0;
    if (away >= far) continue;
    float edge = 1.0 - away * away / (far * far);
    light += uPointColor[i] * uHalos * 0.012 * edge * edge * (1.5707963 + atan(ahead / (away + 0.12))) / (away + 0.35);
  }
  // Teto suave: por mais luz que junte, o ar nunca tapa a letra.
  float most = max(light.r, max(light.g, light.b));
  light *= most > 1e-4 ? 0.46 * (1.0 - exp(-most * 2.2)) / most : 0.0;
  oColor = vec4(light, 1.0);
}`;

/**
 * O que está de cabeça para baixo numa superfície plana. Com câmera ortográfica, o reflexo de um ponto fica na mesma coluna
 * da tela, e a distância dele cresce em linha reta: basta subir célula por célula e ver quem está nessa linha.
 */
const mirrorShader = `${HEAD}
layout(location = 1) out vec4 oLetter; // glifo da grade fina que está ali de cabeça para baixo, e se há um
uniform sampler2D tNormal;
uniform sampler2D tFineNormal;
uniform vec2 uSamples; // amostras do cenário por pixel
uniform vec2 uFineSamples; // e as da grade fina
uniform float uReflect, uWet, uSlope, uTime, uRainy;
uniform vec3 uShelter;
uniform vec3 uAir;
${NOISE_GLSL}
// plane: a distância do piso que reflete, prolongado até q, e o quanto ela cresce por pixel de tela.
bool hit(sampler2D glyphs, sampler2D inks, ivec2 q, ivec2 size, float line, vec2 plane, inout vec3 color, inout float emits, inout float near, inout vec2 letter) {
  ivec2 c = q / size;
  if (q.x < 0 || q.y < 0 || !within(glyphs, c)) return false;
  // As grades finas são quase todas vazias: a cor só é lida onde há letra.
  vec4 g = texelFetch(glyphs, c, 0);
  if (g.g == 0.0) return false;
  vec4 ink = texelFetch(inks, c, 0);
  // Quanto de corpo se aceita atrás do que a tela mostra: parede é grossa; gente, menos, e uma moeda não pode virar risco.
  if (ink.a > line + 0.05 || ink.a < line - (size == uCell ? 1.1 : 0.5) || ink.a >= near) return false;
  // Só reflete o que está em pé sobre o piso. A conta é no meio da célula, que é onde a distância foi guardada: assim o próprio chão,
  // ou um chão grosso debaixo de um piso miúdo, nunca passa por figura, com a câmera longe ou perto.
  float rest = plane.x + plane.y * (float(c.y * size.y - q.y) + 0.5 * float(size.y));
  if (ink.a > rest - 0.04 - plane.y * 0.3 * float(size.y)) return false;
  color = ink.rgb;
  emits = optical(g.ba).z;
  near = ink.a;
  // Traço de contorno não entra: repetido linha após linha, viraria escada.
  letter = size != uCell && int(g.g * 255.0 + 0.5) == MODE_volume ? vec2(g.r, 1.0) : vec2(0.0);
  return true;
}
void main() {
  oColor = oLetter = vec4(0.0);
  ivec2 at = ivec2(gl_FragCoord.xy) * uFine + uFine / 2, cell = at / uCell;
  if (!within(tSceneGlyph, cell)) return;
  vec4 g = texelFetch(tSceneGlyph, cell, 0);
  float depth = texelFetch(tSceneInk, cell, 0).a, wet = 0.0;
  vec2 letter = vec2(0.0);
  vec3 own = texelFetch(tSceneInk, cell, 0).rgb; // a cor de quem reflete
  bool small = false;
  // A distância guardada é a do meio da célula; num plano deitado ela cresce com a altura na tela.
  float climb = uUp.y / uBack.y / uPpu, off = float(at.y - cell.y * uCell.y) - 0.5 * float(uCell.y);
  if (uDetailed) {
    ivec2 d = (at + uDetailShift) / uFine;
    vec4 other = within(tDetailGlyph, d) ? texelFetch(tDetailGlyph, d, 0) : vec4(0.0);
    if (other.g > 0.0) { vec4 ink = texelFetch(tDetailInk, d, 0); g = other; own = ink.rgb; depth = ink.a; off = float(at.y + uDetailShift.y - d.y * uFine.y) - 0.5 * float(uFine.y); small = true; }
  }
  if (g.g == 0.0) return;
  depth += off * climb;
  float strength = optical(g.ba).w;
  vec3 world = worldAt(vec2(at), depth);
  if (uWet > 0.0 && strength == 0.0 && distance(world.xz, uShelter.xy) > uShelter.z) {
    vec3 n = small ? texelFetch(tFineNormal, ivec2(vec2(at + uDetailShift) * uFineSamples), 0).xyz : texelFetch(tNormal, ivec2(vec2(at) * uSamples), 0).xyz;
    if (dot(n, vec3(0.0, uUp.y, uBack.y)) > 0.93) {
      float pool = valueNoise(vec3(world.xz * 0.62, 3.0)) * 0.72 + valueNoise(vec3(world.xz * 1.9, 8.0)) * 0.28;
      wet = smoothstep(0.66 - 0.34 * uWet, 0.74 - 0.3 * uWet, pool);
      strength = 0.2 * uWet + 0.62 * wet;
    }
  }
  // Água clara: o reflexo passa por cima do fundo, em vez de tapá-lo.
  float limpid = wet > 0.0 ? 0.0 : smoothstep(0.86, 0.91, strength);
  strength *= uReflect;
  if (strength <= 0.004) return;
  // Pedra fosca só guarda um tom do que está em cima dela; superfície polida guarda a figura, mais longe e mais clara.
  // Poça fica no tom discreto: um lençol claro no chão molhado pareceria tinta.
  float polish = smoothstep(0.38, 0.85, strength) * (wet > 0.0 ? 0.0 : 1.0);
  // A superfície treme: anéis de chuva e ondas curtas empurram o reflexo para os lados.
  float sway = (valueNoise(vec3(world.x * 3.1, world.z * 3.1, uTime * (0.9 + 2.2 * uRainy))) - 0.5) * (0.6 + 1.6 * uRainy);
  // Na água a onda corre deitada na tela e quebra a figura em faixas, em vez de borrá-la.
  if (limpid > 0.0) sway = mix(sway, (valueNoise(vec3((world.x + world.z) * 4.6, (world.x - world.z) * 0.7, uTime * 1.1)) - 0.5) * (1.1 + 1.6 * uRainy), limpid);
  float rise = 0.0, stride = float(uFine.y) * 0.8, emits = 0.0;
  vec3 color = vec3(0.0);
  bool found = false;
  // Água guarda também o que é alto: procura mais longe, e a figura custa a sumir.
  float still = smoothstep(0.62, 0.76, strength) * (wet > 0.0 ? 0.0 : 1.0);
  int reach = still > 0.0 ? 44 : 34;
  for (int i = 1; i <= reach; i++) {
    rise += stride;
    stride *= mix(1.035, 1.045, still);
    ivec2 q = at + ivec2(round(sway * (4.0 + rise * 0.09)), rise);
    float line = depth + uSlope * rise / uPpu, near = 1e9;
    vec2 plane = vec2(depth + climb * float(q.y - at.y), climb);
    found = hit(tActorGlyph, tActorInk, q + uActorShift, uActorCell, line, plane, color, emits, near, letter) || found;
    if (uDetailed) found = hit(tDetailGlyph, tDetailInk, q + uDetailShift, uFine, line, plane, color, emits, near, letter) || found;
    found = hit(tSceneGlyph, tSceneInk, q, uCell, line, plane, color, emits, near, letter) || found;
    if (found) break;
  }
  if (found) {
    float fade = exp(-rise / uPpu * mix(0.55, 0.16, min(1.0, emits)) * mix(1.0, 0.6, polish) * mix(1.0, 0.5, still));
    color *= mix(0.55, 0.7, polish) + 0.6 * min(1.0, emits) * (1.0 - 0.3 * polish);
    // Fonte muito clara não vira chapa branca no chão: o teto guarda a cor dela.
    float most = max(color.r, max(color.g, color.b));
    if (most > 0.0) color *= mix(mix(0.5, 0.62, polish), 0.8, limpid) * (1.0 - exp(-most * 2.4)) / most;
    // Quem devolve a luz é a superfície, com a cor dela.
    float full = max(own.r, max(own.g, own.b));
    if (full > 0.0) color *= mix(vec3(1.0), own / full, mix(mix(0.65, 0.3, polish), 0.12, limpid));
    float a = strength * mix(0.3, 1.0, fade);
    a *= mix(1.0, 0.72 * fade, limpid);
    oColor = vec4(color * mix(fade, 1.0, limpid) * a, a);
    oLetter = vec4(letter, 0.0, 0.0);
  } else if (wet > 0.0) oColor = vec4(uAir * 0.075 * strength * 0.7, strength * 0.7);
}`;

/** Foco e velocidade: cor misturada com a das vizinhas, o quanto a célula se desfaz em tom, e se ela cabe numa letra maior. */
const lensShader = `${HEAD}
layout(location = 1) out vec4 oPlace;
uniform sampler2D tMask, tCoarseGlyph;
uniform float uBlur, uSharp, uFocus, uRange, uMix;
uniform vec2 uStreak; // células por quadro
uniform ivec2 uParity;
float softness(float depth) { return uBlur * smoothstep(uSharp, 1.0 + uSharp * 0.5, abs(depth - uFocus) / uRange); }
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy), last = textureSize(tSceneInk, 0) - 1;
  vec4 own = texelFetch(tSceneInk, cell, 0);
  float soft = own.a > 0.0 ? softness(own.a) : 0.0, speed = length(uStreak);
  vec3 sum = own.rgb;
  float total = 1.0;
  if (soft > 0.01) {
    for (int y = -2; y <= 2; y++) for (int x = -3; x <= 3; x++) {
      if (x == 0 && y == 0) continue;
      float w = exp(-(float(x * x) * 0.36 + float(y * y)) / (0.2 + 2.6 * soft * soft));
      if (w < 0.02) continue;
      sum += texelFetch(tSceneInk, clamp(cell + ivec2(x, y), ivec2(0), last), 0).rgb * w;
      total += w;
    }
  }
  if (speed > 0.25) for (int i = -4; i <= 4; i++) {
    if (i == 0) continue;
    float w = 1.6 * min(1.0, speed) * (1.0 - abs(float(i)) / 5.5);
    sum += texelFetch(tSceneInk, clamp(cell + ivec2(round(uStreak * float(i) * 0.5)), ivec2(0), last), 0).rgb * w;
    total += w;
  }
  float loose = max(soft, 0.72 * smoothstep(0.25, 2.2, speed));
  oColor = vec4(sum / total, loose);
  // Quatro células iguais, sem nada fino por cima.
  oPlace = vec4(0.0);
  if (uMix > 0.0) {
    ivec2 low = ((cell + uParity) / 2) * 2 - uParity;
    vec4 first = texelFetch(tSceneGlyph, clamp(low, ivec2(0), last), 0);
    float worst = 1.0;
    bool same = int(first.g * 255.0 + 0.5) == MODE_volume;
    for (int k = 0; k < 4 && same; k++) {
      ivec2 c = clamp(low + ivec2(k & 1, k >> 1), ivec2(0), last);
      vec4 g = texelFetch(tSceneGlyph, c, 0), busy = texelFetch(tMask, c, 0);
      same = rowOf(g.ba) == rowOf(first.ba) && g.g == first.g && busy.r < 0.5 && busy.g < 0.5;
      worst = min(worst, smoothstep(uSharp, 1.0 + uSharp * 0.5, abs(texelFetch(tSceneInk, c, 0).a - uFocus) / uRange));
    }
    // Letra grande sozinha no meio das pequenas parece erro: só dentro de uma área inteira do mesmo material.
    for (int k = 0; k < 8 && same; k++) {
      const ivec2 ROUND[8] = ivec2[8](ivec2(-2, 0), ivec2(3, 0), ivec2(0, -2), ivec2(0, 3), ivec2(-2, 3), ivec2(3, 3), ivec2(-2, -2), ivec2(3, -2));
      vec4 g = texelFetch(tSceneGlyph, clamp(low + ROUND[k], ivec2(0), last), 0);
      same = rowOf(g.ba) == rowOf(first.ba) && g.g == first.g;
    }
    if (same && worst > 1.0 - 0.9 * uMix) oPlace = vec4(texelFetch(tCoarseGlyph, (cell + uParity) / 2, 0).rgb, 1.0);
  }
}`;

/** Grade do dobro da célula, lida das mesmas amostras do cenário: uma em cada duas. */
class CoarseGrid {
  readonly atlas: GlyphAtlas;
  readonly parity = new Vector2();
  private readonly pass;
  private cells: [WebGLRenderTarget, WebGLRenderTarget];
  private previous: { x: number; y: number } | null = null;

  constructor(private readonly scenery: AsciiLayer, weight: FontWeight) {
    const o = scenery.options;
    this.atlas = GlyphAtlas.of({ cellWidth: o.cellWidth * 2, cellHeight: o.cellHeight * 2, samplesX: o.samplesX, samplesY: o.samplesY, weight });
    this.pass = createSelectPass(this.atlas);
    const make = () => { const t = new WebGLRenderTarget(1, 1, { count: 2, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false }); t.textures[1]!.type = HalfFloatType; return t; };
    this.cells = [make(), make()];
  }
  get glyphs() { return this.cells[0].textures[0]!; }
  forget(): void { this.previous = null; }
  render(renderer: WebGLRenderer, frame: GridFrame, materials: Texture): void {
    const { samplesX, samplesY } = this.scenery.options, world = { x: Math.floor(frame.x.cell / 2), y: Math.floor(frame.y.cell / 2) };
    this.parity.set(frame.x.cell - world.x * 2, frame.y.cell - world.y * 2);
    const cols = Math.ceil((frame.x.count + this.parity.x) / 2), rows = Math.ceil((frame.y.count + this.parity.y) / 2);
    if (this.cells[0].width !== cols || this.cells[0].height !== rows) { for (const c of this.cells) c.setSize(cols, rows); this.previous = null; }
    const s = this.pass.uniforms, g = this.scenery.gbuffer;
    s.tColor.value = g.color; s.tNormalDepth.value = g.normalDepth; s.tId.value = g.ids; s.tEdge.value = this.scenery.edgeTexture; s.tMaterials.value = materials;
    s.uStep.value = 2;
    s.uFrom.value.set(-this.parity.x * samplesX, -this.parity.y * samplesY);
    s.uWorldCell.value.set(world.x, world.y);
    s.uHistoryValid.value = this.previous !== null;
    if (this.previous) s.uHistoryShift.value.set(world.x - this.previous.x, world.y - this.previous.y);
    s.tHistory.value = this.cells[0].textures[0]!;
    this.pass.render(renderer, this.cells[1]);
    this.cells = [this.cells[1], this.cells[0]];
    this.previous = world;
  }
  dispose(): void { for (const c of this.cells) c.dispose(); this.pass.uniforms.tShapes.value?.dispose(); this.pass.uniforms.tTemplates.value?.dispose(); this.pass.dispose(); }
}

export interface OpticsFrame {
  renderer: WebGLRenderer;
  camera: GridCamera;
  layers: { scenery: AsciiLayer; detail: AsciiLayer | null; character: AsciiLayer };
  frames: { scenery: GridFrame; detail: GridFrame; character: GridFrame };
  mask: Texture;
  focus: number;
  range: number;
  /** Quanto a câmera andou neste quadro, em pixels por sessenta avos de segundo. */
  velocity: { x: number; y: number };
  wet: number;
  rain: number;
  /** Onde não chove: x, z e raio. */
  shelter: Vector3;
  /** Cor do céu, para a poça que não espelha nada. */
  air: { r: number; g: number; b: number };
}

/** O que a composição recebe; `null` é desligado. */
export interface OpticsResult { air: Texture | null; mirror: Texture | null; /** A letra que cada célula fina reflete, com o reflexo. */ mirrored: Texture | null; lens: Texture | null; place: Texture | null; coarse: CoarseGrid | null }

export class OpticsPass {
  private readonly shared;
  private readonly emission; private readonly spread; private readonly air; private readonly mirror; private readonly lens;
  private readonly glow: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly airTarget: WebGLRenderTarget;
  private readonly mirrorTarget: WebGLRenderTarget;
  private readonly lensTarget: WebGLRenderTarget;
  private coarse: { of: AsciiLayer; grid: CoarseGrid } | null = null;

  constructor(lights: LightRig, weather: WeatherUniforms) {
    const tex = () => ({ value: null as Texture | null }), pair = () => ({ value: new Vector2() }), axis = () => ({ value: new Vector3() });
    this.shared = {
      tSceneGlyph: tex(), tSceneInk: tex(), tActorGlyph: tex(), tActorInk: tex(), tDetailGlyph: tex(), tDetailInk: tex(), tMaterials: tex(),
      uDetailed: { value: false }, uCell: pair(), uFine: pair(), uActorCell: pair(), uActorShift: pair(), uDetailShift: pair(), uCorner: pair(),
      uRight: axis(), uUp: axis(), uBack: axis(), uEye: { value: 0 }, uPpu: { value: 1 }, uTime: weather.uTime,
    };
    const soft = (filter: typeof LinearFilter | typeof NearestFilter = LinearFilter, count = 1) => new WebGLRenderTarget(1, 1, { count, type: HalfFloatType, minFilter: filter, magFilter: filter, depthBuffer: false });
    this.glow = [soft(NearestFilter), soft(NearestFilter)];
    this.airTarget = soft();
    this.mirrorTarget = soft(LinearFilter, 2);
    this.mirrorTarget.textures[1]!.minFilter = this.mirrorTarget.textures[1]!.magFilter = NearestFilter;
    this.mirrorTarget.textures[1]!.type = UnsignedByteType;
    this.lensTarget = soft(LinearFilter, 2);
    this.lensTarget.textures[1]!.minFilter = this.lensTarget.textures[1]!.magFilter = NearestFilter;
    this.lensTarget.textures[1]!.type = UnsignedByteType;
    this.emission = new FullscreenPass('ascii:emission', emissionShader, { ...this.shared });
    this.spread = new FullscreenPass('ascii:spread', spreadShader, { tFrom: tex(), uWay: pair(), uReach: { value: 1 } });
    this.air = new FullscreenPass('ascii:air', airShader, { ...this.shared, ...lights.maps, tGlow: tex(), uGlow: { value: 0 }, uShafts: { value: 0 }, uHalos: { value: 0 } }, [lights.group]);
    this.mirror = new FullscreenPass('ascii:mirror', mirrorShader, { ...this.shared, tNormal: tex(), tFineNormal: tex(), uSamples: pair(), uFineSamples: pair(), uReflect: { value: 0 }, uWet: { value: 0 }, uShelter: { value: new Vector3() }, uSlope: { value: 0 }, uRainy: { value: 0 }, uAir: axis() });
    this.lens = new FullscreenPass('ascii:lens', lensShader, {
      ...this.shared, tMask: tex(), tCoarseGlyph: tex(), uBlur: { value: 0 }, uSharp: { value: 0 }, uFocus: { value: 0 }, uRange: { value: 1 }, uMix: { value: 0 }, uStreak: pair(), uParity: pair(),
    });
  }

  /** O histórico da grade grande não vale mais. */
  forget(): void { this.coarse?.grid.forget(); }

  render(o: Optics, f: OpticsFrame): OpticsResult {
    const { renderer, camera, layers: { scenery, detail, character }, frames } = f, u = this.shared, own = scenery.options, actor = character.options, fine = { cellWidth: own.cellWidth / 2, cellHeight: own.cellHeight / 2 }, { cols, rows } = scenery;
    u.tSceneGlyph.value = scenery.glyphs; u.tSceneInk.value = scenery.ink;
    u.tActorGlyph.value = character.glyphs; u.tActorInk.value = character.ink;
    u.tDetailGlyph.value = detail?.glyphs ?? null; u.tDetailInk.value = detail?.ink ?? null;
    u.tMaterials.value = scenery.materialTexture;
    u.uDetailed.value = detail !== null;
    u.uCell.value.set(own.cellWidth, own.cellHeight);
    u.uFine.value.set(fine.cellWidth, fine.cellHeight);
    u.uActorCell.value.set(actor.cellWidth, actor.cellHeight);
    const { scenery: a, detail: b, character: c } = frames;
    u.uActorShift.value.set(c.x.offset - a.x.offset, c.y.offset - a.y.offset);
    u.uDetailShift.value.set(b.x.offset - a.x.offset, b.y.offset - a.y.offset);
    u.uCorner.value.set(a.x.cell * own.cellWidth, a.y.cell * own.cellHeight);
    const view = camera.view(1, 1);
    u.uRight.value.copy(view.right); u.uUp.value.copy(view.up); u.uBack.value.copy(view.back);
    u.uEye.value = view.back.dot(camera.object.position);
    u.uPpu.value = camera.pixelsPerUnit;
    const result: OpticsResult = { air: null, mirror: null, mirrored: null, lens: null, place: null, coarse: null };

    if (o.glow > 0 || o.shafts > 0 || o.halos > 0) {
      const [one, two] = this.glow, s = this.spread.uniforms;
      for (const t of [one, two, this.airTarget]) t.setSize(cols, rows);
      if (o.glow > 0) {
        this.emission.render(renderer, one);
        s.tFrom.value = one.texture; s.uWay.value.set(1, 0); s.uReach.value = 5.4 * (12 / own.cellWidth);
        this.spread.render(renderer, two);
        s.tFrom.value = two.texture; s.uWay.value.set(0, 1); s.uReach.value = 3.2 * (20 / own.cellHeight);
        this.spread.render(renderer, one);
      }
      const v = this.air.uniforms;
      v.tGlow.value = one.texture; v.uGlow.value = o.glow; v.uShafts.value = o.shafts; v.uHalos.value = o.halos;
      this.air.render(renderer, this.airTarget);
      result.air = this.airTarget.texture;
    }
    if (o.reflections > 0) {
      const v = this.mirror.uniforms;
      this.mirrorTarget.setSize(cols * 2, rows * 2);
      v.tNormal.value = scenery.gbuffer.normalDepth;
      v.uSamples.value.set(own.samplesX / own.cellWidth, own.samplesY / own.cellHeight);
      v.tFineNormal.value = (detail ?? scenery).gbuffer.normalDepth;
      v.uFineSamples.value.set((detail ?? scenery).options.samplesX / fine.cellWidth, (detail ?? scenery).options.samplesY / fine.cellHeight);
      v.uReflect.value = o.reflections; v.uWet.value = f.wet; v.uRainy.value = f.rain; v.uShelter.value.copy(f.shelter);
      v.uSlope.value = 1 / Math.tan(2 * camera.pitch);
      v.uAir.value.set(f.air.r, f.air.g, f.air.b);
      this.mirror.render(renderer, this.mirrorTarget);
      result.mirror = this.mirrorTarget.textures[0]!;
      result.mirrored = this.mirrorTarget.textures[1]!;
    }
    const streak = { x: (f.velocity.x / own.cellWidth) * o.motion, y: (f.velocity.y / own.cellHeight) * o.motion };
    if (o.blur > 0 || o.mix > 0 || Math.hypot(streak.x, streak.y) > 0.25) {
      if (o.mix > 0) {
        if (this.coarse?.of !== scenery) { this.coarse?.grid.dispose(); this.coarse = { of: scenery, grid: new CoarseGrid(scenery, own.weight) }; }
        this.coarse.grid.render(renderer, a, scenery.materialTexture!);
        result.coarse = this.coarse.grid;
      }
      const v = this.lens.uniforms, limit = Math.min(1, 6 / Math.max(1e-6, Math.hypot(streak.x, streak.y)));
      this.lensTarget.setSize(cols, rows);
      v.tMask.value = f.mask; v.uBlur.value = o.blur; v.uSharp.value = o.sharp; v.uFocus.value = f.focus; v.uRange.value = f.range; v.uMix.value = o.mix;
      v.uStreak.value.set(streak.x * limit, streak.y * limit);
      if (result.coarse) { v.uParity.value.copy(result.coarse.parity); v.tCoarseGlyph.value = result.coarse.glyphs; }
      this.lens.render(renderer, this.lensTarget);
      result.lens = this.lensTarget.textures[0]!;
      result.place = this.lensTarget.textures[1]!;
    }
    return result;
  }

  dispose(): void {
    for (const p of [this.emission, this.spread, this.air, this.mirror, this.lens]) p.dispose();
    for (const t of [...this.glow, this.airTarget, this.mirrorTarget, this.lensTarget]) t.dispose();
    this.coarse?.grid.dispose();
  }
}
