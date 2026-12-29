/** Regras da luta: rodam sem tela, então dá para jogar partidas inteiras aqui. */
import { CHORD } from '../../src/game/arts';
import { describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { ARENA, CHECKPOINT, fromCenter, GATE, keepIn, keepNear, LEASH, offPath, PATH, POSTS, STONES, toWall } from '../../src/game/place';
import { VALKYRIE_GUARD } from '../../src/game/guardians';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT as BOSQUE } from '../../src/game/realms/bosque';
import { STREET } from '../street';
import { MOON as MOON_ROAD } from '../../src/game/place';
import { AIR, BOSS, CHARGE, CUT, DASH, type Boss, EVADE, FERVOR, Fight, type Foe, FOES, type GameEvent, HASTE, HERO, HURL, lastCut, MARK, MOONLIT, type Orders, PARRY, RIFT, RIPOSTE, RIP, SLASHES, SPELLS, WAVES } from '../../src/game/rules';

const START = { x: -2.4, z: 7, heading: 0 }, STILL: Orders = { x: 0, z: 0 }, STEP = 1 / 60;
const run = (f: Fight, time: number, orders: Orders = STILL, each: () => void = () => {}): GameEvent[] => {
  const seen: GameEvent[] = [];
  for (let t = 0; t < time - 1e-9; t += STEP) { f.update(STEP, t === 0 ? orders : { x: orders.x, z: orders.z }); seen.push(...f.events); each(); }
  return seen;
};
const count = (all: readonly GameEvent[], type: GameEvent['type']) => all.filter((e) => e.type === type).length;
/** Herói no meio da arena, olhando para +z, com um único inimigo quieto à frente dele. */
function duel(kind: Foe['kind'] = 'bruto', ahead = 1.8): { f: Fight; foe: Foe } {
  const f = new Fight(START);
  f.skipTo(kind === 'bruto' ? 2 : kind === 'lanceiro' ? 1 : 0);
  for (let i = 0; i < 600 && !f.foes.some((o) => o.kind === kind); i++) f.update(STEP, STILL);
  const foe = f.foes.find((o) => o.kind === kind)!;
  (f as unknown as { queue: unknown[] }).queue = [];
  f.foes = [foe];
  Object.assign(foe, { state: 'anda', t: 0, rest: 1e9, x: ARENA.x, z: ARENA.z + ahead });
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, heading: 0, safe: 0, act: null });
  return { f, foe };
}
function boss(state: Boss['state'] = 'anda', ahead = 3.6): { f: Fight; b: Boss } {
  const f = new Fight(START);
  f.skipTo(WAVES.length);
  for (let i = 0; i < 900 && f.stage !== 'chefe'; i++) f.update(STEP, STILL);
  const b = f.boss!;
  Object.assign(b, { x: ARENA.x, z: ARENA.z, heading: 0, state, t: 0, struck: false, y: 0, rest: 0 });
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z + ahead, heading: Math.PI, safe: 0, act: null });
  return { f, b };
}

describe('golpes: janela curta, dano alto', () => {
  it('a lâmina só fere dentro da janela', () => {
    const { f, foe } = duel(), life = foe.life, [s] = SLASHES;
    run(f, s.from / HASTE - STEP, { ...STILL, attack: true });
    expect(foe.life).toBe(life);
    run(f, (s.to - s.from) / HASTE + 2 * STEP);
    expect(foe.life).toBe(life - s.damage);
  });
  it('cada golpe fere cada inimigo uma vez só', () => {
    const { f, foe } = duel(), seen = run(f, SLASHES[0].end + 0.2, { ...STILL, attack: true });
    expect(count(seen, 'acerto')).toBe(1);
    expect(foe.life).toBe(FOES.bruto.life - SLASHES[0].damage);
  });
  it('a janela é a mesma num computador lento', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 20, 0.1, 0.135]) {
      const { f, foe } = duel();
      f.update(dt, { ...STILL, attack: true });
      for (let t = dt; t < 0.6; t += dt) f.update(dt, STILL);
      expect(foe.life, `passo de ${dt}`).toBe(FOES.bruto.life - SLASHES[0].damage);
    }
  });
  it('as janelas são mesmo curtas, e o salto que fecha a sequência é o mais forte dos leves', () => {
    for (const s of SLASHES) expect(s.to - s.from).toBeLessThanOrEqual(0.12 + 1e-9);
    expect(SLASHES[2].damage).toBeGreaterThan(2 * SLASHES[0].damage);
  });
  it('cinco toques seguidos encadeiam os cinco golpes', () => {
    const { f } = duel('bruto', 6), order: number[] = [];
    for (let t = 0; t < 1.8; t += STEP) { f.update(STEP, { ...STILL, attack: true }); for (const e of f.events) if (e.type === 'golpe') order.push(e.index); }
    expect(order.slice(0, 6)).toEqual([CUT.corte, CUT.giro, CUT.reves, CUT.rasteira, CUT.salto, CUT.corte]);
  });
  it('o segundo golpe é um giro: pega quem está nas costas e o joga para longe', () => {
    const { f, foe } = duel('bruto', -1.8);
    f.hero.act = { kind: 'golpe', index: 1, t: 0, hit: new Set(), moonlit: false };
    run(f, SLASHES[1].to + STEP);
    expect(foe.life).toBe(FOES.bruto.life - SLASHES[1].damage);
    expect(foe.push.z * (foe.z - f.hero.z)).toBeGreaterThan(0);
  });
  it('leve e pesado se misturam: cada ordem de toques é um combo, e todos emendam', () => {
    const play = (keys: string) => {
      const { f } = duel('bruto', 6), order: number[] = [];
      // Entre um toque e outro, o tempo de uma mão: os dois botões no mesmo instante são outra coisa.
      for (let t = 0, i = 0, rest = 0; t < 4 && order.length < keys.length; t += STEP, rest -= STEP) {
        f.update(STEP, { ...STILL, attack: rest <= 0 && keys[i] === 'L', hard: rest <= 0 && keys[i] === 'P' });
        for (const e of f.events) if (e.type === 'golpe') { order.push(e.index); i++; rest = CHORD + 0.02; }
      }
      return order.join('');
    };
    expect(Object.fromEntries(['LLL', 'P', 'LP', 'LLP', 'PLL', 'PP', 'LPL', 'LPP', 'LLPL'].map((k) => [k, play(k)]))).toEqual({ LLL: '017', P: '3', LP: '04', LLP: '015', PLL: '317', PP: '35', LPL: '047', LPP: '045', LLPL: '0150' });
  });
  it('o moinho passa duas vezes, e cada passada fere uma vez', () => {
    const { f, foe } = duel('bruto', 1.8), mill = SLASHES[4];
    f.hero.act = { kind: 'golpe', index: 4, t: 0, hit: new Set(), moonlit: false };
    expect(count(run(f, mill.to / HASTE + 2 * STEP), 'acerto')).toBe(1);
    Object.assign(foe, { x: f.hero.x, z: f.hero.z + 1.8 });
    expect(count(run(f, (lastCut(mill) - mill.to) / HASTE + 2 * STEP), 'acerto')).toBe(1);
  });
  it('o cometa racha o chão: a fenda pega quem a lâmina não alcança, e só na linha', () => {
    const { f, foe } = duel('bruto', 7), aside: Foe = { ...foe, id: 91, x: ARENA.x + 3.4, push: { x: 0, z: 0 } };
    f.foes.push(aside);
    f.hero.act = { kind: 'golpe', index: 5, t: 0, hit: new Set(), moonlit: false };
    const seen = run(f, 1);
    expect(count(seen, 'fenda')).toBe(1);
    expect([foe.life, aside.life]).toEqual([FOES.bruto.life - RIFT.damage, FOES.bruto.life]);
  });
  it('o primeiro não alcança quem está longe nem nas costas', () => {
    for (const ahead of [SLASHES[0].reach + FOES.bruto.radius + 1.2, -2.2]) {
      const { f, foe } = duel('bruto', ahead);
      run(f, 0.5, { ...STILL, attack: true });
      expect(foe.life, `a ${ahead} m`).toBe(FOES.bruto.life);
    }
  });
});

