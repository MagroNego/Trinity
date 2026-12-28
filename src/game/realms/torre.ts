/**
 * Os dez andares da Torre de Babel. A casca é a mesma (plataforma sobre o abismo, ponte, meia muralha); a paleta, a luz, o que anda no ar e
 * a peça do fundo são de cada um. Os materiais são poucos e vestem as cores do andar na entrada (`retune`).
 */
import type { Object3D } from 'three';
import type { AsciiEngine, AsciiMaterialDef } from '../../engine';
import { brazier, lamp, type LightSource } from '../../models/lamps';
import { flowers, grass, tree } from '../../models/nature';
import {
  armillary, banner, bell, bricks, candelabra, crane, deck, desk, drifting, drum, edge, fall, FLOOR_R as R, furnace, inlay, loom, pillar, planter, rampart, scaffold, shelf, type Slot, spool, starChart, telescope, throne, TOWER_MATERIALS, trestle, vines, type WallOptions,
} from '../../models/tower';
import { ELEMENTS } from '../guardians';
import type { FoeKind } from '../place';
import { FLOORS, type FloorId, floorOf } from '../tower';
import { type Air, FACING, type Layout, type Realm, Site, Tiles, wild } from './common';

// ------------------------------------------------------------------------------------------------------------- as regras

const G: FoeKind = 'guerreiro', L: FoeKind = 'lanceiro', B: FoeKind = 'bruto';
/** Tantos de cada um, numa onda. */
const mix = (...of: readonly (FoeKind | readonly [FoeKind, number])[]): readonly FoeKind[] => of.flatMap((o) => (typeof o === 'string' ? [o] : Array.from({ length: o[1] }, () => o[0])));
/**
 * As ondas de cada andar: quatro embaixo, cinco no alto, e cada andar com a gente dele, porque cada um chama outro povo da terra. Nos pares, antes do guardião, vem um mestre de arma, sozinho.
 */
const WAVES: readonly (readonly (readonly FoeKind[])[])[] = [
  // O alicerce: os primeiros que caíram, e os lobos que entraram atrás deles.
  [mix([G, 4], ['lobo', 2]), mix([G, 3], L, ['lobo', 4]), mix(['lobo', 5], [L, 2]), mix([B, 2], [G, 3], [L, 2])],
  // Os teares: o escuro mora no meio dos fios.
  [mix(['mancha', 5], [G, 2]), mix([L, 3], [G, 3], ['mancha', 2]), mix('vulto', ['mancha', 3], [G, 2]), mix('alferes', [G, 4], [L, 3]), mix('mestre-lanca')],
  // A fornalha: o que anda a fogo.
  [mix(['cervo', 3], [G, 4]), mix(['guarda', 4], [L, 3]), mix('mula', ['guarda', 3], [G, 3]), mix(['cervo', 2], ['mula', 2], [L, 3]), mix('mula', [B, 2], 'cervo', ['guarda', 3])],
  // A cisterna: os da água.
  [mix(['encharcado', 7]), mix(['atlante', 4], ['encharcado', 4]), mix('mareante', ['atlante', 4], [L, 3]), mix('urso-chuva', ['encharcado', 5]), mix('mareante', ['atlante', 3], ['cervo-chuva', 3]), mix('mestre-facas')],
  // As tábuas: a tinta que se levantou.
  [mix(['mancha', 7], ['vulto', 2]), mix('estaca', ['vulto', 3], ['mancha', 4]), mix('alferes', ['guarda', 4], [L, 3]), mix('estaca', ['mancha', 6]), mix('breu', ['vulto', 3], ['mancha', 4])],
  // Os jardins: o que tem raiz, e quem corta.
  [mix(['cervo', 3], ['lobo', 6]), mix('druida', ['arvore', 2], ['lobo', 4]), mix(['lenhador', 4], ['mancha', 4]), mix('javali-velho', ['javali', 5]), mix('druida', 'andarilho', 'arvore', [L, 3]), mix('mestre-arco')],
  // O carrilhão: metal que bate as horas.
  [mix(['guarda', 7]), mix('alferes', ['guarda', 5], [B, 2]), mix(['mula', 3], ['guarda', 4]), mix([B, 4], [L, 4]), mix('alferes', ['mula', 2], [B, 2], ['guarda', 4])],
  // O observatório: perto do céu, faz frio.
  [mix(['glacial', 9]), mix(['cervo-neve', 3], ['glacial', 6]), mix('urso-neve', ['glacial', 5], ['vulto', 3]), mix(['urso-neve', 2], ['cervo-neve', 2], ['glacial', 3]), mix(['estaca', 2], ['vulto', 4], 'alferes', [L, 2]), mix('mestre-mangual')],
  // A corte: todo mundo que já se ajoelhou.
  [mix('alferes', [G, 5], [L, 3]), mix('breu', ['lenhador', 4], ['mancha', 4]), mix('druida', 'andarilho', 'urso-neve', [L, 4]), mix(['vulto', 6], ['breu', 2]), mix('alferes', [B, 3], ['guarda', 3], [L, 2])],
  // O topo: de tudo.
  [mix([B, 2], ['guarda', 4], [L, 3]), mix('druida', ['andarilho', 2], ['cervo-neve', 3]), mix('mareante', ['atlante', 5], ['encharcado', 3]), mix(['breu', 2], 'estaca', ['vulto', 5]), mix('gigante', 'alferes', B, [L, 4]), mix('mestre-montante')],
];
export const floorLayout = (n: number): Layout => ({
  id: FLOORS[n - 1]!.id, origin: { x: 860 + 150 * ((n - 1) % 4), z: 170 * Math.floor((n - 1) / 4) }, path: [[0, R + 5.6, 1.1], [0, R + 2, 1.1]], leash: 1.35, gate: 1.9, arena: [0, 0, R], ambush: { at: [0, 0], wake: 0, foes: [] },
  waves: WAVES[n - 1]!, more: { boss: FLOORS[n - 1]!.guard, climb: n < FLOORS.length, tier: { life: 1.4 + 0.3 * (n - 1), harm: 1.75 + 0.2 * (n - 1), gain: 1 + 0.3 * (n - 1), nerve: 1.1 + 0.08 * (n - 1), bold: n < 4 ? 1 : 2 } },
});

