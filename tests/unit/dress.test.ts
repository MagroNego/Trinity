import { readFileSync } from 'node:fs';
import { Box3, type BufferAttribute, type Mesh, type SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { fallenOutfit } from '../../src/models/fallen';
import { REAPER } from '../../src/models/reaper';
import { dress, type Outfit } from '../../src/models/tailor';
import { VALKYRIE } from '../../src/models/valkyrie';

const load = async () => {
  const file = readFileSync(new URL('../../assets/models/humanoide.glb', import.meta.url));
  return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '')).scene;
};
const skins = (root: Awaited<ReturnType<typeof load>>) => { const out: SkinnedMesh[] = []; root.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) out.push(o as SkinnedMesh); }); return out; };
const OUTFITS: Record<string, Outfit> = { ceifador: REAPER, valquiria: VALKYRIE, guerreiro: fallenOutfit('guerreiro'), lanceiro: fallenOutfit('lanceiro'), bruto: fallenOutfit('bruto') };

describe.each(Object.entries(OUTFITS))('roupa: %s', (_name, outfit) => {
  it('vira uma malha só, sem perder triângulo do corpo nem abrir as quinas', async () => {
    const [bare, human] = [await load(), await load()], before = skins(bare);
    dress(human, outfit);
    const [body, ...rest] = skins(human);
    expect(rest).toEqual([]);
    const count = before.reduce((n, m) => n + m.geometry.getAttribute('position').count, 0), triangles = before.reduce((n, m) => n + m.geometry.getIndex()!.count, 0) / 3;
    const g = body!.geometry, q = g.getAttribute('position'), index = g.getIndex()!;
    let whole = 0;
    for (let i = 0; i < index.count; i += 3) if (index.getX(i) < count) whole++;
    expect(whole).toBe(triangles);
    expect(g.groups.reduce((sum, s) => sum + s.count, 0)).toBe(index.count);
    // Pontos que coincidiam continuam colados, depois da folga e da mudança de proporções.
    const seen = new Map<string, Vector3[]>();
    let at = 0;
    for (const m of before) { const p = m.geometry.getAttribute('position'); for (let k = 0; k < p.count; k++, at++) { const key = [p.getX(k), p.getY(k), p.getZ(k)].map((v) => v.toFixed(4)).join(); seen.set(key, [...(seen.get(key) ?? []), new Vector3().fromBufferAttribute(q, at)]); } }
    let torn = 0;
    for (const group of seen.values()) for (const v of group) torn = Math.max(torn, v.distanceTo(group[0]!));
    expect(torn).toBeLessThan(0.06);
  });
  it('só usa materiais da própria roupa, e tudo o que foi costurado dobra com os ossos', async () => {
    const human = await load();
    dress(human, outfit);
    human.traverse((o) => { const m = (o as Mesh).material as { name: string } | { name: string }[] | undefined; for (const { name } of m ? [m].flat() : []) expect(outfit.materials).toHaveProperty([name]); });
    const [body] = skins(human), g = body!.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), w = g.getAttribute('skinWeight'), b = g.getAttribute('skinIndex'), size = new Box3().setFromBufferAttribute(p as BufferAttribute).getSize(new Vector3());
    let off = 0;
    for (let i = 0; i < p.count; i++) {
      off = Math.max(off, Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1), Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1));
      for (let k = 0; k < 4; k++) expect(b.getComponent(i, k) < body!.skeleton.bones.length).toBe(true);
    }
    expect(off).toBeLessThan(0.02);
    expect(size.y).toBeLessThan(2.4); // nenhuma peça longe do corpo
    expect(size.z).toBeLessThan(1.2);
  });
});

it('roupa com material desconhecido avisa na hora, com o nome dele', async () => {
  const { cape: _cape, plume: _plume, ...plain } = REAPER, human = await load();
  expect(() => dress(human, { ...plain, garment: () => 'seda' })).toThrow(/seda/);
});

describe('capa', () => {
  /** Anda `seconds` numa direção e, no meio, vira para outra. Devolve os vértices da capa no espaço do corpo. */
  const walk = async (fps: number, seconds: number, turn = 0, speed = 1.09) => {
    const human = await load(), cloak = dress(human, { ...REAPER, plume: undefined }).cape!;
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
  }, 20_000);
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

describe('penacho', () => {
  const run = async (fps: number, speed: number) => {
    const human = await load(), { plume, body } = dress(human, REAPER);
    for (let i = 0; i < fps * 1.5; i++) { human.position.z += speed / fps; plume!.update(1 / fps); }
    const p = plume!.object.geometry.getAttribute('position'), points = Array.from(p.array as Float32Array), tip = new Vector3().fromBufferAttribute(p, p.count - 1);
    return { human, plume: plume!, body, points, tip };
  };
  it('correndo a crina voa para trás, e parada cai de volta', async () => {
    const still = await run(60, 0), fast = await run(60, 4);
    expect(fast.tip.z).toBeLessThan(still.tip.z - 0.08);
    for (let i = 0; i < 180; i++) fast.plume.update(1 / 60);
    expect(new Vector3().fromBufferAttribute(fast.plume.object.geometry.getAttribute('position'), 80).z).toBeCloseTo(new Vector3().fromBufferAttribute(still.plume.object.geometry.getAttribute('position'), 80).z, 1);
  });
  it('é quase a mesma a 30, 60 e 144 quadros por segundo', async () => {
    const [a, b, c] = [await run(30, 4), await run(60, 4), await run(144, 4)].map((r) => r.points) as [number[], number[], number[]];
    const worst = (p: number[], q: number[]) => p.reduce((m, v, i) => Math.max(m, Math.abs(v - q[i]!)), 0);
    expect(worst(a, b)).toBeLessThan(0.05);
    expect(worst(c, b)).toBeLessThan(0.04);
  }, 20_000);
});
