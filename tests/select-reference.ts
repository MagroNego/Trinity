/**
 * Referência em CPU da escolha de glifo. Mesma conta de src/engine/ascii/select-pass.ts,
 * escrita de forma legível, para testar a regra sem GPU e conferir o shader célula a célula.
 */
import { EMPTY_GLYPH, type GlyphAtlas, normalizeShape } from '../src/engine/atlas/glyph-atlas';
import { keyOf as key, MAX_MATERIALS } from '../src/engine/ascii/ids';
import { MODE, SELECT as P } from '../src/engine/ascii/params';
import type { AsciiMaterialRecord } from '../src/engine/materials/library';

export interface Sample {
  color: [number, number, number];
  material: number;
  object: number;
  depth: number;
  silhouette: boolean;
  /** A silhueta é contra outra parte do mesmo objeto. */
  own?: boolean;
  crease: boolean;
  /** Peça do padrão, 1 a 255; sem padrão, 0. */
  piece?: number;
  /** Quanto falta de luz direta, 0 a 1. */
  unlit?: number;
}
export interface CellResult { glyph: number; mode: number; key: number }
export const EMPTY_CELL: CellResult = { glyph: EMPTY_GLYPH, mode: MODE.empty, key: -1 };

export const keyOf = (s: Sample): number => key(s.material, s.object);

export function brightness([r, g, b]: readonly [number, number, number]): number {
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  return Math.pow(1 - Math.exp(-P.exposure * Math.max(y, 0)), 1 / 2.2);
}

export function worldHash(x: number, y: number, g: number): number {
  let n = (Math.imul(x, 1597334673) ^ Math.imul(y, 3812015801) ^ Math.imul(g, 2798796415)) >>> 0;
  n = (n ^ (n >>> 15)) >>> 0;
  n = Math.imul(n, 2246822519) >>> 0;
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 8) / 16777215;
}

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
};
const deviation = (v: readonly number[]) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
};

export function selectGlyph(
  samples: readonly (Sample | null)[],
  world: { x: number; y: number },
  prev: CellResult,
  atlas: GlyphAtlas,
  materials: readonly AsciiMaterialRecord[],
): CellResult {
  const n = atlas.sampleCount;
  const filled = samples.filter((s) => s !== null);
  if (filled.length < (prev.mode !== MODE.empty ? P.coverOut : P.coverIn) * n) return EMPTY_CELL;

  // 1. Contorno
  const edge = samples.map((s) => (!s ? 0 : s.silhouette ? (s.own ? materials[s.material]!.inner : 1) : s.crease ? materials[s.material]!.crease : 0));
  const mass = edge.reduce((a, b) => a + b, 0);
  let nearest: Sample | null = null;
  samples.forEach((s, i) => { if (s && edge[i]! > 0 && (!nearest || s.depth < nearest.depth)) nearest = s; });
  const enough = Math.min(atlas.samplesX, atlas.samplesY) * (prev.mode === MODE.contour ? P.contourOut : P.contourIn);
  if (nearest && mass >= enough && materials[(nearest as Sample).material]!.contour > 0) {
    const mine = keyOf(nearest);
    const shape = normalizeShape(edge);
    let best = Infinity, kept = Infinity, glyph = 0;
    for (const t of atlas.contourTemplates) {
      const cost = 1 - dot(shape, t.shape) + t.penalty;
      if (cost < best) { best = cost; glyph = t.glyph; }
      if (t.glyph === prev.glyph) kept = Math.min(kept, cost);
    }
    const same = prev.mode === MODE.contour && prev.key === mine;
    if (same && best >= kept - P.contourMargin) { best = kept; glyph = prev.glyph; }
    if (best <= (same ? P.contourMaxCostKeep : P.contourMaxCost)) return { glyph, mode: MODE.contour, key: mine };
  }

  // 2. Volume
  const keyAt = (i: number) => (samples[i] ? keyOf(samples[i]!) : -1);
  const { samplesX: sx } = atlas;
  let owner = -1, bestShare = 0;
  for (const k of [keyAt(Math.floor(n / 2)), keyAt(0), keyAt(sx - 1), keyAt(n - sx), keyAt(n - 1), prev.key]) {
    if (k < 0) continue;
    const count = filled.filter((s) => keyOf(s) === k).length;
    const share = (count / n) * (1 + (count > 0 ? materials[k & (MAX_MATERIALS - 1)]?.rank ?? 0 : 0)) + (count > 0 && k === prev.key ? P.ownerMargin : 0);
    if (share > bestShare) { bestShare = share; owner = k; }
  }
  if (owner < 0) owner = keyOf(filled[0]!);
  const mine = samples.map((s) => (s && keyOf(s) === owner ? brightness(s.color) : 0));
  const own = filled.filter((s) => keyOf(s) === owner);
  const mean = own.reduce((a, s) => a + brightness(s.color), 0) / own.length;
  const m = materials[owner & (MAX_MATERIALS - 1)]!;
  const set = [...m.glyphs].sort((a, b) => atlas.density[a]! - atlas.density[b]!);
  const low = atlas.density[set[0]!]!, range = Math.max(atlas.density[set.at(-1)!]! - low, 1e-4);
  const dark = own.reduce((a, s) => a + (s.unlit ?? 0), 0) / own.length, k = Math.min(1, Math.max(0, (dark - P.shadeFrom) / (P.shadeTo - P.shadeFrom)));
  const lit = 1 - (1 - P.shadeLeast) * m.shade * k * k * (3 - 2 * k);
  const target = Math.pow(mean, m.gamma) * (0.6 + 0.4 * (filled.length / n)) * lit;
  const contrast = Math.min(1, deviation(mine) / P.shapeFullContrast) * lit;
  const shape = normalizeShape(mine);
  const middle = samples[Math.floor(n / 2)], piece = middle && keyOf(middle) === owner ? middle.piece ?? 0 : 0;
  const grain = piece ? m.pattern?.grain ?? 0 : 1;
  const draw = (g: number) => (1 - grain) * worldHash(piece, -1 - (owner & (MAX_MATERIALS - 1)), g) + grain * worldHash(world.x, world.y, g);
  let best = Infinity, kept = Infinity, glyph = 0;
  for (const g of set) {
    const miss = target - (atlas.density[g]! - low) / range;
    const cost = miss * miss - P.shapeWeight * contrast * dot(shape, atlas.shapeOf(g)) + P.varietyWeight * m.variety * lit * draw(g);
    if (cost < best) { best = cost; glyph = g; }
    if (g === prev.glyph) kept = cost;
  }
  if (prev.mode === MODE.volume && prev.key === owner && best >= kept - P.volumeMargin * m.hold) glyph = prev.glyph;
  return { glyph, mode: MODE.volume, key: owner };
}
