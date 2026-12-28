/**
 * A Mina das Raízes: cavaram atrás do dom do Bosque e só acharam raiz. Todas vão para o mesmo lado. Foi o que contaram; embaixo, o veio que seguiram por três anos
 * respirava. A parte funda só se abre depois de colhido o outono, quando a raiz que a tapava seca; e há paredes que não são parede.
 */
import { Delved, type HiddenPart } from './burrow';
import type { Round } from './land';

/** Nas medidas da grade: a entrada, as arcas, a raiz grande, os lampiões, os escoramentos e o trilho. */
export const MINE = {
  door: [47, 33.5], start: [45.6, 33.5], chest: [20, 13], root: [3, 4.6],
  lamps: [[42, 30.6], [33.5, 32.5], [21, 27.7], [27, 27.7], [10.5, 31.5], [1, 27], [2.6, 19.5], [22.4, 11.6], [12.6, 6]],
  props: [[37, 32], [31, 32], [16, 31], [12, 31], [21, 24], [21, 20], [2, 22], [2, 17], [-9, 8], [-33, 7], [-41, 18], [-19, 21], [-34, 38]],
  rail: [[47.6, 33.5], [28, 33.5], [18, 32.5], [4.5, 32.5]],
  /** Onde a raiz tapava a descida. */
  plug: [-5, 9.5],
  /** Os cristais do veio, rente às paredes de lá: lugar e tamanho. Os que têm luz vêm primeiro. */
  veins: [[-21, 4.7, 1.3], [-45.3, 5, 1.2], [-40, 2.6, 1.1], [-41.4, 28, 1.3], [-33, 25.6, 1.2], [-57.2, 53, 1.8], [-27, 42.8, 1.6], [-57.2, 66, 1.5], [-43, 42.8, 1.4], [-14, 47.8, 1.3], [-51.2, 74, 1.2], [-13.4, 8.6, 0.7], [-27.4, 8.4, 0.9], [-24.6, 4.6, 0.8], [-36.4, 2.6, 0.8], [-41.5, 33.6, 0.9], [-29, 25.6, 0.7], [-57.3, 59, 1.1], [-47, 42.7, 1], [-20, 42.7, 1], [-49.6, 45.4, 0.8], [-57.3, 49.4, 0.9], [-57.2, 69.6, 0.8]],
  /** Os pilares do ninho: é neles que ele bate a cabeça. */
  pillars: [[-49, 52.6, 1.5], [-19.4, 53, 1.5], [-48, 69, 1.5], [-20, 68.6, 1.5]],
  /** As arcas de baixo: a da parede da galeria, a da parede do veio, e a do ninho. */
  chests: { 'mina-parede': [15, 21.5], 'mina-veio': [-52, 6.5], 'mina-ninho': [-54.6, 60.4] },
} as const;
/** O que se abre depois: a parte funda, e as duas salas atrás de parede falsa. `face` é o pé da parede que cede. */
export const ZONES: Readonly<Record<'fundo' | 'mina-parede' | 'mina-veio', HiddenPart>> = {
  fundo: { rects: [[-14, 8, 10, 3], [-28, 4, 14, 11], [-34, 7, 6, 3], [-46, 2, 12, 12], [-42, 14, 3, 11], [-42, 25, 16, 11], [-26, 27, 9, 3], [-20, 15, 3, 12], [-36, 36, 4, 6], [-50, 42, 34, 5], [-58, 47, 48, 24], [-52, 71, 36, 7]] },
  'mina-parede': { rects: [[18, 22, 3, 2], [12, 20, 6, 6]], face: [21.3, 23] },
  'mina-veio': { rects: [[-48, 7, 2, 2], [-56, 5, 8, 6]], face: [-45.7, 8] },
};
export type Zone = keyof typeof ZONES;
export { FALSE_WALL } from './burrow';

export class Mine extends Delved<Zone> {
  /** A raiz secou e a descida está aberta? */
  deep = false;
  readonly rounds: readonly Round[];
  constructor() {
    super({
      id: 'mina', origin: { x: 1600, z: -760 },
      rects: [[40, 30, 8, 7], [28, 32, 12, 3], [18, 27, 11, 10], [21, 18, 3, 9], [18, 11, 9, 8], [8, 31, 10, 3], [0, 25, 9, 13], [2, 15, 3, 10], [-4, 0, 18, 15], [13, 12, 6, 3]],
      posts: [[MINE.root[0], MINE.root[1] - 1.6, 2.5], [20, 12.2, 0.6], [6, 35.4, 0.75], [25.4, 34.8, 0.7], [9.6, 2.4, 1], [-1.6, 9.6, 0.9], ...Object.values(MINE.chests).map(([i, j]) => [i, j - 0.8, 0.6] as const), ...MINE.pillars],
      camps: [
        { id: 'mina-galeria', at: [23, 32], foes: [['guerreiro', -2, -1], ['guerreiro', 1, 2], ['lanceiro', -3.4, 2]] },
        { id: 'mina-poco', at: [3.6, 31], foes: [['bruto', 0, 0], ['guerreiro', 1.6, -3], ['guerreiro', 0.6, 3.4]] },
        { id: 'mina-nicho', at: [23, 15], wake: 6, foes: [['lanceiro', -1.4, 0], ['lanceiro', 1.6, 1]] },
        { id: 'mina-raiz', at: [5.4, 9], wake: 6.5, foes: [['bruto', -2.4, 0], ['bruto', 3, 0.6], ['lanceiro', 0, 2.6], ['guerreiro', 1, -1.4]] },
      ],
    }, ZONES);
    const ready = () => this.deep, pack = (id: string, at: readonly [number, number], foes: Round['packs'][number]['foes']) => ({ id, ...this.at(...at), foes, ready });
    this.rounds = [
      // Os bichos que beberam da água do veio. O urso tem um cristal só, nas costas: é nele que se aprende o que o dragão cobra.
      { id: 'veio', level: [18, 22], every: 20, life: 2, harm: 1.7, gain: 1.05, packs: [
        pack('veio-0', [-21, 9.5], [['lobo-veio', 0, 0], ['lobo-veio', -2.4, 1], ['lobo-veio', 2.4, 0.8], ['lobo-veio', -0.8, 2.8], ['lobo-veio', 1.2, -2.4]]),
        pack('veio-1', [-40, 8], [['urso-veio', 0, 0], ['lobo-veio', -2.8, 1.4], ['lobo-veio', 2.8, 1.4], ['lobo-veio', 0, 3], ['lobo-veio', 0.2, -2.8]]),
        pack('veio-2', [-34, 30.5], [['urso-veio', -2, 0], ['urso-veio', 2.2, 0.6], ['lobo-veio', 0, -2.8], ['lobo-veio', 0, 3], ['lobo-veio', -2.8, 2.4]]),
      ] },
      // Ele dorme encostado no veio. Quem o deita tem cinco minutos antes de o veio o refazer.
      { id: 'ninho', level: [20, 24], every: 300, life: 1, harm: 1, gain: 1, packs: [pack('ninho-0', [-34, 60], [['dragao', 0, 0]])] },
    ];
  }
  /** Esta parte já se abriu? A funda não é parede: é a raiz que a tapava. */
  override known(zone: Zone | null): boolean { return zone === 'fundo' ? this.deep : super.known(zone); }
  /** Volta ao que a jornada lembra. */
  reset(deep: boolean, broken: readonly string[]): void { this.deep = deep; this.recall(broken); }
}
export const mina = new Mine();
