/** O Bosque das Folhas: uma região inteira de outono parado. O que há nela está em `src/world/bosque.ts`; aqui se monta o que se vê. */
import { GATES } from '../../world/heirs';
import { palco } from './palco';
import { boat, cart, Crows, haystack, scarecrow, shrine } from '../../models/life';
import { rainVillage, VILA_AIR } from './chuva';
import { AMPARO, FELLING, LOOKOUT } from '../../world/amparo';
import { CROW } from '../../world/crowford';
import { CROWFOLK, CROWFORD_AIR, starCity } from './crowford';
import { AMPARO_AIR, VALEFOLK, valley } from './amparo';
import { CIDADE_AIR, CITIZENS, steamCity } from './cidade';
import { BREJO_AIR, eastside, ESCURO_AIR } from './leste';
import { lar, LAR_HAVEN, LAR_MARKS } from './lar';
import { DEED_MARKS, provas } from './provas';
import { MIRE } from '../../world/leste';
import { HOME } from '../../world/gather';
import { DRY, FIELDS, FLOCKS, GRAVES, LEAVINGS, OLD_MILL, PASS, REFUGE, SOUTH, VILLAGE } from '../../world/bosque';
import type { Model } from '../../models/cast';
import { LAKE, pass } from './passo';
import { GATEYARD, southGate } from './portao';
import { haven, NEIGHBORS, REFUGIO_AIR } from './refugio';
import { LAND_GUARDS } from '../guardians';
import { CylinderGeometry, type Object3D, Shape, ShapeGeometry, Vector2 } from 'three';
import { part } from '../../models/lamps';
import type { AsciiEngine } from '../../engine';
import { Kit } from '../../models/kit';
import { barrel, bridge, fence, house, well, woodpile } from '../../models/buildings';
import { bareTree, brokenBridge, cisternHouse, mineMouth, skyRope, signpost, wheat, windmill } from '../../models/countryside';
import { lamp } from '../../models/lamps';
import { bush, flowers, grass, lilies, natureLayer, pebbles, reeds, rocks, tree } from '../../models/nature';
import { BOSQUE, bosqueLand, FALL, TEMPLE } from '../../world/bosque';
import { CITY } from '../../world/cidade';
import { bare, column } from '../arena';
import { createFall, FALL_LOOK, slopeWoods } from '../../demo/scene';
import { snowfall, snowyPine } from '../../models/highland';
import { type Bed, drift, foamLines, gravel, LEVEL, riverStones, stoneFoam } from '../../models/river';
import { type Air, byName, dress, FACING, frame, HOUSE, type Layout, type Realm, Site, Tiles, wild } from './common';
import { type Nursery, Terrain } from './terra';

const spot = (id: string) => BOSQUE.marks.find((m) => m.id === id)!.at;
export const LAYOUT: Layout = {
  id: 'bosque', origin: BOSQUE.origin,
  path: BOSQUE.roads[0]!.points.slice(1, -1).map(([u, v, half]) => [u, v, half] as const),
  arena: [...TEMPLE.at, TEMPLE.r],
  ambush: { at: [2.4, 2.8], wake: 0, foes: [] },
  pillars: [[-16.4, 2.4, 0.5], [-9.2, -2.6, 0.5]],
  waves: [['guerreiro', 'guerreiro', 'guerreiro'], ['guerreiro', 'lanceiro', 'guerreiro', 'guerreiro', 'guerreiro']],
  more: { boss: LAND_GUARDS.espantalho, climb: true, land: bosqueLand, camps: bosqueLand.camps, rounds: bosqueLand.rounds, tier: { life: 1.9, harm: 1.6, gain: 1.5, nerve: 1.9 } },
  // O primeiro fica na beira do lago; os outros, ao longo das estradas.
  rests: BOSQUE.marks.filter((m) => m.kind === 'pouso').map((m, i) => [...m.at, i ? 0.45 - 0.2 * i : 0.35] as const),
  doors: [['mina', 99, 62.6, 0], ['cisterna', 12, 187.6, 0], ['pomar', -116, 112, 0], ['casa', 112.7, 263.5, 0], ['capela', REFUGE.at[0] - 4.5, REFUGE.at[1] - 6.95, 0.3], ['lua', PASS.stairs[0], PASS.stairs[1] + 0.9, 0, 'lago-gelado']],
  field: 'templo', fields: [GATEYARD, LAKE], havens: [[REFUGE.at[0], REFUGE.at[1], REFUGE.r + 3], [CITY.at[0], CITY.at[1] + 10, 44], [AMPARO.at[0], AMPARO.at[1], 33], [CROW.at[0], CROW.at[1] + 2, 38], LAR_HAVEN],
  folk: [...NEIGHBORS, ...CITIZENS, ...VALEFOLK, ...CROWFOLK.map(([id, u, v]) => [id, u, v] as const), ['degelo', ...PASS.thaw], ['seco', ...DRY.at], ['arvore', ...spot('arvore')], ['moinho', 36, 107.6], ...DEED_MARKS, ...LAR_MARKS, ...GATES.map((g) => [g.id, ...g.at] as const)],
};
/** A laje do lago, a partir da queda. */
const PERCH = [-0.55, 4.35] as const;

