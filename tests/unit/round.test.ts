import { describe, expect, it } from 'vitest';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT } from '../../src/game/realms/bosque';
import { calm, Fight, FOES, type GameEvent, HERO, ROUND } from '../../src/game/rules';
import { PRIZES } from '../../src/game/journey';
import { charmAt, CHARMS } from '../../src/game/charms';
import { bosqueLand as land } from '../../src/world/bosque';

const STEP = 1 / 60, STILL = { x: 0, z: 0 }, place = layPlace(LAYOUT), round = land.rounds[0]!, [first, , third] = round.packs as [typeof round.packs[0], typeof round.packs[0], typeof round.packs[0]];
/** Ele ao lado do primeiro grupo, sem ninguém o ter visto. */
function near(away = 9): Fight {
  const f = new Fight(place.start, 4, place);
  f.kit = 'nove';
  Object.assign(f.hero, land.stand({ x: first.x - away * 0.7, z: first.z - away * 0.7 }, HERO.radius));
  run(f, 1.2);
  return f;
}
function run(f: Fight, time: number): GameEvent[] { const seen: GameEvent[] = []; for (let t = 0; t < time; t += STEP) { f.hero.life = 100; f.update(STEP, STILL); seen.push(...f.events); } return seen; }
const of = (f: Fight, pack: string) => f.foes.filter((o) => o.post?.pack === pack && o.state !== 'morto');
const slay = (f: Fight, pack: string) => { for (const o of of(f, pack)) { o.life = 1; o.state = 'anda'; (f as unknown as { wound(...a: unknown[]): void }).wound(o, 50, 0, false, false); } };

