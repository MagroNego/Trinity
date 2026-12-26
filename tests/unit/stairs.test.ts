import { describe, expect, it } from 'vitest';
import { keepIn } from '../../src/game/place';
import { layPlace } from '../../src/game/realms/common';
import { atDoor, AXIS, CLIMB, climbing, DOOR, ENDS, heightAt, STAIR, STAIR_LAYOUT, stairAt } from '../../src/game/realms/escada';
import { Fight, HERO } from '../../src/game/rules';

describe('a escada em volta da torre', () => {
  const steps = Array.from({ length: 101 }, (_, i) => stairAt(i / 100)), place = layPlace(STAIR_LAYOUT), ring = place.ring!;
  it('sobe sempre, à mesma distância da parede, sem salto', () => {
    expect(steps[0]!.y).toBeCloseTo(0);
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1]!, b = steps[i]!;
      expect(b.y).toBeGreaterThan(a.y);
      expect(Math.hypot(b.x - AXIS.x, b.z - AXIS.z)).toBeCloseTo(Math.hypot(a.x - AXIS.x, a.z - AXIS.z));
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo(STAIR / 100, 1);
    }
  });
  it('dá mais de uma volta, com espaço de sobra para andar, e não cansa', () => {
    expect((CLIMB.to - CLIMB.from) / (Math.PI * 2)).toBeGreaterThan(1);
    expect(ring.outer - ring.inner).toBeGreaterThan(3);
    // Correndo sem investida, do começo à porta.
    expect(STAIR / HERO.speed).toBeGreaterThan(8);
    expect(STAIR / HERO.speed).toBeLessThan(15);
  });
  it('ninguém atravessa a parede nem cai da beira', () => {
    for (const r of [0.01, ring.inner - 2, ring.inner, 8, ring.outer, ring.outer + 5]) {
      const p = keepIn(steps[0]!, { x: AXIS.x + r, z: AXIS.z }, HERO.radius, true, place), d = Math.hypot(p.x - AXIS.x, p.z - AXIS.z);
      expect(d).toBeGreaterThanOrEqual(ring.inner + HERO.radius - 1e-6);
      expect(d).toBeLessThanOrEqual(ring.outer - HERO.radius + 1e-6);
    }
  });
  it('direita sobe de qualquer lado da torre, sem empurrar para a beira; para cima é a parede', () => {
    for (const side of [-1.1, -0.5, 0, 0.5, 1.1]) {
      const right = climbing(1, 0, side), left = climbing(-1, 0, side), up = climbing(0, 1, side), both = climbing(Math.SQRT1_2, Math.SQRT1_2, side);
      expect(right.along).toBeCloseTo(1);
      expect(left.along).toBeCloseTo(-1);
      expect(right.out).toBeCloseTo(0);
      expect(up.out).toBeLessThan(0);
      expect(Math.sign(up.along) * Math.sign(side)).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(both.along, both.out)).toBeCloseTo(1);
    }
    expect(climbing(0, 0, 0.3)).toEqual({ along: 0, out: 0 });
  });
  it('no fim, quem segura para subir entra na porta mesmo vindo pela beira; no começo, não se desce', () => {
    expect(climbing(1, 0, 0.35, DOOR)).toEqual({ along: 0, out: -1 });
    expect(climbing(-1, 0, 0.35, DOOR).along).toBeCloseTo(-1);
    expect(climbing(-1, 0, 0, ENDS.low)).toEqual({ along: 0, out: 0 });
    expect(climbing(1, 0, 0, ENDS.low).along).toBeCloseTo(1);
    expect(DOOR + 0.17).toBeGreaterThan(ENDS.high);
  });
  it('o jogador sobe com as regras de sempre, e só chega entrando na porta', () => {
    const f = new Fight(place.start, 1, place);
    f.travel(place);
    let a: number = CLIMB.from, t = 0;
    for (; t < 30 && a < CLIMB.to; t += 1 / 60) {
      const turned = a + Math.PI / 4;
      f.update(1 / 60, { x: Math.cos(turned), z: -Math.sin(turned) });
      const now = Math.atan2(f.hero.x - AXIS.x, f.hero.z - AXIS.z), d = Math.atan2(Math.sin(now - turned), Math.cos(now - turned));
      expect(Math.abs(d)).toBeLessThan(0.05);
      a += d;
    }
    expect(t).toBeLessThan(16);
    expect(heightAt(a)).toBeGreaterThan(10);
    expect(f.foes).toHaveLength(0);
    // Pela beira ele passa da porta sem entrar; encostado na parede, entra.
    expect(atDoor(DOOR, ring.outer - HERO.radius)).toBe(false);
    expect(atDoor(DOOR, ring.inner + HERO.radius)).toBe(true);
    expect(DOOR).toBeLessThan(ENDS.high);
  });
});
