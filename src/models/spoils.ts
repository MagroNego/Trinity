/** O que os caídos deixam: peças pequenas que pairam sobre o chão, cada uma com a sua silhueta, para se reconhecer de longe. */
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, OctahedronGeometry, PlaneGeometry, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import type { Loot } from '../game/journey';
import { part } from './lamps';

const flat = { contour: 0.7, crease: 0.3, shade: 0.3 } as const;
/** Brilham um pouco por conta própria: no escuro de uma arena também se acham. */
export const SPOIL_MATERIALS: Record<string, AsciiMaterialDef> = {
  'espolio-pano': { glyphs: 'xX', color: '#d0485e', core: '#ffc9b8', ink: [0.7, 1], variety: 0, ...flat, glow: 1.1 },
  'espolio-ferro': { glyphs: '=8', color: '#a9c1e8', core: '#ffffff', ink: [0.75, 1], variety: 0, ...flat, glow: 1.1 },
  'espolio-placa': { glyphs: '=o#', color: '#c08a5c', core: '#ffe0b4', ink: [0.7, 1], variety: 0, ...flat, glow: 1 },
  'espolio-presa': { glyphs: '=8', color: '#e2d3b4', core: '#ffffff', ink: [0.8, 1], variety: 0, ...flat, glow: 1.1 },
  'espolio-pluma': { glyphs: '~8', color: '#dfe8ff', core: '#ffffff', ink: [0.85, 1], variety: 0, ...flat, glow: 1.7 },
  'espolio-selo': { glyphs: 'o8', color: '#e8b04a', core: '#fff3c8', ink: [0.8, 1], variety: 0, ...flat, glow: 1.6 },
};
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const COIN = () => bare(new OctahedronGeometry(0.085, 0)).scale(1, 0.55, 1);

/** Pano rasgado, dobrado em onda. */
function rag(): BufferGeometry {
  const g = new PlaneGeometry(0.34, 0.5, 6, 8), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * (1 - 0.14 * Math.sin(y * 9)), y + (y < -0.2 ? 0.07 * Math.sin(x * 40) : 0), 0.07 * Math.sin(y * 11 + x * 4)); }
  const back = g.clone();
  back.setIndex([...back.getIndex()!.array].reverse());
  return mergeGeometries([bare(g), bare(back.translate(0, 0, -0.012))]);
}
const SHAPES: Readonly<Record<Loot, () => readonly [BufferGeometry, string]>> = {
  retalho: () => [rag(), 'espolio-pano'],
  ponta: () => [mergeGeometries([bare(new ConeGeometry(0.1, 0.46, 4).scale(1, 1, 0.4).translate(0, 0.1, 0)), bare(new CylinderGeometry(0.035, 0.03, 0.16, 6).translate(0, -0.2, 0))]).rotateZ(0.5), 'espolio-ferro'],
  placa: () => [mergeGeometries([bare(new BoxGeometry(0.36, 0.34, 0.06)).rotateZ(0.2), bare(new SphereGeometry(0.05, 6, 5).translate(0.1, 0.08, 0.05)), bare(new SphereGeometry(0.05, 6, 5).translate(-0.1, -0.08, 0.05))]), 'espolio-placa'],
  presa: () => [mergeGeometries(Array.from({ length: 6 }, (_, i) => bare(new SphereGeometry(0.085 * (1 - i / 7), 7, 6).scale(1, 1.25, 1).translate(0.16 * Math.sin(i * 0.36), 0.2 - i * 0.085, 0)))).rotateZ(0.25), 'espolio-presa'],
  pluma: () => [mergeGeometries([bare(new SphereGeometry(0.1, 8, 8).scale(1, 3, 0.3).translate(0, 0.1, 0)), bare(new CylinderGeometry(0.014, 0.01, 0.34, 5).translate(0, -0.28, 0))]).rotateZ(-0.45), 'espolio-pluma'],
  selo: () => [mergeGeometries([bare(new CylinderGeometry(0.2, 0.2, 0.05, 18).rotateX(Math.PI / 2)), bare(new TorusGeometry(0.2, 0.035, 5, 18)), bare(new OctahedronGeometry(0.09, 0).translate(0, 0, 0.05))]), 'espolio-selo'],
};

/** A peça e as moedas em volta dela. O primeiro filho é o que gira no ar. */
export function spoil(loot: Loot | null, coins: number): Group {
  const top = new Group(), low = new Group(), n = Math.min(6, 1 + Math.floor(coins / 5));
  if (loot) top.add(part(...SHAPES[loot]()));
  low.add(part(mergeGeometries(Array.from({ length: n }, (_, i) => COIN().translate(Math.cos(i * 2.4) * (0.12 + 0.05 * i), 0.06, Math.sin(i * 2.4) * (0.12 + 0.05 * i)))), 'moeda'));
  return new Group().add(top, low);
}
