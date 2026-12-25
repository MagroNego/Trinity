import { describe, expect, it } from 'vitest';
import { percentile, SampleRing, summarize } from '../../src/engine/metrics/frame-stats';

describe('percentis', () => {
  const v = Array.from({ length: 100 }, (_, i) => 100 - i); // 1..100 fora de ordem
  it('usam o posto mais próximo', () => {
    expect([50, 95, 99, 100].map((p) => percentile(v, p))).toEqual([50, 95, 99, 100]);
    expect(percentile([7], 99)).toBe(7);
    expect(percentile([], 50)).toBeNaN();
  });
  it('não alteram a lista recebida', () => {
    const copy = [...v];
    summarize(v);
    expect(v).toEqual(copy);
  });
  it('o anel descarta as medidas mais antigas', () => {
    const r = new SampleRing(3);
    [1, 2, 3, 4, 5].forEach((x) => r.push(x));
    expect([...r.all].sort()).toEqual([3, 4, 5]);
  });
});
