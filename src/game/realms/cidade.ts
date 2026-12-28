/** A Cidade do Vapor, no mesmo chão do Bosque: a avenida, a praça da água morna, a Casa das Caldeiras, o mercado de vidro, o cais e o parque do outro lado do rio. */
import { type Object3D, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { bandstand, banner, bench, boilerHouse, CITY_MATERIALS, coffeeCart,  gasLamp, glassMarket, ironBridge, kiosk, postbox, quay, stakes, steam, steamCar, steamPipe, streetClock, streetTree, tent, terrace, warmSpring, works } from '../../models/city';
import { barrel } from '../../models/buildings';
import type { Model } from '../../models/cast';
import { type FolkId, outfitOf, person } from '../../models/folk';
import { CITY_CLOTHS, PASSERS, strollers } from '../../models/townsfolk';
import { Kit } from '../../models/kit';
import { part } from '../../models/lamps';
import { bush, tree } from '../../models/nature';
import { bunting, CONFETTI, confettiPath, litter, PAPER_MATERIALS, ribbon, streamers } from '../../models/paper';
import { BANDSTAND, BENCHES, BOILERS, CANAL, CITY, CITY_FOLK, MARKET, PAIR, ROAD_LAMPS, SIEGE, SPRING, STREET, STREET_TREES, STREETLAMPS, STROLLS, tallOfTerrace, TERRACES, WORKS } from '../../world/cidade';
import { bosqueLand } from '../../world/bosque';
import { bare } from '../arena';
import type { Spot } from '../place';
import { type Air, annulus, byName, FACING, type Site, Tiles } from './common';

/** Entram no fim da fila de materiais: é pelo lugar nela que se sorteiam as letras, e os outros lugares ficam como eram. */
export const CITY_DEFS = { ...CITY_MATERIALS, ...CITY_CLOTHS, ...PAPER_MATERIALS };
const [CU, CV] = CITY.at;
/** Com quem se fala na cidade, nas medidas da terra. */
export const CITIZENS = (Object.entries(CITY_FOLK) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v]]) => [id, CU + u, CV + v] as const);

/** Fim de tarde com o ar cheio de vapor: o céu verde-acinzentado, o sol baixo cor de cobre, e a luz de gás já acesa. */
export const CIDADE_AIR: Air = {
  sun: { color: '#ffc48e', intensity: 2.2, from: [-4.4, 3, 4] }, sky: { color: '#86a9b2', ground: '#54484c', intensity: 0.86 }, fill: { color: '#7489b8', intensity: 0.3 },
  wet: 0.55, rain: 0, wind: [0.6, -0.25], fog: { density: 0.13, height: 1, patches: 0.75, color: '#b0a497' },
  grade: { saturation: 1.03, contrast: 1.07, light: [1.03, 1, 0.95], shadow: [0.006, 0.014, 0.03] }, shafts: 0.22, halos: 1, lamp: 0.6,
};
/** O que brilha não faz sombra. */
const LIT = /^(vidraca|vidro-quente|vidro-gas|mostrador|canal|latao)$/;