// ------------------------------------------------------------------------------------------------------------- as paletas

type Tone = Partial<AsciiMaterialDef> & { tint?: string; /** Tamanho de cada pedra ou tábua do padrão, em metros. */ size?: readonly [number, number] };
type Paint = Readonly<Partial<Record<Slot, string | Tone>>>;
/** As cores de um andar por cima das do primeiro. */
export function dressing(n: number): Record<Slot, AsciiMaterialDef> {
  const { paint, look } = SCENES[n - 1]!, { color, core } = ELEMENTS[FLOORS[n - 1]!.guard.element], all: Paint = { 'andar-brilho': { color, core }, 'andar-fluxo': { color, core }, ...paint, ...look };
  return Object.fromEntries(Object.entries(TOWER_MATERIALS as Record<string, AsciiMaterialDef>).map(([slot, base]) => {
    const own = all[slot as Slot], { tint, size, ...rest } = typeof own === 'string' ? { color: own } as Tone : own ?? {};
    return [slot, { ...base, ...rest, ...(base.pattern && { pattern: { ...base.pattern, ...(tint && { tint }), ...(size && { size }) } }) }];
  })) as Record<Slot, AsciiMaterialDef>;
}

interface Scene {
  paint: Paint;
  look?: Paint;
  air: Air;
  wall: WallOptions;
  floor?: Slot;
  /** Que fogo fica no parapeito, e de que cor. */
  fire: 'braseiro' | readonly [glass: 'vidro-quente' | 'vidro-frio', color: string];
  /** Monta o que é só deste andar. O que devolve anda a cada quadro. */
  dress(s: Stage): ((time: number) => void) | void;
  drift: ConstructorParameters<typeof Tiles>[1];
  fly: ConstructorParameters<typeof Tiles>[2];
}
/** O que cada andar usa para se montar. */
interface Stage {
  site: Site;
  /** Põe uma peça num ponto do andar, de frente para quem olha, mais `turn`. */
  put<T extends Object3D>(o: T, u: number, v: number, turn?: number, y?: number): T;
  /** Encosta uma peça na muralha: `deg` a partir do fundo, para a direita. Ela olha para o centro. */
  back<T extends Object3D>(o: T, deg: number, out?: number, y?: number): T;
  /** Desenho no chão. */
  lay<T extends Object3D>(o: T, u?: number, v?: number, y?: number): T;
  fire(source: LightSource, u: number, v: number): LightSource;
}

