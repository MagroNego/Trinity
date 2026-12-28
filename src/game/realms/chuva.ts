/** A Vila da Chuva, no mesmo chão do Bosque: casas em volta da praça, a rua alagada de reflexo, e o único lugar onde não chove. */
import { CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import { barrel, house, woodpile } from '../../models/buildings';
import { Kit } from '../../models/kit';
import { fallenLamp, lamp, part } from '../../models/lamps';
import { FALLEN_LAMP, DRY, HOUSES, VILLAGE } from '../../world/bosque';
import { bare, column } from '../arena';
import { LooseGlyphs } from '../../engine';
import { type Air, FACING, HOUSE, type Site, wild } from './common';

/** Noite de chuva: é o ar que chega aos poucos em quem vem do Bosque. */
export const VILA_AIR: Air = {
  sun: { color: '#8fa8e6', intensity: 1.6, from: [-3.6, 4.2, 3.6] }, sky: { color: '#4f6cb0', ground: '#34364f', intensity: 0.44 }, fill: { color: '#4b67b8', intensity: 0.2 },
  wet: 0.85, rain: 0.6, wind: [0.9, -0.5], fog: { density: 0.22, height: 0.9, patches: 0.6, color: '#7d92bd' },
  grade: { saturation: 1.04, contrast: 1.08, light: [1.02, 1, 0.98], shadow: [0, 0.01, 0.035] }, shafts: 0.12, halos: 1, lamp: 0.8,
};

/** Monta a vila. `disc` é a mancha redonda de chão que o Bosque já sabe fazer. */
export function rainVillage(site: Site, disc: (r: number, seed: number) => ReturnType<typeof bare>): void {
  const [au, av] = VILLAGE.at, { r } = VILLAGE;
  site.lay(part(disc(r + 0.6, 1), 'praca'), au, av, 0, 'scenery', 0.012);
  HOUSES.forEach(([u, v, width, length, walls, roof, wood], i) => { site.screen(site.home(house({ width, length, walls, roof, ...(wood && { skin: 'tabua-velha', shutters: false }), ...(i === 2 && { chimney: true }) }), u, v).object, u, v, width, length, (walls + roof) * HOUSE.y); });
  // A fonte no meio da praça, que transbordou faz tempo.
  const bowl = new LatheGeometry([[0, 0], [1.2, 0], [1.24, 0.12], [1.1, 0.2], [1.08, 0.5], [1.22, 0.56], [1.22, 0.68], [0.98, 0.68], [0.96, 0.42], [0, 0.42]].map(([x, y]) => new Vector2(x, y)), 20).toNonIndexed(), post = new Kit();
  bowl.computeVertexNormals();
  column(post, 0, 0, 1.3, 0.2, false);
  site.build(part(bare(bowl), 'muro-claro'), au, av, FACING, 'scenery');
  for (const m of post.build()) site.build(m, au, av, FACING, 'scenery');
  site.lay(part(bare(new CylinderGeometry(0.97, 0.97, 0.02, 24)), 'agua-parada'), au, av, 0, 'scenery', 0.6);
  // Muro baixo na frente da praça: fecha o lugar sem tapar quem anda, e deixa a rua passar.
  const wall = new Kit();
  for (let i = 0; i < 34; i++) { const a = 0.5 + (i / 33) * 2.14, d = r + 1.1; if (Math.abs(a - Math.PI / 2) < 0.26) continue; wall.within(-a + Math.PI / 2, Math.cos(a) * d, Math.sin(a) * d, (b) => { b.box('muro', -0.38, 0, -0.2, 0.38, 0.42 + 0.05 * wild(i), 0.2); if (i % 5 === 0) b.box('muro-claro', -0.24, 0.4, -0.25, 0.24, 0.62, 0.25); }); }
  for (const m of wall.build()) site.build(m, au, av, FACING, 'scenery');
  for (const [u, v, power] of [[82.4, 275, 7], [119.2, 273.4, 7], [96.4, 290, 8], [109.6, 251.8, 8], [96.6, 306, 8], [94.2, 268.2, 13], [106, 268.4, 13], [93.6, 277.6, 13], [106.6, 277.4, 13]] as const) site.light(lamp(1.75, 'vidro-quente', '#ffa95c', power, power > 9 ? 8 : 7), u, v, FACING);
  site.build(fallenLamp(), ...FALLEN_LAMP);
  for (const [o, u, v] of [[barrel(), 90.6, 263.5], [barrel(0.6, 0.21), 90.9, 263.9], [woodpile(3), 109.2, 262.8], [barrel(), 119.6, 272.2], [barrel(0.6, 0.21), 81.8, 273.7], [woodpile(5), 79.6, 283.8]] as const) site.build(o, u, v);
  // Aqui não chove: o chão é de terra clara, seca, e um lampião baixo continua aceso.
  site.lay(part(disc(DRY.r, 6), 'terra'), DRY.at[0], DRY.at[1], 0, 'scenery', 0.014);
  site.light(lamp(0.5, 'vidro-quente', '#ffd9a0', 7, 6.5), DRY.at[0], DRY.at[1] - 0.9, FACING);
  // Poeira parada: a única da vila.
  const COUNT = 16, STEPS = 14, paths = new Float32Array(COUNT * STEPS * 4), at = site.at(...DRY.at);
  for (let n = 0; n < COUNT; n++) for (let k = 0; k < STEPS; k++) { const t = (k / (STEPS - 1)) * Math.PI * 2, a = wild(n * 3) * 6.28, far = DRY.r * 0.85 * Math.sqrt(wild(n * 5 + 1)); paths.set([at.x + Math.cos(a) * far + 0.12 * Math.sin(t + n), 0.25 + 1.7 * wild(n * 7) + 0.1 * Math.cos(t + n * 2), at.z + Math.sin(a) * far + 0.12 * Math.cos(t + n), 0.75], (n * STEPS + k) * 4); }
  site.float(new LooseGlyphs({ count: COUNT, steps: STEPS, period: 9, paths, glyphs: ".'*", colors: ['#ffe2b0', '#d9b98a'], size: [0.7, 1.2], glow: 0.7, tint: 0.4, plate: 0, full: 100 }));
}
