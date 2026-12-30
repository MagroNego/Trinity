/** O Pomar Suspenso: fim de tarde parado acima das nuvens, a qualquer hora. As folhas aqui sobem. */
import { CylinderGeometry, Group, type Object3D } from 'three';
import type { AsciiEngine } from '../../engine';
import { chestBox } from '../../models/countryside';
import { lamp, part } from '../../models/lamps';
import { tree } from '../../models/nature';
import { cloudSea, HEAP, orchardWorks } from '../../models/orchard';
import { ORCHARD, pomar } from '../../world/pomar';
import { dress, FACING, type Layout, type Realm, Site, Tiles } from './common';

/** Altura do mar de nuvens. */
const SEA = -15;
export const ORCHARD_LAYOUT: Layout = {
  // A arena não é usada: fica longe, para ninguém entrar nela.
  id: 'pomar', origin: ORCHARD.origin, path: [[900, 921, 1], [900, 920.5, 1]], arena: [900, 900, 1], ambush: { at: [900, 900], wake: 0, foes: [] }, waves: [],
  more: { land: pomar, camps: pomar.camps, rounds: pomar.rounds, tier: { life: 2.7, harm: 2, gain: 2.2, nerve: 2.5 }, start: { ...pomar.at(...ORCHARD.start), heading: FACING + Math.PI } },
  doors: [['fora', ...ORCHARD.door, 0], ['fora', ...ORCHARD.rope, 0], ['fora', ...ORCHARD.high, 0]], folk: [['bau', ...ORCHARD.chest], ...Object.entries(ORCHARD.chests).map(([id, at]) => [`bau:${id}`, ...at] as [string, number, number]), ['mirante', ...ORCHARD.lookout]],
};
const FINE = /^(viga|tabua|linho|tronco|raiz-viva|movel|gente|cesto|fruta)/, LIT = /^(raiz-viva|mar-nuvem|grama)/;

export function pomarRealm(engine: AsciiEngine, opened: (id: string) => boolean): Realm {
  const site = new Site(engine, ORCHARD_LAYOUT), works = orchardWorks(), sea = cloudSea(), { x: ox, z: oz } = ORCHARD.origin;
  site.mount(works.object, 0, 0, FACING, 0, FINE, LIT);
  site.mount(sea, 0, 0, FACING, SEA, FINE, LIT);
  const lift = <T extends Object3D>(o: T, u: number, v: number): T => { const p = pomar.at(u, v); o.position.y += pomar.floor(p.x, p.z); return o; };
  ORCHARD.trees.forEach(([u, v, size], i) => { const o = tree(60 + i * 7, 3.4, 3); lift(site.plant(dress(o, { folha: i % 3 === 1 ? 'folha-rubra' : 'folha-outono' }), u, v, i * 1.9, size), u, v); });
  for (const [u, v] of [[-2.6, 2.6], [5.8, -8.4], [2.4, -22.6], [-18.8, -23.4], [-12.6, -38], [-5.6, -40.4], [25.4, -18.6], [2.2, -47.2], [19.8, -52.4], [9.4, -59.4], [-3.2, -60.2], [4.4, -72.2], [12, -70.2], [22.8, -78], [-8.6, -81.4], [-3.4, -81.4], [-8.4, -111.2], [-13, -68], [33, -61.4]] as const) lift(site.light(lamp(1.4, 'vidro-quente', '#ffb066', 7, 7), u, v).object, u, v);
  // A corda por onde se desce, no mirante, e a de quem chega.
  for (const [u, v] of [ORCHARD.door, ORCHARD.rope, ORCHARD.high]) lift(site.lay(new Group().add(part(new CylinderGeometry(0.62, 0.7, 0.1, 18).translate(0, 0.05, 0).toNonIndexed().deleteAttribute('uv') as CylinderGeometry, 'muro-claro'), part(new CylinderGeometry(0.46, 0.46, 0.02, 18).translate(0, 0.11, 0).toNonIndexed().deleteAttribute('uv') as CylinderGeometry, 'escuro')), u, v, FACING, 'detail'), u, v);
  const { object: box, lid } = chestBox();
  lift(site.build(box, ORCHARD.chest[0], ORCHARD.chest[1] - 0.8, FACING, 'detail'), ...ORCHARD.chest);
  // As folhas sobem, devagar, e o vento as leva: é a marca do lugar.
  site.swarm(new Tiles(15, { count: 40, period: 12, steps: 24, glyphs: "*o+~'", colors: ['#ffc873', '#e2793f', '#c9563f', '#ffe0a0'], size: [1.2, 2.2], turn: 0.7, glow: 0.9, tint: 0.3, plate: 0.2, full: 90 }, (q, t) => { const sway = Math.sin(t * 13 + q(1) * 6) * 0.03; return [q(2) - 0.5 + t * 0.12 + sway, -5 + 11 * t, q(3) - 0.5 - sway, Math.min(1, t * 8, (1 - t) * 10)]; }));
  const realm = site.finish({
    sun: { color: '#ffc48a', intensity: 3.2, from: [-4.6, 3, 2.4] }, sky: { color: '#a99ad0', ground: '#c09a9c', intensity: 1.25 }, fill: { color: '#c08fa8', intensity: 0.4 },
    wet: 0, rain: 0, wind: [0.9, -0.2], fog: { density: 0, height: 0.6, patches: 0.4, color: '#c9a0a0' },
    grade: { saturation: 0.98, contrast: 1.08, light: [1.04, 1, 0.96], shadow: [0.02, 0.008, 0.04] }, shafts: 0.12, halos: 0.4, lamp: 0.5,
  }, [{ at: pomar.at(-9.6, -40), up: 1.2, zoom: 96 }]);
  let open = 0;
  const lids = Object.fromEntries(Object.keys(works.lids).map((id) => [id, 0]));
  return {
    ...realm, zoom: [112, 112], views: [{ at: pomar.at(-9.6, -43), r: 5, zoom: 88, up: 1.4, lift: 0.6 }, { at: pomar.at(...ORCHARD.crown.at), r: 12.5, zoom: 84, up: 1, lift: 0 }],
    // Quem chega acha as lajes no lugar, e os nós como os deixou.
    enter() { pomar.reset([...pomar.broken]); },
    update(time, dt, hero) {
      realm.update(time, dt, hero);
      pomar.drifts.forEach((d, i) => { works.drifts[i]!.position.set(d.u, d.y + 0.05 * Math.sin(time * 1.3 + i * 2), d.v); });
      works.pose(time, dt);
      for (const [id, lid] of Object.entries(works.lids)) { const k = (lids[id] = opened(id) ? Math.min(1, lids[id]! + dt * 1.8) : 0); lid.rotation.x = -1.9 * k * k * (3 - 2 * k); }
      open = opened('pomar') ? Math.min(1, open + dt * 1.8) : 0;
      lid.rotation.x = -1.9 * open * open * (3 - 2 * open);
      // As nuvens correm devagar, e o pedaço que saiu de um lado volta pelo outro.
      const { target, yaw, pitch } = engine.camera, away = (target.y - SEA) / Math.tan(pitch), slide = time * 0.22, x = target.x - Math.sin(yaw) * away - slide - ox, z = target.z - Math.cos(yaw) * away - oz, c = Math.SQRT1_2;
      const u = Math.round(((x - z) * c) / HEAP) * HEAP, v = Math.round(((x + z) * c) / HEAP) * HEAP;
      sea.position.set(ox + (u + v) * c + slide, SEA, oz + (v - u) * c);
    },
  };
}
