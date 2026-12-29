/**
 * Quem vive na neve de Crowford e não é gente: os golens, que são bonecos de neve de trinta invernos atrás, ainda de guarda na porta; os anões, que fecharam a montanha e
 * queimam o que se mexe; e os homúnculos, que são obscuros que alguém tentou trazer de volta. O que é regra está em `src/game/rules.ts`; aqui é só a figura.
 */
import { type BufferGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, type Mesh, Shape, SphereGeometry, TorusGeometry } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { type Sign, STARS } from '../world/crowford';
import { born, broken, loose, pool, scatter, shaken, shard, slab, smooth, turned, v, wild } from './obscuros';
import { bare, type Beast, type Prey, skin } from './quadruped';

export type CrowFoe = 'golem' | 'nevao' | 'malho' | 'foleiro' | 'gemeos' | 'escorpiao' | 'sagitario';
const solid = (color: string, tint: string, more: Partial<AsciiMaterialDef> = {}): AsciiMaterialDef => ({ glyphs: '.:=+oxs8%#', color, ink: [0.08, 0.94], gamma: 1.3, fill: 0.5, body: 0.55, shade: 1, variety: 0.3, contour: 0.9, crease: 0.45, pattern: { kind: 'cells', size: [0.22, 0.18], strength: 0.5, relief: 0.7, tint }, ...more });
export const CROWFOE_MATERIALS: Record<string, AsciiMaterialDef> = {
  'golem-neve': solid('#dfe8f8', '#a9bbdc', { glyphs: " .,'`:~*o", ink: [0.06, 0.7], gamma: 1.6, fill: 0.66, contour: 1.1 }), 'golem-gelo': { glyphs: '.:=+x%', color: '#7fb4ea', core: '#eaf6ff', ink: [0.16, 0.92], fill: 0.5, body: 0.4, variety: 0.2, contour: 0.8, crease: 0.6, glow: 0.18 },
  'golem-tronco': solid('#8a6a58', '#5b4338'), 'golem-porta': solid('#a5524c', '#6e3336', { glyphs: '.:=+xoH#', pattern: { kind: 'stones', size: [0.2, 1.4], strength: 1, relief: 0.9, tint: '#6e3336' } }),
  'golem-olho': { glyphs: 'o08', color: '#ffb052', core: '#fff0c4', ink: [0.7, 1], fill: 0.6, variety: 0, contour: 0, crease: 0, glow: 1.6 },
  'anao-pele': solid('#c98762', '#8f5a42'), 'anao-couro': solid('#6b4a3c', '#46302a'), 'anao-ferro': { glyphs: '.:=+xH#8', color: '#8f96ac', core: '#eef2ff', ink: [0.16, 0.96], fill: 0.44, body: 0.5, shade: 1, variety: 0.15, contour: 0.9, crease: 0.5 },
  // A barba é brasa: escura na raiz, acesa na ponta.
  'anao-barba': { glyphs: '~=+*xs', color: '#f0642c', core: '#ffc65a', ink: [0.25, 1], fill: 0.5, body: 0.5, variety: 0.8, contour: 0.5, crease: 0.5, glow: 0.8, hold: 0.35 },
  'anao-brasa': { glyphs: '*x8&@', color: '#ff7a2e', core: '#ffe6a0', ink: [0.5, 1], fill: 0.6, variety: 1.2, contour: 0, crease: 0, glow: 1.5, hold: 0.25 }, 'anao-pano': solid('#8c3f34', '#5a2826'),
  // O homúnculo: por dentro é o mesmo buraco dos obscuros, mas a beira é azul de estrela.
  homunculo: { glyphs: ' .:+x01', color: '#5f78ea', ink: [0.04, 0.4], gamma: 1.6, body: 0.24, variety: 3, contour: 1.7, crease: 0.8, inner: 1, shade: 0.6, hold: 0.25 },
  'homunculo-fio': { glyphs: '~=+x', color: '#9fb8ff', core: '#ffffff', ink: [0.5, 1], fill: 0.5, variety: 0.4, contour: 0, crease: 0, glow: 1.3, hold: 0.3 }, 'homunculo-estrela': { glyphs: '*+x8', color: '#cfdcff', core: '#ffffff', ink: [0.7, 1], fill: 0.6, variety: 0, contour: 0, crease: 0, glow: 1.9, hold: 0.4 },
  'homunculo-carta': { glyphs: '.:=+x', color: '#f2e6c6', core: '#fffdf0', ink: [0.2, 0.9], fill: 0.8, body: 0.7, variety: 0.1, contour: 0.8, crease: 0, glow: 0.35 },
};

// ------------------------------------------------------------------------------------------------------------------------------ peças comuns
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const rod = (top: number, low: number, h: number, x = 0, y = 0, z = 0, sides = 8) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
const orb = (r: number, x = 0, y = 0, z = 0, tall = 1, deep = 1) => bare(new SphereGeometry(r, 12, 9).scale(1, tall, deep).translate(x, y, z));
/** Neve apertada com a mão: uma bola de lados desiguais. */
const lump = (r: number, seed: number, x = 0, y = 0, z = 0, tall = 0.92) => { const g = bare(new IcosahedronGeometry(1, 2)), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = r * (0.93 + 0.13 * wild(Math.round(a * 2.4) * 3.1 + Math.round(b * 2.4) * 7.3 + Math.round(c * 2.4) * 5.7 + seed)); p.setXYZ(i, a * k + x, b * k * tall + y, c * k + z); } g.computeVertexNormals(); return g; };
const flat = (points: readonly (readonly [number, number])[], deep: number) => { const s = new Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new ExtrudeGeometry(s.closePath(), { depth: deep, bevelEnabled: false }); g.clearGroups(); return bare(g); };
const star = (r: number, x = 0, y = 0, z = 0) => flat(Array.from({ length: 8 }, (_, i): [number, number] => { const a = (i / 8) * Math.PI * 2 + Math.PI / 2, d = i % 2 ? r * 0.36 : r; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }), 0.02).translate(0, 0, z);
/** De 0 a 1 e de volta: sobe entre `a` e `b`, fica, e desce entre `c` e `d`. */
const wave = (t: number, a: number, b: number, c: number, d: number) => smooth(a, b, t) * (1 - smooth(c, d, t));

