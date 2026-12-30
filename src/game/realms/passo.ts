/** O Passo da Nevasca, no mesmo chão do Bosque: a neve depois da vila, a cabana, o degelo, o lago gelado do pedágio e a escadaria que sobe até a arena da lua. */
import { type Object3D, OctahedronGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LooseGlyphs } from '../../engine';
import { barrel, house, woodpile } from '../../models/buildings';
import { Kit } from '../../models/kit';
import { brazier, lamp, part } from '../../models/lamps';
import { flowers, grass } from '../../models/nature';
import { bosqueLand, PASS } from '../../world/bosque';
import { LAND_GUARDS } from '../guardians';
import type { Spot } from '../place';
import { bare, column } from '../arena';
import { type Air, annulus, dress, FACING, type FieldDef, type Site, Tiles, wild } from './common';

const [LU, LV] = PASS.lake, R = PASS.r;
/** O lago: quem cobrava calor de quem passava cobra ainda. */
export const LAKE: FieldDef = {
  id: 'lago-gelado', at: [LU, LV, R], from: [LU + R, LV + 2.4], pillars: [[LU - 4.2, LV - 1.8, 0.6], [LU + 4.4, LV + 3, 0.6]], tier: { life: 2.6, harm: 1.85, gain: 2, nerve: 2.4 }, boss: LAND_GUARDS.cobrador,
  waves: [['cervo-neve', 'glacial', 'lanceiro', 'glacial', 'cervo-neve'], ['urso-neve', 'lanceiro', 'guerreiro', 'cervo-neve', 'guerreiro']],
};

export const COLD: Air = {
  sun: { color: '#b9ccf5', intensity: 2.2, from: [-4.4, 4, 2.8] }, sky: { color: '#7c97d2', ground: '#5a6488', intensity: 0.58 }, fill: { color: '#7a7fd0', intensity: 0.22 },
  wet: 0, rain: 0, wind: [1.8, -1.2], fog: { density: 0.13, height: 1.4, patches: 0.4, color: '#c6d6f0' },
  grade: { saturation: 0.98, contrast: 1.05, light: [0.98, 1, 1.05], shadow: [0.008, 0.012, 0.045] }, shafts: 0.3, halos: 0.9, lamp: 0.25, open: 1,
};

/** Feixe de pontas de gelo saindo do chão. */
export function shards(seed: number, size: number): Object3D {
  return part(mergeGeometries(Array.from({ length: 6 }, (_, i) => {
    const h = size * (i ? 0.45 + 0.4 * wild(seed + i) : 1.15), a = i * 2.2 + seed;
    return bare(new OctahedronGeometry(1, 0).scale(size * 0.15, h, size * 0.15)).translate(0, h * 0.5, 0).rotateZ(i ? 0.42 : 0.06).rotateY(a).translate(i ? Math.cos(-a) * size * 0.32 : 0, 0, i ? Math.sin(-a) * size * 0.32 : 0);
  })), 'gelo');
}
/** A escadaria: degraus que sobem para o fundo e somem entre dois pilares quebrados. */
function stairway(): Object3D[] {
  const k = new Kit(), N = 15;
  for (let i = 0; i < N; i++) { const w = 2.5 - 0.045 * i, y = i * 0.27, z = -i * 0.42; k.box(i % 3 === 1 ? 'muro' : 'muro-claro', -w, 0, z - 0.46, w, y + 0.24, z); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const z = -i * 1.28, y = i * 0.82; k.box('muro', s * 2.75 - 0.34, 0, z - 1.26, s * 2.75 + 0.34, y + 0.95, z + 0.04); k.box('pedra-neve', s * 2.75 - 0.4, y + 0.95, z - 1.3, s * 2.75 + 0.4, y + 1.08, z + 0.08); }
    column(k, s * 2.4, -6.7, s > 0 ? 8.2 : 6.6, 0.42, s < 0);
  }
  k.box('muro-claro', -1.2, 7.7, -7.1, 2.95, 8.25, -6.3);
  return k.build();
}

