import { describe, expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { CISTERN_LAYOUT } from '../../src/game/realms/cisterna';
import { Fight, HERO } from '../../src/game/rules';
import { BASIN, CISTERN, cisterna as c, HIGH, LOW, PIT } from '../../src/world/cisterna';
import type { Point } from '../../src/world/land';

/** Tudo a que se chega andando a partir de um ponto, com a água e o portão como estão. */
function reach(from: Point): (q: Point) => boolean {
  const step = 0.4, key = (p: Point) => `${Math.round(p.x / step)},${Math.round(p.z / step)}`, seen = new Map([[key(from), from]]), queue = [from];
  while (queue.length) {
    const p = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const to = c.stand({ x: p.x + dx * step, z: p.z + dz * step }, HERO.radius); if (Math.hypot(to.x - p.x, to.z - p.z) < step * 1.8 && !seen.has(key(to))) { seen.set(key(to), to); queue.push(to); } }
  }
  return (q) => [...seen.values()].some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 1.6);
}
const at = ([i, j]: readonly [number, number]) => c.at(i, j), settle = () => { for (let i = 0; i < 400 && c.update(1 / 60); i++); };

describe('a Cisterna Afogada', () => {
  const start = at(CISTERN.start);
  it('com o tanque cheio só se chega à primeira roda; vazio, à segunda; cheio de novo, à arca; e o portão devolve à entrada', () => {
    c.reset(false);
    let can = reach(start);
    expect([can(at(CISTERN.wheels[0])), can(at(CISTERN.wheels[1])), can(at(CISTERN.chest)), can(at(CISTERN.gateInside))]).toEqual([true, false, false, false]);
    c.turn(); settle();
    can = reach(start);
    expect([can(at(CISTERN.wheels[1])), can(at(CISTERN.chest))]).toEqual([true, false]);
    c.turn(); settle();
    can = reach(at(CISTERN.wheels[1]));
    expect([can(at(CISTERN.chest)), can(at(CISTERN.gateInside)), can(start)]).toEqual([true, true, false]);
    c.gate = true;
    expect(reach(at(CISTERN.chest))(start)).toBe(true);
  });
  it('enquanto a água anda ninguém passa, e ela leva segundos', () => {
    c.reset(false);
    c.turn();
    for (let i = 0; i < 60; i++) c.update(1 / 60);
    expect([c.empty, c.full, c.surface < HIGH, c.surface > LOW]).toEqual([false, false, true, true]);
    expect(reach(start)(at(CISTERN.wheels[1]))).toBe(false);
    settle();
    expect([c.empty, c.surface]).toEqual([true, LOW]);
  });
  it('as rampas descem sem degrau, do passeio até o fundo', () => {
    c.reset(false); c.turn(); settle();
    const { origin } = c.def, down = (x: number, z: number) => c.floor(origin.x + x, origin.z + z);
    for (const line of [(k: number) => down(20 - 6 * k, 22.5), (k: number) => down(10.5, 13 + 6 * k)]) {
      expect([line(0), line(1)]).toEqual([0, PIT]);
      for (let k = 0; k < 1; k += 0.01) expect(Math.abs(line(k + 0.01) - line(k))).toBeLessThan(0.03);
    }
    expect(c.wading(origin.x + 10, origin.z + 23)).toBe(true);
    expect(c.wading(origin.x + 20, origin.z + 23)).toBe(false);
  });
  it('os afogados só acordam com o tanque vazio, e nascem no fundo dele', () => {
    const place = layPlace(CISTERN_LAYOUT), camp = c.camps.find((k) => k.id === 'cis-fundo')!, still = { x: 0, z: 0 };
    for (const empty of [false, true]) {
      c.reset(false);
      if (empty) { c.turn(); settle(); }
      const f = new Fight(place.start, 3, place);
      for (const k of c.camps) if (k !== camp) f.woken.add(k.id);
      Object.assign(f.hero, { x: camp.x, z: camp.z + 1 });
      f.update(1 / 60, still);
      // Os de baixo, que têm posto, não são destes.
      const here = f.foes.filter((o) => !o.post);
      expect(here.length).toBe(empty ? camp.foes.length : 0);
      for (const foe of here) expect(c.floor(foe.x, foe.z)).toBe(PIT);
    }
    c.reset(false);
  });
});