/** Monta a cidade. `cleared` diz se a estrada do oeste já está livre: aí os lampiões dela acendem. Devolve o que nela se mexe. */
export function steamCity(site: Site, model: Model, cleared: () => boolean): (time: number, dt: number, hero: Spot & { speed: number }) => void {
  const { engine } = site, put = <T extends Parameters<Site['build']>[0]>(o: T, u: number, v: number, turn = 0, y = 0): T => { const m = site.mount(o, CU + u, CV + v, FACING + turn, y, /./, LIT); return m; };
  // O chão: retângulos, que é o que diz que aquilo foi feito por gente. A rua é escura e molhada; a calçada, clara.
  const floor = (material: string, u0: number, u1: number, v0: number, v1: number, y: number) => site.lay(part(bare(new PlaneGeometry(u1 - u0, v1 - v0).rotateX(-Math.PI / 2)), material), CU + (u0 + u1) / 2, CV + (v0 + v1) / 2, FACING, 'scenery', y);
  floor('calcada-cidade', -46, 57, -7.4, 6.8, 0.03);
  floor('calcada-cidade', -9.6, 9.6, 6.8, 20.8, 0.03);
  floor('calcada-cidade', -43, 43, 20.6, 29.8, 0.03);
  floor('passeio', -46, 57, -7.2, -3.4, 0.034);
  floor('passeio', -46, -9.6, 4.6, 6.8, 0.034);
  floor('passeio', 9.6, 57, 4.6, 6.8, 0.034);
  floor('passeio', -43, -9.6, 20.8, 23.2, 0.034);
  floor('passeio', 9.6, 43, 20.8, 23.2, 0.034);
  floor('jardim', -40, -9.6, 6.8, 20.6, 0.02);
  floor('jardim', 9.6, 40, 6.8, 20.6, 0.02);
  const round = (r: number) => bare(new ShapeGeometry(new Shape(Array.from({ length: 72 }, (_, i) => new Vector2(Math.cos((i / 72) * Math.PI * 2) * r, Math.sin((i / 72) * Math.PI * 2) * r)))).rotateX(-Math.PI / 2));
  site.lay(part(round(CITY.r), 'praca-cidade'), CU, CV + 0.6, 0, 'scenery', 0.038);
  for (const [a, b] of [[CITY.r, CITY.r + 0.34], [4.2, 4.4]] as const) site.lay(annulus(a, b, 'cantaria'), CU, CV + 0.6, 0, 'scenery', 0.042);
  // O meio-fio, que separa a rua da calçada.
  const curb = new Kit(), edge = (u0: number, u1: number, v: number) => curb.box('cantaria', u0, 0, v - 0.09, u1, 0.1, v + 0.09);
  for (const [a, b] of [[-46, -9], [9, 57]] as const) { edge(a, b, -3.4); edge(a, b, 4.6); }
  edge(-43, -9.6, 23.2); edge(9.6, 43, 23.2);
  for (const m of curb.build()) put(m, 0, 0);

  for (const t of TERRACES) { const [u, v] = t.at, o = put(terrace(t), u, v); site.screen(o, CU + u, CV + v, PAIR.wide, PAIR.deep, tallOfTerrace(t.floors)); }
  // Canos de cobre na fachada: é por eles que a cidade inteira esquenta.
  for (const [a, b, v, down] of [[-39.9, -17.3, -7, -17.7], [28.1, 43.1, -7, 28.4], [-39.9, -9.7, 21, -10.1], [9.7, 39.9, 21, 10.1]] as const) put(steamPipe(a, b, 3.02, down), 0, v);
  const house = boilerHouse(BOILERS.wide, BOILERS.deep, BOILERS.tower), market = glassMarket(MARKET.wide, MARKET.deep), plant = works(WORKS.wide, WORKS.deep);
  site.screen(put(house.object, BOILERS.at[0], BOILERS.at[1]), CU + BOILERS.at[0], CV + BOILERS.at[1], BOILERS.wide, BOILERS.deep, 10);
  site.screen(put(market.object, MARKET.at[0], MARKET.at[1]), CU + MARKET.at[0], CV + MARKET.at[1], MARKET.wide, MARKET.deep, 7.6);
  site.screen(put(plant.object, WORKS.at[0], WORKS.at[1]), CU + WORKS.at[0], CV + WORKS.at[1], WORKS.wide, WORKS.deep, 6);

  // A praça.
  const well = warmSpring(SPRING.r);
  put(well.object, SPRING.at[0], SPRING.at[1]);
  site.lay(well.water, CU + SPRING.at[0], CV + SPRING.at[1], FACING);
  put(kiosk(), STREET.news[0], STREET.news[1]);
  put(postbox(), STREET.post[0], STREET.post[1]);
  put(streetClock(), ...STREET.clock);
  const cafe = coffeeCart();
  put(cafe.object, ...STREET.cafe);
  const car = steamCar();
  put(car.object, STREET.car[0], STREET.car[1]);
  for (const [u, v, turn] of BENCHES) put(bench(), u, v, turn);
  STREET_TREES.forEach(([u, v], i) => { site.screen(put(streetTree(i * 2.3), u, v), CU + u, CV + v, 2.1, 1.6, 3.8); });
  // A cerca viva dos quintais, e as árvores deles, podadas em bola.
  for (const s of [-1, 1]) { const k = new Kit(); k.box('sebe', -15, 0, -0.35, 15, 0.95, 0.35); for (const m of k.build()) put(m, s * 24.8, 7.6); }

  // O rio entre os dois muros, com a escadinha e a ponte.
  const { from, to, steps: [s0, s1], v: mid, half } = CANAL, near = mid - half - 0.02, far = mid + half + 0.02, gap = 2.15;
  for (const [a, b] of [[from, s0], [s1, -gap], [gap, to]] as const) { const w = quay(a, b); put(w, 0, near); const other = quay(-b, -a); put(other, 0, far, Math.PI); }
  { const k = new Kit(); for (let i = 0; i < 3; i++) k.box('cantaria', s0, -0.5, -0.9 + i * 0.3, s1, -0.02 - i * 0.08, -0.6 + i * 0.3 + 0.02); for (const m of k.build()) { put(m, 0, near + 0.1); } }
  const span = bosqueLand.bridges.find((b) => b.id === 'ponte-ferro')!, deck = ironBridge(span.length, span.width);
  deck.position.set(span.x, 0.02, span.z);
  deck.rotation.y = Math.atan2(-span.dz, span.dx);
  site.raw(deck, { material: byName, layer: 'detail' });
  for (const [u, v, h, r] of [[-0.5, 0, 0.74, 0.25], [0.12, 0.3, 0.6, 0.22], [0.5, -0.2, 0.74, 0.25]] as const) put(barrel(h, r), STREET.crates[0] + u, STREET.crates[1] + v);
  { const k = new Kit(); for (const [x, z, s] of [[-0.2, -0.6, 0.7], [0.6, -0.75, 0.55]] as const) k.box('tabua', x - s / 2, 0, z - s / 2, x + s / 2, s, z + s / 2); for (const m of k.build()) put(m, ...STREET.crates); }

  // A Semana do Papel: bandeirinhas de poste a poste, uma fita em quase todo poste, papel pelo chão, e o que ainda está caindo.
  const hang = (list: readonly number[], y: number) => list.slice(1).map((k, i) => { const [a, b] = [STREETLAMPS[list[i]!]!, STREETLAMPS[k]!]; return [[a[0], y, a[1]], [b[0], y, b[1]], 0.1 + 0.03 * Math.abs(b[0] - a[0])] as const; });
  put(bunting([...hang([0, 1, 2, 12], 3.02), ...hang([13, 3, 4, 5], 3.02), ...hang([16, 17, 18, 23], 3.02), ...hang([24, 19, 20, 21, 22], 3.02), ...hang([14, 29], 3.02), ...hang([15, 30], 3.02)]), 0, 0);
  STREETLAMPS.forEach(([u, v], i) => { if (i % 5 !== 3) put(ribbon(i, i * 1.7), u, v); });
  put(litter(1500, (i) => { const q = (k: number) => { const s = Math.sin(i * 12.9 + k * 78.2) * 43758.5453; return s - Math.floor(s); }; const [u0, u1, v0, v1] = q(1) < 0.55 ? [-45, 55, -7, 6.6] : q(1) < 0.72 ? [-9, 9, 7, 20.6] : [-42, 42, 23.4, 29.4]; const u = u0 + (u1 - u0) * q(2), v = v0 + (v1 - v0) * q(3); return Math.hypot(u - SPRING.at[0], v - SPRING.at[1]) < SPRING.r + 0.2 ? null : [u, v]; }, 0.05), 0, 0);
  const paper = new Tiles(15, CONFETTI, confettiPath), middle = site.at(CU, CV + 10);
  paper.share = (p) => Math.min(1, Math.max(0, (54 - Math.hypot(p.x - middle.x, p.z - middle.z)) / 14));
  site.swarm(paper);
  site.float(...streamers(([[-39, -1], [-31, 2.6], [-25, -1.8], [-18, 1.4], [-11.6, 3.6], [-4.6, -1.6], [-1.8, 5.2], [3.4, 6], [5.8, 0.6], [11, 2.6], [15, -2.4], [21, 3.4], [27, 0], [33, 3.4], [38, -1.4], [44, 2], [-4, 12], [4.6, 15.6], [-3, 19], [-36, 25.6], [-28, 27], [-19, 25], [-9, 27.4], [7, 25.4], [15, 27], [24, 25.2], [31, 27.6], [39, 25.6]] as const).map(([u, v]) => { const p = site.at(CU + u, CV + v); return [p.x, p.z] as const; })));

  // O parque.
  site.lay(part(round(6.4), 'passeio'), CU + BANDSTAND.at[0], CV + BANDSTAND.at[1] + 0.6, 0, 'scenery', 0.016);
  floor('passeio', -14, 1.6, 41.4, 43.6, 0.014);
  floor('passeio', -1.6, 1.6, 35.4, 42.2, 0.014);
  site.light(bandstand(BANDSTAND.r), CU + BANDSTAND.at[0], CV + BANDSTAND.at[1], FACING);
  for (const [u, v, i] of [[-26.4, 51.6, 0], [-8, 53, 1], [-30, 44.6, 2], [6.6, 46.4, 3], [14.6, 43.6, 4]] as const) site.plant(i % 2 ? tree(60 + i * 7, 3.6, 3) : bush(12 + i * 5, 1.3), CU + u, CV + v);

  const lamps = STREETLAMPS.map(([u, v]) => { const l = site.light(gasLamp(), CU + u, CV + v, FACING); site.screen(l.object, CU + u, CV + v, 0.5, 0.1, 3.4); l.light.visible = false; return l.light; });

  // Vapor: das chaminés, dos ralos da rua, dos registros dos canos, do chafariz e do carro.
  const at = (u: number, v: number, y: number, power: number) => { const p = site.at(CU + u, CV + v); return [p.x, y, p.z, power] as const; };
  site.float(steam([
    ...house.stacks.map((p) => at(BOILERS.at[0] + p.x, BOILERS.at[1] + p.z, p.y, 3.4)), ...plant.stacks.map((p) => at(WORKS.at[0] + p.x, WORKS.at[1] + p.z, p.y, 3)),
    at(STREET.car[0] + car.stack.x, STREET.car[1], car.stack.y, 0.8), at(STREET.cafe[0] + cafe.stack.x, STREET.cafe[1], cafe.stack.y, 0.6),
  ], 30), steam([
    ...[[-31, 0.6], [-14.6, 2], [26.4, 0.4], [38, 1.4], [-24, 25.6], [18, 25.4], [33.4, 25.8]].map(([u, v]) => at(u!, v!, 0.06, 0.95)), ...[[-17.7, -6.7], [28.4, -6.7], [-10.1, 21.4], [10.1, 21.4]].map(([u, v]) => at(u!, v!, 1.4, 0.45)),
    ...[[-0.9, 0.9], [0.8, 0.2], [0.1, 1.6]].map(([u, v]) => at(u!, v!, 0.5, 0.5)),
  ], 13));
  // Os ralos de onde ele sai.
  { const k = new Kit(); for (const [u, v] of [[-31, 0.6], [-14.6, 2], [26.4, 0.4], [38, 1.4], [-24, 25.6], [18, 25.4], [33.4, 25.8]] as const) for (let i = 0; i < 4; i++) k.box('ferro-fundido', u - 0.34, 0, v - 0.24 + i * 0.14, u + 0.34, 0.045, v - 0.17 + i * 0.14); for (const m of k.build()) put(m, 0, 0); }

  // A estrada do oeste: nove lampiões que ninguém acende há trinta anos. E, ao norte, quem não deixa.
  const road = ROAD_LAMPS.map(([u, v]) => { const l = site.light(gasLamp(24, 11), u, v, FACING); l.set(false); return { l, ...site.at(u, v), on: false }; });
  const [SU, SV] = SIEGE.at;
  SIEGE.tents.forEach(([u, v, turn], i) => { site.screen(site.build(tent(i * 3), SU + u, SV + v, FACING + turn), SU + u, SV + v, 2.7, 2.5, 2); });
  SIEGE.banners.forEach(([u, v], i) => site.build(banner(i * 7), SU + u, SV + v, FACING + 0.2 * (i - 1.5)));
  for (const [u, v, turn] of SIEGE.stakes) site.build(stakes(), SU + u, SV + v, FACING + turn);

  // Gente: quem tem nome fica no lugar; os outros andam pela calçada, param um pouco e voltam.
  const stay = (Object.entries(CITY_FOLK) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v, turn]]) => { const { x, z } = site.at(CU + u, CV + v), p = person(model, id, x, z, FACING + turn); engine.add(p.root, { layer: 'character', material: byName }); engine.contact(p.root, 0.36, 0.45); site.roots.push(p.root); return { p, x, z }; });
  const make = PASSERS.map((kind) => strollers(model, kind, outfitOf)), passers = STROLLS.map(({ way, loop, pace }, i) => {
    const body = make[i % make.length]!(), points = way.map(([u, v]) => site.at(CU + u, CV + v)), route = loop ? [...points, points[0]!] : points;
    engine.add(body.root as Object3D, { layer: 'character', material: byName });
    engine.contact(body.root, 0.34, 0.42);
    site.roots.push(body.root);
    return { body, route, loop: !!loop, pace, leg: 0, gone: (i * 7.3) % 5, way: 1, wait: (i * 1.7) % 3, heading: 0, dx: 0, dz: 0, seen: true };
  });
  type Walker = (typeof passers)[number];
  const stroll = (w: Walker, dt: number, hero: Spot, near: (x: number, z: number) => boolean) => {
    const a = w.route[w.leg]!, b = w.route[w.leg + 1]!, long = Math.hypot(b.x - a.x, b.z - a.z);
    w.wait -= dt;
    const go = w.wait <= 0 ? w.pace : 0;
    w.gone += go * dt * w.way;
    if (w.gone > long || w.gone < 0) {
      const next = w.leg + w.way;
      if (next >= 0 && next < w.route.length - 1) { w.leg = next; const c = w.route[next]!, d = w.route[next + 1]!; w.gone = w.way > 0 ? 0 : Math.hypot(d.x - c.x, d.z - c.z); }
      else if (w.loop) { w.leg = 0; w.gone = 0; }
      else { w.gone = Math.min(long, Math.max(0, w.gone)); w.way = -w.way; w.wait = 2.5 + (long % 3); }
    }
    const p = w.route[w.leg]!, q = w.route[w.leg + 1]!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, x = p.x + ((q.x - p.x) / l) * w.gone, z = p.z + ((q.z - p.z) / l) * w.gone;
    const seen = near(x, z);
    if (seen !== w.seen) w.body.root.visible = w.seen = seen;
    if (!seen) return;
    // Dá passagem: quem está no caminho dele é contornado, e não atravessado.
    const ox = x - hero.x, oz = z - hero.z, d = Math.hypot(ox, oz), room = Math.max(0, 1.15 - d), k = 1 - Math.exp(-7 * dt), away = d > 0.05 ? room / d : 0;
    w.dx += (ox * away - w.dx) * k;
    w.dz += (oz * away - w.dz) * k;
    const want = Math.atan2((q.x - p.x) * w.way, (q.z - p.z) * w.way), off = Math.atan2(Math.sin(want - w.heading), Math.cos(want - w.heading));
    w.heading += off * (1 - Math.exp(-(go ? 6 : 0) * dt));
    w.body.root.position.set(x + w.dx, 0, z + w.dz);
    w.body.root.rotation.y = w.heading;
    w.body.step(dt, go);
  };

  const center = site.at(CU, CV + 14), spots = lamps.map((l, i) => ({ l, ...site.at(CU + STREETLAMPS[i]![0], CV + STREETLAMPS[i]![1]), d: 0 }));
  /** Há quantos segundos a estrada está livre. */
  let lit = 0;
  return (time, dt, hero) => {
    const { target } = engine.camera, close = (x: number, z: number, r: number) => (x - target.x) ** 2 + (z - target.z) ** 2 < r * r;
    // Livre a estrada, eles acendem um a um, da cidade para fora, como quem vai andando com a vara.
    lit = cleared() ? (dt === 0 ? 99 : lit + dt) : 0;
    road.forEach((s, i) => { const on = lit > (road.length - i) * 0.7; if (on !== s.on) { s.on = on; s.l.set(on); } if (on) s.l.light.visible = close(s.x, s.z, 19); });
    if (Math.hypot(hero.x - center.x, hero.z - center.z) > 90) return;
    // Um dia da cidade passa em vinte e quatro minutos, e começa às cinco e pouco.
    house.clock(17.4 + time / 60);
    // Na tela cabem dez luzes: iluminam os lampiões mais perto de onde se olha, e os outros só têm o vidro aceso.
    for (const p of stay) { const here = close(p.x, p.z, 24); p.p.root.visible = here; if (here) p.p.update(dt, hero); }
    for (const w of passers) stroll(w, dt, hero, (x, z) => close(x, z, 22));
    for (const s of spots) s.d = (s.x - target.x) ** 2 + (s.z - target.z) ** 2;
    spots.sort((a, b) => a.d - b.d).forEach((s, i) => { s.l.visible = i < 6; });
    house.light.intensity = 12 * (1 + 0.12 * Math.sin(time * 2.1) * Math.sin(time * 0.73));
  };
}
