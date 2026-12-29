/**
 * A falha de imagem de um personagem. As letras dele já foram escolhidas; aqui elas saem do lugar, célula por célula, como imagem mal recebida:
 *   faixas inteiras escorregam para o lado, e onde estavam fica o buraco;
 *   blocos aparecem onde não deviam;
 *   de um lado sobra uma cópia quente, do outro uma fria;
 *   umas letras viram outras, e a beira de umas faixas se arrasta.
 * Só mexe nas células feitas dos materiais dele: quem está na frente continua na frente, e o resto da grade passa intacto. Sem ninguém falhando, este
 * passo não roda, e a imagem é a de sempre.
 */
import { type Color, FloatType, NearestFilter, type Object3D, type Texture, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { glyphIndex } from '../atlas/glyph-atlas';
import { FullscreenPass } from './fullscreen';
import { ID_GLSL, MAX_MATERIALS } from './ids';

/** O que falha, e quanto. As forças vão de 0 a 1. */
export interface Tear {
  /** Quem falha. Os pés dele são a origem das faixas. */
  at: Object3D;
  /** Altura dele, em metros. */
  tall: number;
  /** Nomes dos materiais que falham sempre, e dos que só falham conforme `spread`. */
  first: readonly string[];
  rest: readonly string[];
  /** Quantas faixas saem do lugar. Em 0, nada acontece. */
  amount: number;
  /** Quanto a falha passa dos primeiros materiais para os outros. */
  spread: number;
  /** Quanto a beira das faixas se arrasta. */
  smear: number;
  /** Até onde uma faixa escorrega, em metros. */
  reach: number;
  /** Muda o sorteio inteiro: a falha troca de desenho, e não anda. */
  beat: number;
  warm: Color;
  cold: Color;
  /** As letras do erro, se forem outras: doze, e a nona é a que se arrasta na beira das faixas. */
  marks?: string;
}

/** As letras do erro. */
const NOISE = '#%&?!10x=/\\|', WORDS = MAX_MATERIALS / 32, SMEAR = 16;
const FRAGMENT = /* glsl */ `precision highp float;
precision highp int;
precision highp sampler2D;
layout(location = 0) out vec4 oGlyph;
layout(location = 1) out vec4 oInk;
${ID_GLSL}uniform sampler2D tGlyph, tInk;
uniform uint uFirst[${WORDS}], uRest[${WORDS}];
uniform ivec2 uSize, uFoot, uAround; // a grade, a célula dos pés, e até onde olhar em volta
uniform float uRow; // células por 10 cm de altura
uniform float uReach; // células
uniform float uAmount, uSpread, uSmear;
uniform int uBeat;
uniform int uNoise[${NOISE.length}];
uniform vec3 uWarm, uCold;

float wild(int x, int y, int z) {
  uint n = uint(x) * 1597334673u ^ uint(y) * 3812015801u ^ uint(z) * 2798796415u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; n *= 3266489917u; n ^= n >> 16;
  return float(n >> 8) / 16777215.0;
}
/** 0: não é dele. 1: falha às vezes. 2: falha sempre. */
int kindAt(ivec2 c) {
  if (any(lessThan(c, ivec2(0))) || any(greaterThanEqual(c, uSize))) return 0;
  vec4 g = texelFetch(tGlyph, c, 0);
  if (g.g == 0.0) return 0;
  int row = rowOf(g.ba);
  uint bit = 1u << uint(row & 31);
  if ((uFirst[row >> 5] & bit) != 0u) return 2;
  return (uRest[row >> 5] & bit) != 0u ? 1 : 0;
}
float noiseGlyph(ivec2 c) { return float(uNoise[int(wild(c.x, c.y, uBeat * 3 + 17) * ${NOISE.length}.0) % ${NOISE.length}]) / 255.0; }

void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec4 glyph = texelFetch(tGlyph, c, 0), ink = texelFetch(tInk, c, 0);
  oGlyph = glyph;
  oInk = ink;
  ivec2 near = c - uFoot;
  if (abs(near.x) > uAround.x || near.y < -uAround.x || near.y > uAround.y) return;
  int me = kindAt(c);
  // Na frente dele há outra pessoa: a falha passa por trás.
  float limit = me == 0 && glyph.g > 0.0 ? ink.a : 1e9;
  int y = near.y + 4096;
  int size = max(1, int(uRow * (0.5 + 1.9 * wild(uBeat / 2, 7, 1)) + 0.5)), band = y / size;
  // Quanto esta faixa saiu do lugar. A maioria sai pouco, e umas poucas vão longe.
  int slip = 0;
  if (wild(band, uBeat, 3) < uAmount) {
    float far = wild(band, uBeat, 4);
    slip = 1 + int(far * far * uReach);
    if (wild(band, uBeat, 5) < 0.5) slip = -slip;
  }
  bool whole = wild(band, uBeat, 6) < uSpread;
  #define FAILS(k) ((k) == 2 || ((k) == 1 && whole))
  // Um bloco que caiu no lugar errado: vem antes de tudo.
  ivec2 wide = ivec2(max(3, int(uRow * 4.0)), max(1, int(uRow * 1.2))), block = (near + 4096) / wide;
  float odd = wild(block.x, block.y, uBeat + 91);
  if (odd < uAmount * uAmount * 0.2) {
    ivec2 from = c - ivec2((wild(block.x, block.y, uBeat + 191) - 0.5) * 2.4 * uReach, (wild(block.x, block.y, uBeat + 291) - 0.5) * 5.0 * uRow);
    int k = kindAt(from);
    if (FAILS(k)) {
      vec4 there = texelFetch(tInk, from, 0);
      if (there.a < limit) {
        oGlyph = texelFetch(tGlyph, from, 0);
        float tone = dot(there.rgb, vec3(0.3, 0.55, 0.15));
        oInk = vec4(odd < uAmount * uAmount * 0.1 ? uWarm * (0.4 + tone) : there.rgb, there.a);
        return;
      }
    }
  }
  if (slip != 0) {
    ivec2 from = c - ivec2(slip, 0);
    int k = kindAt(from);
    if (FAILS(k)) {
      vec4 there = texelFetch(tInk, from, 0);
      if (there.a < limit) { oGlyph = texelFetch(tGlyph, from, 0); oInk = there; me = k; slip = 0; glyph = oGlyph; ink = there; c = from; }
    }
  }
  if (me > 0 && !(slip != 0 && FAILS(me))) {
    // A letra errada, no lugar certo: duas células de largura, para se ler como letra e não como chuvisco.
    if (FAILS(me) && wild(c.x / 2, c.y, uBeat + 37) < uAmount * 0.24) { oGlyph.r = noiseGlyph(c); oInk.rgb = uWarm * (0.45 + 0.7 * wild(c.x / 2, c.y, uBeat + 41)); }
    return;
  }
  // Aqui não há corpo: ou nunca houve, ou a faixa saiu. O que sobra dele é cor.
  bool left = me > 0;
  if (wild(band, uBeat, 8) < uAmount * 1.25) {
    int apart = 1 + int(wild(band, uBeat, 9) * (1.0 + 0.45 * uReach));
    for (int side = 0; side < 2; side++) {
      ivec2 from = c - ivec2(slip + (side == 0 ? -apart : apart), 0);
      int k = kindAt(from);
      if (!FAILS(k)) continue;
      vec4 there = texelFetch(tInk, from, 0);
      if (there.a >= limit) continue;
      oGlyph = texelFetch(tGlyph, from, 0);
      if (wild(c.x, c.y, uBeat + 53) < 0.4) oGlyph.r = noiseGlyph(c);
      oInk = vec4((side == 0 ? uWarm : uCold) * (0.52 + 0.9 * dot(there.rgb, vec3(0.3, 0.55, 0.15))), there.a);
      return;
    }
  }
  if (wild(band, uBeat, 10) < uSmear) {
    int way = wild(band, uBeat, 11) < 0.5 ? -1 : 1, last = int(mix(4.0, ${SMEAR}.0, wild(band, uBeat, 12)));
    for (int i = 1; i <= last; i++) {
      ivec2 from = c - ivec2(slip + way * i, 0);
      int k = kindAt(from);
      if (!FAILS(k)) continue;
      vec4 there = texelFetch(tInk, from, 0);
      if (there.a >= limit) break;
      oGlyph = vec4(float(uNoise[8]) / 255.0, texelFetch(tGlyph, from, 0).gba);
      oInk = vec4(mix(there.rgb, way > 0 ? uCold : uWarm, 0.5) * (1.0 - float(i) / float(last + 1)), there.a);
      return;
    }
  }
  if (left) { oGlyph = vec4(0.0); oInk = vec4(0.0); }
}`;

const right = new Vector3(), foot = new Vector3(), HOLD = new Vector3();

export class TearPass {
  private readonly pass = new FullscreenPass('ascii:tear', FRAGMENT, {
    tGlyph: { value: null as Texture | null }, tInk: { value: null as Texture | null },
    uFirst: { value: new Uint32Array(WORDS) }, uRest: { value: new Uint32Array(WORDS) },
    uSize: { value: new Vector2() }, uFoot: { value: new Vector2() }, uAround: { value: new Vector2() },
    uRow: { value: 1 }, uReach: { value: 1 }, uAmount: { value: 0 }, uSpread: { value: 0 }, uSmear: { value: 0 }, uBeat: { value: 0 },
    uNoise: { value: [...NOISE].map(glyphIndex) }, uWarm: { value: new Vector3() }, uCold: { value: new Vector3() },
  });
  readonly target = new WebGLRenderTarget(1, 1, { count: 2, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  private names: readonly (readonly string[])[] = [];
  private marks = NOISE;

  constructor() { this.target.textures[1]!.type = FloatType; }

  /** `origin`: onde começa a grade, em pixels de mundo. `idOf` dá o número de um material. */
  render(renderer: WebGLRenderer, tear: Tear, grid: { glyphs: Texture; ink: Texture; cols: number; rows: number; cellWidth: number; cellHeight: number; origin: { x: number; y: number }; ppu: number; right: Vector3; up: Vector3 }, idOf: (name: string) => number): void {
    const u = this.pass.uniforms, { cols, rows, cellWidth: w, cellHeight: h, origin, ppu, up } = grid, tilt = up.dot(HOLD.set(0, 1, 0));
    this.target.setSize(cols, rows);
    if (this.names[0] !== tear.first || this.names[1] !== tear.rest) {
      this.names = [tear.first, tear.rest];
      for (const [list, words] of [[tear.first, u.uFirst.value], [tear.rest, u.uRest.value]] as const) { words.fill(0); for (const name of list) { const id = idOf(name); words[id >> 5]! |= 1 << (id & 31); } }
    }
    right.copy(grid.right);
    const marks = tear.marks ?? NOISE;
    if (marks !== this.marks) { this.marks = marks; for (let i = 0; i < NOISE.length; i++) u.uNoise.value[i] = glyphIndex(marks[i % marks.length]!); }
    foot.setFromMatrixPosition(tear.at.matrixWorld);
    u.tGlyph.value = grid.glyphs;
    u.tInk.value = grid.ink;
    u.uSize.value.set(cols, rows);
    u.uFoot.value.set(Math.floor((foot.dot(right) * ppu - origin.x) / w), Math.floor((foot.dot(up) * ppu - origin.y) / h));
    u.uAround.value.set(Math.ceil(((tear.tall * 0.9 + 2.4 * tear.reach) * ppu) / w) + SMEAR, Math.ceil((tear.tall * 1.5 * ppu * tilt) / h));
    u.uRow.value = (0.1 * ppu * tilt) / h;
    u.uReach.value = (tear.reach * ppu) / w;
    u.uAmount.value = tear.amount;
    u.uSpread.value = tear.spread;
    u.uSmear.value = tear.smear;
    u.uBeat.value = tear.beat;
    u.uWarm.value.set(tear.warm.r, tear.warm.g, tear.warm.b);
    u.uCold.value.set(tear.cold.r, tear.cold.g, tear.cold.b);
    this.pass.render(renderer, this.target);
  }
  compile(renderer: WebGLRenderer): void { this.pass.compile(renderer); }
  dispose(): void { this.pass.dispose(); this.target.dispose(); }
}
