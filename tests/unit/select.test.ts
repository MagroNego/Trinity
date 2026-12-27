import { describe, expect, it } from 'vitest';
import { CHARSET, CONTOUR_GLYPHS, GlyphAtlas, glyphIndex } from '../../src/engine/atlas/glyph-atlas';
import { keyOf as key, MAX_MATERIALS, packId } from '../../src/engine/ascii/ids';
import { MODE } from '../../src/engine/ascii/params';
import { Color } from 'three';
import { MaterialLibrary } from '../../src/engine/materials/library';
import { type CellResult, EMPTY_CELL, type Sample, selectGlyph } from '../select-reference';

const SX = 5, SY = 8;
const atlas = new GlyphAtlas({ cellWidth: 12, cellHeight: 20, samplesX: SX, samplesY: SY });
const lib = new MaterialLibrary();
lib.define('pedra', { glyphs: '8@%&#0S$B9653ZXox=+:;.', color: '#fff', variety: 0.9 });
lib.define('liso', { glyphs: '8@%&#0S$B9653ZXox=+:;.', color: '#fff', variety: 0 });
lib.define('sem-contorno', { glyphs: '@#+.', color: '#fff', contour: 0 });
lib.define('folhagem', { glyphs: '8@%&#0S$B9653ZXox=+:;.', color: '#fff', inner: 0 });

const at = { x: 0, y: 0 };
type Paint = (x: number, y: number) => Partial<Sample> | null;
/** y cresce para cima, como nas texturas. */
const cell = (paint: Paint): (Sample | null)[] => Array.from({ length: SX * SY }, (_, i) => {
  const p = paint(i % SX, Math.floor(i / SX));
  return p && { color: [0.3, 0.3, 0.3], material: 0, object: 1, depth: 10, silhouette: false, crease: false, ...p };
});
const pick = (samples: (Sample | null)[], prev: CellResult = EMPTY_CELL, world = at) => selectGlyph(samples, world, prev, atlas, lib.all);
const char = (r: CellResult) => CHARSET[r.glyph]!;
const grey = (v: number): [number, number, number] => [v, v, v];

describe('contorno: a borda escolhe o traço que tem a mesma forma', () => {
  const line = (on: (x: number, y: number) => boolean) => pick(cell((x, y) => ({ silhouette: on(x, y) })));
  it.each([
    ['|', 'vertical no centro', (x: number) => x === 2],
    ['|', 'vertical na borda esquerda', (x: number) => x === 0],
    ['|', 'vertical na borda direita', (x: number) => x === 4],
    ['-', 'horizontal no meio', (_: number, y: number) => y === 4],
    ['-', 'horizontal no alto', (_: number, y: number) => y === 6],
    ['_', 'horizontal na base', (_: number, y: number) => y === 0],
    ['/', 'diagonal subindo', (x: number, y: number) => x === Math.floor((y * 5) / 8)],
    ['\\', 'diagonal descendo', (x: number, y: number) => x === 4 - Math.floor((y * 5) / 8)],
    ['(', 'arco para a esquerda', (x: number, y: number) => x === [3, 2, 1, 1, 1, 1, 2, 3][y]],
    [')', 'arco para a direita', (x: number, y: number) => x === [1, 2, 3, 3, 3, 3, 2, 1][y]],
  ])('%s para %s', (expected, _name, on) => {
    const r = line(on);
    expect(r.mode).toBe(MODE.contour);
    expect(char(r)).toBe(expected);
  });

  it('borda pequena demais não vira contorno', () => {
    expect(line((x, y) => x === 2 && y < 2).mode).toBe(MODE.volume);
  });
  it('material sem contorno usa volume mesmo com borda', () => {
    expect(pick(cell((x) => ({ silhouette: x === 2, material: 2 }))).mode).toBe(MODE.volume);
  });
  it('a cor e o objeto são de quem está na frente', () => {
    const r = pick(cell((x) => (x <= 2 ? { object: 7, depth: 5, silhouette: x === 2 } : { object: 3, depth: 20 })));
    expect(r.key >> 10).toBe(7);
  });
});