describe('ataque carregado', () => {
  /** Aperta o pesado, segura por `time` segundos e solta. */
  const charge = (time: number, ahead = 1.8, dt = STEP) => {
    const { f, foe } = duel('bruto', ahead), seen: GameEvent[] = [];
    foe.life = 5000;
    let struck = 0;
    for (let t = 0; t < time + 0.9; t += dt) { f.update(dt, { ...STILL, hard: t === 0, holding: t < time }); seen.push(...f.events); if (!struck && f.events.some((e) => e.type === 'acerto')) struck = t; }
    return { f, foe, seen, struck, hurt: 5000 - foe.life };
  };
  it('um toque sai na hora; segurar para o golpe armado até soltar', () => {
    expect(charge(STEP).struck).toBeLessThan(0.25);
    expect(charge(STEP).hurt).toBe(SLASHES[3].damage);
    const { struck, seen } = charge(1);
    expect(struck).toBeGreaterThan(1);
    expect(struck).toBeLessThan(1.25);
    expect(count(seen, 'golpe')).toBe(1);
  });
  it('quanto mais segura, mais fere, até o dobro; cheio, avisa uma vez e racha o chão', () => {
    const half = charge(CHARGE.full / 2 + 0.1), full = charge(CHARGE.full + 0.3), long = charge(CHARGE.most - 0.05, 12);
    expect(half.hurt).toBeGreaterThan(SLASHES[3].damage * 1.3);
    expect(half.hurt).toBeLessThan(SLASHES[3].damage * 1.7);
    expect([count(half.seen, 'carregado'), count(half.seen, 'fenda')]).toEqual([0, 0]);
    expect([count(full.seen, 'carregado'), count(full.seen, 'fenda')]).toEqual([1, 1]);
    expect(full.hurt).toBe(SLASHES[3].damage * (1 + CHARGE.bonus) + RIFT.damage);
    expect(long.hurt).toBe(RIFT.damage); // a lâmina não chega lá; a fenda, sim
  });
  it('a carga é a mesma num computador lento, e sai sozinha se ninguém soltar', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 25]) expect(charge(CHARGE.full + 0.3, 1.8, dt).hurt, `passo de ${dt}`).toBe(SLASHES[3].damage * (1 + CHARGE.bonus) + RIFT.damage);
    expect(charge(9).struck).toBeLessThan(CHARGE.most + 0.4);
  });
  it('a investida solta a carga sem golpear', () => {
    const { f, foe } = duel('bruto', 1.8);
    for (let t = 0; t < 0.6; t += STEP) f.update(STEP, { ...STILL, hard: t === 0, holding: true });
    f.update(STEP, { x: 1, z: 0, dash: true, holding: true });
    expect([f.hero.act?.kind, foe.life]).toEqual(['investida', FOES.bruto.life]);
  });
});

