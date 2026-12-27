/** O que há no refúgio: a igreja com o vitral, as barracas de quem vende, a fonte, os varais de luz e o pé da Torre de Babel. */
import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, type Mesh, OctahedronGeometry, Path, PointLight, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { Kit } from './kit';
import { part } from './lamps';

export const HAVEN_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Pedra quente e gasta, lisa de tanto passo: devolve as luzes da praça.
  'praca-ouro': { glyphs: `.,'\`:;=+ox`, color: '#a08f80', ink: [0.1, 0.78], gamma: 1.9, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.46, contour: 0, pattern: { kind: 'cells', size: [0.92, 0.74], strength: 0.95, relief: 0.55, grain: 0.3, tint: '#8a766c' } },
  canal: { glyphs: ` .:~=`, color: '#58bcc8', core: '#e2fbff', ink: [0.16, 0.8], variety: 0.5, shade: 1, fill: 0.55, mirror: 0.72, glow: 0.18, contour: 0, crease: 0, hold: 0.4, detail: { size: [0.34, 0.34, 0.34], strength: 0.5, flow: [0.06, 0, 0.1] } },
  'vitral-azul': { glyphs: '#8%0', color: '#4f7dff', core: '#d5e3ff', ink: [0.85, 1], variety: 0.3, contour: 0, crease: 0, glow: 1.7 },
  'vitral-rosa': { glyphs: '#8%0', color: '#f0628a', core: '#ffdbe4', ink: [0.85, 1], variety: 0.3, contour: 0, crease: 0, glow: 1.6 },
  // O tijolo da torre: fiadas baixas e largas, cozidas ao sol.
  'tijolo-torre': { glyphs: '.:=+oxs8%#', color: '#b98a66', ink: [0.1, 0.95], gamma: 1.2, variety: 0.7, fill: 0.34, shade: 1, contour: 0.5, crease: 0.3, pattern: { kind: 'stones', size: [0.62, 0.24], strength: 0.85, relief: 0.6, tint: '#8e614a' } },
  'friso-torre': { glyphs: '.:=+oxs8', color: '#e3c094', ink: [0.24, 1], variety: 0.4, fill: 0.3, contour: 1, crease: 0.4 },
  'toldo-vinho': { glyphs: '=+x#', color: '#b0455a', ink: [0.4, 1], variety: 0.2, fill: 0.3, contour: 0.8, crease: 0 },
  'toldo-azul': { glyphs: '=+x#', color: '#5479bd', ink: [0.4, 1], variety: 0.2, fill: 0.3, contour: 0.8, crease: 0 },
  'toldo-musgo': { glyphs: '=+x#', color: '#76965a', ink: [0.4, 1], variety: 0.2, fill: 0.3, contour: 0.8, crease: 0 },
  'toldo-claro': { glyphs: '=+x#', color: '#eee2c8', ink: [0.42, 1], variety: 0.2, fill: 0.3, contour: 0.8, crease: 0 },
};

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const box = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new BoxGeometry(w, h, d).translate(x, y, z));
const tube = (x: number, y: number, z: number, top: number, low: number, h: number, sides = 12) => bare(new CylinderGeometry(top, low, h, sides).translate(x, y, z));
const ball = (x: number, y: number, z: number, r: number, tall = 1) => bare(new SphereGeometry(r, 12, 9).scale(1, tall, 1).translate(x, y, z));
const gem = (x: number, y: number, z: number, r: number) => bare(new OctahedronGeometry(r, 0).scale(1, 1.7, 1).translate(x, y, z));
const slab = (s: Shape, z: number, deep: number) => { const g = new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, z); g.clearGroups(); return bare(g); };
/** Vão em arco: reto até `spring`, meia volta por cima. */
const arch = (x: number, low: number, spring: number, half: number): Shape => new Shape().moveTo(x - half, low).lineTo(x + half, low).lineTo(x + half, spring).absarc(x, spring, half, 0, Math.PI, false).lineTo(x - half, low);
/** Moldura em volta de um vão, com `wide` de largura. */
const frame = (x: number, low: number, spring: number, half: number, wide: number): Shape => {
  const s = arch(x, low, spring, half + wide), inner = new Path().moveTo(x - half, low).lineTo(x - half, spring).absarc(x, spring, half, Math.PI, 0, true).lineTo(x + half, low).lineTo(x - half, low);
  s.holes.push(inner);
  return s;
};
const add = (g: Group, material: string, ...parts: BufferGeometry[]): Mesh => { const m = part(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, material); g.add(m); return m; };

