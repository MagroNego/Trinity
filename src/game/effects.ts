/** Tudo que brilha no combate. Cada efeito é feito uma vez, guardado e tocado de novo: durante a luta nada é criado. */
import { SPILL } from '../models/homunculos';
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DynamicDrawUsage, ExtrudeGeometry, Group, type Mesh, type Object3D, OctahedronGeometry, PointLight, Quaternion, RingGeometry, Shape, ShapeGeometry, SphereGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiEngine, type AsciiMaterialDef, LooseGlyphs, type LooseGlyphsOptions } from '../engine';
import type { Weapon } from '../models/cast';
import type { Lantern } from '../models/lantern';
import { rootBurst } from '../models/grove';
import { part } from '../models/lamps';
import { BLUE_MOON, crescent, MOONLIGHT, type Scythe } from '../models/scythe';
import { VALKYRIE } from '../models/valkyrie';
import { type Element, ELEMENTS } from './guardians';
import { ASH_MATERIALS, AshShow, GRAINS } from './ashfx';
import { Ink, INK_MATERIALS } from './ink';
import { spoil, SPOIL_MATERIALS } from '../models/spoils';
import { keepsake } from '../models/trinkets';
import { BOSS, type Crescent, type Drop, type Hazard, isFoe, type Moon, RIFT, SPELLS, type Stars, type Thrown, type Well } from './rules';

/** Perigo é vermelho, magia dele é azul-lua, gelo dela é ciano claro. Nenhuma das três se confunde com as outras. */
const DANGER = '#ff5b4a';
const flat = { contour: 0, crease: 0, hold: 0.5 } as const;
export const EFFECT_MATERIALS: Record<string, AsciiMaterialDef> = {
  // O herói atrás da valquíria: miolo cheio, no azul da capa dele, e a linha em volta bem mais clara.
  vulto: { glyphs: '8@&0', color: '#6690ff', ink: [0.6, 0.6], variety: 0, contour: 1.9, crease: 0, inner: 0, glow: 0.9 },
  // O que fica para trás na investida: contorno claro e miolo ralo.
  fantasma: { glyphs: '.:+*x', color: '#4a86ff', core: '#cfe2ff', ink: [0.35, 0.9], variety: 0.5, contour: 1.3, crease: 0, inner: 0, hold: 0.5, glow: 0.85 },
  rasgo: { glyphs: '*+x=8@', color: '#6f9bff', core: '#ffffff', ink: [0.75, 1], variety: 0.2, ...flat, glow: 2.4 },
  'rastro-lua': { glyphs: '*+x=~8', color: '#4f86ff', core: '#eaf2ff', ink: [0.6, 1], variety: 0.3, ...flat, glow: 1.7 },
  'rastro-gelo': { glyphs: '*+x=~8', color: '#48b4e6', core: '#effcff', ink: [0.55, 1], variety: 0.3, ...flat, glow: 1.5 },
  'magia-lua': { glyphs: '8@&*0', color: BLUE_MOON, core: '#f3f8ff', ink: [0.85, 1], variety: 0.15, contour: 0.6, crease: 0, glow: 2.2 },
  crescente: { glyphs: '8@&0', color: '#8fb6ff', core: '#f6faff', ink: [0.9, 1], variety: 0.1, contour: 0.5, crease: 0, glow: 2.6 },
  'fio-estrela': { glyphs: '.:+*', color: '#7fa9ff', core: '#eaf2ff', ink: [0.75, 1], variety: 0.2, ...flat, glow: 1.6 },
  'lua-cheia': { glyphs: '@#8&0Oo*', color: '#7ea6ff', core: '#f6faff', ink: [0.7, 1], variety: 0.4, contour: 0.8, crease: 0, glow: 1.3, pattern: { kind: 'cells', size: [0.55, 0.5], strength: 0.5, relief: 0.5, grain: 0.3, tint: '#4f74d6' } },
  // A luz que sai da lanterna e corre até a lâmina.
  fluxo: { glyphs: '*+x=8@', color: '#8fb8ff', core: '#ffffff', ink: [0.75, 1], variety: 0.25, ...flat, hold: 0.25, glow: 2.5 },
  // O eclipse: um disco que apaga o que está atrás, e a coroa em volta dele.
  'sol-negro': { glyphs: '.:', color: '#1b2350', ink: [0.25, 0.4], variety: 0.4, contour: 0, crease: 0, glow: 0.35 },
  coroa: { glyphs: '*+x=8@&', color: '#7ea6ff', core: '#ffffff', ink: [0.7, 1], variety: 0.4, ...flat, hold: 0.3, glow: 2.6 },
  fenda: { glyphs: '*+x=8@', color: BLUE_MOON, core: '#f3f8ff', ink: [0.75, 1], variety: 0.3, ...flat, glow: 2.2 },
  aviso: { glyphs: '+x*', color: DANGER, ink: [0.8, 1], variety: 0.2, ...flat, glow: 1 },
  'aviso-fundo': { glyphs: '.,', color: '#a83f38', ink: [0.5, 0.5], variety: 0, ...flat, glow: 0.4 },
  'alvo-fundo': { glyphs: '.,', color: '#4f74d6', ink: [0.5, 0.5], variety: 0, ...flat, glow: 0.4 },
  // O que os caídos deixam: moedas e centelhas, que voam para a lanterna.
  moeda: { glyphs: 'o8', color: '#f0b95a', core: '#fff1c4', ink: [0.8, 1], variety: 0, ...flat, glow: 1.9 },
  centelha: { glyphs: '+*', color: '#7fb0ff', core: '#f3f8ff', ink: [0.8, 1], variety: 0, ...flat, glow: 2 },
  'alvo-lua': { glyphs: '+x*', color: BLUE_MOON, core: '#dbe8ff', ink: [0.8, 1], variety: 0.2, ...flat, glow: 1.2 },
};

