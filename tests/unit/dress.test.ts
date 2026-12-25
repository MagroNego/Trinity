import { readFileSync } from 'node:fs';
import { Box3, type Mesh, type SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { CLOTHES_MATERIALS, dress } from '../../src/models/humanoid';

const load = async () => {
  const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url));
  return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '')).scene;
};
const skins = (root: Awaited<ReturnType<typeof load>>) => { const out: SkinnedMesh[] = []; root.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) out.push(o as SkinnedMesh); }); return out; };

it('vestir não perde triângulo, não abre a malha e só usa materiais definidos', async () => {
  const [bare, human] = [await load(), await load()];
  dress(human);
  // As faixas (cinto, alça, punhos) também dobram com os ossos, mas têm um material só.
  const before = skins(bare), after = skins(human).filter((m) => Array.isArray(m.material)), used = new Set<string>();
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
  human.traverse((o) => { const m = (o as Mesh).material as { name: string } | { name: string }[] | undefined; for (const { name } of m ? [m].flat() : []) used.add(name); });
  const at = new Box3().setFromObject(eyes[0]!).getCenter(new Vector3());
  expect(at.y).toBeGreaterThan(1.6);
  expect(at.z).toBeGreaterThan(0.05);
  expect(Math.abs(at.x)).toBeLessThan(0.03);
  expect([...used].sort()).toEqual(Object.keys(CLOTHES_MATERIALS).sort());
});

it('os acessórios ficam no corpo: nenhum longe demais, nem solto do esqueleto', async () => {
  const human = await load();
  dress(human);
  human.updateMatrixWorld(true);
  const bands = skins(human).filter((m) => !Array.isArray(m.material)), body = skins(human).find((m) => Array.isArray(m.material))!;
  expect(bands.length).toBe(10); // saia e a barra dela, cinto, alça, dois canos e quatro aros de braçadeira
  for (const b of bands) {
    expect(b.skeleton).toBe(body.skeleton);
    const g = b.geometry.getAttribute('position'), w = b.geometry.getAttribute('skinWeight');
    for (let i = 0; i < g.count; i++) {
      expect(g.getX(i) + g.getY(i) + g.getZ(i)).not.toBeNaN();
      expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 2);
    }
    b.computeBoundingBox();
    const size = b.boundingBox!.getSize(new Vector3());
    expect(Math.max(size.x, size.y, size.z)).toBeLessThan(0.7);
  }
});

describe('capa', () => {
  /** Anda `seconds` numa direção e, no meio, vira para outra. Devolve os vértices da capa no espaço do corpo. */
  const walk = async (fps: number, seconds: number, turn = 0, speed = 1.09) => {
    const human = await load(), cloak = dress(human);
    let heading = 0;
    for (let i = 0; i < seconds * fps; i++) {
      if (i > (seconds * fps) / 2 && heading < turn) heading = Math.min(turn, heading + 3.8 / fps);
      human.rotation.y = heading;
      human.position.x += (Math.sin(heading) * speed) / fps;
      human.position.z += (Math.cos(heading) * speed) / fps;
      cloak.update(1 / fps);
    }
    return { cloak, human, points: Array.from(cloak.object.geometry.getAttribute('position').array) };
  };
  const hem = (points: number[]) => { const z = points.filter((_, i) => i % 3 === 2).slice(-27); return z.reduce((a, b) => a + b, 0) / z.length; };

  it('andando fica para trás do corpo, parada volta ao lugar', async () => {
    const still = await walk(60, 1, 0, 0), moving = await walk(60, 2);
    expect(hem(moving.points)).toBeLessThan(hem(still.points) - 0.1);
    for (let i = 0; i < 150; i++) moving.cloak.update(1 / 60);
    expect(hem(Array.from(moving.cloak.object.geometry.getAttribute('position').array))).toBeCloseTo(hem(still.points), 1);
  });
  it('dá quase o mesmo pano a 30, 60 e 144 quadros por segundo, também na virada', async () => {
    const [a, b, c] = [await walk(30, 2, 1.5), await walk(60, 2, 1.5), await walk(144, 2, 1.5)].map((r) => r.points) as [number[], number[], number[]];
    const worst = (p: number[], q: number[]) => p.reduce((m, v, i) => Math.max(m, Math.abs(v - q[i]!)), 0);
    expect(worst(a, b)).toBeLessThan(0.06);
    expect(worst(c, b)).toBeLessThan(0.04);
  });
  it('reset() esquece o movimento, e teletransporte não estica o pano', async () => {
    const still = await walk(60, 1, 0, 0), moving = await walk(60, 1.5, 1);
    moving.human.position.set(9, 0, -4);
    moving.human.rotation.y = 0;
    moving.cloak.update(1 / 60);
    const after = Array.from(moving.cloak.object.geometry.getAttribute('position').array);
    still.cloak.reset();
    const rest = still.cloak.object.geometry.getAttribute('position').array;
    expect(after.reduce((m, v, i) => Math.max(m, Math.abs(v - rest[i]!)), 0)).toBeLessThan(1e-3);
  });
});
