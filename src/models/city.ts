/**
 * A Cidade do Vapor: casas geminadas de tijolo, ardósia e janela saliente, a Casa das Caldeiras com a torre do relógio, o mercado de ferro e vidro, e o que
 * há na rua. Tudo por código, de frente para +z, com a origem no meio da frente, no chão. As medidas estão em metros.
 */
import { type BufferGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, type Mesh, Path, PointLight, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiMaterialDef, LooseGlyphs } from 'glifo3d';
import { PAIR, type Terrace } from '../world/cidade';
import { Kit } from './kit';
import { type LightSource, part } from './lamps';

const BRICK = '.:=+oxs8%#', IRON = '.:=+xH#8';
const brick = (color: string, tint: string): AsciiMaterialDef => ({ glyphs: BRICK, color, ink: [0.04, 0.88], gamma: 1.6, fill: 0.56, shade: 1, variety: 0.35, contour: 0.5, crease: 0.2, pattern: { kind: 'stones', size: [0.4, 0.17], strength: 1, relief: 0.85, tint } });
const paint = (color: string): AsciiMaterialDef => ({ glyphs: '.:=+xoH#', color, ink: [0.14, 0.9], gamma: 1.2, fill: 0.52, variety: 0.2, contour: 0.6, crease: 0.3 });
const stone = (color: string, size: readonly [number, number], tint: string, mirror: number): AsciiMaterialDef => ({ glyphs: `.,'\`:;=+ox`, color, ink: [0.04, 0.68], gamma: 2.6, fill: 0.62, shade: 1, variety: 0.35, mirror, contour: 0, pattern: { kind: 'cells', size: [size[0], size[1]], strength: 1, relief: 1, grain: 0.3, tint } });
export const CITY_MATERIALS: Record<string, AsciiMaterialDef> = {
  tijolo: brick('#a4543f', '#743a32'), 'tijolo-claro': brick('#b9905e', '#8b683f'), 'tijolo-escuro': brick('#7b5058', '#53363f'),
  cantaria: { glyphs: BRICK, color: '#cfc4ab', ink: [0.06, 0.92], gamma: 1.5, fill: 0.56, shade: 1, variety: 0.3, contour: 0.7, crease: 0.3 },
  caixilho: { glyphs: '=+xH', color: '#e8dfca', ink: [0.3, 0.9], fill: 0.5, variety: 0.1, contour: 0, crease: 0 },
  ardosia: { glyphs: '.:=+noux8%#', color: '#6d7f98', ink: [0.06, 0.92], gamma: 1.5, fill: 0.56, shade: 1, variety: 0.4, contour: 0.9, crease: 0.5, pattern: { kind: 'tiles', size: [0.3, 0.24], strength: 1, relief: 0.95, tint: '#4a586f' } },
  'ferro-fundido': { glyphs: IRON, color: '#5c7d74', ink: [0.2, 0.95], fill: 0.44, variety: 0.2, contour: 0.4, crease: 0.2 },
  latao: { glyphs: '=+x8', color: '#dfae50', core: '#fff0b8', ink: [0.4, 1], fill: 0.4, variety: 0.1, contour: 0, crease: 0, glow: 0.22 },
  cobre: { glyphs: '.:=+x8', color: '#c47a4c', ink: [0.2, 0.96], fill: 0.46, variety: 0.2, contour: 0.5, crease: 0.2 },
  bronze: { glyphs: '.:=+ox8', color: '#8c9a72', ink: [0.2, 0.96], fill: 0.46, variety: 0.2, contour: 0.8, crease: 0.3 },
  vidraca: { glyphs: '.:=+xo8%', color: '#e8892f', core: '#ffc766', ink: [0.3, 1], gamma: 1.1, fill: 0.62, variety: 0.5, contour: 0, crease: 0, glow: 0.9, detail: { size: [0.5, 0.9, 0.5], strength: 0.75 } },
  'vidraca-fria': { glyphs: '.:~=+', color: '#7793a4', ink: [0.1, 0.8], fill: 0.5, variety: 0.2, contour: 0, crease: 0 },
  'vidro-estufa': { glyphs: '.:=+x', color: '#8fd0bd', core: '#e6fff4', ink: [0.06, 0.8], gamma: 1.4, fill: 0.5, variety: 0.3, contour: 0, crease: 0.2, glow: 0.2 },
  'porta-verde': paint('#3f8060'), 'porta-azul': paint('#4668a0'), 'porta-rubra': paint('#a8383c'),
  letreiro: paint('#35564f'), pote: { glyphs: '.:=+ox', color: '#c98058', ink: [0.2, 0.95], fill: 0.5, variety: 0.3, contour: 0.4, crease: 0 },
  // Luz de gás: amarela, com o miolo quase branco.
  'vidro-gas': { glyphs: '.:=o08', color: '#ffc45a', core: '#fff6cf', ink: [0.5, 1], fill: 0.7, variety: 0.2, contour: 0, crease: 0, glow: 1.5 },
  mostrador: { glyphs: '.:=o0', color: '#ffe6ae', core: '#fffbe6', ink: [0.3, 0.9], fill: 0.66, variety: 0, contour: 0, crease: 0, glow: 1.1 },
  lona: { glyphs: '.:=+xo', color: '#a89a80', ink: [0.1, 0.9], gamma: 1.3, fill: 0.5, shade: 1, variety: 0.4, contour: 0.8, crease: 0.4, detail: { size: [0.5, 0.7, 0.5], strength: 0.5 } },
  // O chão: pedra miúda e gasta na rua, laje clara na calçada.
  'calcada-cidade': stone('#77717a', [0.46, 0.36], '#5a5561', 0.46), passeio: stone('#a89e92', [1.3, 0.92], '#8d8379', 0.36), 'praca-cidade': stone('#b0a08c', [0.98, 0.98], '#8f7f70', 0.5), jardim: { glyphs: `.,'\`:;"^vy*`, color: '#6f8a56', ink: [0.06, 0.8], gamma: 2.6, fill: 0.34, shade: 1, variety: 2, contour: 0, pattern: { kind: 'tufts', size: [0.36, 0.25], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#8a8a48' } },
  sebe: { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#5d8a5a', ink: [0.1, 0.86], variety: 1, fill: 0.4, crease: 0, pattern: { kind: 'cells', size: [0.3, 0.26], strength: 0.75, relief: 0.8, grain: 0.5, tint: '#3f6a50' } },
};

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const tube = (x: number, y: number, z: number, top: number, low: number, h: number, sides = 12) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
const ball = (x: number, y: number, z: number, r: number, tall = 1) => bare(new SphereGeometry(r, 12, 9).scale(1, tall, 1).translate(x, y, z));
const slab = (s: Shape, z: number, deep: number) => { const g = new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, z); g.clearGroups(); return bare(g); };
const arch = (x: number, low: number, spring: number, half: number): Shape => new Shape().moveTo(x - half, low).lineTo(x + half, low).lineTo(x + half, spring).absarc(x, spring, half, 0, Math.PI, false).lineTo(x - half, low);
const frame = (x: number, low: number, spring: number, half: number, wide: number): Shape => {
  const s = arch(x, low, spring, half + wide);
  s.holes.push(new Path().moveTo(x - half, low).lineTo(x - half, spring).absarc(x, spring, half, Math.PI, 0, true).lineTo(x + half, low).lineTo(x - half, low));
  return s;
};
const ring = (x: number, y: number, out: number, hole: number) => { const s = new Shape().absarc(x, y, out, 0, Math.PI * 2, false); s.holes.push(new Path().absarc(x, y, hole, 0, Math.PI * 2, true)); return s; };
const add = (g: Group, material: string, ...parts: BufferGeometry[]): Mesh => { const m = part(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, material); g.add(m); return m; };
const pane = (k: Kit, material: string, x0: number, y0: number, x1: number, y1: number, z: number) => k.face(material, [v(x0, y0, z), v(x1, y0, z), v(x1, y1, z), v(x0, y1, z)]);

// ------------------------------------------------------------------------------------------------------------------------------ as casas

/** Onde acaba cada andar. */
const FLOORS = [2.9, 5.2, 7.4] as const;
/** Janela de guilhotina: moldura de pedra, peitoril, e a cruz do caixilho. */
function sash(k: Kit, x: number, y: number, w: number, h: number, lit: boolean, z = 0): void {
  const l = x - w / 2, r = x + w / 2, t = y + h;
  pane(k, lit ? 'vidraca' : 'vidraca-fria', l, y, r, t, z + 0.02);
  for (const s of [l - 0.1, r]) k.box('cantaria', s, y - 0.02, z, s + 0.1, t, z + 0.09);
  k.box('cantaria', l - 0.16, t, z, r + 0.16, t + 0.18, z + 0.14);
  k.box('cantaria', l - 0.16, y - 0.12, z, r + 0.16, y, z + 0.2);
  k.box('caixilho', x - 0.025, y, z + 0.02, x + 0.025, t, z + 0.06);
  k.box('caixilho', l, y + h * 0.52, z + 0.02, r, y + h * 0.52 + 0.06, z + 0.07);
}
/** Porta com bandeira de meia-lua, degraus e uma marquise de pedra. */
function door(k: Kit, x: number, material: string): void {
  k.box('cantaria', x - 0.8, 0, 0, x + 0.8, 0.14, 0.78);
  k.box('cantaria', x - 0.66, 0.14, 0, x + 0.66, 0.28, 0.42);
  k.box(material, x - 0.46, 0.28, 0, x + 0.46, 2.16, 0.05);
  for (const s of [-1, 1]) {
    for (const [a, b] of [[0.42, 1.0], [1.12, 2.02]] as const) k.box('caixilho', x + s * 0.23 - 0.13, a, 0.05, x + s * 0.23 + 0.13, a + 0.03, 0.07), k.box('caixilho', x + s * 0.23 - 0.13, b, 0.05, x + s * 0.23 + 0.13, b + 0.03, 0.07);
    k.box('cantaria', x + s * 0.6 - 0.12, 0.28, 0, x + s * 0.6 + 0.12, 2.68, 0.16);
    k.box('cantaria', x + s * 0.6 - 0.09, 2.42, 0.1, x + s * 0.6 + 0.09, 2.7, 0.42);
  }
  k.box('latao', x + 0.3, 1.14, 0.05, x + 0.38, 1.22, 0.12);
  k.face('vidraca', [v(x - 0.46, 2.18, 0.03), v(x + 0.46, 2.18, 0.03), ...Array.from({ length: 7 }, (_, i) => { const a = ((i + 1) / 8) * Math.PI; return v(x + 0.46 * Math.cos(a), 2.18 + 0.44 * Math.sin(a), 0.03); })]);
  k.box('cantaria', x - 0.86, 2.7, 0, x + 0.86, 2.86, 0.56);
}
/** Loja: vitrine larga, porta de vidro, letreiro e toldo listrado. */
function shop(k: Kit, x: number, w: number, material: string, cloth: string): void {
  const l = x - w / 2 + 0.16, r = x + w / 2 - 0.16, cut = r - 0.95;
  k.box(material, l, 0, 0, r, 0.62, 0.12);
  pane(k, 'vidraca', l, 0.62, cut, 2.2, 0.03);
  for (let i = 0; i <= 3; i++) { const p = l + ((cut - l) * i) / 3; k.box(material, p - 0.035, 0.62, 0, p + 0.035, 2.2, 0.1); }
  k.box(material, cut + 0.06, 0, 0, r, 2.2, 0.05);
  pane(k, 'vidraca', cut + 0.2, 0.9, r - 0.14, 2.02, 0.07);
  k.box('letreiro', l - 0.08, 2.3, 0, r + 0.08, 2.82, 0.16);
  k.box('latao', l + 0.1, 2.36, 0.16, r - 0.1, 2.4, 0.18);
  k.box('latao', l + 0.1, 2.72, 0.16, r - 0.1, 2.76, 0.18);
  for (let i = 0; i < 5; i++) k.box('latao', l + 0.5 + i * ((r - l - 1) / 5), 2.48, 0.16, l + 0.5 + i * ((r - l - 1) / 5) + 0.24 + 0.1 * wild(x + i), 2.64, 0.18);
  const stripes = 9, step = (r - l) / stripes;
  for (let i = 0; i < stripes; i++) { const a = l + i * step, b = a + step; k.prism(i % 2 ? 'toldo-claro' : cloth, [v(a, 2.26, 0.16), v(b, 2.26, 0.16), v(b, 1.86, 1.02), v(a, 1.86, 1.02)].reverse(), [v(a, 2.32, 0.16), v(b, 2.32, 0.16), v(b, 1.92, 1.04), v(a, 1.92, 1.04)].reverse()); k.box(i % 2 ? 'toldo-claro' : cloth, a, 1.72, 1, b, 1.9, 1.04); }
}
/** Janela saliente, de três faces, do chão de um andar ao teto de outro, com um telhadinho dela. */
function bay(k: Kit, x: number, y0: number, floors: readonly (readonly [low: number, high: number])[], top: number, skin: string, seed: number): void {
  const A = 1, B = 0.58, D = 0.64, long = Math.hypot(A - B, D), turn = Math.atan2(D, A - B);
  const faces: readonly (readonly [turn: number, x: number, z: number, w: number])[] = [[0, x, D, B * 2], [-turn, x - (A + B) / 2, D / 2, long], [turn, x + (A + B) / 2, D / 2, long]];
  for (const [i, [t, fx, fz, w]] of faces.entries()) k.within(t, fx, fz, (b) => {
    pane(b, skin, -w / 2, y0, w / 2, top, 0);
    floors.forEach(([low, high], n) => {
      const lit = wild(seed * 3 + n * 7) < 0.55, e = i ? 0.13 : 0.1;
      pane(b, lit ? 'vidraca' : 'vidraca-fria', -w / 2 + e, low, w / 2 - e, high, 0.03);
      b.box('cantaria', -w / 2, low - 0.13, 0, w / 2, low, 0.1);
      b.box('cantaria', -w / 2, high, 0, w / 2, high + 0.16, 0.08);
      b.box('caixilho', -w / 2, low + (high - low) * 0.55, 0.03, w / 2, low + (high - low) * 0.55 + 0.06, 0.08);
      if (!i) b.box('caixilho', -0.025, low, 0.03, 0.025, high, 0.07);
      for (const s of [-w / 2, w / 2 - 0.09]) b.box('caixilho', s, low, 0, s + 0.09, high, 0.08);
    });
  });
  const low = [v(x - A, top, 0), v(x - B, top, D), v(x + B, top, D), v(x + A, top, 0)], out = low.map((p) => v(x + (p.x - x) * 1.1, top, p.z * 1.14)), peak = [v(x - A * 0.5, top + 0.55, 0), v(x - B * 0.5, top + 0.55, D * 0.2), v(x + B * 0.5, top + 0.55, D * 0.2), v(x + A * 0.5, top + 0.55, 0)];
  k.prism('cantaria', out, out.map((p) => v(p.x, top + 0.14, p.z)));
  for (let i = 0; i < 3; i++) k.face('ardosia', [out[i]!, out[i + 1]!, peak[i + 1]!, peak[i]!].map((p, n) => v(p.x, n < 2 ? top + 0.14 : p.y, p.z)));
}
/** Balcão de ferro na frente de uma janela. */
function balcony(k: Kit, x: number, y: number, w: number): void {
  k.box('cantaria', x - w / 2, y - 0.12, 0, x + w / 2, y, 0.62);
  k.box('ferro-fundido', x - w / 2, y + 0.72, 0.56, x + w / 2, y + 0.79, 0.62);
  for (let i = 0; i <= 8; i++) { const p = x - w / 2 + 0.03 + ((w - 0.06) * i) / 8; k.box('ferro-fundido', p - 0.02, y, 0.57, p + 0.02, y + 0.74, 0.61); }
}
const DOORS = ['porta-verde', 'porta-azul', 'porta-rubra'] as const, CLOTHS = ['toldo-vinho', 'toldo-azul', 'toldo-musgo'] as const;

/** Um par de casas geminadas. `floors` 3 é a da avenida; 2, a do cais. */
export function terrace({ floors, brick: skin, ground, seed }: Terrace): Group {
  const k = new Kit(), W = PAIR.wide / 2, one = W, deep = PAIR.deep, top = floors === 3 ? FLOORS[2] : FLOORS[1] - 0.3;
  // Miolo: frente, lados e fundo.
  k.box(skin, -W, 0, -deep, W, top, 0);
  k.box('cantaria', -W - 0.02, 0, 0, W + 0.02, 0.34, 0.07);
  for (const y of floors === 3 ? [FLOORS[0], FLOORS[1]] : [FLOORS[0]]) k.box('cantaria', -W, y - 0.06, 0, W, y + 0.08, 0.1);
  // Cunhais: pedra comprida e curta, uma em cima da outra, nas quinas e entre as duas casas.
  for (const x of [-W, 0, W]) for (let y = 0.34, i = 0; y < top - 0.3; y += 0.4, i++) { const w = i % 2 ? 0.16 : 0.24; k.box('cantaria', Math.max(-W - 0.03, x - w), y, 0, Math.min(W + 0.03, x + w), y + 0.36, 0.06); }
  for (const [n, side] of [-1, 1].entries()) {
    const c = side * one / 2, luck = (i: number) => wild(seed * 11 + n * 5 + i * 3.7), shut = ground[n] === 'loja', bow = !shut && luck(0) < 0.62, paintwork = DOORS[Math.floor(luck(1) * 3)]!;
    if (shut) shop(k, c, one - 0.2, paintwork, CLOTHS[Math.floor(luck(2) * 3)]!);
    else {
      const at = c + side * 0.82;
      door(k, at, paintwork);
      if (bow) bay(k, c - side * 0.76, 0.1, floors === 3 ? [[0.92, 2.36], [3.5, 4.76]] : [[0.92, 2.36]], floors === 3 ? 5.04 : 2.66, skin, seed + n);
      else sash(k, c - side * 0.76, 0.95, 1.1, 1.5, luck(3) < 0.7);
    }
    for (let f = 1; f < floors; f++) {
      const y = FLOORS[f - 1]! + 0.5, h = f === 1 ? 1.42 : 1.2;
      for (const s of [-1, 1]) if (!(bow && f === 1 && floors === 3 && s === -side)) sash(k, c + s * 0.8, y, 0.78, h, luck(10 + f * 4 + s) < 0.42);
      if (f === 1 && !bow && luck(5) < 0.6) balcony(k, c, FLOORS[0] + 0.28, 2.7);
    }
  }
  // Cornija com dentes, e a mansarda: uma água quase em pé, e outra quase deitada.
  k.box('cantaria', -W - 0.06, top, -deep, W + 0.06, top + 0.24, 0.36);
  for (let x = -W + 0.12; x < W; x += 0.36) k.box('cantaria', x, top - 0.18, 0, x + 0.16, top, 0.24);
  const y0 = top + 0.24, rise = floors === 3 ? 1.5 : 0.95, y1 = y0 + rise, front = 0.22, back = -deep, z1 = front - 0.72, high = y1 + 0.3, mid = -deep / 2;
  k.face('ardosia', [v(-W, y0, front), v(W, y0, front), v(W, y1, z1), v(-W, y1, z1)]);
  k.face('ardosia', [v(-W, y1, z1), v(W, y1, z1), v(W, high, mid), v(-W, high, mid)]);
  k.face('ardosia', [v(-W, high, mid), v(W, high, mid), v(W, y0, back), v(-W, y0, back)]);
  for (const s of [-1, 1]) { const end = [v(s * W, y0, back), v(s * W, y0, front), v(s * W, y1, z1), v(s * W, high, mid)]; k.face(skin, s > 0 ? end.reverse() : end); }
  k.box('ferro-fundido', -W, y1, z1 - 0.05, W, y1 + 0.07, z1 + 0.07);
  for (let x = -W + 0.15; x < W; x += 0.42) k.box('ferro-fundido', x, y1 + 0.07, z1 - 0.02, x + 0.05, y1 + 0.26, z1 + 0.03);
  if (floors === 3) for (const x of [-one / 2, one / 2]) {
    k.box('cantaria', x - 0.52, y0 + 0.08, z1 - 0.2, x + 0.52, y0 + 1.16, front - 0.06);
    k.prism('ardosia', [v(x - 0.66, y0 + 1.16, z1 - 0.3), v(x + 0.66, y0 + 1.16, z1 - 0.3), v(x, y0 + 1.72, z1 - 0.3)], [v(x - 0.66, y0 + 1.16, front + 0.04), v(x + 0.66, y0 + 1.16, front + 0.04), v(x, y0 + 1.72, front + 0.04)]);
    pane(k, wild(seed + x * 5) < 0.6 ? 'vidraca' : 'vidraca-fria', x - 0.34, y0 + 0.2, x + 0.34, y0 + 1.06, front - 0.04);
    k.box('caixilho', x - 0.025, y0 + 0.2, front - 0.04, x + 0.025, y0 + 1.06, front);
  }
  // Chaminés nas empenas, com os potes de barro.
  for (const x of floors === 3 ? [-W + 0.4, W - 0.4] : [0]) {
    const z = mid + 0.3, t = high + (floors === 3 ? 0.95 : 0.7);
    k.box(skin, x - 0.4, y0, z - 0.3, x + 0.4, t, z + 0.3);
    k.box('cantaria', x - 0.48, t, z - 0.38, x + 0.48, t + 0.14, z + 0.38);
    for (const p of [-0.24, 0, 0.24]) k.taper('pote', x + p, z, t + 0.14, 0.1, t + 0.5, 0.07);
  }
  return new Group().add(...k.build());
}

// ---------------------------------------------------------------------------------------------------------------- as construções grandes

/** Ponteiros: comprimento e largura. */
const hand = (long: number, wide: number) => part(box(0, long / 2 - 0.08, 0, wide, long, 0.05), 'ferro-fundido');

/** A Casa das Caldeiras: duas alas de janelas altas, o pavilhão do meio com o portão aceso, as chaminés e a torre do relógio. */
export function boilerHouse(wide: number, deep: number, tower: number): { object: Group; light: PointLight; /** Acerta o relógio, em horas. */ clock(hours: number): void; /** De onde sai fumaça. */ stacks: readonly Vector3[] } {
  const object = new Group(), k = new Kit(), W = wide / 2, top = 7.2, mid = 3.6, out = 0.8, tw = 2, tx = tower + 1.9, tz = 0.5;
  k.box('tijolo', -W, 0, -deep, W, top, 0);
  k.box('cantaria', -W - 0.08, 0, 0, W + 0.08, 0.6, 0.12);
  k.box('cantaria', -W - 0.1, top, -deep, W + 0.1, top + 0.3, 0.36);
  for (let x = -W + 0.2; x < W; x += 0.5) k.box('cantaria', x, top - 0.26, 0, x + 0.24, top, 0.26);
  // O pavilhão do meio, com a empena de pedra.
  const gable = [v(-mid, 0, out), v(mid, 0, out), v(mid, top + 0.6, out), v(0, top + 3.5, out), v(-mid, top + 0.6, out)];
  k.prism('tijolo-claro', gable.map((p) => p.clone().setZ(-2)), gable);
  k.box('cantaria', -mid - 0.06, 0, out, mid + 0.06, 0.6, out + 0.1);
  for (const s of [-1, 1]) {
    k.box('cantaria', s * mid - 0.34, 0, out - 0.4, s * mid + 0.34, top + 1.1, out + 0.24);
    k.taper('cantaria', s * mid, out - 0.08, top + 1.1, 0.4, top + 1.3, 0.4);
    k.taper('ardosia', s * mid, out - 0.08, top + 1.3, 0.36, top + 2.4, 0.03);
    k.beam('cantaria', s * mid, top + 0.7, 0, top + 3.62, out, 0.34, 0.2);
  }
  // Telhado das alas, com a claraboia que corre no alto, acesa por baixo.
  const eave = top + 0.3, ridge = top + 2.5, zm = -deep / 2;
  k.face('ardosia', [v(-W, eave, 0.2), v(W, eave, 0.2), v(W, ridge, zm), v(-W, ridge, zm)]);
  k.face('ardosia', [v(-W, ridge, zm), v(W, ridge, zm), v(W, eave, -deep), v(-W, eave, -deep)]);
  k.box('ferro-fundido', -W + 0.6, ridge - 0.5, zm - 0.7, W - 4.4, ridge + 0.36, zm + 0.7);
  for (let x = -W + 0.8; x < W - 4.8; x += 0.9) pane(k, 'vidraca', x, ridge - 0.36, x + 0.72, ridge + 0.26, zm + 0.72);
  k.prism('vidro-estufa', [v(-W + 0.5, ridge + 0.36, zm - 0.8), v(-W + 0.5, ridge + 0.36, zm + 0.8), v(-W + 0.5, ridge + 0.95, zm)].reverse(), [v(W - 4.3, ridge + 0.36, zm - 0.8), v(W - 4.3, ridge + 0.36, zm + 0.8), v(W - 4.3, ridge + 0.95, zm)].reverse());
  // A torre.
  const stage = 9.4, bell = 12, spire = 13.9;
  k.box('tijolo', tx - tw, 0, tz - tw * 2, tx + tw, stage, tz);
  k.box('cantaria', tx - tw - 0.1, 0, tz - tw * 2, tx + tw + 0.1, 0.8, tz + 0.12);
  for (const s of [-1, 1]) for (let y = 0.8, i = 0; y < bell - 0.3; y += 0.5, i++) { const w = i % 2 ? 0.22 : 0.34, a = tx + s * tw; k.box('cantaria', s < 0 ? a - 0.05 : a - w, y, tz, s < 0 ? a + w : a + 0.05, y + 0.46, tz + 0.08); }
  for (const y of [4.4, stage]) k.box('cantaria', tx - tw - 0.14, y, tz - tw * 2 - 0.1, tx + tw + 0.14, y + 0.2, tz + 0.18);
  k.box('tijolo-claro', tx - tw, stage + 0.2, tz - tw * 2, tx + tw, bell, tz);
  k.box('cantaria', tx - tw - 0.2, bell, tz - tw * 2 - 0.2, tx + tw + 0.2, bell + 0.26, tz + 0.26);
  k.box('tijolo-claro', tx - tw + 0.2, bell + 0.26, tz - tw * 2 + 0.2, tx + tw - 0.2, spire, tz - 0.16);
  for (const s of [-0.85, 0, 0.85]) { k.box('escuro', tx + s - 0.3, bell + 0.4, tz - 0.16, tx + s + 0.3, spire - 0.2, tz - 0.13); for (let y = bell + 0.5; y < spire - 0.3; y += 0.24) k.box('cantaria', tx + s - 0.3, y, tz - 0.13, tx + s + 0.3, y + 0.08, tz - 0.02); }
  k.box('cantaria', tx - tw - 0.24, spire, tz - tw * 2 - 0.24, tx + tw + 0.24, spire + 0.22, tz + 0.3);
  k.taper('ardosia', tx, tz - tw, spire + 0.22, tw + 0.16, spire + 4.4, 0.05);
  for (const s of [-1, 1]) k.taper('ardosia', tx + s * (tw + 0.02), tz - 0.02, spire + 0.22, 0.28, spire + 1.5, 0.02);
  // Chaminés da caldeira: redondas, altas, com cinta de ferro.
  const stacks = [[-7.6, -6.4, 14.4], [-4.7, -7, 13]] as const, rounds: BufferGeometry[] = [], bands: BufferGeometry[] = [];
  for (const [x, z, h] of stacks) { rounds.push(tube(x, h / 2 + 3, z, 0.56, 0.86, h - 6 + 6, 16)); for (const y of [9.5, 11.4, h + 2.6]) bands.push(tube(x, y, z, 0.76, 0.76, 0.18, 16)); bands.push(tube(x, h + 3, z, 0.82, 0.6, 0.4, 16)); }
  object.add(...k.build());
  add(object, 'tijolo-escuro', ...rounds);
  add(object, 'ferro-fundido', ...bands, box(tx, spire + 4.9, tz - tw, 0.07, 1.1, 0.07), box(tx, spire + 5, tz - tw, 0.5, 0.06, 0.06));
  add(object, 'latao', ball(tx, spire + 4.46, tz - tw, 0.17), ball(tx, spire + 5.5, tz - tw, 0.1));
  // Janelas altas em arco, com a grade do caixilho.
  const tall = [-W + 1.1, -W + 2.75, -W + 4.4, -W + 6.05, mid + 1.15].map((x) => x), half = 0.56, low = 1.5, spring = 4.9, frames: BufferGeometry[] = [], glass: BufferGeometry[] = [], bars: BufferGeometry[] = [];
  for (const x of tall) { frames.push(slab(frame(x, low, spring, half, 0.16), 0, 0.14), box(x, low - 0.08, 0.12, half * 2 + 0.5, 0.16, 0.26)); glass.push(slab(arch(x, low, spring, half), 0.01, 0.02)); bars.push(...[-0.19, 0.19].map((d) => box(x + d, (low + spring + 0.4) / 2, 0.05, 0.05, spring - low + 0.4, 0.05)), ...[0, 1, 2, 3].map((i) => box(x, low + 0.75 + i * 0.86, 0.05, half * 2, 0.06, 0.05))); }
  for (const y of [1.4, 5.6]) { frames.push(slab(frame(tx, y, y + 1.9, 0.34, 0.14), tz, 0.12)); glass.push(slab(arch(tx, y, y + 1.9, 0.34), tz + 0.01, 0.02)); }
  // O portão: grades de ferro na frente do fogo.
  frames.push(slab(frame(0, 0, 3, 1.7, 0.42), out, 0.36), slab(frame(0, 0, 3, 1.5, 0.2), out, 0.24));
  glass.push(slab(arch(0, 0, 3, 1.5), out + 0.02, 0.03));
  bars.push(...[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((x) => { const h = 3 + Math.sqrt(1.5 * 1.5 - x * x); return box(x, h / 2, out + 0.14, 0.07, h, 0.06); }), box(0, 1.5, out + 0.16, 3, 0.1, 0.06), box(0, 3, out + 0.16, 3, 0.1, 0.06));
  // Na empena, a roda de engrenagem que é o brasão da casa.
  const cy = top + 1.3;
  frames.push(slab(ring(0, cy, 1.12, 0.9), out, 0.2));
  glass.push(slab(new Shape().absarc(0, cy, 0.9, 0, Math.PI * 2, false), out + 0.02, 0.03));
  add(object, 'latao', slab(ring(0, cy, 0.34, 0.16), out + 0.06, 0.1), slab(ring(0, cy, 0.78, 0.66), out + 0.06, 0.1), ...Array.from({ length: 8 }, (_, i) => box(0, 0.5, 0, 0.09, 0.4, 0.1).rotateZ((i / 8) * Math.PI * 2).translate(0, cy, out + 0.11)));
  add(object, 'cantaria', ...frames);
  add(object, 'vidraca', ...glass);
  add(object, 'ferro-fundido', ...bars);
  // O relógio: mostrador aceso, doze riscos e dois ponteiros.
  const cx = tx, face = stage + 1.4, z = tz + 0.02;
  add(object, 'mostrador', slab(new Shape().absarc(cx, face, 1, 0, Math.PI * 2, false), z, 0.04));
  add(object, 'latao', slab(ring(cx, face, 1.18, 1), z, 0.14));
  add(object, 'escuro', ...Array.from({ length: 12 }, (_, i) => box(0, 0.84, 0, i % 3 ? 0.05 : 0.1, 0.2, 0.03).rotateZ((i / 12) * Math.PI * 2).translate(cx, face, z + 0.06)));
  const long = hand(0.86, 0.09), short = hand(0.6, 0.12);
  for (const h of [long, short]) { h.position.set(cx, face, z + 0.1); object.add(h); }
  const light = new PointLight('#ff9a4a', 12, 10, 1.2);
  light.position.set(0, 2.2, out + 1.8);
  object.add(light);
  return { object, light, clock(hours) { long.rotation.z = -hours * Math.PI * 2; short.rotation.z = (-hours / 12) * Math.PI * 2; }, stacks: stacks.map(([x, z, h]) => v(x, h + 3.2, z)) };
}

/** O Mercado de Vidro: uma nave só, de costelas de ferro, com o leque na frente. */
export function glassMarket(wide: number, deep: number): { object: Group; light: PointLight } {
  const object = new Group(), R = wide / 2 - 0.3, base = 1.9, iron: BufferGeometry[] = [], warm: BufferGeometry[] = [], cool: BufferGeometry[] = [], stoneBits: BufferGeometry[] = [], squash = 0.86;
  const at = (a: number, r: number) => [Math.cos(a) * r, base + Math.sin(a) * r * squash] as const;
  const wedge = (a: number, b: number, r0: number, r1: number) => { const s = new Shape(), n = 6; for (let i = 0; i <= n; i++) { const [x, y] = at(a + ((b - a) * i) / n, r1); if (i) s.lineTo(x, y); else s.moveTo(x, y); } for (let i = n; i >= 0; i--) { const [x, y] = at(a + ((b - a) * i) / n, Math.max(0.01, r0)); s.lineTo(x, y); } return s; };
  // O leque: anéis e raios. Embaixo passa a luz de dentro; em cima, a do céu.
  const spokes = 14;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI, b = ((i + 1) / spokes) * Math.PI, e = 0.012;
    for (const [r0, r1, lit] of [[0, R * 0.34, 1], [R * 0.36, R * 0.66, 0.75], [R * 0.68, R * 0.97, 0.3]] as const) (wild(i * 3 + r1) < lit ? warm : cool).push(slab(wedge(a + e, b - e, r0, r1), 0, 0.03));
    const [x, y] = at(a, R), l = Math.hypot(x, y - base);
    iron.push(box(l / 2, 0, 0.05, l, 0.08, 0.1).rotateZ(Math.atan2(y - base, x)).translate(0, base, 0));
  }
  for (const r of [0.35, 0.67, 1]) iron.push(slab(wedge(0, Math.PI, R * r - 0.09, R * r + 0.09), 0, 0.18));
  // Embaixo do leque: vitrines entre colunas, e a porta no meio.
  for (let i = 0; i <= 10; i++) { const x = -R + (R * 2 * i) / 10; iron.push(tube(x, base / 2, 0.06, 0.08, 0.1, base, 8)); if (i < 10) warm.push(box(x + R / 10, base / 2 + 0.3, 0, R / 5 - 0.18, base - 0.6, 0.03)); }
  stoneBits.push(box(-R / 2 - 0.62, 0.22, 0.02, R - 1.3, 0.44, 0.24), box(R / 2 + 0.62, 0.22, 0.02, R - 1.3, 0.44, 0.24), box(0, 0.06, 0.4, 3, 0.12, 0.9));
  iron.push(box(0, base, 0.06, R * 2 + 0.3, 0.16, 0.24));
  // A abóbada: vidro, com uma costela a cada metro e meio, e a cumeeira.
  const vault: BufferGeometry[] = [], n = 22;
  for (let i = 0; i < n; i++) { const [ax, ay] = at((i / n) * Math.PI, R), [bx, by] = at(((i + 1) / n) * Math.PI, R), k = new Kit(); k.face('v', [v(ax, ay, 0), v(ax, ay, -deep), v(bx, by, -deep), v(bx, by, 0)]); vault.push(k.build()[0]!.geometry); }
  for (let z = 0; z <= deep; z += deep / 6) iron.push(slab(wedge(0, Math.PI, R - 0.02, R + 0.12), -z - 0.06, 0.12));
  for (const a of [0.2, 0.35, 0.5, 0.65, 0.8]) { const [x, y] = at(a * Math.PI, R + 0.05); iron.push(box(x, y, -deep / 2, 0.1, 0.1, deep)); }
  const [, peak] = at(Math.PI / 2, R);
  iron.push(box(0, peak + 0.16, -deep / 2, 0.24, 0.24, deep), box(0, peak + 0.7, 0.05, 0.06, 1, 0.06));
  add(object, 'vidro-estufa', ...vault, ...cool);
  add(object, 'vidraca', ...warm);
  add(object, 'ferro-fundido', ...iron);
  add(object, 'cantaria', ...stoneBits);
  add(object, 'latao', ball(0, peak + 1.24, 0.05, 0.14));
  add(object, 'tijolo', box(-R - 0.1, base / 2, -deep / 2, 0.3, base, deep), box(R + 0.1, base / 2, -deep / 2, 0.3, base, deep), box(0, base / 2 + 1, -deep, R * 1.7, base + 2, 0.3));
  const light = new PointLight('#ffc27a', 11, 10, 1.2);
  light.position.set(0, 2.2, 2);
  object.add(light);
  return { object, light };
}

/** A usina, no fim da avenida: telhado em dente de serra, janelas acesas e uma chaminé. */
export function works(wide: number, deep: number): { object: Group; stacks: readonly Vector3[] } {
  const k = new Kit(), W = wide / 2, top = 4.4, teeth = 3, step = wide / teeth;
  k.box('tijolo-escuro', -W, 0, -deep, W, top, 0);
  k.box('cantaria', -W - 0.05, 0, 0, W + 0.05, 0.44, 0.08);
  k.box('cantaria', -W - 0.08, top, -deep, W + 0.08, top + 0.2, 0.2);
  for (let i = 0; i < teeth; i++) {
    const a = -W + i * step, b = a + step;
    k.prism('ardosia', [v(a, top + 0.2, -deep), v(b, top + 0.2, -deep), v(a, top + 1.9, -deep)], [v(a, top + 0.2, 0.1), v(b, top + 0.2, 0.1), v(a, top + 1.9, 0.1)]);
    for (const s of [0.27, 0.73]) sash(k, a + step * s, 1.4, 1, 1.9, wild(i * 5 + s) < 0.8);
  }
  const stack = v(W - 1.3, 11, -deep + 1.4), object = new Group().add(...k.build());
  add(object, 'tijolo', tube(stack.x, 5.5, stack.z, 0.5, 0.82, 11, 16));
  add(object, 'ferro-fundido', ...[6, 8.4].map((y) => tube(stack.x, y, stack.z, 0.74, 0.74, 0.16, 16)), tube(stack.x, 11, stack.z, 0.72, 0.52, 0.4, 16));
  return { object, stacks: [stack.clone().setY(11.4)] };
}

// ------------------------------------------------------------------------------------------------------------------------------- a rua

/** Lampião a gás: poste de ferro fundido, travessa de quem o acende e a lanterna de quatro vidros. */
export function gasLamp(intensity = 13, distance = 9): LightSource {
  const k = new Kit(), object = new Group(), H = 3.1;
  k.taper('ferro-fundido', 0, 0, 0, 0.2, 0.16, 0.18);
  k.taper('ferro-fundido', 0, 0, 0.16, 0.13, 0.62, 0.09);
  k.taper('ferro-fundido', 0, 0, 0.62, 0.12, 0.7, 0.12);
  k.taper('ferro-fundido', 0, 0, 0.7, 0.065, H - 0.18, 0.05);
  k.box('ferro-fundido', -0.36, H - 0.62, -0.025, 0.36, H - 0.57, 0.025);
  k.taper('ferro-fundido', 0, 0, H - 0.18, 0.07, H, 0.19);
  k.taper('ferro-fundido', 0, 0, H + 0.62, 0.34, H + 0.68, 0.34);
  k.taper('ferro-fundido', 0, 0, H + 0.68, 0.3, H + 0.98, 0.06);
  k.taper('latao', 0, 0, H + 0.98, 0.07, H + 1.14, 0.02);
  const glass = new Kit();
  glass.taper('vidro-gas', 0, 0, H, 0.16, H + 0.62, 0.27);
  const bars = new Kit();
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) bars.prism('ferro-fundido', [[-0.02, -0.02], [0.02, -0.02], [0.02, 0.02], [-0.02, 0.02]].map(([a, b]) => v(x * 0.17 + a!, H, -(z * 0.17 + b!))), [[-0.02, -0.02], [0.02, -0.02], [0.02, 0.02], [-0.02, 0.02]].map(([a, b]) => v(x * 0.285 + a!, H + 0.62, -(z * 0.285 + b!))));
  const lit = glass.build()[0]!, dark = part(lit.geometry, 'vidro-apagado'), light = new PointLight('#ffb45c', intensity, distance, 1.25), frameBars = bars.build();
  for (const m of frameBars) m.userData['open'] = true;
  // A luz fica um pouco abaixo do vidro: assim o poste risca o chão só no pé dele.
  light.position.set(0, H + 0.1, 0.3);
  object.add(...k.build(), ...frameBars, lit, dark, light);
  const set = (on: boolean) => { lit.visible = light.visible = on; dark.visible = !on; };
  set(true);
  return { object, light, set, burn() {} };
}

/** Ponte de ferro ao longo de x, centrada na origem: tabuleiro de pedra e dois arcos de treliça. */
export function ironBridge(length: number, width: number): Group {
  const k = new Kit(), L = length / 2, w = width / 2, rise = 1.35, up = (x: number) => 0.24 + rise * (1 - (x / L) ** 2);
  for (let i = 0, n = Math.round(length / 0.5), s = length / n; i < n; i++) k.box(i % 2 ? 'passeio' : 'calcada-cidade', -L + i * s, -0.1, -w, -L + (i + 1) * s - 0.02, 0.005, w);
  k.box('cantaria', -L - 0.3, -0.5, -w - 0.3, -L + 0.12, 0.03, w + 0.3);
  k.box('cantaria', L - 0.12, -0.5, -w - 0.3, L + 0.3, 0.03, w + 0.3);
  for (const z of [-w, w - 0.1]) {
    k.box('ferro-fundido', -L, -0.16, z, L, 0.1, z + 0.1);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = -L + (length * i) / n, b = -L + (length * (i + 1)) / n;
      k.beam('ferro-fundido', a, up(a), b, up(b), z, 0.13, 0.1);
      if (i) k.box('ferro-fundido', a - 0.03, 0.08, z + 0.02, a + 0.03, up(a), z + 0.08);
      k.beam('ferro-fundido', a, i % 2 ? 0.1 : up(a), b, i % 2 ? up(b) : 0.1, z + 0.02, 0.05, 0.05);
    }
    for (const x of [-L, L]) { k.taper('cantaria', x, z + 0.05, 0, 0.24, 1.1, 0.2); k.taper('latao', x, z + 0.05, 1.1, 0.16, 1.34, 0.05); }
  }
  return new Group().add(...k.build());
}