describe('mira', () => {
  const face = (f: Fight) => f.hero.heading;
  it('o golpe vai para a mira, mesmo andando para o outro lado e com inimigo atrás', () => {
    const { f, foe } = duel('bruto', -1.8);
    f.hero.arts.redemoinho = 1; // pronto, andar para trás e bater seria ele
    f.update(STEP, { x: 0, z: -1, attack: true, look: { x: 0, z: 4 } });
    expect(face(f)).toBeCloseTo(0, 5);
    run(f, 0.3);
    expect(foe.life).toBe(FOES.bruto.life);
  });
  it('um erro pequeno é corrigido para o inimigo, um grande não', () => {
    const aim = (off: number) => { const { f } = duel('bruto', 2.4); f.update(STEP, { ...STILL, attack: true, look: { x: Math.sin(off) * 5, z: Math.cos(off) * 5 } }); return face(f); };
    expect(aim(0.2)).toBeCloseTo(0, 5);
    expect(aim(0.7)).toBeCloseTo(0.7, 5);
  });
  it('andando, o corpo segue o passo, e não ela', () => {
    const { f } = duel('bruto', 8);
    for (let i = 0; i < 30; i++) f.update(STEP, { x: 0, z: 1, look: { x: -5, z: 0 } });
    expect(face(f)).toBeCloseTo(0, 1);
  });
  it('eclipse e lua caem onde ela está, sem passar do alcance; carregando, o golpe a acompanha', () => {
    const far = duel('bruto', 3);
    far.f.hero.moon = 100;
    for (let t = 0; t < 0.6; t += STEP) far.f.update(STEP, { ...STILL, eclipse: t === 0, look: { x: 4, z: -3 } });
    expect([far.f.wells[0]!.x - ARENA.x, far.f.wells[0]!.z - ARENA.z].map((v) => Math.round(v * 10) / 10)).toEqual([4, -3]);
    const { f } = duel('bruto', 8);
    for (let t = 0; t < 1; t += STEP) f.update(STEP, { ...STILL, hard: t === 0, holding: true, look: { x: 5, z: -5 } });
    expect(face(f)).toBeCloseTo((Math.PI * 3) / 4, 1);
  });
});

describe('investida', () => {
  it('percorre a distância marcada em qualquer passo de tempo', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 25]) {
      const { f } = duel('bruto', -7);
      f.update(dt, { x: 1, z: 0, dash: true });
      for (let t = dt; f.hero.act?.kind === 'investida' && t < 1; t += dt) f.update(dt, STILL);
      expect(f.hero.x - ARENA.x, `passo de ${dt}`).toBeCloseTo(DASH.distance, 1);
    }
  });
  it('protege no começo, e depois não', () => {
    for (const [late, hurt] of [[0.05, false], [DASH.safe + 0.12, true]] as const) {
      const { f, foe } = duel('bruto', 1.6);
      f.update(STEP, { x: 0, z: 1, dash: true });
      run(f, late);
      Object.assign(foe, { x: f.hero.x, z: f.hero.z - 1.4, heading: 0, state: 'golpe', t: FOES.bruto.from, struck: false });
      run(f, STEP * 2);
      expect(f.hero.life < HERO.life, `${late} s depois`).toBe(hurt);
    }
  });
  it('saem três emendadas, e a quarta só depois da recarga', () => {
    const { f } = duel('bruto', -8);
    const when: number[] = [];
    for (let t = 0; t < DASH.link * 2 + DASH.rest + 0.2; t += STEP) { f.update(STEP, { x: Math.sin(t * 3), z: Math.cos(t * 3), dash: true }); if (count(f.events, 'investida')) when.push(t); }
    expect(when).toHaveLength(DASH.links + 1);
    for (let i = 1; i < DASH.links; i++) expect(when[i]! - when[i - 1]!).toBeCloseTo(DASH.link, 1);
    expect(when.at(-1)! - when.at(-2)!).toBeCloseTo(DASH.rest, 1);
  });
  it('quem esquiva uma por vez nunca paga a espera: só a terceira emendada custa', () => {
    const { f } = duel('bruto', -8), when: number[] = [];
    expect(f.dashes).toBe(DASH.links);
    for (let t = 0; t < 8; t += STEP) { f.update(STEP, { x: Math.sin(t), z: Math.cos(t), dash: t % 1.2 < STEP }); if (count(f.events, 'investida')) when.push(t); }
    expect(when).toHaveLength(7);
    run(f, DASH.lull + 0.1);
    f.update(STEP, { x: 0, z: 1, dash: true });
    run(f, DASH.link + 0.02);
    f.update(STEP, { x: 0, z: 1, dash: true });
    expect(f.dashes).toBe(DASH.links - 2);
    run(f, DASH.lull + 0.05);
    expect(f.dashes).toBe(DASH.links);
  });
  it('atacando no meio dela, corta uma vez cada um que estiver no caminho, e só esses', () => {
    const { f, foe } = duel('bruto', 2), behind: Foe = { ...foe, id: 90, z: ARENA.z - 3, push: { x: 0, z: 0 } };
    f.foes.push(behind);
    f.update(STEP, { x: 0, z: 1, dash: true });
    const seen = run(f, DASH.time, { x: 0, z: 1, attack: true });
    expect([count(seen, 'rasgo'), count(seen, 'acerto')]).toEqual([1, 1]);
    expect([foe.life, behind.life]).toEqual([FOES.bruto.life - RIP.damage, FOES.bruto.life]);
  });
  it('sair na hora do golpe atrasa o mundo por um instante, devolve a investida e dá lua', () => {
    const { f, foe } = duel('bruto', 1.6), moon = f.hero.moon;
    Object.assign(foe, { heading: Math.PI, state: 'golpe', t: FOES.bruto.from - 0.03, struck: false });
    const seen = run(f, 0.1, { x: 1, z: 0, dash: true });
    expect(count(seen, 'esquiva')).toBe(1);
    expect(f.hero.life).toBe(HERO.life);
    expect(f.hero.moon).toBe(moon + EVADE.moon);
    expect(f.hero.dash).toBe(0);
    expect(f.update(STEP, STILL)).toBeCloseTo(STEP * EVADE.pace, 4);
    run(f, EVADE.time);
    expect(f.update(STEP, STILL)).toBeCloseTo(STEP, 6);
  });
  it('o pesado colado nela arremessa a foice: fere na ida e na volta, e sem ela na mão não há golpe', () => {
    const { f, foe } = duel('bruto', 8.6);
    f.update(STEP, { x: 0, z: 1, dash: true });
    run(f, DASH.time);
    const out = run(f, HURL.cast / HASTE + 3 * STEP, { ...STILL, hard: true });
    expect([count(out, 'arremesso'), f.thrown !== null]).toEqual([1, true]);
    expect(count(run(f, 0.1, { ...STILL, attack: true, crescente: true }), 'golpe')).toBe(0);
    const back = run(f, 1);
    expect([count(back, 'volta'), f.thrown]).toEqual([1, null]);
    expect(foe.life).toBe(FOES.bruto.life - 2 * HURL.damage);
  });
  it('o golpe colado nela sai com luar e fere mais', () => {
    const { f, foe } = duel('bruto', 5.4);
    f.update(STEP, { x: 0, z: 1, dash: true });
    run(f, DASH.time);
    run(f, 0.4, { ...STILL, attack: true });
    expect(foe.life).toBe(FOES.bruto.life - SLASHES[0].damage * MOONLIT.bonus);
  });
});

