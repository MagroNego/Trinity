/** Rio, lago e folhas: a geometria que o material de água e a demo usam. */
import { Box3, type InstancedMesh, type Mesh, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { fallingLeaves, type Leaves } from '../../src/models/leaves';
import { tree } from '../../src/models/nature';
import { type Bed, LEVEL, waterway } from '../../src/models/river';
import { waterfall } from '../../src/models/waterfall';

const BED: Bed = [[0, -6, 0.6, 1], [0.4, -3, 0.5, 1.4], [0, 0, 0.6, 1], [0, 2, 0.7, 0.8]], POND = { x: 0, z: 3.5, radiusX: 1.8, radiusZ: 1.4 };
const way = waterway(POND, BED);

describe('rio e lago', () => {
  it('são um contorno só, fechado, que não se cruza', () => {
    const { rim } = way;
    expect(rim.length).toBeGreaterThan(50);
    rim.forEach((p, i) => expect(p.distanceTo(rim[(i + 1) % rim.length]!)).toBeLessThan(0.2));
    // Pela fórmula do cadarço, a área do contorno é a da malha: com laço ou pedaço repetido elas não bateriam.
    const area = Math.abs(rim.reduce((s, p, i) => s + p.cross(rim[(i + 1) % rim.length]!), 0) / 2);
    const at = way.water.geometry.getAttribute('position'), index = way.water.geometry.getIndex()!, v = (i: number) => new Vector3().fromBufferAttribute(at, index.getX(i));
    let mesh = 0;
    for (let i = 0; i < index.count; i += 3) {
      const up = v(i + 1).sub(v(i)).cross(v(i + 2).sub(v(i)));
      expect(up.y).toBeGreaterThanOrEqual(-1e-9); // todo triângulo virado para cima
      mesh += up.y / 2;
    }
    expect(mesh).toBeCloseTo(area, 3);
  });
  it('a margem separa dentro de fora, e a corrente desce do alto para a foz e some no lago', () => {
    for (const [x, z] of BED) expect(way.shore(x, z)).toBeLessThan(0);
    expect(way.shore(POND.x, POND.z)).toBeLessThan(-1);
    expect(way.shore(3, -3)).toBeGreaterThan(1);
    const middle = way.current(0.4, -3);
    expect(middle.y).toBeGreaterThan(1);
    expect(way.current(POND.x, POND.z + 0.6).length()).toBeLessThan(middle.length() / 2);
    expect(way.current(1.2, -3).length()).toBe(0);
  });
  it('o atributo flow cresce rio abaixo, tanto quanto a água demora a chegar', () => {
    const p = way.water.geometry.getAttribute('position'), f = way.water.geometry.getAttribute('flow');
    const near = (x: number, z: number) => { let best = 0, low = 9; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - x, p.getZ(i) - z); if (d < low) { low = d; best = i; } } return best; };
    const along = BED.map(([x, z]) => f.getY(near(x, z)));
    for (let i = 1; i < along.length; i++) expect(along[i]!).toBeGreaterThan(along[i - 1]! + 1);
    // No trecho rápido, a mesma distância tem menos desenho: ele estica em vez de correr mais que o vizinho.
    expect(along[1]! - along[0]!).toBeLessThan(3);
    for (let i = 0; i < f.count; i++) { expect(f.getZ(i)).toBeGreaterThanOrEqual(0); expect(f.getZ(i)).toBeLessThanOrEqual(1); }
  });
});