/** Muro do cais ao longo de x, de `a` a `b`, com a guarda de ferro. A água fica do lado de +z. */
export function quay(a: number, b: number): Group {
  const k = new Kit(), n = Math.max(1, Math.round((b - a) / 1.5)), step = (b - a) / n;
  k.box('cantaria', a, -0.5, -0.32, b, 0.12, 0.06);
  for (const y of [0.52, 0.94]) k.box('ferro-fundido', a, y, -0.17, b, y + 0.06, -0.11);
  for (let i = 0; i <= n; i++) { const x = a + i * step; k.box('ferro-fundido', x - 0.05, 0.12, -0.19, x + 0.05, 1.04, -0.09); k.taper('latao', x, -0.14, 1.04, 0.06, 1.14, 0.03); }
  for (let x = a + 0.25; x < b; x += 0.3) k.box('ferro-fundido', x - 0.015, 0.16, -0.155, x + 0.015, 0.94, -0.125);
  return new Group().add(...k.build());
}

/** O coreto: base de oito lados, colunas de ferro, telhado de sino e a luz de dentro. */
export function bandstand(r: number): LightSource {
  const object = new Group(), oct = (top: number, low: number, h: number, y: number) => bare(new CylinderGeometry(top, low, h, 8).rotateY(Math.PI / 8).translate(0, y, 0)), iron: BufferGeometry[] = [], brass: BufferGeometry[] = [];
  add(object, 'tijolo', oct(r, r, 0.5, 0.25));
  add(object, 'cantaria', oct(r + 0.12, r + 0.12, 0.14, 0.55), box(0, 0.16, r + 0.18, 1.5, 0.32, 0.5), box(0, 0.08, r + 0.5, 1.7, 0.16, 0.5));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, b = a + Math.PI / 4, R = r - 0.22, [x, z] = [Math.sin(a) * R, Math.cos(a) * R], [x2, z2] = [Math.sin(b) * R, Math.cos(b) * R], long = Math.hypot(x2 - x, z2 - z), turn = -Math.atan2(z2 - z, x2 - x);
    iron.push(tube(x, 1.9, z, 0.055, 0.075, 2.6, 8));
    const beam = (y: number, h: number) => box(0, 0, 0, long, h, 0.07).rotateY(turn).translate((x + x2) / 2, y, (z + z2) / 2);
    iron.push(beam(3.12, 0.22), beam(2.9, 0.06));
    // Guarda baixa em toda volta, menos na frente.
    if (Math.abs(Math.sin((a + b) / 2)) > 0.2 || Math.cos((a + b) / 2) < 0) iron.push(beam(1.36, 0.07), beam(0.86, 0.05), ...[0.2, 0.4, 0.6, 0.8].map((t) => box(x + (x2 - x) * t, 1, z + (z2 - z) * t, 0.03, 0.72, 0.03)));
    brass.push(ball(x, 3.32, z, 0.09));
  }
  add(object, 'ferro-fundido', ...iron);
  const bell = new LatheGeometry([[r + 0.36, 3.22], [r * 0.86, 3.5], [r * 0.6, 3.92], [r * 0.4, 4.5], [r * 0.2, 4.9], [0.05, 5.06]].reverse().map(([x, y]) => new Vector2(x, y)), 8, Math.PI / 8).toNonIndexed();
  bell.computeVertexNormals();
  add(object, 'ardosia', bell.deleteAttribute('uv') as BufferGeometry);
  add(object, 'latao', ...brass, ball(0, 5.2, 0, 0.16), bare(new ConeGeometry(0.06, 0.5, 8).translate(0, 5.5, 0)));
  add(object, 'vidro-quente', ball(0, 2.86, 0, 0.17));
  const light = new PointLight('#ffb868', 9, 8.5, 1.2);
  light.position.set(0, 2.5, 0.2);
  object.add(light);
  return { object, light, set(on) { light.visible = on; }, burn() {} };
}