/** O ar do Bosque, e de toda estrada que não é de um vizinho: o sol de outono, baixo e dourado. */
export const BOSQUE_AIR: Air = {
  sun: { color: '#ffd3a0', intensity: 3.3, from: [-5, 3.7, 1.6] }, sky: { color: '#7d92cc', ground: '#5d5648', intensity: 0.76 }, fill: { color: '#8f8fc4', intensity: 0.4 },
  wet: 0, rain: 0, wind: [0.5, -0.15], fog: { density: 0.05, height: 0.6, patches: 0.4, color: '#8d92b4' },
  grade: { saturation: 0.95, contrast: 1.08, light: [1.02, 1, 0.97], shadow: [0.008, 0.012, 0.045] }, shafts: 0.1, halos: 0.3, lamp: 0.2, open: 1,
};

/** A queda e a água em volta dela, só em forma: servem à cena e a quem confere que ninguém anda sobre ela. */
/** O ar da vila, mais aberto que o da rua estreita da Praça do Portal: aqui o céu alcança o chão. */
export const RAINY: Air = { ...VILA_AIR, /* A nuvem tapa metade do céu: a noite chega mais fraca, sobre um dia que já era escuro. */ open: 0.5, sun: { ...VILA_AIR.sun, intensity: 2.3 }, sky: { ...VILA_AIR.sky, color: '#6480c4', intensity: 0.72 }, lamp: 0.5 };

export function lake() {
  const at = frame(LAYOUT.origin), foot = at(...FALL), fall = createFall([foot.x, foot.z]), bed: Bed = BOSQUE.streams[0]!.bed.slice(0, 9).map(([u, v, half, speed]) => { const { x, z } = at(u, v); return [x, z, half, speed]; });
  const way = {
    shore: (x: number, z: number) => bosqueLand.shore(x, z),
    current(x: number, z: number) { const s = bosqueLand.streams.near(x, z); return new Vector2(s.dx, s.dz).multiplyScalar(s.edge < 0 ? s.speed : 0); },
  };
  return { fall, bed, pond: at(...BOSQUE.pond!.at), way };
}

