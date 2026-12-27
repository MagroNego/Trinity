/** O refúgio: uma praça ao entardecer, entre a igreja e o pé da Torre de Babel. Ninguém luta aqui; é onde se compra, se vende e se aprende. */
import { type Object3D, Vector3 } from 'three';
import type { AsciiEngine } from '../../engine';
import { barrel, fence, house } from '../../models/buildings';
import type { Model } from '../../models/cast';
import { FOLK_IDS, FOLK_MATERIALS, type FolkId, person } from '../../models/folk';
import { anvil, armorStand, babel, cauldron, church, fountain, garland, HAVEN_MATERIALS, jewels, sockets, stall, vials } from '../../models/haven';
import { brazier, lamp } from '../../models/lamps';
import { bush, flowers, grass, rocks, tree } from '../../models/nature';
import { type Air, annulus, byName, dress, FACING, type Layout, type Realm, Site, wild } from './common';

export const HAVEN_DEFS = { ...FOLK_MATERIALS, ...HAVEN_MATERIALS };
const R = 8.8;
/** Onde cada um fica, e para que lado olha a partir de quem vê a tela: 0 é de frente. */
const PLACES: Readonly<Record<FolkId, readonly [u: number, v: number, turn: number]>> = {
  mirela: [-5.3, 1.5, 0.55], bastiao: [5.1, 1.2, -0.6], noa: [-4.0, 7.0, 0.7], firmina: [5.6, 6.0, -0.75], celeste: [-3.0, -6.1, 0.35], tobias: [4.4, -5.8, -0.3],
};
/** A Irmã Celeste atende dentro da igreja. */
const OUTSIDE = FOLK_IDS.filter((id) => id !== 'celeste');
export const LAYOUT: Layout = {
  id: 'refugio', origin: { x: 640, z: 0 }, path: [[0, 2.6, 1], [0, 2.2, 1]], leash: 1, arena: [0, 0, R],
  ambush: { at: [0, 0], wake: 0, foes: [] }, waves: [],
  pillars: [
    [0, -1.2, 1.5], // a fonte
    [-7.4, 0.2, 1.1], [-6.4, 0.3, 0.9], [7.3, 0, 1.1], [6.4, 0.1, 0.9], [7.7, 2.6, 0.9], [-6.6, 6.9, 1.1], [-5.6, 7.1, 0.8], [7.4, 5.2, 1.1], [7.0, 6.6, 0.9], [4.5, 7.7, 0.5],
    ...OUTSIDE.map((id) => [PLACES[id][0], PLACES[id][1], 0.42] as const),
  ],
  more: { safe: true }, rests: [[2.6, 4.4, 0.1]],
  doors: [['capela', -4.5, -6.95, 0.3], ['bosque', 0, R - 1.2, 0]],
  folk: [...OUTSIDE.map((id) => [id, PLACES[id][0], PLACES[id][1]] as const), ['lua', 0, -7.6]],
};

/** O que é miúdo ou aceso vai na grade fina; parede, telhado e toldo, na do cenário. */
const SMALL = /^(gente|vitral|vidro|cristal|ferragem|janela|porta|travessa|lenha|canal)/;

/** O ar da praça, que também alcança a estrada até ela. */
export const REFUGIO_AIR: Air = {
  // Sol baixo, vindo da esquerda: tudo na praça tem uma sombra comprida.
  sun: { color: '#ffbe86', intensity: 2.7, from: [-3.1, 2.7, 4.4] }, sky: { color: '#7f86c8', ground: '#5a4744', intensity: 0.7 }, fill: { color: '#6d78c4', intensity: 0.2 },
  wet: 0.25, rain: 0, wind: [0.5, -0.2], fog: { density: 0.07, height: 0.8, patches: 0.6, color: '#c79a86' },
  grade: { saturation: 1.03, contrast: 1.05, light: [1.04, 1, 0.95], shadow: [0.012, 0.004, 0.03] }, shafts: 0.32, halos: 0.9, lamp: 0.35,
};

