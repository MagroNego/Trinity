/** As provas da terra: onde ficam, se dá para vencer, se não é de graça, e o que deixam para sempre. */
import { describe, expect, it } from 'vitest';
import { bounty, CHASE, Deeds, type DeedEvent, REWARD, tally } from '../../src/game/deeds';
import { freshJourney, might } from '../../src/game/journey';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, HERO, LUMEN, type Orders } from '../../src/game/rules';
import { bosqueLand as land } from '../../src/world/bosque';
import { clearOf, DEEDS, flight, POSTES, SEARAS } from '../../src/world/deeds';

const STEP = 1 / 60, place = layPlace(LAYOUT), packs = [...land.rounds.flatMap((r) => r.packs), ...land.camps];
const fightAt = (p: { x: number; z: number }) => { const f = new Fight(place.start, 3, { ...place, rounds: [], camps: [] }); f.kit = 'nove'; Object.assign(f.hero, land.stand(p, HERO.radius), { moon: 100 }); return f; };

describe('onde ficam', () => {
  it('em chão seco e quase plano, fora das estradas, longe de quem morde e de outro lugar com nome', () => {
    for (const d of DEEDS) {
      const c = land.at(...d.at), r = d.kind === 'seara' ? 5.6 : 1.2;
      for (let a = 0; a < 16; a++) { const p = { x: c.x + Math.cos((a / 16) * 6.283) * r, z: c.z + Math.sin((a / 16) * 6.283) * r }; expect(land.shore(p.x, p.z), d.id).toBeGreaterThan(0.6); expect(land.steep(p.x, p.z), d.id).toBeLessThan(0.45); }
      expect(land.roads.near(c.x, c.z).edge, d.id).toBeGreaterThan(d.kind === 'seara' ? 6 : 3);
      expect(Math.min(...packs.map((k) => Math.hypot(k.x - c.x, k.z - c.z))), d.id).toBeGreaterThan(d.kind === 'seara' ? 15 : 12);
      const m = land.at(...d.mark), s = land.stand({ x: m.x + 0.9, z: m.z + 0.9 }, HERO.radius);
      expect(Math.hypot(s.x - m.x, s.z - m.z), `${d.id}: não dá para chegar perto`).toBeLessThan(1.9);
    }
  });
  it('não há nada no meio do trigo: dá para pisar em todo feixe', () => {
    const deeds = new Deeds(land);
    for (const d of SEARAS) for (const p of deeds.sheaves(d)) { const s = land.stand({ ...p }, HERO.radius); expect(Math.hypot(s.x - p.x, s.z - p.z), d.id).toBeLessThan(0.02); }
  });
  it('nenhuma árvore nasce em cima delas, e os nomes não se repetem', () => {
    for (const d of DEEDS) expect(land.def.bare!(d.at[0] + clearOf(d) - 0.2, d.at[1]), d.id).toBe(true);
    expect(new Set(DEEDS.map((d) => d.id)).size).toBe(DEEDS.length);
    expect(new Set(DEEDS.map((d) => d.name)).size).toBe(DEEDS.length);
  });
  it('a chama foge por chão livre, sem passar perto de ninguém, e volta ao poste', () => {
    for (const d of POSTES) {
      const path = flight(land, d), home = land.at(...d.at);
      expect(path.length, d.id).toBe(d.stops + 1);
      expect(path.at(-1)).toEqual({ x: home.x, z: home.z });
      for (const p of path) expect(Math.min(...packs.map((k) => Math.hypot(k.x - p.x, k.z - p.z))), d.id).toBeGreaterThan(10);
      for (let i = 0; i < path.length; i++) { const a = i ? path[i - 1]! : home, far = Math.hypot(path[i]!.x - a.x, path[i]!.z - a.z); expect(far, `${d.id} ${i}`).toBeGreaterThan(3.5); expect(far, `${d.id} ${i}`).toBeLessThan(i === path.length - 1 ? 13 : 9); }
    }
  });
});

