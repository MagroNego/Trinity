/** A folha de células da interface: a mesma grade e os mesmos glifos da cena, desenhados numa tela 2D própria. Só redesenha a célula que mudou. */
import { CHARSET, type GlyphAtlas } from '../../engine/atlas/glyph-atlas';

const CODE = new Uint8Array(128);
CHARSET.forEach((c, i) => { CODE[c.charCodeAt(0)] = i; });
export const glyph = (ch: string): number => CODE[ch.charCodeAt(0) & 127]!;
const byte = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : (v * 255) | 0);

/** Cor em 0..1. */
export type Rgb = readonly [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Rgb;
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => { const t = k < 0 ? 0 : k > 1 ? 1 : k; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Acaso que se repete: o mesmo lugar dá sempre o mesmo número, de 0 a 1. */
export const wild = (x: number, y = 0, k = 0): number => { const s = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
/** Ruído macio, de 0 a 1, em unidades de célula. */
export function noise(x: number, y: number, k = 0): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = wild(i, j, k), q = wild(i + 1, j, k), r = wild(i, j + 1, k), s = wild(i + 1, j + 1, k);
  return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b;
}
/** Do ralo ao cheio, como a cena faz com os volumes. */
const RAMP = ' .:+*xo%8@';
export const ramp = (v: number, r = 0.5): string => RAMP[Math.round(clamp(v + (r - 0.5) * 0.12) * (RAMP.length - 1))]!;

export class Cells {
  readonly canvas = document.createElement('canvas');
  w = 1;
  h = 1;
  cols = 0;
  rows = 0;
  private readonly ctx = this.canvas.getContext('2d')!;
  private image!: ImageData;
  private bits!: Uint8Array;
  /** Glifo e quatro cores por célula, agora e no que já está na tela. */
  private next = new Uint32Array(0);
  private shown = new Uint32Array(0);

  constructor(atlas: Pick<GlyphAtlas, 'cellWidth' | 'cellHeight' | 'bitmaps'>, className: string) {
    this.use(atlas);
    this.canvas.className = className;
  }
  /** Troca o tamanho da célula. Pede um `resize` em seguida. */
  use(atlas: Pick<GlyphAtlas, 'cellWidth' | 'cellHeight' | 'bitmaps'>): void {
    this.w = atlas.cellWidth;
    this.h = atlas.cellHeight;
    this.bits = atlas.bitmaps;
  }

  /** Tamanho em pixels de tela. */
  resize(width: number, height: number, ratio: number): void {
    const { canvas, w, h } = this;
    this.cols = Math.ceil(width / w);
    this.rows = Math.ceil(height / h);
    canvas.width = this.cols * w;
    canvas.height = this.rows * h;
    canvas.style.width = `${canvas.width / ratio}px`;
    canvas.style.height = `${canvas.height / ratio}px`;
    this.image = this.ctx.createImageData(canvas.width, canvas.height);
    this.next = new Uint32Array(this.cols * this.rows * 3);
    this.shown = new Uint32Array(this.next.length);
  }
  clear(): void { this.next.fill(0); }

  /** Tom do fundo da célula. */
  tone(x: number, y: number, c: Rgb, a: number): void {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    this.next[(y * this.cols + x) * 3 + 2] = ((byte(c[0]) << 24) | (byte(c[1]) << 16) | (byte(c[2]) << 8) | byte(a)) >>> 0;
  }
  /** Caractere da célula, por cima do tom que já estiver lá. */
  ink(x: number, y: number, ch: string | number, c: Rgb, a = 1): void {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    const i = (y * this.cols + x) * 3;
    this.next[i] = typeof ch === 'number' ? ch : glyph(ch);
    this.next[i + 1] = ((byte(c[0]) << 24) | (byte(c[1]) << 16) | (byte(c[2]) << 8) | byte(a)) >>> 0;
  }

  /** Leva à tela o que mudou desde a última vez, em faixas: duas mudanças em cantos opostos não custam a tela inteira. */
  flush(): void {
    const { cols, rows, w, h, next, shown, bits, image } = this, { data, width } = image;
    let x0 = cols, x1 = -1, y0 = rows, y1 = -1;
    const push = () => { if (x1 >= 0) this.ctx.putImageData(image, 0, 0, x0 * w, y0 * h, (x1 - x0 + 1) * w, (y1 - y0 + 1) * h); x0 = cols; x1 = -1; y0 = rows; y1 = -1; };
    for (let y = 0, i = 0; y < rows; y++) { if (y > y1 + 1) push(); for (let x = 0; x < cols; x++, i += 3) {
      const g = next[i]!, ink = next[i + 1]!, tone = next[i + 2]!;
      if (g === shown[i] && ink === shown[i + 1] && tone === shown[i + 2]) continue;
      shown[i] = g; shown[i + 1] = ink; shown[i + 2] = tone;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const ir = ink >>> 24, ig = (ink >>> 16) & 255, ib = (ink >>> 8) & 255, ia = (ink & 255) / 65025, tr = tone >>> 24, tg = (tone >>> 16) & 255, tb = (tone >>> 8) & 255, ta = (tone & 255) / 255, base = g * w * h;
      for (let v = 0; v < h; v++) {
        // A linha 0 do atlas é a de baixo.
        let s = base + (h - 1 - v) * w, d = ((y * h + v) * width + x * w) * 4;
        for (let u = 0; u < w; u++, s++, d += 4) {
          const c = bits[s]! * ia, under = ta * (1 - c), a = c + under;
          if (a <= 0) { data[d + 3] = 0; continue; }
          data[d] = (ir * c + tr * under) / a;
          data[d + 1] = (ig * c + tg * under) / a;
          data[d + 2] = (ib * c + tb * under) / a;
          data[d + 3] = a * 255;
        }
      }
    } }
    push();
  }
}

/** Um desenho passado para células: cada uma guarda o glifo de forma mais parecida e o quanto está cheia. */
export interface Engraving { cols: number; rows: number; glyphs: Uint8Array; cover: Float32Array }
const BODY = '8@%&#0$', EDGES = "/\\|-_()<>LJ7TYVvAF[]{}rj'`.,:;i!".split('');

/** Só traço na beira e um caractere no cheio, como nos objetos da cena. */
const PLAIN = '/\\|-_()'.split('');
/** `draw` recebe um contexto em pixels de tela, do tamanho da área pedida. `plain` usa só traço na beira e `8` no cheio. */
export function engrave(atlas: GlyphAtlas, cols: number, rows: number, draw: (g: CanvasRenderingContext2D, width: number, height: number) => void, plain = false): Engraving {
  const { samplesX: sx, samplesY: sy, sampleCount, shapes, cellWidth: w, cellHeight: h } = atlas, sheet = document.createElement('canvas'), over = 2;
  sheet.width = cols * sx * over;
  sheet.height = rows * sy * over;
  const g = sheet.getContext('2d', { willReadFrequently: true })!;
  g.scale(sheet.width / (cols * w), sheet.height / (rows * h));
  g.fillStyle = g.strokeStyle = '#fff';
  draw(g, cols * w, rows * h);
  const { data } = g.getImageData(0, 0, sheet.width, sheet.height), glyphs = new Uint8Array(cols * rows), cover = new Float32Array(cols * rows), v = new Float32Array(sampleCount), edges = (plain ? PLAIN : EDGES).map(glyph);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let sum = 0;
    // A forma do atlas começa pela linha de baixo.
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      let a = 0;
      for (let q = 0; q < over; q++) for (let p = 0; p < over; p++) a += data[(((y * sy + (sy - 1 - j)) * over + q) * sheet.width + (x * sx + i) * over + p) * 4 + 3]!;
      sum += v[j * sx + i] = a / (255 * over * over);
    }
    const c = sum / sampleCount, at = y * cols + x;
    if (c < 0.05) continue;
    cover[at] = c;
    if (plain && c > 0.66) { glyphs[at] = glyph('8'); continue; }
    if (c > 0.8) { glyphs[at] = glyph(BODY[Math.floor(wild(x, y) * BODY.length)]!); continue; }
    let best = -Infinity;
    for (const e of edges) { let dot = 0; for (let k = 0; k < sampleCount; k++) dot += (v[k]! - c) * shapes[e * sampleCount + k]!; if (dot > best) { best = dot; glyphs[at] = e; } }
  }
  return { cols, rows, glyphs, cover };
}
export const NIGHT = rgb('#060915'), DEEP = rgb('#0d1535'), PALE = rgb('#eef3ff'), MOONLIGHT = rgb('#7ea6ff'), BLOOD = rgb('#e8324a'), GOLD = rgb('#e8c874'), ICE = rgb('#8fdcff');
