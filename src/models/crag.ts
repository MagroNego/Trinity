/**
 * A frente de um morro de pedra: pedras grandes amontoadas na encosta e, ao pé, o que rolou e o mato que cresceu no meio. De frente para +z, com a origem no chão,
 * no meio da frente.
 */
import type { AsciiMaterialDef } from 'glifo3d';
import { type BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Crag, crest, face, lip } from '../world/crags';
import { boulder, bush, grass } from './nature';

/** A mesma pedra das soltas, com o contorno de cada camada: na sombra é ele que separa uma da outra. */
export const CRAG_MATERIALS: Record<string, AsciiMaterialDef> = {
  penhasco: { glyphs: '.:~=+*oxs0%#8@', color: '#a29d9a', ink: [0.06, 1], gamma: 1.1, variety: 1.3, fill: 0.32, shade: 1, contour: 0.75, crease: 0.55, inner: 0.7, pattern: { kind: 'cells', size: [0.9, 0.26], strength: 0.75, relief: 1, grain: 0.8, tint: '#7c8372' } },
  'penhasco-neve': { glyphs: '.:~=+*oxs0%#8@', color: '#b3c0d6', ink: [0.06, 1], gamma: 1.15, variety: 1.2, fill: 0.34, shade: 1, contour: 0.75, crease: 0.55, inner: 0.7, pattern: { kind: 'cells', size: [0.9, 0.26], strength: 0.75, relief: 1, grain: 0.8, tint: '#7f8fb0' } },
};
const wild = (n: number): number => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };

/** Pedra solta, moita e capim são feitos uma vez só, em tamanho de um metro; cada morro usa cópias deles, viradas e esticadas. */
interface Stock { readonly stones: readonly BufferGeometry[]; readonly bushes: readonly Group[]; readonly tufts: readonly Group[] }
let stock: Stock | null = null;
/** Chame na abertura: são uns vinte milésimos de segundo que não podem cair no meio de uma corrida. */
export const stockUp = (): Stock => (stock ??= { stones: [3, 8, 14, 21, 33, 47, 58, 64].map((s) => boulder(new Vector3(), new Vector3(1.25, 1, 1), s)), bushes: [4, 9, 16].map((s) => bush(s, 0.42)), tufts: [5, 12, 18].map((s) => grass(s, 0.36, 7, 'capim-seco')) });

/**
 * Um morro, com uma pausa a cada pedra. Nada nele é parede: são pedras grandes amontoadas, meio enterradas na subida, cada uma virada para um lado. As de baixo
 * são as maiores e saem mais para a frente; as de cima se deitam na relva. Onde não há pedra, o que se vê é a própria encosta.
 */
export function* crag(c: Crag): Generator<void, Group> {
  const store = stockUp(), stones: BufferGeometry[] = [], out = new Group(), q = (k: number) => wild(c.seed * 1.7 + k), at = (a: number, s: number, y: number) => new Vector3(a, y, -lip(c, a) - s);
  const m = new Matrix4(), turn = new Quaternion(), lean = new Quaternion(), RIGHT = new Vector3(1, 0, 0), UPRIGHT = new Vector3(0, 1, 0);
  let n = 0, tries = 0;
  /** `size` é a meia largura, em metros; `sunk`, quanto dela fica dentro do chão. */
  const lay = (a: number, s: number, y: number, size: number, tall: number, tip: number) => {
    const r = (k: number) => q(500 + n * 11 + k);
    turn.setFromAxisAngle(UPRIGHT, 6.28 * r(0)).premultiply(lean.setFromAxisAngle(RIGHT, tip));
    m.compose(at(a, s, y), turn, new Vector3(size * (0.95 + 0.3 * r(1)), size * tall, size * (0.85 + 0.25 * r(2))));
    stones.push(store.stones[(c.seed + n++) % store.stones.length]!.clone().applyMatrix4(m));
  };
  // De baixo para cima, em fileiras frouxas: a pedra de cima fica no vão das de baixo, e nenhuma passa muito da linha do morro.
  for (let k = 0; k < 4; k++) for (let a = -c.wide * 0.98 + 1.6 * q(k * 17); a < c.wide; ) {
    const base = 60 + ++tries * 9, r = (i: number) => q(base + i), h = crest(c, a), size = (0.72 + 0.62 * r(0) + 0.13 * Math.min(4, h)) * (1 - 0.13 * k), y = 0.2 + k * 0.92, deep = face(h);
    const here = a + size * 0.4;
    a += size * (1.15 + 0.75 * r(1));
    if (h < 0.55 || y > h - 0.35 || r(2) < 0.06 + 0.07 * k) continue;
    yield;
    // Mais no alto, mais para o fundo; e o topo dela nunca sobe mais que um palmo acima do morro.
    lay(here, Math.min(deep * 1.05, (deep * y) / h + 0.1 + 0.55 * (r(3) - 0.4)), Math.min(y, h + 0.2 - size * 0.75), size, 0.84 + 0.22 * r(4), -0.14 - 0.24 * r(5));
    if (r(6) < 0.24) out.add(place(r(7) < 0.4 ? store.bushes : store.tufts, n + c.seed, 0.8 + 0.4 * r(5), at(here + size * 0.9, (deep * y) / h - 0.1, Math.max(0, y - 0.35))));
  }
  // O que rolou: umas poucas pedras soltas à frente, cada vez menores, e mato no meio delas.
  for (let i = 0; i < c.wide * 1.3; i++) {
    if (i % 4 === 3) yield;
    const r = (k: number) => q(900 + i * 9 + k), a = c.wide * 0.94 * (2 * r(0) - 1), far = r(3) ** 2, s = (0.16 + 0.26 * r(2)) * (1 - 0.45 * far);
    lay(a, -0.5 - 1.7 * far, s * 0.2, s, 0.8 + 0.2 * r(4), 0);
    if (r(5) < 0.26) out.add(place(r(6) < 0.45 ? store.bushes : store.tufts, i + c.seed, 0.85 + 0.45 * r(7), at(a + 0.5, -0.4 - 0.5 * r(8), 0)));
  }
  yield;
  if (stones.length) out.add(new Mesh(mergeGeometries(stones), Object.assign(new MeshBasicMaterial(), { name: 'penhasco' })));
  return out;
}
const place = (from: readonly Group[], seed: number, size: number, p: Vector3): Group => { const g = from[seed % from.length]!.clone(); g.position.copy(p); g.rotation.y = seed * 2.4; g.scale.setScalar(size); return g; };