/** A igreja, de frente para +z. A origem é o meio da porta, no chão. A torre do sino fica à esquerda de quem olha. */
export function church(): { object: Group; light: PointLight; bell: Group } {
  const object = new Group(), k = new Kit(), w = 2.3, walls = 3.7, ridge = 6.5, long = 5.6;
  const gable = [v(-w, 0, 0), v(w, 0, 0), v(w, walls, 0), v(0, ridge, 0), v(-w, walls, 0)];
  k.prism('reboco', gable.map((p) => p.clone().setZ(-long)), gable);
  k.box('alvenaria', -w - 0.08, 0, -long, w + 0.08, 0.62, 0.08);
  // Contrafortes nas quinas e nas laterais.
  for (const s of [-1, 1]) {
    k.box('alvenaria', s * w - 0.24, 0, -0.2, s * w + 0.24, 2.5, 0.3);
    k.box('muro-claro', s * w - 0.28, 2.5, -0.2, s * w + 0.28, 2.66, 0.36);
    for (const z of [-1.9, -3.7]) k.box('alvenaria', s * (w + 0.18) - 0.2, 0, z - 0.2, s * (w + 0.18) + 0.2, 2.6, z + 0.2);
  }
  const over = 0.3, eave = 0.4, drop = ((ridge - walls) / w) * over;
  for (const s of [-1, 1]) {
    const slope = (y: number) => { const a = [v(0, ridge + y, eave), v(s * (w + over), walls - drop + y, eave), v(s * (w + over), walls - drop + y, -long - eave), v(0, ridge + y, -long - eave)]; return s > 0 ? a : a.reverse(); };
    k.prism('telha', slope(0.02), slope(0.2));
    k.beam('muro-claro', s * (w + over + 0.02), walls - drop + 0.05, 0, ridge + 0.12, eave, 0.24, 0.07);
  }
  // Três degraus, a porta e o arco dela.
  for (let i = 0; i < 3; i++) k.box('muro-claro', -1.25 + i * 0.12, 0, 0, 1.25 - i * 0.12, 0.13 * (i + 1), 0.95 - i * 0.28);
  // A torre: caixa alta, vãos abertos no alto e um telhado de quatro águas.
  const tx = -w - 0.95, tz = -0.9, r = 0.98, top = 7.2, open = 5.2;
  k.box('reboco', tx - r, 0, tz - r, tx + r, open, tz + r);
  k.box('alvenaria', tx - r - 0.07, 0, tz - r - 0.07, tx + r + 0.07, 0.8, tz + r + 0.07);
  k.box('muro-claro', tx - r - 0.1, open, tz - r - 0.1, tx + r + 0.1, open + 0.18, tz + r + 0.1);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.box('reboco', tx + sx * r - (sx > 0 ? 0.34 : 0), open + 0.18, tz + sz * r - (sz > 0 ? 0.34 : 0), tx + sx * r + (sx > 0 ? 0 : 0.34), top, tz + sz * r + (sz > 0 ? 0 : 0.34));
  k.box('escuro', tx - r + 0.1, open + 0.18, tz - r + 0.1, tx + r - 0.1, open + 0.2, tz + r - 0.1);
  k.box('muro-claro', tx - r - 0.14, top, tz - r - 0.14, tx + r + 0.14, top + 0.2, tz + r + 0.14);
  k.taper('telha', tx, tz, top + 0.2, r + 0.2, top + 2.5, 0.06);
  object.add(...k.build());
  add(object, 'muro-claro', slab(frame(0, 0.39, 1.75, 0.68, 0.2), 0, 0.2), slab(frame(tx, 2.1, 3.1, 0.26, 0.12), tz + r, 0.1), ...[-1, 1].map((s) => slab(frame(s * 1.5, 1.5, 2.55, 0.22, 0.11), 0, 0.12)));
  add(object, 'porta', slab(arch(0, 0.39, 1.75, 0.68), 0.02, 0.05));
  add(object, 'ferragem', box(0, 1.35, 0.1, 0.05, 1.9, 0.05), ...[-1, 1].flatMap((s) => [box(s * 0.36, 0.9, 0.09, 0.5, 0.06, 0.04), box(s * 0.36, 1.7, 0.09, 0.5, 0.06, 0.04), ball(s * 0.12, 1.3, 0.12, 0.05)]));
  // As janelas finas acendem de azul; a rosácea, de azul e de rosa, com o miolo de ouro.
  add(object, 'vitral-azul', slab(arch(tx, 2.1, 3.1, 0.26), tz + r + 0.01, 0.04), ...[-1, 1].map((s) => slab(arch(s * 1.5, 1.5, 2.55, 0.22), 0.01, 0.04)));
  const cy = 4.0, R = 1.02, ring = (a: number, b: number) => { const s = new Shape().absarc(0, cy, a, 0, Math.PI * 2, false); s.holes.push(new Path().absarc(0, cy, b, 0, Math.PI * 2, true)); return s; };
  const petal = (i: number, a: number, b: number, share: number) => { const at = (i / 8) * Math.PI * 2, h = (Math.PI / 8) * share, s = new Shape(); s.absarc(0, cy, b, at - h, at + h, false); s.absarc(0, cy, a, at + h * 0.7, at - h * 0.7, true); return s; };
  add(object, 'muro-claro', slab(ring(R + 0.18, R), 0, 0.2), slab(ring(0.34, 0.25), 0, 0.12));
  add(object, 'escuro', slab(new Shape().absarc(0, cy, R, 0, Math.PI * 2, false), 0.005, 0.02));
  add(object, 'vitral-azul', ...[0, 2, 4, 6].map((i) => slab(petal(i, 0.37, R - 0.04, 0.84), 0.03, 0.03)));
  add(object, 'vitral-rosa', ...[1, 3, 5, 7].map((i) => slab(petal(i, 0.37, R - 0.04, 0.84), 0.03, 0.03)));
  add(object, 'janela-acesa', slab(new Shape().absarc(0, cy, 0.24, 0, Math.PI * 2, false), 0.03, 0.04));
  // O sino, solto para balançar, e a estrela no alto da torre.
  const bell = new Group();
  bell.position.set(tx, top - 0.14, tz);
  add(bell, 'gente-ouro', bare(new LatheGeometry([[0, 0], [0.16, -0.04], [0.22, -0.3], [0.27, -0.62], [0.4, -0.86], [0.36, -0.88], [0, -0.8]].map(([x, y]) => new Vector2(x, y)), 14)), ball(0, -0.94, 0, 0.09));
  object.add(bell);
  add(object, 'gente-ouro', gem(tx, top + 2.85, tz, 0.17), bare(new OctahedronGeometry(0.17, 0).scale(1.7, 1, 1).translate(tx, top + 2.85, tz)));
  // A luz do vitral cai na praça.
  const light = new PointLight('#8fa2ff', 9, 9, 1.25);
  light.position.set(0.2, 2.9, 2.6);
  object.add(light);
  return { object, light, bell };
}

