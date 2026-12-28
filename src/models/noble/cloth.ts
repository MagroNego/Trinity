/** As contas do pano que se repetem a cada quadro, feitas direto nos vetores de números: é o que mais pesava no processador num quadro comum. */
import type { BufferAttribute } from 'three';

const numbers = (a: BufferAttribute) => a.array as Float32Array;

/** A normal de cada vértice, pela média das faces em volta. É a mesma conta de `BufferGeometry.computeVertexNormals`. */
export function normals(position: BufferAttribute, index: ArrayLike<number>, normal: BufferAttribute): void {
  const p = numbers(position), n = numbers(normal);
  n.fill(0);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i]! * 3, b = index[i + 1]! * 3, c = index[i + 2]! * 3;
    const ux = p[c]! - p[b]!, uy = p[c + 1]! - p[b + 1]!, uz = p[c + 2]! - p[b + 2]!, vx = p[a]! - p[b]!, vy = p[a + 1]! - p[b + 1]!, vz = p[a + 2]! - p[b + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a]! += x; n[a + 1]! += y; n[a + 2]! += z;
    n[b]! += x; n[b + 1]! += y; n[b + 2]! += z;
    n[c]! += x; n[c + 1]! += y; n[c + 2]! += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.sqrt(n[i]! * n[i]! + n[i + 1]! * n[i + 1]! + n[i + 2]! * n[i + 2]!) || 1;
    n[i]! /= l; n[i + 1]! /= l; n[i + 2]! /= l;
  }
  normal.needsUpdate = true;
}

/** O forro: o mesmo pano, `thick` metros para dentro. */
export function inset(outer: BufferAttribute, normal: BufferAttribute, thick: number, inner: BufferAttribute): void {
  const p = numbers(outer), n = numbers(normal), out = numbers(inner);
  for (let i = 0; i < p.length; i++) out[i] = p[i]! - n[i]! * thick;
  inner.needsUpdate = true;
}

/** Pontos presos num pano de `width` colunas: cada um guarda em que quadradinho está, e o quanto de cada quina. */
export class Pinned {
  private readonly corner: Uint32Array;
  private readonly weight: Float32Array;
  constructor(spots: readonly { c: number; r: number; u: number; v: number }[], private readonly width: number) {
    this.corner = Uint32Array.from(spots, ({ c, r }) => (r * width + c) * 3);
    this.weight = Float32Array.from(spots.flatMap(({ u, v }) => [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]));
  }
  /** Leva todos para onde o pano está, `lift` metros acima dele. */
  ride(cloth: BufferAttribute, facing: BufferAttribute, lift: number, position: BufferAttribute, normal: BufferAttribute): void {
    const { corner, weight } = this, p = numbers(cloth), n = numbers(facing), op = numbers(position), on = numbers(normal), right = 3, under = this.width * 3;
    for (let i = 0; i < corner.length; i++) {
      const a = corner[i]!, b = a + right, c = a + under, d = c + right, o = i * 3, wa = weight[i * 4]!, wb = weight[i * 4 + 1]!, wc = weight[i * 4 + 2]!, wd = weight[i * 4 + 3]!;
      let x = n[a]! * wa + n[b]! * wb + n[c]! * wc + n[d]! * wd, y = n[a + 1]! * wa + n[b + 1]! * wb + n[c + 1]! * wc + n[d + 1]! * wd, z = n[a + 2]! * wa + n[b + 2]! * wb + n[c + 2]! * wc + n[d + 2]! * wd;
      const l = Math.sqrt(x * x + y * y + z * z) || 1;
      x /= l; y /= l; z /= l;
      op[o] = p[a]! * wa + p[b]! * wb + p[c]! * wc + p[d]! * wd + x * lift;
      op[o + 1] = p[a + 1]! * wa + p[b + 1]! * wb + p[c + 1]! * wc + p[d + 1]! * wd + y * lift;
      op[o + 2] = p[a + 2]! * wa + p[b + 2]! * wb + p[c + 2]! * wc + p[d + 2]! * wd + z * lift;
      on[o] = x; on[o + 1] = y; on[o + 2] = z;
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
}
