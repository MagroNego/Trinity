/** O que há pelo campo: moinho de vento, ponte caída, boca de mina, placa de estrada, trigal e a árvore que perdeu as folhas. */
import { type Object3D, BoxGeometry, type BufferGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { Kit } from './kit';
import { grass, rocks } from './nature';

export const COUNTRY_MATERIALS: Record<string, AsciiMaterialDef> = {
  trigo: { glyphs: "i!;:'vY*", color: '#d9b25c', ink: [0.3, 0.95], variety: 0.5, contour: 0, crease: 0 },
  // A casca de quem parou no inverno sozinha: clara, para se achar no meio do outono.
  'casca-nua': { glyphs: '.:=+oxs8', color: '#cfc9d8', ink: [0.3, 1], gamma: 1.2, variety: 0.4, fill: 0.3, contour: 0.9, crease: 0.4 },
  // A mina: rocha escura e chão batido, que só a luz dos lampiões e da lanterna acende.
  'pedra-mina': { glyphs: '.:;=+xosS8#', color: '#8a7f8c', ink: [0.08, 0.95], gamma: 1.2, variety: 0.7, fill: 0.32, shade: 1, contour: 0.5, crease: 0.35, pattern: { kind: 'stones', size: [0.66, 0.36], strength: 0.6, relief: 0.7, grain: 0.4, tint: '#6c6078' } },
  'chao-mina': { glyphs: `.,'\`:;=+ox`, color: '#8f7660', ink: [0.08, 0.82], gamma: 1.8, variety: 1.4, shade: 1, fill: 0.28, contour: 0, pattern: { kind: 'tufts', size: [0.6, 0.4], strength: 0.7, relief: 0.4, grain: 0.9, tint: '#6d5a58' } },
  'raiz-viva': { glyphs: '+*o8', color: '#ff9d45', core: '#ffe9b8', ink: [0.7, 1], variety: 0.4, contour: 0, crease: 0, glow: 1.3 },
};

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const add = (g: Group, material: string, ...parts: BufferGeometry[]) => { const m = new Mesh(parts.length > 1 ? mergeGeometries(parts) : parts[0]!, plain(material)); g.add(m); return m; };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export interface Windmill { object: Group; /** Vira as pás, em radianos. */ turn(angle: number): void; /** As pás: o que gira. */ readonly moving: readonly Object3D[] }
/** Torre de pedra e madeira, chapéu de telha e quatro pás de treliça com pano. De frente para +z; a origem é o meio da torre, no chão. */
export function windmill(): Windmill {
  const object = new Group(), k = new Kit(), drum = (y0: number, y1: number, r0: number, r1: number, sides = 12) => bare(new CylinderGeometry(r1, r0, y1 - y0, sides).rotateY(Math.PI / sides).translate(0, (y0 + y1) / 2, 0));
  add(object, 'alvenaria', drum(0, 1.7, 1.75, 1.6));
  add(object, 'reboco', drum(1.7, 5, 1.52, 1.12));
  add(object, 'muro-claro', drum(1.66, 1.84, 1.74, 1.7), drum(4.94, 5.14, 1.3, 1.34));
  add(object, 'telha', drum(5.1, 6.5, 1.46, 0.08));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; k.within(a, 0, 0, (b) => b.beam('viga', 0, 1.8, 0, 4.95, 1.16, 0.13, 0.42)); }
  k.box('porta', -0.42, 0, 1.52, 0.42, 1.62, 1.74);
  k.box('viga', -0.54, 0, 1.56, -0.42, 1.74, 1.8); k.box('viga', 0.42, 0, 1.56, 0.54, 1.74, 1.8); k.box('viga', -0.58, 1.62, 1.56, 0.58, 1.76, 1.82);
  k.box('janela-acesa', -0.2, 3, 1.3, 0.2, 3.5, 1.36); k.box('viga', -0.28, 2.92, 1.3, 0.28, 3, 1.42); k.box('viga', -0.28, 3.5, 1.3, 0.28, 3.58, 1.42);
  k.box('viga', -0.1, 5.16, 0.9, 0.1, 5.36, 2);
  object.add(...k.build());
  const sails = new Group(), s = new Kit(), cloth: BufferGeometry[] = [];
  sails.position.set(0, 5.26, 2);
  for (let i = 0; i < 4; i++) {
    const turned = (g: BufferGeometry) => g.rotateZ((i * Math.PI) / 2), rib: BufferGeometry[] = [bare(new BoxGeometry(0.1, 3.7, 0.09).translate(0, 1.85, 0))];
    for (let r = 0; r < 7; r++) rib.push(bare(new BoxGeometry(0.78, 0.045, 0.05).translate(0.34, 0.75 + r * 0.46, 0)));
    rib.push(bare(new BoxGeometry(0.045, 2.8, 0.05).translate(0.71, 2.13, 0)));
    add(sails, 'viga', ...rib.map(turned));
    // Pano em três das quatro, e rasgado: o moinho está parado há muito tempo.
    if (i !== 2) cloth.push(turned(bare(new BoxGeometry(0.62, i === 1 ? 1.5 : 2.62, 0.02).translate(0.38, i === 1 ? 1.5 : 2.08, 0.045))));
  }
  add(sails, 'toldo-claro', ...cloth);
  s.box('ferragem', -0.14, -0.14, -0.1, 0.14, 0.14, 0.16);
  sails.add(...s.build());
  object.add(sails);
  const turn = (a: number) => { sails.rotation.z = a; };
  turn(0.42);
  return { object, turn, moving: [sails] };
}