/** Barraca de balcão com toldo listrado, de frente para +z. `wares` põe a mercadoria: o balcão fica a 0,98 m, de -1,15 a 1,15. */
export function stall(cloth: 'toldo-vinho' | 'toldo-azul' | 'toldo-musgo'): Group {
  const k = new Kit(), w = 1.35, back = -0.95, front = 0.62, high = 2.86, low = 2.3;
  for (const x of [-w, w]) { k.box('viga', x - 0.05, 0, back - 0.05, x + 0.05, high, back + 0.05); k.box('viga', x - 0.05, 0, front - 0.12, x + 0.05, low, front - 0.02); }
  k.box('tabua', -w + 0.05, 0, -0.3, w - 0.05, 0.9, 0.28);
  k.box('travessa', -w - 0.04, 0.9, -0.38, w + 0.04, 0.98, 0.36);
  // Listras da frente ao fundo, e a franja recortada na beira.
  const N = 9, stripe = (2 * w + 0.36) / N;
  for (let i = 0; i < N; i++) {
    const a = -w - 0.18 + i * stripe, b = a + stripe, m = i % 2 ? 'toldo-claro' : cloth, at = (x: number, y: number) => [v(x, high + y, back - 0.12), v(x, low + y, front + 0.2)] as const;
    const [p, q] = at(a, 0), [r, s] = at(b, 0), up = (o: Vector3) => o.clone().setY(o.y + 0.07);
    k.prism(m, [q, s, r, p].map((o) => o.clone()), [q, s, r, p].map(up));
    k.face(m, [v(a, low - 0.02, front + 0.2), v((a + b) / 2, low - 0.26, front + 0.2), v(b, low - 0.02, front + 0.2), v(b, low + 0.07, front + 0.2), v(a, low + 0.07, front + 0.2)]);
  }
  // Um pano da mesma cor cai na frente do balcão.
  k.box(cloth, -0.8, 0.3, 0.28, 0.8, 0.99, 0.31);
  k.box('toldo-claro', -0.8, 0.24, 0.28, 0.8, 0.31, 0.315);
  return new Group().add(...k.build());
}