describe('magias', () => {
  it('sem lua suficiente, nada sai e nada é gasto', () => {
    const { f } = duel();
    f.hero.moon = SPELLS.lua.cost - 1;
    expect(count(run(f, 1, { ...STILL, lua: true }), 'lua')).toBe(0);
    expect(f.hero.moon).toBe(SPELLS.lua.cost - 1);
  });
  it('a crescente atravessa todos na linha', () => {
    const { f, foe } = duel('bruto', 3), other: Foe = { ...foe, id: 99, z: ARENA.z + 6, push: { x: 0, z: 0 } };
    f.foes.push(other);
    f.hero.moon = 50;
    run(f, 1.2, { ...STILL, crescente: true });
    expect([foe.life, other.life]).toEqual([FOES.bruto.life - SPELLS.crescente.damage, FOES.bruto.life - SPELLS.crescente.damage]);
    expect(f.shots).toHaveLength(0);
  });
  it('o eclipse junta quem está em volta, morde aos poucos e estoura', () => {
    const { f, foe } = duel('bruto', 5.6), other: Foe = { ...foe, id: 92, x: ARENA.x + 2.6, z: ARENA.z + 3.4, push: { x: 0, z: 0 } };
    f.foes.push(other);
    f.hero.moon = 60;
    const apart = Math.hypot(foe.x - other.x, foe.z - other.z), cast = run(f, SPELLS.eclipse.cast + 0.5, { ...STILL, eclipse: true });
    expect([count(cast, 'eclipse'), count(cast, 'colapso'), f.wells.length]).toEqual([1, 0, 1]);
    expect(Math.hypot(foe.x - other.x, foe.z - other.z)).toBeLessThan(apart);
    const before = foe.life, end = run(f, SPELLS.eclipse.hold);
    expect([count(end, 'colapso'), f.wells.length]).toEqual([1, 0]);
    expect(before - foe.life).toBeGreaterThanOrEqual(SPELLS.eclipse.damage);
    expect(before).toBeLessThan(FOES.bruto.life);
  });
  it('a lâmina acesa fere mais, alcança mais, abre a crescente em leque, e apaga sozinha', () => {
    const { f, foe } = duel('bruto', SLASHES[0].reach + FOES.bruto.radius + 0.6);
    f.hero.moon = 100;
    run(f, SPELLS.encanto.end + 0.1, { ...STILL, encanto: true });
    expect(f.hero.lit).toBeGreaterThan(SPELLS.encanto.time - 1);
    f.hero.act = { kind: 'golpe', index: 0, t: 0, hit: new Set(), moonlit: false };
    Object.assign(foe, { x: f.hero.x, z: f.hero.z + SLASHES[0].reach + FOES.bruto.radius + 0.6 });
    run(f, SLASHES[0].to / HASTE + 2 * STEP);
    expect(foe.life).toBe(FOES.bruto.life - Math.round(SLASHES[0].damage * SPELLS.encanto.power));
    run(f, 0.6);
    run(f, SPELLS.crescente.cast + 3 * STEP, { ...STILL, crescente: true });
    expect(f.shots).toHaveLength(3);
    expect(count(run(f, SPELLS.encanto.time), 'apaga')).toBe(1);
    expect(f.hero.lit).toBe(0);
  });
  it('a constelação marca e estoura; a lua cheia pega quem está embaixo', () => {
    const a = duel('bruto', 4);
    a.f.hero.moon = 60;
    const seen = run(a.f, SPELLS.constelacao.cast + SPELLS.constelacao.fuse + 0.2, { ...STILL, constelacao: true });
    expect([count(seen, 'constelacao'), count(seen, 'estouro')]).toEqual([1, 1]);
    expect(a.foe.life).toBeLessThan(FOES.bruto.life);
    const b = duel('bruto', 4);
    b.f.hero.moon = SPELLS.lua.cost;
    const moon = run(b.f, SPELLS.lua.cast + SPELLS.lua.fall + 0.2, { ...STILL, lua: true });
    expect(count(moon, 'impacto-lua')).toBe(1);
    expect(b.foe.life).toBe(FOES.bruto.life - SPELLS.lua.damage);
  });
});

