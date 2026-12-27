/** O Portão do Sul: onde a calçada da vila acaba. Era ali que se lavava a roupa de todo mundo, e o varal continua cheio. */
import { BoxGeometry, type BufferGeometry, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barrel } from '../../models/buildings';
import { Kit } from '../../models/kit';
import { brazier, part } from '../../models/lamps';
import { SOUTH } from '../../world/bosque';
import { LAND_GUARDS } from '../guardians';
import { bare, column } from '../arena';
import { FACING, type FieldDef, type Site, wild } from './common';

const [CU, CV] = SOUTH.at, R = SOUTH.r;
export const GATEYARD: FieldDef = {
  id: 'portao-sul', at: [CU, CV, R], from: [CU, CV - R], pillars: [[CU - 5.4, CV + 1.2, 0.9], [CU + 5.6, CV - 1.6, 0.9]], tier: { life: 2.2, harm: 1.7, gain: 1.7, nerve: 2.1 }, boss: LAND_GUARDS.lavadeira,
  waves: [['guerreiro', 'lanceiro', 'encharcado', 'encharcado', 'guerreiro'], ['lanceiro', 'cervo-chuva', 'bruto', 'guerreiro', 'lanceiro']],
};

/** Um varal: duas varas tortas, a corda e os lençóis que ninguém recolheu. */
function line(seed: number, long: number) {
  const cloth: BufferGeometry[] = [], wood: BufferGeometry[] = [], rope: BufferGeometry[] = [], tall = 2.35;
  for (const s of [-1, 1]) wood.push(bare(new BoxGeometry(0.09, tall, 0.09).translate(0, tall / 2, 0).rotateZ(s * 0.05).translate((s * long) / 2, 0, 0)));
  rope.push(bare(new BoxGeometry(long, 0.025, 0.025).translate(0, tall - 0.08, 0)));
  for (let x = -long / 2 + 0.3, i = 0; x < long / 2 - 0.5; i++) {
    const w = 0.62 + 0.6 * wild(seed + i * 3), h = 0.8 + 0.85 * wild(seed + i * 5), g = new PlaneGeometry(w, h, 5, 5), p = g.getAttribute('position');
    // Molhado, o pano pesa: a barra se dobra, e não voa.
    for (let k = 0; k < p.count; k++) { const down = 0.5 - p.getY(k) / h; p.setZ(k, 0.09 * down * Math.sin(p.getX(k) * 9 + seed + i) + 0.12 * down * down); }
    g.computeVertexNormals();
    const o = bare(g).translate(x + w / 2, tall - 0.1 - h / 2, 0), back = o.clone().rotateY(Math.PI).translate(2 * (x + w / 2), 0, 0);
    cloth.push(o, back);
    x += w + 0.14 + 0.2 * wild(seed + i * 7);
  }
  return [part(mergeGeometries(cloth), 'toldo-azul'), part(mergeGeometries([...wood, ...rope]), 'tabua-velha')];
}

/** Monta o portão. `disc` é a mancha redonda de chão. */
export function southGate(site: Site, disc: (r: number, seed: number) => ReturnType<typeof bare>): void {
  site.lay(part(disc(R + 0.4, 7), 'praca'), CU, CV, 0, 'scenery', 0.012);
  const k = new Kit();
  // Dois pilares de cada lado da estrada, em cima e embaixo: o que sobrou dos portões.
  for (const [u, v, h, broken] of [[-2.6, -R - 0.7, 4.2, false], [2.6, -R - 0.7, 4.2, false], [-2.6, R + 0.9, 2.1, true], [2.6, R + 0.9, 3, true]] as const) column(k, u, v, h, 0.46, broken);
  k.box('muro-claro', -3.2, 4.2, -R - 1.1, 3.2, 4.75, -R - 0.3);
  // O muro baixo em volta, com falhas, aberto onde a estrada passa.
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2, d = R + 0.9, off = Math.min(Math.abs(Math.sin(a) - 1), Math.abs(Math.sin(a) + 1)); if (off < 0.09 || wild(i * 3 + 5) < 0.2) continue; k.within(-a + Math.PI / 2, Math.cos(a) * d, Math.sin(a) * d, (b) => { b.box('muro', -0.56, 0, -0.2, 0.56, 0.4 + 0.16 * wild(i), 0.2); }); }
  for (const m of k.build()) site.build(m, CU, CV, FACING, 'scenery');
  // Os tanques, cheios: a chuva não deixou a água parar.
  for (const [u, v] of GATEYARD.pillars!) {
    const t = new Kit();
    t.box('muro-claro', -0.95, 0, -0.62, 0.95, 0.66, 0.62); t.box('muro', -1.05, 0.62, -0.72, 1.05, 0.74, -0.5); t.box('muro', -1.05, 0.62, 0.5, 1.05, 0.74, 0.72); t.box('muro', -1.05, 0.62, -0.5, -0.83, 0.74, 0.5); t.box('muro', 0.83, 0.62, -0.5, 1.05, 0.74, 0.5);
    for (const m of t.build()) site.build(m, u, v, FACING, 'scenery');
    site.lay(part(bare(new BoxGeometry(1.66, 0.02, 1)), 'agua-parada'), u, v, FACING, 'scenery', 0.7);
  }
  for (const [u, v, turn, long] of [[-8.4, -6.8, 0.5, 5], [8.8, -6.4, -0.5, 5.4], [-11.8, -1.6, 0.9, 4.4]] as const) for (const o of line(u * 3, long)) site.build(o, CU + u, CV + v, FACING + turn, 'detail');
  for (const [u, v] of [[-6.8, 4.6], [6.9, 4.2], [4.9, -6.9], [-4.9, -6.9]] as const) site.light(brazier(u * 2, { height: 0.85, intensity: 7, distance: 8 }), CU + u, CV + v);
  site.build(barrel(), CU + 7.4, CV - 3.6);
  site.build(barrel(0.6, 0.21), CU + 7.9, CV - 3);
}
