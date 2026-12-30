/** O desenho miúdo de cada coisa da bolsa sai do modelo dela: cabe no espaço, tem corpo e cor, e não se confunde com um borrão. */
import { expect, it } from 'vitest';
import { GlyphAtlas } from '../../src/engine/atlas/glyph-atlas';
import { LOOTS, WEARABLE } from '../../src/game/journey';
import { RAWS, toolArt, TOOLS } from '../../src/game/life';
import { GOODS } from '../../src/game/pantry';
import { sketch } from '../../src/game/ui/icons';
import { gear, GEAR_MATERIALS, type Thing } from '../../src/models/gear';
import { HARVEST_MATERIALS } from '../../src/models/harvest';
import { AMPARO_MATERIALS } from '../../src/models/amparo';
import { CRAG_MATERIALS } from '../../src/models/crag';
import { EASTERN_MATERIALS } from '../../src/models/eastern';
import { OBSCURE_MATERIALS } from '../../src/models/obscuros';

const ALL: readonly Thing[] = [...WEARABLE, ...GOODS, ...LOOTS, ...RAWS, ...TOOLS.flatMap((t) => ([1, 2, 3] as const).map((n) => toolArt(t, n))), 'luar'];

it('todo item, poção, comida e despojo é feito de materiais que existem: um que falte deixa a vitrine da loja vazia', () => {
  const made = new Set(Object.keys({ ...GEAR_MATERIALS, ...EASTERN_MATERIALS, ...CRAG_MATERIALS, ...OBSCURE_MATERIALS, ...AMPARO_MATERIALS, ...HARVEST_MATERIALS })), lost: string[] = [];
  for (const id of ALL) gear(id).traverse((o) => { if (!('material' in o)) return; const { name } = o.material as { name: string }; if (!made.has(name)) lost.push(`${id}: ${name}`); });
  expect(lost).toEqual([]);
});
it('todo item, poção, comida e despojo tem desenho', () => {
  const atlas = new GlyphAtlas({ cellWidth: 4, cellHeight: 6, samplesX: 4, samplesY: 6, weight: 'heavy' }), cols = 19, rows = 13;
  for (const id of ALL) {
    const d = sketch(gear(id), atlas, cols, rows), full = [...d.glyphs].filter(Boolean).length, kinds = new Set(d.glyphs).size, at = (x: number, y: number) => !!d.glyphs[y * cols + x];
    expect(full, id).toBeGreaterThan(18);
    expect(full, id).toBeLessThan(cols * rows * 0.86);
    expect(kinds, id).toBeGreaterThan(3);
    // Não encosta nos cantos: o modelo inteiro está ali.
    expect([at(0, 0), at(cols - 1, 0), at(0, rows - 1), at(cols - 1, rows - 1)], id).toEqual([false, false, false, false]);
    expect(Math.max(...d.ink.flat()), id).toBeGreaterThan(0.4);
  }
});
