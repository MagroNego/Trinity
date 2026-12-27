/**
 * A folha do painel da luta: só caracteres, na grade dos personagens, com o brilho espalhado de célula em célula. Aqui moram os sinais dos
 * poderes e as letras de luz dos avisos; a barra, a chama e a lança dela são desenhadas em `paint.ts`.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { Cells, clamp, type Engraving, engrave, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb, smooth, wild } from './cells';
import type { Skin } from './skin';

/** Célula em `rem`: 6 x 10 pixels em 1080p, e cresce com a tela, para o desenho ter sempre o mesmo tamanho aparente. */
const CELL = { w: 0.375, h: 0.625 };
/**
 * Os poderes, em traços de 24 x 24 que viram células. Partes separadas por `+`; as que começam com `!` são cheias, e as que começam com `~`
 * são cheias com o miolo vazado.
 */
export const ICONS = {
  investida: 'M3 4l7 8-7 8+M12 4l7 8-7 8',
  encalco: 'M1.5 12h11M8 7l5 5-5 5+!M14 1.5c10 3 11 17 1 21c4-7 4-14-1-21z',
  colheita: 'M12 2.5a9.5 9.5 0 1 1-9 6.5+M12 8a4.4 4.4 0 1 1-4.2 3',
  condensacao: '!M12 7.4a4.6 4.6 0 1 0 .1 0z+M12 1v2.6M12 20.4V23M1 12h2.6M20.4 12H23M4.2 4.2l1.9 1.9M17.9 17.9l1.9 1.9M19.8 4.2l-1.9 1.9M6.1 17.9l-1.9 1.9',
  chute: '!M5 1.5h7v11l8.5 3.2c2.6 1.2 2.6 6.3 0 6.8H5z',
  marca: 'M12 4a8 8 0 1 0 .1 0z+!M12 9.4a2.7 2.7 0 1 0 .1 0z+M12 .8V5M12 19v4.2M.8 12H5M19 12h4.2',
  caca: '!M8 1c13 2 15 17 2 22c6-7 5-15-2-22z+M3.5 5v14',
  vazante: 'M2.500 15.500c.5-6 18.500-6 19 0+M21.500 15.500c-.6 5.500-13 6.500-18 1.500+!M1 11.500c.4 5.500 3.500 8.500 9 9.500c-6.500 1.500-11.500-3.500-9-9.500z+M12 1.500v7M9 5.500l3 3.500 3-3.500',
  preamar: 'M12 22.5V4M6.5 9.5L12 3l5.5 6.5+M2.5 22c2.6-1.4 3.6-4.6 3.8-8+M21.5 22c-2.6-1.4-3.6-4.6-3.8-8',
  frasco: 'M8.6 1.8h6.8M10 2v6.4L4.8 18.6a2.6 2.6 0 0 0 2.4 3.6h9.6a2.6 2.6 0 0 0 2.4-3.6L14 8.400V2+!M7.4 15.200h9.2l1.700 3.600c.4 1-.2 1.800-1.200 1.800H6.900c-1 0-1.600-.8-1.200-1.800z',
  // O que está nas teclas rápidas: um frasco redondo, e uma tigela que solta vapor.
  pocao: 'M9.5 1.8h5M10.400 2v5.600a7.200 7.200 0 1 0 3.200 0V2+!M5.300 15h13.400a6.700 6.700 0 0 1-13.400 0z',
  comida: '!M2.500 12.500h19c0 5.200-4.200 9-9.500 9s-9.500-3.800-9.500-9z+M7.500 2.500c-1.600 2.200 1.600 3.600 0 6.500M12 1.500c-1.600 2.400 1.600 4 0 7M16.500 2.500c-1.600 2.200 1.600 3.600 0 6.500',
} as const;
export type Sign = keyof typeof ICONS;
export type Power = Exclude<Sign, 'pocao' | 'comida'>;
export const POWERS = (Object.keys(ICONS) as Sign[]).filter((k): k is Power => k !== 'pocao' && k !== 'comida');
/** As duas teclas rápidas ficam depois da última skill, uma em cima da outra. */
export const QUICK_SEATS = [{ at: 6.25, above: true }, { at: 6.25, above: false }] as const;
/** Em `rem`: onde começa a fila de sinais, a distância entre eles e o lado de cada um. */
export const ROW = { x: 15.05, step: 6.4, size: 4.3, up: 15.6 };
/** O lugar de cada sinal na fila. As skills da tecla de combinar ficam em cima da tecla de que são a outra metade, menores. */
export const SEATS: Readonly<Record<Power, { readonly at: number; readonly above?: boolean }>> = {
  // Na ordem em que se emendam: a volta acende da esquerda para a direita.
  investida: { at: 0 }, encalco: { at: 1 }, chute: { at: 2 }, condensacao: { at: 3 }, colheita: { at: 4 }, marca: { at: 5 }, frasco: { at: 5, above: true }, caca: { at: 4, above: true }, preamar: { at: 2, above: true },
  // As duas do mouse, uma em cima da outra.
  vazante: { at: 1, above: true },
};
/** Letras e algarismos em pontos de luz, 5 de altura; cada ponto são duas células, para ficar quadrado. Só o que os avisos usam. */
export const DOTS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(Object.entries({
  0: '### # # # # # # ###', 1: ' #  ##   #   #  ###', 2: '###   # ### #   ###', 3: '###   #  ##   # ###', 4: '# # # # ###   #   #', 5: '### #   ###   # ###', 6: '### #   ### # # ###', 7: '###   #   #  #   # ', 8: '### # # ### # # ###', 9: '### # # ###   # ###',
  A: ' #  # # ### # # # #', B: '##  # # ##  # # ## ', C: ' ## #   #   #    ##', D: '##  # # # # # # ## ', E: '### #   ##  #   ###', G: ' ## #   # # # #  ##', I: '#|#|#|#|#', L: '#   #   #   #   ###', M: '#   #|## ##|# # #|#   #|#   #', N: '#  #|## #|# ##|#  #|#  #', O: '### # # # # # # ###', P: '### # # ### #   #  ', Q: ' ## |#  #|#  #|# # | # #', R: '##  # # ##  # # # #', S: ' ## #    #    # ## ', T: '###  #   #   #   # ', U: '# # # # # # # # ###', V: '# # # # # # # #  # ', X: '# # # #  #  # # # #', ' ': '  |  |  |  |  ',
}).map(([k, v]) => [k, v.includes('|') ? v.split('|') : [0, 4, 8, 12, 16].map((i) => v.slice(i, i + 3))]));

