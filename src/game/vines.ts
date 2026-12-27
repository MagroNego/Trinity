/**
 * O elo à vista: um fio de seiva que sai do cajado do druida e entra no peito de cada árvore por quem ele canta. É o que conta ao jogador quem está
 * segurando quem; morto o druida, o fio recua para a árvore e se apaga.
 */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, type Mesh, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from '../models/lamps';

export const VINE_MATERIAL: AsciiMaterialDef = { glyphs: '*x8@', color: '#8fdc6a', core: '#f6ffe2', ink: [0.9, 1], variety: 0, contour: 0, crease: 0, glow: 2 };
const STEPS = 30, A = new Vector3(), B = new Vector3(), C = new Vector3(), SIDE = new Vector3();

class Vine {
  readonly mesh: Mesh;
  private readonly array = new Float32Array(STEPS * 6);
  /** Quanto do fio existe, de 0 a 1, e de que ponta ele recua. */
  grown = 0;
  from = new Vector3();
  to = new Vector3();
  owner: object | null = null;
  constructor() {
    const g = new BufferGeometry(), index: number[] = [];
    for (let i = 0; i + 1 < STEPS; i++) { const a = i * 2; index.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); }
    g.setAttribute('position', new BufferAttribute(this.array, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.array.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setIndex(index);
    this.mesh = part(g, 'elo-seiva');
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  /** Um arco baixo, que ondula devagar, com contas que correm do druida para a árvore. */
  private spot(u: number, time: number, out: Vector3): Vector3 {
    out.copy(this.from).lerp(this.to, u);
    const mid = Math.sin(Math.PI * u), long = this.from.distanceTo(this.to);
    SIDE.copy(this.to).sub(this.from).setY(0).normalize();
    out.x += SIDE.z * mid * 0.32 * Math.sin(u * 7 - time * 2.4);
    out.z -= SIDE.x * mid * 0.32 * Math.sin(u * 7 - time * 2.4);
    out.y += mid * (0.12 * long - 0.35);
    return out;
  }
  draw(view: Vector3, time: number): void {
    this.mesh.visible = this.grown > 0.02;
    if (!this.mesh.visible) return;
    const first = this.owner ? 0 : 1 - this.grown, last = this.owner ? this.grown : 1;
    for (let i = 0; i < STEPS; i++) {
      const s = i / (STEPS - 1), u = first + (last - first) * s;
      this.spot(u, time, A);
      this.spot(Math.min(1, u + 0.02), time, B);
      if (u > 0.97) { this.spot(u - 0.02, time, B); B.lerp(A, 2); }
      C.copy(B).sub(A).cross(view).normalize();
      const bead = Math.max(0, Math.sin(u * 26 - time * 9)) ** 3, wide = 0.046 + 0.07 * bead * Math.sin(Math.PI * Math.min(1, s * 0.94 + 0.03));
      A.addScaledVector(C, -wide).toArray(this.array, i * 6);
      A.addScaledVector(C, 2 * wide).toArray(this.array, i * 6 + 3);
    }
    this.mesh.geometry.getAttribute('position').needsUpdate = true;
  }
}

export interface Tie { owner: object; from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } }

export class Vines {
  readonly object = new Group();
  private readonly list = Array.from({ length: 6 }, () => new Vine());
  constructor() { this.object.add(...this.list.map((v) => v.mesh)); }
  /** Os elos deste quadro. Quem não veio desta vez recua para a árvore até sumir. */
  update(ties: readonly Tie[], view: Vector3, dt: number, time: number): void {
    for (const v of this.list) if (v.owner && !ties.some((t) => t.owner === v.owner)) v.owner = null;
    for (const t of ties) {
      let v = this.list.find((o) => o.owner === t.owner);
      if (!v) { v = this.list.find((o) => !o.owner && o.grown <= 0.02); if (!v) continue; v.owner = t.owner; v.grown = 0; }
      v.from.copy(t.from as Vector3);
      v.to.copy(t.to as Vector3);
    }
    for (const v of this.list) { v.grown = Math.max(0, Math.min(1, v.grown + (v.owner ? dt / 0.7 : -dt / 0.5))); v.draw(view, time); }
  }
}
