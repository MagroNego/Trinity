import { describe, expect, it } from 'vitest';
import { ARENA } from '../../src/game/place';
import { Fight, type Foe, FOES, type GameEvent, HERO, type Orders } from '../../src/game/rules';
import { BASIC, CYCLE, GUARD, HARSH, type Move, MOVE_NAMES, MOVES, POSTURE } from '../../src/game/skills';

const STEP = 1 / 60, LOOK = { look: { x: 0, z: 6 } }, STILL: Orders = { x: 0, z: 0, ...LOOK };
/** Herói no meio da arena, mirando para +z, com inimigos em volta que não atacam. */
function field(...at: readonly (readonly [x: number, z: number, kind?: Foe['kind']])[]) {
  const f = new Fight({ x: 0, z: 0, heading: 0 });
  f.kit = 'nove';
  f.skipTo(0);
  for (let i = 0; i < 400 && !f.foes.length; i++) f.update(STEP, STILL);
  (f as unknown as { queue: unknown[] }).queue = [];
  const model = f.foes[0]!;
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, heading: 0, moon: 100, act: null, look: 0, safe: 0 });
  f.foes = at.map(([x, z, kind = 'bruto'], i) => ({ ...model, id: 900 + i, kind, x: ARENA.x + x, z: ARENA.z + z, life: 90000, state: 'aparado' as const, t: -999, rest: 999, posture: 0, push: { x: 0, z: 0 } }));
  return f;
}
/** Inimigos de pé, que apanham como sempre, mas presos no lugar. */
const awake = (f: Fight) => { for (const o of f.foes) Object.assign(o, { state: 'anda', t: 0 }); return f; };
function play(f: Fight, first: Partial<Orders>, time: number, after: Partial<Orders> = {}, each: () => void = () => {}): GameEvent[] {
  const seen: GameEvent[] = [];
  for (let t = 0; t < time - 1e-9; t += STEP) { f.update(STEP, { ...STILL, ...(t === 0 ? first : after) }); seen.push(...f.events); each(); }
  return seen;
}
const hits = (seen: readonly GameEvent[], foe: Foe) => seen.filter((e) => e.type === 'acerto' && e.target === foe).length;
const used = (seen: readonly GameEvent[]) => seen.flatMap((e) => (e.type === 'skill' ? [e.move] : []));
const has = (seen: readonly GameEvent[], type: GameEvent['type']) => seen.some((e) => e.type === type);

describe('custo e recarga', () => {
  it('cada skill gasta a lua dela e não sai de novo antes da hora', () => {
    for (const move of MOVE_NAMES.filter((m) => m !== 'reversa')) {
      const f = field([0, 2]), { cost, rest } = MOVES[move];
      f.update(STEP, { ...STILL, skill: move });
      expect(f.hero.act?.kind, move).toBe('skill');
      expect(100 - f.hero.moon, move).toBeCloseTo(cost - (cost ? 0 : 0), 0);
      expect(f.hero.moves[move], move).toBeCloseTo(rest, 5);
      expect(used(play(f, {}, 2.3)), move).toEqual([]);
      if (rest > 3) expect(play(f, { skill: move }, 0.1).filter((e) => e.type === 'falta'), move).toEqual([{ type: 'falta', move, why: 'tempo' }]);
    }
  });
  it('sem lua ela não sai, e avisa', () => {
    const f = field([0, 2]);
    f.hero.moon = 3;
    const seen = play(f, { skill: 'caca' }, 0.3);
    expect(used(seen)).toEqual([]);
    expect(seen.find((e) => e.type === 'falta')).toEqual({ type: 'falta', move: 'caca', why: 'lua' });
  });
  it('os cortes devolvem lua: por golpe, com pouco a mais por inimigo', () => {
    const gain = (n: number) => { const f = field(...Array.from({ length: n }, (_, i) => [(i - n / 2) * 0.5, 1.7] as const)); f.hero.moon = 10; play(f, { attack: true }, 0.3); return f.hero.moon - 10; };
    expect(gain(1)).toBeGreaterThan(BASIC.moon);
    expect(gain(1)).toBeLessThan(BASIC.moon + 1);
    expect(gain(6) - gain(1)).toBeCloseTo(BASIC.extra * BASIC.most, 5);
  });
});

