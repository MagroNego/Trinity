/** Crowford, no mesmo chão do Bosque: a praça em forma de céu, as doze casas de signo, o Instituto, e do lado de fora a rua das portas, os fornos e a Casa Treze. */
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, type Object3D, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { cardStall, CROW_LIT, crowGate, crowPost, doorLight, figure, institute, planter, signHouse, snowman, starLamp, starOven, starSphere, stoneBench, streetGlass } from '../../models/crowford';
import { coalHeap, kiln, mineCart, mountainGate, oldDoor, oldHearth, tableCandle, tank, thirteenFloor, thirteenPillar, thirteenWall, track } from '../../models/crowwild';
import type { Model } from '../../models/cast';
import { type FolkId, outfitOf, person } from '../../models/folk';
import { CROW_PASSERS, strollers } from '../../models/townsfolk';
import { passersBy } from './passers';
import { part } from '../../models/lamps';
import { BRITA, CROW, CROW_BENCHES, CROW_FOLK, CROW_GATES, CROW_LAMPS, CROW_STROLLS, CROW_THINGS, crescent, FORGES, HOUSE, INSTITUTE, OLD_DOORS, PLANTERS, SIGN_HOUSES, SIGNS, SNOWMEN, THIRTEEN } from '../../world/crowford';
import { bare } from '../arena';
import type { Spot } from '../place';
import { type Air, annulus, FACING, byName, type Site, Tiles, wild } from './common';

const [CU, CV] = CROW.at;
/** Aqui é noite quase o ano inteiro, e a hora não muda nada. O céu é limpo, a luz é fria e vem do alto, e o que há de quente está atrás das janelas. */
export const CROWFORD_AIR: Air = {
  sun: { color: '#c6d0ff', intensity: 2.5, from: [-5, 3.7, 1.6] }, sky: { color: '#8b98dc', ground: '#5a5c88', intensity: 1.02 }, fill: { color: '#aeb2ee', intensity: 1.5 },
  wet: 0.3, rain: 0, wind: [0.2, -0.08], fog: { density: 0.06, height: 0.7, patches: 0.7, color: '#6f7bb4' },
  grade: { saturation: 1.04, contrast: 1.08, light: [0.98, 0.99, 1.04], shadow: [0.008, 0.01, 0.04] }, shafts: 0.1, halos: 1, lamp: 0.6,
};
/** Os treze lugares do chão, na ordem do céu: o décimo terceiro fica entre o escorpião e o sagitário, e foi riscado. */
const WHEEL = [...SIGNS.slice(0, 8), 'serpentario', ...SIGNS.slice(8)] as const;

/** Com quem se fala daqui, nas medidas da terra. A Brita fica perto da montanha. */
export const CROWFOLK = [...(Object.entries(CROW_FOLK) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v, turn]]) => [id, CU + u, CV + v, turn] as const), ['brita', BRITA[0], BRITA[1], BRITA[2]] as const] as readonly (readonly [FolkId, number, number, number])[];

