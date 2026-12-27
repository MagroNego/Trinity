import outlines from './outlines.json';
import { boundsOf, rasterize, type Contours, type GlyphPlacement } from './rasterize';

/** Só aparecem em contornos e dobras; nenhum material pode usá-los como volume. */
export const CONTOUR_ONLY = '/\\|-()';
/** Repertório completo dos contornos. O "_" completa as linhas horizontais baixas. */
export const CONTOUR_GLYPHS = CONTOUR_ONLY + '_';

/** Índice 0 é sempre o espaço (célula vazia). Os demais seguem a ordem ASCII. */
export const CHARSET: readonly string[] = [
  ' ',
  ...Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)),
];
export const EMPTY_GLYPH = 0;
export const glyphIndex = (ch: string): number => CHARSET.indexOf(ch);

export type FontWeight = 'medium' | 'heavy';

export interface AtlasOptions {
  /** Célula em pixels de tela. */
  cellWidth: number;
  cellHeight: number;
  /** Amostras da cena por célula; a descrição de cada glifo usa a mesma grade. */
  samplesX: number;
  samplesY: number;
  weight?: FontWeight;
}

export interface ContourTemplate {
  glyph: number;
  /** Custo extra por o traço estar deslocado em relação ao desenho original do glifo. */
  penalty: number;
  /** Vetor de média zero e norma 1. */
  shape: Float32Array;
}

/** Altura das maiúsculas dentro da célula. Acima de ~0,9 as linhas de texto se encostam. */
const CAP_FILL = 0.84;
/**
 * Deslocamentos testados para cada traço, em fração da célula. Uma aresta quase nunca passa
 * pelo centro da célula; sem isso, uma vertical encostada à esquerda viraria "(".
 */
const WIDE = [-0.4, -0.2, 0, 0.2, 0.4], NARROW = [-0.25, 0, 0.25], NONE = [0];
const CONTOUR_SHIFTS: Record<string, { x: number[]; y: number[]; bias: number }> = {
  '|': { x: WIDE, y: NONE, bias: 0 },
  '-': { x: NONE, y: WIDE, bias: 0 },
  '_': { x: NONE, y: [0, 0.12], bias: 0 },
  '/': { x: NARROW, y: NARROW, bias: 0 },
  '\\': { x: NARROW, y: NARROW, bias: 0 },
  // Curvas só ganham quando a borda é mesmo curva.
  '(': { x: NARROW, y: NONE, bias: 0.07 },
  ')': { x: NARROW, y: NONE, bias: 0.07 },
};
const SHIFT_PENALTY = 0.2;

export class GlyphAtlas {
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly samplesX: number;
  readonly samplesY: number;
  readonly sampleCount: number;
  readonly count = CHARSET.length;
  /** Cobertura 0..255 de cada glifo, um atrás do outro; linha 0 embaixo. */
  readonly bitmaps: Uint8Array;
  /** Fração média de tinta de cada glifo, 0..1. */
  readonly density: Float32Array;
  /** Forma de cada glifo na grade de amostras: média zero e norma 1. */
  readonly shapes: Float32Array;
  readonly contourTemplates: readonly ContourTemplate[];

  private static readonly made = new Map<string, GlyphAtlas>();
  /** O mesmo atlas para as mesmas medidas. Desenhar as letras leva dezenas de milissegundos, e elas não mudam: quem troca de célula no meio do jogo não pode pagar isso de novo. */
  static of(options: AtlasOptions): GlyphAtlas {
    const { cellWidth, cellHeight, samplesX, samplesY, weight = 'medium' } = options, key = [cellWidth, cellHeight, samplesX, samplesY, weight].join();
    let a = GlyphAtlas.made.get(key);
    if (!a) GlyphAtlas.made.set(key, (a = new GlyphAtlas({ cellWidth, cellHeight, samplesX, samplesY, weight })));
    return a;
  }