describe('volume', () => {
  const flat = (v: number, material = 1) => pick(cell(() => ({ color: grey(v), material })));
  it('mais luz, mais tinta', () => {
    const d = [0.01, 0.05, 0.15, 0.4, 1].map((v) => atlas.density[flat(v).glyph]!);
    for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1]!);
  });
  it('nunca usa os caracteres de contorno', () => {
    for (let i = 0; i < 200; i++) {
      const r = pick(cell(() => ({ color: grey(i / 200) })), EMPTY_CELL, { x: i, y: i * 3 });
      expect(CONTOUR_GLYPHS).not.toContain(char(r));
    }
  });
  it('a mesma luz varia de glifo pelo mundo, sempre igual no mesmo lugar', () => {
    const seen = new Set<string>();
    for (let x = 0; x < 40; x++) {
      const a = pick(cell(() => ({ color: grey(0.35) })), EMPTY_CELL, { x, y: 5 });
      expect(pick(cell(() => ({ color: grey(0.35) })), EMPTY_CELL, { x, y: 5 })).toEqual(a);
      seen.add(char(a));
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });
  it('com a mesma luz média, a forma decide: luz em cima e luz embaixo dão glifos diferentes', () => {
    const top = pick(cell((_, y) => ({ color: grey(y >= 4 ? 0.8 : 0.01), material: 1 })));
    const bottom = pick(cell((_, y) => ({ color: grey(y < 4 ? 0.8 : 0.01), material: 1 })));
    expect(char(top)).not.toBe(char(bottom));
  });
  it('célula quase vazia fica vazia', () => {
    expect(pick(cell((x, y) => (x === 0 && y < 4 ? {} : null)))).toEqual(EMPTY_CELL);
  });
});

describe('sombra sem letra', () => {
  const l = new MaterialLibrary(), look = { glyphs: ' .:~+*xow#@', color: '#fff', contour: 0 };
  for (const [name, shade] of [['comum', 0], ['some', 1], ['meio', 0.5]] as const) l.define(name, { ...look, shade });
  const at = (material: number, unlit: number, v = 0.3, x = 0) => selectGlyph(cell((cx) => ({ color: grey(v * (0.6 + 0.2 * cx)), material, unlit })), { x, y: 7 }, EMPTY_CELL, atlas, l.all);
  it('sem luz direta a letra afina, mas não some; com ela, o glifo é o de sempre', () => {
    for (let x = 0; x < 60; x++) {
      expect(atlas.density[at(1, 1, 0.3, x).glyph]!).toBeLessThanOrEqual(atlas.density[at(0, 0, 0.3, x).glyph]!);
      expect(char(at(1, 1, 0.8, x))).not.toBe(' ');
      expect(at(1, 1, 0.3, x).mode).toBe(MODE.volume); // a célula continua lá: é nela que fica o tom
      expect(at(1, 0, 0.3, x).glyph).toBe(at(0, 0, 0.3, x).glyph);
    }
  });
  it('a passagem é aos poucos, e quem não pede não muda', () => {
    const mean = (material: number, unlit: number) => { let s = 0; for (let x = 0; x < 60; x++) s += atlas.density[at(material, unlit, 0.3, x).glyph]!; return s / 60; };
    const steps = [0, 0.45, 0.6, 0.75, 1].map((u) => mean(1, u));
    for (let i = 1; i < steps.length; i++) expect(steps[i]!).toBeLessThan(steps[i - 1]!);
    expect(mean(0, 1)).toBe(mean(0, 0));
    expect(mean(2, 1)).toBeGreaterThan(mean(1, 1));
    expect(l.get('comum').shade).toBe(0);
  });
});

