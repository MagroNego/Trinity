import { describe, expect, it } from 'vitest';
import { artFor, ARTS } from '../../src/game/arts';
import { ARENA } from '../../src/game/place';
import { MARK, SLASHES, CUT, Fight, type Foe, type GameEvent, type Orders } from '../../src/game/rules';

const STEP = 1 / 60, NONE: Orders = { x: 0, z: 0 };
/** Herói no meio da arena, mirando para +z, com inimigos quietos em volta. */
function field(...at: readonly (readonly [x: number, z: number, kind?: Foe['kind']])[]) {
  const f = new Fight({ x: 0, z: 0, heading: 0 });
  f.skipTo(0);
  for (let i = 0; i < 400 && !f.foes.length; i++) f.update(STEP, NONE);
  const model = f.foes[0]!;
  (f as unknown as { queue: unknown[] }).queue = [];
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, heading: 0, moon: 100, act: null, look: 0, safe: 0 });
  f.foes = at.map(([x, z, kind = 'bruto'], i) => ({ ...model, id: 900 + i, kind, x: ARENA.x + x, z: ARENA.z + z, life: 5000, state: 'anda' as const, t: 9, rest: 99, push: { x: 0, z: 0 } }));
  return f;
}
const LOOK = { look: { x: 0, z: 6 } };
/** Um toque e depois só o que `after` mandar. */
function play(f: Fight, first: Orders, time: number, after: Partial<Orders> = {}): GameEvent[] {
  const seen: GameEvent[] = [];
  for (let t = 0; t < time - 1e-9; t += STEP) { f.update(STEP, t === 0 ? { ...LOOK, ...first } : { ...NONE, ...LOOK, ...after }); seen.push(...f.events); }
  return seen;
}
const hits = (seen: readonly GameEvent[], foe: Foe) => seen.filter((e) => e.type === 'acerto' && e.target === foe).length;
const art = (seen: readonly GameEvent[]) => seen.flatMap((e) => (e.type === 'arte' ? [e.art] : []));

describe('que comando sai', () => {
  it('a direção escolhe, e parado não há nenhum', () => {
    expect([artFor(null, true), artFor(0, true), artFor(0, false), artFor(Math.PI, true), artFor(-Math.PI, false), artFor(1.5, true)]).toEqual([null, 'arrebenta', null, 'eco', 'redemoinho', null]);
  });
  it.each([['arrebenta', { x: 0, z: 1, hard: true }], ['eco', { x: 0, z: -1, hard: true }], ['redemoinho', { x: 0, z: -1, attack: true }]] as const)('%s, com o mouse mirando para a frente', (name, orders) => {
    expect(art(play(field([0, 2]), orders, 0.1))).toEqual([name]);
  });
  it('sem mouse, a frente é o inimigo mais perto', () => {
    const f = field([0, 2]);
    f.update(STEP, { x: 0, z: -1, hard: true });
    expect(f.events.some((e) => e.type === 'arte' && e.art === 'eco')).toBe(true);
    expect(f.hero.heading).toBeCloseTo(0, 5); // recua olhando para ele
  });
  it('recarregando ou sem lua, o botão faz o golpe de sempre', () => {
    for (const lack of [(f: Fight) => { f.hero.arts.arrebenta = 1; }, (f: Fight) => { f.hero.moon = 2; }]) {
      const f = field([0, 2]);
      lack(f);
      expect(play(f, { x: 0, z: 1, hard: true }, 0.1).some((e) => e.type === 'golpe' && e.index === CUT.sobe)).toBe(true);
    }
  });
  it('os dois botões, um logo depois do outro, viram o fio da noite; com um espaço maior, não', () => {
    const chord = (gap: number) => { const f = field([0, 2]), seen = play(f, { x: 0, z: 0, attack: true }, gap); return art([...seen, ...play(f, { x: 0, z: 0, hard: true }, 0.1)]); };
    expect(chord(0.05)).toEqual(['noite']);
    expect(chord(0.2)).toEqual([]);
  });
});