  constructor(options: AtlasOptions) {
    const { cellWidth: w, cellHeight: h, samplesX: sx, samplesY: sy } = options;
    if (![w, h, sx, sy].every((v) => Number.isInteger(v) && v > 0)) {
      throw new RangeError(`GlyphAtlas: célula e amostras devem ser inteiros positivos (${w}x${h}, ${sx}x${sy})`);
    }
    this.cellWidth = w;
    this.cellHeight = h;
    this.samplesX = sx;
    this.samplesY = sy;
    this.sampleCount = sx * sy;
    this.bitmaps = new Uint8Array(this.count * w * h);
    this.density = new Float32Array(this.count);
    this.shapes = new Float32Array(this.count * this.sampleCount);

    const table = outlines.weights[options.weight ?? 'medium'] as Record<string, Contours>;
    const templates: ContourTemplate[] = [];
    for (let g = 1; g < this.count; g++) {
      const ch = CHARSET[g]!;
      const contours = table[ch]!;
      const placement = placeGlyph(ch, contours, w, h);
      const coverage = rasterize(contours, placement, w, h);
      for (let i = 0; i < coverage.length; i++) this.bitmaps[g * w * h + i] = Math.round(coverage[i]! * 255);
      this.density[g] = mean(coverage);
      // A forma é medida direto na grade de amostras, não a partir do bitmap.
      const shape = rasterize(contours, scalePlacement(placement, sx / w, sy / h), sx, sy);
      this.shapes.set(normalizeShape(shape), g * this.sampleCount);

      if (!CONTOUR_GLYPHS.includes(ch)) continue;
      const shifts = CONTOUR_SHIFTS[ch]!;
      for (const dx of shifts.x) for (const dy of shifts.y) {
        const moved = { ...placement, x: placement.x + dx * w, y: placement.y + dy * h };
        const s = rasterize(contours, scalePlacement(moved, sx / w, sy / h), sx, sy);
        templates.push({
          glyph: g,
          penalty: shifts.bias + SHIFT_PENALTY * Math.hypot(dx, dy),
          shape: normalizeShape(blur(s, sx, sy)),
        });
      }
    }
    this.contourTemplates = templates;
  }

  bitmapOf(glyph: number): Uint8Array {
    const size = this.cellWidth * this.cellHeight;
    return this.bitmaps.subarray(glyph * size, (glyph + 1) * size);
  }

  shapeOf(glyph: number): Float32Array {
    return this.shapes.subarray(glyph * this.sampleCount, (glyph + 1) * this.sampleCount);
  }
}

/**
 * Encaixa o glifo na célula. Letras mantêm a proporção vertical entre si; os traços de
 * contorno são esticados até as bordas, para que células vizinhas formem linha contínua.
 */
function placeGlyph(ch: string, contours: Contours, w: number, h: number): GlyphPlacement {
  const b = boundsOf(contours);
  const bw = b.maxX - b.minX, bh = b.maxY - b.minY;
  if (CONTOUR_GLYPHS.includes(ch)) {
    const spanX = ch === '/' || ch === '\\' || ch === '-' || ch === '_';
    const spanY = ch !== '-' && ch !== '_';
    const text = (CAP_FILL * h) / outlines.capHeight;
    let scaleX = spanX ? w / bw : w / outlines.advance;
    let scaleY = spanY ? h / bh : text;
    // Traços retos ocupam pixels inteiros; sem isso viram duas colunas cinza.
    if (ch === '|') scaleX = Math.max(1, Math.round(bw * scaleX)) / bw;
    if (!spanY) scaleY = Math.max(1, Math.round(bh * scaleY)) / bh;
    const centerX = ch === '|' ? Math.floor((w - bw * scaleX) / 2) - b.minX * scaleX : 0;
    const centerY = Math.floor((h - bh * scaleY) / 2) - b.minY * scaleY;
    return {
      scaleX, scaleY,
      x: spanX ? -b.minX * scaleX : centerX,
      y: spanY || ch === '_' ? -b.minY * scaleY : centerY,
    };
  }
  const scaleX = w / outlines.advance;
  let scaleY = (CAP_FILL * h) / outlines.capHeight;
  const maxInk = h - 1;
  if (bh * scaleY > maxInk) scaleY = maxInk / bh;
  let y = ((1 - CAP_FILL) * h) / 2;
  y -= Math.min(0, b.minY * scaleY + y);
  y -= Math.max(0, b.maxY * scaleY + y - h);
  return { scaleX, scaleY, x: 0, y };
}

function scalePlacement(p: GlyphPlacement, kx: number, ky: number): GlyphPlacement {
  return { scaleX: p.scaleX * kx, scaleY: p.scaleY * ky, x: p.x * kx, y: p.y * ky };
}

function mean(v: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i]!;
  return s / v.length;
}

/** Média zero e norma 1: o produto escalar entre dois vetores vira correlação (-1..1). */
export function normalizeShape(v: ArrayLike<number>): Float32Array {
  const m = mean(v);
  const out = Float32Array.from(v, (x) => x - m);
  const norm = Math.hypot(...out);
  if (norm < 1e-6) return out.fill(0);
  return out.map((x) => x / norm);
}

/** Desfoque 3x3: dá tolerância de uma amostra na posição do traço. */
function blur(v: Float32Array, w: number, h: number): Float32Array {
  const k = [1, 2, 1];
  const out = new Float32Array(v.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = x + i, yy = y + j;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      s += v[yy * w + xx]! * k[i + 1]! * k[j + 1]!;
    }
    out[y * w + x] = s / 16;
  }
  return out;
}
