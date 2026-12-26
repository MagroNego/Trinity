/** Capítulo 1: bosque de outono no fim da tarde. Estrada de terra, ruínas, sol baixo e folhas caindo de leve. */
import { CylinderGeometry, type Object3D } from 'three';
import { part } from '../../models/lamps';
import type { AsciiEngine } from '../../engine';
import { Kit } from '../../models/kit';
import { fence, well } from '../../models/buildings';
import { bush, flowers, grass, lilies, natureLayer, pebbles, reeds, rocks, tree } from '../../models/nature';
import { column } from '../arena';
import { createFall, FALL_LOOK, slopeWoods } from '../../demo/scene';
import { snowfall } from '../../models/highland';
import { type Bed, drift, foamLines, gravel, LEVEL, riverStones, stoneFoam, waterway } from '../../models/river';
import { byName, dress, FACING, frame, type Layout, type Realm, Site, Tiles, wild } from './common';

export const LAYOUT: Layout = {
  id: 'bosque', origin: { x: 320, z: 0 }, rests: [[18.2, 1.3, 0.35]],
  path: [[21.4, 3.7, 1], [17.4, 3.3, 1.1], [13, 3.2, 1], [8.5, 4.4, 1.1], [4, 3, 1.15], [0, 3.4, 1.1], [-3.4, 2.2, 1]],
  arena: [-13, 0, 8.6],
  ambush: { at: [2.4, 2.8], wake: 4.6, foes: [['guerreiro', -1, 0.2], ['guerreiro', -2.4, 1.2]] },
  pillars: [[-16.4, 2.4, 0.5], [-9.2, -2.6, 0.5]],
  waves: [['guerreiro', 'guerreiro', 'guerreiro'], ['guerreiro', 'lanceiro', 'guerreiro', 'guerreiro', 'guerreiro']],
};

/** Onde a cachoeira bate, na tela, e o leito a partir dali: para o lado, para a frente, meia largura e velocidade. */
export const FALL = [21, -6.6] as const;
/** A laje do lago, a partir da queda. */
const PERCH = [-0.55, 4.35] as const;
const COURSE: Bed = [[0, 0.42, 2.66, 1.1], [0.1, 1.9, 2.6, 0.8], [1, 3.6, 2.2, 0.7], [3.1, 5, 1.4, 0.8], [5.7, 6, 1.05, 1], [8.6, 8, 1, 1.1], [11.5, 12, 1, 1.1], [15, 19, 1, 1], [20, 30, 1, 1]];

/** A queda, o leito e a água, só em forma: servem à cena e a quem confere que ninguém anda sobre ela. */
export function lake() {
  const at = frame(LAYOUT.origin), [fu, fv] = FALL, foot = at(fu, fv), fall = createFall([foot.x, foot.z]), bed: Bed = COURSE.map(([u, v, half, speed]) => { const { x, z } = at(fu + u, fv + v); return [x, z, half, speed]; });
  const pond = at(fu - 1.5, fv + 3.9);
  return { fall, bed, pond, way: waterway({ ...pond, radiusX: 2.9, radiusZ: 2.5 }, bed, fall.foam) };
}

