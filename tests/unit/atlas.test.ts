import { describe, expect, it } from 'vitest';
import { CHARSET, CONTOUR_GLYPHS, GlyphAtlas, glyphIndex } from '../../src/engine/atlas/glyph-atlas';
import { rasterize } from '../../src/engine/atlas/rasterize';

const SIZES = [[10, 16], [12, 20], [16, 26], [5, 8], [6, 10], [8, 13]] as const;
const make = (w: number, h: number, weight: 'medium' | 'heavy' = 'medium') =>
  new GlyphAtlas({ cellWidth: w, cellHeight: h, samplesX: 5, samplesY: 8, weight });

describe('rasterizador', () => {
  it('mede a área exata de um retângulo, inclusive em bordas fracionárias', () => {
    const square = [[0, 0, 0, 1, 1, 1, 1, 0]];
    const c = rasterize(square, { scaleX: 2.5, scaleY: 3, x: 0.5, y: 1 }, 4, 5);
    expect(c.reduce((a, b) => a + b, 0)).toBeCloseTo(7.5, 5);
    expect(c[1 * 4 + 0]).toBeCloseTo(0.5, 5); // meia coluna coberta
    expect(c[1 * 4 + 1]).toBeCloseTo(1, 5);
    expect(c[0]).toBe(0); // linha 0 é a de baixo, fora do retângulo
  });
  it('respeita furos (contorno interno no sentido contrário)', () => {
    const ring = [[0, 0, 0, 4, 4, 4, 4, 0], [1, 1, 3, 1, 3, 3, 1, 3]];
    const c = rasterize(ring, { scaleX: 1, scaleY: 1, x: 0, y: 0 }, 4, 4);
    expect(c.reduce((a, b) => a + b, 0)).toBeCloseTo(12, 5);
    expect(c[1 * 4 + 1]).toBeCloseTo(0, 5);
  });
});

describe('atlas de glifos', () => {
  it('cobre o ASCII imprimível, com o espaço vazio no índice 0', () => {
    const a = make(12, 20);
    expect(a.count).toBe(95);
    expect(CHARSET[0]).toBe(' ');
    expect(Math.max(...a.bitmapOf(0))).toBe(0);
  });

  it.each(SIZES)('em %ix%i todo glifo tem tinta e nenhum é igual a outro', (w, h) => {
    const a = make(w, h, w < 10 ? 'heavy' : 'medium');
    const seen = new Map<string, string>();
    for (let g = 1; g < a.count; g++) {
      expect(a.density[g], CHARSET[g]).toBeGreaterThan(0);
      const id = Buffer.from(a.bitmapOf(g)).toString('base64');
      expect(seen.get(id), `${CHARSET[g]} igual a ${seen.get(id)}`).toBeUndefined();
      seen.set(id, CHARSET[g]!);
    }
  });

  it('é determinístico', () => {
    expect(Buffer.compare(make(12, 20).bitmaps, make(12, 20).bitmaps)).toBe(0);
  });

  it('ordena a densidade como se espera de um texto', () => {
    const d = (c: string) => make(12, 20).density[glyphIndex(c)]!;
    expect(d('@')).toBeGreaterThan(d('0'));
    expect(d('0')).toBeGreaterThan(d('o'));
    expect(d('o')).toBeGreaterThan(d(':'));
    expect(d(':')).toBeGreaterThan(d('.'));
  });

  it('guarda formas com média zero e norma 1', () => {
    const a = make(10, 16);
    for (let g = 1; g < a.count; g++) {
      const s = a.shapeOf(g);
      expect(s.reduce((x, y) => x + y, 0)).toBeCloseTo(0, 4);
      expect(Math.hypot(...s)).toBeCloseTo(1, 4);
    }
  });

  it.each(SIZES)('em %ix%i os traços vão de borda a borda, para emendar com a célula vizinha', (w, h) => {
    const a = make(w, h);
    const ink = (c: string, x: number, y: number) => a.bitmapOf(glyphIndex(c))[y * w + x]!;
    const row = (c: string, y: number) => Array.from({ length: w }, (_, x) => ink(c, x, y));
    const col = (c: string, x: number) => Array.from({ length: h }, (_, y) => ink(c, x, y));
    expect(Math.min(...Array.from({ length: h }, (_, y) => Math.max(...row('|', y))))).toBe(255);
    expect(Math.min(...Array.from({ length: w }, (_, x) => Math.max(...col('-', x))))).toBeGreaterThan(200);
    expect(ink('/', 0, 0)).toBeGreaterThan(0);
    expect(ink('/', w - 1, h - 1)).toBeGreaterThan(0);
    expect(ink('\\', w - 1, 0)).toBeGreaterThan(0);
    expect(ink('\\', 0, h - 1)).toBeGreaterThan(0);
  });

  it('só cria moldes de contorno para os traços permitidos', () => {
    const used = new Set(make(10, 16).contourTemplates.map((t) => CHARSET[t.glyph]));
    expect([...used].sort()).toEqual([...CONTOUR_GLYPHS].sort());
  });

  it('recusa célula fracionária', () => {
    expect(() => make(10.5, 16)).toThrow(RangeError);
  });
});
