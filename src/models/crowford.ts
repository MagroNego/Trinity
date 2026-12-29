/**
 * Crowford: o Instituto com o observatório, as doze casas de signo, a esfera da praça e o que há na rua. Pedra azul-escura, neve no telhado, vela na janela, e
 * tudo o que é signo desenhado com as estrelas dele. Por código, de frente para +z, com a origem no meio da frente, no chão. As medidas estão em metros.
 */
import { type BufferGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, type Mesh, Path, PointLight, RingGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { HOUSE, type Sign, SIGNS, STARS } from '../world/crowford';
import { Kit } from './kit';
import { fire, flutter, type LightSource, part } from './lamps';

const BLOCK = '.:=+oxs8%#';
const ashlar = (color: string, tint: string, size: readonly [number, number] = [0.62, 0.3]): AsciiMaterialDef => ({ glyphs: BLOCK, color, ink: [0.05, 0.9], gamma: 1.5, fill: 0.54, shade: 1, variety: 0.35, contour: 0.6, crease: 0.3, pattern: { kind: 'stones', size: [size[0], size[1]], strength: 0.9, relief: 0.85, tint } });
export const CROW_MATERIALS: Record<string, AsciiMaterialDef> = {
  'pedra-noite': ashlar('#7583b4', '#525e8c'), 'pedra-noite-clara': ashlar('#8f9bc6', '#69749f', [0.5, 0.26]),
  'friso-frio': { glyphs: BLOCK, color: '#c3cbe0', ink: [0.08, 0.94], gamma: 1.4, fill: 0.5, shade: 1, variety: 0.2, contour: 0.7, crease: 0.35 },
  'telha-noite': { glyphs: '.:=+noux8%#', color: '#646ba6', ink: [0.06, 0.92], gamma: 1.4, fill: 0.56, shade: 1, variety: 0.4, contour: 0.9, crease: 0.5, pattern: { kind: 'tiles', size: [0.28, 0.24], strength: 1, relief: 0.95, tint: '#383d66' } },
  'cobre-cupula': { glyphs: '.:=+xo8', color: '#6fae9f', core: '#c8f0e2', ink: [0.12, 0.92], gamma: 1.3, fill: 0.5, shade: 1, variety: 0.25, contour: 0.7, crease: 0.3 },
  'neve-beiral': { glyphs: " .,'`:~*", color: '#e6eefb', ink: [0.05, 0.6], gamma: 1.8, fill: 0.72, shade: 1, glow: 0.2, variety: 0.6, contour: 0.4, crease: 0 },
  // Vela atrás do vidro, e a janela do Instituto, onde a luz é de estrela.
  'vidro-vela': { glyphs: '.:=+xo8%', color: '#f0a044', core: '#ffd88a', ink: [0.3, 1], gamma: 1.1, fill: 0.62, variety: 0.4, contour: 0, crease: 0, glow: 0.95 },
  'vidro-estrela': { glyphs: '.:=+*x8', color: '#6f8ff0', core: '#e3ecff', ink: [0.25, 1], gamma: 1.1, fill: 0.62, variety: 0.5, contour: 0, crease: 0, glow: 1.05 },
  'vidro-escuro': { glyphs: '.:~=', color: '#46507c', ink: [0.06, 0.6], fill: 0.5, variety: 0.2, contour: 0, crease: 0 },
  'estrela-signo': { glyphs: '*+x8', color: '#a9c2ff', core: '#ffffff', ink: [0.7, 1], fill: 0.5, variety: 0, contour: 0, crease: 0, hold: 0.5, glow: 1.8 },
  'fio-signo': { glyphs: '~=+x', color: '#d8b968', core: '#fff0bd', ink: [0.4, 1], fill: 0.62, variety: 0.1, contour: 0, crease: 0, hold: 0.4, glow: 0.7 },
  'painel-ceu': { glyphs: '.:~', color: '#1d2346', ink: [0.04, 0.4], fill: 0.82, shade: 1, variety: 0.3, contour: 0.4, crease: 0 },
  'porta-noite': { glyphs: '.:=+xoH#', color: '#7a4a5e', ink: [0.12, 0.9], gamma: 1.2, fill: 0.52, variety: 0.2, contour: 0.6, crease: 0.3 },
  'ferro-frio': { glyphs: '.:=+xH#8', color: '#7c88ab', ink: [0.2, 0.96], fill: 0.42, variety: 0.15, contour: 0.5, crease: 0.25 },
  carta: { glyphs: '.:=+x', color: '#efe4c8', core: '#fffdf2', ink: [0.2, 0.9], fill: 0.74, variety: 0.1, contour: 0.4, crease: 0, glow: 0.12 },
  'pano-noite': { glyphs: '.:=+xo', color: '#4b4fa0', ink: [0.12, 0.92], gamma: 1.2, fill: 0.52, shade: 1, variety: 0.2, contour: 0.6, crease: 0.4 },
  'corvo-correio': { glyphs: '.:=+x8', color: '#3b3f5e', core: '#9aa6dd', ink: [0.2, 0.95], fill: 0.4, variety: 0.1, contour: 0.9, crease: 0.4 },
  'folha-noite': { glyphs: '@&%8#S$oxc*v"~+^:;', color: '#4f7a86', ink: [0.12, 0.88], variety: 0.9, fill: 0.4, crease: 0, pattern: { kind: 'cells', size: [0.24, 0.2], strength: 0.7, relief: 0.8, grain: 0.5, tint: '#355a68' } },
  'tijolo-forno': ashlar('#a8674f', '#74463c', [0.32, 0.16]),
  // O chão da praça: laje escura e lisa, que devolve um pouco da luz.
  'praca-noite': { glyphs: `.,'\`:;=+ox`, color: '#747db0', ink: [0.05, 0.66], gamma: 2.5, fill: 0.6, shade: 1, variety: 0.35, mirror: 0.5, contour: 0, pattern: { kind: 'cells', size: [1.15, 0.92], strength: 1, relief: 0.6, grain: 0.1, tint: '#4a5178' } },
  'praca-faixa': { glyphs: `.,'\`:;=+ox`, color: '#98a1cb', ink: [0.06, 0.7], gamma: 2.2, fill: 0.6, shade: 1, variety: 0.3, mirror: 0.36, contour: 0, pattern: { kind: 'cells', size: [0.6, 0.6], strength: 1, relief: 0.6, grain: 0.1, tint: '#5e668c' } },
};
/** O que brilha não faz sombra. */
export const CROW_LIT = /^(vidro-vela|vidro-estrela|estrela-signo|fio-signo|carta|chama)$/;

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
export const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
export const tube = (x: number, y: number, z: number, top: number, low: number, h: number, sides = 12) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
export const ball = (x: number, y: number, z: number, r: number, tall = 1) => bare(new SphereGeometry(r, 12, 9).scale(1, tall, 1).translate(x, y, z));
export const slab = (s: Shape, z: number, deep: number) => { const g = new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, z); g.clearGroups(); return bare(g); };
export const add = (g: Group, material: string, ...parts: BufferGeometry[]): Mesh => { const m = part(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, material); g.add(m); return m; };
/** Janela de ponta: dois arcos que se encontram em cima. */
export const lancet = (x: number, low: number, spring: number, half: number): Shape => { const tip = spring + half * 1.5; return new Shape().moveTo(x - half, low).lineTo(x + half, low).lineTo(x + half, spring).quadraticCurveTo(x + half, spring + half * 0.95, x, tip).quadraticCurveTo(x - half, spring + half * 0.95, x - half, spring).lineTo(x - half, low); };
export const surround = (x: number, low: number, spring: number, half: number, wide: number): Shape => { const s = lancet(x, low, spring, half + wide), hole = lancet(x, low, spring, half); s.holes.push(new Path(hole.getPoints(14))); return s; };
/** Uma estrela de quatro pontas, no plano xy. */
export const spark = (x: number, y: number, r: number): Shape => { const s = new Shape(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 2, d = i % 2 ? r * 0.36 : r; (i ? s.lineTo : s.moveTo).call(s, x + Math.cos(a) * d, y + Math.sin(a) * d); } return s.closePath(); };