const wild = (n: number) => { const s = Math.sin(n * 71.3 + 5.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const ground = (g: BufferGeometry) => bare(g).rotateX(-Math.PI / 2);

/** `n` caminhos de `steps` pontos: `at(i, t)` diz onde o glifo i está em t (0 a 1) e a opacidade. A frente do efeito é +z. */
function paths(n: number, steps: number, at: (q: (k: number) => number, t: number, i: number) => readonly [x: number, y: number, z: number, light: number]): Float32Array {
  const out = new Float32Array(n * steps * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < steps; k++) out.set(at((j) => wild(i * 7.13 + j * 3.71 + n), k / (steps - 1), i), (i * steps + k) * 4);
  return out;
}

const once = (o: Omit<LooseGlyphsOptions, 'once' | 'paths' | 'steps'> & { at: Parameters<typeof paths>[2]; steps?: number }) => {
  const { at, steps = 12, ...rest } = o;
  return () => new LooseGlyphs({ glow: 1, tint: 0, plate: 0.25, full: 90, ...rest, steps, paths: paths(o.count, steps, at), once: true });
};
/** Freia no ar: anda quase tudo no começo. */
const out = (t: number, k = 3) => (1 - Math.exp(-k * t)) / (1 - Math.exp(-k));

const BLUE = ['#f3f8ff', '#a9ccff', '#6f9bff', '#4a86ff'], COLD = ['#f4fdff', '#bfeaff', '#6fd8ff'];
/** Sobe em volta do corpo, girando, e some acima da cabeça: o que ele bebeu ou comeu fazendo efeito. */
const rise = (colors: readonly string[], glyphs: string, count: number) => ({ pool: 2, make: once({ count, period: 1.25, steps: 22, glyphs, colors, size: [1.1, 1.8], at: (q, t) => { const late = (t - q(4) * 0.45) / 0.55, k = Math.min(1, Math.max(0, late)), a = q(1) * 6.28 + 3.4 * k, r = 0.72 + 0.3 * q(2) - 0.3 * k; return [Math.cos(a) * r, 0.1 + 0.5 * q(3) + 2.1 * k, Math.sin(a) * r, late <= 0 || late >= 1 ? 0 : Math.min(1, k * 6) * (1 - k ** 3)]; } }) });
/** Um fio que cai do gargalo, gota atrás de gota. */
const pour = (colors: readonly string[]) => ({ pool: 2, make: once({ count: 26, period: 0.55, steps: 20, glyphs: "o*'.:", colors, size: [0.8, 1.3], at: (q, t) => { const k = (t - q(4) * 0.6) / 0.4; return [(q(1) - 0.5) * 0.07, -0.62 * k * k, (q(2) - 0.5) * 0.07, k <= 0 || k >= 1 ? 0 : 1]; } }) });
const BURSTS = {
  'verte-lua': pour(BLUE), 'verte-ouro': pour(['#fff3c4', '#ffd98a', '#ffb648']), 'verte-cinza': pour(['#f4f6fb', '#c3cad8']), 'verte-corvo': pour(['#e4dcff', '#a894ff', '#6f58d8']),
  // Poções e comidas: a cura em ouro, a cinza que sobe, as penas do café, o calor do prato.
  sara: rise(['#fff3c4', '#ffd98a', '#ffb648', '#e8892a'], '++*x.', 110), cinzas: rise(['#f4f6fb', '#c3cad8', '#8f98ac'], ".:'o,", 96), penas: rise(['#e4dcff', '#a894ff', '#6f58d8'], "^v*'.", 96), sacia: rise(['#fff0d2', '#ffc890', '#f09a5a'], "o*'.:", 90),
  // Lascas para onde a lâmina ia, num leque: poucas e rápidas.
  corte: { pool: 8, make: once({ count: 20, period: 0.34, glyphs: "*+x'.", colors: BLUE, size: [0.7, 1.15], turn: 0.6, at: (q, t) => { const a = (q(1) - 0.5) * 1.7, far = (0.5 + 1.7 * q(2)) * out(t); return [Math.sin(a) * far, (q(3) - 0.3) * 0.9 * out(t) - 0.6 * t * t, Math.cos(a) * far, 1 - t ** 3]; } }) },
  forte: { pool: 5, make: once({ count: 46, period: 0.55, glyphs: "*+x8o'.", colors: BLUE, size: [0.8, 1.4], turn: 0.8, at: (q, t) => { const a = (q(1) - 0.5) * 3.6, far = (0.7 + 2.5 * q(2) ** 1.5) * out(t, 4); return [Math.sin(a) * far, (0.2 + 1.5 * q(3)) * out(t, 4) - 2.2 * t * t, Math.cos(a) * far, 1 - t ** 3]; } }) },
  // Quem cai vira estrela e sobe.
  alma: { pool: 8, make: once({ count: 20, period: 1.5, steps: 16, glyphs: "*+.'", colors: BLUE, size: [0.7, 1.1], at: (q, t) => { const a = q(1) * 6.28, r = 0.15 + 0.5 * q(2), late = Math.max(0, (t - q(4) * 0.4) / 0.6); return [Math.cos(a) * r + 0.12 * Math.sin(t * 7 + q(3) * 6), 0.15 + q(3) * 0.4 + 2.2 * late, Math.sin(a) * r, late <= 0 ? 0 : Math.min(1, late * 5) * (1 - late ** 2) * 0.95]; } }) },
  // Água que salta do pé e cai de volta.
  respingo: { pool: 12, make: once({ count: 11, period: 0.52, glyphs: ".:o'*", colors: ['#f0fffb', '#b9e9de', '#86cfc4'], glow: 0.5, tint: 0.5, size: [0.6, 1], at: (q, t) => { const a = q(1) * 6.28, far = 0.16 + (0.14 + 0.36 * q(2)) * t, up = (0.55 + 0.75 * q(3)) * t - 1.5 * t * t; return [Math.cos(a) * far, Math.max(0, up), Math.sin(a) * far, up < 0 ? 0 : 0.95]; } }) },
  // A água que o mareante e o leviatã chamam: uma coluna que rompe o chão, abre em cima e cai em volta.
  jorro: { pool: 4, make: once({ count: 150, period: 1.25, steps: 20, glyphs: ".:oO*'", colors: ['#f0fffb', '#b9e9de', '#6fc7cf', '#3f8fa8'], glow: 0.65, tint: 0.4, size: [0.9, 1.7], at: (q, t) => { const a = q(1) * 6.28, late = Math.max(0, t - 0.16 * q(4)), up = 3.4 * (0.35 + 0.65 * q(3)) * Math.sin(Math.min(1, late * 1.5) * Math.PI) ** 0.8, far = (0.12 + 0.85 * q(2) ** 0.7) * (0.45 + 1.1 * late * late * 2.2); return [Math.cos(a) * far, Math.max(0, up), Math.sin(a) * far, late <= 0 ? 0 : Math.min(1, late * 12) * (1 - t ** 3)]; } }) },
  // O jato do leviatã: água sob pressão, num fio que se abre no fim. Um punhado a cada décimo de segundo.
  jato: { pool: 9, make: once({ count: 120, period: 0.6, steps: 12, glyphs: "oO*:.'", colors: ['#ffffff', '#cdf3ee', '#7fd0d6', '#3f8fa8'], size: [0.9, 1.9], full: 80, glow: 0.8, at: (q, t) => { const far = 0.1 + (2.2 + 8.2 * q(2)) * out(t, 1.8), a = (q(1) - 0.5) * (0.12 + 0.02 * far); return [Math.sin(a) * far, (q(3) - 0.5) * (0.12 + 0.05 * far) - 0.16 * far + 0.02 * far * far * 0.4, Math.cos(a) * far, Math.min(1, t * 9) * (1 - t ** 3)]; } }) },
  // O erro: um estouro de letras vermelhas que não voa, troca de lugar. E a linha que a estaca varre.
  falha: { pool: 8, make: once({ count: 46, period: 0.42, steps: 9, glyphs: '#%&?!10x', colors: ['#ff2f45', '#ff6a5c', '#ffd0c4', '#8e1a30'], size: [0.8, 1.5], glow: 1, plate: 0.6, at: (q, t) => { const beat = Math.floor(t * 5), a = q(1 + beat) * 6.28, r = (0.12 + 0.62 * q(8 + beat)) * (0.7 + 0.5 * t); return [Math.cos(a) * r, 0.1 + 2.3 * q(14 + beat), Math.sin(a) * r * 0.6, t > 0.1 + 0.9 * q(3) ? 0 : 1]; } }) },
  // O rito que começa: números de carta e estrelas sobem em volta dele, em espiral, trocando de letra. Metade é ouro, metade é o vermelho dos obscuros.
  rito: { pool: 8, make: once({ count: 44, period: 0.95, steps: 14, glyphs: 'XIV*+oVI', colors: ['#ffc247', '#fff0bd', '#ff2f45', '#a9c0ff'], size: [0.8, 1.6], glow: 1.1, tint: 0.3, plate: 0.4, at: (q, t) => { const late = 0.35 * q(1), k = Math.min(1, Math.max(0, (t - late) / 0.62)), a = q(2) * 6.28 + 3.4 * k * (q(3) < 0.5 ? 1 : -1), r = 1.15 - 0.55 * k * q(4); return [Math.cos(a) * r, 0.1 + 2.5 * k * (0.5 + 0.5 * q(5)), Math.sin(a) * r, k <= 0 || k >= 1 ? 0 : Math.min(1, k * 6) * (1 - k ** 3)]; } }) },
  // O que sai de um homúnculo: luz de estrela. Jorra para o lado do golpe, cai e fica no chão até sumir.
  vaza: { pool: 12, make: once({ count: 40, period: 0.85, steps: 16, glyphs: "oO8*%:.'", colors: [...SPILL], size: [0.75, 1.6], turn: 0.6, glow: 0.5, tint: 0.5, plate: 0.5, at: (q, t) => { const a = (q(1) - 0.5) * 2.2, far = (0.2 + 1.7 * q(2) ** 1.4) * out(Math.min(1, t * 1.7), 2), y = 0.4 + (1.2 + 2.6 * q(3)) * t - 6.4 * t * t; return [Math.sin(a) * far, Math.max(-0.85, y), Math.cos(a) * far, t < 0.62 ? 1 : 1 - (t - 0.62) / 0.38]; } }) },
  risco: { pool: 9, make: once({ count: 120, period: 0.24, steps: 5, glyphs: '#=%x!10', colors: ['#ff2f45', '#ff8a78', '#ffe0d8', '#c01c34'], size: [0.8, 1.35], full: 80, glow: 1, plate: 0.5, at: (q, t) => [(q(1) - 0.5) * 0.34, (q(2) - 0.5) * 0.16, 0.5 + 9.6 * q(3), t < 0.75 ? 1 : 0] }) },
  poeira: { pool: 8, make: once({ count: 22, period: 0.7, glyphs: ".,:o'", colors: ['#8f93a6', '#6f7488', '#b3b7c6'], glow: 0.55, tint: 0.4, size: [0.8, 1.2], at: (q, t) => { const a = q(1) * 6.28, far = 0.3 + (0.5 + 0.9 * q(2)) * out(t); return [Math.cos(a) * far, 0.08 + 0.45 * q(3) * out(t, 2), Math.sin(a) * far, (1 - t) * 0.8]; } }) },
  estilhaco: { pool: 14, make: once({ count: 18, period: 0.6, glyphs: "*+x'.", colors: COLD, size: [0.8, 1.3], turn: 0.9, at: (q, t) => { const a = q(1) * 6.28, far = 0.2 + (0.4 + 1.1 * q(2)) * out(t, 2); return [Math.cos(a) * far, 0.3 + (1.3 + 1.6 * q(3)) * t * 1.6 - 3.4 * t * t, Math.sin(a) * far, 1 - t ** 3]; } }) },
  // Fica no caminho da investida, soltando-se conforme ele passa.
  investida: { pool: 3, make: once({ count: 42, period: 0.62, steps: 16, glyphs: "*+x'.", colors: BLUE, size: [0.7, 1.15], at: (q, t) => { const along = q(1), late = (t * 0.62 - along * 0.2) / 0.4; return [(q(2) - 0.5) * 0.7, 0.2 + 1.35 * q(3) + 0.18 * Math.max(0, late), along * 3.5 - 0.5 * Math.max(0, late), late < 0 ? 0 : late > 1 ? 0 : 1 - late * late]; } }) },
  // As estrelas voltam para ele no fim dela.
  chegada: { pool: 3, make: once({ count: 18, period: 0.3, glyphs: "*+x'.", colors: BLUE, size: [0.6, 1], at: (q, t) => { const a = q(1) * 6.28, r = 0.25 + (0.35 + 0.6 * q(2)) * (1 - out(t, 2)); return [Math.cos(a) * r, 0.25 + 1.4 * q(3), Math.sin(a) * r, Math.min(1, t * 6) * (1 - t ** 3) * 0.9]; } }) },
  // Sopro de estrelas da barra da capa, do penacho e da lâmina.
  brilho: { pool: 16, make: once({ count: 3, period: 0.95, glyphs: "*+.'", colors: ['#d6e6ff', '#7fb0ff', '#4a86ff'], size: [0.55, 0.9], full: 60, at: (q, t) => [(q(1) - 0.5) * 0.32 + 0.1 * Math.sin(t * 5 + q(2) * 6), (q(3) - 0.4) * 0.2 + 0.42 * t, (q(4) - 0.5) * 0.32, Math.min(1, t * 8) * (1 - t) * 0.95] }) },
  // O canto do druida: uma roda de folhas claras que se abre pelo chão e sobe; a mesma folha, em pouca quantidade, sobe de quem ouviu.
  // A ordem do porta-estandarte: um círculo de brasa que corre pelo chão, e uma faísca em volta de cada um que a ouviu.
  ordem: { pool: 2, make: once({ count: 110, period: 1.1, steps: 18, glyphs: "=+x'.", colors: ['#fff0c0', '#ffb65c', '#e0563a', '#8e2f2a'], size: [0.8, 1.6], at: (q, t) => { const a = q(1) * 6.28, far = 0.5 + (7.4 + 1.2 * q(2)) * out(t, 2); return [Math.cos(a) * far, 0.08 + 0.7 * q(3) * t * (1 - t) * 3, Math.sin(a) * far, Math.min(1, t * 9) * (1 - t ** 2)]; } }) },
  brio: { pool: 6, make: once({ count: 20, period: 0.9, steps: 14, glyphs: "+x'=", colors: ['#fff0c0', '#ffb65c', '#e0563a'], size: [0.8, 1.3], at: (q, t) => { const late = (t - q(4) * 0.4) / 0.6, k = Math.min(1, Math.max(0, late)), a = q(1) * 6.28 + 1.4 * k, r = 0.5 + 0.3 * q(2); return [Math.cos(a) * r, 0.2 + (1 + 1.5 * q(3)) * k, Math.sin(a) * r, late <= 0 || late >= 1 ? 0 : 1 - k ** 2]; } }) },
  // O jato da mula: vapor grosso, que abre e sobe.
  vapor: { pool: 9, make: once({ count: 90, period: 0.72, steps: 13, glyphs: '.oO0~o', colors: ['#fff6ea', '#e9dccb', '#c9bdb4', '#8f8a90'], size: [1, 3], turn: 0.5, full: 70, glow: 0.7, at: (q, t) => { const far = 0.1 + (0.8 + 3.7 * q(2)) * out(t, 1.7), a = (q(1) - 0.5) * 0.86; return [Math.sin(a) * far, (q(3) - 0.4) * (0.16 + 0.24 * far) + 0.55 * t * t, Math.cos(a) * far, Math.min(1, t * 9) * (1 - t ** 2)]; } }) },
  canto: { pool: 2, make: once({ count: 120, period: 1.5, steps: 20, glyphs: "*%o+'.", colors: ['#f2ffd6', '#c6f08f', '#8fdc6a', '#5f9a48'], size: [0.8, 1.5], turn: 0.6, at: (q, t) => { const a = q(1) * 6.28 + 1.5 * t, far = 0.6 + (2.5 + 6.5 * q(2)) * out(t, 2.4); return [Math.cos(a) * far, 0.12 + 1.5 * q(3) * t * (2 - t), Math.sin(a) * far, Math.min(1, t * 9) * (1 - t ** 2)]; } }) },
  viceja: { pool: 6, make: once({ count: 22, period: 1.1, steps: 14, glyphs: "*%+'", colors: ['#f2ffd6', '#b9ee84', '#8fdc6a'], size: [0.8, 1.4], turn: 0.5, at: (q, t) => { const late = (t - q(4) * 0.4) / 0.6, k = Math.min(1, Math.max(0, late)), a = q(1) * 6.28 + 2.2 * k, r = 0.55 + 0.35 * q(2); return [Math.cos(a) * r, 0.2 + (1.2 + 1.6 * q(3)) * k, Math.sin(a) * r, late <= 0 || late >= 1 ? 0 : 1 - k ** 2]; } }) },
  // A árvore murcha: as folhas que o canto segurava caem todas de uma vez.
  desfolha: { pool: 5, make: once({ count: 70, period: 2.1, steps: 22, glyphs: "*%o'.", colors: ['#ffc27a', '#c4622e', '#8a5a3a', '#5e4636'], size: [0.8, 1.5], turn: 0.9, at: (q, t) => { const a = q(1) * 6.28, r = (0.3 + 1.1 * q(2)) * (0.6 + 0.8 * out(t)); return [Math.cos(a) * r + 0.25 * Math.sin(t * 7 + q(5) * 6), 3.9 - 0.8 * q(3) - 3.8 * Math.max(0, t - 0.25 * q(4)) ** 1.2, Math.sin(a) * r + 0.2 * Math.cos(t * 6 + q(4) * 6), Math.min(1, t * 10) * (1 - Math.max(0, t - 0.75) * 4)]; } }) },
  // O que a chama da lanterna solta o tempo todo: fagulhas que sobem em caracol, e um clarão de estrela que abre e fecha ao lado dela.
  fagulha: { pool: 18, make: once({ count: 4, period: 1.7, steps: 20, glyphs: "*+x'.", colors: ['#f3f8ff', '#a9ccff', '#6f9bff', '#3f7dff'], size: [0.7, 1.25], full: 60, at: (q, t) => { const late = (t - q(4) * 0.3) / 0.7, k = Math.min(1, Math.max(0, late)), a = q(1) * 6.28 + (q(5) > 0.5 ? 5 : -5) * k, r = 0.05 + 0.17 * q(2) * Math.sin(k * 2.6); return [Math.cos(a) * r, 0.12 + (0.55 + 0.95 * q(3)) * k ** 0.85, Math.sin(a) * r, k <= 0 || k >= 1 ? 0 : Math.min(1, k * 9) * (1 - k ** 2)]; } }) },
  cintila: { pool: 5, make: once({ count: 1, period: 0.5, steps: 12, glyphs: '*+', colors: ['#ffffff', '#dbe8ff'], size: [1.7, 2.5], turn: 0.4, full: 40, plate: 0, at: (q, t) => { const a = q(1) * 6.28; return [Math.cos(a) * (0.1 + 0.12 * q(2)), 0.02 + 0.34 * q(3), Math.sin(a) * (0.1 + 0.12 * q(2)), Math.sin(Math.PI * t) ** 1.5]; } }) },
  // O sopro do dragão: pó de adamantita, que sai num jato e se abre. Um punhado a cada décimo de segundo.
  sopro: { pool: 9, make: once({ count: 110, period: 0.62, steps: 12, glyphs: "xX8*+.'", colors: ['#effffa', '#9df5dd', '#46dcbc', '#2a8f86'], size: [0.9, 2.2], turn: 0.6, full: 80, at: (q, t) => { const far = 0.1 + (1.2 + 7.6 * q(2)) * out(t, 1.7), a = (q(1) - 0.5) * 0.74; return [Math.sin(a) * far, (q(3) - 0.62) * (0.2 + 0.19 * far) + 0.1 * Math.sin(t * 9 + q(4) * 6), Math.cos(a) * far, Math.min(1, t * 9) * (1 - t ** 3)]; } }) },
  // Um cristal que se parte: lascas para todo lado, que caem e quicam.
  cristal: { pool: 4, make: once({ count: 90, period: 1.15, steps: 20, glyphs: "xX8*+'", colors: ['#ffffff', '#c9fff0', '#46dcbc', '#2a8f86'], size: [0.8, 1.7], turn: 1.2, full: 90, at: (q, t) => { const a = q(1) * 6.28, far = (0.4 + 2.6 * q(2)) * out(t, 3); return [Math.cos(a) * far, (0.6 + 1.9 * q(3)) * out(t, 5) - 4.6 * t * t, Math.sin(a) * far, 1 - t ** 3]; } }) },
  // A mão firme do chute: uma estrela de ouro que corre no fio da lâmina enquanto ela dura.
  firme: { pool: 8, make: once({ count: 2, period: 0.55, steps: 12, glyphs: '*+x', colors: ['#fffaf0', '#ffe3a0', '#f0b450'], size: [1.1, 2], turn: 0.5, full: 40, plate: 0, at: (q, t) => { const a = q(1) * 6.28; return [Math.cos(a) * 0.09 * q(2), 0.06 * q(3) + 0.16 * t, Math.sin(a) * 0.09 * q(2), Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.7]; } }) },
  ferida: { pool: 2, make: once({ count: 16, period: 0.42, glyphs: '*+x.', colors: ['#ff8a74', '#d8483c', '#8f2f2a'], size: [0.7, 1.1], at: (q, t) => { const a = (q(1) - 0.5) * 2.2, far = (0.3 + 1.1 * q(2)) * out(t); return [Math.sin(a) * far, (q(3) - 0.2) * 0.9 * out(t) - 0.9 * t * t, Math.cos(a) * far, 1 - t ** 3]; } }) },
  // Lascas que a ponta da lâmina solta no meio do golpe: seguem um pouco o arco e caem.
  lasca: { pool: 18, make: once({ count: 5, period: 0.42, steps: 9, glyphs: "*+x'.", colors: BLUE, size: [0.7, 1.25], turn: 0.6, full: 60, at: (q, t) => { const far = (0.25 + 0.9 * q(2)) * out(t); return [(q(1) - 0.5) * 0.5 * out(t), (q(3) - 0.35) * 0.45 * out(t) - 0.7 * t * t, far, 1 - t ** 2]; } }) },
  // Rastro da crescente: fica no ar, em linha, e some.
  cauda: { pool: 26, make: once({ count: 9, period: 0.5, steps: 9, glyphs: "*+.'", colors: BLUE, size: [0.7, 1.2], full: 60, at: (q, t) => [(q(1) - 0.5) * 2.1, (q(2) - 0.4) * 0.35 + 0.25 * t, -0.5 * q(3) * t, (1 - t) * 0.95] }) },
  // Estrelas que se fecham nele quando a esquiva é exata.
  esquiva: { pool: 2, make: once({ count: 44, period: 0.55, steps: 14, glyphs: "*+x8o'.", colors: BLUE, size: [0.8, 1.4], turn: 0.5, at: (q, t) => { const a = q(1) * 6.28 + t * 1.8, r = 0.35 + (1.4 + 1.2 * q(2)) * out(t, 4); return [Math.cos(a) * r, 0.2 + 1.5 * q(3), Math.sin(a) * r, 1 - t ** 2]; } }) },
  // Aço contra aço: faíscas claras que saltam do ponto do choque, quase todas de volta para quem bateu.
  faisca: { pool: 3, make: once({ count: 40, period: 0.42, glyphs: "*+x'.", colors: ['#ffffff', '#ffe9bd', '#ffd48a', '#a9ccff'], size: [0.7, 1.35], turn: 0.7, at: (q, t) => { const a = (q(1) - 0.5) * 3.8, far = (0.25 + 2.1 * q(2) ** 1.6) * out(t, 4.5); return [Math.sin(a) * far, (q(3) - 0.25) * 1.7 * out(t, 4) - 1.5 * t * t, Math.cos(a) * far, 1 - t ** 3]; } }) },
  // O Ashband. Grão escuro e brasa, sempre com o fundo apagado atrás: areia de sombra, e não fumaça clara.
  'cinza-tiro': { pool: 12, make: once({ count: 34, period: 0.3, steps: 10, glyphs: "*%:.x'", colors: [...GRAINS], size: [0.8, 1.5], full: 60, glow: 1, plate: 0.6, at: (q, t) => { const head = 7.4 * out(t, 1.6), lag = 2.1 * q(1) ** 1.4 * (0.3 + t), far = Math.max(0.1, head - lag); return [(q(2) - 0.5) * (0.1 + 0.32 * q(1)), (q(3) - 0.5) * (0.1 + 0.3 * q(1)) - 0.25 * t, far, (1 - t ** 3) * (1 - 0.6 * q(1))]; } }) },
  'cinza-tirao': { pool: 3, make: once({ count: 120, period: 0.46, steps: 14, glyphs: '*%8x:.', colors: [...GRAINS], size: [0.9, 2], turn: 0.6, full: 60, glow: 1.1, plate: 0.65, at: (q, t) => { const head = 8 * out(t, 2.2), lag = 3.4 * q(1) ** 1.3 * (0.25 + t), a = q(2) * 6.28, r = (0.08 + 0.55 * q(3)) * (0.35 + 1.2 * t); return [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 0.2 * t, Math.max(0.1, head - lag), (1 - t ** 2) * (1 - 0.5 * q(1))]; } }) },
  'cinza-cauda': { pool: 26, make: once({ count: 16, period: 0.5, steps: 10, glyphs: "%:.*'", colors: [...GRAINS], size: [0.7, 1.4], full: 60, glow: 0.8, plate: 0.55, at: (q, t) => [(q(1) - 0.5) * (0.24 + 0.5 * t), (q(2) - 0.5) * (0.24 + 0.4 * t) - 0.5 * t * t, -0.9 * q(3) * (0.3 + t), 1 - t] }) },
  'cinza-cai': { pool: 3, make: once({ count: 130, period: 0.8, steps: 16, glyphs: '%:.,*x', colors: [...GRAINS], size: [0.8, 1.7], turn: 0.5, glow: 0.8, plate: 0.6, at: (q, t) => { const a = q(1) * 6.28, far = (0.3 + 2.5 * q(2) ** 0.7) * out(t, 4), hop = (0.5 + 1.1 * q(3)) * 4 * t * (1 - t); return [Math.cos(a) * far, 0.08 + Math.max(0, hop), Math.sin(a) * far, 1 - t ** 3]; } }) },
  'cinza-sobe': { pool: 4, make: once({ count: 110, period: 0.95, steps: 18, glyphs: "*+x%:'", colors: GRAINS.map((c, i) => (i % 2 ? c : '#ff5a24')), size: [0.8, 1.6], turn: 0.5, glow: 1, plate: 0.45, at: (q, t) => { const a = q(1) * 6.28 + 1.6 * t, r = 0.2 + 1.35 * q(2), late = Math.max(0, (t - 0.25 * q(4)) / (1 - 0.25 * q(4))); return [Math.cos(a) * r, 0.05 + (0.6 + 1.9 * q(3)) * out(late, 3), Math.sin(a) * r, late <= 0 ? 0 : 1 - late ** 2]; } }) },
  'cinza-junta': { pool: 2, make: once({ count: 90, period: 0.34, steps: 14, glyphs: '%:.*x', colors: [...GRAINS], size: [0.8, 1.5], glow: 0.9, plate: 0.55, at: (q, t) => { const a = q(1) * 6.28 + 2.4 * t, r = (1.4 + 1.5 * q(2)) * (1 - t) ** 1.3 + 0.15; return [Math.cos(a) * r, 0.2 + 1.5 * q(3), Math.sin(a) * r, Math.min(1, t * 4)]; } }) },
  // A explosão: a areia sai em cúpula, e a brasa vai mais longe e demora mais a apagar.
  'cinza-explode': { pool: 5, make: once({ count: 330, period: 1.15, steps: 22, glyphs: '%8:.*x+,', colors: [...GRAINS], size: [0.9, 2.3], turn: 0.7, glow: 1, plate: 0.6, at: (q, t) => { const a = q(1) * 6.28, up = q(2), far = (0.6 + 3.6 * (1 - 0.55 * up)) * (0.55 + 0.45 * q(3)) * out(t, 5.5), y = (0.3 + 3.3 * up) * out(t, 4.5) - 2.3 * t * t * (0.5 + up); return [Math.cos(a) * far, Math.max(0.05, y), Math.sin(a) * far, (1 - t ** 1.6) * (0.55 + 0.45 * q(4))]; } }) },
  // Os dedos: uma estrela branca de brasa que abre e fecha num piscar.
  estalo: { pool: 2, make: once({ count: 26, period: 0.2, steps: 8, glyphs: '*+x', colors: ['#ffffff', '#ffe6b0', '#ffb15e', '#ff5a24'], size: [1.1, 2.6], turn: 0.4, full: 40, glow: 1.6, plate: 0.2, at: (q, t) => { const arm = Math.floor(q(1) * 4) * 1.5708 + 0.785, far = (0.05 + 0.85 * q(2)) * out(t, 5); return [Math.cos(arm) * far * 0.71, Math.sin(arm) * far, -Math.cos(arm) * far * 0.71, 1 - t]; } }) },
  'cinza-bate': { pool: 8, make: once({ count: 34, period: 0.42, glyphs: "*x%:.'", colors: [...GRAINS], size: [0.8, 1.5], turn: 0.7, glow: 1, plate: 0.5, at: (q, t) => { const a = (q(1) - 0.5) * 2.4, far = (0.4 + 1.9 * q(2)) * out(t, 4); return [Math.sin(a) * far, (q(3) - 0.35) * 1.2 * t - 0.5 * t * t, Math.cos(a) * far, 1 - t]; } }) },
  // O caminho da esquiva: a areia que ficou no lugar do corpo e escorre.
  'cinza-rastro': { pool: 3, make: once({ count: 120, period: 0.75, steps: 16, glyphs: '%:.,*', colors: [...GRAINS], size: [0.8, 1.7], glow: 0.8, plate: 0.6, at: (q, t) => { const along = q(1), late = Math.min(1, Math.max(0, (t * 0.75 - along * 0.28) / 0.42)); return [(q(2) - 0.5) * (0.6 + 0.5 * late), Math.max(0.04, 0.1 + 1.5 * q(3) - 1.3 * late * late), 5.4 * along, late <= 0 || late >= 1 ? 0 : 1 - late ** 2]; } }) },
  // Coluna de luz onde a lua bate.
  pilar: { pool: 1, make: once({ count: 170, period: 1.15, steps: 16, glyphs: "*+x8o'.", colors: BLUE, size: [0.8, 1.5], at: (q, t) => { const a = q(1) * 6.28 + t * 2.2, r = (0.25 + 1.5 * q(2) ** 1.6) * (1 + 0.5 * t), late = Math.max(0, t - 0.25 * q(4)); return [Math.cos(a) * r, 7.5 * out(late, 2.2) * (0.25 + 0.75 * q(3)), Math.sin(a) * r, late <= 0 ? 0 : Math.min(1, late * 14) * (1 - t ** 2)]; } }) },
  luar: { pool: 2, make: once({ count: 150, period: 1.25, steps: 18, glyphs: "*+x8o'.", colors: BLUE, size: [0.8, 1.5], turn: 0.7, at: (q, t) => { const a = q(1) * 6.28, far = 0.5 + (1.2 + 4.6 * q(2)) * out(t, 4); return [Math.cos(a) * far, 0.3 + (1 + 3.4 * q(3)) * out(t, 4) - 3 * t * t, Math.sin(a) * far, 1 - t ** 3]; } }) },
  // A lanterna se abre: a luz salta dela antes de correr para a foice.
  derrama: { pool: 3, make: once({ count: 16, period: 0.34, glyphs: "*+x'.", colors: BLUE, size: [0.7, 1.2], full: 60, at: (q, t) => { const a = q(1) * 6.28, far = (0.12 + 0.55 * q(2)) * out(t); return [Math.cos(a) * far, (q(3) - 0.4) * 0.7 * out(t), Math.sin(a) * far, 1 - t ** 2]; } }) },
  // Tudo em volta do eclipse cai para dentro dele, em espiral.
  sorve: { pool: 2, make: once({ count: 130, period: 1.25, steps: 22, glyphs: "*+x8o'.", colors: BLUE, size: [0.7, 1.35], at: (q, t) => { const late = (t - q(4) * 0.62) / 0.38, k = Math.min(1, Math.max(0, late)), a = q(1) * 6.28 + 2.6 * k * k, r = (2.4 + 2.2 * q(2)) * (1 - k ** 1.7) + 0.3; return [Math.cos(a) * r, 0.15 + (0.5 + 1.5 * q(3)) * k, Math.sin(a) * r, late <= 0 || late >= 1 ? 0 : Math.min(1, k * 5)]; } }) },
  // Estrelas que sobem da fenda, uma atrás da outra.
  racha: { pool: 2, make: once({ count: 90, period: 0.75, steps: 16, glyphs: "*+x8o'.", colors: BLUE, size: [0.8, 1.5], turn: 0.5, at: (q, t) => { const along = q(1), late = (t * 0.75 - along * 0.28) / 0.45; return [(q(2) - 0.5) * (0.5 + 1.1 * Math.max(0, late)), 0.08 + (0.7 + 2 * q(3) ** 2) * out(Math.min(1, Math.max(0, late)), 3) - 0.8 * Math.max(0, late) ** 2, along * 7.6, late < 0 || late > 1 ? 0 : 1 - late ** 3]; } }) },
  // Subida do gelo quando ela pousa ou se enfurece.
  nevasca: { pool: 2, make: once({ count: 90, period: 1.3, steps: 18, glyphs: "*+x'.", colors: COLD, size: [0.7, 1.2], at: (q, t) => { const a = q(1) * 6.28 + t * 1.6, far = 0.9 + (0.6 + 3.6 * q(2)) * out(t, 3); return [Math.cos(a) * far, 0.1 + 2.4 * q(3) * out(t, 2), Math.sin(a) * far, 1 - t ** 2]; } }) },
} as const;
export type Burst = keyof typeof BURSTS;

/** Rastro da lâmina: uma faixa entre o pé e a ponta dela nos últimos instantes, que afina até a ponta. */
class Trail {
  readonly mesh: Mesh;
  private readonly spots: { heel: Vector3; tip: Vector3; age: number }[] = [];
  private static readonly STEPS = 40;
  private readonly array = new Float32Array(Trail.STEPS * 2 * 3);
  constructor(private readonly weapon: Weapon, material: string, private readonly keep: number, private readonly wide: number) {
    const g = new BufferGeometry(), index: number[] = [];
    for (let i = 0; i + 1 < Trail.STEPS; i++) { const a = i * 2; index.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); }
    g.setAttribute('position', new BufferAttribute(this.array, 3).setUsage(DynamicDrawUsage));
    // Virada para cima: a luz própria manda, e o miolo claro aparece.
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.array.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(index);
    this.mesh = part(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  update(dt: number, cutting: boolean): void {
    for (const s of this.spots) s.age += dt;
    while (this.spots.length && this.spots.at(-1)!.age > this.keep) this.spots.pop();
    if (cutting) {
      this.weapon.object.updateWorldMatrix(true, false);
      this.spots.unshift({ heel: this.weapon.object.localToWorld(this.weapon.heel.clone()), tip: this.weapon.object.localToWorld(this.weapon.tip.clone()), age: 0 });
    }
    const n = this.spots.length;
    this.mesh.visible = n > 1;
    if (n < 2) return;
    const at = (key: 'heel' | 'tip', u: number, v: Vector3) => {
      // Curva pelos pontos guardados: entre um quadro e outro a lâmina gira muito.
      const i = Math.min(n - 2, Math.floor(u)), f = u - i, p = (k: number) => this.spots[Math.min(n - 1, Math.max(0, k))]![key], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
      return v.set(...(['x', 'y', 'z'] as const).map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)) as [number, number, number]);
    };
    for (let i = 0; i < Trail.STEPS; i++) {
      const u = (i / (Trail.STEPS - 1)) * (n - 1), age = i / (Trail.STEPS - 1);
      at('heel', u, A);
      at('tip', u, B);
      A.lerp(B, 1 - this.wide * (1 - age) ** 0.8);
      A.toArray(this.array, i * 6);
      B.toArray(this.array, i * 6 + 3);
    }
    this.mesh.geometry.getAttribute('position').needsUpdate = true;
  }
  clear(): void { this.spots.length = 0; this.mesh.visible = false; }
}
/**
 * Dois fios de luz trançados, da lanterna ao cabo e do cabo à ponta da lâmina. As pontas se mexem com ele: o caminho é refeito
 * a cada quadro. `head` é até onde a luz já chegou, e `tail`, de onde ela já saiu, de 0 a 1.
 */
class Pour {
  readonly mesh: Mesh;
  private static readonly STEPS = 44;
  private readonly array = new Float32Array(Pour.STEPS * 4 * 3);
  private readonly path = Array.from({ length: 5 }, () => new Vector3());
  /** O lugar da câmera, para os fios ficarem sempre de frente para ela. */
  private readonly across = new Vector3();
  constructor() {
    const g = new BufferGeometry(), index: number[] = [];
    for (let s = 0; s < 2; s++) for (let i = 0; i + 1 < Pour.STEPS; i++) { const a = (s * Pour.STEPS + i) * 2; index.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); }
    g.setAttribute('position', new BufferAttribute(this.array, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.array.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(index);
    this.mesh = part(g, 'fluxo');
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  update(from: Vector3, blade: Scythe, view: Vector3, head: number, tail: number, time: number): void {
    this.mesh.visible = head > tail + 0.01;
    if (!this.mesh.visible) return;
    const [p0, p1, p2, p3, p4] = this.path as [Vector3, Vector3, Vector3, Vector3, Vector3], w = blade.object;
    w.updateWorldMatrix(true, false);
    p0.copy(from);
    w.localToWorld(p2.copy(blade.heel));
    w.localToWorld(p3.copy(blade.crown));
    w.localToWorld(p4.copy(blade.tip));
    // Sai da lanterna para cima e só depois vai: em linha reta atravessaria o peito dele.
    p1.copy(p0).lerp(p2, 0.42);
    p1.y = Math.max(p0.y, p1.y) + 0.22;
    const spot = (u: number, v: Vector3) => {
      const k = Math.min(3.9999, Math.max(0, u * 4)), i = Math.floor(k), f = k - i, q = (j: number) => this.path[Math.min(4, Math.max(0, j))]!, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
      return v.set(...(['x', 'y', 'z'] as const).map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3)) as [number, number, number]);
    };
    for (let i = 0; i < Pour.STEPS; i++) {
      const s = i / (Pour.STEPS - 1), u = tail + (head - tail) * s;
      spot(u, A);
      spot(Math.min(1, u + 0.02), B);
      if (u > 0.98) { spot(u - 0.02, B); B.lerp(A, 2); }
      this.across.copy(B).sub(A).cross(view).normalize();
      // Grosso no meio, fino nas duas pontas, com contas que correm para a lâmina.
      const body = Math.sin(Math.PI * Math.min(1, s * 0.96 + 0.04)) ** 0.5, bead = 0.5 + 0.5 * Math.sin(u * 34 - time * 42), wide = 0.014 + 0.024 * body * (0.5 + 0.8 * bead);
      for (let n = 0; n < 2; n++) {
        const off = 0.1 * body * Math.sin(u * 13 - time * 17 + n * Math.PI);
        C.copy(A).addScaledVector(this.across, off - wide).toArray(this.array, (n * Pour.STEPS + i) * 6);
        C.copy(A).addScaledVector(this.across, off + wide).toArray(this.array, (n * Pour.STEPS + i) * 6 + 3);
      }
    }
    this.mesh.geometry.getAttribute('position').needsUpdate = true;
  }
}
const C = new Vector3(), A_COLOR = new Color(), B_COLOR = new Color();
const A = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0), FRONT = new Vector3(0, 0, 1), TILT = new Vector3(1, 0, -1).normalize(), TURN = new Quaternion();

