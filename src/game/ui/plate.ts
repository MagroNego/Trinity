/**
 * A folha das letras de luz dos avisos, com o brilho espalhado de célula em célula, e o lugar de cada coisa do painel da luta. As barras estão em
 * `gauge.ts`, os sinais das skills em `signs.ts`, e a chama em `paint.ts`.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { Cells, clamp, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb, smooth, wild } from './cells';
import type { Skin } from './skin';

/** Célula em `rem`: 6 x 10 pixels em 1080p, e cresce com a tela, para o desenho ter sempre o mesmo tamanho aparente. */
const CELL = { w: 0.375, h: 0.625 };
/** A letra miúda, das barras e dos sinais: 4 x 6 pixels em 1080p, a mesma dos desenhos da bolsa. */
export const FINE = { w: 0.25, h: 0.375 };
/** As skills do painel, na ordem em que se emendam: a volta acende da esquerda para a direita. `gap` é o respiro antes de um grupo novo. */
export const ROW = [['investida', 0], ['encalco', 0.8], ['chute', 0], ['preamar', 0], ['condensacao', 0], ['colheita', 0], ['vazante', 0], ['marca', 0.8], ['caca', 0], ['frasco', 1.8]] as const;
export type Power = (typeof ROW)[number][0];
export const POWERS = ROW.map(([id]) => id) as readonly Power[];
/**
 * O painel, em `rem`, com as alturas contadas do pé da tela: a chama à esquerda, a lâmina em brasa da foice, e a fila das skills
 * aninhada embaixo do arco. O conjunto fica no meio da tela, perto de quem ele acompanha.
 */
export const PANEL = { flame: { x: 22.6, foot: 2.5, tall: 12.6, wide: 3.3 }, guard: { x: 25, up: 14.1, wide: 8, tall: 7.2 }, blade: { x: 29.6, up: 14 }, row: { x: 32.2, up: 7.9, side: 4.55, step: 5.35 } } as const;
const lefts = ROW.reduce<number[]>((all, [, gap]) => [...all, (all.at(-1) ?? PANEL.row.x - PANEL.row.step) + PANEL.row.step + gap], []);
/** O canto esquerdo de cada sinal; as duas teclas rápidas vêm depois do frasco. */
export const seat = (id: Power): number => lefts[POWERS.indexOf(id)]!;
export const quickSeat = (k: 0 | 1): number => lefts.at(-1)! + PANEL.row.step * (k + 1);
/** Letras e algarismos em pontos de luz, 5 de altura; cada ponto são duas células, para ficar quadrado. Só o que os avisos usam. */
export const DOTS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(Object.entries({
  0: '### # # # # # # ###', 1: ' #  ##   #   #  ###', 2: '###   # ### #   ###', 3: '###   #  ##   # ###', 4: '# # # # ###   #   #', 5: '### #   ###   # ###', 6: '### #   ### # # ###', 7: '###   #   #  #   # ', 8: '### # # ### # # ###', 9: '### # # ###   # ###',
  A: ' #  # # ### # # # #', B: '##  # # ##  # # ## ', C: ' ## #   #   #    ##', D: '##  # # # # # # ## ', E: '### #   ##  #   ###', G: ' ## #   # # # #  ##', I: '#|#|#|#|#', L: '#   #   #   #   ###', M: '#   #|## ##|# # #|#   #|#   #', N: '#  #|## #|# ##|#  #|#  #', O: '### # # # # # # ###', P: '### # # ### #   #  ', Q: ' ## |#  #|#  #|# # | # #', R: '##  # # ##  # # # #', S: ' ## #    #    # ## ', T: '###  #   #   #   # ', U: '# # # # # # # # ###', V: '# # # # # # # #  # ', X: '# # # #  #  # # # #', ' ': '  |  |  |  |  ',
}).map(([k, v]) => [k, v.includes('|') ? v.split('|') : [0, 4, 8, 12, 16].map((i) => v.slice(i, i + 3))]));

const GLOW = rgb('#4468e0');

export class Plate {
  readonly cells: Cells;
  atlas: GlyphAtlas;
  /** Luz de cada célula nas vizinhas (três cores) e o quanto ela escurece a cena em volta. */
  private halo = new Float32Array(0);
  private readonly near = new Set<number>();

