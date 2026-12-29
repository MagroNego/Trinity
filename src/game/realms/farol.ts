/** A cidade da Lua, do outro lado do topo da torre: uma rua inteira apagada há trinta anos, e o farol no fim dela. É onde o primeiro ato acaba. */
import type { AsciiMaterialDef } from 'glifo3d';
import type { AsciiEngine } from '../../engine';
import { darkPost, luggage } from '../../models/cerca';
import { bench, gasLamp, kiosk, postbox, streetClock, terrace } from '../../models/city';
import { beacon, BEACON, boiler, coil, stander } from '../../models/farol';
import { part } from '../../models/lamps';
import { add, bricks, inlay, type Slot, TOWER_MATERIALS } from '../../models/tower';
import { CircleGeometry, Group, type Object3D, PlaneGeometry, RingGeometry } from 'three';
import { PAIR, tallOfTerrace } from '../../world/cidade';
import { bare } from '../arena';
import { type Air, dress, FACING, type Layout, moonGate, type Realm, Site, Tiles, wild } from './common';

const R = 12, FAR = 29;
/** Onde fica o pé do farol: a porta dele dá para a praça. */
const FOOT = -(R + BEACON.foot + 0.6);
export const BEACON_LAYOUT: Layout = {
  id: 'farol', origin: { x: 860, z: 760 }, path: [[0, FAR, 1.4], [0, 21, 1.5], [0, R + 2, 1.5]], leash: 2.4, gate: 2.1, arena: [0, 0, R], ambush: { at: [0, 0], wake: 0, foes: [] },
  waves: [['cientista']], pillars: [], more: { climb: true },
};

/** Tudo sem cor e frio. O que brilha é só o que ele traz na mão. */
const PAINT: Readonly<Partial<Record<Slot, string | Partial<AsciiMaterialDef>>>> = {
  'andar-piso': { color: '#a3aecb', mirror: 0.5 }, 'andar-parede': { color: '#f3f6ff', ink: [0.7, 1], glow: 0.42 }, 'andar-faixa': '#b4bfdb', 'andar-pilar': '#ccd5e8', 'andar-enfeite': '#c9a86e', 'andar-pano': { color: '#4f86f0', ink: [0.66, 1], glow: 0.55 }, 'andar-brilho': { color: '#3f7fe2', core: '#a9d2ff', glow: 0.7 }, 'andar-abismo': { color: '#0f1424' },
};
const AIR: Air = {
  sun: { color: '#b9caff', intensity: 5.6, from: [-4, 4, 4.4] }, sky: { color: '#6478b8', ground: '#3c4468', intensity: 1.2 }, fill: { color: '#7478c0', intensity: 0.5 },
  wet: 0.45, rain: 0, wind: [0.2, -0.05], fog: { density: 0.07, height: 0.9, patches: 0.9, color: '#2a3760' },
  grade: { saturation: 1, contrast: 1.06, light: [0.96, 0.98, 1.06], shadow: [0.006, 0.01, 0.034] }, shafts: 0, halos: 1, lamp: 2.2,
};
/** As casas dos dois lados da rua: onde fica o meio da frente de cada uma, e quantos andares tem. */
const HOUSES = [[-8.6, 20.4, 2, 1], [8.8, 21.4, 3, 2], [-8.8, 31, 3, 3], [8.6, 32, 2, 4], [-17.6, 12.6, 3, 7], [17.8, 13.4, 2, 8], [-19.4, 1.6, 2, 9], [19.6, 2.4, 3, 10]] as const;
const LAMPS = [[-3.6, 16.2], [3.6, 18.6], [-3.6, 22], [3.6, 25.4], [-3.6, 28.8], [-12.9, 5.6], [12.9, 6.4]] as const;