/** Ponte que perdeu o meio: as duas pontas, com tábuas quebradas de comprimentos diferentes. No mesmo jeito da inteira. */
export function brokenBridge(length: number, width: number, gap: number): Group {
  const k = new Kit(), w = width / 2, step = 0.19;
  for (const s of [-1, 1]) {
    for (let x = gap / 2, i = 0; x < length / 2; x += step, i++) {
      const short = i < 3 ? 0.55 * wild(i * 3 + s) : 0, from = s * x, to = s * (x + step - 0.02), sag = i < 4 ? -0.05 * (4 - i) * 0.4 : 0;
      k.box(i % 3 === 1 ? 'viga' : 'tabua', Math.min(from, to), -0.055 + sag, -w + short * width * (i % 2), Math.max(from, to), sag, w - short * width * ((i + 1) % 2));
    }
    for (const z of [-w + 0.03, w - 0.03]) {
      const end = gap / 2 + 0.3 * wild(z * 9 + s);
      k.box('viga', Math.min(s * end, s * (length / 2 + 0.05)), -0.19, z - 0.07, Math.max(s * end, s * (length / 2 + 0.05)), -0.055, z + 0.07);
      k.box('viga', s * (length / 2 - 0.12) - 0.05, -0.3, z - 0.05, s * (length / 2 - 0.12) + 0.05, 0.6, z + 0.05);
      if (z > 0 === s > 0) k.box('travessa', Math.min(s * (gap / 2 + 0.5), s * length / 2), 0.46, z - 0.035, Math.max(s * (gap / 2 + 0.5), s * length / 2), 0.54, z + 0.035);
    }
  }
  return new Group().add(...k.build());
}

/** Morro de pedra com a boca escorada de uma mina, trilho saindo e um lampião de cada lado. De frente para +z; a origem é a boca. */
export function mineMouth(): Group {
  const g = new Group(), k = new Kit(), heap = (x: number, z: number, size: number, seed: number, lift = 0) => { const o = rocks(seed, size, 3); o.position.set(x, lift, z); g.add(o); };
  for (const [x, z, s, i] of [[-4.6, -3.4, 2.7, 1], [4.8, -3.6, 2.9, 2], [0, -4.6, 3.3, 3], [-7.6, -2.4, 1.9, 4], [7.8, -2.6, 2, 5], [-2.6, -2, 1.7, 6], [2.7, -2, 1.75, 7], [-5.6, -0.9, 1.1, 8], [5.4, -0.8, 1.2, 9]] as const) heap(x, z, s, i);
  heap(0, -2.7, 2, 12, 2.2);
  k.box('escuro', -1.05, 0, -1.6, 1.05, 2.15, -0.5);
  for (const x of [-1.2, 1.2]) { k.box('viga', x - 0.16, 0, -0.6, x + 0.16, 2.3, 0); k.box('viga', x - 0.13, 0, 0.5, x + 0.13, 2.2, 0.76); }
  k.box('viga', -1.6, 2.3, -0.66, 1.6, 2.62, 0.04); k.box('viga', -1.5, 2.2, 0.46, 1.5, 2.44, 0.8);
  k.box('tabua', -1.4, 2.44, -0.5, 1.4, 2.52, 0.9);
  for (let i = 0; i < 9; i++) k.box('viga', -0.62, 0.01, -0.4 + i * 0.46, 0.62, 0.05, -0.22 + i * 0.46);
  for (const x of [-0.36, 0.36]) k.box('ferragem', x - 0.035, 0.05, -0.6, x + 0.035, 0.11, 3.7);
  g.add(...k.build());
  return g;
}

