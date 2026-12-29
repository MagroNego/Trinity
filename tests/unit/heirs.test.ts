/** Os três herdeiros: onde ficam, o que pedem, e o que acontece na história de quem já tinha colhido a força e de quem não tinha. As lutas estão em `duelists.test.ts`. */
import { describe, expect, it } from 'vitest';
import { openPages, turnPages } from '../../src/game/diary';
import { HEIR } from '../../src/game/duelists';
import { freshJourney, might } from '../../src/game/journey';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, type Orders } from '../../src/game/rules';
import { HEIR_SCENES } from '../../src/game/stories/herdeiros';
import { TASK, type TaskEvent, Tasks } from '../../src/game/tasks';
import { remember } from '../../src/game/talk';
import { bosqueLand as land } from '../../src/world/bosque';
import { EMBERS, GATES, HARVEST, HEARTHS, type HeirId, STANDS } from '../../src/world/heirs';

const STEP = 1 / 60, place = layPlace(LAYOUT), still: Orders = { x: 0, z: 0 };
const stand = (id: HeirId) => { const s = STANDS.find((o) => o.id === id)!; return { s, at: land.at(...s.at) }; };
/** O herói no nível dado, ao lado de um deles. */
function meet(id: HeirId, level = 8) {
  const { s, at } = stand(id), f = new Fight(place.start, 7, place), t = new Tasks(land), j = freshJourney();
  j.level = level;
  f.kit = 'nove';
  f.quiet = true;
  f.might = might(j);
  f.heirs = [{ kind: s.kind, at, look: 0.7, here: () => true, ...(id === 'abel' && { fires: HEARTHS.map(([u, v]) => land.at(s.at[0] + u, s.at[1] + v)) }) }];
  Object.assign(f.hero, { x: at.x + 2, z: at.z + 1, life: f.might.life, moon: f.might.tank });
  f.update(STEP, still);
  return { f, t, at, s };
}
/** Joga a prova: `play` diz o que ele faz a cada passo. Para quando ela acaba, ou no tempo dado. */
function run(o: ReturnType<typeof meet>, most: number, play: (f: Fight, t: Tasks) => Orders): { said: TaskEvent[]; time: number } {
  const said: TaskEvent[] = [], { f, t } = o;
  let time = 0, was = { x: f.hero.x, z: f.hero.z };
  for (; time < most && t.now; time += STEP) {
    f.update(STEP, play(f, t));
    said.push(...t.update(STEP, f.hero, { sweeps: f.sweeps, rival: f.heir?.foe ?? null, pace: Math.hypot(f.hero.x - was.x, f.hero.z - was.z) / STEP, running: f.running, hurt: false }));
    was = { x: f.hero.x, z: f.hero.z };
  }
  return { said, time };
}
const toward = (f: Fight, p: { x: number; z: number }, more: Partial<Orders> = {}): Orders => { const d = Math.hypot(p.x - f.hero.x, p.z - f.hero.z) || 1; return { x: (p.x - f.hero.x) / d, z: (p.z - f.hero.z) / d, ...more }; };
const last = (said: readonly TaskEvent[]) => said.filter((e) => e.type === 'fecha' || e.type === 'falha').at(-1)?.type;

describe('onde eles ficam', () => {
  it('cada um tem chão livre para a luta, e tudo o que as provas pedem se alcança a pé', () => {
    for (const s of STANDS) {
      let stuck = 0, all = 0;
      for (let r = 1; r <= HEIR.ring; r += 1) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, q = land.at(s.at[0] + Math.cos(a) * r, s.at[1] + Math.sin(a) * r), p = land.stand(q, 0.4); all++; if (Math.hypot(p.x - q.x, p.z - q.z) > 0.05) stuck++; }
      expect(stuck / all, s.name).toBeLessThan(0.06);
    }
    const spots = [...GATES.map((g) => g.at), ...EMBERS, ...HARVEST.map(([u, v]) => [STANDS[0]!.at[0] + u, STANDS[0]!.at[1] + v] as const), ...HEARTHS.map(([u, v]) => [STANDS[2]!.at[0] + u, STANDS[2]!.at[1] + v] as const)];
    for (const [u, v] of spots) { const q = land.at(u, v), p = land.stand(q, 0.4); expect(Math.hypot(p.x - q.x, p.z - q.z), `${u},${v}`).toBeLessThan(0.05); expect(land.shore(q.x, q.z)).toBeGreaterThan(0.5); }
  });
  it('à espera ele não luta nem conta como luta; aceito o desafio, sim', () => {
    const { f } = meet('simao');
    expect([f.heir?.mode, f.fighting, f.near]).toEqual(['espera', false, 'herdeiro']);
    expect(f.challenge()).toBe(true);
    f.update(STEP, still);
    expect([f.heir?.mode, f.fighting, f.near === 'herdeiro']).toEqual(['luta', true, false]);
  });
});