describe('estabilidade no tempo', () => {
  const lit = (v: number) => cell(() => ({ color: grey(v), material: 1 }));
  it('mudança pequena mantém o glifo; mudança grande troca', () => {
    const first = pick(lit(0.3));
    let changesWith = 0, changesWithout = 0, prev = first, free = first;
    for (let i = 0; i < 60; i++) {
      const v = 0.3 + 0.02 * Math.sin(i);
      const next = pick(lit(v), prev), raw = pick(lit(v));
      if (next.glyph !== prev.glyph) changesWith++;
      if (raw.glyph !== free.glyph) changesWithout++;
      prev = next; free = raw;
    }
    expect(changesWithout).toBeGreaterThan(0);
    expect(changesWith).toBe(0);
    expect(pick(lit(0.01), first).glyph).not.toBe(first.glyph);
  });
  it('com `hold` menor o glifo solta antes, e água já nasce assim', () => {
    const l = new MaterialLibrary(), glyphs = '8@%&#0S$B9653ZXox=+:;.';
    for (const [name, hold] of [['preso', 1], ['meio', 0.25], ['solto', 0]] as const) l.define(name, { glyphs, color: '#fff', variety: 0, hold });
    // Quanto a luz precisa subir para o glifo trocar.
    const climb = (material: number) => {
      const at = (v: number, prev?: CellResult) => selectGlyph(cell(() => ({ color: grey(v), material })), { x: 0, y: 0 }, prev ?? EMPTY_CELL, atlas, l.all);
      const first = at(0.3);
      for (let v = 0.3; v < 3; v += 0.002) if (at(v, first).glyph !== first.glyph) return v - 0.3;
      return Infinity;
    };
    expect(climb(2)).toBeLessThan(climb(1));
    expect(climb(1)).toBeLessThan(climb(0));
    expect(l.get('preso').hold).toBe(1);
    expect(l.define('agua', { glyphs, color: '#fff', water: {} }).hold).toBeLessThan(0.5);
    expect(l.define('pedra', { glyphs, color: '#fff' }).hold).toBe(1);
    expect(l.get('pedra').fill).toBe(0); // fundo cheio só para quem pede
  });
  it('o número do material e o do objeto não se misturam, e o material inteiro se lê de volta', () => {
    for (const m of [0, 1, 255, 256, 300, 511, 512, MAX_MATERIALS - 1]) for (const o of [0, 1, 63, 64, 255, 4095, 0x3fff]) {
      const [r, g, b] = packId(m, o);
      for (const v of [r, g, b]) expect(v).toBeLessThan(256);
      expect([r + (g & 3) * 256, (g >> 2) + b * 64]).toEqual([m, o]);
      expect(key(m, o) & (MAX_MATERIALS - 1)).toBe(m);
    }
  });
  it('não herda o glifo de outro objeto', () => {
    const other: CellResult = { glyph: glyphIndex('.'), mode: MODE.volume, key: key(1, 35) };
    expect(pick(lit(0.3), other)).toEqual(pick(lit(0.3)));
  });
  it('contorno não pisca quando a borda oscila entre duas colunas', () => {
    const edge = (col: number) => cell((x) => ({ silhouette: x === col }));
    let prev = pick(edge(2));
    for (let i = 0; i < 10; i++) {
      const next = pick(edge(i % 2 ? 2 : 3), prev);
      expect(next).toEqual(prev);
      prev = next;
    }
  });
});

describe('materiais', () => {
  it.each(['/', '\\', '|', '-', '(', ')'])('recusa %s como glifo de volume', (c) => {
    expect(() => new MaterialLibrary().define('x', { glyphs: `@#${c}`, color: '#fff' })).toThrow(/só pode aparecer em contornos/);
  });
  it('recusa nome repetido, glifo fora do ASCII e conjunto pequeno demais', () => {
    const l = new MaterialLibrary();
    l.define('a', { glyphs: '@#', color: '#fff' });
    expect(() => l.define('a', { glyphs: '@#', color: '#fff' })).toThrow(/já foi definido/);
    expect(() => l.define('b', { glyphs: '@█', color: '#fff' })).toThrow(/fora do ASCII/);
    expect(() => l.define('c', { glyphs: '@', color: '#fff' })).toThrow(/2 a/);
  });
  it('`retune` muda a aparência de quem já está na cena, sem trocar os objetos que o shader lê', () => {
    const l = new MaterialLibrary(), look = { glyphs: '=o8', color: '#ff0000', pattern: { kind: 'cells' as const, size: [1, 1] as [number, number] } }, made = l.define('piso', look), { live, id } = made, color = live.uAlbedo, before = l.version;
    l.retune('piso', { ...look, glyphs: '+x', color: '#0000ff', core: '#ffffff', glow: 1.2, mirror: 0.4, pattern: { kind: 'cells', size: [2, 3], tint: '#00ff00' } });
    expect([l.get('piso'), made.id, made.live, made.live.uAlbedo]).toEqual([made, id, live, color]);
    expect(live.uAlbedo).toBe(color);
    expect((color!.value as Color).getHexString()).toBe('0000ff');
    expect([live.uGlow!.value, live.uTintAmount!.value, (live.uPatternSize!.value as { x: number }).x, made.mirror, made.glyphs.length]).toEqual([1.2, 1, 2, 0.4, 2]);
    expect(l.version).toBeGreaterThan(before);
    // O padrão faz parte do shader, e água é outro shader.
    expect(() => l.retune('piso', { glyphs: '=o8', color: '#fff' })).toThrow(/padrão/);
    expect(() => l.retune('piso', { ...look, water: {} })).toThrow(/água/);
    expect(() => l.retune('nada', look)).toThrow(/não definido/);
  });
});

it('`inner` 0 tira o traço entre partes do mesmo objeto e mantém o de fora', () => {
  const line = (material: number, own: boolean) => pick(cell((x) => ({ material, own, silhouette: x === Math.floor(SX / 2) })));
  expect(line(0, true).mode).toBe(MODE.contour);
  expect(line(3, false).mode).toBe(MODE.contour);
  expect(line(3, true).mode).toBe(MODE.volume);
});