/**
 * A figura de um signo, no plano xy e com `size` de meia largura: as estrelas de um lado, os fios do outro. Quem a põe no chão a deita; quem a põe na parede, não.
 * `keep` é quanto dela ainda se lê.
 */
export function figure(sign: Sign | 'serpentario', size: number, thick = 0.035, star = 0.13, keep = 1): { stars: BufferGeometry; lines: BufferGeometry } {
  const { at, lines } = STARS[sign], big = (i: number) => star * (0.75 + 0.6 * wild(i * 3.7 + at.length)), p = (i: number) => [at[i]![0] * size, -at[i]![1] * size] as const;
  const bars = lines.filter((_, i) => wild(i * 7 + 1) <= keep).map(([a, b]) => { const [ax, ay] = p(a), [bx, by] = p(b), l = Math.hypot(bx - ax, by - ay), gap = star * 1.25; return bare(new BoxGeometry(Math.max(0.05, l - 2 * gap), thick, 0.014).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, 0)); });
  return { stars: mergeGeometries(at.map((_, i) => slab(spark(...p(i), big(i)), 0, 0.02))), lines: mergeGeometries(bars) };
}
/** Neve em cima de uma aresta: uma lombada de `a` a `b`. */
export const drift = (k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, h = 0.12) => k.prism('neve-beiral', [v(x0, y, z1), v(x1, y, z1), v(x1, y, z0), v(x0, y, z0)], [v(x0 + 0.05, y + h, z1 - 0.07), v(x1 - 0.05, y + h, z1 - 0.07), v(x1 - 0.05, y + h, z0 + 0.03), v(x0 + 0.05, y + h, z0 + 0.03)]);

// ------------------------------------------------------------------------------------------------------------------------- as casas de signo