describe('o que cada um faz', () => {
  it('arrebentação: pega uma vez quem está na linha, até longe, e ninguém de lado ou atrás', () => {
    const f = field([0, 2], [0.4, 6], [2.6, 2], [0, -2]), [near, far, side, back] = f.foes as [Foe, Foe, Foe, Foe], seen = play(f, { x: 0, z: 1, hard: true }, 0.8);
    expect([near, far, side, back].map((t) => hits(seen, t))).toEqual([1, 1, 0, 0]);
  });
  it('arrebentação segurada: espera, alcança mais e fere mais', () => {
    const fire = (hold: number) => { const f = field([0, 9]), foe = Object.assign(f.foes[0]!, { state: 'aparado', t: -9 }), seen = [...play(f, { x: 0, z: 1, hard: true, holding: true }, Math.max(STEP, hold), { holding: true }), ...play(f, NONE, 0.8)]; return { hits: hits(seen, foe), lost: 5000 - foe.life }; };
    expect(fire(0).hits).toBe(0);
    expect(fire(1).hits).toBe(1);
    expect(fire(1).lost).toBeGreaterThan(ARTS.arrebenta.damage * 1.8);
  });
  it('redemoinho: enquanto segura, arrasta em volta e morde várias vezes; solto, estoura uma', () => {
    const f = field([0, 3, 'guerreiro'], [-3, 0, 'guerreiro'], [0, 9]), [a, b, away] = f.foes as [Foe, Foe, Foe], from = Math.atan2(a.x - ARENA.x, a.z - ARENA.z), hold = play(f, { x: 0, z: -1, attack: true, keep: true }, 0.9, { keep: true });
    expect(hits(hold, a)).toBeGreaterThanOrEqual(4);
    expect(hits(hold, b)).toBeGreaterThanOrEqual(4);
    expect(hits(hold, away)).toBe(0);
    expect(Math.hypot(a.x - f.hero.x, a.z - f.hero.z)).toBeLessThan(2.6); // puxado para perto
    expect(Math.abs(Math.atan2(a.x - f.hero.x, a.z - f.hero.z) - from)).toBeGreaterThan(0.8); // e levado em volta
    expect(hold.some((e) => e.type === 'redemoinho')).toBe(false);
    expect(play(f, NONE, 0.2).filter((e) => e.type === 'redemoinho').length).toBe(1);
  });
  it('redemoinho: tem fim mesmo com o botão preso, e quem está nele não revida', () => {
    const f = field([0, 2, 'guerreiro']), seen = play(f, { x: 0, z: -1, attack: true, keep: true }, ARTS.redemoinho.most + 0.5, { keep: true });
    expect(seen.filter((e) => e.type === 'redemoinho').length).toBe(1);
    expect(seen.some((e) => e.type === 'revida')).toBe(false);
  });
  it('eco: ele recua sem ser acertado, e o vulto corta e marca quem ficou', () => {
    const f = field([0, 1.6]), foe = f.foes[0]!, seen = play(f, { x: 0, z: -1, hard: true }, 0.34);
    expect(f.hero.z - ARENA.z).toBeLessThan(-ARTS.eco.back * 0.9);
    expect(hits(seen, foe)).toBe(0);
    expect(hits(play(f, NONE, 0.2), foe)).toBe(1);
    expect(foe.mark).toBeGreaterThan(MARK.time - 0.3);
  });
  it('fio da noite: cinco cortes em leque, e o último estoura a marca', () => {
    const f = field([0, 5], [1.5, 3], [0, -2]), [a, b, back] = f.foes as [Foe, Foe, Foe];
    b.mark = MARK.time;
    const seen = [...play(f, { ...NONE, attack: true, hard: true }, 1.4)];
    expect(hits(seen, a)).toBeGreaterThanOrEqual(ARTS.noite.hits);
    expect(hits(seen, back)).toBe(0);
    expect(seen.filter((e) => e.type === 'uniao' && e.union === 'estouro').length).toBe(1);
  });
});

describe('como se emendam', () => {
  it('a sequência leve espera o comando: corte, arrebentação, giro', () => {
    const f = field([0, 2]), order: string[] = [], log = (seen: readonly GameEvent[]) => { for (const e of seen) if (e.type === 'golpe') order.push(String(e.index)); else if (e.type === 'arte') order.push(e.art); };
    log(play(f, { ...NONE, attack: true }, 0.3));
    log(play(f, { x: 0, z: 1, hard: true }, 0.5));
    log(play(f, { ...NONE, attack: true }, 0.2));
    expect(order).toEqual([String(CUT.corte), 'arrebenta', String(CUT.giro)]);
  });
  it('um comando puxa o outro sem voltar a ficar parado, e em menos de um segundo cada', () => {
    const f = field([0, 2]), seen: GameEvent[] = [], script: Orders[] = [{ x: 0, z: 1, hard: true }, { x: 0, z: -1, hard: true }, { x: 0, z: -1, attack: true }];
    let idleFor = 0;
    for (const o of script) for (let t = 0; t < 0.5; t += STEP) { f.update(STEP, t < 0.06 ? { ...LOOK, ...o } : { ...NONE, ...LOOK }); seen.push(...f.events); if (!f.hero.act) idleFor += STEP; }
    expect(art(seen)).toEqual(['arrebenta', 'eco', 'redemoinho']);
    expect(idleFor).toBeLessThan(0.45);
  });
  it('a investida corta o redemoinho, e não corta a arrebentação no meio do golpe', () => {
    const f = field([0, 2]);
    play(f, { x: 0, z: -1, attack: true, keep: true }, 0.3, { keep: true });
    f.update(STEP, { x: 1, z: 0, dash: true, ...LOOK });
    expect(f.hero.act?.kind).toBe('investida');
    const g = field([0, 2]);
    play(g, { x: 0, z: 1, hard: true }, ARTS.arrebenta.from + 0.02);
    g.update(STEP, { x: 1, z: 0, dash: true, ...LOOK });
    expect(g.hero.act?.kind).toBe('arte');
  });
  it('todo comando cabe na lua cheia e volta antes de oito segundos', () => {
    for (const s of Object.values(ARTS)) { expect(s.cost).toBeLessThan(40); expect(s.rest).toBeLessThan(8); }
    expect(SLASHES.length).toBe(9);
  });
});