const COUNTER = 0.98;
/** Anéis em almofadas, colares em bustos e uma balança. */
export function jewels(): Group {
  const g = new Group(), ring = (x: number, z: number, r = 0.06) => bare(new TorusGeometry(r, 0.018, 5, 14).translate(x, COUNTER + 0.13, z));
  add(g, 'toldo-claro', box(-0.85, COUNTER + 0.03, 0.05, 0.34, 0.06, 0.26), box(-0.38, COUNTER + 0.03, 0.05, 0.34, 0.06, 0.26));
  add(g, 'gente-ouro', ring(-0.93, 0.05), ring(-0.77, 0.05), ring(-0.46, 0.05), ring(-0.3, 0.05), bare(new TorusGeometry(0.1, 0.017, 5, 16).rotateX(1.2).translate(0.2, COUNTER + 0.3, 0.1)), bare(new TorusGeometry(0.1, 0.017, 5, 16).rotateX(1.2).translate(0.55, COUNTER + 0.3, 0.1)),
    // A balança.
    tube(0.98, COUNTER + 0.2, 0, 0.014, 0.02, 0.4), box(0.98, COUNTER + 0.4, 0, 0.36, 0.02, 0.02), tube(0.82, COUNTER + 0.2, 0, 0.09, 0.03, 0.05), tube(1.14, COUNTER + 0.26, 0, 0.09, 0.03, 0.05));
  add(g, 'toldo-vinho', ...[0.2, 0.55].flatMap((x) => [tube(x, COUNTER + 0.17, 0, 0.07, 0.14, 0.34), ball(x, COUNTER + 0.4, 0, 0.07)]));
  add(g, 'vidro-frio', gem(0.2, COUNTER + 0.2, 0.17, 0.035), gem(-0.38, COUNTER + 0.24, 0.05, 0.03));
  add(g, 'vitral-rosa', gem(0.55, COUNTER + 0.2, 0.17, 0.035), gem(-0.85, COUNTER + 0.24, 0.05, 0.03));
  return g;
}
/** Pedras de encaixe, grandes e pequenas, em pratos de madeira. */
export function sockets(): Group {
  const g = new Group(), dish = (x: number) => tube(x, COUNTER + 0.03, 0.02, 0.17, 0.12, 0.06);
  add(g, 'travessa', dish(-0.85), dish(-0.4), dish(0.4), dish(0.85), tube(0, COUNTER + 0.05, -0.05, 0.13, 0.2, 0.1));
  add(g, 'vidro-frio', gem(-0.85, COUNTER + 0.2, 0.02, 0.085), gem(0, COUNTER + 0.38, -0.05, 0.16));
  add(g, 'vitral-rosa', gem(-0.4, COUNTER + 0.18, 0.02, 0.075));
  add(g, 'cristal', gem(0.4, COUNTER + 0.2, 0.02, 0.085));
  add(g, 'vidro-quente', gem(0.85, COUNTER + 0.18, 0.02, 0.075));
  return g;
}
/** Frascos de três cores, um pão e uma cesta de raízes, na bancada da boticária. */
export function vials(): Group {
  const g = new Group(), jar = (x: number, m: string, h = 0.16) => { add(g, m, tube(x, COUNTER + h / 2, 0.04, 0.062, 0.075, h)); add(g, 'travessa', tube(x, COUNTER + h + 0.03, 0.04, 0.03, 0.03, 0.07)); };
  jar(-1.02, 'vidro-quente', 0.2); jar(-0.8, 'vidro-frio'); jar(-0.6, 'vitral-rosa', 0.22); jar(-0.4, 'vidro-frio', 0.13);
  add(g, 'travessa', tube(0.12, COUNTER + 0.05, 0.02, 0.2, 0.15, 0.1), tube(0.78, COUNTER + 0.09, 0.02, 0.24, 0.17, 0.18));
  add(g, 'gente-ouro', ball(0.12, COUNTER + 0.15, 0.02, 0.15));
  add(g, 'lenha', ...[-0.1, 0.02, 0.13].map((x, i) => ball(0.78 + x, COUNTER + 0.22 + 0.03 * (i % 2), 0.02 + 0.06 * (i - 1), 0.085)));
  return g;
}
/** O caldeirão, na trempe, com a sopa acesa por dentro. */
export function cauldron(): Group {
  const g = new Group();
  add(g, 'ferro', ball(0, 0.5, 0, 0.34), tube(0, 0.72, 0, 0.32, 0.3, 0.1), ...[0, 1, 2].map((i) => tube(Math.sin(i * 2.1) * 0.24, 0.16, Math.cos(i * 2.1) * 0.24, 0.025, 0.025, 0.34)));
  add(g, 'vidro-quente', tube(0, 0.775, 0, 0.27, 0.27, 0.02));
  add(g, 'lenha', ...[0, 1, 2, 3].map((i) => bare(new CylinderGeometry(0.05, 0.05, 0.5, 6).rotateZ(Math.PI / 2).rotateY(i * 0.8).translate(0, 0.06, 0))));
  return g;
}
/** Bigorna no cepo. */
export function anvil(): Group {
  const g = new Group();
  add(g, 'lenha', tube(0, 0.24, 0, 0.27, 0.3, 0.48));
  add(g, 'gente-ferro', box(0, 0.54, 0, 0.3, 0.12, 0.24), box(0, 0.64, 0, 0.18, 0.1, 0.16), box(0.02, 0.76, 0, 0.56, 0.15, 0.22), bare(new ConeGeometry(0.1, 0.3, 8).rotateZ(Math.PI / 2).translate(-0.4, 0.77, 0)));
  return g;
}
/** Armadura montada num pau, para quem quiser ver antes de comprar. */
export function armorStand(plate: string, trim: string): Group {
  const g = new Group(), chest = bare(new LatheGeometry([[0.15, 0.86], [0.2, 1.0], [0.25, 1.28], [0.21, 1.44], [0.1, 1.5]].map(([x, y]) => new Vector2(x, y)), 14).scale(1, 1, 0.72));
  add(g, 'viga', tube(0, 0.6, 0, 0.035, 0.035, 1.2, 7), box(0, 0.03, 0, 0.6, 0.06, 0.09), box(0, 0.03, 0, 0.09, 0.06, 0.6));
  add(g, plate, chest, ...[-1, 1].map((s) => ball(s * 0.27, 1.4, 0, 0.125, 0.85)), bare(new SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).translate(0, 1.7, 0)));
  add(g, trim, bare(new TorusGeometry(0.19, 0.02, 5, 18).rotateX(Math.PI / 2).scale(1, 1, 0.74).translate(0, 0.98, 0)), ...[-1, 1].map((s) => bare(new TorusGeometry(0.12, 0.018, 5, 14).rotateX(Math.PI / 2).translate(s * 0.27, 1.36, 0))), box(0, 1.68, 0.13, 0.03, 0.16, 0.03));
  return g;
}

