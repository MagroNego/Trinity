/**
 * GUARDADO, FORA DO JOGO: a versão com carne, osso e sangue. Foi demais para Crowford, e espera uma área que a peça. Para usar: some `HOMUNCULO_MATERIALS` daqui à lista de
 * materiais de `game.ts`, e chame `twins`, `scorpion` ou `archer` no lugar do corpo do bicho. O jorro de sangue está em `SPILL`.
 *
 * Os homúnculos: quem o Instituto tentou trazer de volta. A luz rasgou a pessoa por dentro e a levantou de novo sem lembrar a ordem das partes. São corpos de gente, com
 * pele, músculo, osso e tendão, montados errado, e a falha é o corpo tentando se lembrar: por um instante uma parte aparece no lugar de outra.
 * Por código, de frente para +z, com a origem no chão. As medidas estão em metros.
 */
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, type Mesh, SphereGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { type Sign, STARS } from '../../world/crowford';
import { born, broken, loose, type Piece, pool, scatter, shaken, smooth, v, wild } from '../obscuros';
import { bare, type Beast, type Prey, skin } from '../quadruped';
import { flesh } from '../flesh';

const FLESH = { gamma: 1.2, shade: 1, contour: 0.95 } as const;
/** Entram no fim da fila de materiais. */
export const HOMUNCULO_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Pele de quem passou trinta anos sem sangue: cinza-lilás, manchada.
  'homunculo-pele': { ...FLESH, glyphs: '.:=+oxs8%', color: '#e6cfd2', ink: [0.1, 0.96], fill: 0.5, body: 0.72, glow: 0.07, variety: 0.35, crease: 0.55, pattern: { kind: 'cells', size: [0.26, 0.2], strength: 0.75, relief: 0.5, tint: '#94607c' } },
  // Músculo à mostra, em fibras.
  'homunculo-carne': { ...FLESH, glyphs: '~=+xs8&%', color: '#f03c46', core: '#ffa38c', ink: [0.18, 1], fill: 0.5, body: 0.74, variety: 0.5, crease: 0.8, glow: 0.24, pattern: { kind: 'cells', size: [0.05, 0.2], strength: 0.95, relief: 1, tint: '#7a1424' } },
  'homunculo-osso': { ...FLESH, glyphs: '.:=+xo8', color: '#efe3c6', core: '#fffaf0', ink: [0.12, 0.95], fill: 0.5, body: 0.6, variety: 0.2, crease: 0.6, glow: 0.08 },
  'homunculo-sangue': { glyphs: '~=oO8%', color: '#8d1022', core: '#ff4e58', ink: [0.12, 0.9], gamma: 1.4, fill: 0.62, body: 0.5, shade: 0.8, variety: 0.4, contour: 0.4, crease: 0.2, glow: 0.14 },
};

/** As cores do que voa quando a foice acerta. */
export const SPILL = ['#ff4a55', '#c81f33', '#8d1022', '#ffb0a0'] as const;
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const orb = (r: number, x = 0, y = 0, z = 0, tall = 1, deep = 1) => bare(new SphereGeometry(r, 10, 8).scale(1, tall, deep).translate(x, y, z));
const wave = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));
const hide = (...g: BufferGeometry[]) => skin(g, 'homunculo-pele'), raw = (...g: BufferGeometry[]) => skin(g, 'homunculo-carne'), ivory = (...g: BufferGeometry[]) => skin(g, 'homunculo-osso'), gore = (...g: BufferGeometry[]) => skin(g, 'homunculo-sangue');
const node = (...g: BufferGeometry[]) => skin(g, 'homunculo-estrela'), thread = (...g: BufferGeometry[]) => skin(g, 'homunculo-fio');
/** Poça de sangue: redonda e mole, com uns respingos em volta. */
function puddle(wide: number, deep: number, seed: number): BufferGeometry[] {
  const g = new CylinderGeometry(1, 1, 0.024, 26, 1), q = g.getAttribute('position');
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); if (Math.hypot(x, z) < 0.01) continue; const a = Math.atan2(z, x), r = 0.74 + 0.13 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 3 + seed * 2.3) + 0.06 * Math.sin(a * 5 + seed * 4.1); q.setXYZ(i, Math.cos(a) * r * wide, q.getY(i), Math.sin(a) * r * deep); }
  g.computeVertexNormals();
  return [bare(g), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.13 + seed, far = 0.95 + 0.35 * wild(i + seed); return orb(0.035 + 0.045 * wild(i * 3 + seed), Math.cos(a) * wide * far, 0, Math.sin(a) * deep * far, 0.22); })];
}
type Part = readonly [solid: readonly Mesh[], ghost: BufferGeometry];

