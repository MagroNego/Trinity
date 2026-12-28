/** Os três lugares em volta de Montferraz: o Brejo Morno, o Ferro-Velho e a Segunda Linha. O que se contorna e quem mora neles está em `src/world/leste.ts`. */
import { banner, stakes, steam, steamCar, tent } from '../../models/city';
import { boat } from '../../models/life';
import { brazier, lamp } from '../../models/lamps';
import { part } from '../../models/lamps';
import { reeds } from '../../models/nature';
import { crane, outfall, rails, scrapHeap, trebuchet } from '../../models/outskirts';
import { LINE, MIRE, SCRAP } from '../../world/leste';
import { type BufferGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { bosqueLand } from '../../world/bosque';
import { bare } from '../arena';
import { drape } from './drape';
import { type Air, FACING, type Site } from './common';

/** O ar do brejo: abafado, dourado, com a neblina baixa que sai da água morna. */
export const BREJO_AIR: Air = {
  sun: { color: '#ffd9a8', intensity: 3.5, from: [-4.6, 3.2, 3] }, sky: { color: '#93a08c', ground: '#5d5140', intensity: 0.98 }, fill: { color: '#9aa4bc', intensity: 0.46 },
  wet: 0.7, rain: 0, wind: [0.25, -0.1], fog: { density: 0.17, height: 0.8, patches: 0.95, color: '#c6bda2' },
  grade: { saturation: 1.02, contrast: 1.05, light: [1.03, 1, 0.94], shadow: [0.014, 0.016, 0.026] }, shafts: 0.2, halos: 0.6, lamp: 0.3,
};
/** `disc` corta uma mancha redonda de chão, de beira irregular. */
export function eastside(site: Site, disc: (r: number, seed: number) => BufferGeometry): void {
  const patch = (material: string, all: readonly (readonly [number, number, number])[], y: number) => all.forEach(([u, v, r], i) => site.lay(part(disc(r, i * 3 + 7), material), u, v, i, 'scenery', y + 0.0007 * i));
  // O barro acaba onde a água começa: cada mancha cresce do meio para fora e para na margem.
  MIRE.mud.forEach(([u, v, r], i) => {
    const c = site.at(u, v), edge = Array.from({ length: 88 }, (_, k) => { const a = (k / 88) * Math.PI * 2, most = r * (1 + 0.1 * Math.sin(a * 5 + i) + 0.06 * Math.sin(a * 11 + i * 2)); let d = 0; while (d < most && bosqueLand.shore(c.x + Math.cos(a) * (d + 0.1), c.z - Math.sin(a) * (d + 0.1)) > 0.12) d += 0.1; return new Vector2(Math.cos(a) * d, Math.sin(a) * d); });
    const m = part(drape(bare(new ShapeGeometry(new Shape(edge)).rotateX(-Math.PI / 2)), bosqueLand, { x: c.x, y: 0, z: c.z, turn: 0 }, 0.012), 'terra');
    m.position.set(c.x, 0.004 + 0.0007 * i, c.z);
    site.raw(m, { material: 'terra', layer: 'scenery', castShadow: false });
  });
  patch('terra', SCRAP.soil, 0.004);
  const at = ([u, v]: readonly [number, number], y: number, power: number) => { const p = site.at(u, v); return [p.x, y + site.rise(p.x, p.z), p.z, power] as const; };
  // O brejo: o cano, junco nas margens, o barco de alguém, e o vapor que sobe do barro.
  { const [u, v, turn] = MIRE.outfall; site.screen(site.build(outfall(), u, v, FACING + turn), u, v, 4, 3, 2.8); }
  MIRE.reeds.forEach(([u, v], i) => site.plant(reeds(i * 5 + 41, 0.86, 5), u, v));
  site.build(boat(), MIRE.boat[0], MIRE.boat[1], FACING + MIRE.boat[2]);
  site.float(steam(MIRE.vents.map((p, i) => at(p, 0.02, 1.25 + 0.45 * (i % 3))), 40));
  // O ferro-velho.
  SCRAP.heaps.forEach(([u, v, r], i) => { site.screen(site.build(scrapHeap(r, i + 1), u, v, FACING + i * 1.3), u, v, r * 2, r * 2, r * 1.5); });
  site.screen(site.build(crane(), ...SCRAP.crane, FACING + 0.5), SCRAP.crane[0], SCRAP.crane[1], 3, 1.6, 6);
  { const [u, v, turn] = SCRAP.wreck, { object } = steamCar(); object.rotation.x = -1.32; const lying = site.build(object, u, v, FACING + turn); lying.position.y += 0.66; }
  for (const [u, v, long, turn] of [[264, 190.4, 9.8, 1.35], [267.4, 170.6, 7, 0.9]] as const) site.build(rails(long), u, v, FACING + turn);
  for (const [u, v] of SCRAP.lamps) site.light(lamp(1.7, 'vidro-quente', '#ffb066', 7, 7), u, v, FACING);
  site.float(steam(SCRAP.vents.map((p) => at(p, 0.1, 1.6)), 16));
  // A segunda linha.
  LINE.tents.forEach(([u, v, turn], i) => { const o = tent(i * 3 + 20); if (i === 1) o.scale.setScalar(1.5); site.screen(site.build(o, u, v, FACING + turn), u, v, 2.7, 2.5, i === 1 ? 3 : 2); });
  LINE.banners.forEach(([u, v], i) => site.build(banner(i * 7 + 3), u, v, FACING + 0.2 * (i - 2)));
  for (const [u, v, turn] of LINE.stakes) site.build(stakes(), u, v, FACING + turn);
  { const [u, v, turn] = LINE.engine; site.screen(site.build(trebuchet(), u, v, FACING + turn), u, v, 5, 2.6, 5); }
  LINE.fires.forEach(([u, v], i) => site.light(brazier(i * 4 + 2), u, v, FACING));
}