const FINE = /^andar-(brilho|enfeite|pano|fluxo)/, LIT = /^(andar-(brilho|fluxo|abismo)|vidro|janela)/;
const drift = (glyphs: string, colors: readonly string[], count: number, period: number, more: Partial<Scene['drift']> = {}): Scene['drift'] => ({ count, period, steps: 16, glyphs, colors, size: [0.9, 1.6], glow: 0.9, tint: 0.3, plate: 0, full: 84, ...more });
/** Sobe devagar, balançando: brasa, poeira de luz. */
const rise = (high: number, sway = 0.02): Scene['fly'] => (q, t) => [q(1) - 0.5 + sway * Math.sin(t * 7 + q(3) * 6), 0.1 + high * t, q(2) - 0.5 + 0.03 * t, Math.min(1, t * 5, (1 - t) * 3) * 0.9];
/** Cai girando no vento: pétala, folha de papel, fiapo. */
const float = (high: number, wind = 0.1): Scene['fly'] => (q, t) => [q(1) - 0.5 + wind * t + 0.02 * Math.sin(t * 13 + q(3) * 6), high * (1 - t) * (0.6 + 0.4 * q(4)), q(2) - 0.5 + 0.015 * Math.cos(t * 9 + q(5) * 6), Math.min(1, t * 6, (1 - t) * 8) * 0.9];