/** Uma das doze: estreita, de telhado alto, com a constelação dela na empena, e a carta do dia pregada na porta. */
export function signHouse(sign: Sign, tall: number): Group {
  const g = new Group(), k = new Kit(), i = SIGNS.indexOf(sign), W = HOUSE.wide / 2, D = HOUSE.deep, peak = tall + 3.1, skin = i % 3 === 1 ? 'pedra-noite-clara' : 'pedra-noite', out = 0.24;
  k.box(skin, -W, 0, -D, W, tall, 0);
  k.box('friso-frio', -W - 0.08, 0, -D, W + 0.08, 0.34, 0.08);
  // Cunhais e a cinta entre os andares.
  for (const s of [-1, 1]) for (let y = 0.34, n = 0; y < tall - 0.2; y += 0.44, n++) { const w = n % 2 ? 0.3 : 0.2; k.box('friso-frio', s > 0 ? W - w : -W - 0.05, y, -0.22, s > 0 ? W + 0.05 : -W + w, y + 0.32, 0.05); }
  k.box('friso-frio', -W - 0.05, 2.74, -0.3, W + 0.05, 2.92, 0.12);
  // A empena da frente e as duas águas, com neve presa na metade de baixo.
  k.prism(skin, [v(-W, tall, -D), v(W, tall, -D), v(0, peak, -D)], [v(-W, tall, 0), v(W, tall, 0), v(0, peak, 0)]);
  for (const s of [-1, 1]) {
    const edge = (t: number, lift: number) => { const x = s * (W + out) * (1 - t), y = tall - out * 1.3 + (peak - tall + out * 1.3) * t; return [x, y + lift] as const; }, sheet = (material: string, a: number, b: number, lift: number, thick: number, z0: number, z1: number) => {
      const [ax, ay] = edge(a, lift), [bx, by] = edge(b, lift), low = [v(ax, ay, z1), v(bx, by, z1), v(bx, by, z0), v(ax, ay, z0)], up = low.map((p) => v(p.x, p.y + thick, p.z));
      if (s > 0) k.prism(material, low, up); else k.prism(material, [...low].reverse(), [...up].reverse());
    };
    sheet('telha-noite', 0, 1, 0, 0.16, -D - 0.12, 0.3);
    sheet('neve-beiral', 0.02, 0.4 + 0.2 * wild(i * 3 + s), 0.16, 0.1, -D - 0.05, 0.26);
    sheet('neve-beiral', 0.86, 1, 0.16, 0.09, -D - 0.05, 0.27);
  }
  // Porta com arco, degrau, e as janelas de vela.
  const X = i % 2 ? 0.72 : -0.72;
  k.box('friso-frio', X - 0.74, 0, 0, X + 0.74, 0.16, 0.66);
  drift(k, X - 0.7, X - 0.3, 0.16, 0.2, 0.6, 0.08);
  add(g, 'friso-frio', slab(surround(X, 0.16, 1.62, 0.46, 0.17), 0, 0.14));
  add(g, 'porta-noite', slab(lancet(X, 0.16, 1.62, 0.46), 0, 0.05));
  const card = bare(new BoxGeometry(0.2, 0.32, 0.02).rotateZ(0.06 * (wild(i) - 0.5)).translate(X, 1.5, 0.07));
  const lit = (n: number) => (wild(i * 5 + n) < 0.72 ? 'vidro-vela' : 'vidro-escuro');
  const panes: [number, number, number, number][] = [[-X, 0.95, 1.72, 0.36], ...(tall > 4 ? [[-0.95, 3.2, 3.72, 0.3], [0.95, 3.2, 3.72, 0.3]] as [number, number, number, number][] : [])];
  panes.forEach(([x, a, b, h], n) => {
    add(g, lit(n), slab(lancet(x, a, b, h), 0, 0.03)); add(g, 'friso-frio', slab(surround(x, a, b, h, 0.12), 0, 0.12));
    k.box('friso-frio', x - 0.025, a, 0.03, x + 0.025, b + h, 0.07); k.box('friso-frio', x - h - 0.18, a - 0.12, 0, x + h + 0.18, a, 0.2); drift(k, x - h - 0.12, x + h + 0.12, a, 0.02, 0.19, 0.07);
  });
  // O céu da empena: um disco escuro com o signo aceso.
  const cy = tall + 1.08, R = 1.16, f = figure(sign, 0.84, 0.085, 0.24);
  add(g, 'painel-ceu', bare(new CylinderGeometry(R, R, 0.08, 28).rotateX(Math.PI / 2).translate(0, cy, 0.04)));
  add(g, 'friso-frio', bare(new TorusGeometry(R + 0.04, 0.08, 6, 30).translate(0, cy, 0.07)));
  add(g, 'fio-signo', f.lines.translate(0, cy, 0.1)); add(g, 'estrela-signo', f.stars.translate(0, cy, 0.11));
  // Chaminé, e a ponta de ferro na cumeeira.
  k.box(skin, W * 0.42 - 0.24, tall + 0.6, -D * 0.72 - 0.24, W * 0.42 + 0.24, peak + 0.35, -D * 0.72 + 0.24); drift(k, W * 0.42 - 0.24, W * 0.42 + 0.24, peak + 0.35, -D * 0.72 - 0.24, -D * 0.72 + 0.24, 0.14);
  add(g, 'ferro-frio', tube(0, peak + 0.42, 0.14, 0.018, 0.034, 0.72, 6), ball(0, peak + 0.3, 0.14, 0.085)); add(g, 'estrela-signo', slab(spark(0, peak + 0.84, 0.15), 0.13, 0.03));
  add(g, 'carta', card);
  g.add(...k.build());
  return g;
}

// -------------------------------------------------------------------------------------------------------------------------------- o Instituto