export function farol(engine: AsciiEngine): Realm {
  const site = new Site(engine, BEACON_LAYOUT), cold = <T extends Object3D>(o: T): T => dress(o, { vidraca: 'vidraca-fria', 'vidro-gas': 'vidro-apagado' });
  // O chão: a praça redonda, a rua, e a pedra que se perde no escuro.
  site.lay(part(bare(new CircleGeometry(64, 64).rotateX(-Math.PI / 2)), 'calcada-cidade'), 0, 4, FACING, 'scenery', -0.012);
  site.lay(part(bare(new CircleGeometry(R + 0.5, 72).rotateX(-Math.PI / 2)), 'andar-piso'), 0, 0, FACING, 'scenery', 0.002);
  site.lay(part(bare(new PlaneGeometry(6, FAR - R + 2).rotateX(-Math.PI / 2)), 'andar-piso'), 0, (FAR + R) / 2 + 0.6, FACING, 'scenery', 0);
  site.lay(inlay('andar-faixa', [R + 0.1, R + 0.55], [7.2, 7.42], [2.6, 2.74]), 0, 0, FACING, 'scenery', 0.008);
  // Os raios da praça apontam para onde a luz dele ia.
  const rays = new Group();
  for (let i = 0; i < 12; i++) add(rays, 'andar-brilho', bare(new RingGeometry(3.1, 6.9, 1, 1, (i / 12) * Math.PI * 2 - 0.045, 0.09).rotateX(-Math.PI / 2)));
  site.lay(rays, 0, 0, FACING, 'scenery', 0.007);

  const tower = site.build(beacon(), 0, FOOT, FACING, 'scenery');
  tower.traverse((o) => { o.frustumCulled = false; });
  for (const [i, [u, v]] of ([[-6.4, -R + 0.2], [6.2, -R - 0.4], [-9.8, -R + 3.8], [10.2, -R + 3.4]] as const).entries()) site.build(coil(i * 3 + 1), u * 1.12, v - 1.6, FACING + i);
  site.build(boiler(8.6), -8.6, FOOT + 0.6, FACING, 'scenery');
  site.build(boiler(-8.8), 8.8, FOOT + 0.2, FACING, 'scenery');
  for (const [i, [u, v]] of ([[-3.2, -R - 1.9], [3.9, -R - 1.6], [5.1, -R + 0.2], [-13.2, 3], [13, -1.6]] as const).entries()) site.build(bricks(i * 5 + 3, 1 + (i % 2)), u, v, FACING + i * 1.9);

  // A rua, como ficou naquela noite: porta aberta, banco, quiosque, mala, e o relógio parado.
  for (const [u, v, floors, seed] of HOUSES) { const o = site.build(cold(terrace({ at: [0, 0], floors, brick: seed % 2 ? 'tijolo-escuro' : 'tijolo', ground: ['porta', seed % 3 ? 'porta' : 'loja'], seed })), u, v, FACING); site.screen(o, u, v, PAIR.wide, PAIR.deep, tallOfTerrace(floors)); }
  for (const [u, v] of LAMPS) { const l = gasLamp(0, 1); l.set(false); site.build(cold(new Group().add(l.object)), u, v, FACING); }
  site.build(cold(kiosk()), -13.4, 9.4, FACING + 0.3);
  site.build(streetClock(), 5.4, 15.2, FACING);
  site.build(postbox(), 4.7, 22.4, FACING);
  for (const [u, v, turn] of [[-4.7, 24.4, 0.2], [4.8, 28, -0.2]] as const) site.build(bench(), u, v, FACING + turn);
  for (const [i, [u, v]] of ([[4.5, 20], [-4.6, 26.6], [-4.8, 18.4]] as const).entries()) site.build(luggage(i * 7 + 3), u, v, FACING + i);
  for (const [i, [u, v]] of ([[-13.6, 22.6], [13.8, 23.6], [-13.6, 31], [13.6, 32]] as const).entries()) site.build(darkPost(i * 5 + 2), u, v, FACING);
  // Quem morava aqui: em pé nas calçadas, de costas, sem se mexer. Não lutam: são o que ficou.
  const crowd = ([[-5.4, 21], [5.8, 23.4], [6.4, 30.4], [-6, 30], [-5.9, 14.4], [-14.8, -3.4], [14.6, -2.4], [15.4, 8.6], [-14.9, 2.6], [8.6, 14.2]] as const).map(([u, v], i) => site.build(stander(i + 1), u, v, FACING + Math.PI + 0.6 * (wild(i) - 0.5)));
  // A passagem por onde ele chegou, acesa atrás dele.
  const way = moonGate(engine, site.at(0, FAR + 1.7));
  way.open(1);
  site.roots.push(way.object, way.glow);
  site.gate.object.visible = site.gate.glow.visible = false;

  site.swarm(new Tiles(16, { count: 46, period: 13, steps: 16, glyphs: "'.*", colors: ['#6f93d8', '#a9c6ff', '#48598c'], size: [0.7, 1.3], glow: 0.9, tint: 0.3, plate: 0, full: 84 }, (q, t) => [q(1) - 0.5 + 0.03 * Math.sin(t * 5 + q(3) * 6), 0.2 + 3.4 * (1 - t) * (0.5 + 0.5 * q(4)), q(2) - 0.5 + 0.05 * t, Math.min(1, t * 5, (1 - t) * 4) * 0.75], 77));
  const realm = site.finish(AIR, [{ at: site.at(0, -6), up: 6, zoom: 46 }]), paint = Object.fromEntries((Object.entries(TOWER_MATERIALS as Record<string, AsciiMaterialDef>)).map(([slot, base]) => { const own = PAINT[slot as Slot]; return [slot, { ...base, ...(typeof own === 'string' ? { color: own } : own ?? {}) }]; }));
  return {
    ...realm, gate: { ...realm.gate, open() {} }, zoom: [150, 146],
    // Da ponta da rua se vê tudo: as casas, e o farol inteiro contra a noite. Chegando à praça, ele de novo, de perto.
    views: [{ at: site.at(0, FAR), r: 4.4, zoom: 29.5, up: 21.6, lift: 5 }, { at: site.at(0, R + 3.6), r: 3.4, zoom: 41, up: 16.8, lift: 5 }],
    enter() { for (const [name, def] of Object.entries(paint)) engine.materials.retune(name, def); },
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      // Quando a lanterna passa, eles viram o corpo para ela. Só o corpo.
      crowd.forEach((o, i) => { const d = Math.hypot(hero.x - o.position.x, hero.z - o.position.z); if (d > 9) return; const want = Math.atan2(hero.x - o.position.x, hero.z - o.position.z), off = Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y)); if (Math.floor(time * 7 + i) !== Math.floor((time - dt) * 7 + i)) o.rotation.y += off * 0.22; });
    },
  };
}