/** `step` recebe de 0 a 1; devolvendo `false`, acaba antes da hora. */
interface Timed { t: number; time: number; step: (k: number) => void | false; end: () => void }

type Aim = { x: number; z: number; heading: number };

/** O que sai do chão tem a forma do elemento: cristal, jorro que sobe e se abre, ou espinho que se curva. */
const STAKE: Readonly<Record<Element, 'cristal' | 'jorro' | 'espinho'>> = {
  gelo: 'cristal', estrela: 'cristal', rubi: 'cristal', luz: 'cristal', areia: 'jorro', brasa: 'jorro', agua: 'jorro', tinta: 'jorro', fio: 'espinho', seiva: 'espinho', bronze: 'espinho',
};
/** Quanto tempo uma peça leva para pousar, e a altura em que paira. */
const LAND = 0.45, HOVER = 0.5;
/** Uma moeda ou centelha no ar: sai de onde o corpo caiu, espera um instante e corre para ele. */
interface Mote { o: Object3D; t: number; wait: number; from: Vector3; push: Vector3; at: Vector3 }

export class Effects {
  private readonly bursts = new Map<Burst, { list: LooseGlyphs[]; next: number }>();
  private readonly trails: Trail[] = [];
  private readonly timed = new Set<Timed>();
  private readonly pools = new Map<string, Object3D[]>();
  private readonly lights: PointLight[];
  private readonly crescents = new Map<Crescent, Object3D>();
  private readonly motes: Mote[] = [];
  /** O que está no chão, por peça. */
  private readonly laid = new Map<Drop, { o: Object3D; beat: number }>();
  private element: Element = 'gelo';
  /** A cor do elemento deste lugar: a do gelo dela, ou a do guardião da vez. */
  get tone(): string { return ELEMENTS[this.element].color; }
  /** Tremor da câmera, em metros de tela; o jogo o soma ao alvo. */
  shake = 0;
  /** Quanto a cena perde a cor, no susto de uma esquiva exata. */
  hush = 0;
  private readonly tails = new Map<Crescent, number>();
  private readonly stream = new Pour();
  private readonly view = new Vector3();
  /** A foice que voa: uma cópia da que ele segura, com rastro próprio. */
  private readonly flung: Scythe;
  private readonly wheel: Trail;

