/** Capítulo 3: o passo da montanha na nevasca. Trilha pisada, pinheiros carregados, uma cabana e o lago congelado. */
import { type Object3D, OctahedronGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiEngine, LooseGlyphs } from '../../engine';
import { barrel, house, woodpile } from '../../models/buildings';
import { Kit } from '../../models/kit';
import { brazier, lamp, part } from '../../models/lamps';
import { snowyPine } from '../../models/highland';
import { rocks, flowers, grass } from '../../models/nature';
import { bare, column } from '../arena';
import { type Air, annulus, dress, FACING, type Layout, type Realm, Site, Tiles, wild } from './common';

/** O único ponto onde a neve derrete: todo o calor que cobraram de quem passava. */
const THAW = [6.2, 6.5] as const;
export const LAYOUT: Layout = {
  id: 'passo', origin: { x: 320, z: 320 }, folk: [['degelo', ...THAW]], rests: [[12.6, 2.4, 0.2]], doors: [['vila', 19.8, 5.5, 0]], from: 1,
  path: [[20.2, 5.6, 1], [15, 5, 1], [10.5, 3.6, 1.05], [6, 4.6, 1.05], [1.6, 3, 1.1], [-2.4, 2.8, 1.1]],
  arena: [-13, 0, 9.2],
  ambush: { at: [4.6, 4], wake: 4.6, foes: [['glacial', -1.4, -0.6], ['glacial', -2.6, 1], ['glacial', -3.8, -0.4]] },
  pillars: [[-17.2, -1.8, 0.6], [-8.6, 3, 0.6]],
  waves: [['lanceiro', 'glacial', 'guerreiro', 'glacial', 'lanceiro'], ['bruto', 'lanceiro', 'guerreiro', 'lanceiro', 'guerreiro', 'bruto']],
};

/** Feixe de pontas de gelo saindo do chão. */
function shards(seed: number, size: number): Object3D {
  return part(mergeGeometries(Array.from({ length: 6 }, (_, i) => {
    const h = size * (i ? 0.45 + 0.4 * wild(seed + i) : 1.15), a = i * 2.2 + seed;
    return bare(new OctahedronGeometry(1, 0).scale(size * 0.15, h, size * 0.15)).translate(0, h * 0.5, 0).rotateZ(i ? 0.42 : 0.06).rotateY(a).translate(i ? Math.cos(-a) * size * 0.32 : 0, 0, i ? Math.sin(-a) * size * 0.32 : 0);
  })), 'gelo');
}

