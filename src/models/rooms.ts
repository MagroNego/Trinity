/**
 * As salas por dentro: um canto de duas paredes com o piso, como uma maquete aberta para quem olha. As paredes ficam em x0 e z0, que são o
 * fundo da tela; os outros dois lados são só a beira do piso. Medidas em metros, a origem no meio do piso.
 */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Path, Shape, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { Kit } from './kit';
import { fire, part } from './lamps';

export const ROOM_MATERIALS: Record<string, AsciiMaterialDef> = {
  assoalho: { glyphs: `.,:;=+oxs`, color: '#96704e', ink: [0.12, 0.8], gamma: 1.7, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.2, contour: 0, pattern: { kind: 'planks', size: [0.34, 2.4], strength: 0.9, relief: 0.55, grain: 0.5, tint: '#744f36' } },
  'piso-capela': { glyphs: `.,'\`:;=+ox`, color: '#9d93a6', ink: [0.1, 0.78], gamma: 1.9, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.42, contour: 0, pattern: { kind: 'cells', size: [1.05, 0.88], strength: 0.95, relief: 0.55, grain: 0.3, tint: '#7d7690' } },
  'parede-dentro': { glyphs: '.:=+oxs', color: '#b9a88e', ink: [0.12, 0.85], gamma: 1.3, variety: 0.5, fill: 0.34, shade: 1, contour: 0.5, crease: 0.4, pattern: { kind: 'stones', size: [0.7, 0.3], strength: 0.6, relief: 0.45, tint: '#94826b' } },
  tapete: { glyphs: '=+x#', color: '#a8485c', ink: [0.34, 0.95], variety: 0.2, fill: 0.3, contour: 0.6, crease: 0 },
  linho: { glyphs: '=+x#', color: '#e8e0cf', ink: [0.4, 1], variety: 0.2, fill: 0.3, contour: 0.8, crease: 0.2 },
  movel: { glyphs: '=+ox#8', color: '#9a6d48', ink: [0.3, 1], variety: 0.3, fill: 0.3, contour: 0.9, crease: 0.4 },
  cera: { glyphs: 'o8', color: '#f2e6c8', ink: [0.6, 1], variety: 0, contour: 0.6 },
};

const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const tube = (x: number, y: number, z: number, top: number, low: number, h: number, sides = 10) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
const ball = (x: number, y: number, z: number, r: number) => bare(new SphereGeometry(r, 10, 7).translate(x, y, z));
const lathe = (points: readonly (readonly [number, number])[], x: number, z: number, y = 0, sides = 16) => bare(new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), sides).translate(x, y, z));
const add = (g: Group, material: string, ...parts: BufferGeometry[]) => { const m = part(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, material); g.add(m); return m; };
/** Vão em arco (ou reto, com `round` falso) no plano da parede. */
const gap = (x: number, low: number, spring: number, half: number, round = true): Shape => { const s = new Shape().moveTo(x - half, low).lineTo(x + half, low).lineTo(x + half, spring); return round ? s.absarc(x, spring, half, 0, Math.PI, false).lineTo(x - half, low) : s.lineTo(x - half, spring).lineTo(x - half, low); };
const hole = (x: number, low: number, spring: number, half: number, round = true): Path => { const p = new Path().moveTo(x - half, low).lineTo(x - half, spring); if (round) p.absarc(x, spring, half, Math.PI, 0, true); else p.lineTo(x + half, spring); return p.lineTo(x + half, low).lineTo(x - half, low); };
const slab = (s: Shape, z: number, deep: number) => bare(new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, z));
/** Da parede do fundo (+z para dentro) para a da esquerda (+x para dentro). */
const turned = (g: BufferGeometry) => g.rotateY(Math.PI / 2);