describe('a parte de baixo', () => {
  const inside = ([i, j]: readonly [number, number]) => reach(c.at(6, 18.5))(c.at(i, j));
  it('com o tanque cheio ninguém passa pelo ralo; vazio, se chega às três casas, às comportas e à arca da nascente, e não às salas escondidas', () => {
    c.reset(true);
    expect(reach(at(CISTERN.start))(at([-2, 18.5]))).toBe(false);
    c.turn(); settle();
    const { 'cis-ralo': duct, 'cis-viveiro': nursery, 'cis-nascente': spring } = CISTERN.chests;
    expect([...CISTERN.sluices, spring, [-20, 0], [-39, 15]].map((p) => inside(p as [number, number]))).toEqual([true, true, true, true, true]);
    expect([inside(duct), inside(nursery)]).toEqual([false, false]);
    c.recall(['cis-ralo', 'cis-viveiro']);
    expect([inside(duct), inside(nursery)]).toEqual([true, true]);
    c.reset(false);
  });
  it('as paredes falsas cedem a golpe, cada uma do seu lado', () => {
    c.reset(true); c.turn(); settle();
    for (const [zone, from, heading] of [['cis-ralo', [-4, 18.3], Math.PI], ['cis-viveiro', [-28.6, -5], -Math.PI / 2]] as const) expect(Array.from({ length: 3 }, () => c.knock(at(from), heading)).map((w) => [w?.zone, w?.fell])).toEqual([[zone, false], [zone, false], [zone, true]]);
    c.reset(false);
  });
  it('a comporta esvazia a bacia por um tempo, emperra, e só a do outro lado a esvazia de novo', () => {
    c.reset(true);
    const run = (s: number) => { for (let t = 0; t < s; t += 1 / 60) c.tick(1 / 60); };
    expect([c.dry, c.pool, c.sluice(0), c.sluice(1)]).toEqual([false, 1, 'gira', 'cheia']);
    run(BASIN.drain + 0.1);
    expect([c.dry, c.pool]).toEqual([true, 0]);
    run(BASIN.dry + BASIN.fill + 0.2);
    expect([c.dry, c.pool, c.sluice(0), c.sluice(1)]).toEqual([false, 1, 'presa', 'gira']);
    c.reset(false);
  });
  it('quem mora embaixo é de baixo, e quem está no salão, na roda ou no tanque, não: é o que decide quem se vê de cada lugar', () => {
    for (const r of c.rounds) for (const p of r.packs) for (const [, dx, dz] of p.foes) expect(c.under({ x: p.x + dx, z: p.z + dz }), p.id).toBe(true);
    for (const k of c.camps) for (const [, dx, dz] of k.foes) expect(c.under({ x: k.x + dx, z: k.z + dz }), k.id).toBe(false);
    for (const w of CISTERN.wheels) expect(c.under(c.at(w[0], w[1]))).toBe(false);
  });
  it('o leviatã segue a beira sem sair da bacia; na água o golpe se perde, e sem ela ele sobe na pedra e apanha inteiro', () => {
    c.reset(true); c.want = c.level = 0;
    const place = layPlace(CISTERN_LAYOUT), f = new Fight(place.start, 5, place), still = { x: 0, z: 0 }, [bi, bj, bw, bd] = CISTERN.basin, wet = (p: Point) => { const i = p.x - c.def.origin.x, j = p.z - c.def.origin.z; return i > bi && i < bi + bw && j > bj && j < bj + bd; };
    f.kit = 'nove';
    for (const k of place.camps!) f.woken.add(k.id);
    const go = (i: number, j: number, s: number) => { Object.assign(f.hero, c.at(i, j), { safe: 99 }); for (let t = 0; t < s; t += 1 / 60) f.update(1 / 60, still); };
    go(-41, 32.6, 5);
    const beast = f.foes.find((o) => o.kind === 'leviata')!, hit = () => { const was = beast.life; (f as unknown as { wound(t: unknown, n: number, h: number, a: boolean, b: boolean): void }).wound(beast, 1000, 0, false, false); return was - beast.life; };
    for (const [i, j] of [[-41, 32.6], [-30, 43], [-41, 53], [-53, 43]] as const) { go(i, j, 8); expect(wet(beast), `${i},${j}`).toBe(true); expect(Math.hypot(beast.x - f.hero.x, beast.z - f.hero.z)).toBeLessThan(6.4); }
    const soaked = hit();
    c.sluice(0); go(-53, 43, BASIN.drain + 1.2);
    expect([beast.dry, beast.state, wet(beast)]).toEqual([true, 'aparado', false]);
    expect(soaked).toBeLessThan(hit() * 0.25);
    go(-53, 43, BASIN.dry + 1);
    expect([beast.dry, wet(beast)]).toEqual([false, true]);
    c.reset(false);
  });
});