describe('lugar de caça', () => {
  it('fica perto da entrada, em chão livre, e de onde ele começa ninguém o vê', () => {
    for (const p of round.packs) for (const [, dx, dz] of p.foes) { const at = { x: p.x + dx, z: p.z + dz }, to = land.stand(at, 0.5); expect(Math.hypot(to.x - at.x, to.z - at.z), p.id).toBeLessThan(0.02); }
    expect(Math.hypot(first.x - place.start.x, first.z - place.start.z)).toBeLessThan(18);
    const f = new Fight(place.start, 4, place);
    run(f, 3);
    expect(f.foes.length).toBeGreaterThan(0);
    expect([f.foes.every(calm), f.fighting, f.stage]).toEqual([true, false, 'caminho']);
  });
  it('em todos, cada um nasce em chão livre, os grupos não se veem uns aos outros, e o nível sobe de um para o outro', () => {
    // Dois lugares podem servir ao mesmo nível: o que não pode é a lista voltar atrás.
    let before = 0;
    for (const r of land.rounds) {
      for (const p of r.packs) for (const [kind, dx, dz] of p.foes) { const at = { x: p.x + dx, z: p.z + dz }, to = land.stand(at, FOES[kind].radius); expect(Math.hypot(to.x - at.x, to.z - at.z), `${p.id} ${kind}`).toBeLessThan(0.02); }
      r.packs.forEach((a, i) => r.packs.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} e ${b.id}`).toBeGreaterThan(9)));
      expect(r.level[0], r.id).toBeGreaterThanOrEqual(before);
      before = r.level[0];
      // Quem só aparece enquanto um pedido está aberto não tem marco no mapa: o pedido aponta para o lugar em volta dele.
      if (r.packs.every((p) => p.ready)) expect(land.marks!.some((m) => m.id === r.id), r.id).toBe(false);
      else expect(land.mark(r.id).kind).toBe('ronda');
    }
  });
  it('esperam no posto sem contar como luta; quando um apanha, o grupo dele vem, e só o dele', () => {
    const f = near();
    expect(of(f, first.id).every((o) => o.state === 'vigia')).toBe(true);
    const [one] = of(f, first.id);
    (f as unknown as { wound(...a: unknown[]): void }).wound(one, 5, 0, false, false);
    expect(of(f, first.id).filter(calm)).toEqual([]);
    expect(f.fighting).toBe(true);
    expect(f.foes.filter((o) => o.post!.pack !== first.id).every(calm)).toBe(true);
  });
  it('de perto notam sozinhos', () => {
    const f = near();
    Object.assign(f.hero, { x: first.x - ROUND.sight * 0.6, z: first.z - ROUND.sight * 0.6 });
    run(f, 0.1);
    expect(f.fighting).toBe(true);
  });
  it('voltam no relógio, contado da queda do último, estando ele ali ou não', () => {
    const f = near(), cleared = () => f.events.find((e) => e.type === 'limpou');
    slay(f, first.id);
    expect(cleared()).toMatchObject({ pack: first.id, back: round.every });
    run(f, round.every - 1);
    expect(of(f, first.id)).toEqual([]);
    run(f, 1.1);
    expect(of(f, first.id)).toHaveLength(first.foes.length);
  });
  it('quem foge longe os deixa: voltam ao posto, inteiros, e a luta acaba', () => {
    const f = near();
    (f as unknown as { rouse(p: string): void }).rouse(first.id);
    of(f, first.id).forEach((o) => { o.life = 10; });
    run(f, 0.5);
    Object.assign(f.hero, land.stand({ x: place.start.x + 9, z: place.start.z - 9 }, HERO.radius));
    run(f, 9);
    const back = of(f, first.id);
    expect(back).toHaveLength(first.foes.length);
    expect(back.every((o) => o.state === 'vigia' && o.life > 100 && Math.hypot(o.x - o.post!.x, o.z - o.post!.z) < 1.2)).toBe(true);
    expect(f.fighting).toBe(false);
  });
  it('de longe somem sem render nada, e o chão não enche de espólio', () => {
    const f = near();
    for (let i = 0; i < 9; i++) { slay(f, first.id); (f as unknown as { fallen: Map<string, number> }).fallen.clear(); run(f, 1); }
    expect(f.drops.length).toBeLessThanOrEqual(ROUND.drops);
    const far = land.mark('refugio');
    Object.assign(f.hero, { x: far.x, z: far.z });
    const seen = run(f, 1.7);
    expect(f.foes).toEqual([]);
    expect(seen.some((e) => e.type === 'limpou')).toBe(false);
  });
  it('um grupo de caça de pé não segura a emboscada da estrada', () => {
    const f = near(), camp = land.camps.find((c) => c.id === 'estrada')!;
    Object.assign(f.hero, { x: camp.x + 1.5, z: camp.z + 1.5 });
    run(f, 0.2);
    expect(f.stage).toBe('emboscada');
    expect(f.foes.some((o) => o.post)).toBe(true);
    for (const o of f.foes) if (!o.post) { o.life = 0; o.state = 'morto'; o.t = 0; }
    run(f, 0.1);
    expect(f.stage).toBe('caminho');
    void third;
  });
  it('vencida, a arena se cala: não fecha de novo, a estrada segue, e os grupos continuam voltando', () => {
    const f = near();
    (f as unknown as { leave(): void }).leave();
    expect([f.stage, [...f.won]]).toEqual(['caminho', ['templo']]);
    expect(f.events).toContainEqual({ type: 'dominio', field: 'templo', x: place.arena.x, z: place.arena.z });
    slay(f, first.id);
    run(f, round.every + 1.5);
    expect(of(f, first.id).length).toBe(first.foes.length);
    f.foes = [];
    Object.assign(f.hero, { x: place.arena.x + 4, z: place.arena.z });
    run(f, 0.5);
    expect([f.closed, f.stage]).toEqual([false, 'caminho']);
    // E quem cai depois disso acorda no pouso, e não na arena.
    f.wakeAt({ x: place.start.x, z: place.start.z, heading: 0 });
    f.hero.life = 0;
    expect(f.revive()).toBe(true);
    expect([f.stage, f.hero.x]).toEqual(['caminho', place.start.x]);
  });
  it('a terra tem três arenas, e vale sempre a mais perto: cada uma com o chefe, a dureza e o prêmio dela', () => {
    const fields = place.fields!, f = near();
    expect(fields.map((p) => p.field)).toEqual(['templo', 'portao-sul', 'lago-gelado']);
    expect(Object.keys(PRIZES).sort()).toEqual(fields.map((p) => p.field!).sort());
    for (const p of fields) {
      expect(p.land, p.field).toBe(place.land);
      expect(p.boss, p.field).toBeTruthy();
      f.foes = [];
      f.travel(place);
      Object.assign(f.hero, { x: p.arena.x + p.arena.r + 6, z: p.arena.z });
      f.foes = [];
      run(f, 0.05);
      expect(f.place.field).toBe(p.field);
      Object.assign(f.hero, { x: p.arena.x, z: p.arena.z });
      run(f, 0.1);
      expect([f.stage, f.closed], p.field).toEqual(['entrada', true]);
    }
  });
  it('no Refúgio ninguém luta, e fora dele a estrada volta a ser estrada', () => {
    const f = new Fight(place.start, 4, place), haven = place.havens?.[0];
    Object.assign(f.hero, { x: haven!.x, z: haven!.z });
    run(f, 0.1);
    expect(f.stage).toBe('refugio');
    Object.assign(f.hero, { x: haven!.x + haven!.r + 3, z: haven!.z });
    run(f, 0.1);
    expect(f.stage).toBe('caminho');
    for (const c of land.camps) expect(Math.hypot(c.x - haven!.x, c.z - haven!.z), c.id).toBeGreaterThan(haven!.r + c.wake + 8);
    for (const r of land.rounds) for (const p of r.packs) expect(Math.hypot(p.x - haven!.x, p.z - haven!.z), p.id).toBeGreaterThan(haven!.r + ROUND.leash);
  });
  it('de dentro do terreiro de casa ninguém o nota', () => {
    const home = place.havens!.find((h) => Math.hypot(h.x - land.mark('lar').x, h.z - land.mark('lar').z) < 6)!;
    for (const c of land.camps) expect(Math.hypot(c.x - home.x, c.z - home.z), c.id).toBeGreaterThan(home.r + c.wake);
    for (const r of land.rounds) for (const p of r.packs) expect(Math.hypot(p.x - home.x, p.z - home.z), p.id).toBeGreaterThan(home.r + ROUND.leash);
  });
});

describe('os amuletos que caem', () => {
  const sure = (f: Fight, n: number) => { (f as unknown as { charmed: () => number }).charmed = () => n; return f; }, charm = charmAt(round.id)!, fallen = (f: Fight) => f.drops.filter((d) => d.charm).map((d) => d.charm);
  it('num lugar de caça, quem cai pode deixar o de lá, e só o de lá; acima da chance, nada', () => {
    const f = sure(near(), CHARMS[charm].from!.chance - 1e-6), many = of(f, first.id).length;
    slay(f, first.id);
    expect(fallen(f)).toEqual(Array(many).fill(charm));
    const g = sure(near(), CHARMS[charm].from!.chance);
    slay(g, first.id);
    expect([fallen(g), g.drops.length > 0]).toEqual([[], true]);
  });
  it('a lanterna o recolhe como o resto, e o chão cheio nunca some com ele', () => {
    const f = sure(near(), 0);
    slay(f, first.id);
    const loot = (f as unknown as { leaveLoot(at: object, what: object, round: boolean): void }).leaveLoot.bind(f);
    for (let k = 0; k < ROUND.drops + 20; k++) loot(first, { coins: 1, sparks: 0, loot: null, count: 1 }, true);
    expect(fallen(f).length).toBeGreaterThan(0);
    expect(f.drops.filter((d) => !d.charm).length).toBeLessThanOrEqual(ROUND.drops + 1);
  });
  it('o resto do que cai não muda por causa deles', () => {
    const plain = (n: number) => { const f = sure(near(), n); slay(f, first.id); return f.drops.filter((d) => !d.charm).map((d) => [d.coins, d.sparks, d.loot]); };
    expect(plain(0)).toEqual(plain(0.99));
  });
  it('na estrada não cai nenhum', () => {
    const f = sure(near(), 0);
    for (const o of of(f, first.id)) { delete (o as { post?: unknown }).post; o.life = 1; o.state = 'anda'; (f as unknown as { wound(...a: unknown[]): void }).wound(o, 50, 0, false, false); }
    expect(fallen(f)).toEqual([]);
  });
});
