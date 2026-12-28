import { describe, expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT } from '../../src/game/realms/bosque';
import { MINE_LAYOUT } from '../../src/game/realms/masmorra';
import { carve } from '../../src/game/realms/terra';
import { DASH, Fight, FOES, HERO, WADE } from '../../src/game/rules';
import { BOSQUE, bosqueLand as land } from '../../src/world/bosque';
import { CHUNK, type Point } from '../../src/world/land';
import { MINE, mina } from '../../src/world/mina';

const R = HERO.radius, STILL = { x: 0, z: 0 };
/** Tudo a que se chega andando, em passos de `step` metros. Com `leap`, também saltando os vãos das pontes caídas. */
function reach(ground: { stand(to: Point, r: number, leap?: boolean): Point }, from: Point, step: number, leaps: readonly (readonly [Point, Point])[] = [], stop = () => false) {
  const key = (p: Point) => `${Math.round(p.x / step)},${Math.round(p.z / step)}`, seen = new Map([[key(from), from]]), queue = [from];
  const add = (p: Point) => { const k = key(p); if (!seen.has(k)) { seen.set(k, p); queue.push(p); } };
  while (queue.length && !stop()) {
    const p = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]] as const) { const to = { x: p.x + dx * step, z: p.z + dz * step }, at = ground.stand(to, R); if (Math.hypot(at.x - p.x, at.z - p.z) < step * 1.9) add(at); }
    for (const [a, b] of leaps) { if (Math.hypot(p.x - a.x, p.z - a.z) < 0.6) add(b); if (Math.hypot(p.x - b.x, p.z - b.z) < 0.6) add(a); }
  }
  return { size: seen.size, near(q: Point) { let low = Infinity; for (const p of seen.values()) low = Math.min(low, Math.hypot(p.x - q.x, p.z - q.z)); return low; } };
}