const SCENES: readonly Scene[] = [
  { // I. O alicerce: tijolo cru, andaimes e um guindaste que ninguém desligou.
    paint: {},
    air: { sun: { color: '#ffd9a4', intensity: 3.25, from: [-4.2, 3.2, 2.6] }, sky: { color: '#8093c0', ground: '#6a5444', intensity: 0.6 }, fill: { color: '#7f86c0', intensity: 0.2 }, wet: 0.1, rain: 0, wind: [0.5, -0.1], fog: { density: 0.025, height: 1, patches: 0.35, color: '#d8b490' }, grade: { saturation: 0.98, contrast: 1.05, light: [1.04, 1, 0.94], shadow: [0.01, 0.004, 0.02] }, shafts: 0.05, halos: 0.6, lamp: 0.3 },
    wall: { ruin: 1, bays: 9, height: 5 }, fire: 'braseiro',
    dress({ put, back, lay }) {
      lay(inlay('andar-faixa', [8.9, 9.3], [3.1, 3.35]));
      back(scaffold(3.4, 2), -56, -0.9);
      back(scaffold(2.6, 1), 74, -0.7);
      const c = crane();
      back(c.object, 44, 0.4);
      for (const [i, [d, o]] of ([[-34, -0.8], [62, -1], [-82, -0.6], [30, -0.7]] as const).entries()) back(bricks(i * 7 + 2), d, o);
      put(bricks(40, 2), ...edge(112, 1.6), 0.4, -3.4);
      return (t) => { c.load.rotation.z = 0.07 * Math.sin(t * 0.9); c.load.rotation.x = 0.04 * Math.sin(t * 0.7 + 1); };
    },
    drift: drift(".'", ['#e8caa0', '#c9a680'], 90, 9, { size: [0.7, 1.1], glow: 0.6 }), fly: rise(3.4, 0.03),
  },
  { // II. Teares altos, urdidura vermelha e fiapos no ar.
    paint: {
      'andar-piso': { color: '#857a90', tint: '#6a5c78', mirror: 0.36 }, 'andar-parede': { color: '#83748e', tint: '#5f5270' }, 'andar-faixa': '#a88f9c', 'andar-pilar': '#a797ac', 'andar-enfeite': '#8a6a56', 'andar-pano': { color: '#cf2f4c', ink: [0.5, 1], glow: 0.14 }, 'andar-abismo': { color: '#5f4f78', core: '#8a749c' },
    },
    air: { sun: { color: '#f4d2d0', intensity: 2.73, from: [4.4, 3.3, 2.1] }, sky: { color: '#6a5c9c', ground: '#4c3a4c', intensity: 0.52 }, fill: { color: '#6a5cb0', intensity: 0.2 }, wet: 0.2, rain: 0, wind: [0.2, 0.1], fog: { density: 0.030, height: 0.9, patches: 0.35, color: '#8a6c8c' }, grade: { saturation: 1, contrast: 1.06, light: [1.02, 0.99, 1], shadow: [0.01, 0, 0.03] }, shafts: 0.06, halos: 0.9, lamp: 0.4 },
    wall: { ruin: 0.3, fill: (i) => (i % 3 === 0 ? 'andar-brilho' : null) }, fire: ['vidro-quente', '#ff9a6a'],
    dress({ put, back, lay }) {
      lay(inlay('andar-pano', [8.7, 9.2], [3.2, 3.32], [5.9, 6]));
      for (const d of [-58, -36, 36, 58]) back(loom(2.5, 3.8), d, -0.5);
      for (const d of [-47, 47, -69, 69]) back(banner(1.1, 3.4), d, 1.2, 5.2);
      for (const [i, d] of [-26, 26, -80, 80].entries()) back(spool(0.4, i % 2 === 0), d, 0);
      put(spool(0.5), ...edge(118, 1.6), 0.4, -3.4);
    },
    drift: drift("~'.", ['#e0556c', '#b8344c', '#f0b8c0'], 70, 11, { size: [0.9, 1.4] }), fly: float(4, 0.12),
  },
  { // III. A fornalha: pedra queimada, um rio de brasa em volta do piso e fagulhas subindo.
    paint: {
      'andar-piso': { color: '#8a787c', tint: '#64545c', mirror: 0.4 }, 'andar-parede': { color: '#7a5448', tint: '#4c3634' }, 'andar-faixa': '#8f6a58', 'andar-pilar': '#8a685c', 'andar-enfeite': '#7c7078', 'andar-brilho': { color: '#ff7a2c', core: '#ffe9a8', glow: 1.8 }, 'andar-fluxo': { color: '#ff6a20', core: '#ffe08c', glow: 1.5, detail: { size: [0.5, 0.5, 0.5], strength: 0.8, flow: [0.2, -0.5, 0.15] } }, 'andar-abismo': { color: '#7c2c18', core: '#e8713a', glow: 0.3 },
    },
    air: { sun: { color: '#ffb48a', intensity: 2.3, from: [-3.6, 4, 3.2] }, sky: { color: '#5f3f58', ground: '#7c3a22', intensity: 0.5 }, fill: { color: '#a04a38', intensity: 0.28 }, wet: 0.15, rain: 0, wind: [0.2, -0.3], fog: { density: 0.030, height: 1.2, patches: 0.35, color: '#8a4630' }, grade: { saturation: 1.02, contrast: 1.08, light: [1.04, 0.99, 0.94], shadow: [0.02, 0, 0.01] }, shafts: 0.04, halos: 1, lamp: 0.3 },
    wall: { ruin: 0.2, height: 4.6 }, fire: 'braseiro',
    dress({ back, lay }) {
      lay(inlay('andar-fluxo', [8.5, 9.15]));
      lay(inlay('andar-faixa', [8.3, 8.5], [9.15, 9.35], [3, 3.2]));
      for (const d of [-44, 44]) back(furnace(), d, 0.7);
      for (const d of [-72, 72]) back(fall(1.1, 3), d, 0.9);
    },
    drift: drift("*'.+", ['#ffb45a', '#ff7a30', '#ffe2a0'], 110, 4.2, { size: [0.8, 1.4], glow: 1 }), fly: rise(5, 0.05),
  },
  { // IV. A cisterna: um palmo de água em cima do piso, colunas que se veem duas vezes e quedas nos arcos.
    paint: {
      'andar-piso': { color: '#4f8f98', tint: '#3a727e', mirror: 0.8, fill: 0.42, gamma: 2.3 }, 'andar-parede': { color: '#6b939a', tint: '#466c76' }, 'andar-faixa': { color: '#9cc6c0', mirror: 0.5 }, 'andar-pilar': '#9cbfbe', 'andar-enfeite': '#6a9a90', 'andar-pano': '#4c8c90', 'andar-fluxo': { color: '#74d8d0', core: '#f4fffc', glow: 0.7 }, 'andar-abismo': { color: '#2c6474', core: '#5aa6b0' },
    },
    air: { sun: { color: '#c2f0ea', intensity: 2.08, from: [-3.8, 4.2, 3] }, sky: { color: '#4a86a0', ground: '#24505c', intensity: 0.55 }, fill: { color: '#3f7ca8', intensity: 0.22 }, wet: 1, rain: 0, wind: [0.1, 0.05], fog: { density: 0.035, height: 0.7, patches: 0.35, color: '#8cc4c8' }, grade: { saturation: 1.02, contrast: 1.05, light: [0.98, 1.01, 1.02], shadow: [0, 0.01, 0.02] }, shafts: 0.08, halos: 0.9, lamp: 0.4 },
    wall: { ruin: 0.15, fill: (i) => (i % 2 ? 'andar-fluxo' : null) }, fire: ['vidro-frio', '#7ff0e4'],
    dress({ put, back, lay }) {
      lay(inlay('andar-faixa', [9, 9.4], [4.4, 4.62]));
      for (const d of [-40, 40]) back(fall(1.7, 4), d, 0.5);
      for (const d of [-62, 62, -22, 22]) back(pillar(4.4, 0.42), d, -0.6);
      for (const [u, v] of PILLARS_IV) put(pillar(1.3, 0.5, true), u, v);
    },
    drift: drift(".'o", ['#d8fff8', '#8fe0d8'], 60, 3.4, { size: [0.7, 1.2] }), fly: (q, t) => [q(1) - 0.5, 5.4 * (1 - t * t), q(2) - 0.5, Math.min(1, t * 8, (1 - t) * 12) * 0.8],
  },
  { // V. A sala das tábuas: assoalho, estantes até o alto e folhas soltas que não pousam.
    paint: {
      'andar-tabua': { color: '#96704e', tint: '#744f36', mirror: 0.3 }, 'andar-piso': { color: '#9a8a72', tint: '#7c6c58' }, 'andar-parede': { color: '#94826a', tint: '#6f5e4c' }, 'andar-faixa': '#cbb088', 'andar-pilar': '#a98a66', 'andar-enfeite': '#7c5a40', 'andar-pano': '#e6d6b2', 'andar-brilho': { color: '#ffca78', core: '#fff6da' }, 'andar-abismo': { color: '#6c6088', core: '#9c8cac' },
    },
    air: { sun: { color: '#ffe0ae', intensity: 2.60, from: [4.6, 3.4, 1.8] }, sky: { color: '#7470a4', ground: '#5c4636', intensity: 0.5 }, fill: { color: '#6a68b0', intensity: 0.2 }, wet: 0.2, rain: 0, wind: [0.15, 0], fog: { density: 0.020, height: 1.2, patches: 0.35, color: '#c4a27c' }, grade: { saturation: 0.98, contrast: 1.05, light: [1.03, 1, 0.95], shadow: [0.01, 0.002, 0.02] }, shafts: 0.09, halos: 1, lamp: 0.35 },
    wall: { ruin: 0, fill: (i, away) => (away > 0.6 && i % 2 ? 'andar-brilho' : null) }, floor: 'andar-tabua', fire: ['vidro-quente', '#ffc274'],
    dress({ put, back, lay }) {
      lay(inlay('andar-faixa', [8.9, 9.15], [9.3, 9.4], [3, 3.1], [3.3, 3.55]));
      for (const [i, d] of [-62, -46, -30, 30, 46, 62].entries()) back(shelf(i + 3, 2.6, 4.1 - 0.5 * (i % 2)), d, -0.2);
      back(desk(), 79, -1.1);
      back(desk(), -79, -1.1);
      put(shelf(20, 2.2, 1.5), ...edge(-122, 1.8), 0.3, -3.4);
    },
    drift: drift('=#o', ['#f4e8c8', '#d8c49a', '#fff8e4'], 44, 13, { size: [1.2, 2], glow: 0.7 }), fly: float(4.6, 0.16),
  },
  { // VI. Os jardins: grama, canteiros, ramos que descem da muralha e pétalas.
    paint: {
      'andar-piso': { color: '#aaa890', tint: '#8c9870' }, 'andar-parede': { color: '#b0ab92', tint: '#83906a' }, 'andar-faixa': '#d2cdb4', 'andar-pilar': '#cdc8b0', 'andar-enfeite': '#8a7a5c', 'andar-pano': '#dc86a2', 'andar-brilho': { color: '#e6f59a', core: '#fffff0' }, 'andar-abismo': { color: '#a8bccc', core: '#eef6fa', ink: [0.08, 0.6] },
    },
    air: { sun: { color: '#fff0c8', intensity: 3.51, from: [-4, 3.8, 3] }, sky: { color: '#8aaede', ground: '#66724c', intensity: 0.72 }, fill: { color: '#7c9cd0', intensity: 0.22 }, wet: 0, rain: 0, wind: [0.4, 0.1], fog: { density: 0.020, height: 0.8, patches: 0.35, color: '#cfe0d4' }, grade: { saturation: 0.98, contrast: 1.04, light: [1.02, 1.01, 0.97], shadow: [0.004, 0.01, 0.02] }, shafts: 0.06, halos: 0.6, lamp: 0.25 },
    wall: { ruin: 0.6 }, floor: 'andar-relva', fire: ['vidro-quente', '#ffd890'],
    dress({ site, put, back, lay }) {
      lay(inlay('andar-piso', [0, 3.4], [7.4, 8.3]));
      lay(inlay('andar-faixa', [3.4, 3.66], [7.22, 7.4], [8.3, 8.48]));
      for (const [i, d] of [-60, -38, 38, 60].entries()) { back(planter(0.95), d, -0.9); back(tree(i * 5 + 3, 2.6, 3), d, -0.9, 0.5); }
      for (const [i, d] of [-74, -52, -28, 28, 52, 74].entries()) back(vines(i + 1, 1.9, 2.4 + (i % 2)), d, 1.45, 4.8 - 0.8 * (i % 2));
      for (let i = 0; i < 22; i++) { const a = wild(i) * 6.283, d = i % 2 ? 5.4 + wild(i + 9) * 1.4 : 9 + wild(i + 9) * 0.9; site.plant(i % 3 ? grass(i, 0.26) : flowers(i, i % 2 ? 'branca' : 'roxa', 6, 0.4), Math.sin(a) * d, Math.cos(a) * d); }
      put(planter(0.8), ...edge(118, 1.7), 0, -3.4);
    },
    drift: drift('*o~', ['#f0b4c6', '#ffe0ea', '#dc86a2'], 60, 10, { size: [0.9, 1.4], glow: 0.7 }), fly: float(4.4, 0.16),
  },
  { // VII. O carrilhão: sinos em cavaletes, chapas de bronze e o sol se pondo entre os arcos.
    paint: {
      'andar-piso': { color: '#7f7c8c', tint: '#625c70', mirror: 0.5, size: [0.96, 0.96] }, 'andar-parede': { color: '#7c7488', tint: '#5a5068' }, 'andar-faixa': '#c9a468', 'andar-pilar': '#9a90a0', 'andar-enfeite': { color: '#d8983f', core: '#ffe6ae', glow: 0.12, mirror: 0.4 }, 'andar-pano': '#8c4658', 'andar-abismo': { color: '#a85c4c', core: '#f2ac7a' },
    },
    air: { sun: { color: '#ffc08c', intensity: 3.25, from: [4.6, 2.7, 1.6] }, sky: { color: '#7c64a8', ground: '#5c3a34', intensity: 0.56 }, fill: { color: '#7a5cb0', intensity: 0.24 }, wet: 0.35, rain: 0, wind: [0.6, 0], fog: { density: 0.025, height: 0.9, patches: 0.35, color: '#d08a68' }, grade: { saturation: 1.02, contrast: 1.06, light: [1.05, 0.99, 0.94], shadow: [0.014, 0, 0.03] }, shafts: 0.07, halos: 0.8, lamp: 0.3 },
    wall: { ruin: 0.35, height: 5.8 }, fire: 'braseiro',
    dress({ back, lay }) {
      lay(inlay('andar-enfeite', [8.9, 9.1], [6.1, 6.2], [3, 3.2]));
      const swings: { o: Object3D; pace: number; far: number }[] = [];
      for (const [d, r, h] of [[-46, 0.95, 3.7], [46, 0.95, 3.7], [-69, 0.62, 2.7], [69, 0.62, 2.7], [-25, 0.5, 2.5], [25, 0.5, 2.5]] as const) { back(trestle(r * 3, h), d, -0.4); swings.push({ o: back(bell(r), d, -0.4, h - 0.15), pace: 1.5 / Math.sqrt(r), far: 0.2 }); }
      return (t) => { for (const [i, s] of swings.entries()) s.o.children.forEach((c) => { c.rotation.z = s.far * Math.sin(t * s.pace + i * 1.3); }); };
    },
    drift: drift(".'", ['#ffc890', '#ff9e60'], 70, 8, { size: [0.7, 1.1] }), fly: rise(4, 0.05),
  },
  { // VIII. O observatório: pedra da cor da noite que reflete, cartas de estrelas no chão e a esfera girando.
    paint: {
      'andar-piso': { color: '#7674a4', tint: '#565384', mirror: 0.62, size: [1.5, 1.3] }, 'andar-parede': { color: '#7d78a8', tint: '#5a5588' }, 'andar-faixa': { color: '#d8c890', glow: 0.1 }, 'andar-pilar': '#a8a2cc', 'andar-enfeite': '#d6bf82', 'andar-pano': '#54469c', 'andar-brilho': { color: '#a98cff', core: '#ffffff' }, 'andar-abismo': { color: '#352c6c', core: '#8a7cd8' },
    },
    air: { sun: { color: '#dcd8ff', intensity: 2.73, from: [-4, 3.6, 2.4] }, sky: { color: '#5c56a8', ground: '#36325c', intensity: 0.56 }, fill: { color: '#5a4cc0', intensity: 0.2 }, wet: 0.5, rain: 0, wind: [0.1, 0.1], fog: { density: 0.015, height: 0.7, patches: 0.35, color: '#6c60b8' }, grade: { saturation: 1.03, contrast: 1.06, light: [1, 0.99, 1.04], shadow: [0.004, 0, 0.034] }, shafts: 0.06, halos: 1, lamp: 0.6 },
    wall: { ruin: 0.8, height: 5 }, fire: ['vidro-frio', '#a898ff'],
    dress({ back, lay }) {
      lay(inlay('andar-faixa', [9, 9.12], [6.4, 6.5], [2.9, 3]));
      for (const [i, [u, v, r]] of ([[-5.2, 1.4, 2.2], [5, -2.2, 2.3], [0.8, 5.2, 2], [-2.4, -5.4, 1.9], [0, 0, 1.6]] as const).entries()) lay(starChart(i * 13 + 5, r), u, v);
      const big = armillary(1.8), small = armillary(1.05);
      back(big.object, -40, -0.3);
      back(small.object, 58, -0.5);
      back(telescope(), 34, -0.8);
      back(telescope(), -68, -0.8);
      return (t) => { for (const [k, a] of [big, small].entries()) a.rings.forEach((r, i) => { r.rotation.y = t * (0.35 - 0.12 * i) * (k ? -1.4 : 1) + i; r.rotation.x = 0.5 * i + 0.3 * Math.sin(t * 0.3 + i); }); };
    },
    drift: drift("*.+'", ['#ffffff', '#c0aaff', '#8f78f0'], 80, 9, { size: [0.7, 1.5], glow: 1 }), fly: (q, t) => [q(1) - 0.5, 0.3 + 4.6 * q(4) + 0.1 * Math.sin(t * 6 + q(3) * 6), q(2) - 0.5, Math.max(0, Math.sin(t * Math.PI)) * (0.5 + 0.5 * q(5))],
  },
  { // IX. A corte rubi: piso escuro e polido, tapete até o trono, estandartes e velas.
    paint: {
      'andar-piso': { color: '#7c6470', tint: '#54404c', mirror: 0.66, size: [1.3, 1.3] }, 'andar-parede': { color: '#7a4c54', tint: '#4e2f3a' }, 'andar-faixa': '#c8a260', 'andar-pilar': '#a8807a', 'andar-enfeite': { color: '#e0b654', core: '#fff0c0', glow: 0.12 }, 'andar-pano': { color: '#b8203c', glow: 0.1 }, 'andar-brilho': { color: '#ffb070', core: '#fff0d0' }, 'andar-abismo': { color: '#4c1a30', core: '#8c3850' },
    },
    air: { sun: { color: '#ffdcc8', intensity: 2.86, from: [4.4, 3.4, 2.2] }, sky: { color: '#74405c', ground: '#3c1c2c', intensity: 0.5 }, fill: { color: '#8a3a68', intensity: 0.22 }, wet: 0.4, rain: 0, wind: [0.1, 0], fog: { density: 0.020, height: 0.8, patches: 0.35, color: '#8c4c5c' }, grade: { saturation: 1.02, contrast: 1.07, light: [1.03, 0.99, 0.98], shadow: [0.016, 0, 0.016] }, shafts: 0.06, halos: 1, lamp: 0.4 },
    wall: { ruin: 0, height: 6 }, fire: ['vidro-quente', '#ff9c70'],
    dress({ put, back, lay }) {
      lay(inlay('andar-faixa', [8.9, 9.1], [9.25, 9.32]));
      lay(inlay('andar-pano', [0, 2.7]));
      lay(inlay('andar-enfeite', [2.7, 2.86], [1.5, 1.58]));
      for (const d of [-40, 40]) back(throne(), d, -0.7);
      for (const d of [-29, 29, -51, 51, -73, 73]) back(banner(1.2, 4), d, 1.15, 5.8);
      for (const d of [-21, 21, -58, 58, -78, 78]) back(candelabra(), d, -0.9);
      for (const d of [-124, 124]) put(banner(1.2, 2.4), ...edge(d, 0.95), 0, -0.4);
    },
    drift: drift('o*~', ['#d83a54', '#f08c98', '#8c1c34'], 54, 11, { size: [0.9, 1.4] }), fly: float(4.4, 0.08),
  },
  { // X. O topo: sem muralha, pedra clara por assentar, blocos que sobem sozinhos e um mar de nuvens.
    paint: {
      'andar-piso': { color: '#c4b08a', tint: '#a48c68', mirror: 0.36 }, 'andar-parede': { color: '#c8a87e', tint: '#a07c58' }, 'andar-faixa': '#ecd8a8', 'andar-pilar': '#e4d2aa', 'andar-enfeite': '#a8845a', 'andar-pano': '#f0e2bc', 'andar-brilho': { color: '#ffd970', core: '#ffffff' }, 'andar-abismo': { color: '#d8ae88', core: '#fff0d4', ink: [0.1, 0.72], glow: 0.1 },
    },
    air: { sun: { color: '#ffe2a4', intensity: 3.90, from: [-4.6, 2.9, 1.8] }, sky: { color: '#8ea6e0', ground: '#8c6c4c', intensity: 0.74 }, fill: { color: '#8c94d8', intensity: 0.24 }, wet: 0.2, rain: 0, wind: [0.8, -0.1], fog: { density: 0.015, height: 0.8, patches: 0.35, color: '#f0d0a0' }, grade: { saturation: 1, contrast: 1.05, light: [1.05, 1.01, 0.94], shadow: [0.012, 0.004, 0.024] }, shafts: 0.09, halos: 0.8, lamp: 0.2 },
    wall: { ruin: 2.1, height: 3.6, reach: 1.5 }, fire: 'braseiro',
    dress({ put, back, lay, site }) {
      lay(inlay('andar-faixa', [8.9, 9.3], [6, 6.12], [3, 3.35]));
      lay(starChart(77, 2), 0, 0);
      const c = crane(6, 3.4);
      back(c.object, -52, 0.2);
      back(scaffold(3.2, 2), 50, -0.4);
      for (const [i, d] of [-28, 30, 72, -76].entries()) back(bricks(i * 11 + 3), d, -0.8);
      const stones = Array.from({ length: 16 }, (_, i) => { const deg = 95 + i * 11.3 + (i % 2) * 6, m = put(drifting(i * 6 + 1, 0.6 + 0.6 * wild(i)), ...edge(deg, 4.4 + 5 * wild(i + 3))); return { m, y: -4 + 9 * wild(i + 7), pace: 0.12 + 0.12 * wild(i + 5) }; });
      void site;
      return (t) => { c.load.rotation.z = 0.08 * Math.sin(t * 0.8); for (const s of stones) { s.m.position.y = ((s.y + 6 + t * s.pace) % 13) - 6; s.m.rotation.y = t * s.pace; } };
    },
    drift: drift("*'.+", ['#fff2c0', '#ffd97a', '#ffffff'], 90, 8, { size: [0.7, 1.4], glow: 1 }), fly: rise(5, 0.03),
  },
];
const PILLARS_IV = [[-5.6, 2.6], [5.6, 2.6]] as const;

