/** O desenho miúdo de cada coisa da bolsa sai do modelo dela: cabe no espaço, tem corpo e cor, e não se confunde com um borrão. */
import { expect, it } from 'vitest';
import { GlyphAtlas } from '../../src/engine/atlas/glyph-atlas';
import { ITEMS, LOOTS } from '../../src/game/journey';
import { GOODS } from '../../src/game/pantry';
import { sketch } from '../../src/game/ui/icons';
import { gear } from '../../src/models/gear';

it('todo item, poção, comida e despojo tem desenho', () => {
  const atlas = new GlyphAtlas({ cellWidth: 4, cellHeight: 6, samplesX: 4, samplesY: 6, weight: 'heavy' }), cols = 19, rows = 13;
  for (const id of [...ITEMS.map((i) => i.id), ...GOODS, ...LOOTS, 'luar' as const]) {
    const d = sketch(gear(id), atlas, cols, rows), full = [...d.glyphs].filter(Boolean).length, kinds = new Set(d.glyphs).size, at = (x: number, y: number) => !!d.glyphs[y * cols + x];
    expect(full, id).toBeGreaterThan(18);
    expect(full, id).toBeLessThan(cols * rows * 0.86);
    expect(kinds, id).toBeGreaterThan(3);
    // Não encosta nos cantos: o modelo inteiro está ali.
    expect([at(0, 0), at(cols - 1, 0), at(0, rows - 1), at(cols - 1, rows - 1)], id).toEqual([false, false, false, false]);
    expect(Math.max(...d.ink.flat()), id).toBeGreaterThan(0.4);
  }
});
