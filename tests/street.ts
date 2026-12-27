/** Um lugar de prova, com caminho, emboscada, arena de duas ondas e uma porta: o formato que os andares da torre usam, sem depender de nenhum lugar do jogo. */
import type { Layout } from '../src/game/realms/common';

export const STREET: Layout = {
  id: 'rua', origin: { x: 0, z: 320 }, rests: [[13, 4.9, 0.1]], doors: [['casa', 14.25, 1.2, 0]], from: 1,
  path: [[22.4, 1.7, 1.2], [17, 3, 1.2], [12, 3.6, 1.3], [6.5, 2.8, 1.3], [1.5, 3.4, 1.3], [-2, 2.6, 1.2]],
  leash: 1.9, arena: [-12, 0, 8.6],
  ambush: { at: [6, 2.8], wake: 4.6, foes: [['guerreiro', -1.6, -0.4], ['lanceiro', -3, 0.8], ['guerreiro', -2, 1.4]] },
  pillars: [[-12, 0.4, 1.25]],
  waves: [['guerreiro', 'lanceiro', 'guerreiro', 'guerreiro'], ['lanceiro', 'guerreiro', 'bruto', 'guerreiro', 'lanceiro']],
};