describe('no ar', () => {
  /** Joga um guerreiro para cima e devolve a luta no instante em que ele sobe. */
  const up = () => {
    const { f, foe } = duel('guerreiro', 1.6);
    foe.life = 5000;
    f.hero.act = { kind: 'golpe', index: CUT.sobe, t: 0, hit: new Set(), moonlit: false };
    const seen = run(f, SLASHES[CUT.sobe].to / HASTE + STEP);
    return { f, foe, seen };
  };
  it('a ceifa que sobe joga para cima quem é leve; quem é pesado, só de guarda aberta', () => {
    const { f, foe, seen } = up();
    expect([count(seen, 'sobe'), foe.state]).toEqual([1, 'ar']);
    let top = 0;
    run(f, 1.5, STILL, () => { top = Math.max(top, foe.y); });
    expect(top).toBeGreaterThan(1.2);
    expect([foe.y, foe.state === 'ar']).toEqual([0, false]);
    for (const state of ['anda', 'aparado'] as const) {
      const b = duel('bruto', 1.8);
      b.foe.state = state;
      b.f.hero.act = { kind: 'golpe', index: CUT.sobe, t: 0, hit: new Set(), moonlit: false };
      expect(count(run(b.f, 0.4), 'sobe'), state).toBe(state === 'aparado' ? 1 : 0);
    }
  });
  it('cortes leves o seguram lá, e ferem mais; um pesado crava e fere em volta', () => {
    const still = up(), held = up();
    const down = (x: ReturnType<typeof up>, each: () => void) => { let t = 0; for (; x.foe.y > 0 && t < 4; t += STEP) { each(); x.f.update(STEP, STILL); } return t; };
    const alone = down(still, () => {}), before = held.foe.life;
    let next = 0;
    const kept = down(held, () => { if (next < 3 && held.foe.vy < -2) { next++; Object.assign(held.foe, { x: held.f.hero.x, z: held.f.hero.z + 1.6 }); held.f.hero.act = { kind: 'golpe', index: CUT.corte, t: SLASHES[0].from - 0.02, hit: new Set(), moonlit: false }; } });
    expect(kept).toBeGreaterThan(alone * 1.5);
    expect(before - held.foe.life).toBe(3 * Math.round(SLASHES[0].damage * AIR.bonus));
    const { f, foe } = up(), other: Foe = { ...foe, id: 90, state: 'anda', rest: 1e9, y: 0, vy: 0, x: foe.x + 1.2, push: { x: 0, z: 0 }, life: 5000 };
    f.foes.push(other);
    f.hero.act = { kind: 'golpe', index: CUT.salto, t: SLASHES[CUT.salto].from - 0.02, hit: new Set([other]), moonlit: false };
    expect(count(run(f, 0.5), 'baque')).toBe(1);
    expect(5000 - other.life).toBe(AIR.splash);
  });
  it('quem apanha demais no chão firma o pé e revida', () => {
    const { f, foe } = duel('guerreiro', 1.6);
    foe.life = 1e5;
    const seen: GameEvent[] = [];
    for (let i = 0; i < 12 && !count(seen, 'revida'); i++) { Object.assign(foe, { x: f.hero.x, z: f.hero.z + 1.6 }); f.hero.act = { kind: 'golpe', index: CUT.corte, t: SLASHES[0].from - 0.02, hit: new Set(), moonlit: false }; seen.push(...run(f, 0.2)); }
    expect(count(seen, 'revida')).toBe(1);
    expect(count(seen, 'acerto')).toBe(FOES.guerreiro.grit);
    expect(count(run(f, 0.6), 'ferido')).toBe(1);
  });
});

describe('magias que se encontram', () => {
  const unions = (all: readonly GameEvent[]) => all.flatMap((e) => (e.type === 'uniao' ? [e.union] : []));
  const cast = (f: Fight, spell: 'crescente' | 'constelacao' | 'eclipse' | 'lua', time: number, look?: { x: number; z: number }) => { f.hero.moon = 100; f.hero.rest[spell] = 0; return run(f, time, { ...STILL, [spell]: true, look }); };
  it('a crescente marca, e a finalização estoura a marca: fere em volta, devolve lua e adianta as magias', () => {
    const { f, foe } = duel('bruto', 2);
    cast(f, 'crescente', 0.5);
    expect(foe.mark).toBeGreaterThan(MARK.time - 1);
    const other: Foe = { ...foe, id: 92, mark: 0, x: foe.x + 2, push: { x: 0, z: 0 } }, before = other.life;
    f.foes.push(other);
    f.hero.rest.eclipse = 5;
    f.hero.moon = 10;
    f.hero.act = { kind: 'golpe', index: CUT.salto, t: 0, hit: new Set([other]), moonlit: false };
    expect(unions(run(f, SLASHES[CUT.salto].to / HASTE + STEP))).toEqual(['estouro']);
    expect([foe.mark, before - other.life]).toEqual([0, MARK.burst]);
    expect(f.hero.moon).toBeGreaterThan(10 + MARK.moon);
    expect(f.hero.rest.eclipse).toBeLessThan(5 - MARK.rest);
    // Um golpe do meio da sequência não gasta a marca.
    foe.mark = 3;
    Object.assign(foe, { x: f.hero.x, z: f.hero.z + 2 });
    f.hero.act = { kind: 'golpe', index: CUT.corte, t: 0, hit: new Set([other]), moonlit: false };
    expect(unions(run(f, 0.3))).toEqual([]);
  });
  it('a constelação em quem já está marcado fere mais e salta para o vizinho', () => {
    const { f, foe } = duel('bruto', 3);
    foe.mark = 9;
    const seen = cast(f, 'constelacao', SPELLS.constelacao.cast + SPELLS.constelacao.fuse + 0.1);
    expect(unions(seen)).toEqual(['conjuncao']);
    expect(FOES.bruto.life - foe.life).toBe(Math.round(SPELLS.constelacao.damage * 1.6));
  });
  it('no eclipse, a crescente volta em várias, a foice vira serra, e a lua cai antes e mais forte', () => {
    const open = () => { const d = duel('bruto', 4); d.foe.life = 9000; cast(d.f, 'eclipse', SPELLS.eclipse.cast + 2 * STEP, { x: 0, z: 4 }); d.f.hero.act = null; return d; };
    const tide = open();
    expect(unions(cast(tide.f, 'crescente', 0.45))).toEqual(['mare']);
    const many = run(tide.f, SPELLS.eclipse.hold);
    expect(count(many, 'crescente')).toBe(6);
    const saw = open(), plain = open();
    saw.f.thrown = { id: 1, x: ARENA.x, z: ARENA.z, heading: 0, t: 0, from: { x: ARENA.x, z: ARENA.z }, to: { x: ARENA.x, z: ARENA.z + 5 }, hit: new Set([saw.foe]), back: false };
    expect(unions(run(saw.f, 0.25))).toEqual(['serra']);
    const [a, b] = [saw, plain].map(({ f, foe }) => { f.thrown = null; const was = foe.life; run(f, 0.5); return was - foe.life; });
    expect(a).toBeGreaterThan(2 * b!);
    const total = open(), seen = cast(total.f, 'lua', SPELLS.lua.cast + SPELLS.lua.fall * 0.55 + 0.1, { x: 0, z: 4 });
    expect([unions(seen), count(seen, 'impacto-lua'), count(seen, 'colapso')]).toEqual([['total'], 1, 1]);
  });
  it('magia e investida no meio não quebram a sequência, e a magia corta a volta do golpe', () => {
    const { f } = duel('bruto', 6), order: number[] = [];
    f.hero.moon = 100;
    const go = (time: number, orders: Orders) => { for (const e of run(f, time, orders)) if (e.type === 'golpe') order.push(e.index); };
    go(SLASHES[0].to / HASTE + STEP, { ...STILL, attack: true });
    go(2 * STEP, { ...STILL, crescente: true });
    expect(f.hero.act?.kind).toBe('magia');
    go(0.3, { ...STILL, attack: true });
    go(DASH.time + 0.2, { x: 1, z: 0, dash: true });
    go(0.2, { ...STILL, attack: true });
    expect(order).toEqual([CUT.corte, CUT.giro, CUT.reves]);
  });
  it('com a lâmina acesa, a finalização solta uma crescente de graça', () => {
    const { f } = duel('bruto', 6);
    Object.assign(f.hero, { lit: 5, moon: 0 });
    for (const [index, n] of [[CUT.salto, 1], [CUT.giro, 0]] as const) { f.hero.act = { kind: 'golpe', index, t: 0, hit: new Set(), moonlit: false }; expect(count(run(f, 0.6), 'crescente'), `${index}`).toBe(n); }
  });
  it('o fervor sobe com os acertos, apressa os golpes, e um golpe levado o apaga', () => {
    const { f, foe } = duel('bruto', 1.8);
    foe.life = 1e6;
    f.streak.n = FERVOR.steps[0] - 1;
    f.streak.left = 9;
    expect(count(run(f, 0.3, { ...STILL, attack: true }), 'fervor')).toBe(1);
    expect(f.fervor).toBe(1);
    Object.assign(foe, { state: 'golpe', t: FOES.bruto.from - 0.05, struck: false, x: f.hero.x, z: f.hero.z + 1.5, heading: Math.PI });
    f.hero.safe = 0;
    run(f, 0.2);
    expect([f.streak.n, f.fervor]).toEqual([0, 0]);
  });
});