  constructor(private readonly engine: AsciiEngine, forge: () => Scythe) {
    this.flung = forge();
    for (const [name, def] of Object.entries({ ...EFFECT_MATERIALS, ...INK_MATERIALS, ...SPOIL_MATERIALS, ...ASH_MATERIALS })) engine.materials.define(name, def);
    for (const [name, { pool, make }] of Object.entries(BURSTS)) {
      const list = Array.from({ length: pool }, make);
      engine.scene.add(...list);
      this.bursts.set(name as Burst, { list, next: 0 });
    }
    // Três clarões bastam: as luzes na tela são contadas.
    this.lights = Array.from({ length: 2 }, () => { const l = new PointLight(MOONLIGHT, 0, 7, 1.3); l.visible = false; engine.scene.add(l); return l; });
    engine.add(this.stream.mesh, { layer: 'character', material: 'fluxo', castShadow: false });
    this.stream.mesh.visible = false;
    this.flung.charge(1);
    this.flung.light.castShadow = false;
    // Deitada, com o meio do cabo no centro: é em volta dele que ela gira.
    const spin = new Group().add(this.flung.object);
    this.flung.object.rotation.set(Math.PI / 2, 0, 0);
    this.flung.object.position.set(0, 0, -0.35);
    engine.add(spin, { layer: 'character', material: (_mesh, source) => source.name, castShadow: false });
    this.flying = spin;
    spin.visible = false;
    this.ink = new Ink(this, engine);
    this.ash = new AshShow(this, engine);
    this.wheel = new Trail(this.flung, 'rastro-lua', 0.13, 0.7);
    engine.add(this.wheel.mesh, { layer: 'character', material: 'rastro-lua', castShadow: false });
    this.wheel.mesh.visible = false;
  }
  private readonly flying: Group;
  /** Os comandos: tinta e luar. */
  readonly ink: Ink;
  /** O que se vê do Ashband. */
  readonly ash: AshShow;