/** A casa da cisterna: abóbada de pedra meio enterrada, um arco e a escada que desce no escuro. A frente é +z. */
export function cisternHouse(): Group {
  const g = new Group(), k = new Kit(), ARC = 9, half = 1.9;
  // A abóbada, em aduelas de fora a fora.
  for (let n = 0; n < ARC; n++) {
    const at = (r: number, a: number, z: number) => v(Math.cos(a) * r, 0.5 + Math.sin(a) * r, z), a0 = Math.PI * (n / ARC), a1 = Math.PI * ((n + 1) / ARC);
    k.prism('alvenaria', [at(1.35, a0, -2), at(half, a0, -2), at(half, a1, -2), at(1.35, a1, -2)], [at(1.35, a0, 1.5), at(half, a0, 1.5), at(half, a1, 1.5), at(1.35, a1, 1.5)]);
    k.prism('muro-claro', [at(1.25, a0, 1.5), at(half + 0.14, a0, 1.5), at(half + 0.14, a1, 1.5), at(1.25, a1, 1.5)], [at(1.25, a0, 1.78), at(half + 0.14, a0, 1.78), at(half + 0.14, a1, 1.78), at(1.25, a1, 1.78)]);
  }
  for (const s of [-1, 1]) { k.box('alvenaria', Math.min(s * 1.35, s * half), 0, -2, Math.max(s * 1.35, s * half), 0.52, 1.5); k.box('muro-claro', Math.min(s * 1.25, s * 2.04), 0, 1.5, Math.max(s * 1.25, s * 2.04), 0.52, 1.8); k.box('alvenaria', s * 2.7 - 0.7, 0, 1.2, s * 2.7 + 0.7, 0.62, 1.6); }
  k.box('escuro', -1.34, 0, 0.1, 1.34, 1.8, 0.3);
  // Degraus que somem lá dentro.
  for (let n = 0; n < 4; n++) k.box('muro-claro', -1.24, 0, 0.3 + n * 0.36, 1.24, 0.03 + n * 0.045, 0.62 + n * 0.36);
  const heap = (x: number, z: number, size: number, seed: number) => { const o = rocks(seed, size, 3); o.position.set(x, 0, z); g.add(o); };
  heap(-2.9, -0.6, 0.9, 4); heap(2.9, -0.9, 1.1, 7); heap(-1.6, -2.4, 1, 9); heap(1.4, -2.6, 0.9, 11);
  g.add(...k.build());
  return g;
}

/** A corda que desce do céu: presa num anel de pedras que boiam, com nós para subir. */
export function skyRope(): Group {
  const g = new Group(), k = new Kit();
  for (let i = 0; i < 34; i++) { const y = i * 0.24, sway = 0.07 * Math.sin(i * 0.5); k.box(i % 4 === 3 ? 'viga' : 'linho', sway - (i % 4 === 3 ? 0.09 : 0.035), y, -(i % 4 === 3 ? 0.09 : 0.035), sway + (i % 4 === 3 ? 0.09 : 0.035), y + 0.25, i % 4 === 3 ? 0.09 : 0.035); }
  g.add(...k.build());
  // Os cacos que não acabaram de subir: menores e mais altos para dentro.
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 2.4 - 0.12 * i, o = rocks(20 + i, 0.32 + 0.3 * wild(i + 4), 2); o.position.set(Math.cos(a) * r, 0.5 + 0.62 * i, Math.sin(a) * r); g.add(o); }
  return g;
}
/** Uma arca, com a tampa solta para abrir. A frente é +z; a origem é o meio dela, no chão. */
export function chestBox(): { object: Group; lid: Group } {
  const object = new Group(), lid = new Group(), box = new Kit(), top = new Kit();
  box.box('movel', -0.52, 0, -0.31, 0.52, 0.46, 0.31);
  for (const x of [-0.36, 0.28]) box.box('gente-ouro', x, 0, 0.3, x + 0.09, 0.47, 0.34);
  lid.position.set(0, 0.46, -0.31);
  top.box('movel', -0.54, 0, 0, 0.54, 0.14, 0.64);
  for (const x of [-0.36, 0.28]) top.box('gente-ouro', x, -0.01, 0.03, x + 0.09, 0.16, 0.66);
  lid.add(...top.build());
  object.add(lid, ...box.build());
  return { object, lid };
}