describe('o que cada uma faz', () => {
  it('encalço: chega em quem está sob a mira, de longe, e corta uma vez', () => {
    const f = field([3, 7], [-4, 3]), seen = play(f, { skill: 'encalco', look: { x: 3, z: 7 } }, 0.7);
    expect(Math.hypot(f.hero.x - f.foes[0]!.x, f.hero.z - f.foes[0]!.z)).toBeLessThan(2.2);
    expect([hits(seen, f.foes[0]!), hits(seen, f.foes[1]!)]).toEqual([1, 0]);
  });
  it('chute: para quem estava armando o golpe, devolve lua, e no vazio não devolve', () => {
    const f = field([0, 1.4, 'guerreiro']), foe = f.foes[0]!;
    f.hero.moon = 20;
    Object.assign(foe, { state: 'golpe', t: 0.1, struck: false, heading: Math.PI, open: 1.15 });
    const seen = play(f, { skill: 'chute' }, 0.4);
    expect(has(seen, 'interrompeu')).toBe(true);
    expect(has(seen, 'ferido')).toBe(false);
    expect(f.hero.moon).toBeGreaterThan(29);
    const g = field([0, 8]);
    g.hero.moon = 20;
    play(g, { skill: 'chute' }, 0.4);
    expect(g.hero.moon).toBeLessThan(22);
  });
  it('corte comum não para um golpe que já vai no meio; o chute para', () => {
    const swing = (o: Partial<Orders>) => { const f = field([0, 1.4, 'guerreiro']); Object.assign(f.foes[0]!, { state: 'golpe', t: FOES.guerreiro.from * 0.4, struck: false, heading: Math.PI }); return has(play(f, o, 0.5), 'ferido'); };
    expect(swing({ attack: true })).toBe(true);
    expect(swing({ skill: 'chute' })).toBe(false);
  });
  it('preamar: ergue os leves por mais de um segundo, e o pesado fica no chão', () => {
    const f = awake(field([-0.6, 1.8, 'guerreiro'], [0.8, 1.8, 'bruto'])), [light, tough] = f.foes as [Foe, Foe];
    let up = 0, high = 0;
    play(f, { skill: 'preamar' }, 2.6, {}, () => { if (light.y > 0) up += STEP; high = Math.max(high, tough.y); });
    expect(up).toBeGreaterThan(1.3);
    expect(up).toBeLessThan(2);
    expect(high).toBe(0);
  });
  it('condensação: esmaga quem está no ar com o dobro do dano, e o derruba', () => {
    const lost = (air: boolean) => { const f = field([0, 1.8, 'guerreiro']), foe = f.foes[0]!; if (air) Object.assign(foe, { state: 'ar', t: 0, y: 1.6, vy: 0.5, drift: 0.45 }); const seen = play(f, { skill: 'condensacao' }, 0.7); return { dano: 90000 - foe.life, caiu: has(seen, 'baque') }; };
    const ground = lost(false), air = lost(true);
    expect([ground.caiu, air.caiu]).toEqual([false, true]);
    // No chão ele estava de guarda aberta, que também aumenta o dano: tira isso da conta.
    expect(air.dano / (ground.dano / POSTURE.bonus)).toBeCloseTo(MOVES.condensacao.slam, 1);
  });
  it('condensação: do quinto em diante, metade; ninguém fica de fora', () => {
    const f = field(...Array.from({ length: 6 }, (_, i) => [Math.sin(i) * 1.2, 1.6 + Math.cos(i) * 1.2] as const));
    play(f, { skill: 'condensacao' }, 0.6);
    const lost = f.foes.map((o) => 90000 - o.life).sort((a, b) => b - a);
    expect(lost.every((v) => v > 0)).toBe(true);
    expect(lost[5]! / lost[0]!).toBeCloseTo(MOVES.condensacao.spare, 1);
  });
  it('colheita avança com cinco cortes, e só de dentro dela sai o giro de volta', () => {
    const f = field([0, 3.4]), foe = f.foes[0]!, from = f.hero.z;
    expect(hits(play(f, { skill: 'colheita' }, 1.1), foe)).toBeGreaterThanOrEqual(3);
    expect(f.hero.z - from).toBeGreaterThan(1);
    const g = field([0, 1.8]), first = play(g, { skill: 'colheita' }, 0.55), back = play(g, { parry: true }, 0.9);
    expect([...used(first), ...used(back)]).toEqual(['colheita', 'reversa']);
    expect(hits(back, g.foes[0]!)).toBeGreaterThanOrEqual(MOVES.reversa.hits);
    const alone = field([0, 1.8]);
    expect(used(play(alone, { parry: true }, 0.3))).toEqual([]);
  });
  it('caça: apanha enchendo a lâmina, leva o dano, e o golpe sai mesmo assim', () => {
    const f = field([0, 5], [0.4, -1.3, 'guerreiro']), rude = f.foes[1]!;
    play(f, { skill: 'caca' }, 0.5);
    Object.assign(rude, { state: 'golpe', t: FOES.guerreiro.from - 0.05, struck: false, heading: 0 });
    const life = f.hero.life, seen = play(f, {}, 1.3);
    expect(life - f.hero.life).toBe(Math.round(FOES.guerreiro.damage * HARSH.foe));
    expect(has(seen, 'segurou')).toBe(true);
    expect(hits(seen, f.foes[0]!)).toBe(1);
  });
  it('marca: enfraquece o alvo por oito segundos', () => {
    const f = field([0, 7]), foe = f.foes[0]!, seen = play(f, { skill: 'marca' }, 0.8);
    expect(has(seen, 'cacado')).toBe(true);
    expect(foe.hunt).toBeGreaterThan(MOVES.marca.time - 0.8);
    const dealt = (hunt: number) => { const g = field([0, 1.6]); g.foes[0]!.hunt = hunt; play(g, { skill: 'chute' }, 0.3); return 90000 - g.foes[0]!.life; };
    expect(dealt(5) / dealt(0)).toBeCloseTo(MOVES.marca.weak, 1);
  });
});