  // ------------------------------------------------------------------------------------------------- peças guardadas

  /** Pega uma peça livre deste tipo, ou faz mais uma. */
  /** @internal */
  take(kind: string, make: () => Object3D, layer: 'detail' | 'character' = 'detail'): Object3D {
    let pool = this.pools.get(kind);
    if (!pool) this.pools.set(kind, (pool = []));
    let o = pool.find((p) => !p.visible);
    if (!o) {
      pool.push((o = make()));
      this.engine.add(o, { layer, material: (_mesh, source) => source.name, castShadow: false });
    }
    o.visible = true;
    o.scale.setScalar(1);
    this.engine.look(o, { vanish: 0, flash: 0 });
    return o;
  }

  /** Faz tudo uma vez, visível, para a placa de vídeo já conhecer cada peça antes da luta. */
  warm(): () => void {
    const all = [this.disc('aviso'), this.disc('alvo-lua'), this.lane(), this.sector(), this.wave('magia-lua'), this.wave('rastro-gelo'), this.wave('brasa-viva'), this.star(), this.link(), this.spikes('cristal'), this.spikes('jorro'), this.spikes('espinho'), this.mote('moeda'), this.mote('centelha'), this.sphere(), this.blade(), this.gash(), this.corona(), this.rift(), ...this.ink.pieces(), ...this.ash.pieces()];
    this.stream.mesh.visible = this.flying.visible = true;
    const { time } = this.engine.weather, lamps = all.flatMap((o) => o.children.filter((c) => c instanceof PointLight));
    for (const l of lamps) l.visible = false;
    for (const { list } of this.bursts.values()) list[0]!.play(time - 0.1);
    return () => { this.stream.mesh.visible = this.flying.visible = false; for (const o of all) o.visible = false; for (const l of lamps) l.visible = true; for (const { list } of this.bursts.values()) for (const b of list) b.shot = { from: -Infinity, count: 0 }; };
  }

