import { expect, it } from 'vitest';
import { covers } from '../../src/game/realms/common';

// Uma casa de 3,6 m de frente, 3,2 de fundo e 4,4 de altura, com a porta em v = 0.
const house = { u: 0, v: 0, wide: 3.6, deep: 3.2, tall: 4.4 };
it('a casa só se desfaz para quem está atrás dela e perto o bastante para sumir', () => {
  expect(covers(house, { u: 0, v: -4.5 })).toBe(true); // logo atrás da parede do fundo
  expect(covers(house, { u: 1.9, v: -4.5 })).toBe(true); // na quina, com meio corpo tapado
  expect(covers(house, { u: 0, v: 1 })).toBe(false); // na frente da porta
  expect(covers(house, { u: 3, v: -4.5 })).toBe(false); // ao lado
  expect(covers(house, { u: 0, v: -9 })).toBe(false); // longe: aparece por cima do telhado
});
