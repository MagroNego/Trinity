/**
 * As peças da Torre de Babel: a casca que todos os andares têm (plataforma sobre o abismo, ponte, muralha em arcos) e o que só um deles tem
 * (tear, fornalha, estantes, sinos, esfera das estrelas, trono, andaime). Tudo em medidas locais: +z é para quem olha, x é a direita.
 */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, OctahedronGeometry, Path, RingGeometry, Shape, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { Kit } from './kit';
import { part } from './lamps';

/** Raio do piso de um andar. */
export const FLOOR_R = 10.4;
/** Meia largura, em radianos, dos vãos do parapeito: a ponte na frente e a passagem no fundo. */
const GAP = 0.19;
/** De quanto em quanto a torre alarga para baixo. */
const DROP = 3.4;

/**
 * Os materiais da torre. São poucos, e cada andar os veste com outra paleta: o tipo do padrão (pedra solta, tábua, mato, fiada) é o que não
 * muda. As cores aqui são as do primeiro andar.
 */
export const TOWER_MATERIALS = {
  'andar-piso': { glyphs: ` .,'\`:;=+ox`, color: '#a38c70', ink: [0.1, 0.78], gamma: 1.9, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.3, contour: 0, pattern: { kind: 'cells', size: [1.15, 0.96], strength: 0.95, relief: 0.55, grain: 0.3, tint: '#8a7058' } },
  'andar-tabua': { glyphs: ` .,:;=+oxs`, color: '#8f6a49', ink: [0.12, 0.8], gamma: 1.7, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.24, contour: 0, pattern: { kind: 'planks', size: [0.34, 2.4], strength: 0.9, relief: 0.55, grain: 0.5, tint: '#71503a' } },
  'andar-relva': { glyphs: ` .,'\`:;"^vwyYV*`, color: '#7c9a58', ink: [0.1, 0.85], gamma: 2.7, variety: 2.4, shade: 1, fill: 0.3, contour: 0, pattern: { kind: 'tufts', size: [0.36, 0.25], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#9a9a56' } },
  'andar-parede': { glyphs: ' .:=+oxs8%#', color: '#b08259', ink: [0.1, 0.95], gamma: 1.2, variety: 0.7, fill: 0.34, shade: 1, contour: 0.5, crease: 0.3, pattern: { kind: 'stones', size: [0.62, 0.24], strength: 0.85, relief: 0.6, tint: '#86593f' } },
  'andar-faixa': { glyphs: '.:=+oxs8', color: '#cdb08a', ink: [0.2, 0.92], variety: 0.4, fill: 0.3, shade: 1, mirror: 0.3, contour: 0.4, crease: 0.3 },
  'andar-pilar': { glyphs: '.:=+oxs8', color: '#c8a57c', ink: [0.24, 1], variety: 0.4, fill: 0.3, contour: 1, crease: 0.4 },
  'andar-enfeite': { glyphs: '=+ox8', color: '#9c754c', ink: [0.4, 1], variety: 0.3, fill: 0.25, contour: 1, crease: 0.4 },
  'andar-pano': { glyphs: '=+x#', color: '#b98048', ink: [0.4, 1], variety: 0.2, fill: 0.3, contour: 0.8, crease: 0 },
  'andar-brilho': { glyphs: '=o8', color: '#ffc879', core: '#fff3d2', ink: [0.8, 1], variety: 0.3, contour: 0, crease: 0, glow: 1.4 },
  'andar-fluxo': { glyphs: ' .:~=o', color: '#d8a868', core: '#fff0d0', ink: [0.2, 0.95], variety: 0.6, contour: 0, crease: 0, hold: 0.35, fill: 0.6, glow: 0.4, detail: { size: [0.3, 0.7, 0.3], strength: 0.9, flow: [0, -1.6, 0] } },
  'andar-abismo': { glyphs: " .,:~'", color: '#a58b7a', core: '#d9c3b0', ink: [0.04, 0.5], variety: 1.4, shade: 1, contour: 0, crease: 0, hold: 0.4, fill: 0.7, detail: { size: [6, 6, 4], strength: 0.95, flow: [0.25, 0, 0.12] } },
} as const satisfies Record<string, AsciiMaterialDef>;
export type Slot = keyof typeof TOWER_MATERIALS;

const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const tube = (x: number, y: number, z: number, top: number, low: number, h: number, sides = 12) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
const ball = (x: number, y: number, z: number, r: number, tall = 1) => bare(new SphereGeometry(r, 12, 9).scale(1, tall, 1).translate(x, y, z));
const gem = (x: number, y: number, z: number, r: number) => bare(new OctahedronGeometry(r, 0).scale(1, 1.7, 1).translate(x, y, z));
const hoop = (r: number, thick: number, sides = 44) => bare(new TorusGeometry(r, thick, 6, sides));
const slab = (s: Shape, z: number, deep: number) => { const g = new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, z); g.clearGroups(); return bare(g); };
const lathe = (points: readonly (readonly [number, number])[], from = 0, sweep = Math.PI * 2, sides = 72) => { const g = new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides, from, sweep).toNonIndexed(); g.computeVertexNormals(); return bare(g); };
const ring = (a: number, b: number, y: number) => bare(new RingGeometry(a, b, 80).rotateX(-Math.PI / 2).translate(0, y, 0));
const arch = (x: number, low: number, spring: number, half: number): Shape => new Shape().moveTo(x - half, low).lineTo(x + half, low).lineTo(x + half, spring).absarc(x, spring, half, 0, Math.PI, false).lineTo(x - half, low);
const frame = (x: number, low: number, spring: number, half: number, wide: number): Shape => {
  const s = arch(x, low, spring, half + wide);
  s.holes.push(new Path().moveTo(x - half, low).lineTo(x - half, spring).absarc(x, spring, half, Math.PI, 0, true).lineTo(x + half, low).lineTo(x - half, low));
  return s;
};
export const add = (g: Group, material: string, ...parts: BufferGeometry[]): Mesh => { const m = part(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, material); g.add(m); return m; };
/** Anel no chão, para o piso de um andar. */
export const inlay = (material: string, ...rings: readonly (readonly [inner: number, outer: number])[]): Mesh => part(mergeGeometries(rings.map(([a, b]) => ring(a, b, 0))), material);