export function passo(engine: AsciiEngine): Realm {
  const site = new Site(engine, LAYOUT), [au, av, r] = LAYOUT.arena;
  site.ground('nevado', [{ material: 'neve-pisada', seed: 9, points: [[26, 6, 0.95], ...LAYOUT.path, [au + r * 0.86, 1.4, 1.2]] }], [{ material: 'gelo-lago', u: au, v: av, r: r + 0.3, seed: 2 }]);
  site.lay(annulus(r - 0.1, r + 0.9, 'neve-pisada'), au, av, 0, 'scenery', 0.004);
  const kinds = [snowyPine(31, 4.4), snowyPine(43, 3.6), snowyPine(57, 5), snowyPine(63, 3.1)];
  const taken: [number, number][] = [[8.4, -0.8], [8.4, -2.8], [THAW[0], THAW[1]], [THAW[0], THAW[1] + 2.4]];
  site.scatter(58, 15, [-30, 24, -14, 22], 2.1, 4.4, (u, v, i) => { site.plant(kinds[i % 4]!.clone(), u, v, i * 1.9, 0.85 + 0.4 * wild(i)); }, taken);
  site.scatter(20, 33, [-26, 20, -6, 12], 1.6, 0.7, (u, v, i) => { site.plant(dress(rocks(i + 7, 0.5 + 0.3 * wild(i)), { pedra: 'pedra-neve' }), u, v); }, taken);
  site.scatter(11, 71, [-24, 18, -5, 9], 2.6, 0.9, (u, v, i) => { site.build(shards(i, 0.7 + 0.4 * wild(i)), u, v, 0, 'detail'); }, taken);

  const hut = house({ width: 3.3, length: 3.2, walls: 2.2, roof: 1.9, skin: 'tabua-velha', shutters: false });
  dress(hut.object, { telha: 'telha-neve' });
  site.home(hut, 8.4, 0);
  site.build(woodpile(5), 6.4, -0.8);
  site.build(barrel(), 10.4, 0.1);
  // Um pórtico em ruínas na beira do gelo.
  const k = new Kit();
  for (const [deg, h, broken] of [[-142, 3.8, false], [-116, 2.2, true], [-64, 4.4, false], [-40, 3, true], [-166, 1.5, true]] as const) { const a = (deg * Math.PI) / 180; column(k, Math.cos(a) * (r + 1.5), Math.sin(a) * (r + 1.5), h, 0.4, broken); }
  for (const m of k.build()) site.build(m, au, av, FACING, 'scenery');
  for (const [u, v] of LAYOUT.pillars!) site.build(shards(u, 1.25), u, v, 0, 'detail');
  site.light(lamp(1.7, 'vidro-quente', '#ffab63', 6.5, 7), 11.6, 1.2);
  site.light(lamp(1.7, 'vidro-frio', '#69c8ff', 5.5, 7), 3.4, 0.6);
  for (const [i, [du, dv]] of ([[-6.6, 5.6], [6.4, 6], [-6.9, -5.9], [6.9, -5.7]] as const).entries()) site.light(brazier(i + 2, { height: 0.85, intensity: 7.5, distance: 8.5 }), au + du, av + dv);

  // O degelo: terra escura e molhada, capim vivo e um calor que sobe, no meio do branco.
  const spot = new Shape(Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2, d = 1.55 * (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)); return new Vector2(Math.cos(a) * d, Math.sin(a) * d); }));
  site.lay(part(bare(new ShapeGeometry(spot).rotateX(-Math.PI / 2)), 'terra'), THAW[0], THAW[1], 0, 'scenery', 0.008);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, d = 0.5 + 0.75 * wild(i + 3); site.plant(i % 4 === 1 ? flowers(i, 'amarela', 5, 0.25) : grass(i + 2, 0.34), THAW[0] + Math.cos(a) * d, THAW[1] + Math.sin(a) * d); }
  const COUNT = 18, STEPS = 12, paths = new Float32Array(COUNT * STEPS * 4), mid = site.at(...THAW);
  for (let n = 0; n < COUNT; n++) for (let q = 0; q < STEPS; q++) { const t = q / (STEPS - 1), a = wild(n * 3) * 6.28, far = 1.2 * Math.sqrt(wild(n * 5 + 1)); paths.set([mid.x + Math.cos(a) * far + 0.16 * Math.sin(t * 6 + n), 0.1 + 1.9 * t, mid.z + Math.sin(a) * far, Math.min(1, t * 5, (1 - t) * 2) * 0.8], (n * STEPS + q) * 4); }
  site.float(new LooseGlyphs({ count: COUNT, steps: STEPS, period: 3.6, paths, glyphs: "~':.", colors: ['#ffd9a8', '#ffb27a', '#f2e6d8'], size: [0.8, 1.4], glow: 0.8, tint: 0.5, plate: 0, full: 90 }));
  site.light(lamp(0.42, 'vidro-quente', '#ffa25a', 5, 6), THAW[0] - 1.1, THAW[1] - 0.8);

  // Duas camadas de neve: flocos lentos que se veem um a um, e a rajada miúda e rápida, que é a nevasca.
  const flakes = new Tiles(16, { count: 130, period: 7, steps: 22, glyphs: "*+.'", colors: ['#ffffff', '#dcecff', '#b4cff2'], size: [1.1, 2], glow: 0.95, tint: 0.3, plate: 0, full: 80 },
    (q, t) => [q(1) - 0.5 + 0.22 * t + 0.012 * Math.sin(t * 11 + q(3) * 6), 6 * (1 - t), q(2) - 0.5 - 0.12 * t, Math.min(1, t * 6, (1 - t) * 9) * 0.95], 400);
  const gust = new Tiles(18, { count: 150, period: 2.3, steps: 14, glyphs: ".'", colors: ['#e8f2ff', '#a9c4ea'], size: [0.9, 1.5], stretch: 0.02, glow: 0.8, tint: 0.2, plate: 0, full: 90 },
    (q, t) => [q(1) - 0.5 + 0.62 * t, (0.2 + 3.6 * q(3)) * (1 - 0.35 * t) + 0.16 * Math.sin(t * 6 + q(4) * 6), q(2) - 0.5 - 0.42 * t, Math.min(1, t * 5, (1 - t) * 5) * 0.7], 420);
  site.swarm(flakes); site.swarm(gust);
  const air: Air = {
    sun: { color: '#b9ccf5', intensity: 2.2, from: [-4.4, 4, 2.8] }, sky: { color: '#7c97d2', ground: '#5a6488', intensity: 0.58 }, fill: { color: '#7a7fd0', intensity: 0.22 },
    wet: 0, rain: 0, wind: [1.8, -1.2], fog: { density: 0.13, height: 1.4, patches: 0.4, color: '#c6d6f0' },
    grade: { saturation: 0.98, contrast: 1.05, light: [0.98, 1, 1.05], shadow: [0.008, 0.012, 0.045] }, shafts: 0.3, halos: 0.9, lamp: 0.25,
  }, realm = site.finish(air, [{ at: site.at(7, 2.2), up: 1.4, zoom: 118 }, { at: site.at(au, -1), up: 1.2, zoom: 88 }]);
  let calm = 0, clearing = air;
  return {
    ...realm,
    near: [{ at: site.at(0, 0), r: 400, core: 399, most: 1, get air() { return clearing; }, place: 'passo' }],
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      // Colhido o dom, a nevasca para: primeiro a rajada, depois os flocos, e o céu abre.
      const over = realm.place.freed?.('neve') ? 1 : 0, was = calm;
      if (dt === 0) calm = over; else calm += Math.min(Math.abs(over - calm), dt / 9) * Math.sign(over - calm);
      if (calm !== was) clearing = { ...air, sun: { ...air.sun, color: '#ffe0b8', intensity: air.sun.intensity * (1 + 0.35 * calm) }, sky: { ...air.sky, intensity: air.sky.intensity * (1 + 0.4 * calm) }, fog: { ...air.fog, density: air.fog.density * (1 - 0.8 * calm) } };
      for (const t of gust.tiles) t.visible = calm < 0.35;
      for (const t of flakes.tiles) t.visible = calm < 0.95;
    },
  };
}