/** O chafariz da praça: a bacia de água morna, e a estátua de quem ferveu a primeira caldeira, com a mão pousada nela. */
export function warmSpring(r: number): { object: Group; water: Group } {
  const object = new Group(), water = new Group(), bowl = (R: number, y: number, h: number) => { const g = new LatheGeometry([[R * 0.9, y], [R, y + h * 0.16], [R * 0.94, y + h * 0.3], [R, y + h * 0.82], [R * 1.04, y + h], [R * 0.9, y + h], [R * 0.88, y + h * 0.5], [0, y + h * 0.5]].map(([a, b]) => new Vector2(a, b)), 28).toNonIndexed(); g.computeVertexNormals(); return g.deleteAttribute('uv') as BufferGeometry; };
  add(object, 'cantaria', bowl(r, 0, 0.62), tube(0, 0.7, 0, 0.62, 0.78, 1, 8), box(0, 1.26, 0, 1.5, 0.16, 1.2));
  // Vestido até o chão, xale e o cabelo preso; a caldeira é do tamanho de uma panela grande.
  add(object, 'bronze', tube(-0.2, 1.84, 0, 0.17, 0.42, 1, 12), tube(-0.2, 2.5, 0, 0.2, 0.17, 0.46, 12), ball(-0.2, 2.98, 0, 0.16, 1.15), ball(-0.2, 3.14, -0.1, 0.1), box(0.1, 2.52, 0.12, 0.5, 0.11, 0.12).rotateZ(0), tube(0.46, 1.74, 0.06, 0.3, 0.32, 0.8, 12), ball(0.46, 2.14, 0.06, 0.3, 0.5));
  add(object, 'latao', bare(new TorusGeometry(0.32, 0.03, 6, 18).rotateX(Math.PI / 2).translate(0.46, 1.6, 0.06)), bare(new TorusGeometry(0.32, 0.03, 6, 18).rotateX(Math.PI / 2).translate(0.46, 2, 0.06)), tube(0.46, 2.36, 0.06, 0.05, 0.05, 0.2, 8), ...[-1, 1].map((s) => tube(s * 0.7, 0.98, 0.5, 0.05, 0.05, 0.3, 8).rotateX(0.2)));
  add(water, 'canal', tube(0, 0.44, 0, r * 0.88, r * 0.88, 0.02, 28));
  return { object, water };
}

