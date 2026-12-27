import { afterEach, describe, expect, it } from 'vitest';
import { aloft, Fight, FOES } from '../../src/game/rules';
import { CHESTS, itemOf, KEEPERS } from '../../src/game/journey';
import { layPlace } from '../../src/game/realms/common';
import { ORCHARD_LAYOUT } from '../../src/game/realms/pomar';
import { KEEPER_BLOWS } from '../../src/game/foes';
import { edgeOf, ORCHARD, pomar as p, SLAB } from '../../src/world/pomar';

const STEP = 1 / 60, on = (u: number, v: number) => { const { x, z } = p.at(u, v); return !p.hollow(x, z); };
/** Anda de `a` até `b` a passo de gente. Chega? */
const walks = (a: readonly [number, number], b: readonly [number, number]): boolean => {
  let at = p.stand(p.at(...a), 0.36);
  const to = p.at(...b);
  for (let t = 0; t < 40; t += STEP) { const dx = to.x - at.x, dz = to.z - at.z, d = Math.hypot(dx, dz); if (d < 0.5) return true; at = p.stand({ x: at.x + (dx / d) * 4 * STEP, z: at.z + (dz / d) * 4 * STEP }, 0.36); }
  return false;
};
const isle = (id: string) => ORCHARD.isles.find((i) => i.id === id)!;
afterEach(() => p.reset());

describe('o Pomar de cima', () => {
  it('do mirante se anda até o terceiro terraço, por pontes inteiras', () => {
    for (const way of [[[-6, -43.6], [-3.9, -44.6], [1.7, -47.4], [5, -49.2]], [[7.9, -51.2], [10, -52.8], [13.4, -54]], [[12, -59], [9.6, -60.6], [7.4, -62], [4, -64]], [[5, -68.6], [7.4, -70], [11.2, -72.4], [14, -74]], [[-6, -85], [-6, -87.2], [-6, -90.2], [-6, -92]], [[-6, -106], [-6, -109.6], [-6, -111.4]]] as const) for (let i = 1; i < way.length; i++) expect(walks(way[i - 1]!, way[i]!), `${way[i]}`).toBe(true);
  });
  it('as pedras encostam nas duas margens: dá para subir e descer andando', () => {
    for (const d of p.drifts.slice(2)) for (const end of [d.from, d.to]) {
      const gap = Math.min(...ORCHARD.isles.map((i) => Math.hypot(end[0] - i.at[0], end[1] - i.at[1]) - d.r - edgeOf(i, Math.atan2(end[1] - i.at[1], end[0] - i.at[0]))));
      expect(gap, `${end}`).toBeLessThan(0.35);
      expect(gap, `${end}`).toBeGreaterThan(-1.6);
    }
  });
  it('a pedra que espera só sai com ele em cima, e volta para buscá-lo do lado em que ele estiver', () => {
    const d = p.drifts[3]!, ride = (u: number, v: number, s: number) => { for (let t = 0; t < s; t += STEP) { p.tick(STEP); const { x, z } = p.at(u, v); p.carry(x, z); } }, along = (s: number) => { for (let t = 0; t < s; t += STEP) { p.tick(STEP); const { x, z } = p.at(d.u, d.v); p.carry(x, z); } };
    ride(18, -57, 6);
    expect([d.u, d.v]).toEqual([...d.from]);
    along(4);
    expect([d.u, d.v]).toEqual([...d.to]);
    ride(34, -62, 5);
    expect([d.u, d.v]).toEqual([...d.to]);
    ride(18, -57, 6);
    expect([d.u, d.v]).toEqual([...d.from]);
  });
  it('o nó de raiz cede no terceiro golpe e vira ponte; a jornada se lembra dele', () => {
    const nest = isle('ninho').at, foot: [number, number] = [-5.6, -66.8];
    expect(walks(foot, nest)).toBe(false);
    const { x, z } = p.at(-4.6, -66.8), knot = p.at(...ORCHARD.knots['pom-raiz']), way = Math.atan2(knot.x - x, knot.z - z);
    expect(p.knock({ x, z }, way + Math.PI)).toBe(null);
    expect([1, 2, 3].map(() => p.knock({ x, z }, way)?.fell)).toEqual([false, false, true]);
    expect(p.knock({ x, z }, way)).toBe(null);
    expect(walks([-6.6, -67.5], [-11.8, -69.1]) && walks([-11.8, -69.1], nest)).toBe(true);
    p.reset(['pom-raiz', 'cis-ralo']);
    expect([...p.broken]).toEqual(['pom-raiz']);
  });
  it('arcas, cestos, luzes e bichos ficam em chão firme, e cada arca tem o que dar', () => {
    for (const [id, at] of Object.entries(ORCHARD.chests)) { expect(on(at[0], at[1]), id).toBe(true); expect(CHESTS[id], id).toBeDefined(); const { item } = CHESTS[id]!; if (item) expect(itemOf(item).found).toBe(true); }
    expect(KEEPERS['pom-altar']).toBe('pomareiro');
    for (const [u, v] of [...ORCHARD.baskets, ORCHARD.high]) expect(on(u!, v!), `${u},${v}`).toBe(true);
    for (const r of p.rounds) for (const k of r.packs) for (const [kind, dx, dz] of k.foes) expect(p.firm(k.x + dx, k.z + dz), `${k.id} ${kind}`).toBe(true);
  });
});