export function bosque(engine: AsciiEngine): Realm {
  const site = new Site(engine, LAYOUT), [au, av, r] = LAYOUT.arena;
  // O lago: a queda desce da montanha, enche o poço e sai pela direita, longe do caminho.
  const [fu, fv] = FALL, { fall, bed, pond, way } = lake();
  site.bar = (x, z, h) => { const shore = way.shore(x, z), { u, v } = site.from(x, z); return shore < 0.5 || fall.level(x, z) > 0 || (h > 1.2 && u > fu - 6.4 && u < fu + 9 && v < 1.5); };
  site.raw(fall.object, FALL_LOOK);
  // Daqui a queda se vê de perto: a névoa inteira taparia as letras dela com um borrão.
  fall.water.fog.visible = false;
  const stones = ([[-3.4, 2.5, 0.42], [-2.5, 1.9, 0.26], [2.6, 3.1, 0.34], [-0.6, 5.2, 0.2], [4.7, 5.5, 0.24], [PERCH[0], PERCH[1], 1.55]] as const).map(([u, v, r]) => ({ ...site.at(fu + u, fv + v), r }));
  site.raw(riverStones(stones.slice(0, -1)), { material: 'pedra-rio' });
  const span = { x: [pond.x - 6, pond.x + 9], z: [pond.z - 8, pond.z + 6] } as const;
  site.raw(gravel(way, span), { material: 'cascalho', layer: 'detail', castShadow: false });
  site.float(drift(bed, { from: 0.6, to: 3, lanes: 5 }), drift(bed, { from: 3, to: 7, lanes: 2 }), ...foamLines(bed, { from: 0.9, to: 7, stones }), ...stoneFoam(stones), snowfall(fall.place, { y: fall.height, spread: 11, depth: 11 }));
  // Uma laje no meio do lago, rente à água: é dela que se vê a queda de frente. Quem está no caminho não chega lá.
  const slab = new CylinderGeometry(1.5, 1.72, 0.34, 11, 1).toNonIndexed(), sp = slab.getAttribute('position');
  for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)), k = Math.hypot(sp.getX(i), sp.getZ(i)) > 0.1 ? 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5) : 1; sp.setXYZ(i, sp.getX(i) * k * 1.12, sp.getY(i) - 0.17, sp.getZ(i) * k * 0.86); }
  slab.computeVertexNormals();
  site.lay(part(slab.deleteAttribute('uv') as typeof slab, 'laje-lago'), fu + PERCH[0], fv + PERCH[1], FACING);
  const slope = slopeWoods(fall);
  for (const o of slope) site.raw(o, { material: byName, layer: natureLayer });
  for (const [u, v, i] of [[-5.1, 4.6, 0], [-4.7, 3.4, 1], [3.7, 4.4, 2]] as const) site.plant(reeds(i * 2 + 3, 0.62, 3), fu + u, fv + v);
  for (const [u, v, i] of [[-3.6, 4.4, 2], [-1.2, 5.6, 7]] as const) { const { x, z } = site.at(fu + u, fv + v), o = lilies(i, 4, 0.36); o.position.set(x, LEVEL, z); site.raw(o, { material: byName, layer: natureLayer }); }
  site.ground('grama-outono', [{ material: 'terra', seed: 4, points: [[24.4, 3.6, 0.7], ...LAYOUT.path, [au + r * 0.7, 1.4, 1.2]] }], [{ material: 'ruina', u: au, v: av, r: r + 0.3, seed: 3 }], way, 'lago');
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
  site.shed(trees, 'folha-caindo', { floor: fall.level, water: way });
  // Folhas ao vento, poucas e devagar: balançam de um lado para o outro enquanto descem.
  site.swarm(new Tiles(16, { count: 34, period: 11, steps: 26, glyphs: "*o+~'", colors: ['#e0a04f', '#c9723c', '#b5523d', '#e6c06a'], size: [1.3, 2.1], turn: 0.7, glow: 0.8, tint: 0.3, plate: 0.2, full: 90 },
    (q, t) => { const sway = Math.sin(t * 15 + q(1) * 6) * 0.03; return [q(2) - 0.5 + t * 0.09 + sway, 5.2 * (1 - t), q(3) - 0.5 - t * 0.03 - sway * 0.7, Math.min(1, t * 8, (1 - t) * 10)]; }));
  // O vento traz folhas compridas de um lado ao outro, devagar, em ondas: umas vêm altas, outras quase raspam a água.
  site.swarm(new Tiles(18, { count: 58, period: 17, steps: 30, glyphs: "*o~+", colors: ['#f0a848', '#d8683a', '#c04a3c', '#f2cc72'], size: [2.1, 3.5], turn: 0.9, glow: 1, tint: 0.25, plate: 0.2, full: 90 },
    (q, t) => { const rush = t + 0.05 * Math.sin(t * 9 + q(1) * 6), up = 0.35 + 2.6 * q(4) + 0.5 * Math.sin(t * 11 + q(5) * 6) * (0.4 + q(6)); return [q(2) - 0.5 + rush * 0.62, up * (1 - 0.35 * t), q(3) - 0.5 - rush * 0.34 + 0.03 * Math.sin(t * 13 + q(1) * 9), Math.min(1, t * 7, (1 - t) * 7)]; }));
  return { ...site.finish({
    sun: { color: '#ffd3a0', intensity: 3.3, from: [-5, 3.7, 1.6] }, sky: { color: '#7d92cc', ground: '#5d5648', intensity: 0.76 }, fill: { color: '#8f8fc4', intensity: 0.4 },
    wet: 0, rain: 0, wind: [0.5, -0.15], fog: { density: 0.05, height: 0.6, patches: 0.4, color: '#8d92b4' },
    grade: { saturation: 0.95, contrast: 1.08, light: [1.02, 1, 0.97], shadow: [0.008, 0.012, 0.045] }, shafts: 0.1, halos: 0.3, lamp: 0.2,
  }, [{ at: site.at(fu + PERCH[0], fv + PERCH[1]), up: 1.4, zoom: 120 }, { at: site.at(au, -1), up: 1.2, zoom: 96 }]), views: [{ at: site.at(20.2, 3), r: 4.6, zoom: 84, up: 3.6, lift: 1.4 }] };
}