describe('terra aberta', () => {
  const place = layPlace(LAYOUT);
  const lips = land.bridges.filter((b) => b.gap).map((b) => [-1, 1].map((s) => ({ x: b.x + b.dx * s * (b.gap / 2 + 0.3), z: b.z + b.dz * s * (b.gap / 2 + 0.3) })) as [Point, Point]);
  it('do começo se chega a pé a todo lugar do mapa, a todo grupo, pouso e porta', () => {
    const all = reach(land, place.start, 0.7, lips);
    for (const m of land.marks) if (m.id !== 'templo') expect(all.near(m), m.name).toBeLessThan(Math.max(4, m.clear));
    for (const c of land.camps) expect(all.near(c), c.id).toBeLessThan(1);
    for (const r of place.rests!) expect(all.near(r), 'pouso').toBeLessThan(1);
    for (const d of place.doors!) expect(all.near(d), d.to).toBeLessThan(1.2);
    for (const p of place.folk!) expect(all.near(p), p.id).toBeLessThan(2);
  }, 150_000);
  it('ninguém pisa na água fora de ponte e vau, nem dentro de árvore, casa e morro', () => {
    for (let i = 0; i < 6000; i++) {
      const p = land.at(-130 + 260 * ((i * 0.618) % 1), -20 + 258 * ((i * 0.414) % 1)), q = land.stand(land.stand(land.stand(p, R), R), R);
      expect(land.inside(q.x, q.z, R - 0.01)).toBe(true);
      const dry = land.shore(q.x, q.z) > 0.1 || land.wading(q.x, q.z) || land.bridges.some((b) => Math.hypot(q.x - b.x, q.z - b.z) < b.length / 2 + 0.4);
      expect(dry, `${JSON.stringify(land.from(q.x, q.z))}`).toBe(true);
      for (const t of land.flora(Math.floor(q.x / CHUNK), Math.floor(q.z / CHUNK))) if (t.solid) expect(Math.hypot(t.x - q.x, t.z - q.z)).toBeGreaterThan(t.solid + R - 0.12);
    }
  }, 30_000);
  it('na ponte caída, andando se para na beira; investindo, se passa', () => {
    for (const b of land.bridges.filter((k) => k.gap)) {
      const f = new Fight(place.start, 3, place), side = (p: Point) => (p.x - b.x) * b.dx + (p.z - b.z) * b.dz, go = { x: b.dx, z: b.dz };
      for (const c of land.camps) f.woken.add(c.id);
      Object.assign(f.hero, { x: b.x - b.dx * 2.4, z: b.z - b.dz * 2.4 });
      for (let i = 0; i < 120; i++) f.update(1 / 60, go);
      expect(side(f.hero)).toBeLessThan(-b.gap / 2);
      f.update(1 / 60, { ...go, dash: true });
      for (let i = 0; i < 40; i++) f.update(1 / 60, STILL);
      expect(side(f.hero), b.name).toBeGreaterThan(b.gap / 2);
      expect(b.gap).toBeLessThan(DASH.distance - 0.6);
    }
  });
  it('todo vau e toda ponte inteira se atravessam andando, quadro a quadro, nos dois sentidos', () => {
    const ways = [...land.def.fords.map((k) => { const p = land.at(...k.at), s = land.streams.near(p.x, p.z); return { id: k.id, x: p.x - s.dz * s.across, z: p.z + s.dx * s.across, dx: s.dz, dz: -s.dx, half: s.half }; }), ...land.bridges.filter((b) => !b.gap).map((b) => ({ ...b, half: b.length / 2 }))];
    for (const w of ways) for (const side of [1, -1]) for (const off of [-0.8, 0, 0.8]) {
      const f = new Fight(place.start, 3, place), at = (k: number) => ({ x: w.x + w.dx * k - w.dz * off, z: w.z + w.dz * k + w.dx * off }), from = at((w.half + 1.6) * side), to = at(-(w.half + 1.2) * side);
      for (const c of land.camps) f.woken.add(c.id);
      Object.assign(f.hero, from);
      const left = () => Math.hypot(to.x - f.hero.x, to.z - f.hero.z);
      for (let i = 0; i < 60 * 6 && left() > 0.5; i++) f.update(1 / 60, { x: (to.x - f.hero.x) / left(), z: (to.z - f.hero.z) / left() });
      expect(left(), `${w.id}, lado ${side}, a ${off} m do meio`).toBeLessThan(0.5);
    }
  });
  it('todo raso se atravessa de um lado ao outro, e por dentro dele se anda até onde afunda', () => {
    for (const r of BOSQUE.shallows!) {
      const p = land.at(...r.at), s = land.streams.near(p.x, p.z), mid = { x: p.x - s.dz * s.across, z: p.z + s.dx * s.across }, name = r.at.join(',');
      expect(land.wading(mid.x, mid.z) && land.shallow(mid.x, mid.z) > 0.9, name).toBe(true);
      for (const side of [1, -1]) {
        let at: Point = { x: mid.x + s.dz * side * (s.half + 1.4), z: mid.z - s.dx * side * (s.half + 1.4) };
        for (let i = 0; i < 90; i++) at = land.stand({ x: at.x - s.dz * side * 0.08, z: at.z + s.dx * side * 0.08 }, R);
        expect(((at.x - mid.x) * s.dz - (at.z - mid.z) * s.dx) * -side, `${name}, para o lado ${side}`).toBeGreaterThan(s.half);
        // Seguindo a corrente: anda alguns metros molhado, e no fim para dentro d'água, em vez de pular para a margem.
        at = mid;
        let wet = 0, jump = 0;
        for (let i = 0; i < 200; i++) { const n = land.streams.near(at.x, at.z), to = land.stand({ x: at.x + n.dx * side * 0.08, z: at.z + n.dz * side * 0.08 }, R), go = Math.hypot(to.x - at.x, to.z - at.z); jump = Math.max(jump, go); at = to; if (land.wading(at.x, at.z)) wet += go; }
        expect(wet, `${name}, por dentro`).toBeGreaterThan(r.half - 1);
        expect(jump, `${name}, no fim`).toBeLessThan(0.3);
        expect(land.wading(at.x, at.z), `${name}, no fim`).toBe(true);
      }
    }
  });
  it('perto das pontes quebradas não há raso: elas só se passam saltando', () => {
    for (const b of land.bridges.filter((k) => k.gap)) for (const r of BOSQUE.shallows!) { const p = land.at(...r.at); expect(Math.hypot(p.x - b.x, p.z - b.z), `${b.id} e ${r.at.join(',')}`).toBeGreaterThan(25); }
  });
  it('no vau se anda mais devagar', () => {
    const f = new Fight(place.start, 3, place), at = land.at(...BOSQUE.fords[0]!.at), s = land.streams.near(at.x, at.z);
    for (const c of land.camps) f.woken.add(c.id);
    Object.assign(f.hero, { x: at.x, z: at.z });
    for (let i = 0; i < 12; i++) f.update(1 / 60, { x: s.dz, z: -s.dx });
    expect(f.hero.speed).toBeLessThan(HERO.speed * (WADE + 0.05));
  });
  it('os grupos acordam de perto, desistem de quem foge longe e voltam ao lugar', () => {
    const f = new Fight(place.start, 3, place), camp = land.camps.find((c) => c.id === 'velha')!;
    Object.assign(f.hero, { x: camp.x + 3, z: camp.z });
    f.update(1 / 60, STILL);
    expect([f.stage, f.foes.length]).toEqual(['emboscada', camp.foes.length]);
    for (const foe of f.foes) expect(Math.hypot(foe.x - camp.x, foe.z - camp.z)).toBeLessThan(6);
    const far = land.mark('refugio');
    Object.assign(f.hero, { x: far.x, z: far.z });
    f.update(1 / 60, STILL);
    expect([f.stage, f.foes.length, f.woken.has('velha')]).toEqual(['caminho', 0, false]);
  });
  it('quem cai longe da arena acorda no último pouso, inteiro', () => {
    const f = new Fight(place.start, 3, place), rest = place.rests![2]!;
    Object.assign(f.hero, { x: rest.x + 0.5, z: rest.z + 0.5 });
    f.update(1 / 60, { ...STILL, talk: true });
    expect(f.hero.act?.kind).toBe('descanso');
    Object.assign(f.hero, { act: null, life: 0, x: rest.x + 9 });
    f.stage = 'derrota';
    expect(f.revive()).toBe(true);
    expect([f.stage, f.hero.life, f.hero.x]).toEqual(['caminho', f.might.life, rest.x]);
  });
  it('um pedaço do chão: a margem fecha, a água sabe para onde corre e tudo cabe num quadro', () => {
    const b = land.bridges[0]!, i = Math.floor(b.x / CHUNK), j = Math.floor(b.z / CHUNK), t0 = performance.now(), { ground, water, bank } = carve(land, i, j), ms = performance.now() - t0;
    const area = (g: { getAttribute(n: string): { count: number; getX(i: number): number; getZ(i: number): number }; getIndex(): { count: number; getX(i: number): number } | null }) => { const p = g.getAttribute('position'), x = g.getIndex(); let s = 0; const n = x?.count ?? p.count, at = (k: number) => x?.getX(k) ?? k; for (let k = 0; k < n; k += 3) { const [a, c, d] = [at(k), at(k + 1), at(k + 2)]; s += Math.abs((p.getX(c) - p.getX(a)) * (p.getZ(d) - p.getZ(a)) - (p.getX(d) - p.getX(a)) * (p.getZ(c) - p.getZ(a))) / 2; } return s; };
    // Terra e água juntas são o pedaço inteiro, sem buraco nem sobra.
    expect(area(ground as never) + area(water as never)).toBeCloseTo(CHUNK * CHUNK, 1);
    expect(bank!.getAttribute('position').count).toBeGreaterThan(100);
    expect(water!.getAttribute('flow').itemSize).toBe(4);
    expect(ms).toBeLessThan(400); // folga para uma máquina de teste ocupada; medido sozinho, dá uns 25 ms
  });
});

