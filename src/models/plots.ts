/**
 * O que se colhe, de pé no chão do mundo: cada coisa tem a parte que ele leva (`up`) e a que fica (`left`), o toco, o cascalho ou os talos. São os
 * mesmos pés nos lugares de coleta e nos canteiros. E o que há no terreiro da casa dele: o canteiro, o fogão, a bancada e a árvore de maestria.
 *
 * As partes que se levam têm um pouco de brilho próprio: é por ele que se acha, no meio do mato, o que dá para colher.
 */
import { BoxGeometry, type BufferGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import type { Raw } from '../game/life';
import { bramble, leaf, mushroom, pumpkin } from './harvest';
import { part } from './lamps';
import { boulder, bush, clump, grass, tree } from './nature';
import { snowyPine } from './highland';
import { around, join, tube, v } from './parts';

const glow = (color: string, core: string, k = 0.24, glyphs = '*o8@'): AsciiMaterialDef => ({ glyphs, color, core, ink: [0.5, 1], variety: 0.4, contour: 0.5, crease: 0, glow: k });
/** Vão no fim da fila de materiais, como os de `harvest.ts`. */
export const PLOT_MATERIALS: Record<string, AsciiMaterialDef> = {
  'pe-folha': glow('#86c25a', '#c8f09a', 0.14, 'vY*%&'), 'pe-salvia': glow('#b9d4b0', '#e8f6e0', 0.2, 'vY*%&'), 'pe-amora': glow('#b070f0', '#ecd0ff', 0.4), 'pe-azul': glow('#7090ff', '#d8e4ff', 0.4), 'pe-branco': glow('#f2f4ec', '#ffffff', 0.3),
  'pe-ouro': glow('#f2ca62', '#ffe9a8', 0.26, "i!;:vY*W"), 'pe-lupulo': glow('#b4e86a', '#e4ffb0', 0.3), 'pe-laranja': glow('#f49a48', '#ffd6a0', 0.3), 'pe-rubro': glow('#ec5a62', '#ffc0b8', 0.45), 'pe-anis': glow('#eaa460', '#ffe0b0', 0.45), 'pe-ourico': glow('#dcc070', '#fff0b8', 0.3, '*x%+'),
  'pe-faisca': glow('#ffba52', '#fff0c0', 0.9), 'pe-frio': glow('#8ed4ff', '#eafaff', 0.7, '+x8'), 'pe-cobre': glow('#4adc9c', '#d8ffec', 0.55, '+x8'), 'pe-estrela': glow('#c8d8ff', '#ffffff', 1.2, '+x8'),
  'pe-betula': { glyphs: '.:=i!H#', color: '#ece6d8', ink: [0.3, 1], variety: 0.5, contour: 0.6, crease: 0, pattern: { kind: 'planks', size: [0.5, 0.16], strength: 0.8, relief: 0.2, tint: '#5f5a58' } },
  'pe-tora': { glyphs: '.:=oO0', color: '#cf9f66', ink: [0.3, 1], variety: 0.5, contour: 0.8, crease: 0.4 }, 'pe-telha': { glyphs: '=#%x', color: '#8088a8', ink: [0.25, 0.95], variety: 0.5, contour: 0.9, crease: 0.7 },
  'terra-fofa': { glyphs: `.,:;"~=`, color: '#8a6446', ink: [0.14, 0.85], gamma: 1.4, variety: 1.4, shade: 1, fill: 0.42, contour: 0.4, crease: 0, pattern: { kind: 'planks', size: [0.24, 1.6], strength: 0.9, relief: 0.7, grain: 0.7, tint: '#5d4232' } },
  'barro': { glyphs: '.:;=+xo8#', color: '#c07e5a', ink: [0.2, 0.95], variety: 0.6, contour: 0.8, crease: 0.4 }, 'botao-apagado': { glyphs: '.:o', color: '#8d8a84', ink: [0.4, 0.9], variety: 0.2, contour: 0.5, crease: 0 },
};
const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
/** A mesma peça, com outras tintas. */
const paint = (g: Group, names: Readonly<Record<string, string>>): Group => { g.traverse((o) => { const m = o as Mesh, now = (m.material as { name?: string } | undefined)?.name; if (now && names[now]) m.material = plain(names[now]!); }); return g; };
const group = (...all: (Mesh | Group)[]) => new Group().add(...all);
/** Um toco, com os anéis em cima. */
const stub = (r: number, bark: string) => group(part(join(new CylinderGeometry(r * 0.9, r * 1.2, 0.3, 11, 1, true).translate(0, 0.14, 0), ...around(4, (a) => new CapsuleGeometry(r * 0.24, r * 1.1, 2, 6).rotateZ(1.2).translate(r * 1.05, 0.03, 0).rotateY(a + 0.4))), bark), part(join(new CylinderGeometry(r * 0.9, r * 0.9, 0.02, 11).translate(0, 0.29, 0), new TorusGeometry(r * 0.5, 0.014, 4, 14).rotateX(Math.PI / 2).translate(0, 0.305, 0)), 'pe-tora'));
/** Cascalho: o que sobra de uma pedra que já deu o que tinha. */
const rubble = (seed: number, white = false) => group(part(join(...around(6, (a, i) => boulder(v(Math.cos(a) * 0.44, 0.03, Math.sin(a) * 0.4), v(0.17 + 0.05 * (i % 3), 0.14 + 0.04 * (i % 2), 0.16), seed + i * 5))), white ? 'pedra-neve' : 'pedra'));
const rock = (seed: number, size: number, white = false) => part(join(boulder(v(0, size * 0.12, 0), v(size * 1.05, size * 1.1, size * 0.95), seed), boulder(v(size * 0.8, size * 0.05, size * 0.45), v(size * 0.45, size * 0.5, size * 0.42), seed + 9), boulder(v(-size * 0.7, 0.02, size * 0.5), v(size * 0.36, size * 0.36, size * 0.34), seed + 21)), white ? 'pedra-neve' : 'pedra');
/** Talos cortados rente. */
const cut = (seed: number, material = 'capim') => grass(seed, 0.17, 7, material);
const spray = (n: number, make: (a: number, i: number) => BufferGeometry) => join(...around(n, make));
/** Espalha `n` cópias em volta do meio, a meia altura de uma moita. */
const dots = (n: number, r: number, low: number, high: number, make: (x: number, y: number, z: number, i: number) => BufferGeometry) => join(...Array.from({ length: n }, (_, i) => { const a = i * 2.4, k = Math.sqrt((i + 0.5) / n), y = high - (high - low) * k * k; return make(Math.cos(a) * r * (0.35 + 0.65 * k), y, Math.sin(a) * r * (0.35 + 0.65 * k), i); }));
/** Um pé de folhas: hastes que saem do meio, com folhas em pares. */
const herb = (n: number, high: number, long: number, wide: number) => spray(n, (a, i) => { const far = 0.16 + 0.09 * (i % 2), top = high * (0.8 + 0.1 * (i % 3)); return join(tube([v(0.03, 0), v(far * 0.6, top * 0.55), v(far, top)], 0.012, false, 6), ...[0.4, 0.65, 0.9, 1.05].flatMap((k, j) => [-1, 1].map((s) => leaf(0, 0, 0, s > 0 ? 0.5 : Math.PI - 0.5, long * (1.1 - 0.16 * j), wide).rotateY(s * 0.5).translate(far * k, top * Math.min(1, k), 0)))).rotateY(a); });
const crystal = (x: number, y: number, z: number, r: number, h: number, lean: number, turn: number) => join(new CylinderGeometry(r, r * 1.1, h, 6), new ConeGeometry(r, r * 1.8, 6).translate(0, h / 2 + r * 0.9, 0)).translate(0, h / 2, 0).rotateZ(lean).rotateY(turn).translate(x, y, z);

export interface Plot { readonly up: Group; readonly left: Group; /** Quanto ele balança quando colhem: árvore treme, erva se deita. */ readonly sway: number }
/** O que fica no chão é o próprio pé, e o que se leva são as frutas: num canteiro, primeiro cresce um, e no fim aparecem as outras. */
export const FRUITS: ReadonlySet<Raw> = new Set<Raw>(['castanha', 'amora', 'mirtilo', 'lupulo', 'azevinho', 'anis', 'liquen', 'abobora']);
const autumn = { folha: 'folha-outono' }, red = { folha: 'folha-rubra' };
/** Cada coisa de pé. `seed` só muda a forma. */
const PLOTS: Readonly<Record<Raw, (seed: number) => Plot>> = {
  betula: (s) => ({ up: paint(tree(s + 3, 3.1, 3), { tronco: 'pe-betula', folha: s % 2 ? 'folha-outono' : 'folha' }), left: stub(0.2, 'pe-betula'), sway: 0.05 }),
  castanha: (s) => ({ up: group(part(dots(15, 1.04, 1.72, 2.56, (x, y, z) => join(new IcosahedronGeometry(0.1, 1), ...around(7, (a, i) => new ConeGeometry(0.02, 0.13, 4).translate(0, 0.12, 0).rotateZ(1.1 * (i % 3) - 0.6).rotateY(a))).translate(x, y, z)), 'pe-ourico'), part(join(...around(5, (a, i) => new IcosahedronGeometry(0.085, 1).translate(Math.cos(a) * (0.6 + 0.12 * (i % 2)), 0.06, Math.sin(a) * 0.7))), 'pe-ourico')), left: paint(tree(s + 17, 2.8, 3), red), sway: 0.05 }),
  salgueiro: (s) => ({ up: group(part(join(...around(16, (a, i) => tube([v(0.05, 1.55), v(0.34, 2.05 + 0.1 * (i % 3)), v(0.74, 1.6), v(0.86 + 0.08 * (i % 2), 0.55 + 0.16 * (i % 3))], 0.035, false, 10).rotateY(a + s))), 'pe-folha'), part(clump(v(0, 1.86, 0), v(0.52, 0.34, 0.52), v(0, 1.6, 0), s, 1, 3), 'pe-folha')), left: group(part(join(tube([v(0, -0.05), v(0.06, 0.6), v(-0.03, 1.2), v(0.02, 1.62)], 0.17, false, 14), ...around(4, (a) => tube([v(0, 1.3), v(0.18, 1.6), v(0.26, 1.75)], 0.06, false, 6).rotateY(a))), 'tronco')), sway: 0.09 }),
  pinho: (s) => ({ up: snowyPine(s + 31, 3.1), left: stub(0.2, 'tronco'), sway: 0.05 }),
  platano: (s) => ({ up: paint(tree(s + 41, 3.1, 3), { tronco: 'pe-betula', ...autumn }), left: stub(0.21, 'pe-betula'), sway: 0.05 }),
  teixo: (s) => ({ up: group(paint(tree(s + 58, 2.9, 3), { folha: 'pinheiro' }), part(dots(20, 0.98, 1.72, 2.62, (x, y, z) => new IcosahedronGeometry(0.06, 1).translate(x, y, z)), 'pe-rubro')), left: stub(0.22, 'tronco'), sway: 0.05 }),
  salvia: (s) => ({ up: group(part(herb(9, 0.56, 0.15, 0.42), 'pe-salvia')), left: cut(s), sway: 0.3 }),
  hortela: (s) => ({ up: group(part(herb(10, 0.5, 0.14, 0.72), 'pe-folha'), part(spray(5, (a) => new SphereGeometry(0.028, 7, 5).translate(0.24, 0.42, 0).rotateY(a + 0.3)), 'pe-frio')), left: cut(s), sway: 0.3 }),
  amora: (s) => ({ up: group(part(dots(12, 0.52, 0.2, 0.7, (x, y, z) => bramble(x, y, z, 0.085)), 'pe-amora')), left: paint(bush(s + 3, 0.62), { arbusto: 'folha-rubra' }), sway: 0.16 }),
  mirtilo: (s) => ({ up: group(part(dots(18, 0.46, 0.18, 0.56, (x, y, z) => new IcosahedronGeometry(0.066, 1).translate(x, y, z)), 'pe-azul')), left: paint(bush(s + 7, 0.5), { arbusto: 'pinheiro' }), sway: 0.16 }),
  lupulo: (s) => ({ up: group(part(dots(14, 0.3, 0.5, 1.62, (x, y, z) => join(...[0, 1, 2].map((k) => new ConeGeometry(0.075 - 0.016 * k, 0.1, 7).rotateX(Math.PI).translate(0, -0.06 * k, 0))).translate(x, y, z)), 'pe-lupulo')), left: group(part(join(...[-1, 1].map((k) => tube([v(k * 0.4, 0), v(k * 0.12, 1.2), v(-k * 0.04, 1.75)], 0.026, false, 6)), new CylinderGeometry(0.02, 0.02, 0.6, 6).rotateZ(Math.PI / 2).translate(0, 0.7, 0)), 'tronco'), part(join(...[0, 1, 2, 3, 4, 5].map((i) => clump(v(0.16 * Math.sin(i * 2.4), 0.24 + 0.26 * i, 0.12 * Math.cos(i * 2.4)), v(0.22 - 0.015 * i, 0.17, 0.2), v(0, 0.24 + 0.26 * i, 0), s + i, 1, 2))), 'folha')), sway: 0.14 }),
  azevinho: (s) => ({ up: group(part(dots(15, 0.5, 0.2, 0.78, (x, y, z) => new IcosahedronGeometry(0.062, 1).translate(x, y, z)), 'pe-rubro')), left: paint(bush(s + 13, 0.64), { arbusto: 'pinheiro' }), sway: 0.16 }),
  anis: (s) => ({ up: group(part(dots(11, 0.5, 0.42, 0.98, (x, y, z, i) => join(...around(8, (a) => new SphereGeometry(0.075, 7, 5).scale(0.42, 1, 0.4).translate(0, 0.085, 0).rotateZ(a))).rotateX(-0.5).rotateY(i).translate(x, y, z)), 'pe-anis')), left: paint(bush(s + 19, 0.72), { arbusto: 'folha' }), sway: 0.16 }),
  liquen: (s) => ({ up: group(part(dots(9, 0.4, 0.2, 0.42, (x, y, z, i) => join(tube([v(0, 0), v(0.05, 0.16), v(0.02, 0.32)], 0.022, false, 5), tube([v(0.04, 0.14), v(-0.06, 0.24), v(-0.08, 0.32)], 0.018, false, 5), tube([v(0.04, 0.18), v(0.12, 0.24), v(0.14, 0.3)], 0.016, false, 5)).rotateY(i * 1.7).translate(x, y - 0.06, z)), 'pe-branco')), left: group(rock(s + 5, 0.42, true)), sway: 0.05 }),
  cogumelo: () => { const all = [mushroom(0, 0, 0, 0.2, 0.34), mushroom(0.3, 0, 0.12, 0.13, 0.22), mushroom(-0.26, 0, 0.16, 0.15, 0.24), mushroom(0.08, 0, -0.3, 0.12, 0.18), mushroom(-0.2, 0, -0.18, 0.1, 0.14)]; return { up: group(part(join(...all.map((m) => m.cap)), 'pe-azul'), part(join(...all.map((m) => m.foot)), 'pe-branco')), left: group(part(join(...[[0, 0.02, 0, 0.3], [0.34, 0.03, 0.1, 1.1], [-0.3, 0.03, 0.06, -0.5], [0.05, 0.03, -0.32, 0.8]].map(([x, y, z, a]) => new BoxGeometry(0.46, 0.05, 0.3).rotateX(0.06).rotateY(a!).translate(x!, y!, z!))), 'pe-telha')), sway: 0.2 }; },
  cevada: (s) => ({ up: grass(s + 5, 0.98, 13, 'pe-ouro'), left: cut(s, 'trigo'), sway: 0.34 }),
  trigo: (s) => ({ up: grass(s + 9, 0.88, 14, 'pe-ouro'), left: cut(s, 'trigo'), sway: 0.34 }),
  camomila: (s) => ({ up: group(grass(s + 2, 0.42, 8, 'pe-folha'), part(dots(9, 0.27, 0.36, 0.5, (x, y, z) => join(...around(6, (a) => new SphereGeometry(0.045, 6, 4).scale(1, 0.35, 0.6).translate(0.055, 0, 0).rotateY(a))).translate(x, y, z)), 'pe-branco'), part(dots(9, 0.27, 0.36, 0.5, (x, y, z) => new SphereGeometry(0.034, 7, 5).translate(x, y + 0.02, z)), 'pe-ouro')), left: cut(s), sway: 0.3 }),
  alho: (s) => ({ up: group(grass(s + 4, 0.56, 9, 'pe-folha'), part(join(...around(3, (a) => new SphereGeometry(0.09, 9, 7).translate(0.13, 0.05, 0).rotateY(a))), 'pe-branco')), left: cut(s), sway: 0.3 }),
  abobora: (s) => ({ up: group(part(pumpkin(0.32, 0.22), 'pe-laranja'), part(tube([v(0, 0.42), v(0.02, 0.52), v(0.09, 0.58)], 0.034, false, 6), 'tronco')), left: group(part(join(...around(6, (a, i) => leaf(0.12, 0.05 + 0.02 * (i % 2), 0, 0.25, 0.2, 0.8).rotateX(-0.7).rotateY(a + s))), 'folha')), sway: 0.06 }),
  pederneira: (s) => ({ up: group(rock(s + 4, 0.52), part(dots(6, 0.44, 0.24, 0.62, (x, y, z, i) => new OctahedronGeometry(1, 0).scale(0.06, 0.13, 0.05).rotateZ(i).translate(x, y, z)), 'pe-faisca')), left: rubble(s), sway: 0.04 }),
  ardosia: (s) => ({ up: group(part(join(...[0, 1, 2, 3, 4, 5].map((i) => new BoxGeometry(1.06 - 0.09 * i, 0.09, 0.72 - 0.05 * i).rotateZ(0.1).rotateY(0.5 * ((i * 5 + s) % 3) - 0.4).translate(0.05 * (i % 2), 0.06 + 0.1 * i, 0))), 'pe-telha'), part(join(...[1, 3, 5].map((i) => new BoxGeometry(0.4, 0.02, 0.03).rotateZ(0.1).translate(-0.1 + 0.05 * i, 0.12 + 0.1 * i, 0.3 - 0.03 * i))), 'pe-frio')), left: rubble(s), sway: 0.04 }),
  ferrofrio: (s) => ({ up: group(rock(s + 6, 0.54, true), part(dots(8, 0.5, 0.2, 0.68, (x, y, z, i) => new BoxGeometry(0.17, 0.17, 0.17).rotateY(i * 0.9).rotateX(i * 0.5).translate(x, y, z)), 'pe-frio')), left: rubble(s, true), sway: 0.04 }),
  malaquita: (s) => ({ up: group(rock(s + 8, 0.54), part(dots(10, 0.5, 0.18, 0.66, (x, y, z, i) => new IcosahedronGeometry(0.09 + 0.035 * (i % 3), 1).translate(x, y, z)), 'pe-cobre')), left: rubble(s), sway: 0.04 }),
  quartzo: (s) => ({ up: group(rock(s + 2, 0.42), part(join(crystal(0, 0.25, 0, 0.13, 0.52, 0.08, 0), crystal(0.18, 0.2, 0.12, 0.09, 0.36, -0.42, 0.4), crystal(-0.2, 0.2, 0.08, 0.1, 0.4, 0.46, 0.2), crystal(0.05, 0.2, -0.22, 0.08, 0.32, 0.3, 1.6), crystal(-0.06, 0.16, 0.28, 0.07, 0.22, -0.5, 1.2)), 'pe-estrela')), left: rubble(s), sway: 0.04 }),
};
export const plot = (r: Raw, seed: number): Plot => PLOTS[r](seed);

/** Um canteiro: terra revolvida em três leiras, dentro de quatro tábuas. */
export function bed(wide = 1.9, deep = 1.5): Group {
  return group(part(join(new BoxGeometry(wide - 0.1, 0.12, deep - 0.1).translate(0, 0.06, 0), ...[-1, 0, 1].map((i) => new CylinderGeometry(0.19, 0.19, wide - 0.16, 8, 1).rotateZ(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.12, i * (deep - 0.3) * 0.36))), 'terra-fofa'),
    part(join(...[-1, 1].flatMap((s) => [new BoxGeometry(wide, 0.17, 0.07).translate(0, 0.085, (s * deep) / 2), new BoxGeometry(0.07, 0.17, deep).translate((s * wide) / 2, 0.085, 0)]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => new BoxGeometry(0.1, 0.24, 0.1).translate((a * wide) / 2, 0.12, (b * deep) / 2)))), 'travessa'));
}
/** Onde os pés ficam num canteiro: as ervas, em fileiras; o que é moita, só três, que é o que cabe. */
export const ROWS: readonly (readonly [x: number, z: number])[] = [[-0.6, -0.42], [0, -0.42], [0.6, -0.42], [-0.32, 0.02], [0.32, 0.02], [-0.6, 0.46], [0, 0.46], [0.6, 0.46]];
export const FEW: readonly (readonly [x: number, z: number])[] = [[-0.56, 0.12], [0.06, -0.22], [0.58, 0.2]];
/** O fogão: um forno de barro com a boca para a frente, e a chapa do lado, com a panela. */
export function oven(): Group {
  const dome = new SphereGeometry(0.56, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  return group(part(join(new BoxGeometry(1.5, 0.52, 0.95).translate(0, 0.26, -0.45)), 'muro-claro'), part(join(dome.scale(1, 0.98, 0.86).translate(-0.24, 0.52, -0.46), new CylinderGeometry(0.11, 0.13, 0.62, 9).translate(-0.3, 1.24, -0.62)), 'barro'), part(join(new SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 0.5).translate(-0.24, 0.53, -0.02)), 'vidro-quente'), part(join(new CylinderGeometry(0.2, 0.17, 0.24, 14).translate(0.48, 0.66, -0.42), new TorusGeometry(0.2, 0.022, 5, 18).rotateX(Math.PI / 2).translate(0.48, 0.78, -0.42), new BoxGeometry(0.46, 0.04, 0.6).translate(0.48, 0.53, -0.42)), 'ferro-fundido'));
}
/** A bancada: um tampo grosso, o torno, o martelo e uma lamparina apagada. */
export function workbench(): Group {
  return group(part(join(new BoxGeometry(1.8, 0.11, 0.72).translate(0, 0.86, -0.4), ...[-0.8, 0.8].flatMap((x) => [-0.12, -0.68].map((z) => new BoxGeometry(0.12, 0.84, 0.12).translate(x, 0.42, z))), new BoxGeometry(1.6, 0.07, 0.5).translate(0, 0.24, -0.4)), 'viga'), part(join(new BoxGeometry(1.8, 0.7, 0.05).translate(0, 1.3, -0.74), ...[-0.86, 0.86].map((x) => new BoxGeometry(0.09, 0.8, 0.09).translate(x, 1.28, -0.74))), 'travessa'), part(join(new BoxGeometry(0.26, 0.17, 0.2).translate(0.62, 1.0, -0.24), new CylinderGeometry(0.03, 0.03, 0.36, 7).rotateX(Math.PI / 2).translate(0.62, 1.0, -0.06), new BoxGeometry(0.2, 0.09, 0.09).translate(-0.2, 0.96, -0.36), ...[-0.5, -0.2, 0.1].map((x, i) => new BoxGeometry(0.05, 0.36 - 0.05 * i, 0.03).translate(x, 1.34, -0.7))), 'ferro-fundido'), part(join(new CylinderGeometry(0.018, 0.018, 0.34, 6).rotateZ(Math.PI / 2).translate(-0.02, 0.945, -0.36), new CylinderGeometry(0.16, 0.18, 0.4, 10).translate(-0.62, 0.48, -0.36)), 'pe-tora'));
}
/** A árvore de maestria: um tronco com quatro galhos, um para cada ramo do ofício. Cada ponto aprendido acende um botão na ponta. */
export interface Sapling { readonly object: Group; readonly buds: Readonly<Record<'coleta' | 'terra' | 'cozinha' | 'bancada', readonly Mesh[]>>; readonly dark: Readonly<Record<'coleta' | 'terra' | 'cozinha' | 'bancada', readonly Mesh[]>> }
export function sapling(points: Readonly<Record<'coleta' | 'terra' | 'cozinha' | 'bancada', number>>): Sapling {
  const object = new Group(), look = { coleta: 'pe-folha', terra: 'pe-ouro', cozinha: 'pe-rubro', bancada: 'pe-estrela' } as const, buds = { coleta: [] as Mesh[], terra: [] as Mesh[], cozinha: [] as Mesh[], bancada: [] as Mesh[] }, dark = { coleta: [] as Mesh[], terra: [] as Mesh[], cozinha: [] as Mesh[], bancada: [] as Mesh[] };
  const wood: BufferGeometry[] = [tube([v(0, -0.06), v(0.05, 0.5), v(-0.04, 1.05), v(0.02, 1.5)], 0.12, false, 14), ...around(4, (a) => tube([v(0.04, 0.2), v(0.2, 0.06), v(0.36, -0.04)], 0.06, false, 6).rotateY(a + 0.5))];
  // De frente para quem olha, os quatro galhos abrem em leque.
  (['coleta', 'terra', 'cozinha', 'bancada'] as const).forEach((b, i) => {
    const a = -0.95 + i * 0.633, tip = v(Math.sin(a) * 1.35, 1.5 + 1.15 * Math.cos(a) * (i % 3 ? 1 : 0.82), 0.22 * (i % 2 ? 1 : -1)), mid = v(Math.sin(a) * 0.55, 1.42 + 0.42 * Math.cos(a), 0.1);
    wood.push(tube([v(0, 0.95 + 0.1 * i), mid, tip], 0.055, false, 12));
    for (let k = 0; k < points[b]; k++) {
      const t = 0.42 + (0.62 * k) / Math.max(1, points[b] - 1), side = (k % 2 ? 1 : -1) * (0.13 + 0.05 * (k % 3)), x = mid.x + (tip.x - mid.x) * t - Math.cos(a) * side, y = mid.y + (tip.y - mid.y) * t + Math.sin(a) * side + 0.05, z = mid.z + (tip.z - mid.z) * t + 0.09;
      const lit = part(join(new IcosahedronGeometry(0.095, 1).translate(x, y, z), ...around(5, (c) => new SphereGeometry(0.05, 6, 4).scale(1, 0.4, 0.6).translate(0.12, 0, 0).rotateZ(c).translate(x, y, z))), look[b]), off = part(new IcosahedronGeometry(0.05, 0).translate(x, y, z), 'botao-apagado');
      wood.push(tube([v(x + Math.cos(a) * side, y - Math.sin(a) * side - 0.05, z - 0.06), v(x, y, z)], 0.014, false, 3));
      buds[b].push(lit); dark[b].push(off);
      object.add(lit, off);
    }
  });
  object.add(part(join(...wood), 'pe-betula'));
  return { object, buds, dark };
}