/** Mão ou pé: a palma e os dedos, no número que for. Aponta para -y, com as costas para -z. */
function hand(fingers: number, long: number, seed: number, x = 0, y = 0, z = 0): BufferGeometry[] {
  return [flesh([[x, y, z], [x, y - 0.1, z + 0.01]], [0.045, 0.05], seed, 1.2), ...Array.from({ length: fingers }, (_, i) => { const a = (i - (fingers - 1) / 2) / Math.max(1, fingers - 1), s = a * 0.11, bend = 0.05 + 0.06 * wild(seed + i); return flesh([[x + s * 0.7, y - 0.12, z + 0.01], [x + s * 1.5, y - 0.12 - long * 0.5, z + bend], [x + s * 1.7, y - 0.12 - long * (0.8 + 0.3 * wild(seed * 3 + i)), z + bend * 0.4]], [0.019, 0.016, 0.006], seed + i); })];
}
const foot = (x: number, y: number, z: number, way: 1 | -1, seed: number) => flesh([[x, y, z], [x, y - 0.045, z + way * 0.09], [x, y - 0.06, z + way * 0.23]], [0.05, 0.05, 0.03], seed, 1.3);
/** O que escorre: um fio que desce e engrossa na ponta. */
const drip = (x: number, y: number, z: number, long: number, seed: number) => flesh([[x, y, z], [x + 0.01 * (wild(seed) - 0.5), y - long * 0.6, z + 0.004], [x, y - long, z + 0.006]], [0.008, 0.008, 0.016], seed);
/** Uma costela, da coluna para a frente. `open` diz quanto ela foi aberta para fora. */
const rib = (s: number, y: number, wide: number, open: number, seed: number) => flesh([[s * 0.03, y, -0.1], [s * wide, y + 0.01, -0.05], [s * (wide + 0.05 + 0.1 * open), y - 0.02, 0.08 + 0.05 * open], [s * (wide * 0.6 + 0.24 * open), y - 0.05, 0.17 + 0.07 * open]], [0.018, 0.02, 0.018, 0.008], seed);

/** A cabeça: um caroço de pele sem rosto, e a carta pregada em cima dele com quatro pregos. A origem é a base do pescoço. */
function nailed(sign: Sign, size: number, neck: number, seed: number): Part {
  const { at, lines } = STARS[sign], w = size, h = size * 1.5, k = w * 0.76, y0 = neck + 0.17, z0 = 0.155, dot = (i: number) => [at[i]![0] * k, y0 - at[i]![1] * k * 1.12] as const;
  // O signo é riscado com sangue, e não com tinta: preto no branco, de longe, viraria uma caveira.
  const ink = [...at.map((_, i) => orb(0.017, dot(i)[0], dot(i)[1], z0 + 0.016)), ...lines.map(([a, b]) => { const [ax, ay] = dot(a), [bx, by] = dot(b), l = Math.hypot(bx - ax, by - ay); return box(l, 0.013, 0.01).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, z0 + 0.014); })];
  const skull = flesh([[0, neck - 0.03, 0], [0, neck + 0.12, 0.01], [0, neck + 0.26, 0], [0, neck + 0.36, -0.02]], [0.09, 0.155, 0.15, 0.07], seed);
  // A pele foi aberta em volta da carta, e ficou assim.
  const wound = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, x = Math.max(-1, Math.min(1, Math.cos(a) * 1.35)) * w, y = Math.max(-1, Math.min(1, Math.sin(a) * 1.35)) * h; return orb(0.034 + 0.016 * wild(i + seed), x * 1.02, y0 + y * 1.02, z0 - 0.03); });
  const neckline = flesh([[0, -0.02, 0], [0.015, neck * 0.5, 0.015], [0, neck, 0]], [0.075, 0.05, 0.06], seed + 3);
  return [[hide(skull), raw(neckline, ...wound), skin([box(w * 2, h * 2, 0.02, 0, y0, z0)], 'homunculo-carta'), skin(ink, 'homunculo-carne'),
    gore(drip(-w * 0.5, y0 - h, z0 + 0.012, 0.16 + 0.1 * wild(seed), seed), drip(w * 0.2, y0 - h, z0 + 0.012, 0.09, seed + 1), drip(w * 0.72, y0 - h, z0 + 0.012, 0.2, seed + 2), drip(-w * 0.8, y0 + h * 0.8, z0 + 0.014, 0.18, seed + 4), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => orb(0.02, a! * w * 0.82, y0 + b! * h * 0.86, z0 + 0.012)))], skull.clone()];
}
/** Onde fica, no corpo inteiro, um ponto que é desta peça. É o que mantém uma coisa presa na outra. */
const on = (q: Piece, x: number, y: number, z: number): Vector3 => new Vector3(x * q.size.x, y * q.size.y, z * q.size.z).applyEuler(q.turn).add(q.at);
/**
 * O corpo se lembra errado. De tempos em tempos, por dois ou três quadros, duas partes trocam de lugar, e outra gira para onde junta nenhuma deixa. Nunca no meio de um golpe,
 * para ele continuar legível.
 */
function forget(p: readonly Piece[], f: Prey, clock: number, swaps: readonly (readonly [number, number])[], twist: readonly number[]): number {
  if (f.state === 'golpe' || f.state === 'nasce' || f.state === 'morto') return 0;
  const every = f.state === 'ferido' || f.state === 'aparado' ? 0.7 : 1.9, n = Math.floor(clock / every + f.side * 0.37), into = (clock / every + f.side * 0.37 - n) * every;
  if (into > 0.3) return 0;
  const [a, b] = swaps[Math.floor(wild(n * 1.7) * swaps.length)]!, one = p[a]!, two = p[b]!, at = one.at.clone(), turn = one.turn.clone();
  one.at.copy(two.at); one.turn.copy(two.turn); two.at.copy(at); two.turn.copy(turn);
  const q = p[twist[Math.floor(wild(n * 2.9) * twist.length)]!]!; q.turn.x += 2.4 * (wild(n * 3.3) < 0.5 ? -1 : 1); q.turn.z += 1.6 * (wild(n * 4.1) - 0.5);
  return 0.85;
}
/** Um espasmo: quase sempre nada, e de repente um tranco. */
const spasm = (clock: number, seed: number) => { const n = Math.floor(clock * 9), q = wild(n * 1.31 + seed); return q > 0.84 ? (wild(n * 2.7 + seed) - 0.5) * 2 : 0; };
const walking = (f: Prey) => f.state === 'anda' || f.state === 'retorna', weak = (f: Prey) => (f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : 0);
const end = (p: readonly Piece[], f: Prey, up: number) => { const k = loose(f); p.forEach((q, i) => { q.size.y *= Math.max(0.02, up); scatter(q, i, k); }); };

