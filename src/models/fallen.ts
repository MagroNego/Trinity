/** Os caídos: a horda da valquíria. Três tipos feitos do mesmo corpo, com ferro velho, osso e olhos de gelo. Do mesmo corpo saem ainda o druida, os dois atlantes e o gigante. */
import { type AnimationClip, BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, type Object3D, Quaternion, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import { choreographer, type Stance } from './moves';
import { bough } from './grove';
import { chop, type Strike } from './scythe';
import { ball, box, dome, type Outfit, rim, type Tailor } from './tailor';
import { EASTERN_MATERIALS } from './eastern';
import { ICE } from './valkyrie';

export type FallenKind = 'guerreiro' | 'lanceiro' | 'bruto' | 'druida' | 'atlante' | 'mareante' | 'gigante' | 'pomareiro' | 'guarda' | 'alferes';
/** Quanto cada um é maior que o corpo de que todos são feitos. */
export const SIZES: Readonly<Partial<Record<FallenKind, number>>> = { bruto: 1.42, atlante: 1.08, mareante: 1.12, gigante: 2.35, pomareiro: 3.6, guarda: 1.08, alferes: 1.12 };
const up = new Vector3(0, 1, 0);

// Quentes e apagados: o herói é azul e lilás, a chefe é prata e vermelha, e no meio da briga a cor é o que os separa.
export const FALLEN_MATERIALS: Record<string, AsciiMaterialDef> = {
  osso: { glyphs: '=o0', color: '#cdbf9d', ink: [0.45, 1], gamma: 0.95, variety: 0, crease: 0.4 },
  'ferro-velho': { glyphs: '=o8', color: '#a07f62', ink: [0.42, 1], variety: 0, contour: 1, crease: 0.25 },
  'cobre-velho': { glyphs: '=8', color: '#c98f55', ink: [0.55, 1], variety: 0, contour: 0, crease: 0 },
  trapo: { glyphs: '+xX', color: '#7c5644', ink: [0.4, 0.92], variety: 0, crease: 0.2 },
  pelego: { glyphs: '~s8', color: '#7d6a55', ink: [0.4, 0.95], variety: 0, contour: 0.8, crease: 0 },
  'pele-morta': { glyphs: '=o0', color: '#a59d88', ink: [0.44, 0.95], variety: 0, crease: 0.2 },
  escudo: { glyphs: '+x#', color: '#7a4f3a', ink: [0.45, 1], variety: 0, contour: 1, crease: 0.3 },
  'lamina-velha': { glyphs: '=o8', color: '#b8b0a4', ink: [0.6, 1], variety: 0, contour: 1, crease: 0 },
  // O coro da mata: musgo, casca e um verde que ninguém mais tem.
  'coro-manto': { glyphs: '+xX', color: '#66734c', ink: [0.36, 0.92], variety: 0, contour: 1, crease: 0.35 },
  'coro-folha': { glyphs: '~*%', color: '#a08a44', ink: [0.42, 1], variety: 0.4, contour: 0.9, crease: 0 },
  'coro-galho': { glyphs: '=x#', color: '#9a8069', ink: [0.45, 1], variety: 0, contour: 1, crease: 0.3 },
  'coro-luz': { glyphs: '*8@', color: '#8fdc6a', core: '#f4ffdc', ink: [0.95, 1], variety: 0, contour: 0, crease: 0, glow: 2 },
  // Os da água funda: escama fria, nadadeira que acende na ponta, coral no lugar do ferro.
  'atlante-escama': { glyphs: ':=o8', color: '#4f8f96', ink: [0.36, 1], variety: 0, contour: 0.9, crease: 0.25 },
  'atlante-ventre': { glyphs: ':=o', color: '#a9c9b4', ink: [0.4, 1], variety: 0, contour: 0.6, crease: 0.15 },
  'atlante-barbatana': { glyphs: '+x8', color: '#e07a6a', core: '#ffc9a8', ink: [0.5, 1], variety: 0, contour: 0.9, crease: 0.1, glow: 0.35 },
  'atlante-coral': { glyphs: '=o%', color: '#d9b48c', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.35 },
  'atlante-medusa': { glyphs: ':=o0', color: '#8d7fe0', core: '#e6dcff', ink: [0.4, 1], variety: 0, contour: 0.8, crease: 0.1, glow: 0.6 },
  'atlante-luz': { glyphs: '*8@', color: '#6ff0e0', core: '#f0fffb', ink: [0.95, 1], variety: 0, contour: 0, crease: 0, glow: 2 },
  // O gigante: barro seco e laje, com o pomar crescendo em cima.
  'gigante-barro': { glyphs: ':=o8', color: '#b08a6c', ink: [0.36, 1], gamma: 1.05, variety: 0, contour: 0.9, crease: 0.4 },
  'gigante-laje': { glyphs: '=x#', color: '#8f94a0', ink: [0.45, 1], variety: 0.15, contour: 1, crease: 0.6 },
  'gigante-relva': { glyphs: '"vY%', color: '#8fa04a', ink: [0.45, 1], variety: 0.5, contour: 0.8, crease: 0 },
  // O mais velho: folha de outono e maçã nas costas.
  'pomareiro-folha': { glyphs: '~*%', color: '#d8803c', ink: [0.4, 1], variety: 0.6, contour: 0.7, crease: 0 },
  'pomareiro-sombra': { glyphs: '"~*', color: '#8f4630', ink: [0.36, 0.9], variety: 0.6, contour: 0, crease: 0 },
  'pomareiro-fruta': { glyphs: '8@', color: '#e0433a', core: '#ffc2a0', ink: [0.8, 1], variety: 0, contour: 0, crease: 0, glow: 0.7 },
  'olho-morto': { glyphs: '#@', color: ICE, core: '#ffffff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2 },
};

const eyes = (t: Tailor) => t.rigid('DEF-head', 'olho-morto', box(-0.045, 1.7, 0.114, 0.06, 0.05, 0.024), box(0.045, 1.7, 0.114, 0.06, 0.05, 0.024));
/** Chifre curvo: gomos que afinam. */
const horn = (s: number, x: number, y: number, z: number, size: number) => Array.from({ length: 5 }, (_, i) => ball(x + s * size * (0.1 + 0.2 * i - 0.018 * i * i), y + size * (0.012 * i + 0.052 * i * i), z, size * (0.14 - 0.022 * i), size * (0.12 - 0.012 * i), size * (0.12 - 0.02 * i)));

/** Um ramo que se abre em dois: a coroa e o cajado são feitos deles. */
const twig = (points: readonly Vector3[], a: number, b: number) => bough(points, a, b, 9, 6).deleteAttribute('uv') as BufferGeometry;
/** O druida: manto até o chão em duas camadas, um colar de folhas, o rosto no fundo do capuz e uma coroa de galhos. */
function robe(t: Tailor): void {
  const p = (x: number, y: number, z: number) => new Vector3(x, y, z);
  t.rigid('DEF-head', 'coro-luz', box(-0.045, 1.69, 0.122, 0.062, 0.042, 0.02), box(0.045, 1.69, 0.122, 0.062, 0.042, 0.02));
  // O manto fecha até o chão: não se veem as pernas, e andando ele parece deslizar. As pregas são ondas que abrem para baixo.
  const cloth = (from: number, to: number, r: (k: number) => number, folds: number, rag: number) => {
    const g = new CylinderGeometry(1, 1, 1, 40, 9, true).deleteAttribute('uv') as BufferGeometry, at = g.attributes['position']!;
    for (let i = 0; i < at.count; i++) { const k = 0.5 - at.getY(i), a = Math.atan2(at.getX(i), at.getZ(i)), rr = r(k) * (1 + 0.1 * k * Math.sin(a * folds + 0.6 * Math.sin(a * 2))); at.setXYZ(i, Math.sin(a) * rr, from + (to - from) * k - rag * (k > 0.99 ? Math.max(0, Math.sin(a * folds * 1.5 + 1)) : 0), Math.cos(a) * rr * 0.92 + 0.05 * k); }
    g.computeVertexNormals();
    return g;
  };
  t.rigid('DEF-hips', 'coro-manto', cloth(1.08, 0.05, (k) => 0.165 + 0.25 * k ** 0.8, 9, 0.05));
  t.rigid('DEF-hips', 'coro-folha', cloth(1.06, 0.66, (k) => 0.18 + 0.15 * k, 11, 0.13));
  t.band({ material: 'coro-galho', center: p(0, 1.03, 0), normal: up, width: 0.05, lift: 0.03, reach: 0.34 });
  t.rigid('DEF-head', 'coro-manto', dome(0, 1.7, -0.024, 0.142, [0.98, 1.16, 1.06], 0.56), ball(0, 1.62, -0.08, 0.13, 0.15, 0.085));
  t.rigid('DEF-spine003', 'coro-manto', new CylinderGeometry(0.115, 0.25, 0.2, 14, 1, true).deleteAttribute('uv').translate(0, 1.45, -0.01) as BufferGeometry);
  // O colar: folhas compridas, em três voltas, por cima dos ombros.
  t.rigid('DEF-spine003', 'coro-folha', ...[0, 1, 2].flatMap((k) => Array.from({ length: 13 }, (_, i) => { const a = ((i + k * 0.5) / 13) * Math.PI * 2, r = 0.17 + 0.05 * k; return new ConeGeometry(0.034, 0.2, 4).deleteAttribute('uv').rotateX(Math.PI - 0.5 - 0.12 * k).translate(0, 1.44 - 0.055 * k, r).rotateY(a).scale(1.12, 1, 0.8) as BufferGeometry; })));
  // A coroa: dois galhos que sobem e se partem, mais abertos que chifre.
  for (const s of [1, -1]) t.rigid('DEF-head', 'coro-galho', twig([p(s * 0.08, 1.8, -0.02), p(s * 0.2, 1.96, -0.06), p(s * 0.24, 2.16, -0.02), p(s * 0.36, 2.34, 0.02)], 0.026, 0.01), twig([p(s * 0.21, 2.02, -0.05), p(s * 0.36, 2.08, -0.02), p(s * 0.44, 2.2, 0.03)], 0.018, 0.008), twig([p(s * 0.235, 2.12, -0.03), p(s * 0.14, 2.26, 0), p(s * 0.15, 2.4, 0.03)], 0.016, 0.007));
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), along = hand.clone().sub(arm).normalize();
    // Mangas largas, que balançam quando ele canta.
    t.rigid(`DEF-forearm${side}`, 'coro-manto', new CylinderGeometry(0.115, 0.06, 0.24, 12, 1, true).deleteAttribute('uv').applyQuaternion(new Group().quaternion.setFromUnitVectors(up, along)).translate(...arm.clone().lerp(hand, 0.62).toArray()) as BufferGeometry);
    t.rigid(`DEF-upper_arm${side}`, 'coro-folha', ball(t.joint(`DEF-upper_arm${side}`).x + s * 0.03, t.joint(`DEF-upper_arm${side}`).y + 0.01, t.joint(`DEF-upper_arm${side}`).z, 0.12, 0.085, 0.12));
  }
}
const cone = (r: number, long: number, lean: number, x: number, y: number, z: number, flat = 0.3) => new ConeGeometry(r, long, 5).deleteAttribute('uv').scale(flat, 1, 1).rotateX(lean).translate(x, y, z) as BufferGeometry;
/** O atlante: crista da testa à nuca, nadadeira no antebraço e na canela, ombro de coral, saiote de rede. */
function scales(t: Tailor): void {
  t.rigid('DEF-head', 'atlante-luz', box(-0.052, 1.7, 0.116, 0.07, 0.04, 0.024), box(0.052, 1.7, 0.116, 0.07, 0.04, 0.024));
  t.rigid('DEF-head', 'atlante-barbatana', ...[0, 1, 2, 3, 4, 5].map((i) => cone(0.09, 0.3 - 0.028 * Math.abs(i - 2), 0.5 - 0.42 * i, 0, 1.86 - 0.055 * Math.max(0, i - 2) - 0.02 * Math.abs(i - 1), 0.07 - 0.062 * i, 0.22)), ...[1, -1].flatMap((s) => [0, 1, 2].map((i) => new ConeGeometry(0.045, 0.24 - 0.04 * i, 4).deleteAttribute('uv').scale(1, 1, 0.3).rotateZ(-s * (0.95 + 0.5 * i)).translate(s * (0.19 - 0.012 * i), 1.75 - 0.06 * i, -0.01) as BufferGeometry)));
  t.skirt('atlante-coral', 0.04, 0.72);
  t.band({ material: 'atlante-barbatana', center: new Vector3(0, 1.02, 0), normal: up, width: 0.05, lift: 0.028, reach: 0.34 });
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), shin = t.joint(`DEF-shin${side}`);
    if (side === 'R') t.rigid(`DEF-upper_arm${side}`, 'atlante-coral', dome(shoulder.x + s * 0.03, shoulder.y, shoulder.z, 0.13), ...[0, 1, 2].map((i) => new ConeGeometry(0.03, 0.2 - 0.03 * i, 5).deleteAttribute('uv').rotateZ(-s * (0.2 + 0.45 * i)).translate(shoulder.x + s * (0.03 + 0.06 * i), shoulder.y + 0.17 - 0.03 * i, shoulder.z) as BufferGeometry));
    t.rigid(`DEF-forearm${side}`, 'atlante-barbatana', ...[0.25, 0.5, 0.75].map((k, i) => cone(0.07, 0.2 - 0.03 * i, -1.9, arm.x + (hand.x - arm.x) * k, arm.y + (hand.y - arm.y) * k + 0.02, arm.z + (hand.z - arm.z) * k - 0.12, 0.25)));
    t.rigid(`DEF-shin${side}`, 'atlante-barbatana', ...[0, 1].map((i) => cone(0.07, 0.2, -2.1, shin.x, shin.y - 0.1 - 0.13 * i, shin.z - 0.12, 0.25)));
  }
}
/** O mareante: a cabeça dentro de uma medusa acesa, com os fios caindo em volta até o joelho. */
function jelly(t: Tailor): void {
  const p = (x: number, y: number, z: number) => new Vector3(x, y, z);
  t.rigid('DEF-head', 'atlante-luz', box(-0.05, 1.69, 0.12, 0.062, 0.05, 0.022), box(0.05, 1.69, 0.12, 0.062, 0.05, 0.022));
  t.rigid('DEF-head', 'atlante-medusa', dome(0, 1.79, -0.02, 0.36, [1, 0.82, 1], 0.5), rim(0, 1.79, -0.02, 0.36, [1, 0.82, 1], 0.5));
  t.rigid('DEF-head', 'atlante-barbatana', ...[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + 0.6; return ball(Math.sin(a) * 0.13, 2.05, -0.02 + Math.cos(a) * 0.13, 0.055, 0.03, 0.055); }));
  // Os fios: os de trás compridos, os da frente curtos, para o rosto aparecer.
  t.rigid('DEF-head', 'atlante-medusa', ...Array.from({ length: 15 }, (_, i) => { const a = 0.62 + (i / 14) * (Math.PI * 2 - 1.24), x = Math.sin(a) * 0.33, z = -0.02 + Math.cos(a) * 0.33, long = 0.5 + 0.55 * (0.5 - 0.5 * Math.cos(a)) + 0.12 * (i % 3); return twig([p(x, 1.8, z), p(x * 1.12, 1.8 - long * 0.4, z * 1.12), p(x * 0.92, 1.8 - long * 0.75, z), p(x * 1.05, 1.8 - long, z * 1.08)], 0.026, 0.009); }));
  t.skirt('atlante-medusa', 0.06, 0.4);
  t.band({ material: 'atlante-coral', center: p(0, 1.02, 0), normal: up, width: 0.06, lift: 0.03, reach: 0.34 });
  for (const side of ['L', 'R'] as const) { const s = side === 'L' ? 1 : -1, at = t.joint(`DEF-upper_arm${side}`); t.rigid(`DEF-upper_arm${side}`, 'atlante-coral', ball(at.x + s * 0.04, at.y + 0.02, at.z, 0.13, 0.1, 0.13), new TorusGeometry(0.09, 0.02, 5, 14).deleteAttribute('uv').rotateX(Math.PI / 2).translate(at.x + s * 0.04, at.y + 0.07, at.z) as BufferGeometry); }
}
/** O gigante: ombros de laje com relva em cima, barba de raiz, e uma cabeça pequena para o tamanho dele. */
function colossus(t: Tailor): void {
  const p = (x: number, y: number, z: number) => new Vector3(x, y, z);
  t.rigid('DEF-head', 'atlante-luz', box(-0.042, 1.7, 0.118, 0.046, 0.026, 0.02), box(0.042, 1.7, 0.118, 0.046, 0.026, 0.02));
  t.rigid('DEF-head', 'gigante-laje', box(0, 1.745, 0.095, 0.24, 0.05, 0.09), dome(0, 1.74, -0.02, 0.135, [1, 0.8, 1.05], 0.5));
  t.rigid('DEF-head', 'gigante-relva', ...Array.from({ length: 9 }, (_, i) => { const x = -0.12 + i * 0.03, long = 0.34 - 1.6 * Math.abs(x) + 0.05 * (i % 2); return twig([p(x * 0.7, 1.63, 0.1), p(x, 1.63 - long * 0.5, 0.19), p(x * 1.1, 1.63 - long, 0.17)], 0.026, 0.008); }));
  t.skirt('trapo', 0.05, 0.62);
  t.band({ material: 'gigante-laje', center: p(0, 1.02, 0), normal: up, width: 0.09, lift: 0.035, reach: 0.36 });
  t.rigid('DEF-spine003', 'gigante-laje', box(0, 1.42, -0.16, 0.42, 0.34, 0.1), box(0.05, 1.2, -0.15, 0.3, 0.16, 0.08));
  t.rigid('DEF-spine003', 'gigante-relva', ...Array.from({ length: 12 }, (_, i) => cone(0.03, 0.13 + 0.05 * (i % 3), -0.2 - 0.15 * (i % 2), -0.19 + i * 0.035, 1.62, -0.17, 0.7)));
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, at = t.joint(`DEF-upper_arm${side}`), arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), shin = t.joint(`DEF-shin${side}`), mid = arm.clone().lerp(hand, 0.5);
    t.rigid(`DEF-upper_arm${side}`, 'gigante-laje', box(at.x + s * 0.04, at.y + 0.03, at.z, 0.27, 0.15, 0.27), box(at.x + s * 0.1, at.y - 0.07, at.z, 0.18, 0.1, 0.22));
    t.rigid(`DEF-upper_arm${side}`, 'gigante-relva', ...Array.from({ length: 8 }, (_, i) => cone(0.03, 0.12 + 0.05 * (i % 3), 0.3 * Math.sin(i * 2), at.x + s * 0.04 - 0.1 + 0.03 * i, at.y + 0.14, at.z - 0.06 + 0.12 * (i % 2), 0.7)));
    t.rigid(`DEF-forearm${side}`, 'gigante-laje', box(mid.x, mid.y + 0.02, mid.z, 0.17, 0.14, 0.15));
    t.rigid(`DEF-shin${side}`, 'gigante-laje', box(shin.x, shin.y - 0.02, shin.z + 0.05, 0.13, 0.16, 0.09));
  }
}
/** O Pomareiro: o mesmo povo, e muito mais velho. A laje fechou em volta dele, e uma macieira inteira pegou nas costas. */
function keeper(t: Tailor): void {
  colossus(t);
  const p = (x: number, y: number, z: number) => new Vector3(x, y, z), slab = (x: number, y: number, z: number, w: number, h: number, d: number, tilt: number) => box(0, 0, 0, w, h, d).rotateZ(tilt).translate(x, y, z);
  // O peito e a barriga, em lajes que se cobrem como escama; e a coroa partida, de pedra de pé.
  t.rigid('DEF-spine003', 'gigante-laje', slab(-0.1, 1.4, 0.15, 0.21, 0.19, 0.07, 0.09), slab(0.11, 1.38, 0.15, 0.2, 0.2, 0.07, -0.07));
  t.rigid('DEF-spine001', 'gigante-laje', slab(0.02, 1.2, 0.14, 0.27, 0.13, 0.06, 0.05), slab(-0.03, 1.09, 0.13, 0.22, 0.11, 0.05, -0.06));
  t.rigid('DEF-head', 'gigante-laje', ...[-2, -1, 0, 1, 2].map((i) => box(0, 0, 0, 0.05, 0.15 - 0.03 * Math.abs(i), 0.045).rotateZ(-i * 0.2).translate(i * 0.052, 1.85 - 0.018 * i * i, -0.01)));
  // A barba de raiz vai até o cinto.
  t.rigid('DEF-head', 'gigante-relva', ...Array.from({ length: 7 }, (_, i) => { const x = -0.075 + i * 0.025, long = 0.52 - 2.2 * Math.abs(x); return twig([p(x * 0.6, 1.62, 0.12), p(x * 1.2, 1.62 - long * 0.5, 0.235), p(x * 1.3, 1.62 - long, 0.21)], 0.022, 0.006); }));
  // O tronco sai do ombro esquerdo para trás, e se abre em três galhos carregados.
  const trunk = [p(0.1, 1.3, -0.18), p(0.16, 1.62, -0.3), p(0.1, 1.92, -0.36), p(0.16, 2.12, -0.34)], tops = [p(-0.18, 2.24, -0.4), p(0.24, 2.4, -0.34), p(0.52, 2.12, -0.3)];
  t.rigid('DEF-spine003', 'coro-galho', twig(trunk, 0.085, 0.055), ...tops.map((q, i) => twig([trunk[2 + (i > 0 ? 1 : 0)]!, trunk[3]!.clone().lerp(q, 0.55).add(p(0, 0.05, 0)), q], 0.045, 0.018)));
  // Folha por folha, para fora do ramo: o que se vê é a ponta delas, e o céu no meio.
  const hash = (n: number) => { const h = Math.sin(n * 57.3 + 4.1) * 43758.5453; return h - Math.floor(h); }, leaves: BufferGeometry[][] = [[], []];
  tops.forEach((q, i) => {
    for (let k = 0; k < 30; k++) {
      const a = k * 2.4, up = 1 - (2 * (k + 0.5)) / 30, flat = Math.sqrt(1 - up * up), r = 0.15 + 0.1 * hash(k + i * 40), way = p(Math.cos(a) * flat, up * 0.8, Math.sin(a) * flat), long = 0.11 + 0.07 * hash(k * 3 + i);
      const leaf = new ConeGeometry(0.042, long, 4).deleteAttribute('uv').scale(1, 1, 0.45).translate(0, long / 2, 0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.clone().normalize())) as BufferGeometry;
      leaves[k % 3 ? 0 : 1]!.push(leaf.translate(q.x + way.x * r, q.y + way.y * r, q.z + way.z * r));
    }
  });
  t.rigid('DEF-spine003', 'pomareiro-folha', ...leaves[0]!);
  t.rigid('DEF-spine003', 'pomareiro-sombra', ...leaves[1]!);
  t.rigid('DEF-spine003', 'pomareiro-fruta', ...tops.flatMap((q, i) => [0, 1, 2, 3].map((k) => ball(q.x + 0.22 * Math.cos(k * 1.7 + i * 1.3), q.y - 0.12 + 0.05 * (k % 2), q.z + 0.18 * Math.sin(k * 1.7 + i * 1.3), 0.042, 0.044, 0.042))));
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, arm = t.joint(`DEF-forearm${side}`), hand = t.joint(`DEF-hand${side}`), thigh = t.joint(`DEF-thigh${side}`), foot = t.joint(`DEF-foot${side}`), low = arm.clone().lerp(hand, 0.24), far = arm.clone().lerp(hand, 0.82);
    t.rigid(`DEF-forearm${side}`, 'gigante-laje', box(low.x, low.y + 0.01, low.z, 0.13, 0.17, 0.17), box(far.x, far.y + 0.02, far.z, 0.1, 0.13, 0.15));
    t.rigid(`DEF-thigh${side}`, 'gigante-laje', box(thigh.x + s * 0.05, thigh.y - 0.14, thigh.z + 0.05, 0.16, 0.24, 0.13));
    t.rigid(`DEF-foot${side}`, 'gigante-laje', box(foot.x, foot.y - 0.02, foot.z + 0.07, 0.14, 0.1, 0.24));
  }
}
/** O guarda de corda: uma armadura oca com farda pintada, capacete alto de guarda de rua, um farol no lugar do rosto e a chave de dar corda nas costas. */
function clockwork(t: Tailor): void {
  const p = (x: number, y: number, z: number) => new Vector3(x, y, z), pipe = (x: number, y: number, z: number, top: number, low: number, h: number) => new CylinderGeometry(top, low, h, 14).deleteAttribute('uv').translate(x, y, z) as BufferGeometry;
  t.rigid('DEF-head', 'maquina-ferro', pipe(0, 1.69, 0, 0.115, 0.1, 0.2), box(0, 1.6, 0.03, 0.17, 0.05, 0.17));
  t.rigid('DEF-head', 'maquina-olho', ball(0, 1.7, 0.108, 0.058, 0.058, 0.026));
  t.rigid('DEF-head', 'maquina-latao', new TorusGeometry(0.066, 0.017, 6, 18).deleteAttribute('uv').translate(0, 1.7, 0.112) as BufferGeometry, ball(0, 2.045, -0.01, 0.024, 0.036, 0.024), box(0, 1.87, 0.128, 0.062, 0.076, 0.016));
  t.rigid('DEF-head', 'maquina-farda', dome(0, 1.79, -0.008, 0.138, [0.96, 1.72, 1.04], 0.5), pipe(0, 1.785, -0.004, 0.142, 0.168, 0.03));
  t.skirt('maquina-farda', 0.02, 0.7, { gap: 0.1 });
  t.band({ material: 'maquina-latao', center: p(0, 1.03, 0), normal: up, width: 0.06, lift: 0.028, reach: 0.34 });
  t.rigid('DEF-spine003', 'maquina-latao', ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => ball(s * 0.06, 1.13 + i * 0.085, 0.172, 0.014, 0.014, 0.01))));
  // A chave, com as duas asas: é o que se vê dele de costas.
  t.rigid('DEF-spine003', 'maquina-latao', new CylinderGeometry(0.02, 0.02, 0.2, 8).deleteAttribute('uv').rotateX(Math.PI / 2).translate(0, 1.32, -0.22) as BufferGeometry, ...[-1, 1].map((s) => new TorusGeometry(0.085, 0.024, 6, 18).deleteAttribute('uv').scale(1, 0.8, 1).translate(s * 0.1, 1.32, -0.32) as BufferGeometry));
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), arm = t.joint(`DEF-forearm${side}`), shin = t.joint(`DEF-shin${side}`);
    t.rigid(`DEF-upper_arm${side}`, 'maquina-ferro', dome(shoulder.x + s * 0.02, shoulder.y, shoulder.z, 0.115));
    t.rigid(`DEF-upper_arm${side}`, 'maquina-latao', rim(shoulder.x + s * 0.02, shoulder.y, shoulder.z, 0.115));
    t.rigid(`DEF-forearm${side}`, 'maquina-latao', ball(arm.x, arm.y, arm.z, 0.052, 0.058, 0.058));
    t.rigid(`DEF-shin${side}`, 'maquina-latao', ball(shin.x, shin.y + 0.01, shin.z + 0.02, 0.066, 0.062, 0.066));
  }
}
/** O porta-estandarte: casaca vinho de oficial, galão, dragona dos dois lados, e o chapéu de dois bicos com pluma. O rosto fica na sombra da aba. */
function officer(t: Tailor): void {
  const p = (x: number, y: number, z: number) => new Vector3(x, y, z);
  eyes(t);
  t.rigid('DEF-head', 'escudo', ball(0, 1.63, -0.03, 0.112, 0.13, 0.1), new ConeGeometry(0.29, 0.24, 24).deleteAttribute('uv').scale(1, 1, 0.42).translate(0, 1.885, 0.0) as BufferGeometry);
  t.rigid('DEF-head', 'oficial-galao', new TorusGeometry(0.285, 0.016, 5, 28).deleteAttribute('uv').rotateX(Math.PI / 2).scale(1, 1, 0.42).translate(0, 1.768, 0.0) as BufferGeometry, ball(0, 1.86, 0.075, 0.036, 0.036, 0.018));
  t.rigid('DEF-head', 'oficial-bandeira', ...[0, 1, 2, 3].map((i) => ball(0.1 + 0.02 * i, 1.94 + 0.055 * i, -0.02 - 0.04 * i, 0.04 - 0.004 * i, 0.05, 0.04)));
  t.skirt('oficial-casaca', 0.02, 1.02, { gap: 0.3, flare: 0.95 });
  t.band({ material: 'oficial-galao', center: p(0, 1.03, 0), normal: up, width: 0.055, lift: 0.028, reach: 0.34 });
  t.rigid('DEF-spine003', 'oficial-galao', ...[0, 1, 2, 3].map((i) => box(0, 1.15 + i * 0.075, 0.17, 0.2 - 0.014 * i, 0.018, 0.02)), box(0.06, 1.28, 0.16, 0.045, 0.42, 0.02).rotateZ(0) as BufferGeometry);
  t.rigid('DEF-spine003', 'oficial-casaca', new CylinderGeometry(0.1, 0.125, 0.09, 14, 1, true).deleteAttribute('uv').translate(0, 1.5, -0.005) as BufferGeometry);
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1, at = t.joint(`DEF-upper_arm${side}`), shin = t.joint(`DEF-shin${side}`), hand = t.joint(`DEF-hand${side}`), arm = t.joint(`DEF-forearm${side}`);
    t.rigid(`DEF-upper_arm${side}`, 'oficial-galao', ball(at.x + s * 0.03, at.y + 0.055, at.z, 0.11, 0.03, 0.09), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - 0.5) * 2.4; return box(at.x + s * (0.03 + Math.cos(a) * 0.105), at.y + 0.005, at.z + Math.sin(a) * 0.09, 0.02, 0.085, 0.02); }));
    t.rigid(`DEF-forearm${side}`, 'oficial-galao', new TorusGeometry(0.056, 0.016, 5, 14).deleteAttribute('uv').rotateY(Math.PI / 2).translate(arm.x + (hand.x - arm.x) * 0.8, arm.y + (hand.y - arm.y) * 0.8, arm.z + (hand.z - arm.z) * 0.8) as BufferGeometry);
    t.rigid(`DEF-shin${side}`, 'escudo', ball(shin.x, shin.y + 0.02, shin.z + 0.03, 0.07, 0.06, 0.055));
  }
}
function wear(kind: FallenKind) {
  if (kind === 'guarda') return clockwork;
  if (kind === 'alferes') return officer;
  if (kind === 'pomareiro') return keeper;
  if (kind === 'druida') return robe;
  if (kind === 'atlante') return scales;
  if (kind === 'mareante') return jelly;
  if (kind === 'gigante') return colossus;
  return (t: Tailor): void => {
    eyes(t);
    t.skirt('trapo', 0.05, kind === 'bruto' ? 0.8 : 0.62);
    t.band({ material: 'cobre-velho', center: new Vector3(0, 1.02, 0), normal: up, width: 0.06, lift: 0.026, reach: 0.34 });
    // Pele de bicho nos ombros, de um lado só nos menores.
    t.rigid('DEF-spine003', 'pelego', ball(0, 1.46, -0.07, 0.17, 0.09, 0.11));
    for (const side of ['L', 'R'] as const) {
      const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), shin = t.joint(`DEF-shin${side}`);
      if (kind === 'bruto' || side === 'R') {
        const at = [shoulder.x + s * 0.03, shoulder.y - 0.004, shoulder.z] as const, r = kind === 'bruto' ? 0.16 : 0.125;
        t.rigid(`DEF-upper_arm${side}`, 'ferro-velho', dome(...at, r));
        t.rigid(`DEF-upper_arm${side}`, 'cobre-velho', rim(...at, r));
        if (kind === 'bruto') for (const [dx, tilt] of [[-0.05, 0.25], [0.05, -0.3]] as const) t.rigid(`DEF-upper_arm${side}`, 'osso', new ConeGeometry(0.032, 0.16, 6).deleteAttribute('uv').rotateZ(s * tilt).translate(at[0] + s * dx, at[1] + 0.21, at[2]));
      } else t.rigid(`DEF-upper_arm${side}`, 'pelego', ball(shoulder.x + s * 0.04, shoulder.y + 0.01, shoulder.z, 0.11, 0.1, 0.12));
      t.rigid(`DEF-shin${side}`, 'cobre-velho', ball(shin.x, shin.y + 0.01, shin.z + 0.046, 0.052, 0.056, 0.036));
    }
    if (kind === 'guerreiro') {
      // Elmo de calota com nasal e um escudo redondo no antebraço.
      t.rigid('DEF-head', 'ferro-velho', dome(0, 1.725, -0.006, 0.122, [0.94, 1.08, 1.05], 0.5), box(0, 1.715, 0.126, 0.026, 0.1, 0.02), new ConeGeometry(0.03, 0.09, 8).deleteAttribute('uv').translate(0, 1.88, -0.006));
      t.rigid('DEF-head', 'cobre-velho', rim(0, 1.725, -0.006, 0.122, [0.94, 1.08, 1.05], 0.5));
      const arm = t.joint('DEF-forearmL'), hand = t.joint('DEF-handL'), c = arm.clone().lerp(hand, 0.62);
      t.rigid('DEF-forearmL', 'escudo', new CylinderGeometry(0.3, 0.3, 0.03, 18).deleteAttribute('uv').translate(c.x, c.y + 0.075, c.z));
      t.rigid('DEF-forearmL', 'cobre-velho', new TorusGeometry(0.3, 0.02, 5, 22).deleteAttribute('uv').rotateX(Math.PI / 2).translate(c.x, c.y + 0.078, c.z), ball(c.x, c.y + 0.09, c.z, 0.08, 0.05, 0.08));
    } else if (kind === 'lanceiro') {
      // Capuz fundo, com a caveira dentro.
      t.rigid('DEF-head', 'trapo', dome(0, 1.7, -0.022, 0.135, [0.95, 1.14, 1.02], 0.56), ball(0, 1.63, -0.07, 0.118, 0.13, 0.075));
      t.rigid('DEF-spine003', 'trapo', new CylinderGeometry(0.11, 0.2, 0.16, 12, 1, true).deleteAttribute('uv').translate(0, 1.46, -0.01));
    } else {
      t.rigid('DEF-head', 'ferro-velho', dome(0, 1.715, -0.006, 0.126, [0.96, 1.05, 1.05], 0.5));
      t.rigid('DEF-head', 'cobre-velho', rim(0, 1.715, -0.006, 0.126, [0.96, 1.05, 1.05], 0.5));
      t.rigid('DEF-head', 'osso', ...horn(1, 0.11, 1.76, -0.01, 0.42), ...horn(-1, -0.11, 1.76, -0.01, 0.42));
      t.rigid('DEF-head', 'pelego', ball(0, 1.58, 0.075, 0.075, 0.09, 0.05));
      t.rigid('DEF-spine003', 'cobre-velho', new TorusGeometry(0.075, 0.014, 5, 14).deleteAttribute('uv').translate(0, 1.33, 0.165));
    }
  };
}

