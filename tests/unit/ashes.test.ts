import { describe, expect, it } from 'vitest';
import { ASH, type Ash, ASH_NAMES, GAIT, KEYED, STEP } from '../../src/game/ashes';
import { closePage, openPage, pageOf } from '../../src/game/diary';
import { ASH_SKILLS, crafts, craftOf, freeAsh, freePoints, freshJourney, might, restoreJourney, SKILLS, TOP_SKILL, tune, tuneAsh } from '../../src/game/journey';
import { ARENA } from '../../src/game/place';
import { Fight, type Foe, type GameEvent, HERO, type Orders } from '../../src/game/rules';
import { DASH } from '../../src/game/rules';
import { POSTURE } from '../../src/game/skills';

const TICK = 1 / 60, LOOK = { look: { x: 0, z: 5 } }, STILL: Orders = { x: 0, z: 0, ...LOOK };
const key = (a: Ash) => (Object.keys(KEYED) as (keyof typeof KEYED)[]).find((m) => KEYED[m] === a)!;
/** Herói com o anel no meio da arena, mirando cinco metros para +z, e inimigos que não atacam. */
function field(...at: readonly (readonly [x: number, z: number, kind?: Foe['kind']])[]) {
  const f = new Fight({ x: 0, z: 0, heading: 0 });
  f.kit = 'nove';
  f.might = { ...f.might, crit: 0 };
  f.skipTo(0);
  for (let i = 0; i < 400 && !f.foes.length; i++) f.update(TICK, STILL);
  (f as unknown as { queue: unknown[] }).queue = [];
  const model = f.foes[0]!;
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, heading: 0, moon: 100, act: null, look: 0, safe: 0 });
  f.foes = at.map(([x, z, kind = 'guerreiro'], i) => ({ ...model, id: 900 + i, kind, x: ARENA.x + x, z: ARENA.z + z, life: 90000, state: 'anda' as const, t: 0, rest: 999, hard: 999, posture: 0, push: { x: 0, z: 0 } }));
  f.weapon = 'anel';
  return f;
}
/** Presos no lugar: o que se mede é o golpe, e não o passo deles. */
const pin = (f: Fight) => { const at = f.foes.map((o) => ({ x: o.x, z: o.z })); return () => f.foes.forEach((o, i) => Object.assign(o, at[i], { state: o.state === 'morto' ? 'morto' : 'aparado', t: -999, posture: 0 })); };
function play(f: Fight, first: Partial<Orders>, time: number, after: Partial<Orders> = {}, each: () => void = () => {}): GameEvent[] {
  const seen: GameEvent[] = [];
  for (let t = 0; t < time - 1e-9; t += TICK) { f.update(TICK, { ...STILL, ...(t === 0 ? first : after) }); seen.push(...f.events); each(); }
  return seen;
}
const cast = (f: Fight, a: Ash, time = 1.3, after: Partial<Orders> = {}, each?: () => void, more: Partial<Orders> = {}) => play(f, { skill: key(a), ...more }, time, after, each);
const hits = (seen: readonly GameEvent[], foe?: Foe) => seen.filter((e) => e.type === 'acerto' && (!foe || e.target === foe)) as Extract<GameEvent, { type: 'acerto' }>[];
const has = (seen: readonly GameEvent[], type: GameEvent['type']) => seen.some((e) => e.type === type);
const harm = (seen: readonly GameEvent[]) => hits(seen).reduce((n, e) => n + e.damage, 0);

