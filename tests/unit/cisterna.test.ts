import { describe, expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { CISTERN_LAYOUT } from '../../src/game/realms/cisterna';
import { Fight, HERO } from '../../src/game/rules';
import { CISTERN, cisterna as c, HIGH, LOW, PIT } from '../../src/world/cisterna';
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
      expect(f.foes.length).toBe(empty ? camp.foes.length : 0);
      for (const foe of f.foes) expect(c.floor(foe.x, foe.z)).toBe(PIT);
    }
    c.reset(false);
  });
});