describe('aparar e contra-atacar', () => {
  /** O inimigo começa um golpe, e a guarda sobe `early` segundos antes de a lâmina dele ferir. */
  const meet = (kind: Foe['kind'], early: number, step = STEP) => {
    const { f, foe } = duel(kind, 1.9), seen: GameEvent[] = [], k = FOES[kind];
    Object.assign(foe, { state: 'golpe', t: 0, struck: false, heading: Math.PI });
    for (let t = 0, up = false; t < k.to + 0.1; t += step) { const now: boolean = !up && foe.t + step >= k.from - early; up ||= now; f.update(step, now ? { ...STILL, parry: true } : STILL); seen.push(...f.events); }
    return { f, foe, seen };
  };
  it('na hora certa o golpe não fere: abre a guarda de quem bateu e dá lua', () => {
    for (const kind of ['guerreiro', 'lanceiro', 'bruto'] as const) {
      const { f, foe, seen } = meet(kind, 0.08);
      expect([count(seen, 'aparou'), count(seen, 'ferido'), f.hero.life], kind).toEqual([1, 0, HERO.life]);
      expect(foe.state, kind).toBe('aparado');
      expect(f.hero.moon).toBe(40 + PARRY.moon);
    }
  });
  it('cedo ou tarde demais, leva o golpe', () => {
    for (const early of [PARRY.window + 0.08, -0.03]) expect(count(meet('bruto', early).seen, 'ferido'), `${early}`).toBe(1);
  });
  it('a janela é a mesma num computador lento', () => {
    expect(count(meet('bruto', 0.1, 0.05).seen, 'aparou')).toBe(1);
    expect(count(meet('bruto', PARRY.window + 0.1, 0.05).seen, 'aparou')).toBe(0);
  });
  it('quem erra e aperta de novo tem uma janela bem menor', () => {
    const second = (early: number) => {
      const { f, foe } = duel('bruto', 1.9), k = FOES.bruto, seen = run(f, PARRY.end + 0.05, { ...STILL, parry: true });
      expect(count(seen, 'guarda')).toBe(1);
      Object.assign(foe, { state: 'golpe', t: k.from - early - STEP, struck: false, heading: Math.PI });
      return count(run(f, 0.3, { ...STILL, parry: true }), 'aparou');
    };
    expect(second(0.13)).toBe(0);
    expect(second(0.03)).toBe(1);
  });
  it('a guarda se vira para o golpe, mas não cobre as costas', () => {
    const { f, foe } = duel('bruto', 1.9), other = { ...foe, id: 99, z: ARENA.z - 1.95, heading: 0, push: { x: 0, z: 0 } };
    f.foes.push(other);
    for (const o of [foe, other]) Object.assign(o, { state: 'golpe', t: FOES.bruto.from - 0.06, struck: false });
    foe.heading = Math.PI;
    f.hero.heading = 1.5;
    const seen = run(f, 0.1, { ...STILL, parry: true });
    expect(f.hero.heading).toBeCloseTo(0, 1);
    expect(count(seen, 'aparou')).toBe(1);
    expect([foe.state, other.state].sort()).toEqual(['aparado', 'golpe']);
  });
  it('atacar logo depois é o contra-ataque: salta até ele, intocável, e corta fundo', () => {
    const { f, foe } = meet('bruto', 0.08), from = { x: f.hero.x, z: f.hero.z };
    foe.z = f.hero.z + 4;
    const seen = run(f, 0.32, { ...STILL, attack: true }, () => { expect(f.hero.safe).toBeGreaterThan(0); });
    expect(count(seen, 'contra')).toBe(1);
    expect(seen.find((e) => e.type === 'golpe')).toBeUndefined();
    expect(Math.hypot(f.hero.x - from.x, f.hero.z - from.z)).toBeGreaterThan(1.5);
    expect(foe.life).toBe(FOES.bruto.life - SLASHES[RIPOSTE.index]!.damage);
    expect(SLASHES[RIPOSTE.index]!.damage).toBeGreaterThan(Math.max(...SLASHES.slice(0, RIPOSTE.index).map((s) => s.damage)));
  });
  it('passado o tempo, o golpe volta a ser o normal', () => {
    const { f } = meet('bruto', 0.08);
    run(f, RIPOSTE.within + 0.4);
    const seen = run(f, 0.1, { ...STILL, attack: true });
    expect([count(seen, 'contra'), count(seen, 'golpe')]).toEqual([0, 1]);
  });
  it('corta os golpes da valquíria: o talho aparado não solta gelo, e dois aparos com troco a derrubam', () => {
    for (const move of ['varrida', 'reves', 'talho'] as const) {
      const { f, b } = boss(move);
      b.t = BOSS[move].from - 0.08;
      const seen = run(f, 0.6, { ...STILL, parry: true });
      expect([count(seen, 'aparou'), count(seen, 'ferido'), count(seen, 'perigo')], move).toEqual([1, 0, 0]);
      expect(b.state, move).toBe('aparada');
      expect(b.hurt).toBe(PARRY.poise);
    }
    expect(2 * (PARRY.poise + SLASHES[RIPOSTE.index]!.damage)).toBeGreaterThanOrEqual(BOSS.poise);
  });
  it('o salto dela não se apara', () => {
    const { f, b } = boss('salto', BOSS.salto.ahead);
    b.t = BOSS.salto.from - 0.05;
    b.jump = { from: { x: b.x, z: b.z }, to: { x: b.x, z: b.z } };
    const seen = run(f, 0.2, { ...STILL, parry: true });
    expect([count(seen, 'aparou'), count(seen, 'ferido')]).toEqual([0, 1]);
  });
});