/** Um corpo de juntas simples: cada parte é um grupo, e a pose de agora persegue a que deveria ser, depressa o bastante para um golpe se ler. */
type Joint = readonly [x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
function jointed<K extends string>(parts: Readonly<Record<K, readonly Mesh[]>>, pose: (f: Prey, clock: number, put: (k: K, ...to: Joint) => void, see: (k: K, on: boolean) => void) => { tilt?: number; lift?: number; squash?: number }, hang: Partial<Record<K, K>> = {}): Beast {
  const root = new Group(), body = new Group(), own = Object.fromEntries((Object.keys(parts) as K[]).map((k) => { const g = new Group(); g.add(...parts[k]); return [k, g]; })) as Record<K, Group>;
  for (const k of Object.keys(parts) as K[]) (hang[k] ? own[hang[k]!] : body).add(own[k]);
  root.add(body);
  let clock = 0;
  const set = (f: Prey, dt: number, now = false) => {
    clock += dt; root.rotation.y = f.heading;
    const k = now ? 1 : 1 - Math.exp(-dt * (f.state === 'golpe' || f.state === 'ferido' ? 26 : 13)), near = (a: number, b: number) => a + (b - a) * k;
    const { tilt = 0, lift = 0, squash = 1 } = pose(f, clock, (n, x, y, z, rx = 0, ry = 0, rz = 0) => { const { position: p, rotation: r } = own[n]; p.set(near(p.x, x), near(p.y, y), near(p.z, z)); r.set(near(r.x, rx), near(r.y, ry), near(r.z, rz)); }, (n, on) => { own[n].visible = on; });
    const up = f.state === 'nasce' ? smooth(0, 0.7, f.t) : f.state === 'morto' ? 1 - smooth(0.35, 0.95, f.t) : 1, down = f.state === 'derrubado' || f.state === 'morto' ? smooth(0, 0.22, f.t) * (f.state === 'morto' ? 1 : 1 - smooth(f.down - 0.3, f.down, f.t)) : 0;
    body.rotation.x = near(body.rotation.x, tilt - 1.35 * down + (f.state === 'ferido' ? -0.22 : f.state === 'ar' ? -0.7 : 0)); body.position.y = near(body.position.y, lift); body.scale.set(1 / Math.sqrt(squash), Math.max(0.02, up * squash), 1 / Math.sqrt(squash));
  };
  return { root, update: (f, dt) => set(f, dt), reset(f) { clock = wild(f.side * 3 + f.x) * 9; set(f, 0, true); } };
}
const walking = (f: Prey) => f.state === 'anda' || f.state === 'retorna', shy = (f: Prey) => (f.state === 'aparado' ? 1 : 0);

// --------------------------------------------------------------------------------------------------------------------------------- os golens

/** O Guarda-porta: neve de trinta invernos, braços de tronco, e a porta que ele não larga. */
function golem(): Beast {
  const ice = (n: number, seed: number, r: number, y: number) => Array.from({ length: n }, (_, i) => { const a = 6.28 * wild(i * 3 + seed); return bare(new ConeGeometry(0.06 + 0.05 * wild(i + seed), 0.34 + 0.3 * wild(i * 5 + seed), 5).rotateX(Math.PI).translate(Math.cos(a) * r, y - 0.1 * wild(i), Math.sin(a) * r)); });
  return jointed({
    base: [skin([lump(0.86, 1, 0, 0.62, 0, 0.8), lump(0.4, 4, 0.52, 0.28, 0.24, 0.7), lump(0.42, 7, -0.5, 0.28, 0.2, 0.7)], 'golem-neve'), skin(ice(7, 2, 0.74, 0.36), 'golem-gelo')],
    chest: [skin([lump(0.76, 11, 0, 0, 0, 0.86), lump(0.36, 13, 0.62, 0.3, 0), lump(0.36, 17, -0.62, 0.3, 0)], 'golem-neve'), skin(ice(8, 9, 0.66, -0.28), 'golem-gelo'), skin([box(0.34, 0.48, 0.03, 0, -0.04, 0.73)], 'homunculo-carta'), skin([star(0.13, 0, -0.04, 0.75)], 'golem-olho'), skin([bare(new TorusGeometry(0.42, 0.11, 7, 18).rotateX(Math.PI / 2 - 0.12).translate(0, 0.56, 0.04)), box(0.17, 0.72, 0.05, 0.3, 0.2, 0.6)], 'anao-pano')],
    head: [skin([lump(0.36, 23, 0, 0, 0, 0.88)], 'golem-neve'), skin([orb(0.052, 0.13, 0.05, 0.31), orb(0.052, -0.13, 0.05, 0.31)], 'golem-olho'), skin([rod(0.02, 0.05, 0.34, 0, 0, 0, 6).rotateX(Math.PI / 2).translate(0, -0.05, 0.46)], 'golem-tronco'), skin([rod(0.21, 0.25, 0.3, 0.03, 0.42, -0.02, 10), rod(0.36, 0.36, 0.04, 0.03, 0.28, -0.02, 12)], 'anao-ferro')],
    right: [skin([rod(0.09, 0.12, 0.8, 0, -0.4, 0, 7), turned(rod(0.03, 0.045, 0.4, 0, 0.2, 0, 5), 0, 0, 0.8, v(-0.06, -0.3, 0))], 'golem-tronco'), skin([lump(0.27, 31, 0, -0.92, 0.02)], 'golem-neve'), skin([0.5, 1.4, 2.3, 3.3].map((a) => turned(bare(new ConeGeometry(0.05, 0.3, 5)), Math.PI, 0, 0, v(Math.cos(a) * 0.17, -1.12, Math.sin(a) * 0.17))), 'golem-gelo')],
    left: [skin([rod(0.09, 0.12, 0.8, 0, -0.4, 0, 7), turned(rod(0.03, 0.045, 0.36, 0, 0.18, 0, 5), 0, 0, -0.8, v(0.06, -0.34, 0))], 'golem-tronco'), skin([lump(0.25, 37, 0, -0.88, 0.02)], 'golem-neve')],
    // A porta: três tábuas, ferragem, o batente quebrado, e neve no alto.
    door: [skin([box(1.18, 1.96, 0.12), bare(new CylinderGeometry(0.59, 0.59, 0.12, 18, 1, false, 0, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2 - Math.PI / 2).translate(0, 0.98, 0))], 'golem-porta'), skin([box(1.02, 0.08, 0.16, 0, 0.62), box(1.02, 0.08, 0.16, 0, -0.62), bare(new TorusGeometry(0.1, 0.025, 5, 12).translate(0.36, 0, 0.1))], 'anao-ferro'), skin([box(0.12, 2.3, 0.2, -0.66, 0.06), turned(box(0.12, 0.9, 0.2, 0, 0.45), 0, 0, -0.1, v(0.66, -0.98, 0))], 'golem-tronco'), skin([lump(0.26, 41, -0.3, 1.5, 0, 0.4), lump(0.2, 43, 0.12, 1.6, 0, 0.4)], 'golem-neve')],
  }, (f, clock, put, see) => {
    const hit = f.state === 'golpe', t = f.t, bash = hit && !f.blow, rush = hit && f.blow === 1, slam = hit && f.blow === 2, bareOf = (f as Prey & { bare?: boolean }).bare ?? false, w = walking(f) ? Math.sin(clock * 5) : 0, open = shy(f), idle = Math.sin(clock * 1.2);
    const wind = bash ? wave(t, 0.1, 0.55, 0.7, 0.8) : 0, swing = bash ? wave(t, 0.7, 0.86, 1.15, 1.6) : 0, brace = rush ? wave(t, 0.1, 0.6, 1.7, 2.3) : 0, high = slam ? wave(t, 0.15, 0.85, 1.04, 1.12) : 0, low = slam ? wave(t, 1.04, 1.14, 1.7, 2.2) : 0;
    put('base', 0, 0, 0, 0, 0.1 * w, 0.05 * w); put('chest', 0.05 * w, 1.62 - 0.2 * low - 0.14 * open, 0.06 + 0.16 * brace + 0.12 * low - 0.1 * high, 0.12 * idle * 0.2 + 0.34 * brace + 0.5 * low - 0.3 * high + 0.4 * open, -0.5 * wind + 0.6 * swing, 0.04 * w);
    put('head', 0.03 * w, 2.42 - 0.34 * low - 0.3 * open, 0.12 + 0.3 * brace + 0.44 * low - 0.16 * high + 0.3 * open, 0.2 * brace + 0.4 * low + 0.5 * open, 0.14 * Math.sin(clock * 0.7), 0);
    see('door', !bareOf);
    const free = bareOf ? 1 : 0;
    put('right', -0.72, 1.98 - 0.2 * low, 0.06, -0.24 + 0.3 * w + 1 * wind * 0 - 2.6 * high - 1.1 * low - (free ? 2.2 * wind + 0.9 * swing : 0) - 0.5 * brace, 0, -0.34 - 0.3 * open);
    put('left', 0.72, 1.98 - 0.2 * low, 0.1, bareOf ? -0.2 - 0.3 * w - 2.4 * high - 1.1 * low : -0.95 + 0.4 * wind - 0.5 * swing - 1.6 * high - 0.2 * brace, 0, 0.3 + 0.3 * open);
    put('door', 0.3 - 0.75 * wind * 0.4 + 0.1 * swing, 1.2 + 1.5 * high - 1.02 * low + 0.03 * w, 0.95 - 0.5 * wind + 0.75 * swing + 0.2 * brace - 0.6 * high + 0.95 * low, 0.04 - 0.5 * high + 1.45 * low + 0.2 * brace, 0.16 - 1.1 * wind + 1 * swing, 0.03 * w);
    return { tilt: 0.12 * brace };
  });
}
/** O Boneco torto: três bolas mal equilibradas, que andam aos pulos e se jogam de barriga. */
function crooked(): Beast {
  return jointed({
    low: [skin([lump(0.46, 3, 0, 0.38, 0, 0.84)], 'golem-neve')], mid: [skin([lump(0.34, 5)], 'golem-neve'), skin([orb(0.035, 0, 0.08, 0.32), orb(0.035, 0.02, -0.08, 0.32)], 'golem-olho'), skin([box(0.2, 0.28, 0.02, -0.02, 0, 0.335)], 'homunculo-carta'), skin([bare(new TorusGeometry(0.23, 0.07, 6, 16).rotateX(Math.PI / 2).translate(0, 0.27, 0)), box(0.1, 0.4, 0.04, -0.2, 0.08, 0.24)], 'anao-pano')],
    head: [skin([lump(0.25, 9)], 'golem-neve'), skin([orb(0.045, 0.09, 0.05, 0.21), orb(0.045, -0.09, 0.05, 0.21)], 'golem-olho'), skin([bare(new ConeGeometry(0.045, 0.3, 6).rotateX(Math.PI / 2).translate(0, -0.03, 0.34))], 'anao-barba'), skin(Array.from({ length: 5 }, (_, i) => bare(new ConeGeometry(0.025, 0.09, 4).rotateX(Math.PI).translate(-0.1 + i * 0.05, -0.14, 0.21))), 'golem-gelo')],
    right: [skin([rod(0.022, 0.035, 0.72, 0, 0.36, 0, 5), turned(rod(0.012, 0.018, 0.24, 0, 0.12, 0, 4), 0, 0, 0.6, v(0, 0.56, 0)), turned(rod(0.012, 0.018, 0.22, 0, 0.11, 0, 4), 0, 0, -0.6, v(0, 0.6, 0))], 'golem-tronco')], left: [skin([rod(0.022, 0.035, 0.68, 0, 0.34, 0, 5), turned(rod(0.012, 0.018, 0.22, 0, 0.11, 0, 4), 0, 0, 0.6, v(0, 0.5, 0)), turned(rod(0.012, 0.018, 0.24, 0, 0.12, 0, 4), 0, 0, -0.5, v(0, 0.56, 0))], 'golem-tronco')],
  }, (f, clock, put) => {
    const hit = f.state === 'golpe', swipe = hit && !f.blow, flop = hit && f.blow === 1, t = f.t, hop = walking(f) ? Math.abs(Math.sin(clock * 7)) : 0, open = shy(f), wind = swipe ? wave(t, 0.05, 0.36, 0.42, 0.5) : 0, cut = swipe ? wave(t, 0.42, 0.54, 0.8, 1.05) : 0, crouch = flop ? wave(t, 0.05, 0.4, 0.46, 0.56) : 0, fly = flop ? wave(t, 0.5, 0.7, 0.9, 0.97) : 0, splat = flop ? wave(t, 0.94, 0.99, 1.45, 1.85) : 0;
    const sway = 0.09 * Math.sin(clock * 2.3) + 0.14 * open;
    put('low', 0, 0, 0); put('mid', sway * 0.6, 0.92 - 0.16 * splat, 0.02 + 0.12 * cut, 0.3 * cut - 0.3 * wind, -0.7 * wind + 0.9 * cut); put('head', sway, 1.4 - 0.34 * splat - 0.1 * open, 0.04 + 0.2 * cut + 0.12 * splat, 0.2 * open, 0.4 * Math.sin(clock * 1.1), 0.24 * Math.sin(clock * 1.7) + 0.4 * open);
    for (const [n, s] of [['right', -1], ['left', 1]] as const) put(n, s * 0.26 + sway * 0.6, 1 - 0.16 * splat, 0.06, 0.3 * wind + 1.5 * cut * (s < 0 ? 1 : 0.4) + 0.9 * fly, 0, -s * (1.15 + 0.25 * Math.sin(clock * 7 + s) * (walking(f) ? 1 : 0.2) - 0.8 * wind * (s < 0 ? 1 : 0) + 0.3 * splat));
    return { lift: 0.16 * hop + 0.5 * fly, tilt: 0.2 * hop * 0.4 + 0.95 * fly + 0.4 * splat, squash: 1 + 0.12 * hop - 0.26 * crouch - 0.5 * splat + 0.12 * fly };
  });
}

// ---------------------------------------------------------------------------------------------------------------------------------- os anões

/** Um anão: metade da altura do ceifeiro e o dobro da largura. A barba é de brasa, e o elmo tem uma vela. `kind` diz o que traz nas mãos. */
function dwarf(kind: 'malho' | 'foleiro'): Beast {
  const smith = kind === 'malho', beard = Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.24; return turned(bare(new ConeGeometry(0.075, 0.5 - 0.035 * Math.abs(i - 4), 5)), Math.PI - 0.24, 0, a * 0.5, v(Math.sin(a) * 0.2, -0.3 + 0.03 * Math.abs(i - 4), 0.15 + 0.05 * Math.cos(a))); });
  const leg = (): Mesh[] => [skin([rod(0.13, 0.12, 0.3, 0, -0.13, 0)], 'anao-couro'), skin([box(0.22, 0.16, 0.36, 0, -0.31, 0.06), box(0.24, 0.05, 0.1, 0, -0.24, 0.2)], 'anao-ferro')];
  const arm = (): Mesh[] => [skin([orb(0.15, 0, 0, 0, 0.9), rod(0.1, 0.085, 0.3, 0, -0.18, 0)], smith ? 'anao-ferro' : 'anao-pano'), skin([rod(0.085, 0.095, 0.24, 0, -0.42, 0), orb(0.1, 0, -0.56, 0)], 'anao-pele')];
  const tool: Mesh[] = smith
    ? [skin([rod(0.035, 0.04, 1.35, 0, 0, 0, 7)], 'golem-tronco'), skin([box(0.62, 0.34, 0.34, 0, 0.66, 0), box(0.12, 0.42, 0.42, 0.26, 0.66, 0), box(0.12, 0.42, 0.42, -0.26, 0.66, 0)], 'anao-ferro'), skin([box(0.04, 0.3, 0.3, 0.335, 0.66, 0), box(0.04, 0.3, 0.3, -0.335, 0.66, 0), box(0.2, 0.36, 0.05, 0, 0.66, 0.16)], 'anao-brasa')]
    : [skin([flat([[-0.3, -0.36], [0.3, -0.36], [0.24, 0.24], [0.07, 0.46], [-0.07, 0.46], [-0.24, 0.24]], 0.06).translate(0, 0, 0.17), flat([[-0.3, -0.36], [0.3, -0.36], [0.24, 0.24], [0.07, 0.46], [-0.07, 0.46], [-0.24, 0.24]], 0.06).translate(0, 0, -0.23), rod(0.03, 0.03, 0.3, 0.14, -0.5, 0.2), rod(0.03, 0.03, 0.3, 0.14, -0.5, -0.2)], 'golem-tronco'), skin([flat([[-0.26, -0.34], [0.26, -0.34], [0.2, 0.22], [0.05, 0.42], [-0.05, 0.42], [-0.2, 0.22]], 0.34).translate(0, 0, -0.17)], 'anao-couro'), skin([rod(0.05, 0.09, 0.42, 0, 0.64, 0), rod(0.1, 0.06, 0.1, 0, 0.86, 0)], 'anao-ferro'), skin([orb(0.07, 0, 0.9, 0)], 'anao-brasa')];
  return jointed({
    hips: [skin([orb(0.3, 0, 0.02, 0, 0.62, 0.86)], 'anao-couro'), skin([bare(new TorusGeometry(0.3, 0.05, 6, 18).rotateX(Math.PI / 2).scale(1, 1, 0.88).translate(0, 0.12, 0)), box(0.16, 0.13, 0.05, 0, 0.12, 0.28)], 'anao-ferro')], legR: leg(), legL: leg(),
    chest: [skin([orb(0.36, 0, 0.1, 0, 0.9, 0.84)], smith ? 'anao-ferro' : 'anao-pano'), skin([box(0.44, 0.66, 0.05, 0, -0.1, 0.29)], 'anao-couro'), ...(smith ? [] : [skin([rod(0.16, 0.16, 0.5, 0, 0.12, -0.36, 10), rod(0.05, 0.05, 0.16, 0, 0.44, -0.36)], 'anao-ferro'), skin([rod(0.166, 0.166, 0.05, 0, 0.2, -0.36, 10), rod(0.166, 0.166, 0.05, 0, 0, -0.36, 10)], 'anao-brasa')])],
    head: [skin([orb(0.2, 0, 0, 0.02, 1.04)], 'anao-pele'), skin([orb(0.06, 0, -0.01, 0.23, 0.9)], 'anao-pele'), skin(beard, 'anao-barba'), skin([bare(new SphereGeometry(0.235, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.03, 0)), bare(new TorusGeometry(0.235, 0.034, 5, 18).rotateX(Math.PI / 2).translate(0, 0.045, 0)), box(0.05, 0.2, 0.05, 0, 0.0, 0.225), ...(smith ? [-1, 1].map((s) => turned(bare(new ConeGeometry(0.05, 0.28, 6)), 0, 0, -s * 1, v(s * 0.27, 0.17, 0))) : [])], 'anao-ferro'), skin([rod(0.032, 0.04, 0.12, 0, 0.32, 0.02, 7), bare(new ConeGeometry(0.035, 0.13, 6).translate(0, 0.45, 0.02))], 'anao-brasa'), skin([orb(0.03, 0.085, 0.02, 0.19), orb(0.03, -0.085, 0.02, 0.19)], 'golem-olho')],
    armR: arm(), armL: arm(), tool,
  }, (f, clock, put) => {
    const hit = f.state === 'golpe', t = f.t, n = hit ? f.blow ?? 0 : -1, w = walking(f) ? Math.sin(clock * 9) : 0, open = shy(f), breath = Math.sin(clock * 2);
    // O malho: por cima do ombro, para o alto, e em volta do corpo. O fole: no quadril, apontado, apertando; e para o céu, cuspindo brasa.
    const wind = n === 0 ? wave(t, 0.06, 0.44, 0.54, 0.62) : 0, cut = n === 0 ? wave(t, 0.54, 0.68, 0.95, 1.25) : 0, high = n === 1 && smith ? wave(t, 0.1, 0.8, 0.94, 1.02) : 0, low = n === 1 && smith ? wave(t, 0.94, 1.04, 1.5, 1.95) : 0, spin = n === 2 && smith ? smooth(0.55, 1.05, t) * (1 - smooth(1.4, 1.65, t)) : 0, coil = n === 2 && smith ? wave(t, 0.05, 0.5, 0.56, 0.66) : 0;
    const aim = n === 1 && !smith ? wave(t, 0.1, 0.6, 2.2, 2.7) : 0, pump = aim * (0.5 + 0.5 * Math.sin(clock * 15)), sky = n === 2 && !smith ? wave(t, 0.1, 0.6, 1.1, 1.6) : 0, turn = -0.8 * wind + 0.9 * cut - 0.9 * coil + spin * 6.28;
    const hipY = 0.46 + 0.025 * Math.abs(w) - 0.1 * low - 0.06 * coil - 0.06 * open;
    put('hips', 0, hipY, 0, 0, 0.3 * turn, 0.06 * w); put('legR', -0.17, 0.42, 0, 0.7 * w - 0.3 * low); put('legL', 0.17, 0.42, 0, -0.7 * w + 0.3 * low);
    put('chest', 0, hipY + 0.34, 0.02 + 0.08 * cut + 0.12 * low, 0.1 + 0.03 * breath + 0.3 * cut + 0.6 * low - 0.35 * high - 0.35 * sky + 0.4 * open, turn, 0.05 * w);
    put('head', 0, hipY + 0.78 - 0.1 * low - 0.08 * open, 0.08 + 0.12 * cut + 0.26 * low - 0.1 * high, 0.1 * breath * 0.3 + 0.2 * low - 0.3 * high - 0.5 * sky + 0.4 * open, 0.4 * turn * (spin ? 1 : 0.6));
    const sway = Math.sin(turn), face = Math.cos(turn), hand = (x: number, y: number, z: number): [number, number, number] => [x * face + z * sway, y, z * face - x * sway];
    if (smith) {
      const y = hipY + 0.38 + 0.55 * high - 0.42 * low - 0.12 * cut + 0.12 * wind - 0.1 * coil, z = 0.4 - 0.28 * high + 0.4 * low + 0.32 * cut - 0.2 * wind + 0.2 * spin, x = -0.06 - 0.24 * wind + 0.12 * cut;
      put('armR', ...hand(-0.4, hipY + 0.6, 0.02), -0.9 - 1.9 * high + 0.1 * low - 0.5 * cut, turn, 0.3); put('armL', ...hand(0.4, hipY + 0.6, 0.02), -1 - 1.8 * high + 0.1 * low - 0.4 * cut, turn, -0.35);
      put('tool', ...hand(x, y, z), 0.35 - 1 * high + 1.55 * low + 1.25 * cut - 0.5 * wind + 1.3 * spin + 0.8 * coil, turn, 0.55 + 0.5 * wind - 0.5 * cut - 0.5 * high - 0.5 * low - 0.5 * spin);
    } else {
      put('armR', ...hand(-0.38, hipY + 0.56, 0.02), -0.8 - 0.4 * aim - 0.9 * sky - 0.7 * wind + 0.2 * pump, turn, 0.2 + 0.24 * pump); put('armL', ...hand(0.38, hipY + 0.56, 0.02), -0.8 - 0.4 * aim - 0.9 * sky - 0.5 * cut + 0.2 * pump, turn, -0.2 - 0.24 * pump);
      put('tool', ...hand(0, hipY + 0.2 + 0.18 * aim + 0.34 * sky + 0.3 * wind, 0.46 + 0.08 * aim + 0.3 * cut), 0.7 + 0.85 * aim - 0.55 * sky + 0.6 * cut - 0.7 * wind, turn, 0.07 * pump);
    }
    return {};
  });
}

