/**
 * Quem vive na neve de Crowford e não é gente: os golens, que são bonecos de neve de trinta invernos atrás, ainda de guarda na porta; os anões, que fecharam a montanha e
 * queimam o que se mexe; e os homúnculos, que são obscuros que alguém tentou trazer de volta. O que é regra está em `src/game/rules.ts`; aqui é só a figura.
 */
import { BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, type Mesh, Shape, SphereGeometry, TorusGeometry } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { archer, scorpion, twins } from './homunculos';
import { smooth, turned, v, wild } from './obscuros';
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

export const isCrowFoe = (kind: string): kind is CrowFoe => kind === 'golem' || kind === 'nevao' || kind === 'malho' || kind === 'foleiro' || kind === 'gemeos' || kind === 'escorpiao' || kind === 'sagitario';
export function crowBeast(kind: CrowFoe): Beast {
  if (kind === 'golem') return golem();
  if (kind === 'nevao') return crooked();
  if (kind === 'malho' || kind === 'foleiro') return dwarf(kind);
  return kind === 'gemeos' ? twins() : kind === 'escorpiao' ? scorpion() : archer();
}
