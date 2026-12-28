/** Os pontos da igreja: cada um dá uma coisa que se sente, e nenhum jeito de gastar deixa os outros para trás. */
import { describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { freshJourney, type Journey, might, PER_SKILL, type Skill, SKILLS, toNext, TOP_LEVEL, TOP_SKILL, tune } from '../../src/game/journey';
import { ARENA } from '../../src/game/place';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, type Foe, type GameEvent, type Orders } from '../../src/game/rules';
import { GUARD, MOVES } from '../../src/game/skills';
import { skillText } from '../../src/game/ui/trade';
import { bosqueLand as land } from '../../src/world/bosque';

const STEP = 1 / 60, LOOK = { x: 0, z: 0, look: { x: 0, z: 6 } } satisfies Orders;
const trained = (s: Skill, points = TOP_SKILL - 1): Journey => { const j = freshJourney(); j.level = TOP_LEVEL; for (let i = 0; i < points; i++) expect(tune(j, s, 1)).toBe(true); j.level = 1; return j; };
/** Um inimigo pesado à frente, que não reage, e o herói com os pontos de `j`. */
function field(j: Journey, kind: Foe['kind'] = 'bruto') {
  const f = new Fight({ x: 0, z: 0, heading: 0 });
  f.kit = 'nove';
  f.skipTo(0);
  for (let i = 0; i < 400 && !f.foes.length; i++) f.update(STEP, LOOK);
  (f as unknown as { queue: unknown[] }).queue = [];
  f.might = { ...might(j), crit: 0 };
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, heading: 0, moon: 60, act: null, safe: 0 });
  f.foes = [{ ...f.foes[0]!, id: 900, kind, x: ARENA.x, z: ARENA.z + 1.6, life: 9e5, state: 'anda', t: 0, rest: 999, heading: Math.PI, posture: 0, push: { x: 0, z: 0 } }];
  const play = (first: Partial<Orders>, time: number, after: Partial<Orders> = {}) => { const seen: GameEvent[] = []; for (let t = 0; t < time - 1e-9; t += STEP) { f.foes[0]!.rest = 999; f.update(STEP, { ...LOOK, ...(t === 0 ? first : after) }); seen.push(...f.events); } return seen; };
  return { f, foe: f.foes[0]!, play };
}
const hits = (seen: readonly GameEvent[]) => seen.filter((e): e is Extract<GameEvent, { type: 'acerto' }> => e.type === 'acerto');

describe('o chute', () => {
  it('acertando, dá crítico a tudo o que vem depois; no vazio, nada', () => {
    const { f, foe, play } = field(freshJourney());
    // Sorte que só passa quando a chance é maior que 10%.
    (f as unknown as { fate: () => number }).fate = () => 0.1;
    expect(hits(play({ attack: true }, 0.6)).some((e) => e.crit)).toBe(false);
    expect(play({ skill: 'chute' }, 0.5).some((e) => e.type === 'afiou')).toBe(true);
    expect(f.hero.keen).toBeGreaterThan(MOVES.chute.keen - 0.6);
    expect(hits(play({ attack: true }, 0.6)).every((e) => e.crit)).toBe(true);
    play({}, MOVES.chute.keen);
    expect(f.hero.keen).toBe(0);
    foe.z += 9;
    play({ skill: 'chute' }, 0.5);
    expect(f.hero.keen).toBe(0);
  });
  it('os pontos aumentam a chance, e não o dano dele', () => {
    const plain = might(freshJourney()), full = might(trained('chute'));
    expect(full.keen).toBeCloseTo(4 * PER_SKILL.keen, 5);
    expect(full.move.chute).toBe(plain.move.chute);
  });
});