  constructor(private readonly cell = CELL) {
    this.atlas = this.grid(16);
    this.cells = new Cells(this.atlas, 'folha');
  }
  private grid(u: number): GlyphAtlas { return new GlyphAtlas({ cellWidth: Math.max(3, Math.round(this.cell.w * u)), cellHeight: Math.max(5, Math.round(this.cell.h * u)), samplesX: 4, samplesY: 6, weight: 'heavy' }); }

  resize({ u, width, height }: Skin): void {
    const atlas = this.grid(u);
    if (atlas.cellWidth !== this.atlas.cellWidth || atlas.cellHeight !== this.atlas.cellHeight) { this.atlas = atlas; this.cells.use(atlas); }
    this.cells.resize(width, height, devicePixelRatio || 1);
    this.halo = new Float32Array(this.cells.cols * this.cells.rows * 4);
  }

  /** Um caractere. `shine` é a luz que ele joga em volta, de 0 a 1; `tone`, o fundo da própria célula. */
  private put(x: number, y: number, ch: string, color: Rgb, alpha = 1, shine = 0, glow: Rgb = GLOW, tone?: Rgb, solid = 0.95): void {
    const { cells: c, halo, near } = this;
    c.ink(x, y, ch, color, alpha);
    for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
      const p = x + i, q = y + j;
      if (p < 0 || q < 0 || p >= c.cols || q >= c.rows) continue;
      const at = q * c.cols + p, fall = Math.exp(-(i * i * 0.36 + j * j) / 2.2), k = at * 4;
      for (let n = 0; n < 3; n++) halo[k + n]! += glow[n]! * shine * fall;
      halo[k + 3] = Math.max(halo[k + 3]!, fall * alpha);
      near.add(at);
    }
    if (tone) { c.tone(x, y, tone, solid * alpha); this.own.add(y * c.cols + x); }
  }
  private readonly own = new Set<number>();

  /** Espalha a luz pelas células que não têm fundo próprio. */
  spread(): void {
    const { cells: c, halo, near, own } = this;
    for (const at of near) {
      const k = at * 4, sum = Math.max(halo[k]!, halo[k + 1]!, halo[k + 2]!), lit = 1 - Math.exp(-sum * 0.55), dark = halo[k + 3]!;
      if (!own.has(at) && (lit > 0.02 || dark > 0.05)) {
        const v = sum > 0 ? (lit * 0.62) / sum : 0;
        c.tone(at % c.cols, Math.floor(at / c.cols), [NIGHT[0] + halo[k]! * v, NIGHT[1] + halo[k + 1]! * v, NIGHT[2] + halo[k + 2]! * v], clamp(Math.max(0.8 * smooth(0.1, 0.8, dark), 0.75 * lit)));
      }
      halo.fill(0, k, k + 4);
    }
    near.clear();
    own.clear();
  }

  /**
   * Letras de luz a partir de `(x, y)`; `side` diz se o texto começa ali (0), se centra (0.5) ou se termina (1). `shown` é o quanto já
   * acendeu, da esquerda para a direita, e `beat`, o clarão.
   */
  words(text: string, x: number, y: number, side: number, beat: number, alpha: number, shown = 1): void {
    const letters = [...text.toUpperCase()].map((ch) => DOTS[ch] ?? DOTS[' ']!), wide = letters.reduce((n, l) => n + (l[0]!.length + 1) * 2, -2);
    let at = Math.round(x - wide * side), done = 0;
    for (const l of letters) {
      l.forEach((row, j) => [...row].forEach((dot, i) => {
        if (dot !== '#') return;
        for (let s = 0; s < 2; s++) {
          const k = (done + i * 2 + s) / wide, late = clamp((shown * 1.25 - k) * 5 - wild(at + i, j) * 0.6), hot = Math.max(beat, late * (1 - late) * 4);
          if (late > 0) this.put(at + i * 2 + s, y + j, '8', mix(mix(MOONLIGHT, PALE, 0.35 + 0.35 * (1 - j / 4)), PALE, hot), alpha * late, (0.22 + 0.7 * hot) * alpha * late, GLOW, mix(rgb('#1b2c6e'), rgb('#6f92f0'), hot));
        }
      }));
      at += (l[0]!.length + 1) * 2;
      done += (l[0]!.length + 1) * 2;
    }
  }
}