// ------------------------------------------------------------------------------------------------------------------------------ os homúnculos
const dark = (...g: BufferGeometry[]) => skin(g, 'homunculo'), node = (...g: BufferGeometry[]) => skin(g, 'homunculo-estrela'), thread = (...g: BufferGeometry[]) => skin(g, 'homunculo-fio');
/** A carta pregada onde devia haver um rosto, com o signo desenhado. */
function face(sign: Sign, size = 0.17): { meshes: Mesh[]; ghost: BufferGeometry } {
  const { at, lines } = STARS[sign], w = size, h = size * 1.55, k = w * 0.78, dots = at.map(([a, b]) => orb(0.018, a * k, -b * k * 1.15, 0.022)), bars = lines.map(([a, b]) => { const [ax, ay] = [at[a]![0] * k, -at[a]![1] * k * 1.15], [bx, by] = [at[b]![0] * k, -at[b]![1] * k * 1.15], l = Math.hypot(bx - ax, by - ay); return box(l, 0.012, 0.01).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, 0.02); });
  return { meshes: [skin([box(w * 2, h * 2, 0.02)], 'homunculo-carta'), skin([...dots, ...bars], 'homunculo')], ghost: box(w * 2, h * 2, 0.03) };
}
/** Um osso feito de céu: uma estrela em cada ponta, e o fio entre elas. */
const bone = (long: number, r = 0.05) => [node(orb(r, 0, 0, 0), orb(r * 0.8, 0, long, 0)), thread(rod(0.016, 0.016, long, 0, long / 2, 0, 5))];