  private disc(material: string) {
    return this.take(`disco-${material}`, () => new Group().add(part(ground(new RingGeometry(0.93, 1, 56)), material), new Group().add(part(ground(new RingGeometry(0.9, 0.96, 48)), material), part(ground(new RingGeometry(0, 0.9, 40)), material === 'aviso' ? 'aviso-fundo' : 'alvo-fundo'))));
  }
  private wave(material: string) { return this.take(`onda-${material}`, () => part(ground(new RingGeometry(0.9, 1, 64)), material)); }
  /** Beira quebrada, vermelha, e o fundo preto: um pedaço de chão que não está ali. */
  private hole() {
    return this.take('buraco', () => {
      const edge = (r: number, k: number) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, d = r * (0.86 + 0.2 * wild(i * 3.3 + k)); return new Vector2(Math.cos(a) * d, Math.sin(a) * d); });
      const rim = new Shape(edge(1.04, 0)); rim.holes.push(new Shape(edge(0.95, 0)));
      return new Group().add(part(ground(new ShapeGeometry(new Shape(edge(1, 0)))), 'obscuro-fundo'), part(ground(new ShapeGeometry(rim)), 'obscuro-falha'));
    });
  }
  private lane() {
    return this.take('faixa', () => {
      const side = (x: number) => new Shape([new Vector2(x - 0.05, 0), new Vector2(x + 0.05, 0), new Vector2(x + 0.05, 1), new Vector2(x - 0.05, 1)]);
      return new Group().add(part(ground(new ShapeGeometry([side(-0.95), side(0.95)])).rotateY(Math.PI), 'aviso'), part(ground(new ShapeGeometry(new Shape([new Vector2(-0.9, 0), new Vector2(0.9, 0), new Vector2(0.9, 1), new Vector2(-0.9, 1)]))).rotateY(Math.PI), 'aviso-fundo'));
    });
  }
  /** Leque da varrida, virado para +z. */
  private sector() {
    const { arc } = BOSS.varrida, from = -Math.PI / 2 - arc;
    return this.take('leque', () => new Group().add(part(ground(new RingGeometry(0.965, 1, 60, 1, from, arc * 2)), 'aviso'), new Group().add(part(ground(new RingGeometry(0.935, 0.965, 60, 1, from, arc * 2)), 'aviso'), part(ground(new RingGeometry(0.3, 0.935, 48, 1, from, arc * 2)), 'aviso-fundo'))));
  }
  private star() {
    return this.take('estrela', () => {
      const shape = new Shape(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, k = i % 2 ? 0.1 : 0.34; return new Vector2(Math.cos(a) * k, Math.sin(a) * k); }));
      // De frente para a câmera.
      return new Group().add(part(bare(new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false })).rotateX(-0.6).rotateY(Math.PI / 4), 'magia-lua'));
    });
  }
  private link() { return this.take('ligação', () => part(bare(new CylinderGeometry(0.028, 0.028, 1, 5, 1, true).translate(0, 0.5, 0)), 'fio-estrela')); }
  private mote(kind: 'moeda' | 'centelha') { return this.take(kind, () => part(bare(new OctahedronGeometry(kind === 'moeda' ? 0.095 : 0.08, 0)), kind)); }
  private spikes(form: (typeof STAKE)[Element]) {
    if (form === 'jorro') return this.take('jorro', () => {
      // Uma coluna no meio e seis línguas que se abrem para fora.
      const tongue = (i: number) => { const h = i ? 0.75 + 0.45 * wild(i + 20) : 1.7, r = i ? 0.1 : 0.2, g = new CylinderGeometry(0.015, r, h, 7, 6).translate(0, h / 2, 0), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h; p.setX(k, p.getX(k) + (i ? 0.5 : 0.08) * y ** 2); } g.computeVertexNormals(); return bare(g.translate(i ? 0.16 : 0, 0, 0).rotateY(i * 1.05)); };
      return part(mergeGeometries([0, 1, 2, 3, 4, 5, 6].map(tongue)), 'gelo');
    });
    if (form === 'espinho') return this.take('espinho', () => {
      const thorn = (i: number) => { const h = 0.9 + 0.75 * wild(i + 40), g = new CylinderGeometry(0.008, 0.075, h, 5, 7).translate(0, h / 2, 0), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h; p.setX(k, p.getX(k) + 0.5 * Math.sin(y * 2.6) * (0.5 + 0.6 * wild(i))); } g.computeVertexNormals(); return bare(g.translate(-0.22, 0, 0).rotateY(i * 0.9 + 0.3)); };
      return part(mergeGeometries([0, 1, 2, 3, 4, 5, 6].map(thorn)), 'gelo');
    });
    return this.take('estacas', () => {
      const shard = (i: number) => { const a = i * 2.3, h = i ? 0.55 + 0.25 * wild(i) : 1.05; return bare(new OctahedronGeometry(1, 0).scale(0.13 + 0.05 * wild(i + 3), h, 0.13)).translate(0, h * 0.55, 0).rotateZ(i ? 0.42 : 0.05).rotateY(a).translate(i ? Math.cos(-a) * 0.3 : 0, 0, i ? Math.sin(-a) * 0.3 : 0); };
      return part(mergeGeometries([0, 1, 2, 3, 4].map(shard)), 'gelo');
    });
  }
  /** Corte comprido e fino, em pé na diagonal da tela. */
  private gash() {
    return this.take('rasgo', () => {
      const pts = (s: number) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return new Vector2((t - 0.5) * 2, s * 0.085 * Math.sin(Math.PI * t) ** 0.8 + 0.1 * Math.sin(Math.PI * t)); });
      return part(ground(new ShapeGeometry(new Shape([...pts(1), ...pts(-1).reverse()]))).rotateY(Math.PI / 2), 'rasgo');
    }, 'character');
  }
  /** O disco negro, a beira acesa, mais grossa de um lado como num eclipse de verdade, e dois arcos finos que rodam ao contrário. Virados para quem olha. */
  private corona() {
    return this.take('eclipse', () => {
      const rim = new RingGeometry(0.97, 1.03, 72, 1), p = rim.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (Math.hypot(x, y) > 1) { const k = 1 + 0.17 * (0.5 + 0.5 * Math.cos(Math.atan2(y, x))) ** 2.5; p.setXY(i, x * k, y * k); } }
      // Um arco que afina nas duas pontas.
      const wisp = (r: number, long: number, wide: number, turn: number) => {
        const at = (s: number) => Array.from({ length: 29 }, (_, i) => { const t = i / 28, a = turn + (t - 0.5) * long, q = r + s * wide * Math.sin(Math.PI * t); return new Vector2(Math.cos(a) * q, Math.sin(a) * q); });
        return bare(new ShapeGeometry(new Shape([...at(1), ...at(-1).reverse()])));
      };
      const face = new Group().add(part(bare(new ShapeGeometry(new Shape().absarc(0, 0, 0.98, 0, Math.PI * 2, false), 40)), 'sol-negro'), part(bare(rim), 'coroa'), part(mergeGeometries([wisp(1.34, 1.9, 0.05, 0), wisp(1.34, 1.9, 0.05, Math.PI)]), 'coroa'), part(mergeGeometries([wisp(1.62, 1.3, 0.035, 1.2), wisp(1.62, 1.3, 0.035, 1.2 + Math.PI)]), 'coroa'));
      face.children[0]!.position.z = 0.02;
      return new Group().add(face);
    });
  }
  /** A fenda no chão: um risco quebrado, mais largo no começo. */
  private rift() {
    return this.take('fenda', () => {
      const n = 14, edge = (s: number) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return new Vector2((wild(i + 2) - 0.5) * 0.34 * Math.min(1, t * 6) + s * (0.04 + 0.2 * (1 - t) ** 0.7 * Math.min(1, t * 9 + 0.2)), t); });
      return part(ground(new ShapeGeometry(new Shape([...edge(1), ...edge(-1).reverse()]))).rotateY(Math.PI), 'fenda');
    });
  }
  private sphere() { return this.take('lua cheia', () => part(bare(new SphereGeometry(1.55, 32, 22)), 'lua-cheia')); }
  private blade() {
    return this.take('crescente', () => {
      const v = (...xy: readonly (readonly [number, number])[]) => xy.map(([x, y]) => new Vector2(x, y)), { half } = SPELLS.crescente;
      const c = crescent(v([-half, -0.55], [-0.75, 0.62], [0.75, 0.62], [half, -0.55]), v([-half, -0.55], [-0.5, -0.08], [0.5, -0.08], [half, -0.55]), 0.1, 18, 0.45), light = new PointLight(MOONLIGHT, 4.5, 5, 1.3);
      // Deitada, com a barriga para a frente. `update` a tomba para a câmera ver a face.
      const g = new Group().add(part(mergeGeometries([c.body, c.edge]).rotateX(Math.PI / 2), 'crescente'), light);
      light.position.set(0, 0.3, -0.2);
      return g;
    });
  }

  /** @internal */
  run(time: number, step: (k: number) => void | false, end: () => void = () => {}): void { step(0); this.timed.add({ t: 0, time, step, end }); }

  // --------------------------------------------------------------------------------------------------------- comandos

  /** O lugar tem um elemento: a arma do chefe, o que ele chama do chão e as lascas ficam todos dessa cor. */
  soak(element: Element): void {
    this.element = element;
    const { color, core } = ELEMENTS[element], cold = element === 'gelo';
    for (const name of ['gelo', 'fio-gelo'] as const) { const def = VALKYRIE.materials[name]!; this.engine.materials.retune(name, cold ? def : { ...def, color, core }); }
    this.engine.materials.retune('rastro-gelo', cold ? EFFECT_MATERIALS['rastro-gelo']! : { ...EFFECT_MATERIALS['rastro-gelo']!, color, core });
    for (const name of ['estilhaco', 'nevasca'] as const) for (const b of this.bursts.get(name)!.list) b.paint(cold ? COLD : [core, `#${A_COLOR.set(color).lerp(B_COLOR.set(core), 0.45).getHexString()}`, color]);
  }

  /** Uma peça salta do corpo e pousa. Cada forma tem as suas cópias guardadas, para nada ser montado no meio da luta. */
  private drop(d: Drop): void {
    const o = this.take(`espolio-${d.charm ?? d.loot ?? 'moeda'}`, () => (d.charm ? keepsake(d.charm) : spoil(d.loot, d.coins)));
    o.visible = true;
    this.laid.set(d, { o, beat: 0.2 });
  }
  /** A lanterna a levou. */
  lift(d: Drop): void { const l = this.laid.get(d); if (l) l.o.visible = false; this.laid.delete(d); }
  /** Põe cada peça no lugar: cai em arco, paira e gira devagar, e pisca de tempo em tempo. */
  lay(drops: readonly Drop[], dt: number): void {
    for (const d of drops) if (!this.laid.has(d)) this.drop(d);
    for (const [d, l] of this.laid) {
      if (!drops.includes(d)) { this.lift(d); continue; }
      const k = Math.min(1, d.t / LAND), [top, low] = l.o.children, big = d.charm ? 1.5 : d.sparks > 100 ? 1.7 : 1;
      l.o.position.set(d.x, this.floor(d.x, d.z) + 1.3 * Math.sin(Math.PI * k) * (1 - k * 0.4), d.z);
      l.o.scale.setScalar(big * (0.5 + 0.5 * k));
      top!.position.y = HOVER + 0.06 * Math.sin(this.engine.weather.time * 2.2 + d.id);
      top!.rotation.y = this.engine.weather.time * 1.5 + d.id;
      low!.rotation.y = d.id;
      if ((l.beat -= dt) <= 0) { l.beat = d.charm ? 0.4 : 0.55; this.burst(d.charm ? 'verte-ouro' : 'brilho', d.x, 0.45 * big, d.z, 0, d.charm ? 0.35 : 1); }
    }
  }

  /** Solta `coins` moedas e `sparks` centelhas de um ponto. `update` as leva até ele. */
  loot(x: number, y: number, z: number, coins: number, sparks: number): void {
    const n = coins + sparks;
    for (let i = 0; i < n; i++) {
      const o = this.mote(i < coins ? 'moeda' : 'centelha'), a = (i / n) * Math.PI * 2 + Math.random(), far = 0.5 + 0.7 * Math.random();
      this.motes.push({ o, t: 0, wait: 0.42 + 0.035 * i, from: new Vector3(x, y, z), push: new Vector3(Math.cos(a) * far, 0.7 + 0.5 * Math.random(), Math.sin(a) * far), at: new Vector3() });
      o.position.set(x, y, z);
    }
  }
  private gather(dt: number, to: Vector3): void {
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i]!;
      m.t += dt;
      const open = out(Math.min(1, m.t / m.wait), 3), run = Math.max(0, m.t - m.wait) / 0.42, k = run ** 2.2;
      m.at.copy(m.from).addScaledVector(m.push, open);
      m.at.y += 0.06 * Math.sin(m.t * 9 + i);
      m.o.position.lerpVectors(m.at, to, Math.min(1, k));
      m.o.rotation.y = m.t * 7 + i;
      m.o.scale.setScalar((0.5 + 0.5 * open) * (1 - 0.35 * Math.min(1, k)));
      if (k < 1) continue;
      m.o.visible = false;
      this.motes.splice(i, 1);
      if (i % 3 === 0) this.spark('brilho', to.x, to.y, to.z);
    }
  }

  /** Altura do chão num ponto. Tudo o que se pede a tantos metros do chão conta a partir dela. */
  floor: (x: number, z: number) => number = () => 0;
  /** Um estouro a `y` metros do chão dali. */
  burst(name: Burst, x: number, y: number, z: number, heading = 0, scale = 1): void { this.spark(name, x, y + this.floor(x, z), z, heading, scale); }
  /** O mesmo, numa altura do mundo. */
  spark(name: Burst, x: number, y: number, z: number, heading = 0, scale = 1): void {
    const b = this.bursts.get(name)!, o = b.list[b.next]!;
    b.next = (b.next + 1) % b.list.length;
    o.position.set(x, y, z);
    o.rotation.y = heading;
    o.scale.setScalar(scale);
    o.play(this.engine.weather.time);
  }

  flash(color: string, x: number, y: number, z: number, intensity: number, time: number): void {
    const l = this.lights.find((o) => !o.visible) ?? this.lights[0]!;
    l.color.set(color);
    l.position.set(x, y + this.floor(x, z), z);
    l.visible = true;
    this.run(time, (k) => { l.intensity = intensity * (1 - k) ** 2; }, () => { l.visible = false; });
  }

  trail(weapon: Weapon, kind: 'lua' | 'gelo'): { cut: (dt: number, on: boolean) => void; clear: () => void } {
    const t = new Trail(weapon, `rastro-${kind}`, kind === 'lua' ? 0.17 : 0.19, kind === 'lua' ? 0.86 : 0.95);
    this.engine.add(t.mesh, { layer: 'character', material: `rastro-${kind}`, castShadow: false });
    t.mesh.visible = false;
    this.trails.push(t);
    return { cut: (dt, on) => t.update(dt, on), clear: () => t.clear() };
  }

  /** Buraco de escuro: abre de uma vez, fica, e no fim fecha das beiras para o meio. */
  pit(x: number, z: number, radius: number, time: number): void {
    const o = this.hole();
    o.position.set(x, this.floor(x, z) + 0.035, z);
    o.rotation.y = x * 3.1 + z;
    this.run(time, (k) => { const r = radius * Math.min(1, (k * time) / 0.18) * (1 - Math.max(0, k - 0.86) / 0.14) * (1 + 0.03 * Math.sin(k * time * 9)); o.scale.set(Math.max(0.02, r), 1, Math.max(0.02, r)); o.children[1]!.visible = Math.sin(k * time * 23) > -0.55; }, () => { o.visible = false; });
  }
  /** Anel que corre pelo chão. */
  ring(kind: 'lua' | 'gelo' | 'brasa', x: number, z: number, radius: number, time = 0.45): void {
    const o = this.wave(kind === 'lua' ? 'magia-lua' : kind === 'gelo' ? 'rastro-gelo' : 'brasa-viva');
    o.position.set(x, this.floor(x, z) + 0.05, z);
    this.run(time, (k) => { o.scale.setScalar(Math.max(0.05, radius * out(k, 2.5))); this.engine.look(o, { vanish: Math.max(0, k - 0.45) / 0.55 }); }, () => { o.visible = false; });
  }

  // Avisos: o fundo cresce até a borda, e chegar na borda é a hora do golpe.
  warnCircle(x: number, z: number, radius: number, time: number, kind: 'aviso' | 'alvo-lua' = 'aviso'): void {
    const o = this.disc(kind), fill = o.children[1]!;
    o.position.set(x, this.floor(x, z) + 0.03, z);
    o.scale.set(radius, 1, radius);
    this.run(time, (k) => { fill.scale.set(Math.max(0.02, k), 1, Math.max(0.02, k)); }, () => { o.visible = false; });
  }
  /** A faixa e o leque acompanham quem dá o golpe: ela ainda gira no começo do preparo. */
  warnLane(who: Aim, half: number, length: (who: Aim) => number, time: number, alive: () => boolean, off = 0): void {
    const o = this.lane(), fill = o.children[1]!;
    this.run(time, (k) => {
      const heading = who.heading + off;
      o.position.set(who.x, this.floor(who.x, who.z) + 0.03, who.z);
      o.rotation.y = heading;
      o.scale.set(half, 1, length({ x: who.x, z: who.z, heading }));
      fill.scale.set(1, 1, Math.max(0.02, k));
      return alive() ? undefined : false;
    }, () => { o.visible = false; });
  }
  warnSector(who: Aim, radius: number, time: number, alive: () => boolean): void {
    const o = this.sector(), fill = o.children[1]!;
    o.scale.set(radius, 1, radius);
    this.run(time, (k) => {
      o.position.set(who.x, this.floor(who.x, who.z) + 0.03, who.z);
      o.rotation.y = who.heading;
      fill.scale.set(Math.max(0.05, k), 1, Math.max(0.05, k));
      return alive() ? undefined : false;
    }, () => { o.visible = false; });
  }

  /** O corte da investida: abre do ponto de saída até o fim e se apaga por onde começou. */
  rip(x: number, z: number, heading: number, long: number): void {
    for (const [i, lift] of [1.02, 0.72].entries()) {
      const o = this.gash(), side = i ? -0.22 : 0.16;
      o.rotation.y = heading;
      this.run(0.34 + 0.06 * i, (k) => {
        const open = out(k, 7), half = Math.max(0.05, (long / 2 + 0.5) * open);
        o.position.set(x + Math.sin(heading) * half + Math.cos(heading) * side, lift + this.floor(x, z), z + Math.cos(heading) * half - Math.sin(heading) * side);
        o.scale.set(1.5 * (1 - k * 0.6), 1, half);
        this.engine.look(o, { vanish: Math.max(0, k - 0.4) / 0.6, color: '#eaf2ff', flash: 0.5 * (1 - k) });
      }, () => { o.visible = false; });
    }
  }

  spike(h: Hazard): void {
    const o = this.spikes(STAKE[h.element]), size = h.kind === 'chuva' ? 1.35 : 1.15;
    o.position.set(h.x, this.floor(h.x, h.z), h.z);
    o.rotation.y = h.id * 1.7;
    this.burst('estilhaco', h.x, 0.1, h.z);
    if (h.id % 2) this.flash(this.tone, h.x, 0.8, h.z, 5, 0.35);
    this.run(1, (k) => { o.scale.set(size, size * Math.max(0.02, 1 - (1 - Math.min(1, k * 14)) ** 2), size); this.engine.look(o, { vanish: Math.max(0, k - 0.6) / 0.4, color: this.tone }); }, () => { o.visible = false; });
  }

  /** A água que rompe o chão, para quem não é da mata. */
  geyser(x: number, z: number, radius: number): void { this.burst('jorro', x, 0, z, 0, radius); this.ring('lua', x, z, radius, 0.5); for (let k = 0; k < 6; k++) this.burst('respingo', x + Math.cos(k) * radius * 0.7, 0.05, z + Math.sin(k) * radius * 0.7, 0, 2.6); this.shake = Math.max(this.shake, 0.09); }
  /** As raízes que o druida chamou: rompem o chão de uma vez, seguram e voltam para baixo. */
  roots(x: number, z: number, radius: number): void {
    const o = this.take('raizes', rootBurst), size = radius / 1.05;
    o.position.set(x, this.floor(x, z), z);
    o.rotation.y = x * 3.1 + z;
    this.burst('poeira', x, 0, z, 0, 1.4);
    this.shake = Math.max(this.shake, 0.08);
    this.run(1.5, (k) => { o.scale.set(size, size * Math.max(0.02, (1 - (1 - Math.min(1, k * 16)) ** 2) * (1 - Math.max(0, k - 0.72) / 0.28)), size); this.engine.look(o, { vanish: Math.max(0, k - 0.8) / 0.2, color: '#a8e07a', flash: 0.75 * Math.max(0, 1 - k / 0.35) + 0.12 }); }, () => { o.visible = false; });
  }
  constellation(s: Stars): void {
    const stars = s.marks.map((m, i) => {
      const o = this.star(), top = new Vector3();
      return { o, m, top, delay: i * 0.05 };
    }), links = stars.slice(1).map(() => this.link()), { fuse } = SPELLS.constelacao;
    this.run(fuse, (k) => {
      const t = k * fuse, fall = smooth((t - fuse + 0.13) / 0.13);
      for (const { o, m, top, delay } of stars) {
        const on = smooth((t - delay) / 0.12), height = isFoe(m.target) ? 0.8 : 1.6;
        top.set(m.target.x + m.dx, m.up + 0.06 * Math.sin(t * 9 + delay * 40), m.target.z + m.dz);
        o.position.copy(top);
        o.position.y += (height - top.y) * fall;
        // Na queda ela estica: vira um risco de luz.
        o.scale.set(on * (1 - 0.5 * fall), on * (1 + 2.2 * Math.sin(fall * Math.PI)), on * (1 - 0.5 * fall));
        o.visible = on > 0;
      }
      links.forEach((l, i) => {
        const a = stars[i]!.top, b = stars[i + 1]!.top, grow = smooth((t - stars[i + 1]!.delay) / 0.16);
        l.visible = grow > 0.02 && fall < 0.5;
        l.position.copy(a);
        l.quaternion.setFromUnitVectors(UP, A.copy(b).sub(a).normalize());
        l.scale.set(1, a.distanceTo(b) * grow, 1);
      });
    }, () => { for (const { o } of stars) o.visible = false; for (const l of links) l.visible = false; });
  }

  moonfall(m: Moon): void {
    const o = this.sphere(), { fall, radius } = SPELLS.lua;
    this.warnCircle(m.x, m.z, radius, fall, 'alvo-lua');
    this.run(fall + 0.35, (k) => {
      const t = Math.min(1, (k * (fall + 0.35)) / fall), after = Math.max(0, k * (fall + 0.35) - fall) / 0.35;
      // Paira no alto e despenca.
      o.position.set(m.x, this.floor(m.x, m.z) + 1.1 + 8.2 * (1 - t ** 3.2), m.z);
      o.rotation.y = t * 1.2;
      o.scale.setScalar(smooth(t * 4) * (1 + 0.25 * after));
      this.engine.look(o, { vanish: after, color: '#eaf2ff' });
    }, () => { o.visible = false; });
  }
  moonHit(m: Moon): void {
    const { radius } = SPELLS.lua;
    this.burst('luar', m.x, 0.2, m.z);
    this.burst('pilar', m.x, 0.1, m.z);
    this.ring('lua', m.x, m.z, radius * 1.25, 0.6);
    this.ring('lua', m.x, m.z, radius * 0.75, 0.42);
    this.flash('#a9c4ff', m.x, 2.2, m.z, 26, 0.7);
    this.shake = Math.max(this.shake, 0.16);
  }

  /** Da cena para quem olha: a câmera é ortográfica, e a direção é a mesma em toda parte. */
  toViewer(): Vector3 {
    const { camera } = this.engine;
    camera.groundDirection(0, -1, this.view).multiplyScalar(Math.cos(camera.pitch)).y = Math.sin(camera.pitch);
    return this.view;
  }

  /** A luz corre da lanterna para a foice. `head` e `tail` de 0 a 1; iguais, nada aparece. */
  pour(lantern: Lantern, blade: Scythe, head: number, tail: number): void {
    this.stream.update(lantern.heart, blade, this.toViewer(), head, tail, this.engine.weather.time);
  }

  /** A foice solta, girando pelo ar. Sem nenhuma, some. */
  hurled(w: Thrown | null, dt: number): void {
    this.flying.visible = !!w;
    if (w) {
      this.flying.position.set(w.x, this.floor(w.x, w.z) + 1.05, w.z);
      this.flying.rotation.y = w.heading + w.t * 26;
      this.flying.updateMatrixWorld(true);
    }
    this.wheel.update(dt, !!w);
  }

  eclipse(w: Well): void {
    const o = this.corona(), face = o.children[0]!, { hold, radius } = SPELLS.eclipse;
    this.warnCircle(w.x, w.z, radius, hold, 'alvo-lua');
    this.burst('sorve', w.x, 0.6, w.z);
    this.run(hold + 0.22, (k) => {
      const t = (k * (hold + 0.22)) / hold, open = out(Math.min(1, t * 3.5), 3), end = Math.max(0, t - 1) / (0.22 / hold);
      o.position.set(w.x, this.floor(w.x, w.z) + 1.75, w.z);
      face.quaternion.setFromUnitVectors(FRONT, this.toViewer());
      // Antes de estourar ele se encolhe.
      o.scale.setScalar(Math.max(0.02, (0.95 * open + 0.05 * Math.sin(t * 40)) * (1 - 0.55 * smooth((t - 0.86) / 0.14)) * (1 + 2.6 * end)));
      face.children.forEach((c, i) => { if (i) c.rotation.z = 0.7 + t * [0, 1.4, 4.2, -3.4][i]!; });
      this.engine.look(o, { vanish: end, color: '#eaf2ff', flash: end });
    }, () => { o.visible = false; });
  }
  collapse(w: Well): void {
    const { radius } = SPELLS.eclipse;
    this.burst('luar', w.x, 0.6, w.z, 0, 0.85);
    this.ring('lua', w.x, w.z, radius, 0.5);
    this.flash('#c6d8ff', w.x, 1.9, w.z, 24, 0.55);
    this.shake = Math.max(this.shake, 0.13);
  }

  crack(x: number, z: number, heading: number): void {
    const o = this.rift(), long = RIFT.speed * RIFT.life;
    o.position.set(x, this.floor(x, z) + 0.04, z);
    o.rotation.y = heading;
    this.burst('racha', x, 0, z, heading);
    this.burst('poeira', x, 0, z, 0, 1.3);
    this.ring('lua', x, z, 2.4, 0.35);
    this.flash(BLUE_MOON, x + Math.sin(heading) * 2.5, 1.2, z + Math.cos(heading) * 2.5, 18, 0.45);
    this.shake = Math.max(this.shake, 0.15);
    this.run(0.95, (k) => { o.scale.set(1.35 * (1 - 0.5 * k), 1, long * Math.min(1, (k * 0.95) / RIFT.life)); this.engine.look(o, { vanish: Math.max(0, k - 0.4) / 0.6 }); }, () => { o.visible = false; });
  }

  /** Avança tudo. `shots` são as crescentes no ar; `home`, para onde vai o que ele recolhe. */
  update(dt: number, shots: readonly Crescent[], home: Vector3): void {
    this.gather(dt, home);
    this.shake *= Math.exp(-9 * dt);
    this.hush *= Math.exp(-5 * dt);
    for (const e of this.timed) {
      e.t += dt;
      if (e.t >= e.time || e.step(e.t / e.time) === false) { e.end(); this.timed.delete(e); }
    }
    for (const c of shots) {
      if (c.kind === 'fenda') continue;
      let o = this.crescents.get(c);
      if (!o) this.crescents.set(c, (o = this.blade()));
      const { life } = SPELLS.crescente;
      o.position.set(c.x, this.floor(c.x, c.z) + 0.95, c.z);
      // Voa inclinada para quem olha, em qualquer direção: deitada, viraria um risco vindo para a câmera.
      o.quaternion.setFromAxisAngle(TILT, 0.6).multiply(TURN.setFromAxisAngle(UP, c.heading));
      o.scale.setScalar(1.15 * smooth(c.t / 0.08));
      const due = this.tails.get(c) ?? 0;
      if (c.t >= due) { this.burst('cauda', c.x, 0.9, c.z, c.heading); this.tails.set(c, c.t + 0.045); }
      this.engine.look(o, { vanish: Math.max(0, c.t / life - 0.75) * 4, color: '#eaf2ff' });
    }
    for (const [c, o] of this.crescents) if (!shots.includes(c)) { o.visible = false; this.crescents.delete(c); this.tails.delete(c); }
    // Todas brilham, mas só a primeira clareia o chão: as luzes da tela são contadas.
    let lamps = 0;
    for (const o of this.crescents.values()) for (const l of o.children) if (l instanceof PointLight) l.visible = lamps++ < 1;
  }

  /** Apaga o que estiver no ar, para recomeçar. */
  clear(): void {
    for (const e of this.timed) e.end();
    this.timed.clear();
    for (const t of this.trails) t.clear();
    this.wheel.clear();
    this.ink.clear();
    this.ash.clear();
    this.stream.mesh.visible = this.flying.visible = false;
    for (const o of this.crescents.values()) o.visible = false;
    this.crescents.clear();
    this.tails.clear();
    for (const m of this.motes) m.o.visible = false;
    this.motes.length = 0;
    this.shake = this.hush = 0;
  }
}