describe('folhas caindo', () => {
  const seen = (leaves: Leaves) => {
    const m = leaves.object.instanceMatrix.array;
    // Direto da matriz: a escondida tem escala zero, e `decompose` devolveria 1 para ela.
    return Array.from({ length: leaves.object.count }, (_, id) => ({ id, at: new Vector3(m[id * 16 + 12], m[id * 16 + 13], m[id * 16 + 14]), size: Math.hypot(m[id * 16]!, m[id * 16 + 1]!, m[id * 16 + 2]!) })).filter((l) => l.size > 1e-6);
  };
  const walk = (leaves: Leaves, seconds: number, speed = 1.09, x = 1.5, z = 1.5, each: () => void = () => {}) => { for (let i = 0; i < seconds * 60; i++) { leaves.update(1 / 60, x, z, speed); each(); } };

  it('só caem perto de quem passa, e mais para quem anda que para quem está parado', () => {
    const count = (speed: number, x: number) => { const l = fallingLeaves([tree(3)]); walk(l, 6, speed, x, x); return seen(l).length; };
    expect(count(1.09, 40)).toBe(0);
    expect(count(0, 1.5)).toBeLessThan(count(1.09, 1.5) / 3);
    expect(count(1.09, 1.5)).toBeGreaterThan(5);
  });
  it('descem devagar, sem pular, pousam no chão e somem', () => {
    const leaves = fallingLeaves([tree(3)]), last = new Map<number, Vector3>();
    let fastest = 0, lowest = 9, highest = 0;
    const watch = () => {
      const now = seen(leaves);
      for (const { id, at, size } of now) {
        const before = last.get(id);
        // Quem acabou de nascer no lugar de outra ainda é pequena: aí o salto é de propósito.
        if (before && size > 0.03) fastest = Math.max(fastest, before.distanceTo(at) * 60);
        lowest = Math.min(lowest, at.y);
        highest = Math.max(highest, at.y);
        last.set(id, at);
      }
      for (const id of last.keys()) if (!now.some((n) => n.id === id)) last.delete(id);
    };
    walk(leaves, 14, 1.09, 1.5, 1.5, watch);
    expect(highest).toBeGreaterThan(1.2);
    expect(lowest).toBeCloseTo(0.02, 5);
    expect(fastest).toBeLessThan(1.2);
    walk(leaves, 16, 0, 40, 40);
    expect(seen(leaves)).toHaveLength(0);
  });
  it('repetem o mesmo caminho depois de reset()', () => {
    const leaves = fallingLeaves([tree(3)]), all = () => Array.from(leaves.object.instanceMatrix.array);
    walk(leaves, 5);
    const first = all();
    leaves.reset();
    expect(seen(leaves)).toHaveLength(0);
    walk(leaves, 5);
    expect(all()).toEqual(first);
  });
  it('na água, boiam e descem com a corrente, sem sair dela', () => {
    const near = tree(3), leaves = fallingLeaves([near], { water: { shore: () => -1, current: () => new Vector2(0, 1) } });
    walk(leaves, 9);
    const floating = seen(leaves).filter((l) => Math.abs(l.at.y - LEVEL - 0.02) < 1e-6);
    expect(floating.length).toBeGreaterThan(0);
    leaves.update(0.5, 40, 40, 0);
    const after = new Map(seen(leaves).map((l) => [l.id, l.at]));
    for (const { id, at } of floating) if (after.has(id)) { expect(after.get(id)!.z - at.z).toBeCloseTo(0.5, 5); expect(after.get(id)!.x).toBeCloseTo(at.x, 5); }
  });
  it('de uma árvore no alto do barranco, pousam no chão que estiver embaixo delas', () => {
    const high = tree(3);
    high.position.y = 2.5;
    const leaves = fallingLeaves([high], { floor: (x) => (x < 0 ? 2.5 : 0) }), resting = new Set<string>();
    walk(leaves, 22, 1.09, 1.5, 1.5, () => { for (const { at } of seen(leaves)) if (Math.abs(at.y - 0.02) < 1e-9) resting.add(at.x < 0.3 ? 'no pé, para dentro' : 'no pé'); else if (Math.abs(at.y - 2.52) < 1e-9 && at.x > 0.3) resting.add('no ar'); });
    expect(resting.has('no pé')).toBe(true);
    expect(resting.has('no ar')).toBe(false);
  });
});

