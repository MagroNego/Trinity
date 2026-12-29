/**
 * Vultos que ficam para trás na investida: a pose dele naquele instante, congelada e feita só de luz, que se desfaz.
 * O corpo inteiro é uma malha só, com um osso para cada osso dele e para cada peça solta. Deixar um vulto é copiar as matrizes da hora: quem
 * dobra a malha é a placa de vídeo. Só o pano, que o jogo recorta a cada quadro, leva os vértices junto.
 */
import { Bone, BufferAttribute, BufferGeometry, DynamicDrawUsage, Matrix4, type Mesh, type Object3D, Skeleton, SkinnedMesh, Vector3 } from 'three';
import type { AsciiEngine } from '../engine';
import { part } from '../models/lamps';

const POOL = 4, LIFE = 0.42;
const at = new Vector3(), before = new Matrix4(), bone = new Matrix4();

/** Um esqueleto que ninguém anima: fica na pose em que foi escrito. */
class Frozen extends Skeleton { override update(): void {} }
/** Um pedaço do corpo dele: que vértices ocupa na malha do vulto, e a partir de que osso. */
interface Piece { mesh: Mesh; skinned: SkinnedMesh | null; from: number; count: number; bone: number }
interface Ghost { mesh: SkinnedMesh; left: number; life: number; /** De que recorte do pano são os vértices de cada pedaço. */ cut: { of: unknown; version: number }[] }

export class Ghosts {
  private readonly pieces: Piece[] = [];
  private readonly ghosts: Ghost[] = [];
  private next = 0;

  /** A cor da luz de que os vultos são feitos: azul-lua com a foice, brasa com o anel. */
  tone = '#4a86ff';

  constructor(private readonly engine: AsciiEngine, who: Object3D) {
    const index: number[] = [];
    let total = 0, bones = 0;
    who.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh || !m.geometry.getAttribute('position')) return;
      const { count } = m.geometry.getAttribute('position'), own = m.geometry.index, skinned = (m as SkinnedMesh).isSkinnedMesh ? (m as SkinnedMesh) : null;
      for (let i = 0; i < (own?.count ?? count); i++) index.push((own ? own.getX(i) : i) + total);
      this.pieces.push({ mesh: m, skinned, from: total, count, bone: bones });
      total += count;
      bones += skinned?.skeleton.bones.length ?? 1;
    });
    // Normal para cima em tudo: o vulto não recebe luz, só tem a dele.
    const up = new BufferAttribute(new Float32Array(total * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), which = new BufferAttribute(new Uint16Array(total * 4), 4), much = new BufferAttribute(new Float32Array(total * 4), 4);
    for (const { mesh, skinned, from, count, bone } of this.pieces) {
      const a = mesh.geometry.getAttribute('skinIndex'), w = mesh.geometry.getAttribute('skinWeight');
      for (let i = 0; i < count; i++) {
        if (!skinned) { which.setX(from + i, bone); much.setX(from + i, 1); continue; }
        which.setXYZW(from + i, a.getX(i) + bone, a.getY(i) + bone, a.getZ(i) + bone, a.getW(i) + bone);
        much.setXYZW(from + i, w.getX(i), w.getY(i), w.getZ(i), w.getW(i));
      }
    }
    for (let i = 0; i < POOL; i++) {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3).setUsage(DynamicDrawUsage));
      g.setAttribute('normal', up);
      g.setAttribute('skinIndex', which);
      g.setAttribute('skinWeight', much);
      g.setIndex(index);
      const mesh = new SkinnedMesh(g, part(g, 'fantasma').material), skeleton = new Frozen(Array.from({ length: bones }, () => new Bone()));
      skeleton.computeBoneTexture();
      mesh.bind(skeleton, new Matrix4());
      mesh.frustumCulled = false;
      engine.add(mesh, { layer: 'character', material: 'fantasma', castShadow: false });
      mesh.visible = false;
      const ghost = { mesh, left: 0, life: LIFE, cut: this.pieces.map(() => ({ of: null, version: -1 })) };
      this.ghosts.push(ghost);
      this.shape(ghost);
    }
  }

  /** Traz os vértices do que mudou de forma desde a última vez neste vulto: o pano, ou uma peça trocada. */
  private shape(ghost: Ghost): void {
    const p = ghost.mesh.geometry.getAttribute('position') as BufferAttribute, out = p.array as Float32Array;
    this.pieces.forEach(({ mesh, skinned, from, count }, k) => {
      const src = mesh.geometry.getAttribute('position') as BufferAttribute, cut = ghost.cut[k]!;
      if (cut.of === src && cut.version === src.version) return;
      Object.assign(cut, { of: src, version: src.version });
      for (let i = 0; i < count; i++) {
        at.fromBufferAttribute(src, Math.min(i, src.count - 1));
        if (skinned) at.applyMatrix4(skinned.bindMatrix);
        at.toArray(out, (from + i) * 3);
      }
      p.addUpdateRange(from * 3, count * 3);
      p.needsUpdate = true;
    });
  }

  /** Deixa um vulto na pose de agora, por `life` segundos. */
  leave(life = LIFE): void {
    const g = this.ghosts[this.next]!, { skeleton } = g.mesh, out = skeleton.boneMatrices!;
    this.next = (this.next + 1) % POOL;
    this.shape(g);
    for (const { mesh, skinned, bone: first } of this.pieces) {
      let hidden = false;
      for (let o: Object3D | null = mesh; o; o = o.parent) hidden ||= !o.visible;
      const n = skinned?.skeleton.bones.length ?? 1;
      // Peça escondida: tudo num ponto só, e não há o que desenhar.
      if (hidden) { out.fill(0, first * 16, (first + n) * 16); continue; }
      if (!skinned) { mesh.matrixWorld.toArray(out, first * 16); continue; }
      const { bones, boneInverses } = skinned.skeleton;
      before.multiplyMatrices(mesh.matrixWorld, skinned.bindMatrixInverse);
      for (let i = 0; i < n; i++) bone.multiplyMatrices(before, bones[i]!.matrixWorld).multiply(boneInverses[i]!).toArray(out, (first + i) * 16);
    }
    skeleton.boneTexture!.needsUpdate = true;
    g.left = g.life = life;
    g.mesh.visible = true;
  }

  update(dt: number): void {
    for (const g of this.ghosts) {
      if (g.left <= 0) continue;
      g.left -= dt;
      g.mesh.visible = g.left > 0;
      const k = 1 - Math.max(0, g.left) / g.life;
      this.engine.look(g.mesh, { color: this.tone, flash: 0.35 * k, vanish: 0.3 + 0.7 * k ** 1.4 });
    }
  }
  clear(): void { for (const g of this.ghosts) { g.left = 0; g.mesh.visible = false; } }
  /** Todos à vista, para a placa de vídeo já ter o material e a malha de cada um: a primeira investida não pode pagar por isso. */
  warm(): void { for (const g of this.ghosts) { this.leave(); this.engine.look(g.mesh, { vanish: 0.5 }); } }
}