export interface Institute { object: Group; /** Gira a cúpula e respira a roda dos signos. */ update(time: number): void }
/** O corpo com a roda dos signos em cima do portal, as duas alas de janelas altas, e atrás a torre com a cúpula e a luneta. */
export function institute({ wide, deep, wall, tower, dome }: { wide: number; deep: number; wall: number; tower: number; dome: number }): Institute {
  const g = new Group(), k = new Kit(), W = wide / 2, C = 4.3, top = wall + 3.4;
  k.box('pedra-noite', -W, 0, -deep, W, wall, 0); k.box('friso-frio', -W - 0.1, 0, -deep, W + 0.1, 0.5, 0.1); k.box('friso-frio', -W - 0.12, wall - 0.3, -deep, W + 0.12, wall, 0.16);
  // Contrafortes com pináculo, e entre eles as janelas das salas, em dois andares.
  const ribs = [-W + 0.3, -W + 2.85, -W + 5.4, -C - 0.35, C + 0.35, W - 5.4, W - 2.85, W - 0.3];
  for (const x of ribs) {
    k.box('friso-frio', x - 0.27, 0, 0, x + 0.27, 3.5, 0.62); k.box('friso-frio', x - 0.22, 3.5, 0, x + 0.22, wall + 0.2, 0.4); drift(k, x - 0.27, x + 0.27, 3.5, 0.38, 0.62, 0.1);
    k.taper('friso-frio', x, 0.16, wall + 0.2, 0.26, wall + 0.7, 0.2); k.taper('telha-noite', x, 0.16, wall + 0.7, 0.24, wall + 1.7, 0.02); k.taper('neve-beiral', x, 0.16, wall + 0.7, 0.27, wall + 0.86, 0.2);
  }
  const lancets: BufferGeometry[] = [], glow: Record<'vidro-vela' | 'vidro-estrela', BufferGeometry[]> = { 'vidro-vela': [], 'vidro-estrela': [] };
  for (const [n, x] of [-W + 1.58, -W + 4.12, -W + 6.55, W - 6.55, W - 4.12, W - 1.58].entries()) for (const [low, spring, half] of [[0.95, 2.3, 0.52], [3.9, 5.4, 0.52]] as const) {
    lancets.push(slab(surround(x, low, spring, half, 0.15), 0, 0.16)); glow[wild(n * 3 + low) < 0.6 ? 'vidro-vela' : 'vidro-estrela'].push(slab(lancet(x, low, spring, half), 0, 0.03));
    k.box('friso-frio', x - 0.03, low, 0.03, x + 0.03, spring + half, 0.08); k.box('friso-frio', x - half, spring - 0.05, 0.03, x + half, spring + 0.03, 0.08); drift(k, x - half - 0.1, x + half + 0.1, low - 0.02, 0, 0.18, 0.08);
  }
  // Telhado das alas, com a neve escorrida até a calha.
  for (const s of [-1, 1]) {
    const a = s * C, b = s * (W + 0.25), quad = (y0: number, z0: number, y1: number, z1: number) => { const q = [v(Math.min(a, b), y0, z0), v(Math.max(a, b), y0, z0), v(Math.max(a, b), y1, z1), v(Math.min(a, b), y1, z1)]; return q; };
    k.face('telha-noite', quad(wall, 0.34, wall + 2.7, -deep * 0.55)); k.face('neve-beiral', quad(wall + 0.05, 0.34, wall + 0.95, -1.3)); k.face('neve-beiral', quad(wall + 2.28, -deep * 0.55 + 0.9, wall + 2.76, -deep * 0.55));
    k.prism('pedra-noite', [v(b - s * 0.25, wall, 0), v(b - s * 0.25, wall, -deep), v(b - s * 0.25, wall + 2.6, -deep * 0.55)].map((p) => v(p.x - 0.05, p.y, p.z)), [v(b - s * 0.25, wall, 0), v(b - s * 0.25, wall, -deep), v(b - s * 0.25, wall + 2.6, -deep * 0.55)].map((p) => v(p.x + 0.05, p.y, p.z)));
  }
  // O corpo do meio sai para a frente, com empena.
  k.box('pedra-noite-clara', -C, 0, 0, C, wall + 0.6, 0.72); k.prism('pedra-noite-clara', [v(-C, wall + 0.6, -3), v(C, wall + 0.6, -3), v(0, top + 0.9, -3)], [v(-C, wall + 0.6, 0.72), v(C, wall + 0.6, 0.72), v(0, top + 0.9, 0.72)]);
  for (const s of [-1, 1]) { const low = [v(s * (C + 0.2), wall + 0.42, 0.98), v(0, top + 1.02, 0.98), v(0, top + 1.02, -3), v(s * (C + 0.2), wall + 0.42, -3)], up = low.map((p) => v(p.x, p.y + 0.24, p.z)), snow = up.map((p) => v(p.x, p.y + 0.12, p.z - 0.03)); if (s > 0) { k.prism('friso-frio', low, up); k.prism('neve-beiral', up, snow); } else { k.prism('friso-frio', [...low].reverse(), [...up].reverse()); k.prism('neve-beiral', [...up].reverse(), [...snow].reverse()); } }
  // Portal: três arcos, um dentro do outro, e a escada.
  for (let i = 0; i < 4; i++) k.box('friso-frio', -2.5 + i * 0.22, i * 0.13, 0.7, 2.5 - i * 0.22, (i + 1) * 0.13, 2 - i * 0.32);
  for (const [n, half] of [1.12, 1.36, 1.6].entries()) lancets.push(slab(surround(0, 0.52, 2.2, half, 0.2), 0.7, 0.14 + n * 0.12));
  add(g, 'porta-noite', slab(lancet(0, 0.52, 2.2, 1.1), 0.7, 0.05)); k.box('fio-signo', -0.03, 0.52, 0.75, 0.03, 3.6, 0.79);
  for (const s of [-1, 1]) k.box('fio-signo', s * 0.18 - 0.05, 1.5, 0.75, s * 0.18 + 0.05, 1.8, 0.84);
  // A roda: doze gomos de vidro, um por signo, e o décimo terceiro que alguém tapou de pedra.
  const wy = 6.35, wheel = new Group(), R = 1.72, spokes: BufferGeometry[] = [], glass: BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) { const a0 = (i / 13) * Math.PI * 2, one = (Math.PI * 2) / 13; spokes.push(bare(new BoxGeometry(R - 0.42, 0.07, 0.1).translate((R + 0.42) / 2, 0, 0.05).rotateZ(a0 + Math.PI / 2))); (i === 6 ? lancets : glass).push(bare(new RingGeometry(0.46, R - 0.04, 6, 1, a0 + 0.03 + Math.PI / 2, one - 0.06)).translate(0, i === 6 ? wy : 0, i === 6 ? 0.8 : 0.02)); }
  add(wheel, 'friso-frio', ...spokes, bare(new TorusGeometry(R + 0.06, 0.15, 7, 40)), bare(new TorusGeometry(0.42, 0.09, 6, 22))); const pane = add(wheel, 'vidro-estrela', ...glass); add(wheel, 'estrela-signo', slab(spark(0, 0, 0.36), 0.02, 0.05));
  wheel.position.set(0, wy, 0.76); g.add(wheel);
  // Estandartes, do lado do portal.
  for (const s of [-1, 1]) { const x = s * 2.95; k.prism('pano-noite', [v(x - 0.46, 5.2, 0.8), v(x - 0.46, 2.3, 0.8), v(x, 1.8, 0.8), v(x + 0.46, 2.3, 0.8), v(x + 0.46, 5.2, 0.8)].reverse(), [v(x - 0.46, 5.2, 0.86), v(x - 0.46, 2.3, 0.86), v(x, 1.8, 0.86), v(x + 0.46, 2.3, 0.86), v(x + 0.46, 5.2, 0.86)].reverse()); k.box('fio-signo', x - 0.58, 5.18, 0.78, x + 0.58, 5.28, 0.92); add(g, 'fio-signo', slab(spark(x, 3.9, 0.3), 0.86, 0.03), bare(new TorusGeometry(0.36, 0.03, 5, 24).translate(x, 3.9, 0.88))); }
  // A torre do observatório, atrás, com a cúpula de cobre e a luneta que sai pela fenda.
  const tz = -deep * 0.55;
  add(g, 'pedra-noite', tube(0, dome / 2, tz, tower * 0.94, tower, dome, 20)); add(g, 'friso-frio', tube(0, dome - 0.1, tz, tower + 0.34, tower + 0.1, 0.44, 20), tube(0, dome - 2.6, tz, tower + 0.1, tower + 0.1, 0.2, 20), ...lancets);
  for (let i = -3; i <= 3; i++) { const a = i * 0.4, x = Math.sin(a) * (tower - 0.05), z = tz + Math.cos(a) * (tower - 0.05); k.within(a, x, z, (q) => { q.box(i % 2 ? 'vidro-estrela' : 'vidro-vela', -0.28, dome - 2.1, 0, 0.28, dome - 0.75, 0.05); q.box('friso-frio', -0.4, dome - 2.24, 0, 0.4, dome - 2.1, 0.14); }); }
  const cap = new Group(); cap.position.set(0, dome + 0.1, tz);
  const slit = 0.36, shell = bare(new SphereGeometry(tower * 0.98, 26, 12, Math.PI / 2 + slit, Math.PI * 2 - slit * 2, 0, Math.PI / 2)), ribsUp = Array.from({ length: 9 }, (_, i) => bare(new TorusGeometry(tower * 0.99, 0.07, 4, 16, Math.PI / 2).rotateY(slit - Math.PI / 2 + ((Math.PI * 2 - slit * 2) * i) / 8)));
  add(cap, 'cobre-cupula', shell); add(cap, 'friso-frio', ...ribsUp, bare(new TorusGeometry(tower * 0.99, 0.12, 5, 40).rotateX(Math.PI / 2))); add(cap, 'painel-ceu', ball(0, 0, 0, tower * 0.9));
  add(cap, 'ferro-frio', bare(new CylinderGeometry(0.42, 0.56, 4.4, 14).translate(0, 2.4, 0).rotateX(0.95)), bare(new CylinderGeometry(0.62, 0.62, 0.34, 14).translate(0, 4.5, 0).rotateX(0.95))); add(cap, 'vidro-estrela', bare(new CylinderGeometry(0.46, 0.46, 0.05, 14).translate(0, 4.7, 0).rotateX(0.95)));
  add(cap, 'neve-beiral', bare(new SphereGeometry(tower * 1.02, 22, 5, Math.PI * 0.78, Math.PI * 1.44, 0, 0.62)));
  g.add(cap); add(g, 'fio-signo', ...glow['vidro-vela'].length ? [bare(new TorusGeometry(R + 0.25, 0.035, 4, 40).translate(0, wy, 0.86))] : []);
  for (const m of ['vidro-vela', 'vidro-estrela'] as const) if (glow[m].length) add(g, m, ...glow[m]);
  g.add(...k.build());
  return { object: g, update(time) { cap.rotation.y = 0.5 * Math.sin(time * 0.05); pane.scale.setScalar(1 + 0.004 * Math.sin(time * 0.9)); } };
}