// ----------------------------------------------------------------------------------------------------------------- a casca

/** O que não faz sombra nem muda de lugar: piso, terraço de baixo, abismo. */
export function deck(floor: Slot): Group {
  const g = new Group(), R = FLOOR_R;
  add(g, floor, ring(0, R + 0.4, 0));
  add(g, 'andar-piso', ring(R + 0.8, R + 3.3, -DROP), bare(new BoxGeometry(3.3, 0.01, 7.2).translate(0, 0.002, R + 3.7)));
  add(g, 'andar-abismo', bare(new RingGeometry(R + 2, 90, 48).rotateX(-Math.PI / 2).translate(0, -10, 0)));
  return g;
}
/** Parapeito, tambor, terraço de baixo e ponte. */
export function drum(): Group {
  const g = new Group(), k = new Kit(), R = FLOOR_R, side = Math.PI - 2 * GAP;
  for (const from of [GAP, Math.PI + GAP]) add(g, 'andar-faixa', lathe([[R + 0.3, 0], [R + 0.3, 0.3], [R + 0.36, 0.36], [R + 0.8, 0.36], [R + 0.88, 0.28], [R + 0.88, 0]], from, side, 40));
  add(g, 'andar-parede', lathe([[R + 1.05, -DROP], [R + 0.8, 0]]), lathe([[R + 3.7, -DROP * 2.6], [R + 3.3, -DROP]]));
  add(g, 'andar-faixa', lathe([[R + 3.3, -DROP], [R + 3.3, -DROP + 0.3], [R + 3.7, -DROP + 0.3], [R + 3.8, -DROP - 0.1]]));
  // Merlões no terraço de baixo, só onde a câmera vê.
  for (let i = -9; i <= 9; i++) { const a = (i + 0.5) * 0.115; if (Math.abs(a) > 0.2) k.within(a, Math.sin(a) * (R + 3.5), Math.cos(a) * (R + 3.5), (b) => b.box('andar-pilar', -0.36, -DROP + 0.3, -0.2, 0.36, -DROP + 0.95, 0.2)); }
  // A ponte: laje, guarda-corpo baixo e um arco que a segura.
  const z0 = R + 0.3, z1 = R + 7.4;
  k.box('andar-parede', -1.75, -0.55, z0, 1.75, -0.01, z1);
  for (const s of [-1, 1]) {
    k.box('andar-faixa', s * 1.82 - 0.17, -0.62, z0 + 0.3, s * 1.82 + 0.17, 0.42, z1);
    for (const z of [z0 + 0.3, (z0 + z1) / 2, z1]) { k.box('andar-pilar', s * 1.82 - 0.26, -0.7, z - 0.26, s * 1.82 + 0.26, 0.78, z + 0.26); k.taper('andar-faixa', s * 1.82, z, 0.78, 0.32, 0.98, 0.12); }
  }
  k.box('andar-parede', -1.4, -12, z1 - 1.2, 1.4, -0.55, z1 - 0.1);
  g.add(...k.build());
  return g;
}

