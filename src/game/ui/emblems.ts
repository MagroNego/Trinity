/**
 * Os dois sinais das missões, sempre os mesmos onde quer que apareçam: a lanterna é a campanha, a carta com lacre é o pedido de alguém. Na tela do jogo eles são
 * feitos de letras, como as skills; no diário, riscados à pena.
 */
import { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { Cells } from './cells';
import { cut, stamp } from './signs';

/** `entrega`: quem pediu está à espera do que ele já tem na mão. `cedo`: há um pedido, mas falta nível. */
export type Emblem = 'campanha' | 'pedido' | 'entrega' | 'cedo';
type Pen = CanvasRenderingContext2D;
const fill = (g: Pen, path: string, ink: string | CanvasGradient) => { g.fillStyle = ink; g.fill(new Path2D(path)); };
const line = (g: Pen, path: string, ink: string, wide: number) => { g.strokeStyle = ink; g.lineWidth = wide; g.stroke(new Path2D(path)); };
const shade = (g: Pen, ...stops: readonly string[]) => { const f = g.createLinearGradient(3, 2, 20, 23); stops.forEach((s, i) => f.addColorStop(i / (stops.length - 1), s)); return f; };
const letter = (paper: readonly string[], fold: string, seal: string) => (g: Pen) => {
  fill(g, 'M1.500 5h21v14.500h-21z', shade(g, ...paper));
  line(g, 'M2 5.800L12 13.600L22 5.800', fold, 1.700);
  g.fillStyle = seal; g.beginPath(); g.arc(12, 13.800, 3.500, 0, 7); g.fill();
};
/** Num quadro de 24 por 24. */
export const EMBLEMS: Readonly<Record<Emblem, (g: Pen) => void>> = {
  campanha(g) {
    line(g, 'M8.500 5.500C8.500 .2 15.500 .2 15.500 5.500', '#e6b877', 1.500);
    fill(g, 'M6.500 8.500L9 5h6l2.500 3.500zM6 20h12v2.800H6z', shade(g, '#ffe0a8', '#c48a44'));
    fill(g, 'M7 9.300h10l-1 10H8z', '#1c3a9c');
    fill(g, 'M12 9.400c.6 3 3.700 3.800 3.700 6.700a3.700 3.200 0 0 1-7.400 0c0-2.600 2.800-3.500 3.700-6.700z', '#7fb0ff');
    fill(g, 'M12 13c.3 1.500 1.800 2 1.800 3.700a1.800 1.700 0 0 1-3.600 0C10.200 15.200 11.600 14.500 12 13z', '#ffffff');
    line(g, 'M6.800 9.300v10.500M17.200 9.300v10.500', '#e6b877', 1.300);
  },
  pedido: letter(['#fff1cf', '#e6c98e'], '#8a6334', '#d8423c'),
  entrega(g) { letter(['#fff1cf', '#e6c98e'], '#8a6334', '#e6b877')(g); g.globalCompositeOperation = 'destination-out'; line(g, 'M12.500 15.500L16.500 20L23.500 9', '#000', 6); g.globalCompositeOperation = 'source-over'; line(g, 'M12.500 15.500L16.500 20L23.500 9', '#8df0a0', 3); },
  cedo: letter(['#7d86a4', '#58607e'], '#333a56', '#464e6c'),
};

/** Célula em `rem`: a mesma dos desenhos da bolsa. */
const CELL = { w: 0.19, h: 0.29 };
/** Os sinais prontos, como imagem: o mesmo pode aparecer em cima de várias pessoas. */
export class Emblems {
  private atlas: GlyphAtlas | null = null;
  private u = 0;
  private readonly made = new Map<string, string>();
  /** `side`, em `rem`. */
  of(id: Emblem, side: number): string {
    const ratio = devicePixelRatio || 1, u = parseFloat(getComputedStyle(document.documentElement).fontSize) * ratio;
    if (u !== this.u || !this.atlas) { this.u = u; this.made.clear(); this.atlas = new GlyphAtlas({ cellWidth: Math.max(3, Math.round(CELL.w * u)), cellHeight: Math.max(4, Math.round(CELL.h * u)), samplesX: 4, samplesY: 6, weight: 'heavy' }); }
    const key = `${id} ${side}`, known = this.made.get(key);
    if (known) return known;
    const { cellWidth, cellHeight } = this.atlas, cols = Math.round((side * u) / cellWidth), rows = Math.round((side * u) / cellHeight), cells = new Cells(this.atlas, 'sinal');
    cells.resize(cols * cellWidth, rows * cellHeight, ratio);
    stamp(cells, cut(this.atlas, cols, rows, [24, 24], EMBLEMS[id]), 0, 0, { night: 0 });
    cells.flush();
    const url = cells.canvas.toDataURL();
    this.made.set(key, url);
    return url;
  }
}
/** Os mesmos dois, riscados à pena na margem do diário. */
export const INKED: Readonly<Record<'campanha' | 'pedido', string>> = {
  campanha: '<svg class="tipo campanha" viewBox="0 0 24 24"><path d="M8.500 6C8.500 .8 15.500 .8 15.500 6M6.500 9L9 6h6l2.500 3M7 9.300l.6 10.200h8.800L17 9.300zM5.800 19.600h12.400v2.800H5.800z"/><path class="cheio" d="M12 10.800c.5 2.400 2.800 3 2.800 5.200a2.800 2.600 0 0 1-5.600 0c0-2 2.200-2.800 2.800-5.200z"/></svg>',
  pedido: '<svg class="tipo pedido" viewBox="0 0 24 24"><path d="M2 5.400h20v14H2zM2.300 5.800L12 13.400l9.700-7.600"/><circle class="cheio" cx="12" cy="13.800" r="2.700"/></svg>',
};