describe('o anel na mão', () => {
  it('troca-se fora da luta; no meio dela, não', () => {
    const f = field([0, 3]);
    f.weapon = 'foice';
    expect(f.fighting).toBe(true);
    expect(f.wield('anel')).toBe(false);
    f.foes = [];
    f.stage = 'refugio';
    expect(f.wield('anel')).toBe(true);
    expect(f.weapon).toBe('anel');
  });
  it('cada tecla da foice tem a sua skill, gasta a lua dela e não sai de novo antes da hora', () => {
    expect([...new Set(Object.values(KEYED))].sort()).toEqual([...ASH_NAMES].sort());
    for (const a of ASH_NAMES) {
      const f = field([0, 3]);
      if (a === 'brasas' || a === 'estalo') { cast(f, 'punhado'); f.hero.moon = 100; }
      const before = f.hero.moon;
      f.update(TICK, { ...STILL, skill: key(a) });
      expect(f.hero.act, a).toMatchObject({ kind: 'cinza', ash: a });
      expect(before - f.hero.moon, a).toBeCloseTo(ASH[a].cost, 0);
      expect(f.ashes.rests[a], a).toBeGreaterThan(ASH[a].rest - 0.05);
      play(f, {}, 1.4);
      if (a !== 'roda' && a !== 'brasas' && a !== 'estalo') expect(cast(f, a, 0.1).filter((e) => e.type === 'cinza-falta'), a).toEqual([{ type: 'cinza-falta', ash: a, why: 'tempo' }]);
    }
  });
  it('sem lua ela não sai, e avisa; e nenhuma skill da foice sai com o anel', () => {
    const f = field([0, 3]);
    f.hero.moon = 3;
    const seen = cast(f, 'salto', 0.4);
    expect(seen.find((e) => e.type === 'cinza-falta')).toEqual({ type: 'cinza-falta', ash: 'salto', why: 'lua' });
    expect(has(seen, 'cinza') || has(seen, 'skill')).toBe(false);
  });
});

describe('punhado, brasas e estalo', () => {
  it('o punhado cai onde está a mira, bate uma vez e deixa a cinza no chão até o estalo', () => {
    const f = field([0, 5], [6, 5]), hold = pin(f), seen = cast(f, 'punhado', 1, {}, hold);
    expect(hits(seen, f.foes[0]!)).toHaveLength(1);
    expect(hits(seen, f.foes[1]!)).toHaveLength(0);
    expect(f.ashes.field).toMatchObject({ x: ARENA.x, z: ARENA.z + 5 });
    play(f, {}, 25, {}, hold);
    expect(f.ashes.field).not.toBeNull();
    cast(f, 'estalo', 1, {}, hold);
    expect(f.ashes.field).toBeNull();
  });
  it('quem pisa na cinza leva mais, e por alguns segundos depois de sair dela', () => {
    const f = field([0, 5]), foe = f.foes[0]!, blow = () => { const was = foe.life; f['deal'](foe, 100, 0, 0, false); return was - foe.life; };
    pin(f)();
    const plain = blow();
    cast(f, 'punhado', 0.8, {}, pin(f));
    expect(blow() / plain).toBeCloseTo(ASH.punhado.weak, 1);
    foe.x += 8;
    foe.heading = Math.atan2(f.hero.x - foe.x, f.hero.z - foe.z);
    play(f, {}, ASH.punhado.time - 0.5, {}, pin(f));
    expect(blow() / plain).toBeCloseTo(ASH.punhado.weak, 1);
    play(f, {}, 1, {}, pin(f));
    expect(blow() / plain).toBeCloseTo(1, 1);
  });
  it('sem cinza no chão, nem as brasas nem o estalo saem, e nada se gasta', () => {
    for (const a of ['brasas', 'estalo'] as const) {
      const f = field([0, 5]), seen = cast(f, a, 0.3);
      expect(seen.find((e) => e.type === 'cinza-falta')).toEqual({ type: 'cinza-falta', ash: a, why: 'cinza' });
      expect(f.hero.moon).toBe(100);
    }
  });
  it('pedidas logo depois do punhado, as brasas esperam a cinza cair', () => {
    const f = field([0, 5]);
    cast(f, 'punhado', 0.25);
    expect(has(cast(f, 'brasas', 0.6), 'brasas')).toBe(true);
  });
  it('as brasas dão crítico; o estalo com elas bate bem mais do que sem elas', () => {
    const boom = (lit: boolean) => { const f = field([0, 5]), hold = pin(f); cast(f, 'punhado', 0.8, {}, hold); if (lit) { cast(f, 'brasas', 0.5, {}, hold); expect(f.hero.keen).toBeGreaterThan(ASH.brasas.keen - 0.6); f.hero.keen = 0; } return harm(cast(f, 'estalo', 1, {}, hold)); };
    expect(boom(false) / boom(true)).toBeCloseTo(ASH.estalo.bare, 1);
  });
  it('os dedos estalam antes, e a explosão vem num instante depois, no meio da cinza', () => {
    const f = field([0, 5], [3.4, 5], [0, 12]), hold = pin(f);
    cast(f, 'punhado', 0.8, {}, hold);
    let t = 0, snap = 0, blast = 0;
    const seen = cast(f, 'estalo', 1, {}, () => { hold(); t += TICK; if (has(f.events, 'estala')) snap = t; if (has(f.events, 'explode')) blast = t; });
    expect(snap).toBeGreaterThan(0.3);
    expect(blast - snap).toBeCloseTo(ASH.estalo.from - ASH.estalo.snap, 1);
    expect([hits(seen, f.foes[0]!).length, hits(seen, f.foes[1]!).length, hits(seen, f.foes[2]!).length]).toEqual([1, 1, 0]);
  });
});

