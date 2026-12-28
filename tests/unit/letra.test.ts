/** O tamanho da letra segue a distância da câmera, sem ficar trocando na divisa. */
import { expect, it } from 'vitest';
import { bodyCell, cellFor, PROFILES } from '../../src/game/graphics';

const cinema = PROFILES.cinema, wide = (zoom: number, now = 0, g = cinema) => cellFor(g, zoom, now).width;
it('de longe a letra encolhe, e nunca passa do menor tamanho que ainda se lê', () => {
  expect([1.7, 1, 0.9, 0.87, 0.55].map((z) => wide(z))).toEqual([10, 10, 10, 8, 8]);
  expect([1, 0.8, 0.6].map((z) => wide(z, 0, { ...cinema, fine: false }))).toEqual([12, 10, 8]);
  // Cada coisa perde menos células do que a tela lhe tira.
  expect((0.6 / wide(0.6)) * wide(1)).toBeGreaterThan(0.74);
});
it('na divisa fica a que está; e quem desliga a opção tem sempre a mesma', () => {
  expect([wide(0.9, 8), wide(0.9, 10), wide(0.93, 8), wide(0.87, 10)]).toEqual([8, 10, 10, 8]);
  expect([1, 0.55].map((z) => wide(z, 0, { ...cinema, keen: false }))).toEqual([10, 10]);
  // Na imagem ampliada em pontos inteiros é sempre a menor.
  expect([1.7, 1, 0.55].map((z) => wide(z, 0, PROFILES.fraco))).toEqual([8, 8, 8]);
});
it('o corpo tem letra própria, que encolhe com ele longe e não troca na divisa; sem a opção, é a do mundo', () => {
  const body = (ppu: number, now = 0, g = cinema) => bodyCell(g, ppu, now)?.width ?? null;
  expect([body(124), body(208), body(260), body(450)]).toEqual([3, 3, 4, 4]);
  expect([body(215, 3), body(215, 4)]).toEqual([3, 4]);
  expect([body(124, 0, { ...cinema, body: 1 }), body(124, 0, { ...cinema, body: 0 })]).toEqual([4, null]);
});