export const fallenOutfit = (kind: FallenKind): Outfit => ({
  materials: kind === 'guarda' || kind === 'alferes' ? { ...FALLEN_MATERIALS, ...EASTERN_MATERIALS } : FALLEN_MATERIALS,
  garment(bone, x, y) {
    const a = Math.abs(x);
    if (kind === 'druida') return /head|neck/.test(bone) ? 'pele-morta' : /hand|f_|thumb/.test(bone) ? 'osso' : 'coro-manto';
    if (kind === 'atlante' || kind === 'mareante') return /spine/.test(bone) && a < 0.1 ? 'atlante-ventre' : /hips|thigh/.test(bone) ? (kind === 'mareante' ? 'atlante-medusa' : 'atlante-coral') : 'atlante-escama';
    if (kind === 'gigante' || kind === 'pomareiro') return /hips|thigh/.test(bone) ? 'trapo' : 'gigante-barro';
    if (kind === 'guarda') return /head|neck|hand|f_|thumb|forearm|foot|toe/.test(bone) ? 'maquina-ferro' : /shin/.test(bone) ? 'maquina-ferro' : 'maquina-farda';
    if (kind === 'alferes') return /head|neck/.test(bone) ? 'pele-morta' : /hand|f_|thumb/.test(bone) ? 'osso' : /shin|foot|toe/.test(bone) ? 'escudo' : /thigh/.test(bone) ? 'pele-morta' : 'oficial-casaca';
    if (/head/.test(bone)) return 'osso';
    if (/neck/.test(bone)) return 'pele-morta';
    if (/shoulder|upper_arm|forearm/.test(bone)) return a < 0.17 ? (kind === 'lanceiro' ? 'trapo' : 'ferro-velho') : a < 0.3 ? 'trapo' : a > 0.52 ? 'pelego' : 'pele-morta';
    if (/hand|f_|thumb/.test(bone)) return 'osso';
    if (/spine/.test(bone)) return kind === 'lanceiro' ? 'trapo' : y > 1.08 ? 'ferro-velho' : 'trapo';
    if (/hips|thigh/.test(bone)) return 'trapo';
    return y > 0.3 ? 'pele-morta' : 'pelego';
  },
  ease: { 'ferro-velho': kind === 'bruto' ? 0.05 : 0.022, trapo: 0.014, pelego: 0.022, 'pele-morta': kind === 'bruto' ? 0.028 : 0, osso: 0, 'gigante-barro': 0.03, 'maquina-farda': 0.02, 'maquina-ferro': 0.012, 'oficial-casaca': 0.018 },
  shape(at, bone) {
    if (kind === 'bruto' && /spine/.test(bone)) at.z *= 1.18;
    // Largo de peito e de braço: gigante não é gente aumentada.
    if (kind === 'gigante' && /spine|shoulder/.test(bone)) { at.z *= 1.3; at.x *= 1.12; }
    if (kind === 'pomareiro' && /spine|shoulder/.test(bone)) { at.z *= 1.42; at.x *= 1.2; }
  },
  wear: wear(kind),
});