/** Ceifa indo ao feixe em pé mais perto e batendo, como quem joga sem pensar. `pace` é quanto da pressa ele põe. */
function harvest(id: string, slack = 0): { won: boolean; time: number } {
  const deeds = new Deeds(land), d = SEARAS.find((s) => s.id === id)!, f = fightAt(land.at(...d.mark));
  deeds.begin(id);
  const all = deeds.sheaves(d);
  for (let t = 0, k = 0; t < 40; t += STEP, k++) {
    const now = deeds.now!, h = f.hero, up = all.filter((_, i) => !now.cut[i]), dist = (p: { x: number; z: number }) => Math.hypot(p.x - h.x, p.z - h.z), near = up.sort((a, b) => dist(a) - dist(b))[0]!, look = { x: near.x - h.x, z: near.z - h.z }, l = Math.hypot(look.x, look.z) || 1;
    const idle = slack && k % 60 < slack * 60;
    f.update(STEP, idle ? { x: 0, z: 0 } : { x: look.x / l, z: look.z / l, look, attack: l < 2.4 && k % 4 === 0 } as Orders);
    for (const e of deeds.update(STEP, h, f.sweeps)) if (e.type === 'fecha' || e.type === 'falha') return { won: e.type === 'fecha', time: t };
  }
  return { won: false, time: 40 };
}
describe('a seara', () => {
  it.each(SEARAS.map((s) => [s.id, s] as const))('%s: vence quem não para, e perde quem se distrai', (id, d) => {
    const quick = harvest(id), slow = harvest(id, 0.55);
    expect(quick.won, `${quick.time.toFixed(1)} de ${d.time} s`).toBe(true);
    expect(quick.time, `sobra tempo demais: ${quick.time.toFixed(1)} de ${d.time} s`).toBeGreaterThan(d.time * 0.45);
    expect(slow.won, `distraído fez em ${slow.time.toFixed(1)} s`).toBe(false);
  });
  it('quem larga no meio perde, e pode começar de novo', () => {
    const deeds = new Deeds(land), d = SEARAS[0]!, c = land.at(...d.at);
    expect(deeds.begin(d.id).map((e) => e.type)).toEqual(['comeca']);
    expect(deeds.begin(d.id)).toEqual([]);
    expect(deeds.update(STEP, { x: c.x + 30, z: c.z }, []).map((e: DeedEvent) => e.type)).toEqual(['falha']);
    expect(deeds.now).toBeNull();
    expect(deeds.begin(d.id)).toHaveLength(1);
  });
});

describe('o poste perdido', () => {
  const chase = (id: string, speed: number, late = 0.28) => {
    const deeds = new Deeds(land), d = POSTES.find((p) => p.id === id)!, home = land.at(...d.at), h = { x: home.x, z: home.z };
    deeds.begin(id);
    for (let t = 0, wait = late; t < 60; t += STEP) {
      const { flame } = deeds, away = Math.hypot(flame!.x - h.x, flame!.z - h.z) || 1;
      if ((wait -= STEP) <= 0) { h.x += ((flame!.x - h.x) / away) * Math.min(away, speed * STEP); h.z += ((flame!.z - h.z) / away) * Math.min(away, speed * STEP); }
      for (const e of deeds.update(STEP, h, [])) { if (e.type === 'pega') wait = late; if (e.type === 'fecha' || e.type === 'falha') return e.type; }
    }
    return 'nada';
  };
  it.each(POSTES.map((p) => [p.id]))('%s: quem corre alcança, e quem anda não', (id) => { expect(chase(id, LUMEN.speed * 0.9)).toBe('fecha'); expect(chase(id, HERO.speed)).toBe('falha'); });
});

describe('o que deixam', () => {
  it('vida e lua, para sempre, e só pelo que foi feito', () => {
    const j = freshJourney(), before = might(j);
    j.found.push(SEARAS[0]!.id, SEARAS[1]!.id, POSTES[0]!.id, 'mirante');
    const after = might(j);
    expect([after.life - before.life, after.tank - before.tank]).toEqual([2 * REWARD.seara, REWARD.poste]);
    expect([tally(j.found, 'seara'), tally(j.found, 'poste')]).toEqual([[2, SEARAS.length], [1, POSTES.length]]);
    expect(bounty(DEEDS.map((d) => d.id))).toEqual({ life: SEARAS.length * REWARD.seara, tank: POSTES.length * REWARD.poste });
  });
  it('com o tanque maior, a lua passa de cem', () => {
    const f = fightAt(land.at(...SEARAS[0]!.mark));
    f.might = { ...f.might, tank: 130 };
    f['fill'](400);
    expect(f.hero.moon).toBe(130);
  });
  it('a chama espera tempo bastante para a corrida de cada trecho', () => { expect(CHASE.breath + 8.5 / CHASE.pace).toBeGreaterThan(8.5 / LUMEN.speed + 0.6); });
});
