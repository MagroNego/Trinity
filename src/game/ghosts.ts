/**
 * Vultos que ficam para trás na investida: a pose dele naquele instante, congelada e feita só de luz, que se desfaz.
 * A malha é tirada do corpo já animado, uma vez por vulto; nada é criado durante a luta.
 */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, type Mesh, type Object3D, type SkinnedMesh, Vector3 } from 'three';
import type { AsciiEngine } from '../engine';
import { part } from '../models/lamps';

const POOL = 4, LIFE = 0.42;
const at = new Vector3();

interface Ghost { mesh: Mesh; left: number; life: number }

export class Ghosts {
  private readonly parts: { mesh: Mesh; from: number; count: number }[] = [];
  private readonly ghosts: Ghost[] = [];
  private next = 0;

  constructor(private readonly engine: AsciiEngine, who: Object3D) {
    const index: number[] = [];
    let total = 0;
    who.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !m.geometry.getAttribute('position')) return;
      const { count } = m.geometry.getAttribute('position'), own = m.geometry.index;
      for (let i = 0; i < (own?.count ?? count); i++) index.push((own ? own.getX(i) : i) + total);
      this.parts.push({ mesh: m, from: total, count });
      total += count;
    });
    // Normal para cima em tudo: o vulto não recebe luz, só tem a dele.
    const up = new Float32Array(total * 3).map((_, i) => (i % 3 === 1 ? 1 : 0));
    for (let i = 0; i < POOL; i++) {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3).setUsage(DynamicDrawUsage));
      g.setAttribute('normal', new BufferAttribute(up, 3));
      g.setIndex(index);
      const mesh = part(g, 'fantasma');
      mesh.frustumCulled = false;
      engine.add(mesh, { layer: 'character', material: 'fantasma', castShadow: false });
      mesh.visible = false;
      this.ghosts.push({ mesh, left: 0, life: LIFE });
    }
  }

  /** Deixa um vulto na pose de agora, por `life` segundos. */
  leave(life = LIFE): void {
    const g = this.ghosts[this.next]!, p = g.mesh.geometry.getAttribute('position') as BufferAttribute, out = p.array as Float32Array;
    this.next = (this.next + 1) % POOL;
    for (const { mesh, from, count } of this.parts) {
      const src = mesh.geometry.getAttribute('position');
      let hidden = false;
      for (let o: Object3D | null = mesh; o; o = o.parent) hidden ||= !o.visible;
      const skinned = (mesh as SkinnedMesh).isSkinnedMesh ? (mesh as SkinnedMesh) : null;
      for (let i = 0; i < count; i++) {
        if (hidden || i >= src.count) at.set(0, -50, 0);
        else {
          at.fromBufferAttribute(src, i);
          if (skinned) skinned.applyBoneTransform(i, at);
          at.applyMatrix4(mesh.matrixWorld);
        }
        at.toArray(out, (from + i) * 3);
      }
    }
    p.needsUpdate = true;
    g.left = g.life = life;
    g.mesh.visible = true;
  }

  update(dt: number): void {
    for (const g of this.ghosts) {
      if (g.left <= 0) continue;
      g.left -= dt;
      g.mesh.visible = g.left > 0;
      const k = 1 - Math.max(0, g.left) / g.life;
      this.engine.look(g.mesh, { color: '#4a86ff', flash: 0.35 * k, vanish: 0.3 + 0.7 * k ** 1.4 });
    }
  }
  clear(): void { for (const g of this.ghosts) { g.left = 0; g.mesh.visible = false; } }
  /** Um deles à vista, para a placa de vídeo já conhecer o material. */
  warm(): void { this.leave(); this.engine.look(this.ghosts[0]!.mesh, { vanish: 0.5 }); }
}