/** Banco de rua, de pés de ferro e ripas. */
export function bench(): Group {
  const k = new Kit();
  for (const x of [-0.62, 0.62]) { k.box('ferro-fundido', x - 0.04, 0, -0.2, x + 0.04, 0.42, 0.22); k.box('ferro-fundido', x - 0.04, 0.42, -0.26, x + 0.04, 0.92, -0.18); }
  for (const z of [-0.14, 0.02, 0.18]) k.box('tabua', -0.74, 0.42, z - 0.06, 0.74, 0.48, z + 0.06);
  for (const y of [0.6, 0.78]) k.box('tabua', -0.74, y, -0.2, 0.74, y + 0.11, -0.15);
  return new Group().add(...k.build());
}
/** Árvore de rua: copa podada em bola, num quadrado de terra com grade de ferro. */
export function streetTree(seed: number): Group {
  const g = new Group(), k = new Kit(), crown = new SphereGeometry(1.05, 16, 11).toNonIndexed(), p = crown.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], n = 1 + 0.07 * Math.sin(x * 6 + seed) * Math.cos(z * 5 + y * 4 + seed); p.setXYZ(i, x * n, y * n * 0.94 + 2.75, z * n); }
  crown.computeVertexNormals();
  add(g, 'sebe', crown.deleteAttribute('uv') as BufferGeometry);
  add(g, 'viga', tube(0, 1, 0, 0.09, 0.13, 2, 8));
  k.box('jardim', -0.6, 0, -0.6, 0.6, 0.03, 0.6);
  for (const s of [-1, 1]) { k.box('ferro-fundido', -0.66, 0, s * 0.62 - 0.05, 0.66, 0.16, s * 0.62 + 0.05); k.box('ferro-fundido', s * 0.62 - 0.05, 0, -0.66, s * 0.62 + 0.05, 0.16, 0.66); }
  g.add(...k.build());
  return g;
}
/** Banca de jornal: oito lados, telhadinho e as folhas penduradas. */
export function kiosk(): Group {
  const g = new Group(), k = new Kit();
  add(g, 'porta-verde', bare(new CylinderGeometry(0.72, 0.76, 1, 8).rotateY(Math.PI / 8).translate(0, 0.5, 0)), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return tube(Math.sin(a) * 0.7, 1.6, Math.cos(a) * 0.7, 0.045, 0.045, 1.2, 6); }));
  add(g, 'vidraca', bare(new CylinderGeometry(0.56, 0.56, 1, 8).rotateY(Math.PI / 8).translate(0, 1.6, 0)));
  add(g, 'ardosia', bare(new ConeGeometry(1.12, 0.7, 8).rotateY(Math.PI / 8).translate(0, 2.52, 0)));
  add(g, 'latao', ball(0, 2.94, 0, 0.1), bare(new CylinderGeometry(1.0, 1.0, 0.09, 8, 1, true).rotateY(Math.PI / 8).translate(0, 2.16, 0)));
  for (let i = 0; i < 4; i++) k.box('caixilho', -0.5 + i * 0.27, 0.9, 0.74, -0.28 + i * 0.27, 1.22, 0.76);
  g.add(...k.build());
  return g;
}
/** Relógio de rua: um poste com dois mostradores, na porta de quem os conserta. */
export function streetClock(): Group {
  const g = new Group();
  add(g, 'ferro-fundido', tube(0, 0.16, 0, 0.13, 0.19, 0.32, 10), tube(0, 1.35, 0, 0.055, 0.07, 2.2, 10), tube(0, 2.46, 0, 0.12, 0.06, 0.1, 10), bare(new TorusGeometry(0.4, 0.06, 7, 26).translate(0, 2.9, 0)), tube(0, 2.9, 0, 0.38, 0.38, 0.1, 26).rotateX(0), ball(0, 3.38, 0, 0.06, 1.5));
  add(g, 'mostrador', ...[-1, 1].map((s) => bare(new CylinderGeometry(0.36, 0.36, 0.03, 26).rotateX(Math.PI / 2).translate(0, 2.9, s * 0.07))));
  add(g, 'escuro', box(0.05, 2.98, 0.095, 0.03, 0.2, 0.012).rotateZ(0), box(0.1, 2.9, 0.095, 0.22, 0.026, 0.012), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return box(Math.sin(a) * 0.3, 2.9 + Math.cos(a) * 0.3, 0.09, 0.025, 0.05, 0.01); }));
  return g;
}
/** O carrinho do café: balcão, toldo listrado, a caldeirinha de cobre e as canecas. */
export function coffeeCart(): { object: Group; stack: Vector3 } {
  const g = new Group(), k = new Kit(), wheels: BufferGeometry[] = [];
  k.box('porta-verde', -0.72, 0.4, -0.36, 0.72, 0.98, 0.36);
  k.box('tabua', -0.8, 0.98, -0.44, 0.8, 1.05, 0.44);
  for (const x of [-0.74, 0.74]) k.box('caixilho', x - 0.03, 1.05, -0.4, x + 0.03, 2.1, -0.34);
  for (let i = 0; i < 8; i++) k.face(i % 2 ? 'caixilho' : 'porta-azul', [v(-0.84 + i * 0.21, 1.92, 0.52), v(-0.63 + i * 0.21, 1.92, 0.52), v(-0.63 + i * 0.21, 2.18, -0.44), v(-0.84 + i * 0.21, 2.18, -0.44)]);
  for (const [x, z] of [[0.24, 0.24], [0.4, 0.26], [0.56, 0.22]] as const) k.box('caixilho', x - 0.05, 1.05, z - 0.05, x + 0.05, 1.17, z + 0.05);
  g.add(...k.build());
  for (const x of [-0.5, 0.5]) wheels.push(bare(new TorusGeometry(0.24, 0.035, 6, 18).translate(x, 0.27, 0.42)), ...[0, 1, 2].map((i) => box(0, 0, 0, 0.46, 0.03, 0.03).rotateZ((i / 3) * Math.PI).translate(x, 0.27, 0.42)));
  add(g, 'ferro-fundido', ...wheels);
  add(g, 'cobre', tube(-0.34, 1.33, -0.04, 0.2, 0.22, 0.54, 16), ball(-0.34, 1.6, -0.04, 0.2, 0.6), tube(-0.34, 1.86, -0.04, 0.045, 0.045, 0.34, 9));
  add(g, 'latao', bare(new TorusGeometry(0.215, 0.02, 6, 22).rotateX(Math.PI / 2).translate(-0.34, 1.16, -0.04)), tube(-0.34, 1.22, 0.2, 0.018, 0.018, 0.12, 6).rotateX(0));
  return { object: g, stack: v(-0.34, 2.06, -0.04) };
}
export function postbox(): Group {
  const g = new Group();
  add(g, 'porta-rubra', tube(0, 0.62, 0, 0.23, 0.23, 1.1, 14), tube(0, 1.22, 0, 0.27, 0.27, 0.1, 14), ball(0, 1.27, 0, 0.23, 0.5));
  add(g, 'escuro', tube(0, 0.06, 0, 0.26, 0.26, 0.12, 14), box(0, 1.05, 0.23, 0.22, 0.04, 0.03));
  return g;
}
/** O carro a vapor: caldeira de cobre na frente, chaminé, quatro rodas de raio e o banco alto de quem guia. Virado para +x. */
export function steamCar(): { object: Group; stack: Vector3 } {
  const g = new Group(), k = new Kit(), wheels: BufferGeometry[] = [], brass: BufferGeometry[] = [];
  k.box('porta-rubra', -1.5, 0.62, -0.56, 0.4, 1.12, 0.56);
  k.box('porta-rubra', -1.5, 1.12, -0.56, -1.3, 1.72, 0.56);
  k.box('gente-couro', -1.28, 1.12, -0.5, -0.5, 1.28, 0.5);
  k.box('ferro-fundido', -1.6, 0.5, -0.5, 1.6, 0.62, 0.5);
  k.box('porta-rubra', 0.28, 1.12, -0.56, 0.4, 1.5, 0.56);
  g.add(...k.build());
  for (const [x, r] of [[-1.05, 0.56], [1.05, 0.46]] as const) for (const z of [-0.68, 0.68]) { wheels.push(bare(new TorusGeometry(r, 0.055, 6, 20).translate(x, r, z)), ...[0, 1, 2, 3].map((i) => box(0, 0, 0, r * 2, 0.05, 0.05).rotateZ((i * Math.PI) / 4).translate(x, r, z))); brass.push(tube(0, 0, 0, 0.09, 0.09, 0.12, 8).rotateX(Math.PI / 2).translate(x, r, z)); }
  add(g, 'ferro-fundido', ...wheels, tube(1.24, 1.92, 0, 0.11, 0.1, 0.9, 10), tube(1.24, 2.38, 0, 0.18, 0.11, 0.14, 10));
  add(g, 'cobre', bare(new CylinderGeometry(0.42, 0.42, 1.25, 16).rotateZ(Math.PI / 2).translate(1.02, 1.1, 0)));
  add(g, 'latao', ...brass, ...[0.5, 1, 1.5].map((x) => bare(new TorusGeometry(0.43, 0.03, 6, 20).rotateY(Math.PI / 2).translate(x, 1.1, 0))), ball(0.72, 1.56, 0, 0.12), ...[-1, 1].map((s) => tube(0, 0, 0, 0.13, 0.13, 0.12, 10).rotateZ(Math.PI / 2).translate(1.66, 1.3, s * 0.42)));
  add(g, 'vidro-quente', ...[-1, 1].map((s) => tube(0, 0, 0, 0.1, 0.1, 0.03, 10).rotateZ(Math.PI / 2).translate(1.73, 1.3, s * 0.42)));
  return { object: g, stack: v(1.24, 2.5, 0) };
}
/** Cano de cobre que corre na fachada, de `a` a `b`, com braçadeiras, um registro no meio e a descida até a rua. */
export function steamPipe(a: number, b: number, y: number, down: number): Group {
  const g = new Group(), mid = (a + b) / 2;
  add(g, 'cobre', tube(0, 0, 0, 0.1, 0.1, b - a, 10).rotateZ(Math.PI / 2).translate(mid, y, 0.26), tube(down, y / 2, 0.26, 0.08, 0.08, y, 10));
  add(g, 'latao', ...Array.from({ length: Math.round((b - a) / 1.8) }, (_, i) => box(a + 0.6 + i * 1.8, y, 0.18, 0.1, 0.3, 0.3)), ball(down, y, 0.26, 0.17), bare(new TorusGeometry(0.2, 0.035, 6, 16).translate(down, 1.3, 0.44)), tube(down, 1.3, 0.36, 0.03, 0.03, 0.2, 6).rotateX(0));
  return g;
}