/** Fonte de duas bacias. A água de cada uma sai em `water`, para a cena pôr sem sombra. */
export function fountain(): { object: Group; water: Group } {
  const object = new Group(), water = new Group(), basin = (r: number, y: number, h: number) => new LatheGeometry([[0, y], [r * 0.98, y], [r, y + h * 0.2], [r * 0.92, y + h * 0.35], [r, y + h * 0.8], [r * 1.05, y + h], [r * 0.88, y + h], [r * 0.86, y + h * 0.55], [0, y + h * 0.55]].map(([a, b]) => new Vector2(a, b)), 20).toNonIndexed();
  const low = basin(1.35, 0, 0.6), high = basin(0.62, 1.06, 0.3);
  low.computeVertexNormals();
  high.computeVertexNormals();
  add(object, 'muro-claro', bare(low), bare(high), tube(0, 0.8, 0, 0.15, 0.24, 0.6, 10), tube(0, 1.5, 0, 0.07, 0.11, 0.4, 8));
  add(object, 'gente-ouro', gem(0, 1.86, 0, 0.13));
  add(water, 'canal', tube(0, 0.5, 0, 1.18, 1.18, 0.02, 24), tube(0, 1.28, 0, 0.53, 0.53, 0.02, 18));
  return { object, water };
}