// -------------------------------------------------------------------------------------------------------------- a montagem

/** O ar de um andar, para quem o mostra de fora. */
export const floorAir = (n: number): Air => SCENES[n - 1]!.air;
/** Monta o andar `n`, de 1 a 10. */
export function torre(engine: AsciiEngine, id: FloorId): Realm {
  const n = floorOf(id), scene = SCENES[n - 1]!, layout: Layout = { ...floorLayout(n), pillars: n === 4 ? PILLARS_IV.map(([u, v]) => [u, v, 0.62] as const) : [] }, site = new Site(engine, layout);
  const put: Stage['put'] = (o, u, v, turn = 0, y = 0) => site.mount(o, u, v, FACING + turn, y, FINE, LIT);
  const stage: Stage = {
    site, put,
    back: (o, deg, out = 0, y = 0) => { const [u, v] = edge(180 - deg, out); return put(o, u, v, (-deg * Math.PI) / 180, y); },
    lay: (o, u = 0, v = 0, y = 0.006) => site.lay(o, u, v, FACING, 'scenery', y),
    fire: (source, u, v) => { site.light(source, u, v, FACING); source.object.position.y = 0.34; return source; },
  };
  site.lay(deck(scene.floor ?? 'andar-piso'), 0, 0, FACING);
  put(drum(), 0, 0);
  put(rampart(scene.wall), 0, 0);
  // Quatro no parapeito e duas na ponte: sobram quatro das dez luzes para a lanterna, a foice, o chefe e as magias.
  for (const [i, deg] of [-128, 128, -50, 50].entries()) {
    const [u, v] = edge(180 - deg);
    stage.fire(scene.fire === 'braseiro' ? brazier(i + n, { height: 0.5, intensity: 8, distance: 9 }) : lamp(1.4, scene.fire[0], scene.fire[1], 7.5, 9), u, v);
  }
  for (const s of [-1, 1]) site.light(lamp(1.3, scene.fire === 'braseiro' || scene.fire[0] === 'vidro-quente' ? 'vidro-quente' : 'vidro-frio', scene.fire === 'braseiro' ? '#ffb066' : scene.fire[1], 5, 6.5), s * 1.82, R + 7.3, FACING);
  const move = scene.dress(stage), paint = dressing(n);
  site.swarm(new Tiles(15, scene.drift, scene.fly));
  const realm = site.finish(scene.air, [{ at: site.at(0.6, 1), up: 1.6, zoom: 90 }]);
  return {
    ...realm, zoom: [132, 132],
    enter() { for (const [name, def] of Object.entries(paint)) engine.materials.retune(name, def); },
    update(time, dt, hero) { realm.update(time, dt, hero); move?.(time); },
  };
}