describe('a última colheita', () => {
  /** Vai ao feixe mais perto e ceifa; com `skill`, gasta as skills que varrem. */
  const mow = (skill: boolean) => (f: Fight, t: Tasks): Orders => {
    const next = t.wheat.map((p, i) => ({ p, i, d: Math.hypot(p.x - f.hero.x, p.z - f.hero.z) })).filter((o) => !t.now!.cut[o.i]).sort((a, b) => a.d - b.d)[0];
    if (!next) return still;
    const near = next.d < 1.9, look = { x: next.p.x - f.hero.x, z: next.p.z - f.hero.z }, move = skill ? (['colheita', 'vazante', 'preamar', 'condensacao'] as const).find((m) => !f.lacking(m)) : undefined;
    return { ...(near ? still : toward(f, next.p)), look, ...(near && (move ? { skill: move } : { attack: true })) } as Orders;
  };
  it('quem usa as skills ganha dele no nível em que se chega lá; quem fica parado perde', () => {
    let won = 0;
    for (let i = 0; i < 4; i++) { const o = meet('simao', 4 + i); o.t.begin('simao'); if (last(run(o, 60, mow(true)).said) === 'fecha') won++; }
    expect(won).toBeGreaterThanOrEqual(3);
    const lazy = meet('simao');
    lazy.t.begin('simao');
    const { said, time } = run(lazy, 60, () => still);
    expect(last(said)).toBe('falha');
    // Ele leva um tempo de gente: nem de uma vez, nem para sempre.
    expect(time).toBeGreaterThan(9);
    expect(time).toBeLessThan(30);
  });
});

describe('as três comportas', () => {
  const runTo = (order: readonly number[]) => { const o = meet('lidia'); o.t.begin('lidia'); const said: TaskEvent[] = []; let at = 0; const r = run(o, 60, (f, t) => { const p = t.gates[order[at]!]!; if (Math.hypot(p.x - f.hero.x, p.z - f.hero.z) < 1.8) { said.push(...t.turn(order[at]!)); at = Math.min(at + 1, order.length - 1); } return toward(f, p, { run: true, holding: true } as Partial<Orders>); }); return { said: [...said, ...r.said], time: r.time }; };
  it('correndo de uma à outra dá tempo, com folga pequena; o relógio só anda depois da primeira', () => {
    const o = meet('lidia');
    o.t.begin('lidia');
    for (let i = 0; i < 1200; i++) o.t.update(STEP, o.f.hero, { sweeps: [], rival: null, pace: 0, running: false, hurt: false });
    expect(o.t.now!.left).toBe(TASK.gates.open);
    const good = runTo([0, 1, 2]);
    expect(last(good.said)).toBe('fecha');
    // Voltar ao começo no meio do caminho não dá.
    expect(last(runTo([0, 1, 0, 2]).said.filter((e) => e.type !== 'abre'))).not.toBe('fecha');
  });
});

describe('uma brasa', () => {
  const carry = (wise: boolean, fast = false) => (f: Fight, t: Tasks): Orders => { const n = t.now!, p = t.embers[n.held ? n.stop + 1 : n.stop]!; return wise && n.held && n.blow === 'sopra' ? still : toward(f, p, fast ? ({ run: true, holding: true } as Partial<Orders>) : {}); };
  const from = () => { const o = meet('abel'); o.t.begin('abel'); const p = o.t.embers[0]!; Object.assign(o.f.hero, { x: p.x, z: p.z }); return o; };
  it('parando quando venta, ela chega inteira; quem não para a perde, e volta só até o último braseiro', () => {
    const wise = run(from(), 90, carry(true));
    expect([last(wise.said), wise.said.filter((e) => e.type === 'apaga').length]).toEqual(['fecha', 0]);
    expect(wise.time).toBeLessThan(40);
    const rash = run(from(), 60, carry(false));
    expect(rash.said.filter((e) => e.type === 'apaga').length).toBeGreaterThan(0);
  });
  it('apanhar no caminho apaga a brasa', () => {
    const o = from();
    run(o, 1, carry(true));
    expect(o.t.now!.held).toBe(true);
    expect(o.t.update(STEP, o.f.hero, { sweeps: [], rival: null, pace: 0, running: false, hurt: true }).map((e) => e.type)).toContain('apaga');
  });
});

describe('na história', () => {
  it('a Lua não fala nas cenas deles, e cada um tem as quatro', () => {
    for (const s of STANDS) for (const part of ['chega', 'cobra', 'desafio', 'fim']) expect(HEIR_SCENES).toHaveProperty([`${s.id}:${part}`]);
    expect(JSON.stringify(HEIR_SCENES)).not.toMatch(/"Lua"/);
  });
  it('quem ainda não colheu os encontra no caminho da campanha; quem já colheu ganha uma página para cada um', () => {
    const j = freshJourney();
    turnPages(j);
    expect(openPages(j).map((p) => p.id).filter((id) => id.startsWith('cobra'))).toEqual([]);
    const old = freshJourney();
    Object.assign(old, { level: 20, gifts: ['bosque', 'chuva', 'neve'], heard: ['cena:firmina'] });
    old.diary.done.push('treino', 'sino', 'outono', 'chuva', 'calor');
    turnPages(old);
    expect(openPages(old).map((p) => p.id)).toEqual(expect.arrayContaining(['cobra-simao', 'cobra-lidia', 'cobra-abel']));
    remember(old, 'simao:fim');
    turnPages(old);
    expect(old.diary.done).toContain('cobra-simao');
    // E quem falou com eles antes de colher não ganha a página depois.
    const both = freshJourney();
    both.heard.push('cena:simao:chega', 'cena:simao:fim');
    both.gifts.push('bosque');
    both.diary.done.push('sino');
    turnPages(both);
    expect([...both.diary.open, ...both.diary.done]).not.toContain('cobra-simao');
  });
});