interface Opening { at: number; low: number; spring: number; half: number; round?: boolean; glass: string }
/** Uma parede de `from` a `to` com vãos de verdade: por eles a luz de fora entra e cai no piso. */
function wall(g: Group, material: string, from: number, to: number, high: number, away: number, left: boolean, openings: readonly Opening[]): void {
  const face = new Shape().moveTo(from, 0).lineTo(to, 0).lineTo(to, high).lineTo(from, high).lineTo(from, 0), put = (b: BufferGeometry) => (left ? turned(b) : b);
  for (const o of openings) face.holes.push(hole(o.at, o.low, o.spring, o.half, o.round));
  add(g, material, put(slab(face, -away - 0.34, 0.34)));
  add(g, 'muro-claro', put(box((from + to) / 2, high + 0.09, -away - 0.17, to - from, 0.18, 0.46)), put(box((from + to) / 2, 0.14, -away + 0.04, to - from, 0.28, 0.1)));
  for (const o of openings) {
    const rim = gap(o.at, o.low - 0.1, o.spring, o.half + 0.12, o.round);
    rim.holes.push(hole(o.at, o.low, o.spring, o.half, o.round));
    add(g, 'muro-claro', put(slab(rim, -away - 0.02, 0.1)));
    add(g, o.glass, put(slab(gap(o.at, o.low, o.spring, o.half, o.round), -away - 0.24, 0.03)));
  }
}
const candle = (x: number, y: number, z: number, h = 0.16) => ({ wax: tube(x, y + h / 2, z, 0.035, 0.04, h, 8), glow: ball(x, y + h + 0.06, z, 0.045).scale(1, 1.25, 1).translate(0, -(y + h + 0.06) * 0.25, 0) });

/** A nave da igreja: altar à esquerda, entrada à direita. */
export const CHAPEL = { x: 7.6, z: 4.3 } as const;
export const PEWS = [-1.9, -0.3, 1.3, 2.9] as const;
export function chapel(): Group {
  const g = new Group(), k = new Kit(), { x: X, z: Z } = CHAPEL;
  k.box('piso-capela', -X, -0.5, -Z, X, 0, Z);
  add(g, 'muro-claro', box(0, -0.2, Z + 0.09, 2 * X + 0.36, 0.44, 0.18), box(X + 0.09, -0.2, 0, 0.18, 0.44, 2 * Z));
  const tall = (at: number, i: number): Opening => ({ at, low: 1.35, spring: 3.5, half: 0.44, glass: i % 2 ? 'vitral-rosa' : 'vitral-azul' });
  wall(g, 'parede-dentro', -X, X, 5.4, Z, false, [-5.2, -2.6, 0, 2.6, 5.2].map(tall));
  wall(g, 'parede-dentro', -Z, Z, 5.4, X, true, [{ at: -2.7, low: 1.6, spring: 3.1, half: 0.36, glass: 'vitral-azul' }, { at: 2.7, low: 1.6, spring: 3.1, half: 0.36, glass: 'vitral-azul' }]);
  // Meias colunas entre as janelas, com capitel, que sobem até a beira da parede.
  for (const x of [-6.5, -3.9, -1.3, 1.3, 3.9, 6.5]) { k.box('muro-claro', x - 0.2, 0, -Z, x + 0.2, 4.6, -Z + 0.3); k.box('muro-claro', x - 0.3, 4.6, -Z, x + 0.3, 4.84, -Z + 0.42); k.box('muro-claro', x - 0.28, 0, -Z, x + 0.28, 0.34, -Z + 0.42); }
  // A rosácea, por cima do altar.
  const y = 3.5, ring = (a: number, b: number) => { const s = new Shape().absarc(0, y, a, 0, Math.PI * 2, false); s.holes.push(new Path().absarc(0, y, b, 0, Math.PI * 2, true)); return s; };
  const petal = (i: number, a: number, b: number) => { const at = (i / 8) * Math.PI * 2, h = (Math.PI / 8) * 0.84; return new Shape().absarc(0, y, b, at - h, at + h, false).absarc(0, y, a, at + h * 0.7, at - h * 0.7, true); };
  add(g, 'muro-claro', turned(slab(ring(1.42, 1.2), -X, 0.2)), turned(slab(ring(0.42, 0.3), -X, 0.16)));
  add(g, 'escuro', turned(slab(new Shape().absarc(0, y, 1.22, 0, Math.PI * 2, false), -X, 0.03)));
  add(g, 'vitral-azul', ...[0, 2, 4, 6].map((i) => turned(slab(petal(i, 0.46, 1.15), -X + 0.04, 0.03))));
  add(g, 'vitral-rosa', ...[1, 3, 5, 7].map((i) => turned(slab(petal(i, 0.46, 1.15), -X + 0.04, 0.03))));
  add(g, 'janela-acesa', turned(slab(new Shape().absarc(0, y, 0.29, 0, Math.PI * 2, false), -X + 0.03, 0.05)));
  // Dois degraus e a mesa do altar, com toalha e três velas.
  k.box('muro-claro', -X, 0, -2.5, -5, 0.14, 2.5);
  k.box('muro-claro', -X, 0.14, -2.1, -5.4, 0.28, 2.1);
  k.box('movel', -7.1, 0.28, -1.15, -6.4, 1.1, 1.15);
  k.box('linho', -7.16, 1.1, -1.22, -6.34, 1.17, 1.22);
  k.box('linho', -6.36, 0.62, -0.42, -6.32, 1.12, 0.42);
  const wax: BufferGeometry[] = [], glow: BufferGeometry[] = [], light = (x: number, h: number, z: number, tall?: number) => { const c = candle(x, h, z, tall); wax.push(c.wax); glow.push(c.glow); };
  for (const [z, h] of [[-0.8, 0.24], [0, 0.36], [0.8, 0.24]] as const) light(-6.75, 1.17, z, h);
  // Castiçais altos dos lados, com cinco velas cada.
  for (const z of [-1.95, 1.95]) {
    add(g, 'gente-ouro', lathe([[0, 0], [0.24, 0], [0.24, 0.05], [0.05, 0.14], [0.04, 1.3], [0.1, 1.36], [0, 1.38]], -5.75, z, 0.28), box(-5.75, 1.62, z, 0.06, 0.05, 0.86));
    for (const d of [-0.4, -0.2, 0, 0.2, 0.4]) light(-5.75, 1.66 + (0.2 - Math.abs(d) * 0.5) * 0.3, z + d, 0.14);
  }
  // Os bancos, dos dois lados do corredor, e o tapete.
  for (const x of PEWS) for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [0.95, 3.7] : [-3.7, -0.95];
    k.box('movel', x - 0.2, 0.4, a, x + 0.24, 0.47, b);
    k.box('movel', x + 0.24, 0.1, a, x + 0.31, 0.95, b);
    for (const z of [a, b - 0.08]) k.box('movel', x - 0.22, 0, z, x + 0.33, 0.62, z + 0.08);
  }
  k.box('tapete', -5, 0, -0.62, X - 0.2, 0.012, 0.62);
  k.box('gente-ouro', -5, 0, -0.7, X - 0.2, 0.01, -0.62);
  k.box('gente-ouro', -5, 0, 0.62, X - 0.2, 0.01, 0.7);
  // A mesa das velas acesas por quem passou, junto da parede do fundo.
  k.box('movel', 4.5, 0, -3.85, 6, 0.82, -3.35);
  for (let i = 0; i < 13; i++) light(4.62 + (i % 7) * 0.2, 0.82, -3.7 + Math.floor(i / 7) * 0.2, 0.07 + 0.09 * ((i * 7) % 5) / 4);
  add(g, 'cera', ...wax);
  add(g, 'janela-acesa', ...glow);
  g.add(...k.build());
  return g;
}