export interface WallOptions {
  height?: number;
  /** Quantos vãos, de uma ponta à outra. */
  bays?: number;
  /** Meia abertura da muralha em volta do fundo, em radianos. */
  reach?: number;
  /** O quanto as pontas desabaram, de 0 a 1. */
  ruin?: number;
  /** O que se vê por dentro de cada arco: aceso, água caindo, pano, ou nada. */
  fill?: (i: number, away: number) => Slot | null;
}
/** Meia muralha em arcos no fundo do andar, com o vão da passagem no meio. */
export function rampart({ height = 5.4, bays = 9, reach = 1.62, ruin = 0.5, fill = () => null }: WallOptions = {}): Group {
  const g = new Group(), k = new Kit(), Rw = FLOOR_R + 1.9, first = 0.27, step = (reach - first) / Math.floor(bays / 2), made: Partial<Record<Slot, BufferGeometry[]>> = {}, keep = (s: Slot, b: BufferGeometry) => (made[s] ??= []).push(b);
  for (const s of [-1, 1]) for (let i = 0; i < Math.floor(bays / 2); i++) {
    const a = Math.PI - s * (first + (i + 0.5) * step), w = 2 * Rw * Math.tan(step / 2), away = (i + 0.5) / Math.floor(bays / 2), cut = ruin * Math.max(0, away - 0.45) * 1.5, h = height * (1 - cut), broken = cut > 0.05, half = w * 0.3, spring = Math.min(height * 0.5, h - half - 0.7), turn = (o: BufferGeometry) => o.rotateY(a).translate(Math.sin(a) * Rw, 0, Math.cos(a) * Rw);
    // De frente para o centro: o lado de dentro da parede é o -z local, e a peça gira meia volta.
    const inward = (o: BufferGeometry) => turn(o.rotateY(Math.PI)), face = new Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0);
    if (broken) for (let j = 6; j >= 0; j--) face.lineTo(-w / 2 + (w * j) / 6, h + (wild(i * 9 + j + s * 40) - 0.5) * 0.9 * (0.4 + cut)); else face.lineTo(w / 2, h).lineTo(-w / 2, h);
    if (spring > 1.2) {
      face.holes.push(new Path().moveTo(-half, 0.5).lineTo(-half, spring).absarc(0, spring, half, Math.PI, 0, true).lineTo(half, 0.5).lineTo(-half, 0.5));
      keep('andar-pilar', inward(slab(frame(0, 0.5, spring, half, 0.16), 0.3, 0.12)));
      const inside = fill(i * 2 + (s > 0 ? 1 : 0), away);
      if (inside) keep(inside, inward(slab(arch(0, 0.5, spring, half), 0.05, 0.05)));
    }
    keep('andar-parede', inward(slab(face, -0.3, 0.6)));
    if (!broken) keep('andar-faixa', inward(box(0, h + 0.12, 0.06, w + 0.1, 0.26, 0.86)));
    // A pilastra fica na junta de fora de cada vão.
    const b = Math.PI - s * (first + (i + 1) * step), p = h * (broken ? 0.8 : 1) + (broken ? 0 : 0.5);
    k.within(b + Math.PI, Math.sin(b) * (Rw - 0.1), Math.cos(b) * (Rw - 0.1), (q) => {
      q.box('andar-pilar', -0.36, 0, -0.42, 0.36, p, 0.42);
      q.box('andar-faixa', -0.48, 0, -0.54, 0.48, 0.42, 0.54);
      if (!broken) { q.box('andar-faixa', -0.46, p, -0.52, 0.46, p + 0.2, 0.52); q.taper('andar-pilar', 0, 0, p + 0.2, 0.34, p + 0.75, 0.05); }
    });
  }
  // Os dois montantes da passagem.
  for (const s of [-1, 1]) { const a = Math.PI - s * first; k.within(a + Math.PI, Math.sin(a) * (Rw - 0.2), Math.cos(a) * (Rw - 0.2), (q) => { q.box('andar-pilar', -0.46, 0, -0.52, 0.46, height + 0.7, 0.52); q.box('andar-faixa', -0.6, 0, -0.66, 0.6, 0.5, 0.66); q.box('andar-faixa', -0.6, height + 0.7, -0.66, 0.6, height + 0.95, 0.66); q.taper('andar-pilar', 0, 0, height + 0.95, 0.44, height + 1.9, 0.05); }); }
  for (const [slot, parts] of Object.entries(made)) add(g, slot, ...parts);
  g.add(...k.build());
  return g;
}