/** Os Gêmeos: dois corpos magros no mesmo lugar, presos pelas costelas. Um anda, o outro chega atrasado; e quando falham, trocam. */
const twins = (): Beast => { const card = face('gemeos', 0.15); return broken([
  [[skin([pool(0.55, 0.4, 3)], 'homunculo')], slab(0.5, 0.4, 0.05, 3)],
  ...[0, 1].flatMap((n): (readonly [Mesh[], BufferGeometry])[] => { const s = n ? 1 : -1, q = n * 20; return [
    [[dark(shard(0.98, 0.1, 0.09, 3 + q, 0.3)), ...bone(0.92, 0.045)], shard(0.98, 0.11, 0.1, 3 + q, 0.3)],
    [[dark(slab(0.2, 0.15, 0.24, 5 + q), slab(0.25, 0.16, 0.28, 7 + q).translate(0, 0.3, 0)), node(orb(0.06, 0, 0.16, 0.13), orb(0.045, s * 0.14, 0.36, 0.1))], slab(0.26, 0.17, 0.5, 7 + q)],
    [[dark(shard(0.34, 0.13, 0.12, 9 + q, 0.4)), ...(n ? face('gemeos', 0.13).meshes : card.meshes).map((m) => { m.position.set(0, 0.17, 0.13); return m; })], shard(0.36, 0.14, 0.12, 9 + q, 0.4)],
    [[dark(turned(shard(0.6, 0.07, 0.06, 11 + q, 0.4), Math.PI, 0, 0), turned(shard(0.72, 0.07, 0.03, 13 + q, 0.08), Math.PI, 0, 0, v(0, -0.58, 0.02))), node(orb(0.045), orb(0.045, 0, -0.58, 0)), thread(rod(0.014, 0.014, 0.56, 0, -0.29, 0.03, 5), rod(0.012, 0.004, 0.7, 0, -0.94, 0.04, 5))], turned(shard(1.25, 0.08, 0.05, 15 + q, 0.1), Math.PI, 0, 0)],
  ]; }),
], (f, clock, p) => {
  const hit = f.state === 'golpe', t = f.t, blink = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), k = loose(f), limp = f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : 0, gone = blink ? wave(t, 0.06, 0.26, 0.38, 0.48) : 0, from = blink ? 0.74 : 0.42, wind = hit && !cast ? wave(t, blink ? 0.4 : 0.04, from - 0.1, from, from + 0.08) : 0, cut = hit && !cast ? wave(t, from - 0.02, from + 0.08, from + 0.3, from + 0.6) : 0, raise = cast ? wave(t, 0.08, 0.5, 0.75, 1.3) : 0, step = walking(f) ? clock * 9 : 0;
  p[0]!.at.y = 0.04; p[0]!.size.set(up, 1, up);
  for (const n of [0, 1]) {
    // O segundo é a pose do primeiro com um instante de atraso, e do outro lado.
    const s = n ? 1 : -1, o = 1 + n * 4, late = n ? 0.6 : 1, wide = 0.2 + 0.24 * raise + 0.1 * Math.sin(clock * 1.7) - 0.16 * gone, walk = step ? Math.sin(step + n * Math.PI) : 0, bob = 0.03 * Math.sin(clock * 2.3 + n * 2), y = (h: number) => h * up * (1 - 0.5 * limp) + bob;
    p[o]!.at.set(s * wide, 0, 0.18 * walk); p[o]!.turn.set(-0.3 * walk, 0, -s * 0.05); p[o]!.size.y = up * (1 - 0.5 * limp);
    p[o + 1]!.at.set(s * wide * 0.8, y(1.02), 0.1 * cut * late); p[o + 1]!.turn.set(0.12 + 0.4 * cut * late, s * (0.3 + 0.5 * wind) - 0.7 * cut * late * s, s * 0.06);
    p[o + 2]!.at.set(s * wide * 0.95, y(1.66), 0.08 + 0.24 * cut * late); p[o + 2]!.turn.set(0.1 + 0.3 * cut - 0.4 * raise, s * 0.2, s * (0.1 + 0.12 * Math.sin(clock * 1.3)));
    p[o + 3]!.at.set(s * (wide + 0.2), y(1.56), 0.04); p[o + 3]!.turn.set(-2.3 * wind * late - 1.2 * cut * late - 2.7 * raise, 0, s * (0.18 + 0.3 * wind) - s * 0.8 * cut * late);
  }
  const thin = 1 - 0.96 * gone; for (const q of p) { q.at.x *= thin; q.size.x *= thin; q.size.y *= Math.max(0.02, up); }
  p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), blink && t < 0.5 ? 0.95 : 0, 0.45 * raise, 0.3 * wind);
}); };

