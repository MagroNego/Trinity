/** Rio, lago e folhas: a geometria que o material de água e a demo usam. */
import { Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { LooseGlyphs } from '../../src/engine';
import { fallingLeaves, type Leaves } from '../../src/models/leaves';
import { tree } from '../../src/models/nature';
import { type Bed, drift, foamLines, gravel, LEVEL, waterway } from '../../src/models/river';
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

/** Onde está o glifo `i` de um enxame, com que opacidade, na fração `f` da volta. */
const pointOf = ({ options: { paths, steps } }: LooseGlyphs, i: number, k: number) => {
  const o = (i * steps + k) * 4;
  return { at: new Vector3(paths[o], paths[o + 1], paths[o + 2]), light: paths[o + 3]! };
};
const pathsOf = (s: LooseGlyphs) => s.options.paths.length / s.options.steps / 4;

describe('cachoeira', () => {
  // De frente para +z, com a beira em z = 0: x é a largura, e z o quanto a água avança.
  const fall = waterfall({ at: [0, 0], turn: 0, height: 3.4, width: 2.6, left: [[-6, -4], [-2, -1]], right: [[2, -1], [6, -4]], bed: [[0, -8, 1.1, 1], [0, 0, 1.1, 1]] }), { lip, threads, leaps, body, crest, burst, fog } = fall.water;
  const lit = (s: LooseGlyphs, i: number) => Array.from({ length: s.options.steps }, (_, k) => pointOf(s, i, k)).filter((p) => p.light > 0);

  it('todo glifo e todo véu visível fica na frente do paredão, perto da queda e acima da água', () => {
    for (const [name, swarm] of Object.entries(fall.water)) for (let i = 0; i < pathsOf(swarm); i++) for (const { at, light } of lit(swarm, i)) {
      expect(light).toBeLessThanOrEqual(1);
      if (at.y < fall.height - 0.05) expect(at.z).toBeGreaterThan(-0.12); // em cima do platô ela ainda vem deitada
      if (Math.abs(at.x) > fall.half + 1.8 || at.z > 5 || at.y > fall.height + 1.2 || at.y < LEVEL - 0.12) throw new Error(`${name} solto em ${at.toArray()}`);
    }
    for (const veil of [body, crest, burst, fog]) expect(veil.options.veil).toBeDefined();
  });
  it('os fios caem cada vez mais depressa, chegam ao poço e desviam das pedras', () => {
    let aside = 0, reached = 0;
    for (let i = 0; i < pathsOf(threads); i++) {
      const seen = lit(threads, i).map((p) => p.at), all = Array.from({ length: threads.options.steps }, (_, k) => pointOf(threads, i, k).at.y);
      if (seen.at(-1)!.y < LEVEL + 0.35) reached++;
      for (let k = 2; k < all.length; k++) expect(all[k - 1]! - all[k]!).toBeGreaterThanOrEqual(all[k - 2]! - all[k - 1]! - 1e-6);
      if (Math.abs(seen[seen.length >> 1]!.x - seen[0]!.x) > 0.05) aside++;
    }
    expect(reached / pathsOf(threads)).toBeGreaterThan(0.75); // os outros somem atrás das pedras do pé
    expect(aside / pathsOf(threads)).toBeGreaterThan(0.1);
    expect(aside / pathsOf(threads)).toBeLessThan(0.9); // e as pedras não tapam a queda
  });
  it('na mesma fila ninguém divide lugar, nos fios e nos pontos que passam da beira', () => {
    for (const [swarm, perLane] of [[threads, 8], [lip, 1]] as const) {
      const { own, count } = swarm.options, lanes = new Map<number, number[]>();
      for (let i = 0; i < count; i++) { const lane = Math.floor(own![i * 3]! / perLane); lanes.set(lane, [...(lanes.get(lane) ?? []), own![i * 3 + 1]!]); }
      for (const phases of lanes.values()) {
        phases.sort((a, b) => a - b);
        const gaps = phases.map((p, i) => (phases[i + 1] ?? phases[0]! + 1) - p), apart = swarm === lip ? (0.3 / swarm.options.period) : 0.95 / phases.length;
        expect(Math.min(...gaps)).toBeGreaterThan(apart);
      }
    }
  });
  it('de longe aparecem menos glifos, mas nenhuma fila some de um pedaço da queda', () => {
    const { own, count } = threads.options, seen = new Set<number>();
    for (let i = 0; i < count * 0.2; i++) seen.add(Math.floor(own![i * 3]! / 8));
    const lanes = [...seen].sort((a, b) => a - b), all = pathsOf(threads) / 8;
    expect(lanes.length).toBeLessThan(all * 0.7);
    expect(Math.max(...lanes.map((l, i) => (lanes[i + 1] ?? all) - l))).toBeLessThan(all * 0.12);
  });
  it('as faíscas saltam das pedras e do pé, sobem, caem e apagam', () => {
    let pool = 0, jumps = 0;
    for (let i = 0; i < pathsOf(leaps); i++) {
      const seen = lit(leaps, i).map((p) => p.at);
      if (seen.length < 4 || seen[1]!.y <= seen[0]!.y) continue; // as que só flutuam no ar do poço
      jumps++;
      expect(Math.max(...seen.map((p) => p.y)) - seen[0]!.y).toBeGreaterThan(0.05);
      expect(pointOf(leaps, i, leaps.options.steps - 1).light).toBe(0);
      if (seen[0]!.y < LEVEL + 0.1) pool++;
    }
    expect(jumps).toBeGreaterThan(900);
    expect(pool / jumps).toBeGreaterThan(0.3);
    expect(pool / jumps).toBeLessThan(0.8);
  });
});

describe('pontos de luz no rio', () => {
  const BIG: Bed = [[0, -6, 0.6, 1], [0.4, -3, 0.5, 1.4], [0, 0, 0.6, 1], [0, 2, 0.7, 0.8]], glints = drift(BIG), { options } = glints, count = options.count;
  /** O mesmo que o shader faz: onde cada ponto está na hora t. */
  const at = (t: number) => Array.from({ length: count }, (_, i) => {
    const f = (((t / options.period + options.own![i * 3 + 1]!) % 1) + 1) % 1 * (options.steps - 1), k = Math.min(options.steps - 2, Math.floor(f)), lane = options.own![i * 3]!, a = pointOf(glints, lane, k), b = pointOf(glints, lane, k + 1);
    return { at: a.at.lerp(b.at, f - k), light: Math.min(a.light, b.light) };
  });
  it('ficam na água, na altura dela', () => {
    for (const { at: p, light } of [...at(0), ...at(1.3)]) if (light > 0) { expect(way.shore(p.x, p.z)).toBeLessThan(0.02); expect(p.y).toBeCloseTo(LEVEL + 0.015, 5); }
  });
  it('nunca se atropelam, e a quantidade não muda com o tempo', () => {
    const shown: number[] = [];
    for (const t of [0, 0.37, 1.1, 1.9, 2.9, 7.77]) {
      const seen = at(t).filter((l) => l.light > 0.2);
      shown.push(seen.length);
      let closest = 9;
      seen.forEach((a, i) => { for (let j = 0; j < i; j++) closest = Math.min(closest, a.at.distanceTo(seen[j]!.at)); });
      expect(closest).toBeGreaterThan(0.05);
    }
    // Poucos: a água é uma superfície lisa, e eles só dizem para onde ela corre.
    const area = 8 * 2 * 0.57;
    expect(Math.min(...shown) / area).toBeGreaterThan(2);
    expect(Math.max(...shown) / area).toBeLessThan(9);
    expect(Math.max(...shown) - Math.min(...shown)).toBeLessThan(Math.max(6, 0.2 * Math.max(...shown)));
  });
  it('descem na velocidade da água', () => {
    const before = at(1), after = at(1.1), speeds: number[] = [];
    before.forEach((a, i) => { const b = after[i]!; if (a.light > 0.3 && b.light > 0.3 && a.at.distanceTo(b.at) < 0.4) speeds.push(a.at.distanceTo(b.at) / 0.1 / (0.9 * way.current(a.at.x, a.at.z).length())); });
    speeds.sort((a, b) => a - b);
    expect(speeds.length).toBeGreaterThan(15);
    expect(speeds[speeds.length >> 1]!).toBeGreaterThan(0.85);
    expect(speeds[speeds.length >> 1]!).toBeLessThan(1.15);
  });
});

describe('linhas de espuma', () => {
  const BIG: Bed = [[0, -6, 0.9, 1], [0.4, -3, 0.8, 1.4], [0, 0, 0.9, 1], [0, 3, 0.9, 0.8]], ROCK = { x: 0.15, z: -1.4, r: 0.3 }, river = waterway({ x: 0, z: 4, radiusX: 1.8, radiusZ: 1.4 }, BIG);
  const lines = foamLines(BIG, { stones: [ROCK] }), at = (g: LooseGlyphs, t: number) => {
    const { count, own, period, steps, paths } = g.options, out: { at: Vector3; light: number }[] = [];
    for (let i = 0; i < count; i++) {
      const f = ((t / period + own![i * 3 + 1]!) % 1) * (steps - 1), k = Math.min(steps - 2, Math.floor(f)), p = (own![i * 3]! * steps + k) * 4, a = new Vector3().fromArray(paths, p), b = new Vector3().fromArray(paths, p + 4);
      out.push({ at: a.lerp(b, f - k), light: Math.min(paths[p + 3]!, paths[p + 7]!) * own![i * 3 + 2]! });
    }
    return out;
  };
  it('ficam dentro do rio, na altura da água, e contornam a pedra', () => {
    for (const g of lines) for (const t of [0, 2.3, 8.9]) for (const { at: p, light } of at(g, t)) {
      if (light <= 0) continue;
      expect(river.shore(p.x, p.z)).toBeLessThan(0.05);
      expect(p.y).toBeCloseTo(LEVEL + 0.015, 5);
      expect(Math.hypot(p.x - ROCK.x, p.z - ROCK.z)).toBeGreaterThan(ROCK.r);
    }
  });
  it('a linha não pisca nem tem emenda: a cada instante são os mesmos pontos, um pouco mais abaixo', () => {
    for (const g of lines) for (const t of [0.4, 4.7, 8.95]) {
      const now = at(g, t).filter((p) => p.light > 0.35 && Math.hypot(p.at.x - ROCK.x, p.at.z - ROCK.z) > 0.6), then = at(g, t + 0.01).filter((p) => p.light > 0.1);
      expect(now.length).toBeGreaterThan(100);
      // Um centésimo de segundo depois, a água andou 1 cm (mais, só onde ela dá a volta na pedra, que fica de fora). Quem voltou ao começo deixou outro no lugar exato.
      for (const p of now) expect(Math.min(...then.map((q) => q.at.distanceTo(p.at)))).toBeLessThan(0.02);
      expect(Math.abs(then.length - at(g, t).filter((p) => p.light > 0.1).length)).toBeLessThan(0.03 * then.length);
    }
  });
  it('cada glifo anda na velocidade da água', () => {
    const speeds: number[] = [], a = at(lines[1]!, 1), b = at(lines[1]!, 1.1);
    a.forEach((p, i) => { const q = b[i]!; if (p.light > 0.3 && q.light > 0.3 && p.at.distanceTo(q.at) < 0.4 && p.at.z > 0.2 && p.at.z < 1.8) speeds.push(p.at.distanceTo(q.at) / 0.1 / (0.9 * river.current(p.at.x, p.at.z).length())); });
    speeds.sort((x, y) => x - y);
    expect(speeds.length).toBeGreaterThan(30);
    expect(speeds[speeds.length >> 1]!).toBeGreaterThan(0.85);
    expect(speeds[speeds.length >> 1]!).toBeLessThan(1.2);
  });
});

it('cascalho: quase todo na linha da água, e nenhum em cima do gramado', () => {
  const p = gravel(way, { x: [-2, 2], z: [-5, 1.5] }).geometry.getAttribute('position'), near: number[] = [];
  for (let i = 0; i < p.count; i++) near.push(way.shore(p.getX(i), p.getZ(i)));
  expect(Math.max(...near)).toBeLessThan(0.22);
  expect(near.filter((d) => d > -0.3).length / near.length).toBeGreaterThan(0.75);
});

describe('LooseGlyphs', () => {
  const ok = { count: 2, glyphs: '8o', colors: ['#fff'], paths: new Float32Array(2 * 3 * 4), steps: 3, period: 1 };
  it('recusa glifo de contorno, repertório vazio e tabela de tamanho errado', () => {
    expect(new LooseGlyphs(ok).glyphs).toHaveLength(2);
    for (const bad of [{ glyphs: '8/' }, { glyphs: '8é' }, { glyphs: '' }, { colors: [] }, { paths: new Float32Array(10) }, { steps: 1 }, { period: 0 }, { own: new Float32Array(5) }]) expect(() => new LooseGlyphs({ ...ok, ...bad })).toThrow(/glifo3d/);
  });
});
