/**
 * A frente de um morro de pedra: camadas de rocha deitadas, cada uma mais recuada que a de baixo, com relva em cima delas; e, ao pé, o que caiu e o mato que
 * cresceu no meio. De frente para +z, com a origem no chão, no meio da frente.
 */
import type { AsciiMaterialDef } from 'glifo3d';
import { type BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Crag, crest, face, lip } from '../world/crags';
import { Kit } from './kit';
import { boulder, bush, grass } from './nature';

/** A mesma pedra das soltas, com o contorno de cada camada: na sombra é ele que separa uma da outra. */
export const CRAG_MATERIALS: Record<string, AsciiMaterialDef> = {
  penhasco: { glyphs: '.:~=+*oxs0%#8@', color: '#a29d9a', ink: [0.06, 1], gamma: 1.1, variety: 1.3, fill: 0.32, shade: 1, contour: 0.75, crease: 0.55, inner: 0.7, pattern: { kind: 'cells', size: [0.9, 0.26], strength: 0.75, relief: 1, grain: 0.8, tint: '#7c8372' } },
  'penhasco-neve': { glyphs: '.:~=+*oxs0%#8@', color: '#b3c0d6', ink: [0.06, 1], gamma: 1.15, variety: 1.2, fill: 0.34, shade: 1, contour: 0.75, crease: 0.55, inner: 0.7, pattern: { kind: 'cells', size: [0.9, 0.26], strength: 0.75, relief: 1, grain: 0.8, tint: '#7f8fb0' } },
};
/** O que é relva em cima da rocha: quem monta troca pelo chão dali. */
export const TURF = 'relva';
const wild = (n: number): number => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

/** Pedra solta, moita e capim são feitos uma vez só, em tamanho de um metro; cada morro usa cópias deles, viradas e esticadas. */
interface Stock { readonly stones: readonly BufferGeometry[]; readonly bushes: readonly Group[]; readonly tufts: readonly Group[] }
let stock: Stock | null = null;
/** Chame na abertura: são uns vinte milésimos de segundo que não podem cair no meio de uma corrida. */
export const stockUp = (): Stock => (stock ??= { stones: [3, 8, 14, 21, 33, 47].map((s) => boulder(new Vector3(), new Vector3(1.25, 0.9, 1), s)), bushes: [4, 9, 16].map((s) => bush(s, 0.42)), tufts: [5, 12, 18].map((s) => grass(s, 0.36, 7, 'capim-seco')) });

/** Um morro, com uma pausa a cada bloco. */
export function* crag(c: Crag): Generator<void, Group> {
  const store = stockUp(), m = new Matrix4(), kit = new Kit(), stones: BufferGeometry[] = [], out = new Group(), q = (k: number) => wild(c.seed * 1.7 + k), at = (a: number, s: number, y: number) => new Vector3(a, y, -lip(c, a) - s);
  const LAYER = 1.05, layers = Math.max(1, Math.round((c.tall * 1.1) / LAYER));
  for (let k = 0, n = 0; k < layers; k++) for (let a = -c.wide + 0.7 * q(k * 31); a < c.wide; ) {
    // Blocos largos e baixos. O de cima nunca começa onde o de baixo começa.
    if (n % 4 === 3) yield;
    const long = 1.3 + 1.9 * q(++n * 13), r = (i: number) => q(n * 13 + i), mid = a + long / 2, h = Math.min(crest(c, mid), 0.12 + crest(c, a), 0.12 + crest(c, a + long)), rows = Math.max(1, Math.round(h / LAYER)), deep = face(h);
    a += long * (0.86 + 0.1 * r(1));
    if (h < 0.5 || k >= rows || (k < rows - 1 && r(2) < 0.13)) continue;
    const last = k === rows - 1, y1 = (h * (k + 1)) / rows + (last ? -0.05 : 0.22 * (r(3) - 0.5)), y0 = Math.max(-0.25, y1 - 1.9), s0 = (deep * k) / rows - 0.16 + 0.42 * r(4), s1 = last ? deep * 1.12 + 0.35 : (deep * (k + 1)) / rows + 0.9;
    const x0 = mid - long / 2, x1 = mid + long / 2, cut = 0.24 + 0.36 * r(5), cut2 = 0.24 + 0.36 * r(6), bend = 0.34 * (r(7) - 0.4);
    // Quinas cortadas: uma pega o sol, a outra fica na sombra. A face de fora se inclina para trás.
    const ring = (y: number, inn: number, tilt: number): Vector3[] => [[x0 + inn * 0.4, s0 + cut + inn], [x0 + cut + inn * 0.3, s0 + inn], [mid + bend, s0 - 0.12 + inn], [x1 - cut2 - inn * 0.3, s0 + inn], [x1 - inn * 0.4, s0 + cut2 + inn], [x1 - inn * 0.4, s1], [x0 + inn * 0.4, s1]].map(([x, s], i) => at(x!, s!, y - (i < 5 ? tilt : 0)));
    const low = ring(y0, -0.1, 0), mid1 = ring(y1 - 0.16 - 0.14 * r(8), 0.05, 0), high = ring(y1, 0.2 + 0.12 * r(9), last ? 0.02 : 0.07);
    for (const [p, w] of [[low, mid1], [mid1, high]] as const) p.forEach((from, i) => { const j = (i + 1) % p.length; if (i !== 5) kit.face('penhasco', [from, p[j]!, w[j]!, w[i]!]); });
    kit.face(last || r(10) < 0.55 ? TURF : 'penhasco', high);
    // Mato nas prateleiras.
    if (!last && r(11) < 0.3) out.add(place(r(12) < 0.4 ? store.bushes : store.tufts, n + c.seed, 0.75 + 0.4 * r(5), at(mid, s0 + 0.55, y1 - 0.05)));
  }
  // O que caiu: pedras grandes encostadas, e as miúdas espalhadas à frente.
  for (let i = 0; i < c.wide * 1.7; i++) {
    if (i % 5 === 4) yield;
    const r = (k: number) => q(900 + i * 9 + k), a = c.wide * 0.94 * (2 * r(0) - 1), h = crest(c, a), big = r(1) < 0.4 && h > 1, s = big ? 0.3 + 0.32 * r(2) : 0.11 + 0.14 * r(2);
    const p = at(a, big ? 0.12 - 0.25 * r(3) : -0.15 - 1.5 * r(3) ** 2, s * 0.25);
    stones.push(store.stones[(c.seed + i) % store.stones.length]!.clone().applyMatrix4(m.makeRotationY(6.28 * r(4)).scale(new Vector3(s, s, s)).setPosition(p)));
    if (r(5) < 0.22) out.add(place(r(6) < 0.45 ? store.bushes : store.tufts, i + c.seed, 0.85 + 0.45 * r(7), at(a + 0.5, -0.1 - 0.5 * r(8), 0)));
  }
  yield;
  out.add(...kit.build(), new Mesh(mergeGeometries(stones), Object.assign(new MeshBasicMaterial(), { name: 'penhasco' })));
  return out;
}
const place = (from: readonly Group[], seed: number, size: number, p: Vector3): Group => { const g = from[seed % from.length]!.clone(); g.position.copy(p); g.rotation.y = seed * 2.4; g.scale.setScalar(size); return g; };
