import { describe, expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { ORCHARD_LAYOUT } from '../../src/game/realms/pomar';
import { DASH, Fight, HERO, PLUNGE } from '../../src/game/rules';
import { Isles, ORCHARD, pomar } from '../../src/world/pomar';

const STILL = { x: 0, z: 0 }, place = layPlace(ORCHARD_LAYOUT);
const begin = (u: number, v: number) => { const f = new Fight(place.start, 3, place); for (const c of pomar.camps) f.woken.add(c.id); Object.assign(f.hero, pomar.at(u, v)); return f; };
/** Anda, ou investe, na direção de um ponto. */
const toward = (f: Fight, u: number, v: number) => { const p = pomar.at(u, v), d = Math.hypot(p.x - f.hero.x, p.z - f.hero.z) || 1; return { x: (p.x - f.hero.x) / d, z: (p.z - f.hero.z) / d }; };
const where = (f: Fight) => pomar.from(f.hero);

describe('o Pomar Suspenso', () => {
  it('andando, a beira segura, em qualquer direção', () => {
    for (let k = 0; k < 24; k++) {
      const f = begin(0, 0), go = { x: Math.sin((k * Math.PI) / 12), z: Math.cos((k * Math.PI) / 12) };
      for (let i = 0; i < 150; i++) { f.update(1 / 60, go); expect(pomar.hollow(f.hero.x, f.hero.z)).toBe(false); }
      expect(f.hero.life).toBe(100);
    }
  });
  it('investindo para o vazio ele cai, perde um pouco de vida e volta à terra firme; e isso nunca mata', () => {
    const f = begin(0, 3.6), seen: string[] = [];
    f.hero.life = 5;
    f.update(1 / 60, STILL);
    f.update(1 / 60, { ...toward(f, 0, 20), dash: true });
    for (let i = 0; i < 120; i++) { f.update(1 / 60, STILL); seen.push(...f.events.map((e) => e.type)); }
    expect(seen).toEqual(expect.arrayContaining(['despenca', 'volta']));
    expect([pomar.hollow(f.hero.x, f.hero.z), f.hero.life, f.hero.act]).toEqual([false, 1, null]);
    const g = begin(0, 3.6);
    g.update(1 / 60, { ...toward(g, 0, 20), dash: true });
    for (let i = 0; i < 120; i++) g.update(1 / 60, STILL);
    expect(g.hero.life).toBe(100 - PLUNGE.hurt);
  });
  it('a ponte partida barra quem anda, e a investida passa', () => {
    const [from, to] = [ORCHARD.spans[1].from, ORCHARD.spans[1].to], f = begin(from[0] + 0.4, from[1] + 0.4), end = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let i = 0; i < 160; i++) f.update(1 / 60, toward(f, ...to));
    const far = () => { const p = where(f); return Math.hypot(p.u - to[0], p.v - to[1]); };
    expect(far()).toBeGreaterThan(end / 2);
    f.update(1 / 60, { ...toward(f, ...to), dash: true });
    for (let i = 0; i < 40; i++) f.update(1 / 60, STILL);
    expect(far()).toBeLessThan(end / 2);
    expect(pomar.hollow(f.hero.x, f.hero.z)).toBe(false);
    expect(ORCHARD.spans[1].gap).toBeLessThan(DASH.distance - 0.6);
  });
  it('a pedra que anda leva quem está nela, e encosta o bastante nas duas ilhas para se passar', () => {
    for (const [i, a, b] of [[0, 'cerca', 'colheita'], [1, 'degrau', 'sobra']] as const) {
      const w = new Isles(), d = w.drifts[i]!, isle = (id: string) => ORCHARD.isles.find((k) => k.id === id)!, gap = (id: string) => { const s = isle(id); return Math.hypot(d.u - s.at[0], d.v - s.at[1]) - d.r - s.r; };
      let near = Infinity, far = Infinity;
      for (let t = 0; t < d.period * 2; t += 1 / 60) { w.tick(1 / 60); near = Math.min(near, gap(a)); far = Math.min(far, gap(b)); }
      // Dá para saltar com folga, e não é preciso saltar no escuro.
      for (const g of [near, far]) expect(g, `${a}-${b}`).toBeLessThan(DASH.distance - 1);
    }
    const f = begin(ORCHARD.drifts[0].from[0], ORCHARD.drifts[0].from[1]);
    f.hero.x = pomar.at(pomar.drifts[0]!.u, pomar.drifts[0]!.v).x; f.hero.z = pomar.at(pomar.drifts[0]!.u, pomar.drifts[0]!.v).z;
    for (let i = 0; i < 60 * 9; i++) { f.update(1 / 60, STILL); const p = where(f), d = pomar.drifts[0]!; expect(Math.hypot(p.u - d.u, p.v - d.v)).toBeLessThan(0.2); }
    expect(f.hero.life).toBe(100);
  });
  it('com a pedra encostada se sobe e se desce andando, sem investir e sem cair; e em cima dela ninguém conta como quem anda', () => {
    for (const [i, d] of ORCHARD.drifts.entries()) for (const back of [false, true]) {
      const w = pomar.drifts[i]!, [start, end] = back ? [d.to, d.from] : [d.from, d.to], dock = pomar['docks'][i]![back ? 1 : 0]!, out = pomar['docks'][i]![back ? 0 : 1]!, f = begin(start[0] + (dock.to[0] - start[0]) * 1.35, start[1] + (dock.to[1] - start[1]) * 1.35), types: string[] = [];
      pomar.reset();
      if (back && 'waits' in d) Object.assign(w, { k: 1, goal: 1 });
      const step = (o: { x: number; z: number }) => { f.foes = []; f.update(1 / 60, o); types.push(...f.events.map((e) => e.type)); }, docked = (p: readonly [number, number]) => Math.hypot(w.u - p[0], w.v - p[1]) < 0.02;
      for (let n = 0; n < 60 * 12 && !docked(start); n++) step(STILL);
      for (let n = 0; n < 90 && Math.hypot(where(f).u - w.u, where(f).v - w.v) > 0.35; n++) step(toward(f, w.u, w.v));
      const on = () => Math.hypot(where(f).u - w.u, where(f).v - w.v);
      expect(on(), `sobe na ${i}`).toBeLessThan(0.5);
      for (let n = 0; n < 15; n++) step(STILL); // até ele parar de vez
      let moved = 0;
      for (let n = 0; n < 60 * 14 && !docked(end); n++) { const p = { x: f.hero.x, z: f.hero.z }; step(STILL); moved += Math.hypot(f.ridden.x, f.ridden.z); expect(Math.hypot(f.hero.x - p.x - f.ridden.x, f.hero.z - p.z - f.ridden.z)).toBeLessThan(0.02); }
      expect(moved, `anda na ${i}`).toBeGreaterThan(2);
      for (let n = 0; n < 90; n++) step(toward(f, end[0] + (out.to[0] - end[0]) * 1.35, end[1] + (out.to[1] - end[1]) * 1.35));
      expect(on(), `desce da ${i}`).toBeGreaterThan(d.r);
      expect([pomar.hollow(f.hero.x, f.hero.z), types.includes('despenca'), f.hero.life]).toEqual([false, false, 100]);
    }
    pomar.reset();
  });
  it('do começo se chega a tudo: andando pelas pontes, saltando os vãos e indo nas pedras', () => {
    // Um grafo de ilhas: duas se ligam se há ponte, ou se o vão até a outra, ou até a pedra que anda, cabe numa investida.
    const at = (id: string) => ORCHARD.isles.find((k) => k.id === id)!, reach = DASH.distance - 0.7, near = (p: readonly [number, number], id: string) => Math.hypot(p[0] - at(id).at[0], p[1] - at(id).at[1]) - at(id).r, seen = new Set(['chegada']);
    for (let grew = true; grew; ) {
      grew = false;
      for (const { id } of ORCHARD.isles) {
        if (seen.has(id)) continue;
        // A copa é quem liga a soleira ao altar: as lajes têm prova própria.
        const linked = (id === 'altar' && seen.has('soleira')) || [...seen].some((k) => near(at(k).at, id) - at(k).r < reach || ORCHARD.spans.some((s) => (near(s.from, k) < 0.4 && near(s.to, id) < 0.4) || (near(s.to, k) < 0.4 && near(s.from, id) < 0.4)) || ORCHARD.drifts.some((d) => (near(d.from, k) - d.r < reach && near(d.to, id) - d.r < reach) || (near(d.to, k) - d.r < reach && near(d.from, id) - d.r < reach)));
        if (linked) { seen.add(id); grew = true; }
      }
    }
    expect([...seen].sort()).toEqual(ORCHARD.isles.map((i) => i.id as string).sort());
    for (const p of [...place.folk!, ...place.doors!, ...pomar.camps]) { const q = pomar.stand(p, HERO.radius); expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan(1); expect(pomar.hollow(q.x, q.z)).toBe(false); }
  });
});