// ----------------------------------------------------------------------------------------------------- uma peça por andar

/** Coluna redonda com base e capitel. Cortada, acaba torta. */
export function pillar(height: number, r = 0.46, broken = false): Group {
  const g = new Group();
  add(g, 'andar-pilar', tube(0, 0.36 + (height - 0.36) / 2, 0, r * 0.86, r, height - 0.36, 14));
  add(g, 'andar-faixa', tube(0, 0.18, 0, r * 1.3, r * 1.45, 0.36, 14), ...(broken ? [] : [tube(0, height + 0.12, 0, r * 1.5, r * 1.05, 0.26, 14)]));
  return g;
}
/** Pilha de tijolos com alguns caídos em volta. */
export function bricks(seed: number, rows = 3): Group {
  const k = new Kit();
  for (let y = 0; y < rows; y++) for (let i = 0; i < 3 - Math.floor(y / 2); i++) for (let j = 0; j < 2; j++) k.within((wild(seed + y * 5 + i * 3 + j) - 0.5) * 0.2, (i - 1 + y * 0.12) * 0.46, (j - 0.5) * 0.3, (b) => b.box((y + i + j) % 3 ? 'andar-pilar' : 'andar-faixa', -0.2, y * 0.2, -0.13, 0.2, y * 0.2 + 0.18, 0.13));
  for (let i = 0; i < 4; i++) k.within(wild(seed + i * 7) * 3, (wild(seed + i) - 0.5) * 2.4, 0.5 + wild(seed + i * 3) * 0.7, (b) => b.box('andar-pilar', -0.2, 0, -0.13, 0.2, 0.18, 0.13));
  return new Group().add(...k.build());
}
/** Andaime de madeira: `w` de largura, `floors` tabuados. */
export function scaffold(w: number, floors: number, high = 1.9): Group {
  const k = new Kit(), top = floors * high;
  for (const x of [-w / 2, 0, w / 2]) for (const z of [-0.45, 0.45]) k.box('andar-enfeite', x - 0.055, 0, z - 0.055, x + 0.055, top + 0.7, z + 0.055);
  for (let f = 1; f <= floors; f++) { k.box('andar-tabua', -w / 2 - 0.25, f * high - 0.08, -0.55, w / 2 + 0.25, f * high, 0.55); k.box('andar-enfeite', -w / 2 - 0.1, f * high + 0.5, 0.42, w / 2 + 0.1, f * high + 0.58, 0.49); }
  for (let f = 0; f < floors; f++) k.beam('andar-enfeite', -w / 2, f * high + 0.1, 0, (f + 1) * high - 0.1, 0.46, 0.08, 0.05);
  return new Group().add(...k.build());
}
/** Guindaste de madeira; o bloco na ponta da corda balança. */
export function crane(high = 5.4, arm = 3): { object: Group; load: Group } {
  const object = new Group(), k = new Kit(), load = new Group();
  k.box('andar-enfeite', -0.14, 0, -0.14, 0.14, high, 0.14);
  k.box('andar-enfeite', -0.9, 0, -0.12, 0.9, 0.16, 0.12);
  k.box('andar-enfeite', -0.12, 0, -0.9, 0.12, 0.16, 0.9);
  k.beam('andar-enfeite', -1, high - 0.5, arm, high + 0.35, 0.02, 0.2, 0.16);
  k.beam('andar-enfeite', 0, high * 0.6, arm * 0.55, high + 0.02, 0, 0.12, 0.1);
  object.add(...k.build());
  load.position.set(arm - 0.1, high + 0.2, 0.1);
  add(load, 'andar-pano', box(0, -1.1, 0, 0.035, 2.2, 0.035), box(0, -2.55, 0.33, 0.07, 0.75, 0.04), box(0, -2.55, -0.33, 0.07, 0.75, 0.04));
  add(load, 'andar-pilar', box(0, -2.55, 0, 0.9, 0.6, 0.6));
  object.add(load);
  return { object, load };
}
/** Tear em pé: moldura, urdidura e o pano que já foi tecido, com um olho no meio. */
export function loom(w = 2.6, h = 3.6): Group {
  const g = new Group(), k = new Kit(), n = Math.round(w * 6);
  for (const s of [-1, 1]) { k.box('andar-enfeite', s * (w / 2 + 0.12) - 0.1, 0, -0.12, s * (w / 2 + 0.12) + 0.1, h + 0.3, 0.12); k.box('andar-enfeite', s * (w / 2 + 0.12) - 0.16, 0, -0.55, s * (w / 2 + 0.12) + 0.16, 0.18, 0.55); }
  k.box('andar-enfeite', -w / 2 - 0.4, h, -0.14, w / 2 + 0.4, h + 0.2, 0.14);
  k.box('andar-enfeite', -w / 2 - 0.2, 0.42, -0.12, w / 2 + 0.2, 0.58, 0.12);
  g.add(...k.build());
  add(g, 'andar-pano', ...Array.from({ length: n }, (_, i) => box(-w / 2 + (w * (i + 0.5)) / n, h * 0.72, 0, 0.03, h * 0.56, 0.03)), slab(new Shape().moveTo(-w / 2, 0.58).lineTo(w / 2, 0.58).lineTo(w / 2, h * 0.42).lineTo(w * 0.2, h * 0.5).lineTo(0, h * 0.44).lineTo(-w * 0.24, h * 0.52).lineTo(-w / 2, h * 0.46), -0.03, 0.06));
  add(g, 'andar-faixa', slab(new Shape().absellipse(0, h * 0.28, w * 0.26, h * 0.075, 0, Math.PI * 2, false, 0), 0.035, 0.03));
  add(g, 'andar-brilho', slab(new Shape().absarc(0, h * 0.28, h * 0.045, 0, Math.PI * 2, false), 0.07, 0.03));
  return g;
}
/** Carretel deitado ou em pé. */
export function spool(r = 0.42, lying = false): Group {
  const g = new Group(), w = r * 1.5;
  add(g, 'andar-enfeite', tube(0, 0.05, 0, r * 1.25, r * 1.25, 0.1, 16), tube(0, w + 0.05, 0, r * 1.25, r * 1.25, 0.1, 16));
  add(g, 'andar-pano', tube(0, w / 2 + 0.05, 0, r, r, w - 0.1, 16));
  const out = new Group().add(g);
  if (lying) { g.rotation.z = Math.PI / 2; g.position.set(w / 2, r * 1.25, 0); }
  return out;
}
/** Estandarte comprido, com a ponta recortada. A origem é a vara, no alto. */
export function banner(w = 1.1, h = 3.2, mark = true): Group {
  const g = new Group(), k = new Kit();
  k.box('andar-enfeite', -w / 2 - 0.18, -0.05, -0.05, w / 2 + 0.18, 0.05, 0.05);
  g.add(...k.build());
  add(g, 'andar-pano', slab(new Shape().moveTo(-w / 2, 0).lineTo(-w / 2, -h).lineTo(0, -h + w * 0.42).lineTo(w / 2, -h).lineTo(w / 2, 0), 0, 0.04));
  if (mark) add(g, 'andar-brilho', slab(new Shape().absarc(0, -h * 0.36, w * 0.2, 0, Math.PI * 2, false), 0.045, 0.02));
  return g;
}
/** Boca de forno: um corpo de pedra com a goela acesa, chaminé e um fio de metal que desce até a bacia. */
export function furnace(): Group {
  const g = new Group(), k = new Kit();
  k.box('andar-parede', -1.7, 0, -1.6, 1.7, 2.7, 0.2);
  k.taper('andar-parede', 0, -0.7, 2.7, 1.5, 4.4, 0.72);
  k.taper('andar-parede', 0, -0.7, 4.4, 0.72, 6.6, 0.6);
  k.box('andar-faixa', -1.86, 2.62, -1.7, 1.86, 2.86, 0.34);
  k.box('andar-faixa', -0.8, 6.5, -1.5, 0.8, 6.74, 0.1);
  k.box('andar-faixa', -1.86, 0, -1.7, 1.86, 0.3, 0.4);
  g.add(...k.build());
  add(g, 'andar-pilar', slab(frame(0, 0.5, 1.15, 0.86, 0.22), 0.15, 0.22));
  add(g, 'andar-brilho', slab(arch(0, 0.5, 1.15, 0.86), 0.21, 0.04));
  return g;
}
/** Queda de metal, água ou luz: uma cortina em `w` por `h`, com a boca de pedra de onde sai. */
export function fall(w: number, h: number): Group {
  const g = new Group();
  add(g, 'andar-fluxo', slab(new Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w * 0.44, h).lineTo(-w * 0.44, h), 0.5, 0.05));
  add(g, 'andar-pilar', box(0, h + 0.1, 0.2, w * 1.2, 0.3, 0.8), box(0, h + 0.62, -0.1, w * 1.4, 0.3, 0.6), ...[-1, 1].map((s) => box(s * w * 0.62, h + 0.35, 0.1, 0.2, 0.7, 0.7)));
  return g;
}
/** Estante alta de tábuas de barro e rolos. */
export function shelf(seed: number, w = 2.4, h = 3.8): Group {
  const k = new Kit(), rows = Math.round(h / 0.74), step = (h - 0.2) / rows;
  k.box('andar-enfeite', -w / 2, 0, -0.32, w / 2, h, -0.26);
  for (const s of [-1, 1]) k.box('andar-enfeite', s * w / 2 - 0.06, 0, -0.32, s * w / 2 + 0.06, h + 0.1, 0.3);
  for (let r = 0; r <= rows; r++) k.box('andar-enfeite', -w / 2, r * step, -0.32, w / 2, r * step + 0.07, 0.3);
  k.box('andar-faixa', -w / 2 - 0.14, h + 0.08, -0.4, w / 2 + 0.14, h + 0.26, 0.4);
  for (let r = 0; r < rows; r++) for (let x = -w / 2 + 0.12, i = 0; x < w / 2 - 0.2; i++) {
    const q = seed * 31 + r * 17 + i * 5, wide = 0.1 + 0.14 * wild(q), tall = step * (0.55 + 0.32 * wild(q + 1));
    if (wild(q + 2) > 0.14) k.box(wild(q + 3) < 0.45 ? 'andar-pano' : wild(q + 4) < 0.5 ? 'andar-pilar' : 'andar-faixa', x, r * step + 0.07, -0.2, x + wide, r * step + 0.07 + tall, 0.2);
    x += wide + 0.025;
  }
  return new Group().add(...k.build());
}
/** Mesa de escrever, com folhas e uma vela. */
export function desk(): Group {
  const g = new Group(), k = new Kit();
  k.box('andar-enfeite', -0.9, 0.78, -0.45, 0.9, 0.86, 0.45);
  for (const x of [-0.8, 0.8]) for (const z of [-0.36, 0.36]) k.box('andar-enfeite', x - 0.05, 0, z - 0.05, x + 0.05, 0.78, z + 0.05);
  k.within(0.2, -0.2, 0.05, (b) => b.box('andar-pano', -0.24, 0.86, -0.17, 0.24, 0.885, 0.17));
  k.within(-0.3, 0.35, 0.1, (b) => b.box('andar-pano', -0.2, 0.86, -0.15, 0.2, 0.93, 0.15));
  g.add(...k.build());
  add(g, 'andar-faixa', tube(0.68, 0.95, -0.2, 0.04, 0.05, 0.18, 8));
  add(g, 'andar-brilho', gem(0.68, 1.12, -0.2, 0.05));
  return g;
}
/** Canteiro redondo de pedra. */
export function planter(r = 0.8): Group {
  const g = new Group();
  add(g, 'andar-faixa', lathe([[r * 0.9, 0], [r, 0.12], [r * 0.95, 0.5], [r * 1.08, 0.6], [r * 0.9, 0.62], [r * 0.88, 0.45]], 0, Math.PI * 2, 20));
  add(g, 'andar-relva', bare(new CylinderGeometry(r * 0.9, r * 0.9, 0.02, 20).translate(0, 0.54, 0)));
  return g;
}
/** Cortina de ramos que desce de uma parede; a origem é o alto. */
export function vines(seed: number, w = 1.8, h = 2.6): Group {
  const g = new Group(), stems: BufferGeometry[] = [], buds: BufferGeometry[] = [];
  for (let i = 0; i < w * 6; i++) {
    const x = -w / 2 + i / 6, long = h * (0.45 + 0.55 * wild(seed + i * 3));
    for (let y = 0; y < long; y += 0.2) { const o = 0.08 * wild(seed + i + y * 7); stems.push(gem(x + o, -y, 0.05 + o, 0.075)); if (wild(seed * 3 + i * 5 + y * 11) > 0.9) buds.push(gem(x - o, -y - 0.05, 0.16, 0.06)); }
  }
  add(g, 'folha', ...stems);
  if (buds.length) add(g, 'andar-pano', ...buds);
  return g;
}
/** Sino pendurado; a origem é o eixo em que ele balança. */
export function bell(r: number): Group {
  const g = new Group(), o = (x: number, y: number) => [x * r, -y * r] as const;
  add(g, 'andar-enfeite', lathe([o(0, 0.1), o(0.42, 0.14), o(0.56, 0.5), o(0.66, 1.2), o(0.98, 1.92), o(0.94, 2), o(0, 1.86)], 0, Math.PI * 2, 24), ball(0, -2.08 * r, 0, 0.17 * r));
  add(g, 'andar-faixa', bare(new TorusGeometry(0.63 * r, 0.045 * r, 5, 26).rotateX(Math.PI / 2).translate(0, -1 * r, 0)), bare(new TorusGeometry(0.88 * r, 0.05 * r, 5, 26).rotateX(Math.PI / 2).translate(0, -1.66 * r, 0)));
  return g;
}
/** Cavalete de madeira para sinos: dois pés em A e a trave, a `h` do chão. */
export function trestle(w: number, h: number): Group {
  const k = new Kit();
  for (const s of [-1, 1]) k.within(Math.PI / 2, s * w / 2, 0, (b) => { b.beam('andar-pilar', -0.8, 0, 0, h, 0.08, 0.2, 0.18); b.beam('andar-pilar', 0.8, 0, 0, h, 0.08, 0.2, 0.18); b.box('andar-pilar', -0.55, h * 0.34, -0.06, 0.55, h * 0.34 + 0.14, 0.08); });
  k.box('andar-pilar', -w / 2 - 0.4, h - 0.12, -0.14, w / 2 + 0.4, h + 0.16, 0.14);
  return new Group().add(...k.build());
}
/** Esfera de anéis: cada um gira no seu passo. */
export function armillary(r = 1.7): { object: Group; rings: Group[] } {
  const object = new Group(), k = new Kit(), rings: Group[] = [];
  k.taper('andar-pilar', 0, 0, 0, 0.7, 0.3, 0.6);
  k.taper('andar-pilar', 0, 0, 0.3, 0.26, 0.9, 0.12);
  object.add(...k.build());
  for (const [i, s] of [1, 0.82, 0.64].entries()) {
    const g = new Group();
    g.position.y = 0.95 + r;
    add(g, 'andar-enfeite', hoop(r * s, 0.055));
    add(g, 'andar-brilho', gem(r * s, 0, 0, 0.09), gem(-r * s, 0, 0, 0.07));
    g.rotation.set(0.5 * i, 0.9 * i, 0.3);
    rings.push(g);
    object.add(g);
  }
  const heart = new Group();
  heart.position.y = 0.95 + r;
  add(heart, 'andar-brilho', ball(0, 0, 0, r * 0.2));
  object.add(heart);
  return { object, rings };
}
/** Luneta em tripé. */
export function telescope(): Group {
  const g = new Group(), k = new Kit(), tip = (o: BufferGeometry) => o.rotateX(-0.9).rotateY(-0.5).translate(0, 1.75, 0);
  for (const a of [0, 2.1, 4.2]) k.within(a, 0, 0, (b) => b.beam('andar-pilar', 0, 1.7, 0.7, 0, -0.03, 0.09, 0.07));
  g.add(...k.build());
  add(g, 'andar-enfeite', tip(tube(0, 0.5, 0, 0.2, 0.16, 1.4, 14).rotateX(Math.PI / 2 - 0.9)), tip(tube(0, -0.5, 0, 0.12, 0.12, 0.8, 12).rotateX(Math.PI / 2 - 0.9)));
  return g;
}
/** Estrelas ligadas por linhas, embutidas no chão. */
export function starChart(seed: number, r: number): Group {
  const g = new Group(), dots: BufferGeometry[] = [], lines: BufferGeometry[] = [], at = Array.from({ length: 6 }, (_, i) => new Vector2((wild(seed + i) - 0.5) * 2 * r, (wild(seed + i * 3 + 9) - 0.5) * 1.6 * r)).sort((a, b) => a.x - b.x);
  at.forEach((p, i) => {
    const s = 0.1 + 0.08 * wild(seed + i * 5);
    dots.push(bare(new RingGeometry(0, s, 8).rotateX(-Math.PI / 2).translate(p.x, 0, p.y)));
    const q = at[i + 1];
    if (q) lines.push(bare(new BoxGeometry(p.distanceTo(q) - 0.36, 0.002, 0.045).rotateY(-Math.atan2(q.y - p.y, q.x - p.x)).translate((p.x + q.x) / 2, 0, (p.y + q.y) / 2)));
  });
  add(g, 'andar-brilho', ...dots);
  add(g, 'andar-faixa', ...lines);
  return g;
}
/** Trono de espaldar alto, em três degraus. */
export function throne(): Group {
  const g = new Group(), k = new Kit();
  for (let i = 0; i < 3; i++) k.box('andar-pilar', -1.6 + i * 0.24, i * 0.18, -1 + i * 0.05, 1.6 - i * 0.24, (i + 1) * 0.18, 1.3 - i * 0.32);
  k.box('andar-parede', -0.72, 0.54, -0.6, 0.72, 1.2, 0.35);
  k.box('andar-pano', -0.56, 1.2, -0.45, 0.56, 1.32, 0.36);
  for (const s of [-1, 1]) { k.box('andar-enfeite', s * 0.72 - 0.11, 0.54, -0.6, s * 0.72 + 0.11, 1.72, 0.36); k.box('andar-enfeite', s * 0.72 - 0.1, 1.2, -0.68, s * 0.72 + 0.1, 3.5, -0.46); k.taper('andar-enfeite', s * 0.72, -0.57, 3.5, 0.13, 4.05, 0.02); }
  g.add(...k.build());
  add(g, 'andar-pano', slab(arch(0, 1.2, 2.7, 0.58), -0.6, 0.1));
  add(g, 'andar-enfeite', slab(frame(0, 1.2, 2.7, 0.58, 0.12), -0.62, 0.18), gem(0, 3.72, -0.55, 0.2));
  add(g, 'andar-brilho', slab(new Shape().absarc(0, 2.55, 0.17, 0, Math.PI * 2, false), -0.49, 0.03));
  return g;
}
/** Candelabro de chão, de cinco braços. */
export function candelabra(h = 1.9): Group {
  const g = new Group(), at = [-0.5, -0.27, 0, 0.27, 0.5];
  add(g, 'andar-enfeite', tube(0, 0.06, 0, 0.12, 0.26, 0.12, 12), tube(0, h * 0.45, 0, 0.035, 0.045, h * 0.9, 8), bare(new TorusGeometry(0.5, 0.032, 5, 20, Math.PI).rotateZ(Math.PI).translate(0, h, 0)), bare(new TorusGeometry(0.27, 0.03, 5, 16, Math.PI).rotateZ(Math.PI).translate(0, h, 0)));
  add(g, 'andar-faixa', ...at.map((x) => tube(x, h + 0.09, 0, 0.035, 0.035, 0.2, 7)));
  add(g, 'andar-brilho', ...at.map((x) => gem(x, h + 0.27, 0, 0.055)));
  return g;
}
/** Bloco que perdeu a pressa de cair: pedra solta que sobe devagar em volta do topo. */
export function drifting(seed: number, size = 0.8): Mesh {
  const g = bare(new BoxGeometry(size * (0.8 + wild(seed)), size * (0.5 + 0.4 * wild(seed + 1)), size * (0.7 + 0.5 * wild(seed + 2))));
  return part(g.rotateX(wild(seed + 3)).rotateZ(wild(seed + 4)), wild(seed + 5) < 0.6 ? 'andar-pilar' : 'andar-parede');
}
/** Um ponto da borda: ângulo a partir da frente, em graus, e distância além do piso. */
export const edge = (deg: number, out = 0.58): readonly [u: number, v: number] => { const a = (deg * Math.PI) / 180, r = FLOOR_R + out; return [Math.sin(a) * r, Math.cos(a) * r]; };