describe('a mina', () => {
  const place = layPlace(MINE_LAYOUT);
  it('da entrada se chega à arca, à raiz e a todo grupo, e ninguém atravessa a pedra', () => {
    const all = reach(mina, place.start, 0.4);
    for (const p of [...place.folk!.filter((o) => !o.id.startsWith('bau:')), ...place.doors!, ...mina.camps]) expect(all.near(p)).toBeLessThan(1.7);
    for (const [i, j] of MINE.lamps) expect(mina.open(Math.floor(i), Math.floor(j)), `lampião ${i},${j}`).toBe(true);
    for (let k = 0; k < 3000; k++) { let p: Point = { x: mina.def.origin.x - 6 + 56 * ((k * 0.618) % 1), z: mina.def.origin.z - 2 + 42 * ((k * 0.414) % 1) }; for (let n = 0; n < 4; n++) p = mina.stand(p, R); if (mina.open(Math.floor(p.x - mina.def.origin.x), Math.floor(p.z - mina.def.origin.z))) for (const [dx, dz] of [[R, 0], [-R, 0], [0, R], [0, -R]] as const) expect(mina.open(Math.floor(p.x + dx * 0.96 - mina.def.origin.x), Math.floor(p.z + dz * 0.96 - mina.def.origin.z))).toBe(true); }
  });
  it('lá dentro se luta, e cair devolve ao lado de fora', () => {
    const out = layPlace(LAYOUT), f = new Fight(out.start, 5, out), door = out.doors!.find((d) => d.to === 'mina')!;
    f.visit(place, door);
    expect(f.stage).toBe('caminho');
    const camp = mina.camps[0]!;
    Object.assign(f.hero, { x: camp.x + 1, z: camp.z });
    f.update(1 / 60, STILL);
    expect(f.foes).toHaveLength(camp.foes.length);
    for (let i = 0; i < 240; i++) { f.hero.life = 100; f.update(1 / 60, STILL); }
    for (const foe of f.foes) expect(mina.open(Math.floor(foe.x - mina.def.origin.x), Math.floor(foe.z - mina.def.origin.z)), FOES[foe.kind].radius.toString()).toBe(true);
    f.hero.life = 0;
    f.stage = 'derrota';
    expect(f.revive()).toBe(true);
    expect(f.place.id).toBe('bosque');
  });
});

it('debaixo do pé: tábua na ponte, terra na estrada, calçada na vila e folha na mata', () => {
  const on = (u: number, v: number) => { const p = land.at(u, v); return land.underfoot(p.x, p.z); }, [bridge] = land.bridges;
  expect(land.underfoot(bridge!.x, bridge!.z)).toBe('madeira');
  expect([on(24, 90), on(98, 288), on(-60, 60)]).toEqual(['relva', 'pedra', 'folha']);
});