describe('a copa', () => {
  const { at: mid } = ORCHARD.crown;
  it('são dezenove lajes sem fresta entre elas', () => {
    expect(p.slabs).toHaveLength(19);
    for (let u = -9; u <= 9; u += 0.3) for (let v = -6; v <= 6; v += 0.3) if (Math.hypot(u, v) < 8) expect(on(mid[0] + u, mid[1] + v), `${u},${v}`).toBe(true);
  });
  it('a laje batida avisa, cai, e volta; a de quem bateu e a da entrada ficam', () => {
    const by = p.at(-6, -99), hit = p.crack(p.at(-1.6, -99), by, 1), [s] = hit.map((o) => p.from(o));
    expect(hit).toHaveLength(1);
    expect([s!.u, s!.v].map((n) => Math.round(n * 10) / 10)).toEqual([-1.6, -99]);
    expect([on(s!.u, s!.v), p.firm(hit[0]!.x, hit[0]!.z)]).toEqual([true, false]);
    const run = (t: number) => { for (let k = 0; k < t; k += STEP) p.tick(STEP); };
    run(SLAB.crack + 0.05);
    expect([on(s!.u, s!.v), p.drops().length, p.drops().length]).toEqual([false, 1, 0]);
    expect(p.firm(...(Object.values(p.steady(hit[0]!)) as [number, number]))).toBe(true);
    run(SLAB.gone + SLAB.rise + 0.1);
    expect(p.firm(hit[0]!.x, hit[0]!.z)).toBe(true);
    for (let k = 0; k < 40; k++) p.crack(p.at(-6 + (k % 9) - 4, -99 + (k % 13) - 6), by, 2);
    expect(p.slabs.filter((o) => o.state !== 'inteira').length).toBe(SLAB.most);
    expect([p.firm(by.x, by.z), p.slabs.find((o) => o.keep)!.state]).toEqual([true, 'inteira']);
  });

  const arena = (seed = 3) => {
    p.reset();
    const place = layPlace(ORCHARD_LAYOUT), f = new Fight(place.start, seed, place), still = { x: 0, z: 0 };
    f.kit = 'nove';
    for (const k of place.camps!) f.woken.add(k.id);
    const go = (u: number | null, v: number, s: number, each?: () => void) => { for (let t = 0; t < s; t += STEP) { if (u !== null) Object.assign(f.hero, p.at(u, v)); f.hero.life = Math.max(f.hero.life, 60); f.update(STEP, still); each?.(); } };
    go(-6, -93, 5);
    const giant = f.foes.find((o) => o.kind === 'pomareiro')!, blow = (n: number) => Object.assign(giant, { state: 'golpe', blow: n, t: 0, struck: false, spot: null, rest: 9 });
    return { f, go, giant, blow, hit: () => { const was = giant.life; (f as unknown as { wound(t: unknown, n: number, h: number, a: boolean, b: boolean): void }).wound(giant, 1000, 0, false, false); return was - giant.life; } };
  };
  it('a casca leva quase todo golpe; errou a marreta, o chão racha, ele fica preso, e aí apanha inteiro', () => {
    const { f, go, giant, blow, hit } = arena(), seen: string[] = [], see = () => { for (const e of f.events) if (['racha', 'desaba', 'prendeu'].includes(e.type)) seen.push(e.type); };
    expect(giant).toBeDefined();
    Object.assign(giant, p.at(-6, -99), { heading: Math.PI / 4 });
    blow(KEEPER_BLOWS.marreta);
    f.hero.safe = 99;
    const shut = hit();
    // Na frente dele até a mira fechar; depois, já do outro lado.
    const more = FOES.pomareiro.more![0]!;
    go(-6, -94.6, more.from * 0.7, see); go(-12, -99, more.from * 0.3 + 0.1, see);
    expect([giant.state, seen.includes('racha'), seen.includes('prendeu')]).toEqual(['aparado', true, true]);
    expect(shut).toBeLessThan(hit() * 0.4);
    go(-12, -99, SLAB.crack, see);
    expect(seen).toContain('desaba');
    go(-12, -99, more.stuck!, see);
    expect(giant.state).not.toBe('aparado');
  });
  it('acertando, a arma não prende', () => {
    const { f, go, giant, blow } = arena(), seen: string[] = [];
    Object.assign(giant, p.at(-6, -99));
    blow(KEEPER_BLOWS.marreta);
    f.hero.safe = 0;
    go(-6, -95, 1.6, () => { f.hero.safe = 0; for (const e of f.events) seen.push(e.type); });
    expect(seen).toContain('ferido');
    expect(seen).not.toContain('prendeu');
  });
  it('salta por cima do buraco e pousa em laje inteira', () => {
    const { f, go, giant, blow } = arena(), leap = FOES.pomareiro.more![1]!;
    Object.assign(giant, p.at(-10.4, -99));
    for (const [u, v] of [[-6, -99], [-8.2, -95.2], [-8.2, -102.8]] as const) p.crack(p.at(u, v), p.at(-10.4, -99), 1);
    go(2, -99, SLAB.crack + 0.1);
    Object.assign(giant, p.at(-10.4, -99));
    blow(KEEPER_BLOWS.salto);
    f.hero.safe = 99;
    let top = 0;
    go(2.4, -99, leap.to, () => { top = Math.max(top, aloft(giant)); });
    expect(top).toBeGreaterThan(3);
    expect(Math.hypot(giant.x - p.at(2.4, -99).x, giant.z - p.at(2.4, -99).z)).toBeLessThan(2.2);
    expect(p.hollow(giant.x, giant.z)).toBe(false);
  });
  it('quem cai com a laje volta em chão inteiro, e paga caro', () => {
    const { f, go, giant } = arena();
    Object.assign(giant, p.at(-13, -101), { state: 'aparado', t: 0, open: 99 });
    go(-1.6, -99, 0.2);
    p.crack(p.at(-1.6, -99), giant, 1);
    f.hero.life = f.might.life; f.hero.safe = 0;
    const seen: string[] = [];
    go(null, 0, SLAB.crack + 1.2, () => { for (const e of f.events) seen.push(e.type); });
    expect(seen).toContain('despenca');
    expect(seen).toContain('volta');
    expect(p.firm(f.hero.x, f.hero.z)).toBe(true);
    expect(f.hero.life).toBeLessThan(f.might.life * 0.9);
  });
});