describe('controle e sustento', () => {
  it('rajada: nove cinzas, a última mais forte; de frente ele não para e leva metade, de costas para', () => {
    const f = field([0, 4]), hold = pin(f), got = hits(cast(f, 'rajada', 1.4, {}, hold)).map((e) => e.damage);
    expect(got).toHaveLength(ASH.rajada.hits);
    expect(got.at(-1)! / got[0]!).toBeCloseTo(ASH.rajada.last / ASH.rajada.damage, 0);
    for (const [z, still] of [[4, true], [-4, false]] as const) {
      const g = field([0, z]), life = g.hero.life;
      cast(g, 'rajada', 0.4);
      (g as unknown as { hurt(n: number, a: number, by: Foe): void }).hurt?.(10, 0, g.foes[0]!);
      const stood = g['stands'](10, 0, g.foes[0]!);
      expect(stood).toBe(still);
      if (still) expect(life - g.hero.life).toBeCloseTo(10 * ASH.rajada.less, 0);
    }
  });
  it('roda: puxa os leves, fere enquanto gira, explode sozinha no fim e devolve vida até o teto', () => {
    const f = field([1.8, 3]), foe = f.foes[0]!;
    foe.life = 9e6;
    f.hero.life = 10;
    const far = Math.abs(foe.x - ARENA.x), free = () => Object.assign(foe, { state: 'aparado', t: -999, push: { x: 0, z: 0 } }), seen = cast(f, 'roda', 3.2, {}, free);
    expect(Math.abs(foe.x - ARENA.x)).toBeLessThan(far - 0.8);
    expect(hits(seen, foe)).toHaveLength(Math.floor(ASH.roda.time / ASH.roda.tick + 1e-6) + 1);
    expect(seen.filter((e) => e.type === 'explode' && e.ash === 'roda')).toHaveLength(1);
    expect(f.hero.life).toBeGreaterThan(12);
    expect(f.hero.life).toBeLessThanOrEqual(10 + f.might.life * ASH.roda.most + 1e-6);
  });
  it('roda: a mesma tecla de novo estala antes da hora, sem gastar nada', () => {
    const f = field([0, 3]), hold = pin(f);
    cast(f, 'roda', 1, {}, hold);
    const moon = f.hero.moon, seen = cast(f, 'roda', 0.3, {}, hold);
    expect(has(seen, 'estala') && has(seen, 'explode')).toBe(true);
    expect(f.hero.moon).toBeGreaterThanOrEqual(moon);
    expect(f.ashes.wheel).toBeNull();
  });
  it('flecha: recua, mira enquanto a tecla está apertada, e explode em quem pega e em volta', () => {
    const f = field([0, 7], [1.6, 7]), hold = pin(f), z = f.hero.z, aiming = cast(f, 'flecha', 0.9, { aiming: true }, hold, { aiming: true });
    expect(z - f.hero.z).toBeCloseTo(ASH.flecha.back, 0);
    expect(has(aiming, 'flecha')).toBe(false);
    const seen = play(f, {}, 0.8, {}, hold), [one, two] = f.foes.map((o) => hits(seen, o).map((e) => e.damage));
    expect(one).toHaveLength(1);
    expect(two![0]! / one![0]!).toBeCloseTo(ASH.flecha.around, 1);
    const g = field([0, 7]);
    expect(has(cast(g, 'flecha', 0.6), 'flecha'), 'só um toque').toBe(true);
  });
  it('salto: bate em cima do alvo e volta para onde ele estava', () => {
    const f = field([0, 7], [1.5, 7], [0, -5]), hold = pin(f), { x, z } = f.hero;
    let far = 0;
    const seen = cast(f, 'salto', 1.2, {}, () => { hold(); far = Math.max(far, Math.hypot(f.hero.x - x, f.hero.z - z)); });
    expect(far).toBeGreaterThan(4.5);
    expect(Math.hypot(f.hero.x - x, f.hero.z - z)).toBeLessThan(0.15);
    expect(f.foes.map((o) => hits(seen, o).length)).toEqual([1, 1, 0]);
  });
  it('esfera: atira junto com os golpes fortes das outras skills, e vai embora', () => {
    const f = field([0, 7]), hold = pin(f), alone = hits(cast(f, 'salto', 1.4, {}, hold)).length;
    f.ashes.refill();
    f.hero.moon = 100;
    cast(f, 'esfera', 0.8, {}, hold);
    expect(hits(cast(f, 'salto', 1.4, {}, hold))).toHaveLength(alone + ASH.esfera.hits);
    play(f, {}, ASH.esfera.time, {}, hold);
    expect(f.ashes.orb).toBe(0);
    expect(ASH.esfera.rest).toBeGreaterThan(3 * ASH.salto.rest);
  });
});