/** O Escorpião: baixo, seis pernas de fio, as duas pinças e a cauda, que é a própria constelação dobrada por cima dele. */
const TAIL = 7, scorpion = (): Beast => { const card = face('escorpiao', 0.17); return broken([
  [[skin([pool(0.8, 0.7, 5)], 'homunculo')], slab(0.7, 0.6, 0.05, 5)],
  [[dark(slab(0.44, 0.5, 0.24, 7), slab(0.34, 0.36, 0.2, 9).translate(0, 0.14, -0.28)), node(orb(0.07, 0.2, 0.16, 0.1), orb(0.06, -0.22, 0.16, -0.06), orb(0.06, 0, 0.24, -0.3)), thread(rod(0.014, 0.014, 0.46, 0, 0, 0, 5).rotateZ(Math.PI / 2 - 0.02).translate(0, 0.17, 0.02))], slab(0.46, 0.52, 0.3, 7)],
  [[dark(shard(0.3, 0.2, 0.16, 11, 0.5).rotateX(1.2)), ...card.meshes.map((m) => { m.position.set(0, 0.1, 0.26); m.rotation.x = -0.35; return m; })], card.ghost],
  ...[-1, 1].map((s): readonly [Mesh[], BufferGeometry] => [[dark(turned(shard(0.5, 0.09, 0.08, 13 + s, 0.4), Math.PI / 2, 0, 0), turned(shard(0.46, 0.13, 0.05, 17 + s, 0.1), Math.PI / 2 - 0.1, -s * 0.34, 0, v(s * 0.06, 0, 0.48)), turned(shard(0.38, 0.09, 0.05, 19 + s, 0.1), Math.PI / 2 - 0.1, s * 0.4, 0, v(-s * 0.08, 0, 0.48))), node(orb(0.055), orb(0.06, 0, 0, 0.48)), thread(rod(0.014, 0.014, 0.46, 0, 0, 0, 5).rotateX(Math.PI / 2).translate(0, 0.03, 0.24))], turned(shard(0.95, 0.14, 0.09, 13 + s, 0.2), Math.PI / 2, 0, 0)]),
  ...Array.from({ length: 6 }, (_, i): readonly [Mesh[], BufferGeometry] => [[thread(turned(rod(0.016, 0.02, 0.52, 0, 0.26, 0, 5), 0, 0, -0.9), turned(rod(0.004, 0.018, 0.56, 0, -0.28, 0, 5), 0, 0, 0.42, v(0.41, 0.32, 0))), node(orb(0.045, 0.41, 0.32, 0)), dark(turned(shard(0.4, 0.05, 0.04, 23 + i, 0.2), 0, 0, -0.9))], turned(shard(0.6, 0.06, 0.05, 23 + i, 0.2), 0, 0, -0.9)]),
  ...Array.from({ length: TAIL }, (_, i): readonly [Mesh[], BufferGeometry] => { const r = 0.15 - 0.011 * i; return i < TAIL - 1 ? [[dark(shard(0.34, r, r, 31 + i, 0.5)), node(orb(0.055 + 0.01 * (i % 2)))], shard(0.36, r * 1.1, r, 31 + i, 0.5)] : [[node(star(0.17, 0, 0.1, 0), orb(0.07)), dark(shard(0.5, 0.09, 0.07, 47, 0.05))], shard(0.5, 0.1, 0.08, 47, 0.05)]; }),
], (f, clock, p) => {
  const hit = f.state === 'golpe', t = f.t, claw = hit && !f.blow, sting = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), k = loose(f), limp = f.state === 'aparado' ? 0.6 : f.state === 'derrubado' ? 1 : 0, wind = claw ? wave(t, 0.05, 0.42, 0.5, 0.58) : 0, snap = claw ? wave(t, 0.48, 0.62, 0.85, 1.2) : 0, coil = sting ? wave(t, 0.08, 0.7, 0.84, 0.9) : 0, stab = sting ? wave(t, 0.84, 0.92, 1.2, 1.6) : 0, raise = cast ? wave(t, 0.1, 0.6, 0.85, 1.5) : 0, high = 0.5 * (1 - 0.6 * limp) + 0.03 * Math.sin(clock * 2.2) - 0.08 * snap;
  p[0]!.at.y = 0.04; p[0]!.size.set(up, 1, up); p[1]!.at.set(0, high, -0.06 + 0.2 * snap); p[1]!.turn.set(0.08 - 0.24 * raise, 0, 0); p[2]!.at.set(0, high + 0.06, 0.4 + 0.22 * snap); p[2]!.turn.set(-0.3 * raise, 0.16 * Math.sin(clock * 1.1), 0);
  for (const [i, s] of [[3, -1], [4, 1]] as const) { p[i]!.at.set(s * (0.4 + 0.2 * wind), high + 0.03 + 0.3 * raise, 0.34 - 0.2 * wind + 0.5 * snap); p[i]!.turn.set(-0.3 * raise - 0.14, s * (0.45 + 0.6 * wind - 0.75 * snap), 0); }
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, q = p[5 + i]!, row = i % 3, go = walking(f) ? Math.sin(clock * 13 + row * 2.1 + (s > 0 ? 0 : Math.PI)) : 0; q.at.set(s * 0.28, high + 0.02 + 0.06 * Math.max(0, go), 0.24 - row * 0.3); q.turn.set(0, (s > 0 ? 0 : Math.PI) + s * (0.45 - row * 0.45) + 0.24 * go, -0.4 * limp * s); }
  // A cauda: cada nó parte do anterior. Enrola para trás antes de descer, e cai por cima da cabeça.
  let x = 0, y = high + 0.12, z = -0.5, a = -1.9 + 0.35 * limp - 0.3 * coil;
  for (let i = 0; i < TAIL; i++) { const q = p[11 + i]!, long = i === TAIL - 1 ? 0.3 : 0.33, bend = 0.44 + 0.06 * Math.sin(clock * 1.6 + i) + 0.1 * coil - (stab ? 0.18 * stab * (i < 3 ? 1 : -0.35) : 0) - 0.12 * raise - 0.3 * limp; q.at.set(x, y, z); q.turn.set(a, 0, 0.05 * Math.sin(clock * 1.9 + i * 0.8)); y += Math.cos(a) * long * up; z += Math.sin(a) * long * up + (stab ? 0.16 * stab : 0); x += 0.02 * Math.sin(clock * 1.9 + i); a += bend; }
  for (const q of p) q.size.y *= Math.max(0.02, up); p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), 0.5 * raise, 0.4 * coil);
}); };

