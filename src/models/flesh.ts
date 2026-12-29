/** Um pedaço de corpo: um tubo que passa pelos pontos, com a grossura de cada um. Com `rough` a superfície é irregular, de coisa mole; sem, é lisa. */
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { smooth, v, wild } from './obscuros';
import { bare } from './quadruped';

export type P3 = readonly [x: number, y: number, z: number];
export function flesh(path: readonly P3[], radii: readonly number[], seed = 1, flat = 1, rough = 0.28, sides = 8): BufferGeometry {
  const rings = (path.length - 1) * 3 + 1, curve = new CatmullRomCurve3(path.map((p) => v(...p))), { normals, binormals, tangents } = curve.computeFrenetFrames(rings - 1, false), at: number[] = [], index: number[] = [], c = new Vector3();
  const thick = (k: number) => { const x = k * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(x)); return radii[i]! + (radii[i + 1]! - radii[i]!) * smooth(0, 1, x - i); };
  for (let i = 0; i < rings; i++) {
    curve.getPointAt(i / (rings - 1), c);
    for (let j = 0; j < sides; j++) { const a = (j / sides) * Math.PI * 2, r = thick(i / (rings - 1)) * (1 - rough / 2 + rough * wild(i * 5.1 + j * 2.3 + seed)), n = normals[i]!, b = binormals[i]!, x = Math.cos(a) * r, y = Math.sin(a) * r * flat; at.push(c.x + n.x * x + b.x * y, c.y + n.y * x + b.y * y, c.z + n.z * x + b.z * y); }
  }
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + ((j + 1) % sides); index.push(a, b, a + sides, b, b + sides, a + sides); }
  for (const [ring, way] of [[0, -1], [rings - 1, 1]] as const) {
    const tip = at.length / 3, r = thick(ring ? 1 : 0) * 0.5; curve.getPointAt(ring ? 1 : 0, c).addScaledVector(tangents[ring]!, way * r); at.push(c.x, c.y, c.z);
    for (let j = 0; j < sides; j++) { const a = ring * sides + j, b = ring * sides + ((j + 1) % sides); if (way > 0) index.push(tip, a, b); else index.push(tip, b, a); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  return bare(g);
}
