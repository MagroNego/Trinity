/** Capítulo 1: bosque de outono no fim da tarde. Estrada de terra, ruínas, sol baixo e folhas caindo de leve. */
import type { Object3D } from 'three';
import type { AsciiEngine } from '../../engine';
import { Kit } from '../../models/kit';
import { fence, well } from '../../models/buildings';
import { bush, flowers, grass, pebbles, rocks, tree } from '../../models/nature';
import { column } from '../arena';
import { dress, FACING, type Layout, type Realm, Site, Tiles, wild } from './common';

export const LAYOUT: Layout = {
  id: 'bosque', origin: { x: 320, z: 0 },
  path: [[13, 3.2, 1], [8.5, 4.4, 1.1], [4, 3, 1.15], [0, 3.4, 1.1], [-3.4, 2.2, 1]],
  arena: [-13, 0, 8.6],
  ambush: { at: [2.4, 2.8], wake: 4.6, foes: [['guerreiro', -1, 0.2], ['guerreiro', -2.4, 1.2]] },
  pillars: [[-16.4, 2.4, 0.5], [-9.2, -2.6, 0.5]],
  waves: [['guerreiro', 'guerreiro', 'guerreiro'], ['guerreiro', 'lanceiro', 'guerreiro', 'guerreiro', 'guerreiro']],
};

export function bosque(engine: AsciiEngine): Realm {
  const site = new Site(engine, LAYOUT), [au, av, r] = LAYOUT.arena;
  site.ground('grama-outono', [{ material: 'terra', seed: 4, points: [[24, 2, 0.9], ...LAYOUT.path, [au + r * 0.7, 1.4, 1.2]] }], [{ material: 'ruina', u: au, v: av, r: r + 0.3, seed: 3 }]);
  // Seis árvores bastam para a mata toda: mudam o giro, o tamanho e a cor da copa.
  const kinds = [dress(tree(3, 4, 3), { folha: 'folha-outono' }), dress(tree(9, 3.6, 3), { folha: 'folha-rubra' }), dress(tree(14, 4.4, 3), { folha: 'folha-outono' }), tree(21, 3.8, 3), dress(tree(27, 3.3, 3), { folha: 'folha-rubra' }), dress(tree(33, 4.2, 3), { folha: 'folha-outono' })];
  const trees: Object3D[] = [];
  const taken = site.scatter(46, 5, [-28, 24, -13, 22], 2.5, 4, (u, v, i) => { trees.push(site.plant(kinds[i % kinds.length]!.clone(), u, v, i * 2.4, 0.9 + 0.35 * wild(i))); });
  site.scatter(20, 41, [-24, 20, -6, 12], 1.5, 0.6, (u, v, i) => { site.plant(i % 3 ? dress(bush(i + 2, 0.42 + 0.12 * wild(i)), { arbusto: i % 2 ? 'folha-outono' : 'arbusto' }) : rocks(i + 4, 0.42 + 0.2 * wild(i)), u, v); }, taken);
  site.scatter(46, 77, [-22, 18, -5, 11], 0.9, 0.2, (u, v, i) => { site.plant(i % 5 === 0 ? flowers(i, i % 2 ? 'amarela' : 'branca', 7, 0.5) : i % 7 === 0 ? pebbles(i, 7, 0.6) : dress(grass(i, 0.3 + 0.1 * wild(i)), { capim: 'capim-seco' }), u, v); }, taken);

  // A clareira já foi um templo: colunas tombadas e um muro baixo, tudo no fundo.
  const k = new Kit();
  for (const [deg, h, broken] of [[-150, 3.2, true], [-122, 4.2, false], [-58, 4.2, false], [-32, 2.4, true], [-172, 1.6, true], [-8, 1.3, true]] as const) { const a = (deg * Math.PI) / 180; column(k, Math.cos(a) * (r + 1.2), Math.sin(a) * (r + 1.2), h, 0.36, broken); }
  for (const [u, v] of LAYOUT.pillars!) column(k, u - au, v - av, 0.9, 0.44, true);
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * 0.94 + (i / 25) * Math.PI * 0.88, courses = 1 + Math.floor(wild(i * 3) * 3);
    if (Math.abs(a + Math.PI / 2) < 0.24) continue;
    k.within(-a + Math.PI / 2, Math.cos(a) * (r + 0.75), Math.sin(a) * (r + 0.75), (b) => { for (let c = 0; c < courses; c++) b.box(c % 2 ? 'muro-claro' : 'muro', -0.5, c * 0.4, -0.28, 0.5, (c + 1) * 0.4 - 0.02, 0.28); });
  }
  const ruin = k.build();
  for (const m of ruin) site.build(m, au, av, FACING, 'scenery');
  site.build(well(), 5.6, -0.9);
  site.build(fence([[0, 0], [2.3, 0.3], [4.4, 0.1]]), 6.8, 0.2);
  site.build(fence([[0, 0], [2.2, -0.3], [4.1, 0]]), -3.2, -1.6);
  site.shed(trees, 'folha-caindo');
  // Folhas ao vento, poucas e devagar: balançam de um lado para o outro enquanto descem.
  site.swarm(new Tiles(16, { count: 34, period: 11, steps: 26, glyphs: "*o+~'", colors: ['#e0a04f', '#c9723c', '#b5523d', '#e6c06a'], size: [1.3, 2.1], turn: 0.7, glow: 0.8, tint: 0.3, plate: 0.2, full: 90 },
    (q, t) => { const sway = Math.sin(t * 15 + q(1) * 6) * 0.03; return [q(2) - 0.5 + t * 0.09 + sway, 5.2 * (1 - t), q(3) - 0.5 - t * 0.03 - sway * 0.7, Math.min(1, t * 8, (1 - t) * 10)]; }));
  return site.finish({
    sun: { color: '#ffd3a0', intensity: 3.3, from: [-5, 3.7, 1.6] }, sky: { color: '#7d92cc', ground: '#5d5648', intensity: 0.76 }, fill: { color: '#8f8fc4', intensity: 0.4 },
    wet: 0, rain: 0, wind: [0.5, -0.15], fog: { density: 0.05, height: 0.6, patches: 0.4, color: '#8d92b4' },
    grade: { saturation: 0.95, contrast: 1.08, light: [1.02, 1, 0.97], shadow: [0.008, 0.012, 0.045] }, shafts: 0.22, halos: 0.3, lamp: 0.2,
  }, [{ at: site.at(6, 2.4), up: 1.4, zoom: 120 }, { at: site.at(au, -1), up: 1.2, zoom: 96 }]);
}
