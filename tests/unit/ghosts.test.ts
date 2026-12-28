import { describe, expect, it } from 'vitest';
import { Bone, BoxGeometry, BufferAttribute, Float32BufferAttribute, Group, Matrix4, Mesh, type Object3D, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3, Vector4 } from 'three';
import type { AsciiEngine } from '../../src/engine';
import { Ghosts } from '../../src/game/ghosts';

/** Um corpo pequeno com o que o dele tem: pele com dois ossos, uma peça presa e um pano recortado a cada quadro. */
function someone() {
  const who = new Group(), hip = new Bone(), arm = new Bone(), skin = new BoxGeometry(1, 2, 1), n = skin.getAttribute('position').count;
  arm.position.y = 1; hip.add(arm);
  skin.setAttribute('skinIndex', new Uint16BufferAttribute(Array.from({ length: n }, () => [0, 1, 0, 0]).flat(), 4));
  skin.setAttribute('skinWeight', new Float32BufferAttribute(Array.from({ length: n }, (_, i) => { const k = (i % 5) / 4; return [1 - k, k, 0, 0]; }).flat(), 4));
  const body = new SkinnedMesh(skin), blade = new Mesh(new BoxGeometry(0.1, 0.1, 3)), cloth = new Mesh(new BoxGeometry(1, 1, 0.1));
  body.position.set(0.2, 0.1, 0); body.add(hip); who.add(body, cloth); arm.add(blade); blade.position.set(0, 0.5, 0.4);
  who.updateMatrixWorld(true);
  body.bind(new Skeleton([hip, arm]));
  return { who, arm, body, blade, cloth };
}
const settled = (ghost: SkinnedMesh, i: number) => {
  const { geometry: g, skeleton } = ghost, p = new Vector3().fromBufferAttribute(g.getAttribute('position') as BufferAttribute, i), out = new Vector4(0, 0, 0, 0), m = new Matrix4();
  for (let k = 0; k < 4; k++) { const w = g.getAttribute('skinWeight').getComponent(i, k); if (w) out.addScaledVector(new Vector4(p.x, p.y, p.z, 1).applyMatrix4(m.fromArray(skeleton.boneMatrices!, g.getAttribute('skinIndex').getComponent(i, k) * 16)), w); }
  return new Vector3(out.x, out.y, out.z);
};

describe('os vultos da investida', () => {
  it('ficam na pose exata daquele instante, com a peça presa e o pano, e não se mexem mais', () => {
    const { who, arm, body, blade, cloth } = someone(), made: SkinnedMesh[] = [];
    const ghosts = new Ghosts({ add: (o: Object3D) => { made.push(o as SkinnedMesh); return o; }, look: () => {} } as unknown as AsciiEngine, who);
    who.position.set(40, 0.5, -12); who.rotation.y = 1.1; arm.rotation.set(0.7, 0.2, -0.4);
    const cut = cloth.geometry.getAttribute('position') as BufferAttribute;
    cut.setXYZ(3, 0.3, -2, 0.9); cut.needsUpdate = true;
    who.updateMatrixWorld(true);
    const want: Vector3[] = [];
    // O que o processador calculava antes, vértice por vértice: é a esta conta que a da placa tem de chegar.
    who.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) { const v = new Vector3().fromBufferAttribute(p, i); if (m === body) body.applyBoneTransform(i, v); want.push(v.applyMatrix4(m.matrixWorld)); } });
    ghosts.leave();
    const check = (skip = (_: number) => false) => want.forEach((v, i) => { if (!skip(i)) expect(settled(made[0]!, i).distanceTo(v)).toBeLessThan(1e-3); });
    check();
    who.position.x += 5; arm.rotation.x = 0; cut.setXYZ(3, 9, 9, 9); cut.needsUpdate = true; who.updateMatrixWorld(true);
    check();
    // Peça escondida não deixa vulto.
    blade.visible = false; ghosts.leave();
    const first = want.length - cloth.geometry.getAttribute('position').count, sizes = new Set<string>();
    for (let i = body.geometry.getAttribute('position').count; i < first; i++) sizes.add(settled(made[1]!, i).toArray().join());
    expect([...sizes]).toEqual(['0,0,0']);
  });
  it('só levam de novo à placa o que mudou de forma', () => {
    const { who, cloth } = someone(), made: SkinnedMesh[] = [], ghosts = new Ghosts({ add: (o: Object3D) => { made.push(o as SkinnedMesh); return o; }, look: () => {} } as unknown as AsciiEngine, who);
    const at = made[0]!.geometry.getAttribute('position') as BufferAttribute;
    at.clearUpdateRanges();
    ghosts.leave();
    expect(at.updateRanges).toEqual([]);
    ghosts.clear();
    for (let i = 0; i < 3; i++) ghosts.leave();
    (cloth.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true;
    ghosts.leave();
    expect(at.updateRanges).toHaveLength(1);
    expect(at.updateRanges[0]!.count).toBe(cloth.geometry.getAttribute('position').count * 3);
  });
});