export function bosque(engine: AsciiEngine, model: Model): Realm {
  const site = new Site(engine, LAYOUT), [au, av, r] = LAYOUT.arena;
  // O lago: a queda desce da montanha, enche o poço e sai pela direita, longe do caminho.
  const [fu, fv] = FALL, { fall, bed, pond, way } = lake();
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
  // O chão, a água, as estradas e tudo o que nasce, montado conforme ele anda.
  const autumn = (o: Object3D) => dress(o, { folha: 'folha-outono' }), red = (o: Object3D) => dress(o, { folha: 'folha-rubra' });
  const nursery: Nursery = {
    arvore: [autumn(tree(3, 4, 3)), red(tree(9, 3.6, 3)), autumn(tree(14, 4.4, 3)), tree(21, 3.8, 3), red(tree(27, 3.3, 3)), autumn(tree(33, 4.2, 3)), autumn(tree(41, 4.6, 3)), red(tree(52, 4, 3))],
    moita: [2, 3, 5, 8, 11].map((i) => dress(bush(i, 1), { arbusto: i % 2 ? 'folha-outono' : 'arbusto' })), pedra: [4, 7, 12, 19].map((i) => rocks(i, 1)),
    capim: [1, 2, 3, 4, 6, 8].map((i) => dress(grass(i, 1), { capim: 'capim-seco' })), flor: [1, 2, 3].map((i) => flowers(i, i % 2 ? 'amarela' : 'branca', 7, 1.6)), seixo: [7, 14].map((i) => pebbles(i, 7, 2)),
  };
  /** O que nasce na neve: pinheiro carregado, pedra coberta e pouca coisa mais. */
  const frost = (o: Object3D) => dress(o, { pedra: 'pedra-neve', seixo: 'pedra-neve' }), winter: Nursery = {
    arvore: [snowyPine(31, 4.4), snowyPine(43, 3.6), snowyPine(57, 5), snowyPine(63, 3.1), snowyPine(71, 4.7)], moita: [7, 9, 13].map((i) => frost(rocks(i, 0.8))), pedra: [5, 8, 15].map((i) => frost(rocks(i, 1))), capim: [], flor: [], seixo: [3, 9].map((i) => frost(pebbles(i, 5, 1.6))),
  };
  const terrain = new Terrain(engine, bosqueLand, { ground: 'grama-outono', stone: ['penhasco', 'penhasco-neve'], water: 'riacho', nursery, foam: fall.foam, white: { ground: 'nevado', nursery: winter } }, site.roots);
  site.lay(part(disc(r + 0.3, 3), 'ruina'), au, av, 0, 'scenery', 0.006);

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
  // Pontes: cada uma atravessada no riacho dela.
  for (const b of bosqueLand.bridges) { if (b.id === 'ponte-ferro') continue; const o = b.gap ? brokenBridge(b.length, b.width, b.gap) : bridge(b.length, b.width); o.position.set(b.x, 0, b.z); o.rotation.y = Math.atan2(-b.dz, b.dx); site.raw(o, { material: byName, layer: 'detail' }); }
  // Vaus: pedras baixas de uma margem à outra.
  for (const f of BOSQUE.fords) {
    const c = site.at(...f.at), s = bosqueLand.streams.near(c.x, c.z), all = Array.from({ length: 7 }, (_, i) => { const k = (i / 6 - 0.5) * 2 * (s.half - 0.1), side = 0.5 * (wild(i * 3) - 0.5); return { x: c.x + s.dz * k + s.dx * side, z: c.z - s.dx * k + s.dz * side, r: 0.24 + 0.12 * wild(i) }; });
    site.raw(riverStones(all), { material: 'pedra-rio' });
  }
  // O moinho, a casa do moleiro e o trigal que ninguém ceifou.
  const mill = windmill(), [mu, mv] = [36, 104.8];
  site.screen(site.build(mill.object, mu, mv, FACING), mu, mv + 1.6, 3.4, 3.2, 6.4);
  site.screen(site.home(house({ width: 3.5, length: 3.4, walls: 2.4, roof: 1.6 }), 27.4, 107.2).object, 27.4, 107.2, 3.5, 3.4, 4 * HOUSE.y);
  site.build(well(), 30.2, 109.4);
  for (const [o, u, v] of [[barrel(), 33.4, 106.9], [barrel(0.6, 0.21), 33, 107.3], [woodpile(3), 24.4, 107.4]] as const) site.build(o, u, v);
  const clear = (cu: number, cv: number) => (x: number, z: number) => { const p = site.at(cu + x, cv + z); return bosqueLand.roads.near(p.x, p.z).edge < 0.7 || bosqueLand.shore(p.x, p.z) < 1; };
  for (const [u, v, w, d] of FIELDS) site.raw(place(wheat(w, d, clear(u, v)), site.at(u, v)), { material: byName, layer: 'detail', castShadow: false });
  site.build(fence([[0, 0], [2.4, 0.1], [4.8, 0], [7.2, 0.1]]), 9, 109.6);
  site.build(fence([[0, 0], [2.4, -0.1], [4.8, 0]]), 40.2, 111.8);
  // O outro moinho, o velho: um dia as pás dele já tinham parado.
  const old = windmill();
  old.turn(0.95);
  site.screen(site.build(old.object, ...OLD_MILL, FACING + 0.3), OLD_MILL[0], OLD_MILL[1] + 1.6, 3.4, 3.2, 6.4);
  // O que as pessoas deixaram, e quem ficou com o lugar.
  const made = { espantalho: scarecrow, feno: haystack, carroca: cart, nicho: shrine, barco: boat } as const;
  for (const [kind, u, v, turn] of LEAVINGS) { site.build(made[kind](), u, v, FACING + turn, kind === 'feno' ? 'scenery' : 'detail'); if (kind === 'nicho') site.light(lamp(0.42, 'vidro-quente', '#ffb066', 3.4, 5), u + 0.62, v + 0.2, FACING + turn); }
  const flocks = FLOCKS.map(([u, v, count], i) => { const p = site.at(u, v); return new Crows(p, count, i * 13 + 5, site.rise(p.x, p.z)); });
  for (const f of flocks) site.raw(f.object, { material: 'corvo', layer: 'detail', castShadow: false });
  // A boca da mina.
  site.build(mineMouth(), 99, 59.4, FACING, null);
  for (const s of [-4.2, 4.4]) site.light(lamp(1.7, 'vidro-quente', '#ffb066', 7, 7), 99 + s, 63.3, FACING);
  // A casa da cisterna, meio enterrada, com a escada que desce.
  site.screen(site.build(cisternHouse(), 12, 184.6, FACING, null), 12, 186.3, 4.4, 3.8, 2.6);
  for (const s of [-2.6, 2.6]) site.light(lamp(1.3, 'vidro-frio', '#7fc4ff', 3, 5), 12 + s, 187.2, FACING);
  // A corda que sobe para o pomar, e o buraco de onde ele saiu.
  site.lay(part(disc(4.6, 4), 'terra'), -116, 110, 0, 'scenery', 0.005);
  site.build(skyRope(), -116, 110.6, FACING, 'detail');
  rainVillage(site, disc);
  const square = haven(site, model, (r, seed) => part(disc(r, seed), 'praca-ouro'));
  const city = steamCity(site, model, () => !!realm.place.freed?.('pagina:lampioes'));
  const east = eastside(site, disc);
  const deeds = provas(site), scene = palco(site), plots = lar(site);
  const vale = valley(site, model, disc, (page) => !!realm.place.freed?.(`pagina:${page}`), () => bosqueLand.quests('toco'));
  const crow = starCity(site, model, (page) => !!realm.place.freed?.(`pagina:${page}`));
  southGate(site, disc);
  const cold = pass(site, disc, () => !!realm.place.freed?.('neve'));
  // Os túmulos da Vigília: lajes de pé, tortas, cada uma com a sua altura.
  { const stones = new Kit(); const mid = [-172, 234] as const; for (const [u, v, turn, tall] of GRAVES) stones.within(turn, u - mid[0], v - mid[1], (b) => { b.box(wild(u) < 0.5 ? 'muro' : 'muro-claro', -0.3, 0, -0.09, 0.3, tall, 0.09); b.box('muro', -0.38, 0, -0.16, 0.38, 0.12, 0.2); if (wild(u * 3 + v) < 0.3) b.box('muro-claro', -0.09, tall, -0.07, 0.09, tall + 0.34, 0.07); }); for (const m of stones.build()) site.build(m, mid[0], mid[1], FACING, 'scenery'); }
  for (const [u, v] of [[-166.4, 226.6], [-176.4, 241]] as const) site.light(lamp(1.1, 'vidro-frio', '#7fc4ff', 4, 6), u, v, FACING);
  // Placas nas encruzilhadas, viradas para quem vem.
  for (const [u, v, ...ways] of [[4, 21.6, 1, -1], [21.6, 92.6, 1, -1], [-59.6, 42, 1, -1], [108.4, 230.4, 1], [-124.4, 26.2, -1], [60.6, 124, -1], [-158.6, 45.4, 1, -1], [98.4, 334, 1], [66.8, 393.4, -1], [-150.6, 258, -1], [60.4, 105.6, 1]] as const) site.build(signpost(...ways), u, v);
  // A árvore que se procura: a única sem folhas, num chão que as outras não tocam.
  const [tu, tv] = spot('arvore');
  site.lay(part(disc(6.6, 9), 'terra'), tu, tv - 1.4, 0, 'scenery', 0.005);
  site.raw(place(bareTree(), site.at(tu, tv - 1.6), FACING, site.rise(site.at(tu, tv).x, site.at(tu, tv).z)), { material: 'casca-nua', layer: 'scenery' });
  // Folhas ao vento, poucas e devagar: balançam de um lado para o outro enquanto descem.
  let free = 0;
  const drop = new Tiles(16, { count: 34, period: 11, steps: 26, glyphs: "*o+~'", colors: ['#e0a04f', '#c9723c', '#b5523d', '#e6c06a'], size: [1.3, 2.1], turn: 0.7, glow: 0.8, tint: 0.3, plate: 0.2, full: 90 },
    (q, t) => { const sway = Math.sin(t * 15 + q(1) * 6) * 0.03; return [q(2) - 0.5 + t * 0.09 + sway, 5.2 * (1 - t), q(3) - 0.5 - t * 0.03 - sway * 0.7, Math.min(1, t * 8, (1 - t) * 10)]; });
  // O vento traz folhas compridas de um lado ao outro, devagar, em ondas: umas vêm altas, outras quase raspam a água.
  const gust = new Tiles(18, { count: 58, period: 17, steps: 30, glyphs: "*o~+", colors: ['#f0a848', '#d8683a', '#c04a3c', '#f2cc72'], size: [2.1, 3.5], turn: 0.9, glow: 1, tint: 0.25, plate: 0.2, full: 90 },
    (q, t) => { const rush = t + 0.05 * Math.sin(t * 9 + q(1) * 6), up = 0.35 + 2.6 * q(4) + 0.5 * Math.sin(t * 11 + q(5) * 6) * (0.4 + q(6)); return [q(2) - 0.5 + rush * 0.62, up * (1 - 0.35 * t), q(3) - 0.5 - rush * 0.34 + 0.03 * Math.sin(t * 13 + q(1) * 9), Math.min(1, t * 7, (1 - t) * 7)]; });
  // Na serra não há de onde caírem, e com o outono acabado só o vento ainda traz uma ou outra.
  const town = site.at(CITY.at[0], CITY.at[1] + 14), vale0 = site.at(AMPARO.at[0], AMPARO.at[1]);
  drop.share = gust.share = (at) => (1 - cold.near(at)) * (1 - 0.85 * free) * Math.min(1, Math.max(0.06, (Math.hypot(at.x - town.x, at.z - town.z) - 46) / 22)) * Math.min(1, Math.max(0, (Math.hypot(at.x - vale0.x, at.z - vale0.z) - 24) / 14));
  site.swarm(drop);
  site.swarm(gust);
  const realm = site.finish(BOSQUE_AIR, [{ at: site.at(fu + PERCH[0], fv + PERCH[1]), up: 1.4, zoom: 120 }, { at: site.at(au, -1), up: 1.2, zoom: 96 }]);
  const heard: 'corvo'[] = [];
  let spin = 0.42, calm = 0, clearing: Air = RAINY;
  const { shelter } = engine.weather.rain, dry = site.at(...DRY.at);
  return {
    // Mais longe que num corredor: numa terra aberta é preciso ver em volta.
    ...realm, terrain, heard, zoom: [138, 146],
    scenes: { vila: { at: site.at(VILLAGE.at[0] - 1.4, VILLAGE.at[1] + 3.4), up: 1.2, zoom: 100 }, passo: { at: site.at(PASS.hut[0] - 2.2, PASS.hut[1] + 2.6), up: 1.4, zoom: 118 }, crowford: { at: site.at(CROW.at[0] - 2, CROW.at[1] + 5), up: 3, zoom: 70 }, amparo: { at: site.at(AMPARO.at[0] - 1.6, AMPARO.at[1] + 3.4), up: 1.4, zoom: 88 }, cidade: { at: site.at(CITY.at[0] - 3, CITY.at[1] + 5), up: 2.2, zoom: 74 }, refugio: { at: site.at(REFUGE.at[0] + 1.4, REFUGE.at[1] + 3.4), up: 1.6, zoom: 88 } },
    // Perto das saídas o tempo já é o do vizinho: a chuva começa antes da Vila.
    // O temporal inteiro cobre também a Várzea Alagada, a cinquenta metros da praça.
    near: [{ at: bosqueLand.mark('vila'), r: 98, core: 62, most: 1, get air() { return clearing; }, place: 'vila' }, { at: bosqueLand.mark('refugio'), r: 46, core: 15, most: 1, air: REFUGIO_AIR, place: 'refugio' }, { at: site.at(CITY.at[0], CITY.at[1] + 14), r: 82, core: 50, most: 1, air: CIDADE_AIR, place: 'cidade' }, { at: bosqueLand.mark('brejo'), r: 34, core: 17, most: 1, air: BREJO_AIR, place: 'bosque' }, { at: bosqueLand.mark('cerco'), r: 31, core: 17, most: 1, air: ESCURO_AIR, place: 'bosque' }, { at: bosqueLand.mark('praca'), r: 40, core: 24, most: 1, air: ESCURO_AIR, place: 'bosque' }, { at: bosqueLand.mark('amparo'), r: 46, core: 27, most: 1, air: AMPARO_AIR, place: 'amparo' }, { at: site.at(CROW.at[0], CROW.at[1] + 2), r: 62, core: 34, most: 1, air: CROWFORD_AIR, place: 'crowford' }, ...['portas', 'fornos', 'treze'].map((id) => ({ at: bosqueLand.mark(id), r: 42, core: 24, most: 1, air: CROWFORD_AIR, place: 'passo' as const })), { at: bosqueLand.mark('passo'), r: 0, most: 1, get air() { return cold.air; }, place: 'passo', near: cold.near }],
    // Perto do que é grande, o quadro abre: a cachoeira, o moinho, a boca da mina e a árvore.
    views: [
      { at: bosqueLand.mark('ferro'), r: 24, zoom: 108, up: 2, lift: 0.6 }, { at: bosqueLand.mark('linha'), r: 18, zoom: 110, up: 2, lift: 0.6 }, { at: site.at(...MIRE.outfall.slice(0, 2) as [number, number]), r: 7, zoom: 94, up: 2.2, lift: 0.8 },
      { at: site.at(CITY.at[0] + 1, CITY.at[1] - 5.6), r: 3.4, zoom: 50, up: 9.5, lift: 6.5 },       { at: site.at(CITY.at[0], CITY.at[1]), r: 11, zoom: 62, up: 6.4, lift: 3.4 }, { at: site.at(CITY.at[0] - 27, CITY.at[1]), r: 16, zoom: 76, up: 4.4, lift: 2.2 }, { at: site.at(CITY.at[0] + 28, CITY.at[1]), r: 16, zoom: 74, up: 4.4, lift: 2.2 },
      { at: site.at(CITY.at[0] - 25, CITY.at[1] + 26), r: 14, zoom: 88, up: 2.4, lift: 1.2 }, { at: site.at(CITY.at[0] + 25, CITY.at[1] + 26), r: 14, zoom: 88, up: 2.4, lift: 1.2 }, { at: site.at(CITY.at[0], CITY.at[1] + 24), r: 10, zoom: 72, up: 4.6, lift: 2 }, { at: site.at(CITY.at[0], CITY.at[1] + 38), r: 6, zoom: 84, up: 2, lift: 0.8 }, { at: site.at(CITY.at[0] - 16, CITY.at[1] + 48), r: 9, zoom: 92, up: 2.4, lift: 1 },
      { at: site.at(CROW.at[0], CROW.at[1] - 13), r: 6, zoom: 60, up: 7.4, lift: 4.6 }, { at: site.at(CROW.at[0], CROW.at[1]), r: 12, zoom: 68, up: 5, lift: 2 }, { at: site.at(CROW.at[0] - 16, CROW.at[1] - 3), r: 9, zoom: 82, up: 3.6, lift: 1.6 }, { at: site.at(CROW.at[0] + 16, CROW.at[1] - 3), r: 9, zoom: 82, up: 3.6, lift: 1.6 },
      { at: site.at(AMPARO.at[0], AMPARO.at[1] + 1), r: 11, zoom: 92, up: 1.4, lift: 0.6 }, { at: site.at(...LOOKOUT), r: 4.6, zoom: 92, up: 0.8, lift: 0.4 }, { at: site.at(FELLING.stump[0], FELLING.stump[1] + 2), r: 12, zoom: 90, up: 1.4, lift: 0.8 },
      { at: site.at(20.2, 3), r: 4.6, zoom: 84, up: 3.6, lift: 1.4 }, { at: site.at(mu, mv + 5), r: 6, zoom: 92, up: 2.4, lift: 0.8 }, { at: site.at(HOME.at[0], HOME.at[1] + 1), r: 10, zoom: 104, up: 1.2, lift: 0.4 }, { at: site.at(OLD_MILL[0], OLD_MILL[1] + 5.4), r: 5, zoom: 92, up: 2.4, lift: 0.8 }, { at: site.at(...VILLAGE.at), r: 9, zoom: 100, up: 0.8, lift: 0.2 }, { at: site.at(REFUGE.at[0] + 3, REFUGE.at[1] - 5.4), r: 4.6, zoom: 78, up: 3.4, lift: 1.2 }, { at: site.at(...REFUGE.at), r: 9.4, zoom: 112, up: 0.6, lift: 0.2 }, { at: site.at(...SOUTH.at), r: 7, zoom: 104, up: 0.8, lift: 0.3 }, { at: site.at(PASS.stairs[0], PASS.stairs[1] + 2.4), r: 5, zoom: 84, up: 3, lift: 1.6 }, { at: site.at(...PASS.lake), r: 8, zoom: 98, up: 0.8, lift: 0.2 }, { at: site.at(99, 64), r: 4.2, zoom: 112, up: 1.6, lift: 0.4 }, { at: site.at(-116, 112.6), r: 5, zoom: 88, up: 3.4, lift: 1.2 }, { at: site.at(12, 188.4), r: 4.4, zoom: 112, up: 1.2, lift: 0.3 }, { at: site.at(tu, tv + 0.6), r: 6.4, zoom: 88, up: 2.6, lift: 0.8 }],
    lamps: east.lamps,
    update(time, dt, hero, hour) {
      realm.update(time, dt, hero, hour);
      square(time, dt, hero);
      city(time, dt, hero, hour);
      cold.update(time, dt, hero);
      east.update(time, dt, hero);
      deeds.update(time, dt);
      scene.update(time, dt);
      plots(time, dt, hero);
      vale(time, dt, hero);
      crow(time, dt, hero);
      for (const f of flocks) if (f.update(time, dt, hero)) heard.push('corvo');
      const { target } = engine.camera;
      terrain.around(target.x, target.z, dt === 0);
      terrain.part(hero.x, hero.z, dt === 0 ? Infinity : dt);
      // O moinho está parado com o resto. Colhido o dom, o vento volta e ele gira.
      const done = realm.place.freed?.() ? 1 : 0;
      // Quem chega com o dom já colhido encontra o lugar mudado; quem colhe agora vê acontecer.
      if (dt === 0) free = done; else free += Math.min(Math.abs(done - free), dt / 9) * Math.sign(done - free);
      terrain.shed(free);
      // Colhido o dom da vila, a chuva para aos poucos, e o chão seca depois dela.
      const over = realm.place.freed?.('chuva') ? 1 : 0;
      if (dt === 0) calm = over; else calm += Math.min(Math.abs(over - calm), dt / 10) * Math.sign(over - calm);
      if (clearing === RAINY ? calm > 0 : clearing.rain !== RAINY.rain * (1 - calm)) clearing = calm > 0 ? { ...RAINY, open: RAINY.open! + (1 - RAINY.open!) * calm, rain: RAINY.rain * (1 - calm), wet: RAINY.wet * (1 - 0.55 * calm), fog: { ...RAINY.fog, density: RAINY.fog.density * (1 - 0.6 * calm) }, sky: { ...RAINY.sky, intensity: RAINY.sky.intensity * (1 + 0.5 * calm) } } : RAINY;
      shelter.set(dry.x, dry.z, DRY.r);
      mill.turn((spin += dt * (0.55 * free + 0.012 * Math.sin(time * 0.7))));
    },
  };
}
/** Uma mancha redonda de chão, de beira irregular. */
function disc(r: number, seed: number) {
  const edge = new Shape(Array.from({ length: 80 }, (_, k) => { const a = (k / 80) * Math.PI * 2, d = r * (1 + 0.045 * Math.sin(a * 5 + seed) + 0.03 * Math.sin(a * 11 + seed * 2)); return new Vector2(Math.cos(a) * d, Math.sin(a) * d); }));
  return bare(new ShapeGeometry(edge).rotateX(-Math.PI / 2));
}
const place = <T extends Object3D>(o: T, { x, z }: { x: number; z: number }, turn = FACING, y = 0): T => { o.position.set(x, y, z); o.rotation.y = turn; return o; };