/** Uma perna de gente, do quadril para baixo: a coxa sem pele, o joelho no osso, a canela inteira. */
const leg = (seed: number, s: number, way: 1 | -1 = 1): Part => {
  const bone = flesh([[0, -0.4, 0.06], [0, -0.5, 0.07]], [0.05, 0.045], seed + 5), shin = flesh([[0, -0.47, 0.04], [s * 0.01, -0.64, 0.0], [0, -0.9, 0]], [0.062, 0.068, 0.036], seed + 2);
  return [[raw(flesh([[0, 0.03, 0], [s * 0.02, -0.18, 0.03], [0, -0.44, 0.04]], [0.09, 0.105, 0.062], seed)), ivory(bone), hide(shin, foot(0, -0.89, 0, way, seed + 3), flesh([[s * 0.04, 0.05, -0.02], [s * 0.05, -0.12, -0.05], [s * 0.03, -0.26, -0.03]], [0.08, 0.07, 0.03], seed + 7))], flesh([[0, 0, 0], [0, -0.45, 0.05], [0, -0.92, 0]], [0.1, 0.07, 0.05], seed)];
};

/** Os Gêmeos: duas pessoas que tentaram voltar pela mesma porta. Uma bacia, três pernas, e dois troncos rasgados um do outro, ainda presos pelos tendões. */
export const twins = (): Beast => {
  const trunk = (s: number, seed: number): Part => {
    const back = flesh([[0, -0.04, -0.03], [s * 0.04, 0.2, -0.05], [s * 0.05, 0.42, -0.03], [s * 0.02, 0.56, 0]], [0.1, 0.13, 0.17, 0.08], seed, 0.8), ribs = [0.2, 0.29, 0.38].flatMap((y, i) => [rib(s, y, 0.13, 0.15, seed + i), rib(-s, y, 0.09, 0.7 + 0.15 * i, seed + 9 + i)]);
    // Do lado de dentro, onde um foi arrancado do outro, não há pele nenhuma.
    return [[hide(back, flesh([[s * 0.08, 0.5, 0], [s * 0.2, 0.5, 0]], [0.08, 0.075], seed + 4)), raw(flesh([[-s * 0.05, 0, 0.03], [-s * 0.07, 0.22, 0.05], [-s * 0.05, 0.46, 0.04]], [0.085, 0.1, 0.08], seed + 6)), ivory(...ribs), node(orb(0.05, 0, 0.3, 0.08))], back.clone()];
  };
  const guts = [[-0.08, 0.05, 0.1, 0.34], [0.02, 0.02, 0.13, 0.46], [0.1, 0.04, 0.08, 0.28]] as const;
  const blade = (s: number, x: number, seed: number) => flesh([[s * x, -0.6, 0.03], [s * (x + 0.05), -0.85, 0.07], [s * x * 0.4, -1.2, 0.05]], [0.028, 0.03, 0.004], seed, 0.6);
  return broken([
    [[gore(...puddle(0.66, 0.54, 3))], pool(0.5, 0.4, 3)],
    [[raw(flesh([[-0.17, 0, 0], [0, 0.03, 0], [0.17, 0, 0]], [0.1, 0.13, 0.1], 5), ...guts.map(([x, y, z, l], i) => flesh([[x, y, z * 0.6], [x + 0.05, y - l * 0.4, z + 0.05], [x - 0.04, y - l * 0.75, z + 0.03], [x + 0.02, y - l, z]], [0.036, 0.04, 0.036, 0.02], 11 + i))), hide(flesh([[-0.18, -0.03, -0.06], [0, 0, -0.1], [0.18, -0.03, -0.06]], [0.09, 0.1, 0.09], 7)), gore(drip(0.02, -0.4, 0.13, 0.2, 5), drip(-0.09, -0.26, 0.11, 0.24, 6))], flesh([[-0.18, 0, 0], [0.18, 0, 0]], [0.13, 0.13], 5)],
    leg(21, -1), leg(31, 1), leg(41, 1, -1),
    trunk(-1, 51), trunk(1, 71),
    nailed('gemeos', 0.165, 0.12, 81), nailed('gemeos', 0.155, 0.3, 91),
    // O braço de um: a mão se abriu ao meio, e os dois ossos do antebraço viraram lâmina.
    [[hide(flesh([[0, 0.02, 0], [-0.02, -0.18, -0.02], [-0.01, -0.36, -0.02]], [0.07, 0.062, 0.05], 101)), raw(flesh([[-0.01, -0.34, -0.02], [0, -0.5, 0.01], [0, -0.66, 0.03]], [0.055, 0.066, 0.04], 103)), ivory(blade(-1, 0.05, 105), blade(1, 0.05, 107)), gore(drip(-0.05, -0.8, 0.07, 0.2, 9))], flesh([[0, 0, 0], [0, -0.5, 0], [0, -1.1, 0.05]], [0.07, 0.06, 0.04], 101)],
    // O do outro: o cotovelo dobra para trás, e a mão tem dedos demais.
    [[hide(flesh([[0, 0.02, 0], [0.03, -0.2, 0.04], [0.02, -0.34, 0.1]], [0.066, 0.058, 0.048], 111), flesh([[0.02, -0.36, 0.08], [0.02, -0.52, -0.04], [0.02, -0.68, -0.1]], [0.05, 0.05, 0.032], 113), ...hand(8, 0.24, 115, 0.02, -0.68, -0.1)), ivory(orb(0.052, 0.02, -0.35, 0.115))], flesh([[0, 0, 0], [0.02, -0.35, 0.1], [0.02, -0.9, -0.1]], [0.07, 0.05, 0.04], 111)],
    // E um terceiro, que sai do rasgo e ainda procura onde se segurar.
    [[raw(flesh([[0, 0.02, 0], [0.02, -0.2, 0.03], [0, -0.4, 0]], [0.06, 0.05, 0.036], 121), ...hand(5, 0.2, 123, 0, -0.4, 0)), gore(drip(0.03, -0.5, 0.02, 0.18, 12))], flesh([[0, 0, 0], [0, -0.6, 0]], [0.06, 0.04], 121)],
    // Os tendões entre um tronco e outro. Esticam com a distância.
    [[ivory(...[-0.16, -0.05, 0.07, 0.17].map((y, i) => flesh([[-0.5, y, 0.02], [0, y - 0.05 - 0.03 * wild(i), 0.05], [0.5, y * 0.8, 0.02]], [0.022, 0.009, 0.022], 131 + i))), raw(flesh([[-0.5, -0.24, 0], [0, -0.3, 0.02], [0.5, -0.24, 0]], [0.06, 0.03, 0.06], 141))], flesh([[-0.5, 0, 0], [0.5, 0, 0]], [0.05, 0.05], 131)],
    [[node(orb(0.09), ...[0, 1, 2, 3, 4, 5].map((i) => bare(new ConeGeometry(0.03, 0.24, 4).translate(0, 0.16, 0).rotateZ((i * Math.PI) / 3)))), thread(...[0.5, 1.6, 2.7].map((a) => bare(new CylinderGeometry(0.01, 0.01, 0.5, 4).rotateZ(a))))], orb(0.1)],
  ], (f, clock, p) => {
    const hit = f.state === 'golpe', t = f.t, blink = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), limp = weak(f), from = blink ? 0.74 : 0.42, gone = blink ? wave(t, 0.06, 0.26, 0.38, 0.48) : 0, wind = hit && !cast ? wave(t, blink ? 0.4 : 0.04, from - 0.1, from, from + 0.08) : 0, cut = hit && !cast ? wave(t, from - 0.02, from + 0.08, from + 0.28, from + 0.6) : 0, raise = cast ? wave(t, 0.06, 0.5, 1, 1.45) : 0, step = walking(f) ? clock * 7.5 : 0, lurch = step ? Math.sin(step) : 0;
    const [blood, hip, right, left, drag, a, b, headA, headB, armA, armB, third, cords, heart] = p as unknown as [Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece, Piece];
    blood.at.y = 0.03; blood.size.set(up, 1, up);
    // Manca: cai para um lado a cada passo, e a terceira perna vem arrastada, de pé virado para trás.
    hip.at.set(0.05 * lurch, 0.95 * (1 - 0.34 * limp) - 0.06 * Math.abs(lurch) - 0.08 * cut, 0.1 * cut); hip.turn.set(0.1 + 0.2 * cut, 0, 0.14 * lurch);
    right.at.copy(on(hip, -0.13, -0.02, 0)); right.turn.set(-0.42 * lurch, 0, -0.06); left.at.copy(on(hip, 0.13, -0.02, 0)); left.turn.set(0.42 * lurch, 0, 0.06); drag.at.copy(on(hip, 0.02, -0.02, -0.1)); drag.turn.set(0.62 + 0.08 * lurch, 0, 0.16 + 0.1 * spasm(clock, 3));
    for (const q of [right, left, drag]) q.size.y = 1 - 0.34 * limp;
    a.at.copy(on(hip, -0.07, 0.07, 0)); a.turn.set(0.14 + 0.5 * cut - 0.3 * raise - 0.2 * wind, -0.2 - 0.6 * wind + 1 * cut, 0.24 + 0.34 * raise + 0.05 * Math.sin(clock * 1.7));
    b.at.copy(on(hip, 0.09, 0.07, -0.03)); b.turn.set(-0.1 + 0.4 * cut - 0.3 * raise + 0.2 * spasm(clock, 7), 0.45 - 0.5 * cut, -0.72 - 0.3 * raise + 0.12 * Math.sin(clock * 1.3) + 0.3 * wind);
    headA.at.copy(on(a, -0.02, 0.57, 0)); headA.turn.set(0.12 - 0.5 * raise + 0.2 * cut, 0.5 * spasm(clock, 11), -0.1 + 0.4 * spasm(clock, 13));
    // A cabeça do outro perdeu o osso do pescoço: pende, balança, e às vezes se ergue de uma vez.
    headB.at.copy(on(b, 0.02, 0.55, 0)); headB.turn.set(0.35, 0.3, -2.15 + 0.22 * Math.sin(clock * 2.6) + 1.7 * raise + 1.1 * wind + 0.8 * spasm(clock, 17));
    armA.at.copy(on(a, -0.21, 0.5, 0)); armA.turn.set(-0.3 - 2.3 * wind - 1.2 * cut - 2.5 * raise, 0.2, -0.22 - 0.3 * wind + 0.95 * cut);
    armB.at.copy(on(b, 0.21, 0.5, 0)); armB.turn.set(-0.5 - 1.7 * wind - 1.3 * cut - 2.2 * raise, 0, 0.5 + 0.3 * wind - 0.9 * cut + 0.3 * spasm(clock, 19));
    third.at.copy(on(hip, 0.01, 0.2, 0.1)); third.turn.set(-1.3 - 0.4 * raise + 0.25 * Math.sin(clock * 3.1), 0.35 * Math.sin(clock * 2.1), 0.3 * spasm(clock, 23)); third.size.y = 1 + 0.35 * cut;
    const x = on(a, 0.1, 0.3, 0.02), y = on(b, -0.1, 0.28, 0.02), gap = y.clone().sub(x); cords.at.copy(x).add(y).multiplyScalar(0.5); cords.turn.set(0, -Math.atan2(gap.z, Math.hypot(gap.x, gap.y)), Math.atan2(gap.y, gap.x)); cords.size.x = Math.max(0.05, gap.length());
    heart.at.copy(on(hip, 0.0, 0.34, 0.02)); heart.turn.z = Math.floor(clock * 9) * 0.7; heart.size.setScalar(0.55 + 0.14 * Math.sin(clock * 5) + 1.3 * raise);
    const thin = 1 - 0.95 * gone; if (gone > 0) for (const q of p) { q.at.x *= thin; q.size.x *= thin; }
    const lost = forget(p, f, clock, [[7, 9], [8, 10], [7, 8], [9, 3], [11, 8]], [5, 6, 7, 9, 10]);
    end(p, f, up);
    return Math.max(shaken(f), lost, blink && t < 0.5 ? 0.95 : 0, 0.45 * raise, 0.3 * wind);
  });
};

