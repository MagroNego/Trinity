/** O que há fora da Cidade do Vapor: o cano que solta a água quente, os montes de ferro-velho, o guindaste do carvão e o trabuco que nunca atirou. De frente para +z, com a origem no chão. */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Group, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './kit';
import { part } from './lamps';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const rod = (x: number, y: number, z: number, top: number, low: number, h: number, sides = 10) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
const add = (g: Group, material: string, ...parts: BufferGeometry[]) => { g.add(part(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, material)); };
/** Uma barra entre dois pontos. */
const bar = (a: Vector3, b: Vector3, r: number, sides = 6) => { const g = new CylinderGeometry(r, r, a.distanceTo(b), sides), o = new Group(); o.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize()); return bare(g.applyQuaternion(o.quaternion).translate(...a.clone().lerp(b, 0.5).toArray())); };
/** Roda dentada grande, com raios, de pé e virada para +z. */
const cog = (r: number): BufferGeometry[] => [bare(new TorusGeometry(r, r * 0.13, 6, 22)), ...Array.from({ length: 12 }, (_, i) => bare(new BoxGeometry(r * 0.24, r * 0.26, r * 0.26).translate(0, r * 1.16, 0).rotateZ((i / 12) * Math.PI * 2))), ...[0, 1, 2].map((i) => bare(new BoxGeometry(r * 0.15, r * 2, r * 0.13).rotateZ((i / 3) * Math.PI)))];

