import { describe, expect, it } from 'vitest';
import { ARENA } from '../../src/game/place';
import { Fight, type Foe, FOES, type GameEvent, HERO, type Orders } from '../../src/game/rules';
import { BACK, BASIC, BEAT, CRIT, FELLED, FLASK, GUARD, HARSH, type Move, MOVE_NAMES, MOVES, POSTURE, TIDE } from '../../src/game/skills';

const STEP = 1 / 60, LOOK = { look: { x: 0, z: 6 } }, STILL: Orders = { x: 0, z: 0, ...LOOK };
/** Herói no meio da arena, mirando para +z, com inimigos em volta que não atacam. */
function field(...at: readonly (readonly [x: number, z: number, kind?: Foe['kind']])[]) {
  const f = new Fight({ x: 0, z: 0, heading: 0 });
  f.kit = 'nove';
  // Sem sorte nestas contas: quem quer o crítico o liga.
  f.might = { ...f.might, crit: 0 };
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
    const gain = (n: number) => { const f = field(...Array.from({ length: n }, (_, i) => [(i - n / 2) * 0.5, 1.7] as const)); f.hero.moon = 40; play(f, { attack: true }, 0.3); return f.hero.moon - 40 - TIDE * 0.3; };
    expect(gain(1)).toBeCloseTo(BASIC.moon, 5);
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
    expect(f.hero.moon).toBeGreaterThan(20 + MOVES.chute.moon - 0.1);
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
    const f = field([0, 5], [0.4, -1.3, 'guerreiro'], [-4.4, 1.8], [4.4, 1.8], [0, -4]), rude = f.foes[1]!;
    play(f, { skill: 'caca' }, 0.5);
    Object.assign(rude, { state: 'golpe', t: FOES.guerreiro.from - 0.05, struck: false, heading: 0 });
    const life = f.hero.life, seen = play(f, {}, 1.3);
    expect(life - f.hero.life).toBe(Math.round(FOES.guerreiro.damage * HARSH.foe));
    expect(has(seen, 'segurou')).toBe(true);
    // Um corte deitado: pega de um lado ao outro, e não atrás.
    expect([0, 2, 3, 4].map((i) => hits(seen, f.foes[i]!))).toEqual([1, 1, 1, 0]);
  });
  it('vazante: gira em volta toda e derruba quem não é pesado; quem cai de novo logo depois levanta antes', () => {
    const f = awake(field([0, 1.7, 'guerreiro'], [0, -1.7, 'lanceiro'], [1.8, 0, 'bruto'], [0, 6, 'guerreiro'])), [front, rear, tough, far] = f.foes as [Foe, Foe, Foe, Foe];
    let down = 0;
    const seen = play(f, { skill: 'vazante' }, 2.6, {}, () => { for (const o of f.foes) o.rest = 99; if (front.state === 'derrubado') down += STEP; });
    expect([front, rear, tough, far].map((o) => hits(seen, o))).toEqual([2, 2, 2, 0]);
    expect(seen.filter((e) => e.type === 'derrubou').map((e) => e.foe.id).sort()).toEqual([front.id, rear.id]);
    // O tranco do acerto para o mundo por um instante, e conta.
    expect(Math.abs(down - MOVES.vazante.down)).toBeLessThan(0.15);
    down = 0;
    Object.assign(front, { x: f.hero.x, z: f.hero.z + 1.6 });
    f.hero.moves.vazante = 0;
    play(f, { skill: 'vazante' }, 2.6, {}, () => { front.rest = 99; if (front.state === 'derrubado') down += STEP; });
    expect(Math.abs(down - MOVES.vazante.down / 2)).toBeLessThan(0.15);
  });
  it('vazante: caído, ele não bate, apanha mais, e os golpes não o põem de pé', () => {
    const f = awake(field([0, 1.6, 'guerreiro'])), foe = f.foes[0]!;
    play(f, { skill: 'vazante' }, 0.62);
    expect(foe.state).toBe('derrubado');
    const life = foe.life, seen = play(f, { skill: 'chute' }, 0.4);
    expect(life - foe.life).toBe(Math.round(MOVES.chute.damage * FELLED * f.might.power));
    expect(foe.state).toBe('derrubado');
    expect(has(seen, 'ferido')).toBe(false);
    // De guarda quebrada no chão, ele se levanta aberto.
    foe.posture = POSTURE.hold.guerreiro - 1;
    f.hero.moves.chute = 0;
    play(f, { skill: 'chute' }, 0.3);
    expect(foe.state).toBe('derrubado');
    let opened = false;
    play(f, {}, 1.6, {}, () => { opened ||= foe.state === 'aparado'; });
    expect(opened).toBe(true);
  });
  it('pelas costas fere mais, de frente e dos lados não; no chão não há costas', () => {
    const hurt = (heading: number, state: Foe['state'] = 'ferido') => { const f = field([0, 1.6, 'guerreiro']), foe = f.foes[0]!; Object.assign(foe, { state, t: 0, down: 9, heading }); const seen = play(f, { skill: 'chute' }, 0.1); return { dano: 90000 - foe.life, costas: seen.some((e) => e.type === 'acerto' && e.back) }; };
    const front = hurt(Math.PI), rear = hurt(0);
    expect([front.costas, hurt(Math.PI / 2).costas, rear.costas, hurt(0, 'derrubado').costas]).toEqual([false, false, true, false]);
    expect(rear.dano / front.dano).toBeCloseTo(BACK.times, 1);
  });
  it('crítico: sai na chance que o herói tem, e fere mais; o combate de antes não tem', () => {
    const swing = (crit: number, kit: Fight['kit'] = 'nove') => { const f = field([0, 1.6]); f.kit = kit; f.might = { ...f.might, crit }; const seen: GameEvent[] = []; for (let i = 0; i < 300; i++) { f.hero.moves.chute = 0; f.hero.keen = 0; f.hero.moon = 100; Object.assign(f.foes[0]!, { x: f.hero.x, z: f.hero.z + 1.6, posture: 0 }); seen.push(...play(f, kit === 'nove' ? { skill: 'chute' } : { attack: true }, 0.4)); } const all = seen.flatMap((e) => (e.type === 'acerto' ? [e] : [])); return { part: all.filter((e) => e.crit).length / all.length, all }; };
    expect(swing(0).part).toBe(0);
    expect(swing(1).part).toBe(1);
    const some = swing(CRIT.chance);
    expect(some.part).toBeGreaterThan(CRIT.chance * 0.5);
    expect(some.part).toBeLessThan(CRIT.chance * 1.7);
    const one = (on: boolean) => some.all.find((e) => e.crit === on)!.damage;
    expect(one(true) / one(false)).toBeCloseTo(CRIT.times, 1);
    expect(swing(1, 'antigo').part).toBe(0);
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

/**
 * Alguém que repete `order` sem pensar: pede a próxima `gap` segundos depois de a anterior sair, e corta enquanto espera. Devolve a volta média, a
 * parte do tempo parado à espera de recarga, a pior espera, o dano por segundo e em que segundo faltou lua. Só com `pays` a lua se gasta.
 */
export function human(order: readonly Move[], seconds: number, gap = 0.16, pays = false) {
  const f = field([0, 1.6]), foe = f.foes[0]!, casts: { t: number; move: Move }[] = [], waits: number[] = [];
  Object.assign(foe, { life: 1e9, state: 'anda', t: 0 });
  let i = 0, since = 9, tap = false, dry = Infinity, blocked = 0, wait = 0;
  for (let t = 0; t < seconds; t += STEP) {
    const h = f.hero, { act } = h, next = order[i % order.length], spin = act?.kind === 'skill' && act.move === 'colheita', over = !act || act.kind !== 'skill' || act.t >= act.run + MOVES[act.move].next - 0.02;
    // Aqui só interessa a volta: o que ele apanha não conta.
    h.life = 100;
    if (!pays) h.moon = HERO.moon;
    since += STEP;
    tap = !tap;
    Object.assign(foe, { x: h.x, z: h.z + 1.6, rest: 99, posture: 0 });
    let o: Partial<Orders> = {};
    if (tap && next === 'reversa') { if (spin && act.t > 0.6) o = { parry: true }; else if (!spin) i++; }
    else if (tap && next && since > gap && !f.lacking(next)) o = { skill: next };
    else if (tap && over) o = { attack: true };
    if (next && over && since > gap && f.lacking(next)) { blocked += STEP; wait += STEP; }
    f.update(STEP, { ...STILL, ...o });
    for (const e of f.events) if (e.type === 'skill') { casts.push({ t, move: e.move }); waits.push(wait); wait = 0; i++; since = 0; }
    if (next && f.lacking(next) === 'lua') dry = Math.min(dry, t);
  }
  const at = casts.filter((c) => c.move === order[0]).map((c) => c.t), laps = at.slice(2).map((t, k) => t - at[k + 1]!);
  return { dps: (1e9 - foe.life) / seconds, lap: laps.reduce((a, b) => a + b, 0) / laps.length, idle: blocked / seconds, worst: Math.max(0, ...waits.slice(order.length)), dry, used: new Set(casts.map((c) => c.move)) };
}
const perms = <T,>(a: readonly T[]): T[][] => (a.length < 2 ? [[...a]] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
const SHORT: readonly Move[] = ['encalco', 'chute', 'preamar', 'condensacao', 'colheita'], WHOLE: readonly Move[] = ['marca', ...SHORT, 'reversa', 'vazante', 'caca'];
describe('a mesma tecla para esquivar e combinar', () => {
  /** Um guerreiro com o golpe a um instante de pegar, e a tecla recém-apertada. */
  const caught = (brace: boolean) => { const f = field([0, 1.4, 'guerreiro']), foe = f.foes[0]!; Object.assign(f.hero, { life: 100, safe: 0, dash: 0 }); Object.assign(foe, { state: 'golpe', t: FOES.guerreiro.from - 0.03, struck: false, heading: Math.PI, open: 1.15 }); return { f, seen: play(f, { brace }, 0.12, { brace }) }; };
  it('um golpe que chega antes de ela dizer para que serve vira esquiva na hora exata', () => {
    expect(has(caught(false).seen, 'ferido')).toBe(true);
    const { f, seen } = caught(true);
    expect([has(seen, 'ferido'), has(seen, 'esquiva'), f.hero.act?.kind]).toEqual([false, true, 'investida']);
  });
  it('e soltá-la depois disso não gasta outra investida', () => {
    const { f } = caught(true), seen = play(f, { dash: true }, 0.6);
    expect(has(seen, 'investida')).toBe(false);
  });
});
describe('o giro da colheita', () => {
  const travel = (kind: Foe['kind'] | null) => { const f = awake(field(...(kind ? [[0, 1.3, kind], [0.7, 1.6, kind], [-0.7, 1.6, kind]] as const : []))), z = f.hero.z; for (const o of f.foes) o.rest = 99; play(f, { skill: 'colheita' }, 1); return f.hero.z - z; };
  it('avança longe, e no meio dos leves também: ele os empurra. Quem é pesado o segura', () => {
    expect(travel(null)).toBeGreaterThan(4);
    expect(travel('guerreiro')).toBeGreaterThan(3.4);
    expect(travel('bruto')).toBeLessThan(2);
  });
  it('a mira o conduz enquanto gira', () => {
    const f = field(), h = f.hero;
    play(f, { skill: 'colheita' }, 0.9, { look: { x: 6, z: 0 } });
    expect(h.heading).toBeGreaterThan(1.2);
    expect(h.x - ARENA.x).toBeGreaterThan(1);
  });
});
describe('a volta', () => {
  it('as cinco da volta curta têm a mesma recarga: voltam na ordem em que saíram', () => {
    expect(SHORT.filter((m) => m !== 'chute').map((m) => MOVES[m].rest)).toEqual([BEAT, BEAT, BEAT, BEAT]);
    expect(MOVES.chute.rest).toBe(BEAT / 2);
  });
  it('em qualquer ordem a volta fecha: quem usa as cinco nunca espera mais do que dois ou três cortes', () => {
    for (const order of perms(SHORT)) {
      const r = human(order, 24);
      // O chute logo depois da colheita a corta no segundo giro: a volta fica mais curta porque ele quis.
      const cut = order.some((m, i) => m === 'colheita' && order[(i + 1) % order.length] === 'chute');
      expect(r.worst, order.join(' ')).toBeLessThan(cut ? 1.65 : 1.15);
      expect(r.lap, order.join(' ')).toBeLessThan(BEAT + 0.35);
    }
  }, 60_000);
  it('com o tempo de mão de quem joga de verdade, não se espera nada', () => { expect(human([...SHORT, 'reversa'], 40, 0.42).worst).toBeLessThan(0.3); });
  it('a volta inteira usa todas e emenda na próxima sem esperar', () => {
    const r = human(WHOLE, 60);
    expect([...r.used].sort()).toEqual([...MOVE_NAMES].sort());
    expect(r.worst).toBeLessThan(0.45);
  });
  it('rende bem mais do que só cortar', () => {
    const cuts = human([], 40).dps;
    expect(human([...SHORT, 'reversa'], 40).dps).toBeGreaterThan(cuts * 1.7);
    expect(human(WHOLE, 60).dps).toBeGreaterThan(cuts * 2);
  });
  it('quem a segura é a lua: cheia, paga umas duas voltas, e com frascos à mão a rotação não para', () => {
    const short = human([...SHORT, 'reversa'], 60, 0.16, true).dry, whole = human(WHOLE, 60, 0.16, true).dry;
    // A volta inteira, com a Vazante, pede mais do que uma lua: é a primeira a chamar o frasco.
    expect(short).toBeGreaterThan(4);
    expect(whole).toBeGreaterThan(3);
    for (const t of [short, whole]) expect(t).toBeLessThan(11);
    // O frasco e a espera dele dão conta do que a volta curta gasta por segundo.
    expect(FLASK.moon / FLASK.rest).toBeGreaterThan([...SHORT, 'reversa' as const].reduce((n, m) => n + MOVES[m].cost, 0) / BEAT - 2);
  });
});
describe('o que os itens dão às skills', () => {
  const blow = (gift: Partial<Fight['might']>, move: Move) => { const f = awake(field([0, 1.6])), foe = f.foes[0]!; foe.rest = 99; f.might = { ...f.might, ...gift }; play(f, { skill: move }, 1); return { hurt: 90000 - foe.life, crack: foe.posture }; };
  it('o dano a mais das skills chega às nove, e a quebra de postura também', () => {
    for (const move of ['encalco', 'chute', 'condensacao'] as const) {
      const bare = blow({}, move);
      expect(blow({ magic: 1.3 }, move).hurt / bare.hurt, move).toBeCloseTo(1.3, 1);
      expect(blow({ heavy: 1.3 }, move).crack / bare.crack, move).toBeCloseTo(1.3, 1);
    }
  });
});
describe('o frasco de luar', () => {
  const thirsty = (flasks: number) => { const f = field(); f.hero.moon = 10; f.flasks = flasks; return f; };
  it('devolve lua na hora, sem interromper nada, e gasta um', () => {
    const f = thirsty(2);
    f.hero.moon = 30;
    play(f, { skill: 'colheita' }, 0.3);
    const { act, moon } = f.hero, seen = play(f, { drink: true }, STEP);
    expect(has(seen, 'bebeu')).toBe(true);
    expect([f.hero.act === act, f.flasks]).toEqual([true, 1]);
    expect(f.hero.moon - moon).toBeGreaterThan(FLASK.moon - 1);
  });
  it('a lanterna bebe sozinha, em luta, quando a lua passa do risco; e só aí', () => {
    const fight = (moon: number, on: boolean) => { const f = awake(field([0, 5])); f.foes[0]!.rest = 99; Object.assign(f, { flasks: 5, lantern: { on, at: 0.5 } }); f.hero.moon = moon; return f; };
    const sips = (f: Fight, time: number) => play(f, {}, time).flatMap((e) => (e.type === 'bebeu' ? [e] : []));
    expect(sips(fight(49, true), STEP)).toMatchObject([{ alone: true, left: 4 }]);
    expect(sips(fight(52, true), STEP)).toEqual([]);
    expect(sips(fight(10, false), 0.5)).toEqual([]);
    // Fora de luta a chama espera.
    const calm = fight(10, true);
    calm.foes = [];
    expect(sips(calm, 0.5)).toEqual([]);
    // Sem frasco não reclama a cada quadro.
    const empty = fight(10, true);
    empty.flasks = 0;
    expect(play(empty, {}, 0.5).some((e) => e.type === 'naoBebeu' || e.type === 'bebeu')).toBe(false);
  });
  it('sem frasco nenhum a chama não morre: quase apagada, ela se reacende mais depressa', () => {
    const rise = (moon: number) => { const f = field(); f.hero.moon = moon; play(f, {}, 1); return f.hero.moon - moon; };
    expect(rise(5)).toBeGreaterThan(rise(60) * 2);
  });
  it('não sai outro antes da hora, nem sem ter, nem de lua cheia: e nenhum se perde', () => {
    const f = thirsty(3), why = (g: Fight) => play(g, { drink: true }, STEP).flatMap((e) => (e.type === 'naoBebeu' ? [e.why] : []));
    play(f, { drink: true }, STEP);
    f.hero.moon = 5;
    expect(why(f)).toEqual(['tempo']);
    play(f, {}, FLASK.rest);
    f.hero.moon = HERO.moon;
    expect(why(f)).toEqual(['cheia']);
    expect(f.flasks).toBe(2);
    expect(why(thirsty(0))).toEqual(['vazio']);
  });
});
