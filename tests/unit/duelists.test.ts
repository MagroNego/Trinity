/** Os mestres de arma da Torre: gente do tamanho do herói, cada um com a sua arma, em sequências. E as ondas que vêm antes deles. */
import { describe, expect, it } from 'vitest';
import { DUEL, duelOf, MASTER_KINDS, MASTERS, type MasterKind } from '../../src/game/duelists';
import { blowOf, FOES } from '../../src/game/foes';
import { layPlace } from '../../src/game/realms/common';
import { floorLayout } from '../../src/game/realms/torre';
import { Fight, type Foe, type GameEvent } from '../../src/game/rules';
import { FLOORS } from '../../src/game/tower';

const STEP = 1 / 60, places = FLOORS.map((_, i) => layPlace(floorLayout(i + 1)));
/** Um duelo já começado, com o mestre a `away` metros do herói, na frente dele. */
function duel(kind: MasterKind, away = 3): { f: Fight; foe: Foe; go(time: number, each?: () => void, orders?: () => Parameters<Fight['update']>[1]): GameEvent[] } {
  const n = places.findIndex((p) => p.waves.some((w) => w[0] === kind)), place = places[n]!, f = new Fight(place.start, 5, place);
  f.kit = 'nove';
  f.skipTo(place.waves.length - 1);
  for (let i = 0; i < 400 && !f.foes.length; i++) f.update(STEP, { x: 0, z: 0 });
  const foe = f.foes[0]!, h = f.hero;
  expect(foe.kind).toBe(kind);
  Object.assign(h, { x: place.arena.x, z: place.arena.z, life: 1e6, safe: 0, heading: 0 });
  Object.assign(foe, { state: 'anda', t: 0.5, x: h.x, z: h.z + away, heading: Math.PI });
  return { f, foe, go(time, each, orders = () => ({ x: 0, z: 0 })) { const all: GameEvent[] = []; for (let t = 0; t < time; t += STEP) { f.update(STEP, orders()); all.push(...f.events); each?.(); } return all; } };
}
/** Põe o mestre a dar só o golpe `n`. */
const only = (foe: Foe, n: number) => { Object.assign(foe, { state: 'golpe', blow: n, chain: [], t: 0, struck: false, spot: null, rest: 9, side: 1 }); };

