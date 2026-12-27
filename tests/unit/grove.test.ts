/** O coro: quem canta fortalece, as árvores dependem de quem canta, e tirar o druida muda a luta. */
import { Vector3 } from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { BOND, blowOf, Fight, type Foe, FOES, SNARE, SONG, type Orders } from '../../src/game/rules';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Vines } from '../../src/game/vines';
import { bosqueLand as land } from '../../src/world/bosque';

const STEP = 1 / 60, STILL: Orders = { x: 0, z: 0 }, place = layPlace(LAYOUT), pack = land.rounds.find((r) => r.id === 'coro')!.packs[0]!;
let f: Fight, druid: Foe, trees: Foe[];
const run = (seconds: number, o: Orders = STILL, each: () => void = () => {}) => { for (let t = 0; t < seconds; t += STEP) { f.update(STEP, o); each(); } };
/** O herói à vista do grupo, com todos de pé e ninguém batendo ainda. */
beforeEach(() => {
  f = new Fight(place.start, 5, place);
  f.kit = 'nove';
  for (const c of place.camps ?? []) f.woken.add(c.id);
  Object.assign(f.hero, land.stand({ x: pack.x + 9, z: pack.z + 9 }, 0.36), { life: 1e6 });
  run(1.2);
  const mine = f.foes.filter((e) => e.post?.pack === pack.id);
  druid = mine.find((e) => e.kind === 'druida')!;
  trees = mine.filter((e) => e.kind === 'arvore');
});
const kill = (e: Foe) => { e.life = 0.5; f['wound'](e, 5, 0, false, false); };

describe('o elo', () => {
  it('prende cada árvore ao druida do grupo', () => { expect(druid).toBeDefined(); expect(trees).toHaveLength(2); for (const t of trees) expect(t.bond).toBe(druid.id); });
  it('com ele, a árvore apanha a metade e fere mais; sem ele, perde os dois', () => {
    const t = trees[0]!, hit = () => { t.hunt = 0; const was = t.life; f.might = { ...f.might, crit: 0 }; f['wound'](t, 100, t.heading + Math.PI, false, false); return was - t.life; };
    const tied = hit(), strong = f['force'](t);
    kill(druid);
    f.update(STEP, STILL);
    expect(t.bond).toBe(0);
    expect(t.state).toBe('aparado');
    // Passado o susto, o que muda é só o elo.
    t.state = 'anda';
    const alone = hit();
    expect(tied / alone).toBeCloseTo(BOND.take, 1);
    expect(strong / f['force'](t)).toBeCloseTo(BOND.harm, 2);
  });
  it('morto o druida, elas murcham, avisam e seguem sendo ameaça', () => {
    f['rouse'](pack.id);
    kill(druid);
    let wilted = 0;
    run(BOND.wilt + 0.4, STILL, () => { wilted += f.events.filter((e) => e.type === 'murchou').length; });
    expect(wilted).toBe(2);
    for (const t of trees) { expect(t.state).not.toBe('aparado'); expect(blowOf(t).damage).toBeGreaterThan(FOES.guerreiro.damage); }
  });
});

describe('o druida', () => {
  it('canta, e os outros do grupo ficam mais fortes por um tempo e se curam', () => {
    f['rouse'](pack.id);
    for (const t of trees) t.life = t.most * 0.5;
    let sang = 0;
    run(9, STILL, () => { sang += f.events.filter((e) => e.type === 'cantou').length; });
    expect(sang).toBeGreaterThan(0);
    for (const t of trees) expect(t.life).toBeGreaterThanOrEqual(t.most * (0.5 + SONG.heal) - 1);
  });
  it('mantém distância de quem chega perto, e as árvores se põem no meio', () => {
    f['rouse'](pack.id);
    run(7);
    const { hero: h } = f, d = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
    expect(d(druid, h)).toBeGreaterThan(4.5);
    expect(Math.min(...trees.map((t) => d(t, h)))).toBeLessThan(d(druid, h));
  });
  it('a raiz prende quem fica parado, e a investida a rasga', () => {
    f['rouse'](pack.id);
    for (const t of trees) kill(t);
    let held = 0;
    run(12, STILL, () => { if (!held && f.events.some((e) => e.type === 'enraizou')) held = f.hero.snare; });
    expect(held).toBeGreaterThan(SNARE.time * 0.8);
    f.hero.snare = SNARE.time;
    Object.assign(f.hero, { dash: 0, act: null });
    f.update(STEP, { x: 1, z: 0, dash: true });
    f.update(STEP, { x: 1, z: 0 });
    expect(f.hero.snare).toBe(0);
  });
  it('não se ergue sozinho contra o elo de outro grupo', () => { for (const t of f.foes.filter((e) => e.kind === 'arvore')) expect(f.foes.find((o) => o.id === t.bond)?.post?.pack).toBe(t.post?.pack); });
});

describe('o fio de seiva', () => {
  it('cresce até a árvore enquanto há elo, e some quando ele acaba', () => {
    const vines = new Vines(), owner = {}, view = new Vector3(1, 1, 1), tie = { owner, from: { x: 0, y: 2, z: 0 }, to: { x: 5, y: 1.7, z: 0 } }, seen = () => vines.object.children.filter((m) => m.visible).length;
    const pass = (seconds: number, ties: readonly (typeof tie)[]) => { for (let t = 0; t < seconds; t += STEP) vines.update(ties, view, STEP, t); };
    expect(seen()).toBe(0);
    pass(1, [tie]);
    expect(seen()).toBe(1);
    pass(1, []);
    expect(seen()).toBe(0);
  });
});