/** Monta o Passo. `disc` é a mancha redonda de chão. Devolve o que nele se mexe, e quanto do ar frio já se sente num ponto. */
export function pass(site: Site, disc: (r: number, seed: number) => ReturnType<typeof bare>, freed: () => boolean): { update(time: number, dt: number, hero: Spot): void; readonly air: Air; near(at: Spot): number } {
  // O lago.
  site.lay(part(disc(R + 0.3, 2), 'gelo-lago'), LU, LV, 0, 'scenery', 0.014);
  site.lay(annulus(R - 0.1, R + 0.9, 'neve-pisada'), LU, LV, 0, 'scenery', 0.018);
  const hut = house({ width: 3.3, length: 3.2, walls: 2.2, roof: 1.9, skin: 'tabua-velha', shutters: false });
  dress(hut.object, { telha: 'telha-neve' });
  site.screen(site.home(hut, PASS.hut[0], PASS.hut[1]).object, PASS.hut[0], PASS.hut[1], 3.3, 3.2, 5);
  site.build(woodpile(5), PASS.hut[0] - 2.6, PASS.hut[1] - 0.8);
  site.build(barrel(), PASS.hut[0] + 2.2, PASS.hut[1] + 0.1);
  // Um pórtico em ruínas na beira do gelo.
  const k = new Kit();
  for (const [deg, h, broken] of [[-142, 3.8, false], [-116, 2.2, true], [-64, 4.4, false], [-40, 3, true]] as const) { const a = (deg * Math.PI) / 180; column(k, Math.cos(a) * (R + 1.5), Math.sin(a) * (R + 1.5), h, 0.4, broken); }
  // A cancela do pedágio, caída: a haste listrada ainda atravessa metade da estrada.
  k.box('muro', R + 0.7, 0, -0.5, R + 1.3, 1.15, 0.1);
  for (let i = 0; i < 6; i++) k.box(i % 2 ? 'muro-claro' : 'tabua-velha', R + 1 - 0.07, 0.86 - i * 0.12, 0.1 + i * 0.42, R + 1 + 0.07, 1 - i * 0.12, 0.52 + i * 0.42);
  for (const m of k.build()) site.build(m, LU, LV, FACING, 'scenery');
  for (const [u, v] of LAKE.pillars!) site.build(shards(u, 1.25), u, v, 0, 'detail');
  site.light(lamp(1.7, 'vidro-quente', '#ffab63', 6.5, 7), PASS.hut[0] + 3.2, PASS.hut[1] + 1.2);
  site.light(lamp(1.7, 'vidro-frio', '#69c8ff', 5.5, 7), PASS.hut[0] - 5, PASS.hut[1] + 0.6);
  for (const [i, [du, dv]] of ([[-6.6, 5.6], [6.4, 6], [-6.9, -5.9], [6.9, -5.7]] as const).entries()) site.light(brazier(i + 2, { height: 0.85, intensity: 7.5, distance: 8.5 }), LU + du, LV + dv);
  // Gelo que brota onde ninguém pisa, ao longo da subida e do campo branco.
  for (let i = 0, n = 0; n < 34 && i < 400; i++) { const u = -52 + 176 * wild(i * 1.37 + 3), v = 354 + 58 * wild(i * 2.71 + 9), p = site.at(u, v); if (bosqueLand.snow(p.x, p.z) < 3 || bosqueLand.roads.near(p.x, p.z).edge < 1.6 || bosqueLand.shut(p.x, p.z) > -1 || Math.hypot(u - LU, v - LV) < R + 3 || bosqueLand.def.bare?.(u, v) || bosqueLand.rounds.some((r) => r.packs.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4.4))) continue; site.build(shards(i, 0.55 + 0.45 * wild(i)), u, v, 0, 'detail'); n++; }

  // A escadaria, com um fogo de cada lado: é a única coisa quente depois do lago.
  const [su, sv] = PASS.stairs;
  const steps = stairway();
  for (const m of steps) site.build(m, su, sv, FACING, 'scenery');
  for (const s of [-1, 1]) site.light(brazier(s + 6, { height: 0.95, intensity: 8, distance: 8.5 }), su + s * 3.7, sv + 0.9);

  // O degelo: terra escura e molhada, capim vivo e um calor que sobe, no meio do branco.
  const [tu, tv] = PASS.thaw, spot = new Shape(Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2, d = 1.55 * (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)); return new Vector2(Math.cos(a) * d, Math.sin(a) * d); }));
  site.lay(part(bare(new ShapeGeometry(spot).rotateX(-Math.PI / 2)), 'terra'), tu, tv, 0, 'scenery', 0.022);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 0.5 + 0.75 * wild(i + 3); site.plant(i % 4 === 1 ? flowers(i, 'amarela', 5, 0.25) : grass(i + 2, 0.34), tu + Math.cos(a) * d, tv + Math.sin(a) * d); }
  const COUNT = 18, STEPS = 12, paths = new Float32Array(COUNT * STEPS * 4), mid = site.at(tu, tv);
  for (let n = 0; n < COUNT; n++) for (let q = 0; q < STEPS; q++) { const t = q / (STEPS - 1), a = wild(n * 3) * 6.28, far = 1.2 * Math.sqrt(wild(n * 5 + 1)); paths.set([mid.x + Math.cos(a) * far + 0.16 * Math.sin(t * 6 + n), 0.1 + 1.9 * t, mid.z + Math.sin(a) * far, Math.min(1, t * 5, (1 - t) * 3) * 0.8], (n * STEPS + q) * 4); }
  site.float(new LooseGlyphs({ count: COUNT, steps: STEPS, period: 3.6, paths, glyphs: "~':.", colors: ['#ffd9a8', '#ffb27a', '#f2e6d8'], size: [0.8, 1.4], glow: 0.8, tint: 0.5, plate: 0, full: 90 }));
  site.light(lamp(0.42, 'vidro-quente', '#ffa25a', 5, 6), tu - 1.1, tv - 0.8);

  // Três camadas: os primeiros flocos, que já caem antes da neve; os lentos, que se veem um a um; e a rajada miúda e rápida, que é a nevasca.
  const flake = (count: number, seed: number) => new Tiles(16, { count, period: 7, steps: 22, glyphs: "*+.'", colors: ['#ffffff', '#dcecff', '#b4cff2'], size: [1.1, 2], glow: 0.95, tint: 0.3, plate: 0, full: 80 },
    (q, t) => [q(1 + seed) - 0.5 + 0.22 * t + 0.012 * Math.sin(t * 11 + q(3) * 6), 6 * (1 - t), q(2 + seed) - 0.5 - 0.12 * t, Math.min(1, t * 6, (1 - t) * 9) * 0.95], 400 + seed);
  const few = flake(34, 5), flakes = flake(100, 0), gust = new Tiles(18, { count: 150, period: 2.3, steps: 14, glyphs: ".'", colors: ['#e8f2ff', '#a9c4ea'], size: [0.9, 1.5], stretch: 0.02, glow: 0.8, tint: 0.2, plate: 0, full: 90 },
    (q, t) => [q(1) - 0.5 + 0.62 * t, (0.2 + 3.6 * q(3)) * (1 - 0.35 * t) + 0.16 * Math.sin(t * 6 + q(4) * 6), q(2) - 0.5 - 0.42 * t, Math.min(1, t * 5, (1 - t) * 5) * 0.7], 420);
  for (const s of [few, flakes, gust]) site.swarm(s);
  let calm = 0, clearing = COLD;
  return {
    get air() { return clearing; },
    // O frio chega antes da neve, e já é inteiro uns passos dentro dela.
    near(at) { const t = Math.min(1, Math.max(0, (bosqueLand.snow(at.x, at.z) + 22) / 34)); return t * t * (3 - 2 * t); },
    update(_time, dt, hero) {
      // Colhido o dom, a nevasca para: primeiro a rajada, depois os flocos, e o céu abre.
      const over = freed() ? 1 : 0, was = calm, deep = bosqueLand.snow(hero.x, hero.z);
      if (dt === 0) calm = over; else calm += Math.min(Math.abs(over - calm), dt / 9) * Math.sign(over - calm);
      if (calm !== was) clearing = { ...COLD, sun: { ...COLD.sun, color: '#ffe0b8', intensity: COLD.sun.intensity * (1 + 0.35 * calm) }, sky: { ...COLD.sky, intensity: COLD.sky.intensity * (1 + 0.4 * calm) }, fog: { ...COLD.fog, density: COLD.fog.density * (1 - 0.8 * calm) }, wind: [COLD.wind[0] * (1 - 0.8 * calm), COLD.wind[1] * (1 - 0.8 * calm)] };
      for (const [s, from, until] of [[few, -14, 0.98], [flakes, -2, 0.8], [gust, 7, 0.35]] as const) { const on = deep > from && calm < until; for (const t of s.tiles) t.visible = on; }
    },
  };
}