const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const stick = (r: number, from: number, to: number) => bare(new CylinderGeometry(r, r, to - from, 7).translate(0, (from + to) / 2, 0));

/** A arma de cada um. Origem na mão; +y é para onde ela aponta. */
export function fallenWeapon(kind: FallenKind): Group {
  if (kind === 'guerreiro') {
    const blade = mergeGeometries([bare(new CylinderGeometry(0.036, 0.046, 0.66, 4).rotateY(Math.PI / 4).scale(1, 1, 0.28).translate(0, 0.45, 0)), bare(new ConeGeometry(0.051, 0.12, 4).rotateY(Math.PI / 4).scale(1, 1, 0.28).translate(0, 0.84, 0))]);
    return new Group().add(part(blade, 'lamina-velha'), part(mergeGeometries([bare(box(0, 0.1, 0, 0.2, 0.036, 0.045)), stick(0.017, -0.08, 0.1), bare(ball(0, -0.1, 0, 0.032, 0.028, 0.032))]), 'cobre-velho'));
  }
  if (kind === 'druida') {
    // O cajado: um galho torto, mais alto que ele, que se enrola no alto em volta de uma semente acesa.
    const q = (x: number, y: number, z = 0) => new Vector3(x, y, z), hook = Array.from({ length: 10 }, (_, i) => { const a = -0.35 + i * 0.56, r = 0.3 - 0.012 * i; return q(0.02 + Math.sin(a) * r, 1.44 - Math.cos(a) * r, 0); });
    return new Group().add(part(mergeGeometries([bare(twig([q(0.02, -1.02), q(-0.03, -0.4, 0.02), q(0.02, 0.2), q(-0.02, 0.8, 0.02), hook[0]!], 0.036, 0.034)), bare(twig(hook, 0.034, 0.014)), bare(twig([q(-0.01, 0.7), q(-0.12, 0.86, 0.03), q(-0.14, 1.02, 0.02)], 0.018, 0.007))]), 'coro-galho'), part(bare(ball(0.02, 1.44, 0, 0.1, 0.13, 0.1)), 'coro-luz'));
  }
  if (kind === 'atlante') {
    // O tridente: cabo de coral, três pontas acesas.
    const tine = (x: number, long: number) => bare(new ConeGeometry(0.03, long, 4).translate(x, 1.24 + long / 2, 0));
    return new Group().add(part(mergeGeometries([tine(0, 0.42), tine(0.13, 0.3), tine(-0.13, 0.3)]), 'atlante-luz'), part(mergeGeometries([bare(box(0, 1.23, 0, 0.32, 0.05, 0.05)), stick(0.022, -0.85, 1.24), bare(ball(0, 0.3, 0, 0.034, 0.05, 0.034))]), 'atlante-coral'));
  }
  if (kind === 'mareante') return new Group().add(part(mergeGeometries([stick(0.024, -1, 1.2), bare(new TorusGeometry(0.17, 0.03, 6, 18).translate(0, 1.38, 0))]), 'atlante-coral'), part(bare(ball(0, 1.38, 0, 0.1, 0.1, 0.1)), 'atlante-luz'));
  if (kind === 'pomareiro') {
    // Um tronco inteiro, com a pedra que as raízes abraçavam ainda presa nelas: é ela que parte o chão.
    const q = (x: number, y: number, z = 0) => new Vector3(x, y, z), root = (a: number, r: number, y: number) => q(Math.cos(a) * r, y, Math.sin(a) * r);
    return new Group().add(
      part(mergeGeometries([bare(twig([q(0, -0.42), q(0.02, 0.2), q(-0.015, 0.78)], 0.042, 0.085)), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05; return bare(twig([q(0, 0.7), root(a, 0.2, 0.84), root(a + 0.2, 0.235, 1.02), root(a + 0.35, 0.1, 1.2)], 0.036, 0.016)); }), ...[0, 1, 2].map((i) => bare(twig([q(0, -0.36), root(i * 2.1, 0.08, -0.5), root(i * 2.1 + 0.4, 0.16, -0.6)], 0.022, 0.008)))]), 'coro-galho'),
      part(mergeGeometries([bare(new DodecahedronGeometry(0.21, 0).scale(1, 0.92, 0.95).translate(0, 1, 0)), bare(new DodecahedronGeometry(0.1, 0).translate(0.13, 0.86, 0.05))]), 'gigante-laje'));
  }
  if (kind === 'gigante') {
    // Uma árvore do pomar, arrancada com raiz e tudo.
    const q = (x: number, y: number, z = 0) => new Vector3(x, y, z);
    return new Group().add(part(mergeGeometries([bare(twig([q(0, -0.35), q(0.02, 0.2), q(-0.02, 0.75)], 0.045, 0.1)), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05; return bare(twig([q(0, 0.7), q(Math.cos(a) * 0.12, 0.84, Math.sin(a) * 0.12), q(Math.cos(a) * 0.24, 0.92 + 0.05 * (i % 2), Math.sin(a) * 0.24)], 0.05, 0.014)); })]), 'coro-galho'));
  }
  if (kind === 'guarda') {
    // Alabarda de guarda-noturno: a lâmina de um lado, o gancho de pendurar lampião do outro.
    return new Group().add(part(mergeGeometries([bare(new CylinderGeometry(0.24, 0.24, 0.03, 20, 1, false, -0.95, 1.9).rotateX(Math.PI / 2).translate(0, 1.02, 0)), bare(new ConeGeometry(0.045, 0.3, 6).translate(0, 1.36, 0))]), 'lamina-velha'), part(stick(0.021, -0.8, 1.22), 'maquina-ferro'), part(mergeGeometries([stick(0.034, 0.86, 1.18), stick(0.03, -0.84, -0.76), bare(new TorusGeometry(0.075, 0.014, 5, 14, 4.2).rotateZ(1.2).translate(-0.1, 1.02, 0))]), 'maquina-latao'));
  }
  if (kind === 'alferes') {
    // O estandarte: haste comprida, ponta de lança, travessa, e o pano rasgado que desce dela em três línguas.
    const cloth = (x: number, long: number) => { const g = new BoxGeometry(0.2, long, 0.018, 1, 5, 1), at = g.getAttribute('position'); for (let i = 0; i < at.count; i++) { const y = at.getY(i) / long; at.setZ(i, at.getZ(i) + 0.05 * Math.sin(y * 5 + x * 7)); if (y < -0.45) at.setX(i, at.getX(i) * 0.35); } g.computeVertexNormals(); return bare(g.translate(x, 1.5 - long / 2, 0.02)); };
    return new Group().add(part(mergeGeometries([bare(new ConeGeometry(0.06, 0.28, 4).scale(1, 1, 0.4).translate(0, 1.82, 0)), stick(0.03, 1.62, 1.7)]), 'lamina-velha'), part(mergeGeometries([stick(0.02, -0.95, 1.64), bare(box(0.32, 1.52, 0, 0.68, 0.03, 0.03))]), 'escudo'), part(mergeGeometries([cloth(0.13, 0.74), cloth(0.33, 0.9), cloth(0.53, 0.66)]), 'oficial-bandeira'), part(mergeGeometries([bare(new TorusGeometry(0.1, 0.02, 5, 16).translate(0.33, 1.18, 0.05)), bare(ball(0.66, 1.52, 0, 0.03, 0.03, 0.03))]), 'oficial-galao'));
  }
  if (kind === 'lanceiro') return new Group().add(
    part(mergeGeometries([bare(new ConeGeometry(0.075, 0.34, 4).scale(1, 1, 0.35).translate(0, 1.42, 0)), bare(new ConeGeometry(0.075, 0.09, 4).rotateX(Math.PI).scale(1, 1, 0.35).translate(0, 1.205, 0))]), 'lamina-velha'),
    part(stick(0.019, -0.85, 1.2), 'escudo'), part(mergeGeometries([stick(0.03, 1.1, 1.18), stick(0.026, 0.3, 0.36)]), 'cobre-velho'));
  // Marreta de pedra e ferro.
  return new Group().add(part(bare(box(0, 0.86, 0, 0.44, 0.26, 0.26)), 'ferro-velho'), part(mergeGeometries([bare(box(0.19, 0.86, 0, 0.05, 0.3, 0.3)), bare(box(-0.19, 0.86, 0, 0.05, 0.3, 0.3)), stick(0.034, -0.5, -0.44)]), 'cobre-velho'), part(stick(0.026, -0.5, 0.75), 'escudo'));
}