describe('cada poder dá uma coisa só dele', () => {
  it('nenhum fica sem efeito, e o menu diz qual é', () => {
    const plain = JSON.stringify(might(freshJourney()));
    for (const s of SKILLS) { expect(JSON.stringify(might(trained(s, 1))), s).not.toBe(plain); expect(skillText(s, 2), s).toMatch(/\d/); expect(skillText(s, 2), s).not.toBe(skillText(s, 3)); }
  });
  it('encalço devolve lua ao acertar', () => {
    const spent = (j: Journey) => { const { f, play } = field(j); f.might = { ...f.might, moon: 0 }; play({ skill: 'encalco' }, 0.3); return 60 - f.hero.moon; };
    expect(spent(freshJourney()) - spent(trained('encalco'))).toBeCloseTo(4 * PER_SKILL.refund, 1);
  });
  it('a caça enche mais depressa', () => {
    const wait = (j: Journey) => { const { play } = field(j); let t = 0; for (let first = true; t < 3; t += STEP, first = false) if (hits(play(first ? { skill: 'caca' } : {}, STEP)).length) return t; return t; };
    expect(wait(trained('caca'))).toBeLessThan(wait(freshJourney()) * 0.78);
  });
  it('a marca enfraquece mais, a preamar pesa em quem está no ar, a vazante derruba por mais tempo e a guarda custa menos', () => {
    expect(might(trained('marca')).weak).toBeGreaterThan(0.2);
    expect(might(trained('preamar')).air).toBeGreaterThan(0.1);
    const down = (j: Journey) => { const { foe, play } = field(j, 'guerreiro'); play({ skill: 'vazante' }, 0.4); return foe.down; };
    expect(down(trained('vazante')) - down(freshJourney())).toBeCloseTo(4 * PER_SKILL.fall, 1);
    expect(might(trained('aparo')).guard).toBeLessThan(GUARD.cost);
  });
});

it('um nível custa sempre mais que o anterior, e nunca o dobro dele depois do quarto', () => { for (let l = 4; l < TOP_LEVEL - 1; l++) { expect(toNext(l + 1)).toBeGreaterThan(toNext(l)); expect(toNext(l + 1) / toNext(l)).toBeLessThan(1.5); } });

it('doze pontos bem ou mal gastos: a diferença na luta é pequena', () => {
  // Segundos para limpar os grupos da Várzea, no nível 13, com um herói que não morre. Antes do acerto, um jeito rendia 56% e outro menos que nada.
  const round = land.rounds.find((r) => r.id === 'varzea')!, time = (...skills: Skill[]) => {
    let sum = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const j = freshJourney(), place = layPlace(LAYOUT), f = new Fight(place.start, seed * 13, place), bot = createBot();
      j.level = TOP_LEVEL;
      for (const s of skills) for (let i = 1; i < TOP_SKILL; i++) tune(j, s, 1);
      Object.assign(j, { level: 13, worn: ['galho', 'sal', 'orvalho', 'musgo', 'mare', 'bigorna'], owned: ['galho', 'sal', 'orvalho', 'musgo', 'mare', 'bigorna'] });
      Object.assign(f, { kit: 'nove', might: { ...might(j), life: 1e6 }, flasks: 9999 });
      for (const c of place.camps ?? []) f.woken.add(c.id);
      for (const p of round.packs) {
        f.foes = [];
        Object.assign(f.hero, land.stand({ x: p.x + 2.6, z: p.z + 2.6 }, 0.36), { life: 1e6, moon: 100, act: null, safe: 0 });
        for (let t = 0, done = false; t < 60 && !done; t += STEP) {
          const d = Math.hypot(p.x - f.hero.x, p.z - f.hero.z) || 1;
          if (f.fighting) sum += STEP;
          f.update(STEP, f.fighting ? bot(f) : { x: (p.x - f.hero.x) / d, z: (p.z - f.hero.z) / d });
          done = f.events.some((e) => e.type === 'limpou' && e.pack === p.id);
        }
      }
    }
    return sum;
  };
  const plain = time(), builds = [time('foice', 'colheita', 'condensacao'), time('chute', 'marca', 'encalco'), time('caca', 'vazante', 'preamar')];
  for (const b of builds) expect(plain / b).toBeGreaterThan(1.08);
  expect(Math.max(...builds) / Math.min(...builds)).toBeLessThan(1.25);
}, 150_000);
