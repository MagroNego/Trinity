/** Capítulo 2: uma vila de noite, na chuva. Rua de pedra molhada, casas acesas, lampiões e a praça com a fonte. */
import { CylinderGeometry, LatheGeometry, type Object3D, Vector2 } from 'three';
import type { AsciiEngine } from '../../engine';
import { barrel, fence, house, woodpile } from '../../models/buildings';
import { Kit } from '../../models/kit';
import { brazier, lamp, part } from '../../models/lamps';
import { bush, grass, rocks, tree } from '../../models/nature';
import { bare, column } from '../arena';
import { type Air, dress, FACING, type Layout, type Realm, Site, Tiles, wild } from './common';

export const LAYOUT: Layout = {
  id: 'vila', origin: { x: 0, z: 320 }, rests: [[13, 4.9, 0.1]], doors: [['casa', 14.25, 1.2, 0], ['bosque', 22, 1.8, 0]], from: 1,
  path: [[22.4, 1.7, 1.2], [17, 3, 1.2], [12, 3.6, 1.3], [6.5, 2.8, 1.3], [1.5, 3.4, 1.3], [-2, 2.6, 1.2]],
  leash: 1.9, arena: [-12, 0, 8.6],
  ambush: { at: [6, 2.8], wake: 4.6, foes: [['guerreiro', -1.6, -0.4], ['lanceiro', -3, 0.8], ['guerreiro', -2, 1.4]] },
  pillars: [[-12, 0.4, 1.25]],
  waves: [['guerreiro', 'lanceiro', 'guerreiro', 'guerreiro'], ['lanceiro', 'guerreiro', 'bruto', 'guerreiro', 'lanceiro']],
};

/** Noite de chuva: é o ar que chega aos poucos em quem vem do Bosque. */
export const VILA_AIR: Air = {
  sun: { color: '#8fa8e6', intensity: 1.6, from: [-3.6, 4.2, 3.6] }, sky: { color: '#4f6cb0', ground: '#34364f', intensity: 0.44 }, fill: { color: '#4b67b8', intensity: 0.2 },
  wet: 0.85, rain: 0.6, wind: [0.9, -0.5], fog: { density: 0.22, height: 0.9, patches: 0.6, color: '#7d92bd' },
  grade: { saturation: 1.04, contrast: 1.08, light: [1.02, 1, 0.98], shadow: [0, 0.01, 0.035] }, shafts: 0.12, halos: 1, lamp: 0.8,
};

