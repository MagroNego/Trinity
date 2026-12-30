/** O Amparo e a Derrubada, no mesmo chão do Bosque. Onde fica cada coisa está em `src/world/amparo.ts`; como cada uma é, em `src/models/amparo.ts`. */
import type { BufferGeometry, Object3D } from 'three';
import { bed, chair, chalkRing, fallenTrunk, hut, jetty, logPile, pot, rooted, ruler, smallStump, stump, tent, valeGate } from '../../models/amparo';
import type { Model } from '../../models/cast';
import { steam } from '../../models/city';
import { type FolkId, type Person, person } from '../../models/folk';
import { boat, cart } from '../../models/life';
import { lamp, part } from '../../models/lamps';
import { AMPARO, AMPARO_FOLK, FELLING, HUTS, LOOKOUT, ROOTED, TENT, YARD } from '../../world/amparo';
import { type Air, byName, dress, FACING, type Site, Tiles } from './common';
import type { Spot } from '../place';

const [AU, AV] = AMPARO.at;
export const VALEFOLK = (Object.entries(AMPARO_FOLK) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v]]) => [id, AU + u, AV + v] as const);
/** O ar do vale: fim de tarde parado, verde-dourado, com a névoa no fundo da bacia. Não chove e quase não venta. É tão claro quanto o resto da terra, e não mais. */
export const AMPARO_AIR: Air = {
  sun: { color: '#f4cf92', intensity: 2.9, from: [-4.8, 3.1, 2.2] }, sky: { color: '#8fa39a', ground: '#54543f', intensity: 0.84 }, fill: { color: '#8f9fb0', intensity: 0.36 },
  wet: 0, rain: 0, wind: [0.12, -0.05], fog: { density: 0.085, height: 0.7, patches: 0.9, color: '#8b9076' },
  grade: { saturation: 0.98, contrast: 1.04, light: [1.01, 1, 0.94], shadow: [0.016, 0.022, 0.03] }, shafts: 0.24, halos: 0.5, lamp: 0.4, open: 1,
};