describe('valquíria', () => {
  const { life: LIFE, poise: POISE, harm: HARM } = VALKYRIE_GUARD;
  const blow = (state: 'varrida' | 'reves' | 'talho', ahead: number) => { const { f, b } = boss(state, ahead); run(f, BOSS[state].to + 0.1, STILL, () => { b.heading = 0; }); return HERO.life - f.hero.life; };
  it('acerta quem fica na área e poupa quem sai dela', () => {
    expect(blow('varrida', 4)).toBe(Math.round(BOSS.varrida.damage * HARM));
    expect(blow('varrida', 8.5)).toBe(0);
    expect(blow('talho', 4)).toBe(Math.round(BOSS.talho.damage * HARM));
  });
  it('avisa todo golpe antes, com tempo de sair', () => {
    const { f, b } = boss('anda', 5), first = new Map<string, number>();
    b.life = LIFE * 0.4;
    let clock = 0;
    for (; clock < 90 && first.size < 5; clock += STEP) {
      Object.assign(f.hero, { life: HERO.life, act: null });
      f.update(STEP, STILL);
      for (const e of f.events) if (e.type === 'aviso') { expect(e.time, e.move).toBeGreaterThan(0.33); first.set(e.move, clock); }
    }
    expect([...first.keys()].sort()).toEqual(['gelo', 'reves', 'salto', 'talho', 'varrida']);
  });
  it('o salto cai onde o aviso marcou', () => {
    const { f } = boss('salto', 8);
    let mark: Extract<GameEvent, { type: 'alvo' }> | null = null, fall: Extract<GameEvent, { type: 'pancada' }> | null = null, clock = 0, marked = 0;
    for (; clock < 2 && !fall; clock += STEP) { f.update(STEP, STILL); for (const e of f.events) { if (e.type === 'alvo') { mark = { ...e }; marked = clock; } if (e.type === 'pancada') fall = { ...e }; } }
    expect(fall!.x).toBeCloseTo(mark!.x, 5);
    expect(fall!.z).toBeCloseTo(mark!.z, 5);
    expect(clock - marked).toBeCloseTo(mark!.time, 1);
  });
  it('dano acumulado a põe de joelhos, e aí ela sofre mais', () => {
    const { f, b } = boss('anda', 2.6);
    b.hurt = POISE - 1;
    b.rest = 9;
    const seen = run(f, 0.4, { ...STILL, attack: true });
    expect(count(seen, 'joelhos')).toBe(1);
    expect(b.state).toBe('joelhos');
    const life = b.life;
    run(f, 0.6);
    run(f, 0.4, { ...STILL, attack: true });
    expect(life - b.life).toBe(Math.round(SLASHES[0].damage * BOSS.open));
  });
  it('entra em fúria na metade da vida e cai no fim', () => {
    const { f, b } = boss('anda', 9);
    b.life = LIFE * BOSS.rage - 1;
    expect(count(run(f, 0.1), 'furia')).toBe(1);
    expect(b.phase).toBe(2);
    b.life = 0;
    expect(count(run(f, 0.1), 'vitoria')).toBe(1);
    expect(f.stage).toBe('vitoria');
  });
  it('vencida, o portão se abre e ele anda dali até a escadaria: nada recomeça sozinho', () => {
    const { f, b } = boss('anda', 9);
    f.onward();
    expect(f.stage, 'com ela de pé, não se vai a lugar nenhum').not.toBe('caminho');
    b.life = 0;
    run(f, 2.4);
    f.onward();
    expect([f.stage, f.boss, f.closed, f.drops.length]).toEqual(['caminho', null, false, 0]);
    run(f, 3);
    expect(f.stage).toBe('caminho');
    // Ali há por onde sair; num andar sem porta nenhuma, é ele quem escolhe ir embora.
    expect(f.leaving).toBe(false);
    const door = f.place.doors!.find((d) => d.to === 'passo')!;
    Object.assign(f.hero, { x: door.x, z: door.z });
    run(f, 0.1);
    expect(f.door?.to).toBe('passo');
  });
});

