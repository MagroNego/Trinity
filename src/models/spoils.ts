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
  'espolio-pluma': { glyphs: '~8', color: '#dfe8ff', core: '#ffffff', ink: [0.85, 1], variety: 0, ...flat, glow: 1.7 },
  'espolio-couro': { glyphs: '~s8', color: '#b98a5c', core: '#ffe2bd', ink: [0.7, 1], variety: 0, ...flat, glow: 1 },
  'espolio-brasa': { glyphs: 'xX', color: '#ff8a3c', core: '#fff0c8', ink: [0.85, 1], variety: 0, ...flat, glow: 1.9 },
  'espolio-gota': { glyphs: 'o8', color: '#5fb6d8', core: '#eafcff', ink: [0.8, 1], variety: 0, ...flat, glow: 1.6 },
  'espolio-casca': { glyphs: '=x#', color: '#8fae5a', core: '#f0ffd0', ink: [0.7, 1], variety: 0, ...flat, glow: 1.1 },
  'espolio-adamantita': { glyphs: 'xX', color: '#c79bff', core: '#ffffff', ink: [0.85, 1], variety: 0, ...flat, glow: 2.1 },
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
  presa: () => [mergeGeometries(Array.from({ length: 6 }, (_, i) => bare(new SphereGeometry(0.085 * (1 - i / 7), 7, 6).scale(1, 1.25, 1).translate(0.16 * Math.sin(i * 0.36), 0.2 - i * 0.085, 0)))).rotateZ(0.25), 'espolio-pluma'],
  galhada: () => [mergeGeometries([[0, 0, 0, 0.6], [-0.1, 0.08, 0.75, 0.3], [0.09, 0.14, -0.7, 0.28]].map(([x, y, r, h]) => bare(new ConeGeometry(0.055, h!, 6).rotateZ(r!).translate(x!, y!, 0)))).rotateZ(-0.3), 'espolio-pluma'],
  couro: () => [mergeGeometries([bare(new BoxGeometry(0.36, 0.3, 0.05)), ...[[-0.2, 0.17], [0.2, 0.17], [-0.2, -0.17], [0.2, -0.17]].map(([x, y]) => bare(new SphereGeometry(0.08, 7, 5).scale(1, 1, 0.4).translate(x!, y!, 0)))]).rotateZ(0.2), 'espolio-couro'],
  brasa: () => [bare(new OctahedronGeometry(0.18, 0).scale(1, 1.2, 1)), 'espolio-brasa'],
  gota: () => [mergeGeometries([bare(new SphereGeometry(0.14, 10, 8).translate(0, -0.05, 0)), bare(new ConeGeometry(0.125, 0.26, 10).translate(0, 0.12, 0))]), 'espolio-gota'],
  geada: () => [mergeGeometries([[0, 0], [-0.1, 0.5], [0.1, -0.5]].map(([x, r]) => bare(new OctahedronGeometry(1, 0).scale(0.06, 0.26, 0.06).rotateZ(r!).translate(x!, 0, 0)))), 'espolio-ferro'],
  casca: () => [mergeGeometries([bare(new BoxGeometry(0.26, 0.4, 0.07)).rotateZ(-0.2), bare(new ConeGeometry(0.05, 0.22, 5).rotateZ(2.7).translate(-0.12, -0.26, 0)), bare(new ConeGeometry(0.05, 0.22, 5).rotateZ(3.5).translate(0.06, -0.28, 0))]), 'espolio-casca'],
  semente: () => [mergeGeometries([bare(new SphereGeometry(0.13, 10, 8).scale(0.85, 1.25, 0.85)), bare(new ConeGeometry(0.06, 0.2, 5).rotateZ(-0.7).translate(0.08, 0.22, 0))]), 'espolio-casca'],
  escama: () => [bare(new SphereGeometry(0.2, 10, 8).scale(0.85, 1.1, 0.25)), 'espolio-gota'],
  medula: () => [mergeGeometries([bare(new CylinderGeometry(0.09, 0.09, 0.34, 9)), bare(new TorusGeometry(0.1, 0.045, 5, 12).rotateX(Math.PI / 2).translate(0, 0.18, 0)), bare(new TorusGeometry(0.1, 0.045, 5, 12).rotateX(Math.PI / 2).translate(0, -0.18, 0))]).rotateZ(0.5), 'espolio-pluma'],
  adamantita: () => [mergeGeometries([[0, 0, 0.3], [-0.12, 0.5, 0.2], [0.12, -0.5, 0.22]].map(([x, r, h]) => bare(new OctahedronGeometry(1, 0).scale(0.08, h!, 0.08).rotateZ(r!).translate(x!, 0, 0)))), 'espolio-adamantita'],
  pluma: () => [mergeGeometries([bare(new SphereGeometry(0.1, 8, 8).scale(1, 3, 0.3).translate(0, 0.1, 0)), bare(new CylinderGeometry(0.014, 0.01, 0.34, 5).translate(0, -0.28, 0))]).rotateZ(-0.45), 'espolio-pluma'],
  navalha: () => [mergeGeometries(Array.from({ length: 8 }, (_, i) => { const a = -0.4 + i * 0.27; return bare(new SphereGeometry(0.07 - 0.0065 * i, 7, 6).translate(Math.cos(a) * 0.2 - 0.12, Math.sin(a) * 0.2 - 0.06, 0)); })), 'espolio-pluma'],
  trufa: () => [mergeGeometries([bare(new SphereGeometry(0.15, 9, 7)), ...[0, 1, 2, 3, 4].map((i) => bare(new SphereGeometry(0.07, 7, 5).translate(Math.cos(i * 1.26) * 0.13, 0.06 * Math.sin(i * 2.4), Math.sin(i * 1.26) * 0.13)))]), 'espolio-couro'],
  engrenagem: () => [mergeGeometries([bare(new TorusGeometry(0.15, 0.045, 6, 18)), ...Array.from({ length: 8 }, (_, i) => bare(new BoxGeometry(0.07, 0.08, 0.07).translate(0, 0.21, 0).rotateZ((i / 8) * Math.PI * 2)))]), 'espolio-placa'],
  valvula: () => [mergeGeometries([bare(new TorusGeometry(0.15, 0.028, 6, 18).translate(0, 0.1, 0)), ...[0, 1, 2].map((i) => bare(new BoxGeometry(0.3, 0.026, 0.026).rotateZ((i / 3) * Math.PI).translate(0, 0.1, 0))), bare(new CylinderGeometry(0.05, 0.07, 0.22, 9).translate(0, -0.16, 0))]), 'espolio-selo'],
  insignia: () => [mergeGeometries([bare(new BoxGeometry(0.24, 0.32, 0.03).translate(0, -0.03, 0)), bare(new TorusGeometry(0.05, 0.02, 5, 12).translate(0, 0.19, 0))]).rotateZ(0.25), 'espolio-selo'],
  fuligem: () => [mergeGeometries([bare(new SphereGeometry(0.16, 9, 7).scale(1.1, 0.7, 1)), ...[0, 1, 2, 3].map((i) => bare(new OctahedronGeometry(0.05, 0).translate(Math.cos(i * 1.6) * 0.15, 0.12 + 0.05 * i, Math.sin(i * 1.6) * 0.1)))]), 'espolio-couro'],
  pavio: () => [mergeGeometries([...Array.from({ length: 7 }, (_, i) => bare(new SphereGeometry(0.045, 7, 6).translate(0.06 * Math.sin(i * 1.5), -0.2 + i * 0.065, 0))), bare(new OctahedronGeometry(0.075, 0).translate(0.03, 0.29, 0))]), 'espolio-selo'],
  farpa: () => [mergeGeometries([bare(new OctahedronGeometry(1, 0).scale(0.075, 0.3, 0.05).rotateZ(0.3)), bare(new OctahedronGeometry(1, 0).scale(0.05, 0.18, 0.04).rotateZ(-0.5).translate(0.1, -0.06, 0))]), 'espolio-couro'],
  cartinha: () => [mergeGeometries([bare(new BoxGeometry(0.28, 0.42, 0.03).rotateZ(0.2)), bare(new OctahedronGeometry(1, 0).scale(0.08, 0.11, 0.03).rotateZ(0.2).translate(0, 0, 0.03))]), 'espolio-pluma'],
  carvao: () => [mergeGeometries([bare(new OctahedronGeometry(0.17, 0).scale(1.1, 0.8, 1).rotateZ(0.4)), bare(new OctahedronGeometry(0.1, 0).translate(0.16, -0.06, 0.04)), bare(new OctahedronGeometry(0.08, 0).translate(-0.13, 0.1, 0.05))]), 'espolio-brasa'],
  cisco: () => [mergeGeometries([bare(new OctahedronGeometry(1, 0).scale(0.07, 0.3, 0.07)), bare(new OctahedronGeometry(1, 0).scale(0.22, 0.06, 0.06)), bare(new OctahedronGeometry(1, 0).scale(0.05, 0.05, 0.16))]), 'espolio-adamantita'],
  miolo: () => [mergeGeometries([bare(new CylinderGeometry(0.19, 0.21, 0.2, 14)), ...[0.15, 0.09].map((r) => bare(new TorusGeometry(r, 0.018, 4, 18).rotateX(Math.PI / 2).translate(0, 0.11, 0)))]), 'espolio-selo'],
  selo: () => [mergeGeometries([bare(new CylinderGeometry(0.2, 0.2, 0.05, 18).rotateX(Math.PI / 2)), bare(new TorusGeometry(0.2, 0.035, 5, 18)), bare(new OctahedronGeometry(0.09, 0).translate(0, 0, 0.05))]), 'espolio-selo'],
};

/** A peça e as moedas em volta dela. O primeiro filho é o que gira no ar. */
export function spoil(loot: Loot | null, coins: number): Group {
  const top = new Group(), low = new Group(), n = Math.min(6, 1 + Math.floor(coins / 5));
  if (loot) top.add(part(...SHAPES[loot]()));
  low.add(part(mergeGeometries(Array.from({ length: n }, (_, i) => COIN().translate(Math.cos(i * 2.4) * (0.12 + 0.05 * i), 0.06, Math.sin(i * 2.4) * (0.12 + 0.05 * i)))), 'moeda'));
  return new Group().add(top, low);
}