export function refugio(engine: AsciiEngine, model: Model): Realm {
  const site = new Site(engine, LAYOUT), put = <T extends Object3D>(o: T, u: number, v: number, turn = 0): T => site.mount(o, u, v, FACING + turn, 0, SMALL, /^(vitral|vidro|janela|canal)/);
  site.ground('grama-outono', [
    { material: 'praca-ouro', seed: 4, points: [[0, 22, 1.5], [0.3, 14, 1.4], [0, 8, 1.6]] }, { material: 'praca-ouro', seed: 7, points: [[-4, -9.5, 1.3], [-3.4, -7, 1.4], [-2.4, -4, 1.4]] }, { material: 'praca-ouro', seed: 9, points: [[6.4, -9, 1.7], [5.6, -7, 1.6], [4, -4, 1.5]] },
  ], [{ material: 'praca-ouro', u: 0, v: 0, r: R + 0.3, seed: 2 }]);
  // Um canal raso dá a volta na praça e guarda o céu e as luzes.
  site.lay(annulus(3.36, 3.9, 'canal'), 0, -1.2, 0, 'scenery', 0.012);
  site.lay(annulus(3.9, 4.06, 'friso-torre'), 0, -1.2, 0, 'scenery', 0.014);
  site.lay(annulus(3.2, 3.36, 'friso-torre'), 0, -1.2, 0, 'scenery', 0.014);
  const well = fountain();
  put(well.object, 0, -1.2);
  site.lay(well.water, 0, -1.2, FACING);

  const temple = church(), tower = babel(4.6);
  put(temple.object, -4.9, -8.3, 0.3);
  put(tower.object, 7.6, -12.4, -0.32);

  // Ourives à esquerda, armeiro à direita com a forja do lado, cravadora mais à frente.
  put(stall('toldo-vinho').add(jewels()), -7, 0.2, 0.42);
  put(stall('toldo-azul'), 6.9, 0, -0.42);
  put(stall('toldo-musgo').add(sockets()), -6.2, 6.9, 0.5);
  put(stall('toldo-vinho').add(vials()), 7.5, 5.6, -0.75);
  put(cauldron(), 4.5, 7.7);
  site.light(brazier(9, { height: 0.12, intensity: 8, distance: 7 }), 4.5, 7.7);
  put(anvil(), 6.3, 2.6, 0.5);
  put(armorStand('gente-ferro', 'gente-ouro'), 7.7, 2.5, -0.5);
  put(armorStand('gente-couro', 'gente-ferro'), 8.6, 1.9, -0.6);
  put(barrel(), -8.6, 1.7);
  put(barrel(0.6, 0.21), 8.7, 1);
  const forge = site.light(brazier(5, { height: 0.72, intensity: 8, distance: 7 }), 5.7, -0.9), warm = (u: number, v: number) => site.light(lamp(2.1, 'vidro-quente', '#ffb066', 7, 7), u, v, FACING);
  forge.object.scale.setScalar(1.15);
  // Os dois de fora só têm o vidro aceso: um está na luz da igreja, o outro na do caldeirão, e na tela cabem dez luzes.
  for (const [u, v] of [[-1.9, -7.2], [2.6, 8.7]] as const) { const l = lamp(2.1, 'vidro-quente', '#ffb066', 7, 7); l.light.visible = false; put(l.object, u, v); }
  warm(2.3, -7.2); warm(-1.9, 8.6);
  // Varais de luz, da igreja à torre e por cima das barracas.
  const at = (u: number, v: number, y: number) => { const p = site.at(u, v), o = site.at(0, 0); return new Vector3(p.x - o.x, y, p.z - o.z); };
  for (const [a, b, n] of [[at(-3.9, -6.9, 4.1), at(0, -8.6, 4.4), 7], [at(0, -8.6, 4.4), at(4.2, -7.7, 4.1), 7], [at(-8.3, -0.6, 3.3), at(-5.4, -6.6, 3.9), 9]] as const) site.lay(garland(a, b, n), 0, 0, 0, 'detail');

  // Casas ao longe, árvores de outono e mato na beira.
  site.home(house({ width: 3.4, length: 3, walls: 2.4, roof: 1.6 }), -12.6, -4.8, FACING + 0.35);
  site.home(house({ width: 3.2, length: 3, walls: 2.3, roof: 1.5, skin: 'tabua-velha', shutters: false }), 13.4, -2.6, FACING - 0.4);
  site.build(fence([[0, 0], [2.2, 0.2], [4.4, 0]]), 6, 10.6);
  site.build(fence([[0, 0], [2.2, -0.2], [4.4, 0.1]]), -10.4, 10.4);
  const trees: Object3D[] = [], kinds = [dress(tree(7, 3.6, 3), { folha: 'folha-outono' }), dress(tree(19, 4, 3), { folha: 'folha-rubra' }), dress(tree(31, 3.3, 3), { folha: 'folha-outono' })];
  const taken: [number, number][] = [[-4.9, -9], [-4.9, -12], [-7.6, -9.5], [7.6, -12], [4, -11], [11, -10], [7.6, -16], [-12.6, -5.6], [13.4, -3.4], [0, 14], [0, 18], [0, -9]];
  site.scatter(20, 5, [-22, 22, -18, 16], 3.4, 4, (u, v, i) => { trees.push(site.plant(kinds[i % 3]!.clone(), u, v, i * 1.9, 0.9 + 0.3 * wild(i))); }, taken);
  site.scatter(18, 44, [-18, 18, -4, 13], 1.6, 0.5, (u, v, i) => { site.plant(i % 4 ? bush(i + 3, 0.44) : rocks(i + 9, 0.42), u, v); }, taken);
  site.scatter(16, 71, [-15, 15, -3, 12], 1, 0.2, (u, v, i) => { site.plant(flowers(i + 2, i % 2 ? 'amarela' : 'branca', 8, 0.6), u, v); }, taken);
  site.scatter(26, 93, [-18, 18, -3, 12], 0.9, 0.2, (u, v, i) => { site.plant(grass(i, 0.3), u, v); }, taken);
  site.shed(trees);

  const people = OUTSIDE.map((id) => { const [u, v, turn] = PLACES[id], { x, z } = site.at(u, v), p = person(model, id, x, z, FACING + turn); engine.add(p.root, { layer: 'character', material: byName }); engine.contact(p.root, 0.42, 0.5); site.roots.push(p.root); return p; });
  const realm = site.finish(REFUGIO_AIR, [{ at: site.at(1.4, -4.2), up: 1.6, zoom: 88 }]);
  return {
    ...realm, zoom: [124, 124],
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      for (const p of people) p.update(dt, hero);
      // O sino mal se mexe: é o vento.
      temple.bell.rotation.z = 0.05 * Math.sin(time * 1.3);
      temple.light.intensity = 9 * (1 + 0.05 * Math.sin(time * 0.9));
    },
  };
}