describe('cachoeira', () => {
  // De frente para +z, com a beira em z = 0: x é a largura, e z o quanto a água avança.
  const make = () => waterfall({ at: [0, 0], turn: 0, left: [[-6, -4], [-2, -1]], right: [[2, -1], [6, -4]], bed: [[0, -8, 0.6, 1], [0, 0, 0.6, 1]] });
  const swarms = (fall: ReturnType<typeof make>) => fall.object.children.filter((o): o is InstancedMesh => (o as InstancedMesh).isInstancedMesh);
  const drops = (mesh: InstancedMesh) => { const m = mesh.instanceMatrix.array; return Array.from({ length: mesh.count }, (_, i) => ({ i, at: new Vector3(m[i * 16 + 12], m[i * 16 + 13], m[i * 16 + 14]), wide: m[i * 16]!, tall: m[i * 16 + 5]! })); };
  const name = (o: unknown) => ((o as Mesh).material as { name: string }).name;

  it('toda gota é pequena, ou está escondida, e fica na frente do paredão', () => {
    const fall = make();
    for (let t = 0; t < 6; t += 0.13) {
      fall.splash(t);
      for (const mesh of swarms(fall)) for (const d of drops(mesh)) {
        expect(d.wide).toBeLessThan(0.06);
        expect(d.tall).toBeLessThan(0.2);
        if (d.wide <= 0) continue;
        expect(Math.abs(d.at.x)).toBeLessThan(2.6);
        expect(d.at.z).toBeGreaterThan(-0.1);
        expect(d.at.z).toBeLessThan(2.6);
        expect(d.at.y).toBeLessThan(fall.height + 0.8);
      }
    }
  });
  it('a mesma hora dá a mesma imagem, também voltando o relógio', () => {
    const fall = make(), all = (t: number) => { fall.splash(t); return swarms(fall).flatMap((m) => Array.from(m.instanceMatrix.array)); };
    const first = all(3.21);
    expect(all(3.4)).not.toEqual(first);
    expect(all(9)).not.toEqual(first);
    expect(all(3.21)).toEqual(first);
  });
  it('as gotas caem, desviam nas pedras sem entrar nelas, e chegam ao poço', () => {
    const fall = make(), stones = fall.object.children.find((o) => name(o) === 'rocha-molhada') as Mesh, heavy = swarms(fall).filter((m) => name(m) !== 'espuma');
    expect(new Box3().setFromObject(stones).max.z).toBeGreaterThan(0.45); // saem para fora da cortina
    const last = new Map<string, Vector3>();
    let down = 0, sideways = 0, lowest = 9, gone = 0, vanished = 0;
    for (let f = 0; f < 240; f++) {
      fall.splash(f / 60);
      for (const mesh of heavy) for (const d of drops(mesh)) {
        const key = name(mesh) + d.i, before = last.get(key);
        if (d.wide <= 0) { if (before) { gone++; if (before.y > LEVEL + 0.15) vanished++; } last.delete(key); continue; }
        if (before && before.distanceTo(d.at) < 0.2) { if (d.at.y < before.y) down++; if (Math.abs(d.at.x - before.x) > 0.003) sideways++; }
        lowest = Math.min(lowest, d.at.y);
        last.set(key, d.at);
      }
    }
    expect(down).toBeGreaterThan(10_000);
    expect(sideways).toBeGreaterThan(2000); // sem pedra, caem retas: este número seria zero
    expect(lowest).toBeLessThan(LEVEL + 0.06);
    // E nenhuma some no meio do ar: a última posição vista de cada uma é perto da água.
    expect(vanished, `${vanished} de ${gone}`).toBeLessThan(gone * 0.05);
  });
  it('os respingos saem das batidas: sempre há muitos no ar, e nenhum passa muito da beira', () => {
    const fall = make(), spray = swarms(fall).find((m) => name(m) === 'espuma')!;
    let shown = 0, high = 0;
    for (let t = 0; t < 6; t += 0.1) { fall.splash(t); for (const d of drops(spray)) if (d.wide > 0) { shown++; high = Math.max(high, d.at.y); } }
    expect(shown / 60).toBeGreaterThan(100);
    expect(high).toBeLessThan(fall.height + 0.6);
  });
});
