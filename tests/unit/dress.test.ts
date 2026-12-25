import { readFileSync } from 'node:fs';
import { Box3, type Mesh, type SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { CLOTHES_MATERIALS, dress } from '../../src/models/humanoid';

const load = async () => {
  const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url));
  return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '')).scene;
};
const skins = (root: Awaited<ReturnType<typeof load>>) => { const out: SkinnedMesh[] = []; root.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) out.push(o as SkinnedMesh); }); return out; };

it('vestir não perde triângulo, não abre a malha e só usa materiais definidos', async () => {
  const [bare, human] = [await load(), await load()];
  dress(human);
  const before = skins(bare), after = skins(human), used = new Set<string>();
  expect(after.length).toBe(before.length);
  after.forEach((mesh, i) => {
    const a = before[i]!.geometry, b = mesh.geometry, sorted = (g: Mesh['geometry']) => Array.from(g.getIndex()!.array).sort((x, y) => x - y);
    expect(sorted(b)).toEqual(sorted(a));
    const total = b.groups.reduce((sum, g) => sum + g.count, 0);
    expect(total).toBe(b.getIndex()!.count);
    for (const m of mesh.material as unknown as { name: string }[]) used.add(m.name);
    // Pontos que coincidiam continuam no mesmo lugar, e nenhum anda mais que a folga da roupa.
    const p = a.getAttribute('position'), q = b.getAttribute('position'), seen = new Map<string, Vector3[]>();
    let far = 0;
    for (let k = 0; k < p.count; k++) {
      const from = new Vector3().fromBufferAttribute(p, k), to = new Vector3().fromBufferAttribute(q, k), key = from.toArray().map((v) => v.toFixed(4)).join();
      far = Math.max(far, from.distanceTo(to));
      seen.set(key, [...(seen.get(key) ?? []), to]);
    }
    expect(far).toBeLessThan(0.05);
    let torn = 0;
    for (const group of seen.values()) for (const v of group) torn = Math.max(torn, v.distanceTo(group[0]!));
    expect(torn).toBeLessThan(0.05);
  });
  // Os olhos são uma malha à parte, na frente do rosto e na altura certa em pé.
  human.updateMatrixWorld(true);
  const eyes: Mesh[] = [];
  human.traverse((o) => { if (((o as Mesh).material as { name?: string } | undefined)?.name === 'olho') eyes.push(o as Mesh); });
  expect(eyes.length).toBe(1);
  used.add('olho');
  const at = new Box3().setFromObject(eyes[0]!).getCenter(new Vector3());
  expect(at.y).toBeGreaterThan(1.6);
  expect(at.z).toBeGreaterThan(0.05);
  expect(Math.abs(at.x)).toBeLessThan(0.03);
  expect([...used].sort()).toEqual(Object.keys(CLOTHES_MATERIALS).sort());
});
