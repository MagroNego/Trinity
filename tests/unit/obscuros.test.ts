/** Os obscuros: quem cerca Montferraz, onde eles ficam, e o Apagador, que só se fere perto de um poste aceso. */
import { beforeEach, describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { freshJourney, type ItemId, might } from '../../src/game/journey';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, type Foe, FOES, type GameEvent, HERO, type Orders } from '../../src/game/rules';
import { GLOOM, SNUFF } from '../../src/game/foes';
import { type Skill } from '../../src/game/journey';
import { bosqueLand as land } from '../../src/world/bosque';
import { DARK_ROAD, FENCE, fencePosts, OLD_TOWN } from '../../src/world/leste';

const STEP = 1 / 60, STILL: Orders = { x: 0, z: 0 }, place = layPlace(LAYOUT), post = land.rounds.find((r) => r.id === 'praca')!.packs[0]!;
const lampAt = (i: number) => land.lamps[i]!;

describe('o cerco', () => {
  it('é só de obscuros, na estrada, no bairro e na praça', () => {
    for (const id of ['cerco', 'linha', 'praca']) for (const p of land.rounds.find((r) => r.id === id)!.packs) for (const [kind] of p.foes) expect(FOES[kind].clan, `${kind} em ${id}`).toBe('obscuro');
  });
  it('a cerca corta todas as estradas que saem da cidade, e quem leva a lanterna passa pelo meio dela', () => {
    for (const f of FENCE) {
      const [u, v, way] = f, c = land.at(u, v), a = land.at(u - Math.sin(way) * 5, v + Math.cos(way) * 5), b = land.at(u + Math.sin(way) * 5, v - Math.cos(way) * 5), h = { ...a };
      expect(land.roads.near(c.x, c.z).edge, `cerca em ${u}, ${v}, fora da estrada`).toBeLessThan(0.4);
      for (let i = 0; i < 400 && Math.hypot(b.x - h.x, b.z - h.z) > 0.3; i++) { const d = Math.hypot(b.x - h.x, b.z - h.z); Object.assign(h, land.stand({ x: h.x + ((b.x - h.x) / d) * 0.06, z: h.z + ((b.z - h.z) / d) * 0.06 }, HERO.radius)); }
      expect(Math.hypot(b.x - h.x, b.z - h.z), `cerca em ${u}, ${v}`).toBeLessThan(0.6);
      // Os moirões estão lá, em terra seca, e param quem anda por cima deles.
      for (const [pu, pv] of fencePosts(f)) { const p = land.at(pu, pv), q = land.stand({ x: p.x + 0.05, z: p.z }, HERO.radius); expect(Math.hypot(q.x - p.x, q.z - p.z), `moirão em ${pu.toFixed(1)}, ${pv.toFixed(1)}`).toBeGreaterThan(0.4); expect(land.shore(p.x, p.z)).toBeGreaterThan(0.3); }
    }
  });
  it('nada do cenário nasce em cima de um grupo, nem dentro da água', () => {
    const packs = ['cerco', 'linha', 'praca'].flatMap((id) => land.rounds.find((r) => r.id === id)!.packs), things = [...DARK_ROAD.carts, DARK_ROAD.car, ...DARK_ROAD.bags].map(([u, v]) => [DARK_ROAD.at[0] + u, DARK_ROAD.at[1] + v] as const);
    for (const [u, v] of [...things, OLD_TOWN.car, ...OLD_TOWN.carts, ...OLD_TOWN.bags]) {
      const p = land.at(u, v);
      expect(land.shore(p.x, p.z), `${u}, ${v}`).toBeGreaterThan(0.6);
      for (const k of packs) expect(Math.hypot(k.x - p.x, k.z - p.z), `${k.id} e ${u}, ${v}`).toBeGreaterThan(1.9);
    }
  });
});