/** Uma casa da vila: a lareira à esquerda, a mesa posta e a cama no fundo. `burn` move o fogo. */
export const HOME = { x: 3.9, z: 3.3 } as const;
export function home(): { object: Group; burn(time: number): void; lid: Group } {
  const g = new Group(), k = new Kit(), { x: X, z: Z } = HOME;
  k.box('assoalho', -X, -0.4, -Z, X, 0, Z);
  add(g, 'viga', box(0, -0.16, Z + 0.07, 2 * X + 0.28, 0.36, 0.14), box(X + 0.07, -0.16, 0, 0.14, 0.36, 2 * Z));
  wall(g, 'reboco', -X, X, 2.9, Z, false, [{ at: 1.7, low: 1.05, spring: 1.95, half: 0.46, round: false, glass: 'janela-apagada' }]);
  wall(g, 'reboco', -Z, Z, 2.9, X, true, []);
  // Vigas aparentes na parede e a travessa da janela.
  for (const x of [-X + 0.1, -0.6, 0.85, X - 0.1]) k.box('viga', x - 0.09, 0, -Z, x + 0.09, 2.9, -Z + 0.08);
  for (const z of [-Z + 0.1, 2.1, Z - 0.1]) k.box('viga', -X, 0, z - 0.09, -X + 0.08, 2.9, z + 0.09);
  k.box('viga', 1.67, 1.05, -Z - 0.2, 1.73, 1.95, -Z - 0.12);
  // A lareira: boca, consolo e a chaminé que sobe.
  k.box('alvenaria', -X, 0, -1.25, -X + 0.75, 1.35, -0.62);
  k.box('alvenaria', -X, 0, 0.62, -X + 0.75, 1.35, 1.25);
  k.box('alvenaria', -X, 1.02, -0.7, -X + 0.75, 1.42, 0.7);
  k.box('escuro', -X, 0, -0.62, -X + 0.08, 1.05, 0.62);
  k.box('movel', -X, 1.42, -1.4, -X + 0.9, 1.52, 1.4);
  k.box('alvenaria', -X, 1.52, -0.85, -X + 0.55, 2.9, 0.85);
  k.box('alvenaria', -X + 0.7, -0.02, -1.1, -X + 1.25, 0.05, 1.1);
  add(g, 'lenha', ...[[-0.2, 0.09, 0.3], [0.18, 0.09, -0.2], [0, 0.2, 0.05]].map(([z, y, a]) => bare(new CylinderGeometry(0.075, 0.075, 0.75, 8).rotateX(Math.PI / 2).rotateY(a!).translate(-X + 0.42, y!, z!))));
  const flames = fire(7, 0.24, 0.62, 5);
  flames.object.position.set(-X + 0.42, 0.2, 0);
  g.add(flames.object);
  // Tapete em frente ao fogo; mesa posta para três, com três bancos.
  k.box('tapete', -2.3, 0, -1.15, -0.55, 0.014, 1.15);
  for (const z of [-0.98, 0.9]) k.box('linho', -2.16, 0, z, -0.69, 0.02, z + 0.08);
  for (const x of [-2.16, -0.77]) k.box('linho', x, 0, -0.98, x + 0.08, 0.02, 0.98);
  k.box('movel', 0.75, 0.72, 0.35, 2.65, 0.8, 1.55);
  for (const [x, z] of [[0.85, 0.45], [2.45, 0.45], [0.85, 1.37], [2.45, 1.37]] as const) k.box('movel', x, 0, z, x + 0.1, 0.72, z + 0.1);
  add(g, 'linho', ...[[1.15, 0.62], [2.2, 0.62], [1.7, 1.3]].map(([x, z]) => lathe([[0, 0.02], [0.1, 0.02], [0.17, 0.06], [0.15, 0.07], [0, 0.04]], x!, z!, 0.8, 14)));
  add(g, 'movel', ...[[1.15, -0.1], [2.25, -0.1], [1.7, 2.15]].flatMap(([x, z]) => [tube(x!, 0.44, z!, 0.23, 0.23, 0.07, 14), ...[0, 1, 2].map((i) => tube(x! + 0.14 * Math.cos(i * 2.1), 0.21, z! + 0.14 * Math.sin(i * 2.1), 0.025, 0.03, 0.42, 6))]));
  const c = candle(1.7, 0.8, 0.86, 0.2);
  add(g, 'cera', c.wax);
  add(g, 'janela-acesa', c.glow);
  // A cama, no canto do fundo.
  k.box('movel', -2.75, 0.1, -Z + 0.08, -0.85, 0.36, -Z + 1.18);
  k.box('movel', -2.85, 0, -Z + 0.05, -2.75, 1, -Z + 1.22);
  k.box('linho', -2.72, 0.36, -Z + 0.12, -0.88, 0.5, -Z + 1.14);
  k.box('toldo-azul', -2.05, 0.44, -Z + 0.1, -0.84, 0.56, -Z + 1.2);
  k.box('linho', -2.68, 0.5, -Z + 0.25, -2.25, 0.62, -Z + 1);
  // Prateleira com potes, ao lado da janela.
  k.box('movel', 2.55, 1.5, -Z, 3.6, 1.56, -Z + 0.3);
  add(g, 'tapete', tube(2.78, 1.67, -Z + 0.16, 0.08, 0.09, 0.2)); add(g, 'linho', tube(3.05, 1.65, -Z + 0.16, 0.07, 0.09, 0.17)); add(g, 'toldo-azul', tube(3.32, 1.69, -Z + 0.16, 0.06, 0.09, 0.24));
  // A arca: o corpo fica, a tampa abre.
  k.box('movel', 2.35, 0, -Z + 0.12, 3.4, 0.46, -Z + 0.75);
  for (const x of [2.5, 3.16]) k.box('gente-ouro', x, 0, -Z + 0.74, x + 0.09, 0.47, -Z + 0.78);
  const lid = new Group(), lk = new Kit();
  lid.position.set(0, 0.46, -Z + 0.12);
  lk.box('movel', 2.33, 0, 0, 3.42, 0.14, 0.65);
  for (const x of [2.5, 3.16]) lk.box('gente-ouro', x, -0.01, 0.03, x + 0.09, 0.16, 0.67);
  lk.box('gente-ouro', 2.82, -0.1, 0.64, 2.94, 0.06, 0.69);
  lid.add(...lk.build());
  g.add(lid, ...k.build());
  return { object: g, burn: flames.burn, lid };
}