/** O Escorpião: alguém dobrado para trás até as mãos tocarem o chão, de barriga para cima. As costelas se abriram, e a coluna saiu inteira pelo outro lado. */
const TAIL = 7;
export const scorpion = (): Beast => {
  const trunk = flesh([[0, -0.03, -0.52], [0, 0.03, -0.24], [0, 0.03, 0.1], [0, -0.02, 0.4]], [0.16, 0.13, 0.2, 0.12], 5, 0.9);
  const ribs = (s: number, seed: number): Part => { const all = [0, 1, 2, 3, 4].map((i) => flesh([[0, 0, 0.22 - i * 0.105], [s * (0.1 + 0.02 * (i % 2)), 0.14, 0.23 - i * 0.108], [s * 0.09, 0.32, 0.24 - i * 0.112], [-s * 0.03, 0.44 - 0.025 * i, 0.25 - i * 0.116]], [0.024, 0.024, 0.02, 0.006], seed + i)); return [[ivory(...all), raw(...[0, 1, 2, 3].map((i) => flesh([[s * 0.03, 0.04, 0.17 - i * 0.105], [s * 0.1, 0.13, 0.17 - i * 0.107]], [0.03, 0.012], seed + 20 + i, 0.6)))], flesh([[0, 0, 0], [s * 0.12, 0.2, 0], [0, 0.44, 0]], [0.1, 0.1, 0.04], seed)]; };
  const claw = (s: number, seed: number): Part => [[hide(flesh([[0, 0, 0], [s * 0.15, 0.1, 0.17], [s * 0.13, 0.05, 0.42]], [0.07, 0.06, 0.05], seed)), raw(flesh([[s * 0.13, 0.05, 0.4], [s * 0.12, 0.03, 0.54]], [0.062, 0.075], seed + 2)), ivory(flesh([[s * 0.15, 0.03, 0.54], [s * 0.27, 0.03, 0.76], [s * 0.1, 0.01, 1.04]], [0.045, 0.05, 0.005], seed + 3, 0.6), flesh([[s * 0.08, 0.03, 0.54], [-s * 0.03, 0.03, 0.74], [s * 0.05, 0.01, 0.94]], [0.04, 0.04, 0.005], seed + 4, 0.6)), gore(drip(s * 0.18, 0, 0.62, 0.2, seed), drip(0, 0, 0.7, 0.13, seed + 1))], flesh([[0, 0, 0], [s * 0.14, 0.06, 0.45], [s * 0.1, 0, 1]], [0.07, 0.07, 0.03], seed)];
  // Quatro apoios: dois braços e duas pernas, com o joelho e o cotovelo mais altos que o corpo.
  const prop = (s: number, seed: number, arm: boolean): Part => { const k = arm ? 0.24 : 0.34, w = arm ? 0.32 : 0.36; return [[arm ? hide(flesh([[0, 0, 0], [s * w * 0.55, k * 0.7, 0], [s * w, k, 0]], [0.066, 0.056, 0.05], seed)) : raw(flesh([[0, 0, 0], [s * w * 0.5, k * 0.72, 0.02], [s * w, k, 0.03]], [0.09, 0.09, 0.06], seed)), ivory(orb(0.056, s * w, k + 0.01, 0.01)), hide(flesh([[s * w, k, 0], [s * (w + 0.12), -0.2, 0.01], [s * (w + 0.15), -0.68, 0]], [0.055, 0.058, 0.034], seed + 1), ...(arm ? hand(6, 0.16, seed + 2).map((g) => g.rotateX(-1.35).translate(s * (w + 0.15), -0.7, 0)) : [foot(s * (w + 0.15), -0.68, 0, 1, seed + 3)]))], flesh([[0, 0, 0], [s * w, k, 0], [s * (w + 0.15), -0.7, 0]], [0.07, 0.06, 0.04], seed)]; };
  const spine = (i: number): Part => {
    const r = 0.085 - 0.006 * i; if (i === TAIL - 1) return [[ivory(flesh([[0, -0.02, 0], [0.01, 0.18, 0.05], [0, 0.56, 0.02]], [0.06, 0.05, 0.003], 95, 0.7)), raw(flesh([[0, -0.05, 0], [0, 0.1, 0.01]], [0.07, 0.06], 97)), node(orb(0.06, 0, 0.12, 0.06)), gore(drip(0.02, 0.3, 0.05, 0.22, 98))], flesh([[0, 0, 0], [0, 0.55, 0]], [0.08, 0.02], 95)];
    return [[ivory(flesh([[0, 0, 0], [0, 0.14, 0], [0, 0.24, 0]], [r, r * 0.8, r], 61 + i), flesh([[0, 0.1, -0.02], [0, 0.13, -0.2 + 0.012 * i]], [0.03, 0.008], 71 + i), ...[-1, 1].map((s) => flesh([[0, 0.12, 0], [s * (0.17 - 0.013 * i), 0.15, 0.01]], [0.026, 0.008], 81 + i + s))), raw(flesh([[0.02, 0.2, 0.02], [-0.02, 0.29, 0.015], [0, 0.38, 0]], [0.05, 0.034, 0.04], 85 + i), flesh([[r * 0.7, -0.02, 0.03], [r * 0.9, 0.15, 0.04], [r * 0.6, 0.34, 0.02]], [0.016, 0.022, 0.016], 88 + i))], flesh([[0, 0, 0], [0, 0.34, 0]], [r * 1.5, r * 1.3], 61 + i)];
  };
  return broken([
    [[gore(...puddle(0.84, 0.82, 5))], pool(0.7, 0.6, 5)],
    [[hide(trunk), raw(flesh([[0, 0.08, -0.4], [0, 0.13, -0.14], [0, 0.14, 0.12], [0, 0.07, 0.32]], [0.08, 0.11, 0.15, 0.08], 7), ...[[0.13, -0.22, 0.42], [0.16, -0.1, 0.55], [-0.15, -0.16, 0.36]].map(([x, z, l], i) => flesh([[x! * 0.4, 0.17, z!], [x! * 1.4, 0.12, z! + 0.02], [x! * 1.7, 0.1 - l! * 0.6, z! - 0.03], [x! * 1.4, 0.1 - l!, z! + 0.03]], [0.036, 0.042, 0.038, 0.018], 13 + i))), node(orb(0.09, 0, 0.2, 0.1), orb(0.05, 0.05, 0.19, -0.12), orb(0.04, -0.04, 0.18, -0.26)), thread(bare(new CylinderGeometry(0.012, 0.012, 0.4, 4).rotateX(Math.PI / 2).translate(0.01, 0.2, -0.08)))], trunk.clone()],
    ribs(1, 21), ribs(-1, 31),
    nailed('escorpiao', 0.17, 0.13, 41),
    claw(-1, 45), claw(1, 53),
    prop(-1, 101, true), prop(1, 111, true), prop(-1, 121, false), prop(1, 131, false),
    ...Array.from({ length: TAIL }, (_, i) => spine(i)),
  ], (f, clock, p) => {
    const hit = f.state === 'golpe', t = f.t, grab = hit && !f.blow, sting = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), limp = weak(f) * (f.state === 'aparado' ? 1.2 : 1), wind = grab ? wave(t, 0.05, 0.42, 0.5, 0.58) : 0, snap = grab ? wave(t, 0.48, 0.62, 0.85, 1.2) : 0, coil = sting ? wave(t, 0.08, 0.7, 0.84, 0.9) : 0, stab = sting ? wave(t, 0.84, 0.92, 1.2, 1.6) : 0, raise = cast ? wave(t, 0.08, 0.6, 1.1, 1.6) : 0;
    const high = 0.76 * (1 - 0.45 * limp) + 0.02 * Math.sin(clock * 2.2) + 0.16 * raise - 0.05 * stab, body = p[1]!;
    p[0]!.at.y = 0.03; p[0]!.size.set(up, 1, up);
    body.at.set(0, high, 0.22 * snap + 0.1 * stab); body.turn.set(-0.22 * raise - 0.1 * coil + 0.12 * snap, 0, 0.05 * Math.sin(clock * 1.9) + 0.12 * spasm(clock, 5));
    // As costelas respiram, se escancaram para soltar as estrelas, e se fecham como boca quando ele agarra.
    for (const [i, s] of [[2, 1], [3, -1]] as const) { p[i]!.at.copy(on(body, s * 0.1, 0.09, 0)); p[i]!.turn.set(body.turn.x, 0, -s * (0.34 + 0.1 * Math.sin(clock * 3.1) + 0.8 * raise + 0.4 * wind - 0.5 * snap)); }
    p[4]!.at.copy(on(body, 0, -0.02, 0.44)); p[4]!.turn.set(-0.55 - 0.4 * raise - 0.25 * snap + 0.12 * Math.sin(clock * 1.4), 0.5 * spasm(clock, 9), Math.PI + 0.12 * Math.sin(clock * 1.1) + 0.7 * spasm(clock, 11));
    for (const [i, s] of [[5, -1], [6, 1]] as const) { p[i]!.at.copy(on(body, s * 0.2, 0, 0.32)).add(v(0, 0.24 * raise, 0.4 * snap - 0.1 * wind)); p[i]!.turn.set(-0.14 - 0.5 * raise, s * (0.34 + 0.6 * wind - 0.75 * snap), s * 0.15); }
    for (let i = 0; i < 4; i++) { const q = p[7 + i]!, s = i % 2 ? 1 : -1, back = i > 1, go = walking(f) ? Math.sin(clock * 12 + (i === 0 || i === 3 ? 0 : Math.PI)) : 0; q.at.copy(on(body, s * (back ? 0.12 : 0.18), 0, back ? -0.42 : 0.1)); q.at.y += 0.07 * Math.max(0, go); q.turn.set(0, s * (back ? 0.5 : -0.3) + 0.3 * go, 0.25 * limp * s); q.size.y = high / 0.76; }
    // A coluna: cada vértebra parte da anterior. Enrola para trás antes de descer, e cai por cima do corpo.
    const root = on(body, 0, 0.02, -0.56); let { x, y, z } = root, a = -1.75 + 0.3 * limp - 0.3 * coil;
    for (let i = 0; i < TAIL; i++) { const q = p[11 + i]!, long = 0.34, bend = 0.45 + 0.06 * Math.sin(clock * 1.6 + i) + 0.1 * coil - (stab ? 0.18 * stab * (i < 3 ? 1 : -0.35) : 0) - 0.12 * raise - 0.3 * limp; q.at.set(x, y, z); q.turn.set(a, 0, 0.06 * Math.sin(clock * 1.9 + i * 0.8) + 0.12 * spasm(clock, 30 + i)); y += Math.cos(a) * long; z += Math.sin(a) * long + (stab ? 0.16 * stab : 0); x += 0.02 * Math.sin(clock * 1.9 + i * 0.8); a += bend; }
    const lost = forget(p, f, clock, [[4, 5], [4, 6], [7, 10], [2, 9], [5, 8]], [4, 5, 7, 8, 9, 10]);
    end(p, f, up);
    return Math.max(shaken(f), lost, 0.5 * raise, 0.4 * coil);
  });
};