export function vila(engine: AsciiEngine): Realm {
  const site = new Site(engine, LAYOUT), [au, av, r] = LAYOUT.arena;
  site.ground('grama-chuva', [
    { material: 'calcada', seed: 6, points: [[28, 1.4, 1.35], ...LAYOUT.path, [au + r * 0.7, 1.2, 1.4]] },
    { material: 'calcada', seed: 11, points: [[8.6, 2.6, 0.7], [9, 0.6, 0.62], [9.1, -1.4, 0.6]] }, { material: 'calcada', seed: 12, points: [[2.6, 2.8, 0.7], [2.9, 0.8, 0.6], [2.9, -1.4, 0.6]] },
  ], [{ material: 'praca', u: au, v: av, r: r + 0.4, seed: 1 }]);

  // Casas de frente para a rua. Mudam medidas, parede e vãos: os módulos são os mesmos.
  const wood = { skin: 'tabua-velha', shutters: false } as const;
  site.home(house({ width: 3.5, length: 3.4, walls: 2.5, roof: 1.7 }), 9.6, 0.1);
  site.home(house({ width: 3.1, length: 3, walls: 2.2, roof: 1.45, ...wood }), 14.8, 0);
  site.home(house({ width: 3.8, length: 3.6, walls: 3, roof: 1.9, front: [{ kind: 'door', x: 0.7, width: 0.9, bottom: 0.14, height: 1.8 }, { kind: 'window', x: -0.85, width: 0.6, bottom: 1, height: 0.8 }, { kind: 'window', x: -0.05, width: 0.5, bottom: 2.95, height: 0.6 }] }), 3.6, 0);
  // Em volta da praça, atrás do portal.
  site.home(house({ width: 3.6, length: 3.2, walls: 2.6, roof: 1.8 }), au - 7.2, av - r * 0.94);
  site.home(house({ width: 3.6, length: 3.2, walls: 2.7, roof: 1.7, ...wood, chimney: true }), au + 5.4, av - r * 1.1);
  site.home(house({ width: 3.2, length: 3, walls: 2.3, roof: 1.5 }), au - 11.6, av - 2.5);

  // Fonte seca no meio da praça: a chuva a encheu.
  const bowl = new LatheGeometry([[0, 0], [1.2, 0], [1.24, 0.12], [1.1, 0.2], [1.08, 0.5], [1.22, 0.56], [1.22, 0.68], [0.98, 0.68], [0.96, 0.42], [0, 0.42]].map(([x, y]) => new Vector2(x, y)), 20).toNonIndexed(), post = new Kit();
  bowl.computeVertexNormals();
  column(post, 0, 0, 1.3, 0.2, false);
  site.build(part(bare(bowl), 'muro-claro'), au, av + 0.4, FACING, 'scenery');
  for (const m of post.build()) site.build(m, au, av + 0.4, FACING, 'scenery');
  site.lay(part(bare(new CylinderGeometry(0.97, 0.97, 0.02, 24)), 'agua-parada'), au, av + 0.4, 0, 'scenery', 0.56);

  // Muro baixo na frente da praça: fecha o lugar sem tapar a luta.
  const wall = new Kit();
  for (let i = 0; i < 40; i++) {
    const a = 0.72 + (i / 39) * 2.6, d = r + 0.8;
    wall.within(-a + Math.PI / 2, Math.cos(a) * d, Math.sin(a) * d, (b) => { b.box('muro', -0.38, 0, -0.2, 0.38, 0.42 + 0.05 * wild(i), 0.2); if (i % 5 === 0) b.box('muro-claro', -0.24, 0.4, -0.25, 0.24, 0.62, 0.25); });
  }
  for (const m of wall.build()) site.build(m, au, av, FACING, 'scenery');

  const warm = (u: number, v: number, turn = 0) => site.light(lamp(1.75, 'vidro-quente', '#ffa95c', 6.5, 7), u, v, turn);
  warm(12, 1.3); warm(6.3, 0.7); warm(0.6, 1); warm(au + 6.6, av - 4.6, FACING); warm(au - 6.8, av - 3.8, FACING);
  site.light(brazier(3, { height: 0.8, intensity: 7, distance: 8 }), au - 4.4, av + 6.2);
  site.light(brazier(8, { height: 0.8, intensity: 7, distance: 8 }), au + 4.6, av + 6);
  for (const [o, u, v] of [[barrel(), 11.7, 0.5], [barrel(0.6, 0.21), 11.3, 0.8], [woodpile(3), 5.7, 0.1], [barrel(), 1.3, 0.3], [barrel(0.6, 0.21), au + 7.7, av - 5.6]] as const) site.build(o, u, v);
  site.build(fence([[0, 0], [2.2, 0.2], [4.2, 0]]), 16, 6.4);
  site.build(fence([[0, 0], [2.2, -0.2], [4.6, 0.1]]), 6.8, 6.6);

  const trees: Object3D[] = [], kinds = [dress(tree(5, 3.8, 3), { folha: 'folha-rubra' }), tree(16, 4, 3), dress(tree(23, 3.4, 3), { folha: 'folha-outono' })];
  const taken: [number, number][] = [[9.6, -1.6], [14.8, -1.6], [3.6, -1.8], [9.6, -4], [14.8, -4], [3.6, -4.2], [au - 7.2, av - 9.6], [au + 5.4, av - 11], [au - 11.6, av - 4.2]];
  site.scatter(26, 9, [-28, 26, -14, 20], 3.2, 4, (u, v, i) => { trees.push(site.plant(kinds[i % 3]!.clone(), u, v, i * 2.1, 0.9 + 0.3 * wild(i))); }, taken);
  site.scatter(16, 61, [-24, 22, -3, 11], 1.7, 0.5, (u, v, i) => { site.plant(i % 3 ? bush(i + 5, 0.44) : rocks(i + 3, 0.4), u, v); }, taken);
  site.scatter(36, 88, [-22, 20, -2, 10], 0.9, 0.2, (u, v, i) => { site.plant(grass(i, 0.3), u, v); }, taken);
  site.shed(trees, 'folha-caindo');
  // Pingos que estouram no chão.
  site.swarm(new Tiles(14, { count: 90, period: 0.9, steps: 8, glyphs: "'.+*", colors: ['#a9c1dc', '#7f9cc4'], size: [0.7, 1.1], glow: 0.45, tint: 0.35, plate: 0, full: 90 },
    (q, t) => { const a = q(3) * 6.28, far = 0.012 * t; return [q(1) - 0.5 + Math.cos(a) * far, 0.02 + 0.5 * t * (0.7 - t), q(2) - 0.5 + Math.sin(a) * far, t < 0.6 ? 0.85 * (1 - t / 0.6) : 0]; }, 420));
  return site.finish(VILA_AIR, [{ at: site.at(8.2, 2.7), up: 1.4, zoom: 118 }, { at: site.at(au, -1.5), up: 1.2, zoom: 92 }]);
}