/** A boca do cano: um arco de pedra no barranco, com a grade erguida e o ferro manchado. A água sai para +z. */
export function outfall(): Group {
  const k = new Kit(), g = new Group();
  k.box('cantaria', -2, 0, -3.4, -1.05, 1.9, 0.1);
  k.box('cantaria', 1.05, 0, -3.4, 2, 1.9, 0.1);
  k.box('cantaria', -2.15, 1.9, -3.4, 2.15, 2.45, 0.2);
  k.box('tijolo-escuro', -2, 2.45, -3.4, 2, 2.75, 0);
  k.face('escuro', [v(-1.05, -0.4, -0.7), v(1.05, -0.4, -0.7), v(1.05, 1.9, -0.7), v(-1.05, 1.9, -0.7)]);
  for (const s of [-1, 1]) k.box('cantaria', s > 0 ? 1.05 : -1.35, 0, 0.1, s > 0 ? 1.35 : -1.05, 0.5, 1.3);
  g.add(...k.build());
  add(g, 'ferro-fundido', ...[-0.8, -0.4, 0, 0.4, 0.8].map((x) => rod(x, 1.55, -0.1, 0.03, 0.03, 0.8, 6)), bare(new BoxGeometry(2.1, 0.08, 0.08).translate(0, 1.2, -0.1)));
  add(g, 'cobre', bare(new CylinderGeometry(0.16, 0.16, 4.3, 10).rotateZ(Math.PI / 2).translate(0, 2.98, -0.6)));
  return g;
}
/** Um monte de peças: chapas, canos, rodas e o que sobrou de alguma caldeira. Cada semente é um monte. */
export function scrapHeap(r: number, seed: number): Group {
  const g = new Group(), iron: BufferGeometry[] = [], copper: BufferGeometry[] = [], brass: BufferGeometry[] = [], q = (n: number) => wild(seed * 17.3 + n * 3.1);
  // O miolo: placas e blocos que se apoiam uns nos outros, do chão para o alto.
  for (let i = 0; i < 26; i++) {
    const k = i / 26, a = i * 2.4 + q(i) * 0.9, far = r * (1 - k) * (0.55 + 0.45 * q(i + 40)), y = 0.12 + k * r * 0.86, w = 0.45 + 0.7 * q(i + 80), h = 0.12 + 0.4 * q(i + 120), d = 0.35 + 0.6 * q(i + 160);
    (i % 5 === 1 ? copper : iron).push(bare(new BoxGeometry(w, h, d).rotateX((q(i + 7) - 0.5) * 1.3).rotateZ((q(i + 9) - 0.5) * 1.3).rotateY(a).translate(Math.cos(a) * far, y, Math.sin(a) * far)));
  }
  // Canos fincados, que dão a silhueta.
  for (let i = 0; i < 7; i++) { const a = q(i + 200) * 6.28, b = r * 0.55 * q(i + 210), y = r * 0.5, long = 0.9 + 1.2 * q(i + 220); (i % 2 ? copper : iron).push(bare(new CylinderGeometry(0.075, 0.075, long, 9).rotateZ((q(i + 230) - 0.5) * 1.7).rotateX((q(i + 240) - 0.5) * 1.2).translate(Math.cos(a) * b, y + long * 0.25, Math.sin(a) * b))); }
  // Uma roda grande encostada na frente, e uma menor no alto.
  brass.push(...cog(0.5 + 0.2 * q(300)).map((c) => c.rotateX(-0.42).rotateY((q(301) - 0.5) * 1.1).translate(r * 0.42 * (q(302) < 0.5 ? -1 : 1), 0.62, r * 0.74)), ...cog(0.27).map((c) => c.rotateX(-0.9).rotateY(q(303) * 3).translate(0.1, r * 0.95, 0.1)));
  copper.push(bare(new CylinderGeometry(0.42, 0.42, 1, 14, 1, true).rotateX(1.25).rotateY(q(304) * 6).translate(-r * 0.3, 0.52, r * 0.25)));
  add(g, 'ferro-fundido', ...iron);
  add(g, 'cobre', ...copper);
  add(g, 'latao', ...brass);
  return g;
}
/** O guindaste que descarregava o carvão: base giratória, casinha, lança treliçada e o gancho pendurado. */
export function crane(): Group {
  const g = new Group(), k = new Kit(), foot = v(0.3, 2.1, 0), tip = v(4.3, 6.4, 0);
  k.box('ferro-fundido', -0.75, 0, -0.75, 0.75, 0.4, 0.75);
  k.box('porta-verde', -1.3, 1.05, -0.65, 0.3, 2.5, 0.65);
  k.box('ardosia', -1.45, 2.5, -0.8, 0.45, 2.66, 0.8);
  k.face('escuro', [v(-0.95, 1.5, 0.66), v(-0.1, 1.5, 0.66), v(-0.1, 2.2, 0.66), v(-0.95, 2.2, 0.66)]);
  g.add(...k.build());
  const lattice: BufferGeometry[] = [rod(0, 0.72, 0, 0.42, 0.5, 0.66, 14)], up = v(0, 0.34, 0);
  for (const s of [-0.28, 0.28]) { const a = foot.clone().add(v(0, 0, s)), b = tip.clone().add(v(0, 0, s * 0.3)); lattice.push(bar(a, b, 0.05), bar(a.clone().add(up), b.clone().add(up.clone().multiplyScalar(0.3)), 0.04)); for (let i = 0; i < 7; i++) { const c = a.clone().lerp(b, i / 7), d = a.clone().lerp(b, (i + 1) / 7).add(up.clone().multiplyScalar(1 - ((i + 1) / 7) * 0.7)); lattice.push(bar(c, d, 0.024, 5)); } }
  add(g, 'ferro-fundido', ...lattice, bar(v(-0.9, 2.66, 0), tip, 0.024, 5), bar(tip, v(4.3, 2.7, 0), 0.02, 5));
  add(g, 'latao', bare(new TorusGeometry(0.22, 0.05, 6, 18).translate(tip.x, tip.y, 0)), bare(new TorusGeometry(0.19, 0.045, 6, 16, 4.4).rotateZ(2.4).translate(4.3, 2.42, 0)), bare(new SphereGeometry(0.11, 10, 8).translate(4.3, 2.72, 0)));
  return g;
}
/** Trilhos de mina, com os dormentes, ao longo de x. */
export function rails(long: number): Group {
  const k = new Kit();
  for (let i = 0; i < long / 0.7; i++) k.box('viga', i * 0.7 - long / 2, 0, -0.62, i * 0.7 - long / 2 + 0.22, 0.06, 0.62);
  for (const z of [-0.42, 0.42]) k.box('ferro-fundido', -long / 2, 0.06, z - 0.035, long / 2, 0.15, z + 0.035);
  return new Group().add(...k.build());
}
/** O trabuco: dois cavaletes, o braço comprido com a funda, e a caixa de pedra que devia puxar. */
export function trebuchet(): Group {
  const g = new Group(), k = new Kit(), wood: BufferGeometry[] = [], axle = v(0.4, 3.5, 0), tail = v(-4.1, 1.15, 0), head = v(1.75, 4.95, 0);
  for (const z of [-1.15, 1.15]) k.box('viga', -2.2, 0.1, z - 0.13, 2.2, 0.36, z + 0.13);
  for (const x of [-1.9, 0, 1.9]) k.box('viga', x - 0.12, 0.34, -1.3, x + 0.12, 0.54, 1.3);
  k.box('muro', 1.15, 3.1, -0.62, 2.45, 4.35, 0.62);
  k.box('viga', 1.08, 3.02, -0.7, 2.52, 3.18, 0.7);
  k.box('viga', 1.08, 4.2, -0.7, 2.52, 4.34, 0.7);
  g.add(...k.build());
  for (const z of [-1.1, 1.1]) wood.push(bar(v(-1.7, 0.4, z), v(axle.x, axle.y, z * 0.55), 0.1), bar(v(1.8, 0.4, z), v(axle.x, axle.y, z * 0.55), 0.1), bar(v(-0.8, 1.6, z * 0.86), v(1.2, 1.6, z * 0.86), 0.06));
  add(g, 'viga', ...wood, bar(tail, head, 0.12, 8), bare(new CylinderGeometry(0.09, 0.09, 1.7, 10).rotateX(Math.PI / 2).translate(axle.x, axle.y, 0)));
  add(g, 'ferro-fundido', ...[0.2, 0.5, 0.8].map((t) => { const p = tail.clone().lerp(head, t); return bare(new TorusGeometry(0.15, 0.03, 6, 12).rotateY(Math.PI / 2).translate(p.x, p.y, 0)); }), bare(new SphereGeometry(0.15, 10, 8).translate(axle.x, axle.y, 0.86)), bare(new SphereGeometry(0.15, 10, 8).translate(axle.x, axle.y, -0.86)));
  // A funda, com a pedra que ficou nela.
  add(g, 'lona', bar(tail, v(-3.2, 0.36, 0.24), 0.026, 5), bar(tail, v(-3.2, 0.36, -0.24), 0.026, 5), bare(new SphereGeometry(0.46, 12, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(-3.1, 0.46, 0)));
  add(g, 'muro-claro', bare(new SphereGeometry(0.36, 9, 7).scale(1, 0.92, 1).translate(-3.1, 0.52, 0)));
  return g;
}