/** Varal de luzes entre dois pontos, com a barriga que o peso faz. */
export function garland(from: Vector3, to: Vector3, count: number, sag = 0.55): Group {
  const g = new Group(), at = (t: number) => from.clone().lerp(to, t).setY(from.y + (to.y - from.y) * t - sag * 4 * t * (1 - t)), lamps = Array.from({ length: count }, (_, i) => at((i + 0.5) / count));
  add(g, 'vidro-quente', ...lamps.map((p) => ball(p.x, p.y - 0.1, p.z, 0.075, 1.25)));
  add(g, 'gente-couro', ...lamps.map((p) => box(p.x, p.y + 0.01, p.z, 0.05, 0.05, 0.05)));
  return g;
}

/** O pé da Torre de Babel, de frente para +z: tambores de tijolo que encolhem, com arcos acesos e a porta grande. */
export function babel(radius: number, tiers = 5): { object: Group; light: PointLight } {
  const object = new Group(), k = new Kit(), core: BufferGeometry[] = [], cornice: BufferGeometry[] = [], glow: BufferGeometry[] = [], dark: BufferGeometry[] = [], frames: BufferGeometry[] = [];
  const turned = (g: BufferGeometry, a: number, r: number) => g.translate(0, 0, r).rotateY(a);
  let y = 0;
  for (let t = 0; t < tiers; t++) {
    const r = radius - 0.68 * t, h = 3.5 - 0.22 * t, n = Math.round(r * 3.2);
    core.push(tube(0, y + h / 2, 0, r * 0.985, r, h, 40));
    cornice.push(tube(0, y + h - 0.12, 0, r + 0.3, r + 0.16, 0.34, 40), tube(0, y + 0.18, 0, r + 0.08, r + 0.14, 0.36, 40));
    // Só a metade que a câmera vê tem arcos. A última fileira ficou por terminar.
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI, half = 0.42 - 0.03 * t;
      if (Math.abs(a) > 1.75 || (t === 0 && Math.abs(a) < 0.3)) continue;
      const low = y + 0.62, spring = y + h * 0.56;
      frames.push(turned(slab(frame(0, low, spring, half, 0.12), -0.12, 0.26), a, r));
      (wild(i * 3 + t * 17) < 0.42 ? glow : dark).push(turned(slab(arch(0, low, spring, half), 0, 0.06), a, r));
      k.within(a + Math.PI / n, Math.sin(a + Math.PI / n) * r, Math.cos(a + Math.PI / n) * r, (b) => b.box('tijolo-torre', -0.17, y + 0.3, -0.1, 0.17, y + h - 0.28, 0.2));
    }
    y += h;
  }
  // No alto, muro pela metade e andaime.
  const r = radius - 0.68 * tiers;
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; k.within(a, Math.sin(a) * r, Math.cos(a) * r, (b) => b.box('tijolo-torre', -0.34, y, -0.2, 0.34, y + 0.5 + 2 * wild(i * 7), 0.2)); }
  for (const a of [-0.9, -0.2, 0.5, 1.2]) k.within(a, Math.sin(a) * (r + 0.5), Math.cos(a) * (r + 0.5), (b) => { b.box('viga', -0.05, y - 0.2, -0.05, 0.05, y + 3.1, 0.05); b.box('viga', -0.7, y + 1.7, -0.04, 0.7, y + 1.8, 0.06); });
  // A porta: três arcos, um dentro do outro, e a luz de dentro.
  const z = radius - 0.12;
  for (let i = 0; i < 4; i++) k.box('friso-torre', -1.7 + 0.16 * i, 0, z, 1.7 - 0.16 * i, 0.14 * (i + 1), z + 1.6 - 0.34 * i);
  add(object, 'friso-torre', ...frames, ...cornice, slab(frame(0, 0.5, 2.0, 1.02, 0.26), z, 0.42), slab(frame(0, 0.5, 2.0, 0.84, 0.18), z, 0.3));
  add(object, 'tijolo-torre', ...core);
  add(object, 'escuro', ...dark);
  add(object, 'janela-acesa', ...glow, slab(arch(0, 0.5, 2.0, 0.84), z + 0.14, 0.03));
  object.add(...k.build());
  const light = new PointLight('#ffc06a', 11, 8, 1.25);
  light.position.set(0, 1.9, radius + 1.5);
  object.add(light);
  return { object, light };
}