describe('cancelamentos', () => {
  const chain = (list: readonly Move[], gap: number, from = [0, 1.8] as const) => { const f = field(from), seen: GameEvent[] = []; for (const m of list) seen.push(...play(f, m === 'reversa' ? { parry: true } : { skill: m }, gap)); return used(seen); };
  it('o chute corta a volta das autorizadas; dele sai qualquer uma', () => {
    for (const m of ['encalco', 'preamar', 'condensacao', 'colheita', 'caca'] as const) expect(chain([m, 'chute', 'marca'], 0.36), m).toEqual([m, 'chute', 'marca']);
  });
  it('fora da lista, a skill espera a hora dela: ninguém corta a preparação', () => {
    const f = field([0, 1.8]);
    play(f, { skill: 'preamar' }, 0.1);
    play(f, { skill: 'colheita' }, 0.06);
    expect(f.hero.act).toMatchObject({ kind: 'skill', move: 'preamar' });
  });
  it('da preamar a condensação entra antes, com eles ainda no ar', () => {
    const f = awake(field([0, 1.8, 'guerreiro']));
    const seen = [...play(f, { skill: 'preamar' }, 0.3), ...play(f, { skill: 'condensacao' }, 0.7)];
    expect(used(seen)).toEqual(['preamar', 'condensacao']);
    expect(has(seen, 'baque')).toBe(true);
  });
});

