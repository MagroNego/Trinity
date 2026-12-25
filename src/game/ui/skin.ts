/** As três folhas de células da interface e o que todas as telas usam: medidas, letras gravadas e a cara do lugar atual. */
import type { AsciiEngine } from '../../engine';
import { Cells, type Engraving, engrave } from './cells';
import { type Look, LOOKS } from './paint';

export const FACE = '"Pirata One"';

export class Skin {
  /** Atrás dos textos, na grade do cenário. */
  readonly veil: Cells;
  /** Atrás dos textos, na grade dos personagens. */
  readonly fine: Cells;
  /** Por cima de tudo: só a cortina. */
  readonly top: Cells;
  look: Look = LOOKS.vila;
  /** Pixels de tela por `rem`: as medidas da folha seguem as da página. */
  u = 16;
  width = 0;
  height = 0;
  time = 0;
  private readonly cut = new Map<string, Engraving>();

  constructor(private readonly engine: AsciiEngine, readonly root: HTMLElement) {
    const { scenery, character } = engine.layers;
    this.veil = new Cells(scenery.atlas, 'folha');
    this.fine = new Cells(character.atlas, 'folha');
    this.top = new Cells(scenery.atlas, 'folha cortina');
    root.append(this.veil.canvas, this.fine.canvas, this.top.canvas);
    this.resize();
  }
  resize(): void {
    const r = devicePixelRatio || 1;
    this.width = Math.round(innerWidth * r);
    this.height = Math.round(innerHeight * r);
    // A mesma conta do tamanho da letra em `ui.css`.
    this.u = Math.min(this.height * 0.014815, this.width * 0.008333);
    for (const c of [this.veil, this.fine, this.top]) c.resize(this.width, this.height, r);
    this.cut.clear();
  }
  /** Onde um elemento da página está, em pixels de tela. */
  box(e: Element): DOMRect { const b = e.getBoundingClientRect(), r = devicePixelRatio || 1; return new DOMRect(b.x * r, b.y * r, b.width * r, b.height * r); }

  /** Um desenho qualquer gravado em células, só com traço e `8`, guardado pelo nome até a tela mudar de tamanho. Medidas em `rem`. */
  shape(key: string, width: number, height: number, draw: (g: CanvasRenderingContext2D, width: number, height: number) => void): Engraving {
    let e = this.cut.get(key);
    if (!e) { const { character: { atlas } } = this.engine.layers; this.cut.set(key, (e = engrave(atlas, Math.ceil((width * this.u) / atlas.cellWidth), Math.ceil((height * this.u) / atlas.cellHeight), draw, true))); }
    return e;
  }

  /** Um texto em letra gótica, gravado em células. `size` em `rem`. */
  text(text: string, size: number): Engraving {
    const key = `${text}|${size}`;
    let e = this.cut.get(key);
    if (!e) {
      const px = size * this.u, { character: { atlas } } = this.engine.layers, probe = document.createElement('canvas').getContext('2d')!;
      probe.font = `${px}px ${FACE}`;
      const wide = probe.measureText(text).width + px * 0.16;
      this.cut.set(key, (e = engrave(atlas, Math.ceil(wide / atlas.cellWidth), Math.ceil((px * 1.12) / atlas.cellHeight), (g) => { g.font = `${px}px ${FACE}`; g.textBaseline = 'alphabetic'; g.fillText(text, px * 0.06, px * 0.86); })));
    }
    return e;
  }
}