describe('ninguém luta plantado', () => {
  const setup = (a: Ash) => { const f = field([0, 14]); if (a === 'brasas' || a === 'estalo') { play(f, { skill: key('punhado') }, 0.9, {}, pin(f)); f.hero.moon = 100; f.hero.act = null; } return f; };
  it('com a direção apertada, ele anda em toda skill menos no salto, e continua olhando para o inimigo', () => {
    for (const a of ASH_NAMES) {
      const f = setup(a), { x } = f.hero, s = ASH[a], long = 'next' in s ? Math.min(0.5, s.next) : 0.5, aiming = a === 'flecha', way = { x: 1, z: 0, aiming };
      let walked = false;
      cast(f, a, long, way, () => { walked ||= f.ashes.stroll; }, way);
      const far = Math.abs(f.hero.x - x);
      if (a === 'salto') { expect(far, a).toBeLessThan(0.1); expect(walked, a).toBe(false); continue; }
      const time = aiming ? long - ASH.flecha.dash : long;
      expect(far / (HERO.speed * GAIT[a].walk * time), a).toBeGreaterThan(0.85);
      expect(far / (HERO.speed * GAIT[a].walk * time), a).toBeLessThan(1.05);
      expect(walked, a).toBe(true);
      expect(Math.abs(f.hero.heading), a).toBeLessThan(0.35);
    }
  });
  it('sem direção, cada golpe tem o seu passo: o arremesso avança, a rajada empurra para trás', () => {
    for (const a of ['punhado', 'brasas', 'estalo', 'rajada', 'roda', 'esfera'] as const) { const f = setup(a), { z } = f.hero; cast(f, a, 1.2); expect(f.hero.z - z, a).toBeCloseTo(GAIT[a].step, 1); }
    // Com alguém na frente, ele não entra em cima.
    const f = field([0, 1.4]), { z } = f.hero;
    cast(f, 'punhado', 0.6, {}, pin(f));
    expect(f.hero.z - z).toBeLessThan(0.3);
  });
  it('nos golpes de mão também se anda; com a foice, continua como era', () => {
    const drift = (w: 'anel' | 'foice') => { const f = field([0, 14]); f.weapon = w; const { x } = f.hero; play(f, { attack: true, x: 1 }, 0.25, { x: 1 }); return Math.abs(f.hero.x - x); };
    expect(drift('anel')).toBeGreaterThan(0.4);
    expect(drift('foice')).toBeLessThan(0.05);
  });
});