/** Vapor: de cada boca sobem uns fiapos que se abrem, derivam com o vento e somem. Já nas medidas do mundo: x, y, z e a força de cada boca. */
export function steam(vents: readonly (readonly [x: number, y: number, z: number, power: number])[], each = 16): LooseGlyphs {
  const STEPS = 14, count = vents.length * each, paths = new Float32Array(count * STEPS * 4), own = new Float32Array(count * 3);
  vents.forEach(([x, y, z, power], n) => {
    for (let i = 0; i < each; i++) {
      const id = n * each + i, q = (k: number) => wild(id * 3.7 + k * 9.1), a = q(1) * 6.28;
      own.set([id, (i + q(2) * 0.6) / each, 0.55 + 0.45 * q(3)], id * 3);
      for (let k = 0; k < STEPS; k++) {
        const t = k / (STEPS - 1), wide = power * (0.05 + 0.34 * t), drift = power * 0.75 * t * t;
        paths.set([x + Math.cos(a + t * 1.6) * wide + drift, y + power * (1.7 * t - 0.35 * t * t), z + Math.sin(a + t * 1.6) * wide - drift * 0.55, Math.min(1, t * 9) * (1 - t) ** 0.9], (id * STEPS + k) * 4);
      }
    }
  });
  return new LooseGlyphs({ glyphs: '.oO0~o', colors: ['#d8cbbb', '#f1e8da', '#b5aaa6'], size: [1.1, 3.2], turn: 0.5, glow: 0.8, tint: 0.4, plate: 0, full: 90, count, steps: STEPS, period: 5.2, own, paths });
}