/** O que fica fora da cidade: a rua das portas, a entrada da montanha e a Casa Treze. */
function outskirts(site: Site): (time: number, hero: Spot) => void {
  const fine = /^(estrela-signo|fio-signo|carta|pagina-acesa|ferro-frio|cuba-vidro|brasa-monte)$/, lit = /^(estrela-signo|fio-signo|carta|pagina-acesa|cuba-vidro|brasa-monte|chama)$/;
  const put = <T extends Object3D>(o: T, u: number, v: number, turn = 0): T => site.mount(o, u, v, FACING + turn, 0, fine, lit);
  OLD_DOORS.doors.forEach(([u, v, turn, open], i) => { put(oldDoor(i, open, !open || i % 3 === 0), u, v, turn); if (!open) site.light(doorLight(), u + 0.86 * Math.cos(turn), v - 0.86 * Math.sin(turn), FACING + turn); if (i % 3 === 1) put(snowman(i * 5 + 2), u + 1.7, v + 0.9, turn); });
  OLD_DOORS.hearths.forEach(([u, v, turn], i) => { put(oldHearth(i * 3 + 1), u, v, turn); site.light(tableCandle(), u + 1.32 * Math.sin(turn) - 0.22 * Math.cos(turn), v + 1.32 * Math.cos(turn) + 0.22 * Math.sin(turn), FACING + turn); });
  const gate = mountainGate(); site.screen(put(gate.object, ...FORGES.gate), FORGES.gate[0], FORGES.gate[1], 16, 2.6, 7);
  FORGES.kilns.forEach(([u, v], i) => site.light(kiln(i * 2 + 3), u, v, FACING + (u < FORGES.at[0] ? 0.5 : -0.5)));
  FORGES.heaps.forEach(([u, v, r], i) => put(coalHeap(r, i * 3 + 1), u, v, i));
  // Os trilhos saem do portão e descem até o último monte: um trecho reto entre cada dois pontos.
  FORGES.rails.slice(1).forEach(([u, v], i) => { const [a, b] = FORGES.rails[i]!, long = Math.hypot(u - a, v - b), n = Math.ceil(long / 3), turn = Math.atan2(u - a, v - b); for (let k = 0; k < n; k++) put(track(long / n), a + ((u - a) * (k + 0.5)) / n, b + ((v - b) * (k + 0.5)) / n, turn); });
  put(mineCart(), ...FORGES.cart, Math.atan2(-5, 9));
  const [tu, tv] = THIRTEEN.at, slab = bare(new ShapeGeometry(new Shape(Array.from({ length: 72 }, (_, i) => new Vector2(Math.cos((i / 72) * Math.PI * 2) * (THIRTEEN.r + 0.5), Math.sin((i / 72) * Math.PI * 2) * (THIRTEEN.r + 0.5))))).rotateX(-Math.PI / 2));
  site.lay(part(slab, 'praca-noite'), tu, tv, FACING, 'scenery', 0.026); const floor = thirteenFloor(THIRTEEN.r); site.lay(floor.object, tu, tv, FACING, 'detail', 0.036);
  site.screen(put(thirteenWall(), tu, tv - THIRTEEN.wall), tu, tv - THIRTEEN.wall, 22, 1.2, 6.4);
  THIRTEEN.pillars.forEach(([a, b], i) => put(thirteenPillar(i), tu + a, tv + b, i * 0.7));
  THIRTEEN.jars.forEach(([a, b], i) => site.light(tank(i, i !== 1 && i !== 4), tu + a, tv + b, FACING - Math.sign(a) * (b < -8 ? 0 : 0.9)));
  const door = site.at(...FORGES.gate);
  return (time, hero) => { if (Math.hypot(hero.x - door.x, hero.z - door.z) < 60) gate.burn(time); };
}