describe('a esquiva do anel', () => {
  it('é uma só, mais longa que a da foice, e volta em dois segundos', () => {
    const f = field([0, 9]), z = f.hero.z;
    play(f, { x: 0, z: -1, dash: true }, 0.4);
    expect(z - f.hero.z).toBeGreaterThan(DASH.distance + 1);
    expect(f.dashes).toBe(0);
    const left = f.hero.z;
    play(f, { x: 0, z: -1, dash: true }, 0.4);
    expect(left - f.hero.z).toBeLessThan(0.01);
    play(f, {}, STEP.rest - 0.7);
    expect(f.dashes).toBe(1);
  });
  it('a foice continua com as três dela', () => {
    const f = field([0, 9]);
    f.weapon = 'foice';
    expect(f.dashes).toBe(DASH.links);
    expect(POSTURE.bonus).toBeGreaterThan(1);
  });
});

describe('ganhar o anel, e as velas dele', () => {
  const ready = () => { const j = freshJourney(); j.level = 26; j.diary.done.push(...['sino'], 'fornos'); return j; };
  it('a Brita só pede depois dos sobrinhos; doze carvões valem o Ashband, já na mão', () => {
    const j = ready();
    expect(pageOf('anel')!.after).toEqual(['fornos']);
    j.diary.open.push('anel');
    j.bag.carvao = 11;
    expect(closePage(j, 'anel')).toBeNull();
    expect(j.ring).toBe(false);
    j.bag.carvao = 13;
    expect(closePage(j, 'anel')?.id).toBe('anel');
    expect([j.ring, j.weapon, j.bag.carvao]).toEqual([true, 'anel', 1]);
    expect(openPage(j, 'anel')).toBe(false);
  });
  it('as duas armas têm os mesmos pontos, repartidos à parte', () => {
    const j = Object.assign(ready(), { ring: true });
    for (let i = 0; i < 4; i++) expect(tune(j, 'caca', 1)).toBe(true);
    expect([freePoints(j), freeAsh(j)]).toEqual([21, 25]);
    for (let i = 1; i < TOP_SKILL; i++) expect(tuneAsh(j, 'estalo', 1)).toBe(true);
    expect(tuneAsh(j, 'estalo', 1)).toBe(false);
    expect([freePoints(j), freeAsh(j)]).toEqual([21, 21]);
    expect(crafts(j)).toEqual(SKILLS);
    j.weapon = 'anel';
    expect(crafts(j)).toEqual(ASH_SKILLS);
    expect([craftOf(j, 'estalo'), craftOf(j, 'caca')]).toEqual([5, 5]);
    expect(might(j).ash.estalo).toBeGreaterThan(1.3);
  });
  it('o save guarda o anel, a arma da mão e as velas; um save de antes dele continua com a foice', () => {
    const j = Object.assign(ready(), { ring: true, weapon: 'anel' as const });
    tuneAsh(j, 'roda', 1);
    const back = restoreJourney(JSON.stringify(j));
    expect([back.ring, back.weapon, back.ash.roda]).toEqual([true, 'anel', 2]);
    const { ring: _r, weapon: _w, ash: _a, ...old } = j, before = restoreJourney(JSON.stringify(old));
    expect([before.ring, before.weapon, freeAsh(before)]).toEqual([false, 'foice', before.level - 1]);
    // Um save mexido não dá a arma a quem não a ganhou.
    expect(restoreJourney(JSON.stringify({ ...j, ring: false })).weapon).toBe('foice');
  });
});