describe('percurso', () => {
  it('a linha do caminho não esbarra em nada, do quintal ao meio da arena', () => {
    for (let i = 0; i + 1 < PATH.length; i++) for (let k = 0; k <= 1; k += 0.1) {
      const p = { x: PATH[i]![0] + (PATH[i + 1]![0] - PATH[i]![0]) * k, z: PATH[i]![1] + (PATH[i + 1]![1] - PATH[i]![1]) * k };
      const near = keepNear(p, HERO.radius), free = keepIn(p, p, HERO.radius, false);
      expect(Math.hypot(near.x - p.x, near.z - p.z) + Math.hypot(free.x - p.x, free.z - p.z), `trecho ${i}, ${k}`).toBeCloseTo(0, 5);
    }
  });
  it('ninguém sai do mapa, para onde quer que ande ou invista', () => {
    for (let i = 0; i < 16; i++) {
      const f = new Fight(START), a = (i / 16) * Math.PI * 2, go = { x: Math.sin(a), z: Math.cos(a) };
      for (let t = 0; t < 12; t += STEP) {
        f.update(STEP, { ...go, dash: i % 2 === 0 });
        f.hero.life = HERO.life;
        const { x, z } = f.hero;
        expect(fromCenter(x, z) < ARENA.r + 0.5 || offPath(x, z) <= LEASH + 0.6, `${i}: ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
      }
    }
  });
  it('contorna as pedras, o poço e a árvore', () => {
    for (const p of POSTS) { const to = keepNear({ x: p.x + 0.05, z: p.z }, HERO.radius); expect(Math.hypot(to.x - p.x, to.z - p.z)).toBeGreaterThanOrEqual(p.r + HERO.radius - 1e-6); }
    for (const s of STONES) expect(offPath(s.x, s.z)).toBeGreaterThan(0.8);
  });
  it('o portão fechado segura, e o aberto deixa passar', () => {
    const from = { x: CHECKPOINT.x, z: CHECKPOINT.z }, out = { x: GATE.x + 0.4, z: GATE.z - 0.4 };
    expect(keepIn(from, out, HERO.radius, false)).toEqual(out);
    const held = keepIn(from, out, HERO.radius, true);
    expect(fromCenter(held.x, held.z)).toBeCloseTo(ARENA.r - HERO.radius, 5);
  });
  it('a distância até o muro bate com a borda', () => {
    for (const heading of [0, 1, 2.5, 4]) { const at = { x: ARENA.x + 3, z: ARENA.z - 2, heading }, d = toWall(at); expect(fromCenter(at.x + Math.sin(heading) * d, at.z + Math.cos(heading) * d)).toBeCloseTo(ARENA.r, 5); }
  });
});

describe('partida inteira', () => {
  it('dá para vencer: três ondas e a valquíria, em qualquer sorte', () => {
    for (const seed of [1, 2, 3, 7]) {
      const f = new Fight(START, seed), bot = createBot(), stages: string[] = [], dead = new Set<number>();
      for (let t = 0; t < 200 && f.stage !== 'vitoria' && f.stage !== 'derrota'; t += STEP) {
        f.update(STEP, bot(f));
        for (const e of f.events) if (e.type === 'morte') dead.add(e.foe.id);
        if (stages.at(-1) !== f.stage) stages.push(f.stage);
      }
      expect(stages, `sorte ${seed}`).toEqual(['caminho', 'emboscada', 'caminho', 'entrada', 'onda', 'pausa', 'onda', 'pausa', 'onda', 'pausa', 'descida', 'chefe', 'vitoria']);
      expect(dead.size).toBe(3 + WAVES.flat().length);
    }
  });
  it('quem fica parado perde, e recomeça na mesma onda com vida cheia', () => {
    const f = new Fight(START);
    f.skipTo(1);
    run(f, 60, STILL);
    expect(f.stage).toBe('derrota');
    f.retry();
    expect([f.hero.life, f.foes.length, f.closed]).toEqual([HERO.life, 0, true]);
    run(f, 3);
    expect([f.stage, f.wave]).toEqual(['onda', 1]);
  });
});

describe('capítulos', () => {
  const places = [layPlace(STREET), MOON_ROAD, ...layPlace(BOSQUE).fields!];
  it('num corredor com arena dá para ir do começo à passagem, lutando, em qualquer sorte', () => {
    for (const place of [places[0]!]) for (const seed of [1, 5, 9]) {
      const f = new Fight(place.start, seed, place), bot = createBot();
      let t = 0;
      for (; t < 150 && !['travessia', 'derrota'].includes(f.stage); t += STEP) f.update(STEP, bot(f));
      expect(f.stage, `${place.id}, semente ${seed}, ${t.toFixed(0)} s`).toBe('travessia');
    }
  });
  it('viajar limpa a luta, cura e guarda a lua', () => {
    const f = new Fight(places[0]!.start, 3, places[0]!);
    f.skipTo(1);
    run(f, 3);
    Object.assign(f.hero, { life: 20, moon: 90 });
    f.travel(places[1]!);
    expect([f.stage, f.wave, f.closed, f.foes.length, f.hero.life, f.hero.moon]).toEqual(['caminho', -1, false, 0, HERO.life, 90]);
    expect(f.hero).toMatchObject({ x: places[1]!.start.x, z: places[1]!.start.z });
  });
  it('a passagem cabe na arena, e nada do caminho esbarra em pilar', () => {
    for (const { throne, arena, pillars, path, posts, id } of places) {
      expect(Math.hypot(throne.x - arena.x, throne.z - arena.z), id).toBeLessThan(arena.r - HERO.radius);
      for (const p of [...pillars, ...posts]) for (const [x, z] of path) expect(Math.hypot(p.x - x, p.z - z), id).toBeGreaterThan(p.r + HERO.radius);
    }
  });
});