const GLOW = rgb('#4468e0');

export class Plate {
  readonly cells: Cells;
  private atlas: GlyphAtlas;
  /** Luz de cada célula nas vizinhas (três cores) e o quanto ela escurece a cena em volta. */
  private halo = new Float32Array(0);
  private readonly near = new Set<number>();
  private readonly cut = new Map<Sign, Engraving>();

  constructor() {
    this.atlas = Plate.grid(16);
    this.cells = new Cells(this.atlas, 'folha');
  }
  private static grid(u: number): GlyphAtlas { return new GlyphAtlas({ cellWidth: Math.max(4, Math.round(CELL.w * u)), cellHeight: Math.max(7, Math.round(CELL.h * u)), samplesX: 5, samplesY: 8, weight: 'heavy' }); }

  resize({ u, width, height }: Skin): void {
    const atlas = Plate.grid(u);
    if (atlas.cellWidth !== this.atlas.cellWidth || atlas.cellHeight !== this.atlas.cellHeight) { this.atlas = atlas; this.cells.use(atlas); }
    this.cells.resize(width, height, devicePixelRatio || 1);
    this.cut.clear();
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

  /** O sinal de um poder, gravado uma vez por tamanho de tela. */
  icon(id: Sign, side: number): Engraving {
    let e = this.cut.get(id);
    if (!e) {
      const { cellWidth, cellHeight } = this.atlas;
      e = engrave(this.atlas, Math.round(side / cellWidth), Math.round(side / cellHeight), (g, w, h) => {
        g.scale(w / 24, h / 24);
        g.lineWidth = 3;
        g.lineCap = g.lineJoin = 'round';
        for (const p of ICONS[id].split('+')) if (p[0] === '!' || p[0] === '~') g.fill(new Path2D(p.slice(1)), p[0] === '~' ? 'evenodd' : 'nonzero'); else g.stroke(new Path2D(p));
      });
      this.cut.set(id, e);
    }
    return e;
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