/** `more` são os outros golpes, na ordem de `FoeDef.more`. */
export interface FallenMoves { carry: AnimationClip | null; blow: Strike; more?: readonly Strike[] }

/** `sword` é o clipe de espada da biblioteca: o do guerreiro. Os outros dois têm golpes próprios. */
export function fallenMoves(kind: FallenKind, humanoid: Object3D, idle: AnimationClip, fist: AnimationClip, sword: AnimationClip): FallenMoves {
  if (kind === 'guerreiro') return { carry: null, blow: { clip: sword, from: 0.4, to: 0.52 } };
  const clip = choreographer(humanoid, idle, fist);
  if (kind === 'druida' || kind === 'mareante') {
    const carry: Stance = { grip: [-0.3, 1.08, 0.2], way: [-0.05, 1, 0.06], edge: [1, 0, 0], free: [0.26, 1.0, 0.2] };
    const back: Stance = { ...carry, grip: [-0.44, 1.36, -0.06], way: [-0.45, 0.9, -0.35], turn: [0, -0.5, 0], bend: [0, -0.3, 0] }, hit: Stance = { ...carry, grip: [-0.04, 1.14, 0.46], way: [0.5, 0.42, 0.75], turn: [0.1, 0.35, 0], bend: [0.15, 0.25, 0], left: [0.14, 0, 0.34, 0.1], right: [-0.2, 0, -0.3, -0.3] };
    // A raiz: ergue o cajado com as duas mãos e o crava no chão.
    const high: Stance = { grip: [-0.12, 1.5, 0.3], way: [0, 1, 0.02], edge: [1, 0, 0], free: [0.12, 1.36, 0.32], hips: [0, 0.02, 0], bend: [-0.16, 0, 0], look: [-0.25, 0, 0] }, down: Stance = { ...high, grip: [-0.1, 0.98, 0.4], free: [0.12, 0.84, 0.42], hips: [0, -0.24, 0.05], bend: [0.38, 0, 0], look: [0.3, 0, 0], left: [0.18, 0, 0.3, 0.2], right: [-0.2, 0, -0.18, -0.4] };
    // O canto: braços abertos, cabeça para trás, e o corpo vai e vem.
    const sing = (s: number): Stance => ({ grip: [-0.56, 1.5 + 0.05 * s, 0.12], way: [-0.2, 1, 0], edge: [1, 0, 0], free: [0.56, 1.58 - 0.05 * s, 0.14], turn: [0, 0.14 * s, 0.05 * s], bend: [-0.2, 0.1 * s, 0], look: [-0.42, 0, 0.1 * s] });
    return {
      carry: clip('Cajado em pé', [[0, carry]]), blow: { clip: clip('Cajadada', [[0, carry], [0.34, back], [0.42, back], [0.52, hit], [0.72, hit], [1.1, carry]], 30), from: 0.46, to: 0.58 },
      more: [{ clip: clip('Raiz', [[0, carry], [0.5, high], [0.94, high], [1.06, down], [1.36, down], [1.7, carry]], 30), from: 1.05, to: 1.1 }, { clip: clip('Canto', [[0, carry], [0.4, sing(1)], [0.8, sing(-1)], [1.2, sing(1)], [1.6, sing(-1)], [1.75, sing(0)], [2.2, carry]], 30), from: 1.7, to: 1.75 }],
    };
  }
  if (kind === 'guarda') {
    // Varre de lado a lado, com o tronco inteiro girando de uma vez, como quem foi feito para um movimento só.
    const carry: Stance = { grip: [-0.3, 1.04, 0.14], way: [-0.06, 1, 0.04], edge: [1, 0, 0], free: [0.3, 0.9, 0.06] };
    const cock: Stance = { grip: [-0.4, 1.16, 0.0], way: [-0.85, 0.3, -0.35], edge: [0, 0, 1], low: 0.34, hips: [0, -0.05, -0.05], turn: [0, -0.75, 0], bend: [0, -0.45, 0], left: [0.16, 0, 0.24, 0.1], right: [-0.2, 0, -0.22, -0.7] };
    const across: Stance = { ...cock, grip: [0.0, 1.06, 0.46], way: [0.15, -0.04, 1], hips: [0, -0.1, 0.08], turn: [0.06, 0.1, 0], bend: [0.08, 0.1, 0] }, past: Stance = { ...cock, grip: [0.32, 1.08, 0.24], way: [0.95, 0.08, 0.2], hips: [0.04, -0.1, 0.05], turn: [0.04, 0.7, 0], bend: [0.04, 0.5, 0] };
    return { carry: clip('Alabarda em pé', [[0, carry]]), blow: { clip: clip('Varrida', [[0, { ...cock, turn: [0, -0.25, 0], bend: [0, -0.15, 0] }], [0.42, cock], [0.66, cock], [0.79, across], [0.92, past], [1.12, past], [1.45, { ...carry, low: 0.34 }]], 30), from: 0.7, to: 0.86 } };
  }
  if (kind === 'lanceiro' || kind === 'atlante' || kind === 'alferes') {
    const carry: Stance = { grip: [-0.28, 1.0, 0.16], way: [-0.1, 1, 0.12], edge: [1, 0, 0], free: [0.3, 0.92, 0.08] };
    const aim: Stance = { grip: [-0.3, 1.12, -0.18], way: [0.12, 0.06, 1], edge: [1, 0, 0], low: -0.46, hips: [0, -0.12, -0.1], turn: [0, -0.4, 0], bend: [0, -0.35, 0], left: [0.14, 0, 0.36, 0.1], right: [-0.2, 0, -0.3, -0.9] };
    const back: Stance = { ...aim, grip: [-0.34, 1.16, -0.36], hips: [0, -0.14, -0.18], turn: [0, -0.6, 0] };
    const thrust: Stance = { ...aim, grip: [-0.12, 1.12, 0.42], way: [0.03, -0.06, 1], low: 0.42, hips: [0, -0.24, 0.2], turn: [0.12, 0.1, 0], bend: [0.16, 0.3, 0], left: [0.14, 0, 0.58, 0.05], right: [-0.2, 0.08, -0.42, -0.4] };
    // A ordem: o estandarte sobe com as duas mãos, vai de um lado ao outro, e é cravado no chão.
    const wave = (k: number): Stance => ({ grip: [-0.08, 1.42, 0.22], way: [0.42 * k, 1, 0.06], edge: [0, 0, 1], low: 0.32, turn: [0, 0.18 * k, 0], bend: [-0.12, 0.12 * k, 0], look: [-0.3, 0, 0], left: [0.2, 0, 0.16, 0.1], right: [-0.22, 0, -0.14, -0.5] });
    if (kind === 'alferes') return {
      carry: clip('Estandarte em pé', [[0, carry]]), blow: { clip: clip('Estocada do estandarte', [[0, aim], [0.45, back], [0.6, back], [0.68, thrust], [0.85, thrust], [1.25, aim]], 30), from: 0.62, to: 0.74 },
      more: [{ clip: clip('Ordem', [[0, carry], [0.4, wave(1)], [0.85, wave(-1)], [1.3, wave(1)], [1.55, wave(0)], [1.72, { ...wave(0), grip: [-0.06, 1.08, 0.3], hips: [0, -0.18, 0.03], bend: [0.2, 0, 0], look: [0, 0, 0] }], [2.2, carry]], 30), from: 1.7, to: 1.75 }],
    };
    return { carry: clip('Lança em pé', [[0, carry]]), blow: { clip: clip('Estocada', [[0, aim], [0.45, back], [0.6, back], [0.68, thrust], [0.85, thrust], [1.3, aim]], 30), from: 0.62, to: 0.74 } };
  }
  if (kind === 'pomareiro') {
    const carry: Stance = { grip: [-0.3, 1.02, 0.18], way: [-0.24, 0.8, -0.5], edge: [1, 0, 0], free: [0.36, 0.9, 0.1], bend: [0.1, 0, 0] };
    // Varre de lado a lado, com o corpo inteiro atrás.
    const cock: Stance = { grip: [-0.42, 1.18, -0.02], way: [-0.8, 0.35, -0.42], edge: [0, 0, 1], low: 0.32, hips: [-0.06, -0.06, -0.06], turn: [0, -0.75, 0], bend: [0, -0.5, 0], left: [0.24, 0, 0.26, 0.1], right: [-0.26, 0, -0.24, -0.7] };
    const across: Stance = { ...cock, grip: [0.02, 1.0, 0.5], way: [0.2, -0.12, 1], hips: [0, -0.14, 0.08], turn: [0.12, 0.1, 0], bend: [0.16, 0.1, 0] }, past: Stance = { ...cock, grip: [0.36, 1.04, 0.24], way: [0.95, 0.06, 0.2], hips: [0.06, -0.12, 0.06], turn: [0.08, 0.7, 0], bend: [0.08, 0.5, 0] };
    // Ergue a árvore até não poder mais, e desce com ela. Quem erra fica curvado em cima do cabo, puxando.
    const lift: Stance = { grip: [-0.12, 1.72, 0.0], ...chop(-0.95, -0.06), low: 0.32, hips: [0, 0.02, -0.14], turn: [-0.16, -0.08, 0], bend: [-0.4, -0.08, 0], left: [0.24, 0, 0.26, 0.1], right: [-0.26, 0, -0.26, -0.6] };
    const slam: Stance = { grip: [-0.05, 0.66, 0.56], ...chop(2.05), low: 0.36, hips: [0, -0.4, 0.2], turn: [0.5, 0, 0], bend: [0.5, 0, 0], left: [0.24, 0, 0.54, 0.1], right: [-0.26, 0.06, -0.42, -0.3] }, tug: Stance = { ...slam, grip: [-0.05, 0.72, 0.5], hips: [0, -0.32, 0.06], bend: [0.3, 0.06, 0] };
    const crouch: Stance = { ...lift, grip: [-0.2, 1.2, 0.2], ...chop(-0.4, -0.06), hips: [0, -0.42, 0.02], turn: [0.3, 0, 0], bend: [0.3, 0, 0] }, air: Stance = { ...lift, hips: [0, 0.06, 0], left: [0.26, 0.24, 0.1, 0.1], right: [-0.26, 0.3, -0.2, -0.4] };
    // Crava a arma em pé, e a raiz responde longe.
    const high: Stance = { grip: [-0.16, 1.66, 0.3], way: [0, -1, 0.05], edge: [1, 0, 0], free: [0.14, 1.5, 0.32], hips: [0, 0.02, 0], bend: [-0.2, 0, 0], left: [0.24, 0, 0.2, 0.1], right: [-0.26, 0, -0.16, -0.5] }, sunk: Stance = { ...high, grip: [-0.12, 1.0, 0.42], free: [0.14, 0.86, 0.44], hips: [0, -0.3, 0.08], bend: [0.34, 0, 0], turn: [0.16, 0, 0] };
    return {
      carry: clip('Árvore no ombro', [[0, carry]]),
      blow: { clip: clip('Varrida da árvore', [[0, { ...cock, turn: [0, -0.3, 0], bend: [0, -0.2, 0] }], [0.7, cock], [0.98, cock], [1.13, across], [1.26, past], [1.6, past], [2.1, { ...carry, low: 0.32 }]], 30), from: 1.05, to: 1.2 },
      more: [
        { clip: clip('Marreta', [[0, crouch], [0.75, lift], [1.25, { ...lift, bend: [-0.46, -0.08, 0] }], [1.38, slam], [1.75, slam], [2.05, tug], [2.3, slam], [2.6, tug]], 30), from: 1.35, to: 1.42 },
        { clip: clip('Salto', [[0, crouch], [0.75, { ...crouch, hips: [0, -0.5, -0.02] }], [0.98, air], [1.35, air], [1.53, slam], [1.95, slam], [2.4, { ...carry, low: 0.32 }]], 30), from: 1.5, to: 1.57 },
        { clip: clip('Raiz funda', [[0, { ...high, grip: [-0.2, 1.3, 0.3] }], [0.7, high], [1.08, high], [1.2, sunk], [1.5, sunk], [1.8, { ...carry, free: [0.2, 1.0, 0.3] }]], 30), from: 1.2, to: 1.27 },
      ],
    };
  }
  const carry: Stance = { grip: [-0.3, 1.04, 0.16], way: [-0.2, 0.82, -0.5], edge: [1, 0, 0], free: [0.34, 0.92, 0.08] };
  const lift: Stance = { grip: [-0.16, 1.62, 0.02], ...chop(-0.9, -0.08), low: 0.32, hips: [0, 0, -0.1], turn: [-0.14, -0.1, 0], bend: [-0.28, -0.1, 0], left: [0.2, 0.06, 0.22, 0.1], right: [-0.24, 0, -0.24, -0.6] };
  const slam: Stance = { grip: [-0.06, 0.8, 0.56], ...chop(1.95), low: 0.36, hips: [0, -0.32, 0.18], turn: [0.42, 0, 0], bend: [0.42, 0, 0], left: [0.2, 0, 0.52, 0.1], right: [-0.22, 0.1, -0.4, -0.3] };
  return { carry: clip('Marreta no ombro', [[0, carry]]), blow: { clip: clip('Marretada', [[0, { ...lift, ...chop(-0.3, -0.08) }], [0.55, lift], [0.85, { ...lift, ...chop(-1.05, -0.08) }], [1.0, slam], [1.5, slam], [1.9, { ...lift, ...chop(-0.2, -0.08), grip: [-0.2, 1.2, 0.3] }]], 30), from: 0.92, to: 1.04 },
    // O gigante também ergue tudo o que tem e deixa cair com o corpo junto.
    more: kind === 'gigante' ? [{ clip: clip('Queda', [[0, { ...lift, ...chop(-0.3, -0.08) }], [0.7, { ...lift, ...chop(-1.2, -0.08), hips: [0, 0.03, -0.16], bend: [-0.42, 0, 0] }], [1.1, { ...lift, ...chop(-1.3, -0.08), hips: [0, 0.03, -0.16], bend: [-0.45, 0, 0] }], [1.22, { ...slam, hips: [0, -0.4, 0.24], bend: [0.6, 0, 0] }], [1.75, slam], [2.3, { ...lift, ...chop(-0.2, -0.08), grip: [-0.2, 1.2, 0.3] }]], 30), from: 1.2, to: 1.27 }] : [] };
}