/** `done` diz se uma página do diário já fechou; `live`, se o toco está à espera de quem o termine: aí quem aparece ali é o da luta. */
export function valley(site: Site, model: Model, disc: (r: number, seed: number) => BufferGeometry, done: (page: string) => boolean, live: () => boolean): (time: number, dt: number, hero: Spot & { speed: number }) => void {
  const { engine } = site, at = (u: number, v: number) => [AU + u, AV + v] as const;
  // O chão batido do meio, e um pouco em volta de cada casa.
  for (const [i, [u, v, r]] of ([[0, 0.6, 5.4], [6, -6, 2.8], [-9.6, -4.6, 2.4], [12.6, 1.2, 2.6], [-7.6, 5, 2.4]] as const).entries()) site.lay(part(disc(r, i * 5 + 2), 'terra'), ...at(u, v), i, 'scenery', 0.004 + 0.0007 * i);
  HUTS.forEach(({ at: [u, v], turn, wide }, i) => { const h = hut(wide, i); site.screen(site.build(h.object, ...at(u, v - wide * 0.4), FACING + turn, null), AU + u, AV + v + wide * 0.4, wide * 2.4, wide * 2.2, h.tall); });
  // Quem já terminou, com a cadeira de visita na frente.
  const blooms = ROOTED.map(({ at: [u, v], size, seed, chair: turn }) => {
    const { object, bloom } = rooted(seed, size);
    site.plant(object, ...at(u, v), FACING + turn * 0.4);
    site.build(chair(), AU + u + Math.sin(turn) * 1.3, AV + v + Math.cos(turn) * 1.35, FACING + turn + Math.PI + 0.25 * Math.sin(seed), 'detail');
    return bloom;
  });
  { const { at: [u, v], turn } = TENT; site.screen(site.build(dress(tent(3), { lona: 'gente-linho' }), ...at(u, v - 0.6), FACING + turn), AU + u, AV + v + 0.6, 2.9, 2.6, 2.1); }
  site.build(valeGate(), ...at(YARD.gate[0], YARD.gate[1]), FACING + YARD.gate[2], null);
  site.build(ruler(), ...at(...YARD.ruler), FACING, 'detail');
  site.lay(chalkRing(0.85), ...at(...YARD.chalk), 0, 'detail', 0.012);
  YARD.beds.forEach(([u, v, turn], i) => site.build(bed(i * 7 + 2), ...at(u, v), FACING + turn, 'detail'));
  site.build(pot(), ...at(...YARD.pot), FACING, 'detail');
  { const p = site.at(...at(...YARD.pot)); site.float(steam([[p.x, site.rise(p.x, p.z) + 0.95, p.z, 1.1]], 18)); }
  for (const [u, v] of [[11.4, 3.2], [3, -9.4], [-8.4, -4.6], [15.4, 3.2]] as const) site.light(lamp(1.5, 'vidro-quente', '#ffc074', 5, 6.5), ...at(u, v), FACING);
  // O cais, no rio, com o barco que traz quem chega.
  { const [u, v, turn] = YARD.dock; site.build(jetty(), ...at(u, v), FACING + turn, 'detail'); site.build(boat(), ...at(u + 2.6, v + 2), FACING + 1.2, 'detail'); site.light(lamp(1.6, 'vidro-quente', '#ffb066', 5, 6.5), ...at(u - 1.3, v - 1.6), FACING); }
  // No alto da beira, o lampião que o Quim traz depois.
  const thirtyFirst = site.light(lamp(1.7, 'vidro-quente', '#ffc074', 7, 8), LOOKOUT[0] + 1.7, LOOKOUT[1] - 0.4, FACING);
  thirtyFirst.object.visible = false;
  site.build(chair(), LOOKOUT[0] - 1.1, LOOKOUT[1] + 0.9, FACING + 2.5, 'detail');
  // A Derrubada: tudo o que se cortou e ninguém veio buscar.
  site.lay(part(disc(9.4, 11), 'terra'), FELLING.stump[0], FELLING.stump[1] + 0.6, 0, 'scenery', 0.004);
  { const [u, v, turn] = FELLING.trunk; site.build(fallenTrunk(15), u, v, FACING + turn, null); }
  FELLING.stumps.forEach(([u, v, r], i) => site.build(smallStump(r, i * 1.7), u, v, FACING + i, null));
  FELLING.piles.forEach(([u, v, turn], i) => site.build(logPile(i * 9 + 4), u, v, FACING + turn, null));
  site.build(cart(), FELLING.cart[0], FELLING.cart[1], FACING + FELLING.cart[2], 'detail');
  const alive = site.build(stump(true), ...FELLING.stump, FACING, null), dead = site.build(stump(false), ...FELLING.stump, FACING, null);

  // Paina no ar: sobe um pouco, desce um pouco, e quase não chega ao chão.
  const middle = site.at(AU, AV), down = new Tiles(15, { count: 26, period: 23, steps: 26, glyphs: "*o.'", colors: ['#f2f0dc', '#dfe6c0', '#f6e3d8'], size: [0.9, 1.6], turn: 0.5, glow: 0.7, tint: 0.2, plate: 0.15, full: 90 },
    (q, t) => [q(2) - 0.5 + 0.14 * t + 0.03 * Math.sin(t * 9 + q(1) * 6), 0.4 + 3.1 * q(4) + 0.5 * Math.sin(t * 7 + q(5) * 6) - 0.9 * t, q(3) - 0.5 + 0.03 * Math.cos(t * 8 + q(6) * 6), Math.min(1, t * 6, (1 - t) * 6)]);
  down.share = (p) => Math.min(1, Math.max(0, (31 - Math.hypot(p.x - middle.x, p.z - middle.z)) / 12));
  site.swarm(down);

  // Quem mora ali. A casca e a folha de cada um são peças à parte, para sumirem quando ele sara.
  const people = (Object.entries(AMPARO_FOLK) as [FolkId, readonly [number, number, number]][]).map(([id, [u, v, turn]]) => {
    const { x, z } = site.at(AU + u, AV + v), p: Person = person(model, id, x, z, FACING + turn), leaf: Object3D[] = [], bark: Object3D[] = [];
    p.root.position.y = site.rise(x, z);
    p.root.traverse((o) => { const name = ((o as { material?: { name?: string } }).material?.name) ?? ''; if (name === 'virada-folha') leaf.push(o); else if (name === 'virada-casca') bark.push(o); });
    engine.add(p.root, { layer: 'character', material: byName });
    engine.contact(p.root, 0.34, 0.42);
    site.roots.push(p.root);
    return { ...p, id, x, z, leaf, bark };
  });
  let state = '';
  return (_time, dt, hero) => {
    const healed = done('toco'), home = done('portao'), fight = live(), now = `${healed}${home}${fight}`;
    if (now !== state) {
      state = now;
      for (const b of blooms) b.visible = healed;
      alive.visible = !healed && !fight;
      dead.visible = healed;
      thirtyFirst.object.visible = home;
      for (const p of people) {
        for (const o of p.leaf) o.visible = !healed;
        // A Inês ainda está presa: nela a casca solta por último, e isso leva meses.
        for (const o of p.bark) o.visible = p.id === 'ines' || !healed;
      }
    }
    if (!home) thirtyFirst.light.intensity = 0;
    for (const p of people) if (dt === 0 || Math.hypot(hero.x - p.x, hero.z - p.z) < 26) p.update(dt, hero);
  };
}