describe('o Apagador', () => {
  let f: Fight, boss: Foe;
  beforeEach(() => {
    f = new Fight(place.start, 5, { ...place, rounds: [] });
    f.kit = 'nove';
    f.might = { ...f.might, crit: 0, life: 1e6 };
    for (const c of place.camps ?? []) f.woken.add(c.id);
    Object.assign(f.hero, { x: post.x, z: post.z + 5, life: 1e6, moon: 100 });
    boss = f['spawn']('apagador', post);
    Object.assign(boss, { heading: 0, state: 'anda', t: 0, rest: 99 });
    f.foes = [boss];
  });
  const hit = () => { const was = boss.life; boss.state = 'anda'; f['wound'](boss, 400, 0, false, false); return was - boss.life; };
  const dark = (...lamps: number[]) => { for (const i of lamps) f.lit[i] = false; };
  const run = (seconds: number, each: (seen: readonly GameEvent[]) => void = () => {}, o: Orders = STILL) => { for (let t = 0; t < seconds; t += STEP) { f.update(STEP, o); each(f.events); } };

  it('a praça tem quatro postes, e no meio dela a luz dos quatro chega', () => {
    expect(land.lamps.length).toBe(4);
    for (const l of land.lamps) expect(Math.hypot(l.x - post.x, l.z - post.z)).toBeLessThan(GLOOM.reach + 2);
  });
  it('no escuro o golpe quase não o fere; perto de um poste aceso, fere inteiro', () => {
    Object.assign(boss, { x: lampAt(0).x + 1, z: lampAt(0).z + 1 });
    const bright = hit();
    dark(0, 1, 2, 3);
    const dim = hit();
    expect(dim / bright).toBeCloseTo(GLOOM.take, 1);
    f.lit[0] = true;
    expect(hit()).toBe(bright);
  });
  it('o herói acende um poste apagado encostando nele, e só nele', () => {
    dark(1, 2);
    const l = lampAt(1), lit: number[] = [];
    Object.assign(f.hero, land.stand({ x: l.x + 1, z: l.z }, HERO.radius));
    run(0.1, (seen) => { for (const e of seen) if (e.type === 'poste' && e.on) lit.push(e.lamp); });
    expect([lit, f.lit[1], f.lit[2]]).toEqual([[1], true, false]);
  });
  it('de tempos em tempos ele vai a um poste e o apaga', () => {
    const out: number[] = [];
    Object.assign(boss, { rest: 0 });
    run(40, (seen) => { for (const e of seen) if (e.type === 'poste' && !e.on) out.push(e.lamp); });
    expect(out.length).toBeGreaterThan(0);
    expect(FOES.apagador.more![SNUFF.apaga - 1]!.shape).toBe('apaga');
  });
  it('quando ele cai, os quatro postes voltam', () => {
    dark(0, 1, 2, 3);
    boss.life = 1;
    f.lit[0] = true;
    Object.assign(boss, { x: lampAt(0).x + 1, z: lampAt(0).z + 1 });
    hit();
    run(1);
    expect([boss.state, f.lit.includes(false)]).toEqual(['morto', false]);
  });
});

it('o Apagador se vence no nível da praça por quem reacende os postes, e não de graça', () => {
  const j = freshJourney(), worn: ItemId[] = ['estilhaco', 'vigilia', 'sinete', 'casaca', 'apito', 'picareta'], TRAINS: readonly Skill[] = ['foice', 'encalco', 'colheita', 'condensacao', 'preamar', 'chute', 'aparo'];
  Object.assign(j, { level: 24, owned: worn, worn });
  for (let k = 0; k < 23; k++) j.skills[TRAINS[k % TRAINS.length]!]++;
  // Uma luta inteira, sem segunda chance: quanto durou, quantas vezes ele apagou um poste, e quem ficou de pé.
  const duel = (seed: number) => {
    const f = new Fight(place.start, seed, place), bot = createBot();
    Object.assign(f, { kit: 'nove', might: might(j), flasks: 6 });
    for (const c of place.camps ?? []) f.woken.add(c.id);
    f.foes = [];
    Object.assign(f.hero, land.stand({ x: post.x + 3, z: post.z + 3 }, HERO.radius), { life: f.might.life, moon: 100 });
    let snuffed = 0, hurt = 0;
    for (let t = 0; t < 420; t += STEP) {
      const boss = f.foes.find((o) => o.kind === 'apagador' && o.state !== 'morto'), far = (l: { x: number; z: number }) => Math.hypot(l.x - f.hero.x, l.z - f.hero.z), out = land.lamps.filter((_, i) => f.lit[i] === false).sort((a, b) => far(a) - far(b))[0];
      const go = (p: { x: number; z: number }): Orders => ({ x: (p.x - f.hero.x) / (far(p) || 1), z: (p.z - f.hero.z) / (far(p) || 1) });
      // Com ele no escuro, primeiro a luz; depois a luta.
      f.update(STEP, boss && out && !f.lamplit(boss) ? go(out) : f.fighting ? bot(f) : go(post));
      for (const e of f.events) { if (e.type === 'poste' && !e.on) snuffed++; if (e.type === 'ferido') hurt += e.damage; if (e.type === 'morte' && e.foe.kind === 'apagador') return { won: true, t, snuffed, hurt }; }
      if (f.hero.life <= 0) return { won: false, t, snuffed, hurt, left: boss ? boss.life / boss.most : 0 };
    }
    return { won: false, t: 420, snuffed, hurt };
  };
  const all = [1, 2, 3].map(duel), wins = all.filter((d) => d.won), told = JSON.stringify(all);
  expect(wins.length, told).toBeGreaterThan(0);
  for (const w of wins) { expect(w.t, told).toBeGreaterThan(35); expect(w.t, told).toBeLessThan(300); expect(w.hurt, told).toBeGreaterThan(60); expect(w.snuffed, told).toBeGreaterThan(0); }
}, 60_000);