// ----------------------------------------------------------------------------------------------------------------------------------- a praça

export interface Sphere { object: Group; light: PointLight; update(time: number): void }
/** A esfera: três aros com os signos, girando em volta de um gancho vazio. Era onde a lanterna do Instituto ficava. */
export function starSphere(): Sphere {
  const g = new Group(), k = new Kit(), Y = 3.35;
  add(g, 'friso-frio', tube(0, 0.14, 0, 2.55, 2.7, 0.28, 12), tube(0, 0.4, 0, 1.9, 2.05, 0.26, 12)); add(g, 'pedra-noite', tube(0, 0.85, 0, 0.62, 1.15, 0.7, 12));
  add(g, 'neve-beiral', bare(new RingGeometry(2.02, 2.5, 30).rotateX(-Math.PI / 2)).translate(0, 0.3, 0));
  for (const a of [0.78, 2.35, 3.93, 5.5]) { const c = Math.cos(a), s = Math.sin(a); add(g, 'ferro-frio', bare(new TorusGeometry(1.5, 0.075, 6, 16, 1.5).rotateZ(-Math.PI / 2 - 0.1).translate(0, 1.95, 0).rotateY(a)), ball(c * 0.55, 1.2, -s * 0.55, 0.12)); }
  const rings = [2.3, 1.95, 1.6].map((r, n) => {
    const o = new Group(); o.position.y = Y;
    add(o, n === 1 ? 'fio-signo' : 'ferro-frio', bare(new CylinderGeometry(r, r, n ? 0.2 : 0.3, 60, 1, true)), bare(new CylinderGeometry(r - 0.07, r - 0.07, n ? 0.2 : 0.3, 60, 1, true).scale(1, 1, 1)), bare(new RingGeometry(r - 0.07, r, 60).rotateX(-Math.PI / 2).translate(0, n ? 0.1 : 0.15, 0)));
    const count = n ? 6 : 12; add(o, 'estrela-signo', ...Array.from({ length: count }, (_, i) => { const a = (i / count) * Math.PI * 2; return ball(Math.cos(a) * r, 0, Math.sin(a) * r, n ? 0.07 : 0.115); }));
    g.add(o); return o;
  });
  // O gancho, sem nada pendurado.
  add(g, 'ferro-frio', tube(0, Y + 0.85, 0, 0.022, 0.022, 0.9, 6), bare(new TorusGeometry(0.14, 0.028, 5, 14, Math.PI * 1.5).rotateZ(0.7).translate(0, Y + 0.28, 0)));
  const light = new PointLight('#a9bcff', 9, 11, 1.3); light.position.set(0, Y, 0); g.add(light, ...k.build());
  return { object: g, light, update(time) { rings[0]!.rotation.set(0.42, time * 0.12, 0, 'XYZ'); rings[1]!.rotation.set(1.25 + 0.25 * Math.sin(time * 0.17), time * 0.2, 0.5, 'XYZ'); rings[2]!.rotation.set(0.9, -time * 0.27, 1.3 + 0.2 * Math.sin(time * 0.13), 'XYZ'); light.intensity = 9 + 1.2 * Math.sin(time * 0.8); } };
}
/** Poste de Crowford: um cajado de ferro, e na curva dele uma estrela dentro de um vidro. */
export function starLamp(height = 2.9): LightSource {
  const object = new Group();
  add(object, 'ferro-frio', tube(0, 0.12, 0, 0.12, 0.19, 0.24, 8), tube(0, height / 2, 0, 0.045, 0.062, height, 8), bare(new TorusGeometry(0.32, 0.036, 5, 14, Math.PI).translate(0.32, height, 0)), tube(0.64, height - 0.05, 0, 0.012, 0.012, 0.14, 5), bare(new ConeGeometry(0.17, 0.12, 8).translate(0.64, height - 0.14, 0)), tube(0.64, height - 0.62, 0, 0.1, 0.05, 0.05, 8));
  add(object, 'neve-beiral', ball(0.32, height + 0.35, 0, 0.09, 0.5), ball(0.64, height - 0.07, 0, 0.1, 0.4));
  const glass = add(object, 'vidro-estrela', bare(new SphereGeometry(0.16, 10, 8).scale(1, 1.3, 1).translate(0.64, height - 0.4, 0))), light = new PointLight('#b4c6ff', 5.2, 7, 1.3);
  light.position.set(0.64, height - 0.4, 0); object.add(light);
  return { object, light, set(on) { glass.visible = on; light.intensity = on ? 5.2 : 0; }, burn() {} };
}
/** A banca do gravador: mesa coberta, toldo, e as cartas penduradas em dois varais. */
export function cardStall(): { object: Group; sway(time: number): void } {
  const g = new Group(), k = new Kit(), hung = new Group();
  k.box('pano-noite', -1, 0, -0.42, 1, 0.86, 0.42); k.box('fio-signo', -1.03, 0.74, -0.45, 1.03, 0.8, 0.45); k.box('ferro-frio', -1.06, 0.86, -0.48, 1.06, 0.92, 0.48);
  for (const s of [-1, 1]) k.box('ferro-frio', s * 1.02 - 0.035, 0, -0.5, s * 1.02 + 0.035, 2.5, -0.43), k.box('ferro-frio', s * 1.02 - 0.03, 0.9, 0.4, s * 1.02 + 0.03, 2.1, 0.46);
  for (let i = 0; i < 8; i++) { const a = -1.2 + i * 0.3, b = a + 0.3; const low = [v(a, 2.05, 0.72), v(b, 2.05, 0.72), v(b, 2.52, -0.55), v(a, 2.52, -0.55)]; k.prism(i % 2 ? 'carta' : 'pano-noite', low, low.map((p) => v(p.x, p.y + 0.05, p.z))); }
  k.prism('neve-beiral', [v(-1.2, 2.4, -0.1), v(1.2, 2.4, -0.1), v(1.2, 2.58, -0.55), v(-1.2, 2.58, -0.55)], [v(-1.15, 2.47, -0.14), v(1.15, 2.47, -0.14), v(1.15, 2.68, -0.52), v(-1.15, 2.68, -0.52)]);
  const lay: BufferGeometry[] = []; for (let i = 0; i < 9; i++) lay.push(bare(new BoxGeometry(0.17, 0.012, 0.26).rotateY(0.5 * (wild(i * 3) - 0.5)).translate(-0.8 + i * 0.2, 0.93, 0.06 + 0.22 * (wild(i) - 0.5))));
  add(g, 'carta', ...lay); add(hung, 'carta', ...Array.from({ length: 6 }, (_, i) => bare(new BoxGeometry(0.19, 0.3, 0.014).rotateY(0.3 * (wild(i) - 0.5)).translate(-0.8 + i * 0.32, 1.72, 0.44)))); add(hung, 'estrela-signo', ...Array.from({ length: 6 }, (_, i) => slab(spark(-0.8 + i * 0.32, 1.73, 0.07), 0.45, 0.012)));
  k.box('ferro-frio', -1.02, 1.89, 0.42, 1.02, 1.905, 0.435); g.add(hung, ...k.build());
  return { object: g, sway(time) { hung.rotation.x = 0.02 * Math.sin(time * 1.3); hung.position.y = 0.006 * Math.sin(time * 1.9); } };
}
/** O forno dos pães de anis: cúpula de tijolo, a boca acesa e a tábua com as estrelas esfriando. */
export function starOven(): { object: Group; light: PointLight; burn(time: number): void } {
  const g = new Group(), k = new Kit(), flame = fire(5, 0.2, 0.34, 0.06), light = new PointLight('#ffb066', 7, 6.5, 1.3);
  add(g, 'tijolo-forno', bare(new SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.02, 0.92).translate(0, 0.72, -0.2)), tube(0, 0.36, -0.2, 1.04, 1.1, 0.72, 16)); add(g, 'friso-frio', bare(new TorusGeometry(0.36, 0.09, 6, 14, Math.PI).translate(0, 0.86, 0.64))); add(g, 'painel-ceu', bare(new CylinderGeometry(0.34, 0.34, 0.1, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0.86, 0.66)));
  add(g, 'tijolo-forno', tube(0, 1.95, -0.5, 0.17, 0.22, 0.8, 8)); add(g, 'neve-beiral', bare(new SphereGeometry(1.02, 16, 4, Math.PI * 0.86, Math.PI * 1.28, 0.25, 0.7).scale(1, 1.02, 0.92).translate(0, 0.73, -0.2)), ball(0, 2.36, -0.5, 0.2, 0.4));
  flame.object.position.set(0, 0.84, 0.6); flame.object.scale.setScalar(0.62); light.position.set(0, 1.05, 1);
  k.box('porta-noite', 1.15, 0.74, -0.35, 2.05, 0.8, 0.35); for (const [x, z] of [[1.2, -0.3], [2, -0.3], [1.2, 0.3], [2, 0.3]] as const) k.box('ferro-frio', x - 0.03, 0, z - 0.03, x + 0.03, 0.74, z + 0.03);
  add(g, 'tijolo-forno', ...Array.from({ length: 6 }, (_, i) => { const s = new Shape(); for (let n = 0; n < 10; n++) { const a = (n / 10) * Math.PI * 2, d = n % 2 ? 0.055 : 0.12; (n ? s.lineTo : s.moveTo).call(s, Math.cos(a) * d, Math.sin(a) * d); } return slab(s.closePath(), 0, 0.05).rotateX(-Math.PI / 2).translate(1.34 + (i % 3) * 0.27, 0.8, -0.13 + Math.floor(i / 3) * 0.28); }));
  g.add(flame.object, light, ...k.build());
  return { object: g, light, burn(time) { flame.burn(time); light.intensity = 7 + 1.1 * flutter(time, 4); } };
}
/** Um corvo pousado: corpo, cabeça que olha em volta, e a carta enrolada na pata. */
function crow(seed: number): { object: Group; look(time: number): void } {
  const g = new Group(), head = new Group();
  add(g, 'corvo-correio', bare(new SphereGeometry(0.12, 9, 7).scale(0.8, 0.86, 1.5).rotateX(-0.45).translate(0, 0.17, -0.02)), bare(new ConeGeometry(0.07, 0.3, 4).scale(1, 1, 0.35).rotateX(-1.95).translate(0, 0.09, -0.24)), ...[-1, 1].map((s) => bare(new BoxGeometry(0.02, 0.09, 0.02).translate(s * 0.035, 0.04, 0.02))));
  add(head, 'corvo-correio', bare(new SphereGeometry(0.074, 9, 7))); add(head, 'ferro-frio', bare(new ConeGeometry(0.026, 0.13, 5).rotateX(Math.PI / 2).translate(0, -0.005, 0.12))); add(head, 'fio-signo', ball(0.05, 0.02, 0.04, 0.014), ball(-0.05, 0.02, 0.04, 0.014)); head.position.set(0, 0.3, 0.12); g.add(head);
  if (seed % 2) add(g, 'carta', bare(new CylinderGeometry(0.022, 0.022, 0.11, 6).rotateZ(Math.PI / 2).translate(0.035, 0.05, 0.04)));
  return { object: g, look(time) { const t = time * 0.55 + seed * 2.7, n = Math.floor(t), part_ = Math.min(1, (t - n) * 9), a = 1.7 * (wild(n * 3 + seed) - 0.5), b = 1.7 * (wild((n - 1) * 3 + seed) - 0.5); head.rotation.y = b + (a - b) * part_; head.rotation.x = wild(n + seed * 7) > 0.8 ? 0.5 * Math.sin(Math.min(1, (t - n) * 3) * Math.PI) : 0; } };
}
/** O correio: um poste com braços, onde os corvos esperam, e os escaninhos embaixo. */
export function crowPost(): { object: Group; look(time: number): void } {
  const g = new Group(), k = new Kit(), birds = [[-0.62, 2.3, 0, 1], [0.3, 2.3, 0, 2], [0.72, 1.78, 0, 3], [-0.26, 1.78, 0, 4], [0, 2.92, 0, 5]] as const;
  k.box('ferro-frio', -0.05, 0, -0.05, 0.05, 2.9, 0.05); for (const [y, w] of [[2.26, 0.86], [1.74, 0.94]] as const) k.box('ferro-frio', -w, y, -0.03, w, y + 0.05, 0.03);
  k.box('porta-noite', -0.52, 0.55, -0.2, 0.52, 1.35, 0.16); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = -0.46 + i * 0.235, y = 0.6 + j * 0.245; k.box('painel-ceu', x, y, 0.16, x + 0.2, y + 0.2, 0.17); if (wild(i * 5 + j) > 0.4) k.box('carta', x + 0.03, y, 0.165, x + 0.15, y + 0.13, 0.185); }
  drift(k, -0.52, 0.52, 1.35, -0.2, 0.16, 0.09); g.add(...k.build());
  const flock = birds.map(([x, y, z, s]) => { const b = crow(s); b.object.position.set(x, y, z); b.object.rotation.y = 0.8 * (wild(s) - 0.5); g.add(b.object); return b; });
  return { object: g, look(time) { for (const b of flock) b.look(time); } };
}
/** Uma luneta de rua, no tripé, apontada para cima. */
export function streetGlass(): Group {
  const g = new Group(); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; add(g, 'porta-noite', bare(new CylinderGeometry(0.028, 0.034, 1.4, 6).rotateZ(0.3).translate(0.2, 0.67, 0).rotateY(a))); }
  add(g, 'fio-signo', bare(new CylinderGeometry(0.11, 0.085, 1.15, 12).rotateX(-0.75).translate(0, 1.55, -0.06)), bare(new TorusGeometry(0.12, 0.024, 5, 14).rotateX(Math.PI / 2 - 0.75).translate(0, 1.95, -0.45))); add(g, 'ferro-frio', ball(0, 1.36, 0, 0.09)); return g;
}
/** Banco de pedra, com neve num canto. */
export function stoneBench(): Group { const g = new Group(), k = new Kit(); k.box('friso-frio', -0.75, 0.36, -0.2, 0.75, 0.48, 0.2); for (const s of [-0.52, 0.52]) k.box('pedra-noite', s - 0.1, 0, -0.16, s + 0.1, 0.36, 0.16); drift(k, 0.1, 0.72, 0.48, -0.19, 0.17, 0.1); g.add(...k.build()); return g; }
/** O portão: dois pilares, um arco de ferro com a esfera, e o muro baixo de cada lado. `half` é a metade do vão. */
export function crowGate(half: number, wing: number): Group {
  const g = new Group(), k = new Kit(), Y = 3.1;
  for (const s of [-1, 1]) {
    const x = s * (half + 0.42); k.box('pedra-noite-clara', x - 0.42, 0, -0.42, x + 0.42, Y, 0.42); k.box('friso-frio', x - 0.5, 0, -0.5, x + 0.5, 0.34, 0.5); k.box('friso-frio', x - 0.52, Y, -0.52, x + 0.52, Y + 0.2, 0.52); k.taper('neve-beiral', x, 0, Y + 0.2, 0.5, Y + 0.42, 0.24);
    const a = x + s * 0.42, b = x + s * (0.42 + wing); k.box('pedra-noite', Math.min(a, b), 0, -0.3, Math.max(a, b), 1.05, 0.3); k.box('friso-frio', Math.min(a, b), 1.05, -0.36, Math.max(a, b), 1.2, 0.36); drift(k, Math.min(a, b) + 0.04, Math.max(a, b) - 0.04, 1.2, -0.33, 0.33, 0.13);
    add(g, 'estrela-signo', slab(spark(x, 2.1, 0.24), 0.42, 0.03));
  }
  add(g, 'ferro-frio', bare(new TorusGeometry(half + 0.3, 0.06, 6, 26, Math.PI).translate(0, Y - 0.1, 0)), bare(new TorusGeometry(half - 0.05, 0.035, 5, 26, Math.PI).translate(0, Y - 0.1, 0)), ...Array.from({ length: 7 }, (_, i) => { const a = ((i + 1) / 8) * Math.PI; return ball(Math.cos(a) * (half + 0.12), Y - 0.1 + Math.sin(a) * (half + 0.12), 0, 0.07); }));
  add(g, 'fio-signo', bare(new TorusGeometry(0.34, 0.03, 5, 22).translate(0, Y + half + 0.62, 0)), bare(new TorusGeometry(0.34, 0.03, 5, 22).rotateX(1.2).translate(0, Y + half + 0.62, 0))); add(g, 'estrela-signo', slab(spark(0, Y + half + 0.62, 0.22), -0.015, 0.03));
  g.add(...k.build()); return g;
}
/** O boneco que as crianças fazem para guardar a porta de casa: três bolas, dois gravetos, um cachecol, e a carta que elas desenharam no peito. */
export function snowman(seed: number): Group {
  const g = new Group(), lean = 0.12 * (wild(seed) - 0.5), tall = 0.86 + 0.3 * wild(seed * 3);
  add(g, 'neve-beiral', ball(0, 0.3, 0, 0.38, 0.86), ball(lean * 0.6, 0.78, 0, 0.27, 0.92), ball(lean, 1.16, 0, 0.19));
  add(g, 'pano-noite', bare(new TorusGeometry(0.19, 0.055, 6, 16).rotateX(Math.PI / 2 + 0.12).translate(lean * 0.8, 1.01, 0)), bare(new BoxGeometry(0.09, 0.34, 0.03).rotateZ(0.14).translate(lean * 0.8 + 0.13, 0.86, 0.24)));
  add(g, 'corvo-correio', ball(lean - 0.065, 1.2, 0.17, 0.026), ball(lean + 0.065, 1.2, 0.17, 0.026)); add(g, 'fio-signo', bare(new ConeGeometry(0.03, 0.16, 6).rotateX(Math.PI / 2).translate(lean, 1.14, 0.24)));
  add(g, 'porta-noite', ...[-1, 1].flatMap((s) => [bare(new CylinderGeometry(0.014, 0.02, 0.5, 5).rotateZ(s * (1.05 + 0.3 * wild(seed + s))).translate(s * 0.42, 0.93, 0.02)), bare(new CylinderGeometry(0.008, 0.012, 0.16, 4).rotateZ(s * 0.4).translate(s * 0.6, 1.08, 0.02))]));
  add(g, 'carta', bare(new BoxGeometry(0.17, 0.25, 0.02).rotateX(-0.12).rotateZ(0.12 * (wild(seed * 7) - 0.5)).translate(lean * 0.6, 0.78, 0.262))); add(g, 'estrela-signo', slab(spark(lean * 0.6, 0.78, 0.075), 0.274, 0.014));
  g.scale.setScalar(tall); return g;
}
/** Canteiro de pedra com um pinheirinho podado e neve em volta. */
export function planter(seed: number): Group {
  const g = new Group(), k = new Kit(); k.box('friso-frio', -0.52, 0, -0.52, 0.52, 0.42, 0.52); k.taper('neve-beiral', 0, 0, 0.42, 0.48, 0.54, 0.3);
  for (let i = 0; i < 4; i++) { const r = 0.44 - i * 0.1, y = 0.72 + i * 0.34; add(g, 'folha-noite', bare(new ConeGeometry(r, 0.52, 9).rotateY(seed + i).translate(0, y, 0))); add(g, 'neve-beiral', bare(new ConeGeometry(r * 0.66, 0.2, 9).rotateY(seed + i).translate(0, y + 0.17, 0))); }
  add(g, 'estrela-signo', slab(spark(0, 2.16, 0.12), -0.01, 0.02)); g.add(...k.build()); return g;
}
/** A lanterna de vela que fica do lado de cada porta. */
export function doorLight(): LightSource {
  const object = new Group(), light = new PointLight('#ffb866', 4.6, 5.6, 1.3);
  add(object, 'ferro-frio', bare(new BoxGeometry(0.05, 0.05, 0.34).translate(0, 2.36, 0.17)), bare(new ConeGeometry(0.13, 0.12, 6).translate(0, 2.25, 0.32)), tube(0, 1.93, 0.32, 0.09, 0.06, 0.05, 6)); const glass = add(object, 'vidro-vela', tube(0, 2.08, 0.32, 0.08, 0.08, 0.24, 6));
  light.position.set(0, 1.95, 0.75); object.add(light);
  return { object, light, set(on) { glass.visible = on; light.intensity = on ? 4.6 : 0; }, burn(time) { light.intensity = 4.6 + 0.5 * flutter(time, object.id); } };
}