/** O Sagitário: um homem cravado pela bacia nas costas de outro. O antebraço se partiu ao meio e virou arco, a corda é o tendão dele, e a flecha é uma costela. */
export const archer = (): Beast => {
  const bow = [1, -1].map((s) => flesh([[0, 0.02 * s, 0.46], [0, 0.24 * s, 0.66], [0, 0.54 * s, 0.6], [0, 0.82 * s, 0.34]], [0.045, 0.04, 0.034, 0.012], 201 + s));
  const other = flesh([[0, 0.02, 0.06], [0, 0.05, -0.18], [0, 0.03, -0.46], [0, -0.02, -0.74]], [0.12, 0.18, 0.14, 0.15], 151, 0.9), trunk = flesh([[0, -0.06, 0], [0, 0.16, -0.02], [0, 0.42, -0.02], [0, 0.6, 0]], [0.12, 0.12, 0.18, 0.09], 161, 0.8);
  // Os braços do de baixo ainda pendem, e a mão roça o chão.
  const limpArm = (s: number, seed: number) => [flesh([[s * 0.17, 0.02, -0.08], [s * 0.25, -0.24, -0.04], [s * 0.21, -0.5, 0.02]], [0.058, 0.05, 0.034], seed), ...hand(5, 0.17, seed + 2, s * 0.21, -0.52, 0.02)];
  return broken([
    [[gore(...puddle(0.6, 0.9, 7).map((g) => g.translate(0, 0, -0.3)))], pool(0.5, 0.7, 7)],
    leg(171, -1), leg(177, 1), leg(183, -1), leg(189, 1),
    [[hide(other, ...limpArm(-1, 153), ...limpArm(1, 157)), raw(...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return orb(0.055 + 0.02 * wild(i), Math.cos(a) * 0.14, 0.06 + Math.sin(a) * 0.1, 0.08); }), flesh([[0, 0.17, -0.1], [0.01, 0.19, -0.34], [0, 0.13, -0.62]], [0.05, 0.05, 0.04], 159, 0.7)), ivory(...[0, 1, 2, 3, 4, 5].map((i) => orb(0.035, 0, 0.225 - 0.012 * i, -0.12 - i * 0.09, 1.3))), gore(drip(0.13, 0, 0.1, 0.34, 21), drip(-0.1, -0.03, 0.12, 0.24, 22))], other.clone()],
    // De um lado faltam costelas: são as flechas que ele já atirou.
    [[hide(trunk, flesh([[-0.24, 0.52, 0], [0, 0.56, -0.02], [0.24, 0.52, 0]], [0.075, 0.08, 0.075], 163)), raw(flesh([[0.02, 0.06, 0.09], [0.03, 0.26, 0.12], [0.01, 0.45, 0.1]], [0.07, 0.12, 0.08], 165)), ivory(...[0.2, 0.28, 0.36, 0.44].map((y, i) => rib(-1, y, 0.13, 0.55 + 0.1 * i, 167 + i)), rib(1, 0.44, 0.13, 0.5, 173), ...[0.2, 0.28, 0.36].map((y, i) => flesh([[0.05, y, 0.1], [0.12, y, 0.12]], [0.02, 0.014], 175 + i))), node(orb(0.075, 0.02, 0.3, 0.17)), gore(drip(0.08, 0.2, 0.17, 0.3, 23), drip(0.12, 0.28, 0.14, 0.2, 24))], trunk.clone()],
    nailed('sagitario', 0.165, 0.14, 191),
    [[hide(flesh([[0, 0, 0], [0.02, -0.03, 0.2], [0, 0, 0.42]], [0.066, 0.056, 0.05], 193), ...hand(4, 0.12, 195).map((g) => g.rotateX(Math.PI).translate(0, 0.8, 0.36)), ...hand(3, 0.12, 197).map((g) => g.translate(0, -0.8, 0.36))), raw(flesh([[0, 0.12, 0.54], [0, 0, 0.45], [0, -0.12, 0.54]], [0.045, 0.075, 0.045], 199), ...[1, -1].map((s) => flesh([[0, 0.2 * s, 0.61], [0.01, 0.4 * s, 0.62]], [0.05, 0.02], 198 + s))), ivory(...bow, bare(new CylinderGeometry(0.009, 0.009, 1.62, 5).translate(0, 0, 0.35))), gore(drip(0, -0.6, 0.58, 0.24, 25), drip(0, -0.1, 0.5, 0.3, 26))], flesh([[0, -0.8, 0.34], [0, 0, 0.6], [0, 0.8, 0.34]], [0.04, 0.06, 0.04], 201)],
    [[hide(flesh([[0, 0, 0], [-0.1, -0.03, 0.12], [-0.08, 0, 0.3]], [0.066, 0.056, 0.046], 211)), raw(flesh([[-0.08, 0, 0.28], [0, 0.01, 0.4], [0.08, 0.02, 0.5]], [0.05, 0.046, 0.032], 213), ...hand(3, 0.13, 215).map((g) => g.rotateX(-Math.PI / 2).translate(0.09, 0.02, 0.5)))], flesh([[0, 0, 0], [-0.08, 0, 0.3], [0.08, 0, 0.6]], [0.07, 0.05, 0.03], 211)],
    [[ivory(flesh([[0, 0, 0], [0.02, 0.01, 0.45], [0, 0, 0.92]], [0.014, 0.022, 0.006], 221)), raw(flesh([[0, 0, 0.04], [0, 0, 0.2]], [0.03, 0.012], 223)), node(orb(0.045, 0, 0, 0.94))], flesh([[0, 0, 0], [0, 0, 0.95]], [0.03, 0.02], 221)],
  ], (f, clock, p) => {
    const hit = f.state === 'golpe', t = f.t, bash = hit && !f.blow, shoot = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), limp = weak(f), wind = bash ? wave(t, 0.05, 0.4, 0.48, 0.54) : 0, cut = bash ? wave(t, 0.46, 0.58, 0.8, 1.1) : 0, draw = shoot ? wave(t, 0.08, 0.66, 0.8, 0.84) : cast ? wave(t, 0.08, 0.5, 0.65, 0.7) : 0, aim = shoot ? wave(t, 0.05, 0.3, 1.1, 1.45) : cast ? wave(t, 0.05, 0.3, 1, 1.5) : 0, tip = cast ? aim : 0, low = 1 - 0.42 * limp, go = walking(f) ? clock * 9 : 0;
    const under = p[5]!, chest = p[6]!, lift = 0.1 - 1.05 * tip;
    p[0]!.at.y = 0.03; p[0]!.size.set(up, 1, up);
    under.at.set(0, 0.97 * low + 0.015 * Math.sin(clock * 2), -0.08); under.turn.set(0.03 * Math.sin(clock * 1.7), 0, go ? 0.05 * Math.sin(go) : 0);
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, back = i > 1, sway = go ? Math.sin(go + (i === 0 || i === 3 ? 0 : Math.PI)) : 0, q = p[1 + i]!; q.at.copy(on(under, s * 0.13, -0.03, back ? -0.72 : 0.08)); q.turn.set((back ? 0.14 : -0.08) - 0.4 * sway, 0, s * 0.07); q.size.y = low; }
    chest.at.copy(on(under, 0, 0.1, 0.1)); chest.turn.set(0.06 + 0.3 * cut - 0.22 * tip, 0.5 * aim - 0.5 * wind + 0.6 * cut, 0.08 * Math.sin(clock * 1.3) + 0.1 * spasm(clock, 3));
    p[7]!.at.copy(on(chest, 0, 0.6, 0.02)); p[7]!.turn.set(-0.4 * tip + 0.35 * limp, 0.4 * aim + 0.5 * spasm(clock, 5), 0.28 + 0.7 * spasm(clock, 7) - 0.28 * aim);
    p[8]!.at.copy(on(chest, 0.25, 0.52, 0.02)).add(v(0, 0, 0.24 * cut)); p[8]!.turn.set(aim ? lift : 0.75 - 1.7 * wind + 0.5 * cut, 0.2 * (1 - aim) - 0.5 * cut, 0.25 * (1 - aim));
    p[9]!.at.copy(on(chest, -0.25, 0.52, 0.02)).add(v(0, 0, -0.14 * draw)); p[9]!.turn.set(aim ? lift : 1.05, 0.5 * aim - 0.2, 0.15 * spasm(clock, 9));
    p[10]!.at.copy(on(chest, 0.12, 0.54, 0.06)).add(v(0, 0, 0.04 - 0.24 * draw)); p[10]!.turn.x = lift; p[10]!.size.setScalar(aim && draw > 0.05 ? 1 : 0.001);
    const lost = forget(p, f, clock, [[7, 8], [7, 9], [9, 3], [8, 4], [1, 9]], [6, 7, 8, 9, 3]);
    end(p, f, up);
    return Math.max(shaken(f), lost, 0.35 * draw, 0.5 * tip);
  });
};