describe('postura e guarda', () => {
  it('batendo sem parar ela quebra; com pausas longas, nunca', () => {
    const broke = (pause: number) => { const f = awake(field([0, 1.7, 'guerreiro'])), foe = f.foes[0]!; for (let i = 0; i < 24; i++) { if (has(play(f, { attack: true }, 0.24 + pause, {}, () => { Object.assign(foe, { x: f.hero.x, z: f.hero.z + 1.7, rest: 99 }); }), 'quebrou')) return true; } return false; };
    expect(broke(0)).toBe(true);
    expect(broke(3.2)).toBe(false);
  });
  it('a guarda segura o que vem da frente sem reduzir o dano, gasta lua, e pelas costas não vale', () => {
    const hit = (side: 1 | -1) => {
      const f = field([0, 1.4 * side, 'guerreiro']), foe = f.foes[0]!;
      play(f, { parry: true, guard: true }, 0.5, { guard: true });
      Object.assign(foe, { state: 'golpe', t: FOES.guerreiro.from - 0.04, struck: false, heading: side > 0 ? Math.PI : 0 });
      const { life, moon } = f.hero, seen = play(f, { guard: true }, 0.2, { guard: true });
      return { dano: life - f.hero.life, lua: moon - f.hero.moon, firme: has(seen, 'segurou'), act: f.hero.act?.kind };
    };
    const front = hit(1), back = hit(-1);
    expect([front.dano, back.dano]).toEqual([Math.round(FOES.guerreiro.damage * HARSH.foe), Math.round(FOES.guerreiro.damage * HARSH.foe)]);
    expect([front.firme, front.act, back.firme, back.act]).toEqual([true, 'guarda', false, 'ferido']);
    expect(front.lua).toBeGreaterThan(GUARD.cost - 1);
  });
});

/** Joga a rotação por prioridade, sem nenhuma informação que o jogador não tenha. */
export function rotate(seconds: number, only: 'tudo' | 'cortes') {
  const f = field([0, 1.6]), foe = f.foes[0]!, log: { t: number; move: Move }[] = [];
  Object.assign(foe, { life: 1e9, state: 'anda', t: 0 });
  let low = 100, press = false;
  const order: readonly Move[] = ['marca', 'encalco', 'preamar', 'condensacao', 'colheita', 'caca'];
  for (let t = 0; t < seconds; t += STEP) {
    const h = f.hero, act = h.act;
    Object.assign(foe, { x: h.x, z: h.z + 1.6, rest: 99 });
    press = !press;
    let o: Partial<Orders> = {};
    if (press) {
      const ready = only === 'tudo' ? order.find((m) => !f.lacking(m)) : undefined;
      if (only === 'tudo' && act?.kind === 'skill' && act.move === 'colheita') { if (act.t > 0.9 && h.moon >= MOVES.reversa.cost) o = { parry: true }; }
      else if (ready) o = { skill: ready };
      else if (only === 'tudo' && !f.lacking('chute') && act?.kind === 'golpe') o = { skill: 'chute' };
      else o = { attack: true };
    }
    f.update(STEP, { ...STILL, ...o });
    for (const e of f.events) if (e.type === 'skill') log.push({ t, move: e.move });
    low = Math.min(low, h.moon);
  }
  return { dps: (1e9 - foe.life) / seconds, log, low };
}
describe('a rotação', () => {
  it(`fecha em ${CYCLE} segundos: a marca volta sempre na hora, e tudo é usado em cada volta`, () => {
    const { log } = rotate(61, 'tudo'), marks = log.filter((l) => l.move === 'marca').map((l) => l.t);
    expect(marks.length).toBe(5);
    for (let i = 1; i < marks.length; i++) { expect(marks[i]! - marks[i - 1]!).toBeGreaterThan(CYCLE - 0.1); expect(marks[i]! - marks[i - 1]!).toBeLessThan(CYCLE + 2); }
    for (let i = 1; i < marks.length; i++) { const lap = new Set(log.filter((l) => l.t >= marks[i - 1]! && l.t < marks[i]!).map((l) => l.move)); expect([...lap].sort(), `volta ${i}`).toEqual([...MOVE_NAMES].sort()); }
  });
  it('rende pelo menos o dobro de só cortar, e sem cortar a lua acaba', () => {
    expect(rotate(60, 'tudo').dps).toBeGreaterThan(rotate(60, 'cortes').dps * 2);
    expect(rotate(60, 'tudo').low).toBeGreaterThan(0);
    expect(HERO.moon + 12 * 2).toBeLessThan(MOVE_NAMES.reduce((n, m) => n + MOVES[m].cost * Math.max(1, Math.floor(CYCLE / Math.max(1, MOVES[m].rest || CYCLE))), 0) + 30);
  });
});
