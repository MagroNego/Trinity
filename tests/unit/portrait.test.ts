import { describe, expect, it } from 'vitest';
import { step } from '../../src/game/ui/portrait';

describe('retrato da tela de início', () => {
  it('a escada de tons só sobe, começa vazia e termina na letra mais cheia', () => {
    const steps = Array.from({ length: 101 }, (_, i) => step(i / 100));
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect([steps[0], new Set(steps).size, steps.at(-1)]).toEqual([0, 10, 9]);
    expect([step(-1), step(7)]).toEqual([0, 9]);
  });
});
