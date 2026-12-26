import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { strokes } from '../../src/game/ui/spoils';

it('todo dom do jogo tem as letras grandes do nome dele', () => {
  const names = [...readFileSync(new URL('../../src/game/main.ts', import.meta.url), 'utf8').matchAll(/gift: '\w+', name: '([^']+)'/g)].map((m) => m[1]!);
  expect(names.length).toBeGreaterThanOrEqual(3);
  for (const name of names) expect(new Set(strokes(name).map((s) => s.ch)), name).toEqual(new Set(name));
});
it('cada letra é feita dela mesma e não encosta na vizinha', () => {
  const s = strokes('OU'), of = (ch: string) => s.filter((p) => p.ch === ch).map((p) => p.x);
  expect(Math.min(...of('U')) - Math.max(...of('O'))).toBeGreaterThan(1);
});
