/** O treino no espantalho: a sequência se emenda de verdade, com a lua e as recargas de quem está no nível 1. */
import { describe, expect, it } from 'vitest';
import { COMBO, DRILL, Drill } from '../../src/game/drill';
import { closePage, openPages, turnPages } from '../../src/game/diary';
import { freshJourney, might } from '../../src/game/journey';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, type GameEvent, type Orders } from '../../src/game/rules';
import { MOVES } from '../../src/game/skills';
import { bosqueLand as land } from '../../src/world/bosque';

const STEP = 1 / 60, place = layPlace(LAYOUT), post = land.mark('treino'), still: Orders = { x: 0, z: 0 };
/** Ele no nível 1, a três passos do espantalho. */
function yard() {
  const f = new Fight(place.start, 5, place), drill = new Drill(false), said: string[] = [];
  f.kit = 'nove';
  f.might = might(freshJourney());
  f.dummy = { x: post.x, z: post.z, heading: 0 };
  Object.assign(f.hero, { x: post.x + 3, z: post.z, heading: -Math.PI / 2, life: f.might.life });
  f.refill();
  const step = (orders: Orders = still): GameEvent[] => { f.update(STEP, { look: { x: post.x - f.hero.x, z: post.z - f.hero.z }, ...orders }); for (const e of drill.update(STEP, Math.hypot(post.x - f.hero.x, post.z - f.hero.z), f.fighting, f.events)) said.push(e.type === 'errou' ? `errou:${e.why}` : e.type); return [...f.events]; };
  step();
  return { f, drill, said, step, foe: () => f.foes.find((o) => o.kind === 'boneco')! };
}
const press = (i: number): Orders => { const { move } = COMBO[i]!; return move === 'reversa' ? { ...still, parry: true } : { ...still, skill: move } as Orders; };
/** Aperta cada uma assim que a anterior saiu, como quem martela a próxima tecla. */
function string(y: ReturnType<typeof yard>, most = 12): number {
  let t = 0;
  for (; t < most && y.drill.mode === 'emenda'; t += STEP) y.step(press(y.drill.step));
  return t;
}

describe('o espantalho', () => {
  it('fica perto de onde se acorda, na beira da estrada, sem inimigo por perto', () => {
    expect(Math.hypot(post.x - place.start.x, post.z - place.start.z)).toBeLessThan(13);
    for (const p of [...land.rounds.flatMap((r) => r.packs), ...land.camps]) expect(Math.hypot(p.x - post.x, p.z - post.z)).toBeGreaterThan(DRILL.far);
    const s = land.stand({ x: post.x, z: post.z }, 1.4);
    expect(Math.hypot(s.x - post.x, s.z - post.z)).toBeLessThan(0.05);
  });
  it('apanha de tudo e continua de pé, no mesmo lugar, inteiro, e não faz ninguém entrar em luta', () => {
    const y = yard();
    let hits = 0;
    for (const m of ['encalco', 'chute', 'preamar', 'condensacao', 'vazante', 'caca'] as const) { y.f.refill(); for (let t = 0; t < 2.4; t += STEP) { hits += y.step(t < 0.1 ? { ...still, skill: m } as Orders : still).filter((e) => e.type === 'acerto').length; expect(y.f.fighting).toBe(false); } }
    expect(hits).toBeGreaterThan(6);
    y.step();
    expect(y.foe()).toMatchObject({ x: post.x, z: post.z, y: 0, state: 'vigia', life: y.foe().most });
  });
});

describe('a sequência', () => {
  it('é a que se pediu: encalço, chute, preamar, condensação, colheita, volta, vazante e caça', () => {
    expect(COMBO.map((b) => b.keys.join('+'))).toEqual(['combinar+ataque', 'chute', 'combinar+chute', 'condensacao', 'colheita', 'aparar', 'combinar+aparar', 'combinar+colheita']);
    // Cabe na lua de quem está começando, sem beber nada.
    expect(COMBO.reduce((n, b) => n + MOVES[b.move].cost, 0)).toBeLessThanOrEqual(might(freshJourney()).tank);
  });
  it('emenda inteira no jogo, no nível 1, e dentro do tempo', () => {
    const y = yard();
    y.drill.mode = 'emenda';
    const t = string(y);
    expect(y.said.filter((s) => s.startsWith('errou'))).toEqual([]);
    expect(y.said.at(-1), `${y.said.join(' ')} ${t.toFixed(1)} s, lua ${y.f.hero.moon.toFixed(0)}, falta ${y.f.lacking(COMBO[y.drill.step]!.move)}`).toBe('fechou');
    expect(t).toBeLessThan(8);
  });
  it('aprendendo, não há pressa nem castigo; depois, a ordem e o tempo contam', () => {
    const d = new Drill(false), skill = (move: string): GameEvent[] => [{ type: 'skill', move, x: 0, z: 0, heading: 0 } as GameEvent];
    d.update(5, 3, false, skill('encalco'));
    d.update(9, 3, false, skill('colheita'));
    expect([d.step, d.mode]).toEqual([1, 'aprende']);
    for (const b of COMBO.slice(1)) d.update(4, 3, false, skill(b.move));
    expect([d.step, d.mode]).toEqual([0, 'emenda']);
    d.update(0.1, 3, false, skill('encalco'));
    expect(d.update(0.1, 3, false, skill('colheita'))).toEqual([{ type: 'errou', why: 'ordem' }]);
    d.update(0.1, 3, false, skill('encalco'));
    expect(d.update(DRILL.gap + 0.1, 3, false, [])).toEqual([{ type: 'errou', why: 'tempo' }]);
    for (const b of COMBO) d.update(0.5, 3, false, skill(b.move));
    expect([d.mode, d.glowing]).toEqual(['feito', true]);
  });
  it('longe do espantalho, ou com inimigo de verdade, a tira some', () => { const d = new Drill(false); d.update(0.1, DRILL.near + 1, false, []); expect(d.on).toBe(false); d.update(0.1, 2, true, []); expect(d.on).toBe(false); d.update(0.1, 2, false, []); expect(d.on).toBe(true);
    // O combo leva longe: a aula já começada aguenta isso.
    d.update(0.1, DRILL.far - 1, false, []); expect(d.on).toBe(true); d.update(0.1, DRILL.far + 1, false, []); expect(d.on).toBe(false); });
});

describe('a página do treino', () => {
  it('é a primeira de quem começa, fecha com o combo, e não aparece em jornada que já andou', () => {
    const j = freshJourney();
    turnPages(j);
    expect(openPages(j)[0]!.id).toBe('treino');
    expect(openPages(j).map((p) => p.id)).toContain('sino');
    expect(closePage(j, 'treino')).toBeNull();
    j.heard.push('cena:treino');
    turnPages(j);
    expect(j.diary.done).toContain('treino');
    for (const old of [{ ...freshJourney(), level: 7 }, { ...freshJourney(), diary: { open: [], done: ['sino'], tally: {}, follow: null } }]) { turnPages(old); expect(openPages(old).map((p) => p.id)).not.toContain('treino'); }
  });
});