/** O Sagitário: comprido, de pé em quatro pernas de fio, e o arco é um pedaço de céu esticado entre as mãos. */
const archer = (): Beast => { const card = face('sagitario', 0.15); return broken([
  [[skin([pool(0.6, 0.72, 7)], 'homunculo')], slab(0.5, 0.6, 0.05, 7)],
  ...Array.from({ length: 4 }, (_, i): readonly [Mesh[], BufferGeometry] => [[dark(shard(0.98, 0.075, 0.07, 3 + i, 0.2)), ...bone(0.94, 0.04)], shard(1, 0.08, 0.08, 3 + i, 0.2)]),
  [[dark(slab(0.24, 0.5, 0.26, 11), slab(0.18, 0.22, 0.2, 13).translate(0, 0.02, -0.42)), node(orb(0.06, 0.12, 0.13, 0.2), orb(0.06, -0.1, 0.13, -0.16), orb(0.05, 0, 0.1, -0.5)), thread(rod(0.014, 0.014, 0.44, 0, 0, 0, 5).rotateX(Math.PI / 2 - 0.02).rotateY(-0.5).translate(0, 0.14, 0.02))], slab(0.26, 0.54, 0.3, 11)],
  [[dark(slab(0.2, 0.15, 0.26, 15), slab(0.28, 0.17, 0.3, 17).translate(0, 0.32, 0)), node(orb(0.06, 0, 0.1, 0.13), orb(0.05, 0.17, 0.42, 0.06), orb(0.05, -0.17, 0.42, 0.06)), thread(rod(0.012, 0.012, 0.34, 0, 0, 0, 5).rotateZ(Math.PI / 2).translate(0, 0.42, 0.08))], slab(0.3, 0.18, 0.56, 17)],
  [[dark(shard(0.4, 0.13, 0.12, 21, 0.4)), ...card.meshes.map((m) => { m.position.set(0, 0.19, 0.14); return m; })], card.ghost],
  // A mão do arco, com ele; e a que puxa.
  [[dark(turned(shard(0.66, 0.07, 0.06, 25, 0.4), Math.PI / 2, 0, 0)), node(orb(0.045), orb(0.05, 0, 0, 0.64), ...[-0.72, -0.4, 0.4, 0.72].map((y) => orb(0.045, 0, y, 0.64 - 0.62 * (y * y)))), thread(...[[-0.72, -0.4], [-0.4, 0], [0, 0.4], [0.4, 0.72]].map(([a, b]) => { const za = 0.64 - 0.62 * a! * a!, zb = 0.64 - 0.62 * b! * b!, l = Math.hypot(b! - a!, zb - za); return rod(0.022, 0.022, l, 0, 0, 0, 5).rotateX(Math.atan2(zb - za, b! - a!)).translate(0, (a! + b!) / 2, (za + zb) / 2); }))], turned(shard(1.4, 0.06, 0.1, 27, 0.3), 0, 0, 0, v(0, -0.7, 0.5))],
  [[dark(turned(shard(0.6, 0.07, 0.06, 29, 0.4), Math.PI / 2, 0, 0)), node(orb(0.045), orb(0.045, 0, 0, 0.56))], turned(shard(0.62, 0.08, 0.07, 29, 0.4), Math.PI / 2, 0, 0)],
  [[thread(rod(0.014, 0.014, 0.95, 0, 0, 0.3, 5).translate(0, 0, -0.3).rotateX(Math.PI / 2).translate(0, 0, 0.45)), node(star(0.1, 0, 0, 0.92))], rod(0.02, 0.02, 0.95, 0, 0, 0, 4).rotateX(Math.PI / 2).translate(0, 0, 0.45)],
], (f, clock, p) => {
  const hit = f.state === 'golpe', t = f.t, bash = hit && !f.blow, shoot = hit && f.blow === 1, cast = hit && f.blow === 2, up = born(f), k = loose(f), limp = f.state === 'aparado' ? 0.5 : f.state === 'derrubado' ? 1 : 0, wind = bash ? wave(t, 0.05, 0.4, 0.48, 0.54) : 0, cut = bash ? wave(t, 0.46, 0.58, 0.8, 1.1) : 0, draw = shoot ? wave(t, 0.08, 0.66, 0.8, 0.84) : cast ? wave(t, 0.08, 0.5, 0.65, 0.7) : 0, aim = shoot ? wave(t, 0.05, 0.3, 1.1, 1.45) : cast ? wave(t, 0.05, 0.3, 1, 1.5) : 0, tip = cast ? aim : 0, h = (y: number) => y * up * (1 - 0.5 * limp) + 0.02 * Math.sin(clock * 2 + y);
  p[0]!.at.y = 0.04; p[0]!.size.set(up, 1, up);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, back = i > 1 ? -1 : 1, go = walking(f) ? Math.sin(clock * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) : 0; p[1 + i]!.at.set(s * 0.17, 0.05 * Math.max(0, go), 0.24 * back - 0.14 + 0.16 * go); p[1 + i]!.turn.set(-0.12 * back - 0.24 * go, 0, -s * 0.05); p[1 + i]!.size.y = up * (1 - 0.5 * limp); }
  p[5]!.at.set(0, h(0.98), -0.16); p[5]!.turn.x = -0.05; p[6]!.at.set(0, h(1.26), 0.08 + 0.1 * cut); p[6]!.turn.set(0.05 + 0.3 * cut - 0.2 * tip, 0.5 * aim - 0.4 * wind + 0.5 * cut, 0);
  p[7]!.at.set(0, h(1.96), 0.14 + 0.2 * cut); p[7]!.turn.set(-0.35 * tip + 0.2 * limp, 0.12 * Math.sin(clock * 1.2), 0.06 * Math.sin(clock * 1.7));
  const lift = 0.1 - 1.05 * tip, y = h(1.62);
  p[8]!.at.set(0.24, y, 0.16 + 0.3 * cut); p[8]!.turn.set(aim ? lift : 0.5 - 1.4 * wind + 0.7 * cut, 0.2 * (1 - aim), 0.2 * (1 - aim)); p[9]!.at.set(-0.26, y, 0.1 - 0.1 * draw); p[9]!.turn.set(aim ? lift : 0.9, 0.5 * aim - 0.2, 0);
  p[10]!.at.set(0.1, y + 0.02, 0.14 - 0.24 * draw); p[10]!.turn.x = lift; p[10]!.size.setScalar(aim && draw > 0.05 ? 1 : 0.001);
  for (const q of p) q.size.y *= Math.max(0.02, up); p.forEach((q, i) => scatter(q, i, k));
  return Math.max(shaken(f), 0.35 * draw, 0.5 * tip);
}); };

export const isCrowFoe = (kind: string): kind is CrowFoe => kind === 'golem' || kind === 'nevao' || kind === 'malho' || kind === 'foleiro' || kind === 'gemeos' || kind === 'escorpiao' || kind === 'sagitario';
export function crowBeast(kind: CrowFoe): Beast {
  if (kind === 'golem') return golem();
  if (kind === 'nevao') return crooked();
  if (kind === 'malho' || kind === 'foleiro') return dwarf(kind);
  return kind === 'gemeos' ? twins() : kind === 'escorpiao' ? scorpion() : archer();
}
