import { describe, expect, it } from 'vitest';
import { CLIMB, STAIR, stairAt } from '../../src/game/realms/escada';

describe('a escada em volta da torre', () => {
  const steps = Array.from({ length: 101 }, (_, i) => stairAt(i / 100)), hub = { x: 1600, z: 700 };
  it('sobe sempre, à mesma distância da parede, sem salto', () => {
    expect(steps[0]!.y).toBeCloseTo(0);
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1]!, b = steps[i]!;
      expect(b.y).toBeGreaterThan(a.y);
      expect(Math.hypot(b.x - hub.x, b.z - hub.z)).toBeCloseTo(Math.hypot(a.x - hub.x, a.z - hub.z));
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo(STAIR / 100, 2);
    }
    expect(steps.at(-1)!.y).toBeGreaterThan(2.5);
  });
  it('ele olha para onde anda, num passo que as pernas dão', () => {
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1]!, b = steps[i]!, way = Math.atan2(b.x - a.x, b.z - a.z);
      expect(Math.cos(way - a.heading)).toBeGreaterThan(0.999);
    }
    expect(STAIR / CLIMB.time).toBeGreaterThan(2);
    expect(STAIR / CLIMB.time).toBeLessThan(5);
  });
});