describe('mestres de arma', () => {
  it('são cinco, um a cada dois andares, sozinhos e antes do guardião, e nenhum é maior que um palmo a mais que o herói', () => {
    expect(places.map((p) => p.waves.flat().filter((k) => duelOf(k)))).toEqual([[], ['mestre-lanca'], [], ['mestre-facas'], [], ['mestre-arco'], [], ['mestre-mangual'], [], ['mestre-montante']]);
    for (const p of places) p.waves.forEach((w, i) => { if (w.some((k) => duelOf(k))) { expect(w).toHaveLength(1); expect(i).toBe(p.waves.length - 1); } });
    for (const k of MASTER_KINDS) { expect(FOES[k].tall, k).toBeLessThanOrEqual(2.2); expect(FOES[k].chief, k).toBe(MASTERS[k].duel.line); }
  });
  it('cada sequência usa golpes que existem, emenda antes de o golpe acabar, e as guardadas só entram depois da metade da vida', () => {
    const shapes = new Set<string>();
    for (const kind of MASTER_KINDS) {
      const { def, duel: d } = MASTERS[kind], blows = [def, ...def.more!];
      for (const c of [...d.chains, { blows: d.reply, near: 0, far: 9, weight: 1 }]) for (const n of c.blows) expect(blows[n], `${kind} ${n}`).toBeDefined();
      for (const [n, b] of blows.entries()) { expect(b.link!, `${kind} ${n}`).toBeGreaterThanOrEqual(b.to); expect(b.link!, `${kind} ${n}`).toBeLessThan(b.end); }
      // De qualquer distância em que ele esteja há o que fazer, e cada um tem o que guardar.
      for (let away = 1; away <= 8.5; away += 0.25) expect(d.chains.some((c) => !c.late && away >= c.near && away <= c.far), `${kind} a ${away} m`).toBe(true);
      expect(d.chains.filter((c) => c.late).length, kind).toBeGreaterThanOrEqual(2);
      shapes.add(blows.map((b) => b.shape ?? 'corte').join(' '));
    }
    expect(shapes.size, 'nenhum luta como o outro').toBe(MASTER_KINDS.length);
  });
  it('encadeia: numa sequência vêm dois golpes ou mais sem ele voltar a andar; aparado, o resto dela se perde', () => {
    for (const kind of MASTER_KINDS) {
      const { foe, go } = duel(kind);
      let run = 0, best = 0, was = -1;
      go(12, () => { if (foe.state !== 'golpe') { run = 0; was = -1; } else if (foe.t < was || was < 0) run++; was = foe.state === 'golpe' ? foe.t : -1; best = Math.max(best, run); });
      expect(best, kind).toBeGreaterThanOrEqual(2);
    }
    const { f, foe, go } = duel('mestre-lanca', 2.4);
    foe.chain = [1, 1];
    Object.assign(foe, { state: 'golpe', blow: 0, t: 0, struck: false });
    go(0.7, undefined, () => ({ x: 0, z: 0, look: { x: foe.x - f.hero.x, z: foe.z - f.hero.z }, parry: foe.blow === 0 && foe.t > 0.42 && foe.t < 0.5 }));
    expect(foe.state).toBe('aparado');
    expect(go(1.2).filter((e) => e.type === 'ferido')).toEqual([]);
  });
  it('sai da frente do golpe que vê armar, e depois disso fica um tempo sem poder', () => {
    let left = 0, twice = 0;
    for (let i = 0; i < 24; i++) {
      const { f, foe, go } = duel('mestre-arco', 2);
      foe.rest = 9;
      (f as unknown as { fate(): number }).fate = () => 0.5;
      for (let k = 0; k < i; k++) (f as unknown as { roll(): number }).roll();
      const all = go(1.6, undefined, () => ({ x: 0, z: 0, look: { x: foe.x - f.hero.x, z: foe.z - f.hero.z }, attack: Math.floor(f.hero.act?.t ?? 0) === 0 && !f.hero.act }));
      const n = all.filter((e) => e.type === 'desvio').length;
      left += n ? 1 : 0;
      twice += n > 1 ? 1 : 0;
    }
    expect(left).toBeGreaterThan(6);
    expect(twice).toBe(0);
  });
  it('a flecha voa: anda em linha reta, fere uma vez, e quem sai de lado escapa', () => {
    const still = duel('mestre-arco', 9);
    only(still.foe, 1);
    expect(still.go(0.7).some((e) => e.type === 'ferido')).toBe(false);
    expect(still.go(1).filter((e) => e.type === 'ferido')).toHaveLength(1);
    expect(still.f.darts).toHaveLength(0);
    const moved = duel('mestre-arco', 9);
    only(moved.foe, 1);
    moved.go(0.8);
    moved.f.hero.x += 1.4;
    expect(moved.go(1).some((e) => e.type === 'ferido')).toBe(false);
  });
  it('a flecha se apara, e é a arqueira que fica de guarda aberta, esteja onde estiver', () => {
    const { f, foe, go } = duel('mestre-arco', 9);
    only(foe, 1);
    const all = go(1.6, undefined, () => ({ x: 0, z: 0, look: { x: 0, z: 1 }, parry: f.darts.some((d) => Math.hypot(d.x - f.hero.x, d.z - f.hero.z) < 2.4) && !f.hero.act }));
    expect(all.some((e) => e.type === 'aparou')).toBe(true);
    expect(all.some((e) => e.type === 'ferido')).toBe(false);
    expect(foe.state === 'aparado' || foe.open > 0).toBe(true);
  });
  it('a corrente puxa quem ela pega de longe, sem atravessar a parede da arena', () => {
    const { f, foe, go } = duel('mestre-mangual', 7);
    only(foe, 3);
    expect(go(1.5).some((e) => e.type === 'fisgou')).toBe(true);
    expect(Math.hypot(foe.x - f.hero.x, foe.z - f.hero.z)).toBeLessThan(2.6);
  });
  it('o montante racha o chão à frente dele: quem está ao lado não leva', () => {
    const line = duel('mestre-montante', 5.4), side = duel('mestre-montante', 5.4);
    only(line.foe, 2);
    expect(line.go(2.6).filter((e) => e.type === 'ferido').length).toBeGreaterThan(0);
    only(side.foe, 2);
    side.go(0.8);
    side.f.hero.x += 3;
    expect(side.go(1.8).some((e) => e.type === 'ferido')).toBe(false);
  });
  it('na metade da vida muda uma vez só, e descansa menos', () => {
    const { foe, go } = duel('mestre-facas');
    foe.life = foe.most * (DUEL.late - 0.01);
    expect(go(6).filter((e) => e.type === 'metade')).toHaveLength(1);
    expect(foe.late).toBe(true);
  });
  it('o passo em volta termina do outro lado do herói, sem encostar nele', () => {
    const { f, foe, go } = duel('mestre-facas', 2), h = f.hero, was = Math.atan2(foe.x - h.x, foe.z - h.z);
    only(foe, 3);
    go(0.4, () => expect(Math.hypot(foe.x - h.x, foe.z - h.z)).toBeGreaterThan(1.2));
    const now = Math.atan2(foe.x - h.x, foe.z - h.z);
    expect(Math.abs(Math.atan2(Math.sin(now - was), Math.cos(now - was)))).toBeGreaterThan(1.8);
    expect(blowOf(foe).orbit).toBeGreaterThan(2);
  });
});

describe('ondas da torre', () => {
  it('cada andar tem quatro ondas ou mais, de cinco a nove juntos, e os de cima têm mais que os de baixo', () => {
    const crowds = places.map((p) => p.waves.filter((w) => !duelOf(w[0]!)));
    for (const [i, all] of crowds.entries()) { expect(all.length, `andar ${i + 1}`).toBeGreaterThanOrEqual(4); for (const w of all) { expect(w.length, `andar ${i + 1}`).toBeGreaterThanOrEqual(5); expect(w.length).toBeLessThanOrEqual(9); } }
    expect(crowds.at(-1)!.length).toBeGreaterThan(crowds[0]!.length);
  });
  it('nenhum andar repete a gente do outro, e a torre inteira usa quase todo o bestiário', () => {
    const kinds = places.map((p) => [...new Set(p.waves.flat())].sort().join(' '));
    expect(new Set(kinds).size).toBe(10);
    expect(new Set(places.flatMap((p) => p.waves.flat())).size).toBeGreaterThanOrEqual(28);
    // Chefe solto do mundo não entra na torre: são só os mestres.
    for (const p of places) for (const k of p.waves.flat()) expect(!FOES[k].chief || !!duelOf(k), k).toBe(true);
  });
});