// ------------------------------------------------------------------------------------------------------------------------------ o cerco

/** Barraca de campanha, rasgada de um lado, com a boca aberta para +z. */
export function tent(seed: number): Group {
  const k = new Kit(), W = 1.35, D = 2.5, H = 1.9 + 0.2 * wild(seed);
  k.face('lona', [v(-W, 0, 0), v(0, H, 0), v(0, H, -D), v(-W, 0, -D)]);
  k.face('lona', [v(W, 0, -D), v(0, H, -D), v(0, H, 0), v(W, 0, 0)]);
  k.face('lona', [v(W, 0, -D), v(-W, 0, -D), v(0, H, -D)]);
  k.face('escuro', [v(-W * 0.95, 0.01, -0.3), v(W * 0.95, 0.01, -0.3), v(0, H * 0.95, -0.3)]);
  // As duas abas da frente: uma presa para trás, a outra caída.
  k.face('lona', [v(-W, 0, 0.02), v(-W * 0.42, 0, 0.16), v(-0.02, H, 0.02)]);
  k.face('lona', [v(W * 0.72, 0, 0.1), v(W, 0, 0.02), v(0.02, H, 0.02)]);
  for (const z of [0.03, -D]) k.box('viga', -0.04, 0, z - 0.04, 0.04, H + 0.22, z + 0.04);
  k.box('viga', -0.035, H - 0.03, -D, 0.035, H + 0.04, 0.05);
  return new Group().add(...k.build());
}
/** Estandarte de haste comprida, com o pano em tiras. */
export function banner(seed: number): Group {
  const k = new Kit();
  k.box('viga', -0.045, 0, -0.045, 0.045, 3.5, 0.045);
  k.box('viga', -0.05, 3.12, -0.03, 0.86, 3.2, 0.03);
  for (let i = 0; i < 4; i++) { const x = 0.06 + i * 0.2, long = 1 + 0.8 * wild(seed * 3 + i); k.face('toldo-vinho', [v(x, 3.14 - long, 0.04), v(x + 0.19, 3.14 - long + 0.14 * (wild(seed + i * 5) - 0.5), 0.06), v(x + 0.19, 3.14, 0), v(x, 3.14, 0)]); }
  k.taper('ferro-fundido', 0, 0, 3.5, 0.06, 3.82, 0.01);
  return new Group().add(...k.build());
}
/** Cavalete de estacas afiadas, viradas para a cidade. */
export function stakes(): Group {
  const k = new Kit();
  k.box('viga', -1.5, 0.52, -0.06, 1.5, 0.64, 0.06);
  for (let i = 0; i < 7; i++) { const x = -1.35 + i * 0.45; k.prism('viga', [v(x - 0.05, 0, -0.42), v(x + 0.05, 0, -0.42), v(x + 0.05, 0.08, -0.46), v(x - 0.05, 0.08, -0.46)], [v(x - 0.012, 1.18, 0.62), v(x + 0.012, 1.18, 0.62), v(x + 0.012, 1.2, 0.6), v(x - 0.012, 1.2, 0.6)]); if (i % 2) k.box('viga', x - 0.04, 0, 0.1, x + 0.04, 0.56, 0.18); }
  return new Group().add(...k.build());
}