/** Placa de estrada: um poste e uma tábua para cada lado da lista, de -1 (esquerda) a 1 (direita). */
export function signpost(...ways: readonly number[]): Group {
  const k = new Kit();
  k.box('viga', -0.07, 0, -0.07, 0.07, 1.75, 0.07);
  ways.forEach((w, i) => { const y = 1.5 - i * 0.3, s = Math.sign(w) || 1; k.box('tabua', Math.min(0, s * 0.95), y - 0.11, 0.07, Math.max(0, s * 0.95), y + 0.11, 0.13); k.box('tabua', s * 0.95 - 0.09, y - 0.06, 0.07, s * 0.95 + 0.09, y + 0.06, 0.13); });
  return new Group().add(...k.build());
}

/** Um pedaço de trigal, em linhas: `wide` por `deep` metros, com a origem no meio. `hole` diz onde não nasce. */
export function wheat(wide: number, deep: number, hole: (x: number, z: number) => boolean = () => false): Group {
  const g = new Group(), out: BufferGeometry[] = [], kinds = [1, 2, 3, 4].map((i) => (grass(i * 7, 0.72, 6).children[0] as Mesh).geometry);
  for (let z = -deep / 2, r = 0; z < deep / 2; z += 0.62, r++) for (let x = -wide / 2; x < wide / 2; x += 0.5) {
    const i = Math.round(x * 31 + r * 97), px = x + 0.16 * (wild(i) - 0.5), pz = z + 0.12 * (wild(i + 5) - 0.5);
    if (hole(px, pz)) continue;
    const s = 0.85 + 0.35 * wild(i + 9), q = kinds[Math.abs(i) % 4]!;
    out.push((q.index ? q.toNonIndexed() : q.clone()).rotateY(wild(i + 3) * 6.28).scale(s, s * 1.15, s).translate(px, 0, pz));
  }
  add(g, 'trigo', mergeGeometries(out));
  return g;
}

/** A única árvore sem folhas: tronco grosso e galhos que se dividem até o fim, com as raízes para fora do chão. */
export function bareTree(height = 6.4): Group {
  const g = new Group(), wood: BufferGeometry[] = [], h = height, limb = (points: Vector3[], r0: number, r1: number) => {
    const curve = new CatmullRomCurve3(points), t = new TubeGeometry(curve, 10, 1, 7), p = t.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 8) / 10, c = curve.getPoint(k), r = r0 + (r1 - r0) * k; p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r); }
    t.computeVertexNormals();
    wood.push(bare(t));
  };
  limb([v(0, -0.1, 0), v(0.12, h * 0.16, 0), v(-0.08, h * 0.34, 0.04), v(0.06, h * 0.5, 0)], 0.42, 0.24);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3, far = 1.5 + 1.6 * wild(i); limb([v(Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2), v(Math.cos(a) * far * 0.45, 0.2, Math.sin(a) * far * 0.45), v(Math.cos(a + 0.2) * far, 0.02, Math.sin(a + 0.2) * far)], 0.16, 0.05); }
  const grow = (from: Vector3, way: Vector3, long: number, r: number, depth: number, seed: number) => {
    const side = v(wild(seed) - 0.5, wild(seed + 1) - 0.25, wild(seed + 2) - 0.5).multiplyScalar(long * 0.45), mid = from.clone().addScaledVector(way, long * 0.5).add(side), end = from.clone().addScaledVector(way, long).add(side.multiplyScalar(0.4));
    limb([from, mid, end], r, r * 0.45);
    if (!depth) return;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + wild(seed + i * 7) * 2, next = way.clone().multiplyScalar(0.72).add(v(Math.cos(a) * 0.72, 0.28, Math.sin(a) * 0.72)).normalize(); grow(end.clone().lerp(mid, 0.25 * i), next, long * 0.66, r * 0.5, depth - 1, seed * 3 + i + 11); }
  };
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.5; grow(v(0.03, h * (0.36 + 0.035 * i), 0), v(Math.cos(a), 0.85, Math.sin(a)).normalize(), h * 0.24, 0.15, 2, i + 3); }
  add(g, 'casca-nua', ...wood);
  return g;
}
