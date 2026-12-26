/** A Mina das Raízes: cavaram atrás do dom do Bosque e só acharam raiz. Todas vão para o mesmo lado. */
import { Burrow } from './burrow';

/** Nas medidas da grade: a entrada, a arca, a raiz grande, os lampiões, os escoramentos e o trilho. */
export const MINE = {
  door: [47, 33.5], start: [45.6, 33.5], chest: [20, 13], root: [3, 4.6],
  lamps: [[42, 30.6], [33.5, 32.5], [21, 27.7], [27, 27.7], [10.5, 31.5], [1, 27], [2.6, 19.5], [22.4, 11.6], [12.6, 6]],
  props: [[37, 32], [31, 32], [16, 31], [12, 31], [21, 24], [21, 20], [2, 22], [2, 17]],
  rail: [[47.6, 33.5], [28, 33.5], [18, 32.5], [4.5, 32.5]],
} as const;
export const mina = new Burrow({
  id: 'mina', origin: { x: 1600, z: -760 },
  rects: [[40, 30, 8, 7], [28, 32, 12, 3], [18, 27, 11, 10], [21, 18, 3, 9], [18, 11, 9, 8], [8, 31, 10, 3], [0, 25, 9, 13], [2, 15, 3, 10], [-4, 0, 18, 15], [13, 12, 6, 3]],
  posts: [[MINE.root[0], MINE.root[1] - 1.6, 2.5], [20, 12.2, 0.6], [6, 35.4, 0.75], [25.4, 34.8, 0.7], [9.6, 2.4, 1], [-1.6, 9.6, 0.9]],
  camps: [
    { id: 'mina-galeria', at: [23, 32], foes: [['guerreiro', -2, -1], ['guerreiro', 1, 2], ['lanceiro', -3.4, 2]] },
    { id: 'mina-poco', at: [3.6, 31], foes: [['bruto', 0, 0], ['guerreiro', 1.6, -3], ['guerreiro', 0.6, 3.4]] },
    { id: 'mina-nicho', at: [23, 15], wake: 6, foes: [['lanceiro', -1.4, 0], ['lanceiro', 1.6, 1]] },
    { id: 'mina-raiz', at: [5.4, 9], wake: 6.5, foes: [['bruto', -2.4, 0], ['bruto', 3, 0.6], ['lanceiro', 0, 2.6], ['guerreiro', 1, -1.4]] },
  ],
});