export function starCity(site: Site, model: Model, done: (page: string) => boolean): (time: number, dt: number, hero: Spot & { speed: number }) => void {
  const put = <T extends Object3D>(o: T, u: number, v: number, turn = 0): T => site.mount(o, CU + u, CV + v, FACING + turn, 0, /^(estrela-signo|fio-signo|carta|corvo-correio|ferro-frio)$/, CROW_LIT);
  // ---- o chão: laje escura, e o céu desenhado nela em metal
  const round = (r: number) => bare(new ShapeGeometry(new Shape(Array.from({ length: 84 }, (_, i) => new Vector2(Math.cos((i / 84) * Math.PI * 2) * r, Math.sin((i / 84) * Math.PI * 2) * r)))).rotateX(-Math.PI / 2));
  const floor = (material: string, u0: number, u1: number, v0: number, v1: number, y: number) => site.lay(part(bare(new PlaneGeometry(u1 - u0, v1 - v0).rotateX(-Math.PI / 2)), material), CU + (u0 + u1) / 2, CV + (v0 + v1) / 2, FACING, 'scenery', y);
  site.lay(part(round(CROW.plaza), 'praca-noite'), CU, CV, 0, 'scenery', 0.026);
  floor('praca-noite', -3.4, 3.4, CROW.plaza - 2, 35, 0.024); floor('praca-noite', -54, -12, 3.2, 9.2, 0.022); floor('praca-noite', -15, 15, INSTITUTE.at[1] - 0.2, -8, 0.024);
  // A rua da meia-lua, na frente das casas.
  for (const s of [-1, 1] as const) { const rim = (d: number) => Array.from({ length: 23 }, (_, i) => { const { at } = crescent(-0.7 + (i / 22) * 6.3, s); return new Vector2(at[0], -(at[1] + d)); }); site.lay(part(bare(new ShapeGeometry(new Shape([...rim(-0.6), ...rim(5.4).reverse()])).rotateX(-Math.PI / 2)), 'praca-faixa'), CU, CV, FACING, 'scenery', 0.029); }
  site.lay(annulus(15.6, 18.2, 'praca-faixa'), CU, CV, 0, 'scenery', 0.031);
  for (const [a, b] of [[4.1, 4.3], [8.3, 8.46], [15.44, 15.64], [18.16, 18.36]] as const) site.lay(annulus(a, b, 'fio-signo'), CU, CV, 0, 'detail', 0.036);
  // O que só aparece depois que a cidade conta até treze: o signo riscado inteiro de novo, e um papel com uma vela no degrau de cada casa.
  const counted: Object3D[] = [];
  WHEEL.forEach((sign, i) => {
    const a = -Math.PI * 0.72 + (i / WHEEL.length) * Math.PI * 2, r = 12, gone = sign === 'serpentario', f = figure(sign, 2.15, 0.15, 0.36, gone ? 0.45 : 1), at = [CU + Math.sin(a) * r, CV - Math.cos(a) * r] as const;
    site.lay(part(f.lines.rotateX(-Math.PI / 2), gone ? 'friso-frio' : 'fio-signo'), ...at, FACING, 'detail', 0.036);
    if (!gone) site.lay(part(f.stars.rotateX(-Math.PI / 2), 'estrela-signo'), ...at, FACING, 'detail', 0.038);
    else { const whole = figure(sign, 2.15, 0.15, 0.36); counted.push(site.lay(part(whole.lines.rotateX(-Math.PI / 2), 'fio-signo'), ...at, FACING, 'detail', 0.04), site.lay(part(whole.stars.rotateX(-Math.PI / 2), 'estrela-signo'), ...at, FACING, 'detail', 0.042)); }
  });
  // ---- as casas, o Instituto e os portões
  for (const h of SIGN_HOUSES) { const [u, v] = h.at; site.screen(put(signHouse(h.sign, h.tall), u, v, h.turn), CU + u, CV + v, HOUSE.wide + 0.6, HOUSE.deep, h.tall + 3.1); }
  const school = institute(INSTITUTE); site.screen(put(school.object, INSTITUTE.at[0], INSTITUTE.at[1]), CU + INSTITUTE.at[0], CV + INSTITUTE.at[1], INSTITUTE.wide, INSTITUTE.deep, INSTITUTE.dome);
  // Na porta de cada casa, uma vela e o boneco que a criança de lá fez.
  SIGN_HOUSES.forEach(({ at: [u, v], turn }, i) => { const x = i % 2 ? 1.5 : -1.5; site.light(doorLight(), CU + u + x * Math.cos(turn), CV + v - x * Math.sin(turn), FACING + turn); put(snowman(i * 3 + 1), SNOWMEN[i]![0], SNOWMEN[i]![1], turn + 0.3 * (wild(i) - 0.5)); });
  SIGN_HOUSES.forEach(({ at: [u, v], turn }, i) => { const x = i % 2 ? -0.95 : 0.95, g = new Group().add(part(bare(new CylinderGeometry(0.06, 0.07, 0.24, 8).translate(0, 0.42, 0)), 'carta'), part(bare(new ConeGeometry(0.05, 0.17, 6).translate(0, 0.62, 0)), 'pagina-acesa'), part(bare(new BoxGeometry(0.3, 0.42, 0.02).rotateX(-0.35).translate(0.28, 0.5, 0.02)), 'pagina-acesa')); counted.push(site.lay(g, CU + u + x * Math.cos(turn) + 0.75 * Math.sin(turn), CV + v - x * Math.sin(turn) + 0.75 * Math.cos(turn), FACING + turn, 'detail')); });
  PLANTERS.forEach(([u, v], i) => put(planter(i), u, v));
  put(crowGate(1.9, 6.4), ...CROW_GATES.south); put(crowGate(2.2, 2.4), CROW_GATES.west[0], CROW_GATES.west[1], Math.PI / 2);
  // ---- a praça
  const sphere = starSphere(), stall = cardStall(), oven = starOven(), post = crowPost();
  put(sphere.object, ...CROW_THINGS.sphere); put(stall.object, CROW_THINGS.cards[0], CROW_THINGS.cards[1], 0.3); put(oven.object, CROW_THINGS.oven[0], CROW_THINGS.oven[1], -0.25); put(post.object, ...CROW_THINGS.perch); put(streetGlass(), ...CROW_THINGS.glass);
  for (const [u, v, turn] of CROW_BENCHES) put(stoneBench(), u, v, turn);
  CROW_LAMPS.forEach(([u, v], i) => site.light(starLamp(2.7 + 0.1 * (i % 3)), CU + u, CV + v, FACING + (u > 0 ? Math.PI : 0)));
  const people = CROWFOLK.map(([id, u, v, turn]) => { const { x, z } = site.at(u, v), p = person(model, id, x, z, FACING + turn); p.root.position.y = site.rise(x, z); site.engine.add(p.root, { layer: 'character', material: byName }); site.engine.contact(p.root, 0.34, 0.42); site.roots.push(p.root); return { ...p, x, z }; });
  // Quem não tem nome anda na praça e na rua das casas.
  const passers = passersBy(site, CROW_PASSERS.map((kind) => strollers(model, kind, outfitOf)), CROW_STROLLS, CU, CV, true);
  // Um pó de luz que desce devagar, só ali: não é neve.
  const dust = new Tiles(16, { count: 26, period: 15, steps: 20, glyphs: "*+'.", colors: ['#c6d4ff', '#ffffff', '#9fb4ff', '#ffe9b8'], size: [0.8, 1.5], turn: 0.2, glow: 1.3, tint: 0.2, plate: 0.1, full: 90 },
    (q, t) => { const sway = Math.sin(t * 9 + q(1) * 6) * 0.02; return [q(2) - 0.5 + sway, 0.3 + 4.4 * (1 - t), q(3) - 0.5 - sway, Math.min(1, t * 6, (1 - t) * 6) * (0.4 + 0.6 * Math.abs(Math.sin(t * 13 + q(4) * 6)))]; });
  const mid = site.at(CU, CV);
  dust.share = (at) => Math.min(1, Math.max(0, (46 - Math.hypot(at.x - mid.x, at.z - mid.z)) / 16));
  dust.bright = true;
  site.swarm(dust);
  const beyond = outskirts(site);
  return (time, dt, hero) => {
    beyond(time, hero);
    const full = done('treze'); for (const o of counted) o.visible = full;
    for (const p of people) if (Math.hypot(hero.x - p.x, hero.z - p.z) < 30) p.update(dt, hero);
    if (Math.hypot(hero.x - mid.x, hero.z - mid.z) > 70) return;
    const { target } = site.engine.camera; passers(dt, hero, (x, z) => (x - target.x) ** 2 + (z - target.z) ** 2 < 484);
    school.update(time); sphere.update(time); stall.sway(time); oven.burn(time); post.look(time);
  };
}
