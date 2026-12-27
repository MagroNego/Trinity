import { describe, expect, it } from 'vitest';
import { CHESTS, freshJourney, openChest, restoreJourney } from '../../src/game/journey';
import { keepIn, keepNear, type Place, type Spot, fromCenter } from '../../src/game/place';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT as HAVEN } from '../../src/game/realms/bosque';
import { bosqueLand } from '../../src/world/bosque';
import { ROOM_LAYOUTS } from '../../src/game/realms/salas';
import { STREET as VILA } from '../street';
import { Fight, HERO } from '../../src/game/rules';

const STILL = { x: 0, z: 0 }, R = HERO.radius;
/** Todo lugar a que se chega andando, a partir de um ponto, em passos de 15 cm. */
function reach(from: Spot, place: Place, closed: boolean): Spot[] {
  const step = 0.15, seen = new Map<string, Spot>(), queue = [from], key = (p: Spot) => `${Math.round(p.x / step)},${Math.round(p.z / step)}`;
  seen.set(key(from), from);
  while (queue.length && seen.size < 60000) {
    const p = queue.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      let to = keepIn(p, { x: p.x + dx * step, z: p.z + dz * step }, R, closed, place);
      if (!place.room && fromCenter(to.x, to.z, place) > place.arena.r + 0.5) to = keepNear(to, R, place);
      if (!seen.has(key(to))) { seen.set(key(to), to); queue.push(to); }
    }
  }
  return [...seen.values()];
}
const near = (all: readonly Spot[], p: Spot) => Math.min(...all.map((a) => Math.hypot(a.x - p.x, a.z - p.z)));

describe('salas', () => {
  it('na igreja e na casa se chega a pé a quem está lá, à arca, ao fogo e à saída', () => {
    for (const layout of Object.values(ROOM_LAYOUTS)) {
      const place = layPlace(layout), all = reach(place.start, place, true), { x0, x1, z0, z1 } = place.room!;
      for (const p of all) { expect(p.x).toBeGreaterThanOrEqual(x0); expect(p.x).toBeLessThanOrEqual(x1); expect(p.z).toBeGreaterThanOrEqual(z0); expect(p.z).toBeLessThanOrEqual(z1); }
      for (const f of place.folk!) expect(near(all, f), `${place.id}: ${f.id}`).toBeLessThan(1.6);
      for (const d of [...place.doors!, ...place.rests!]) expect(near(all, d), place.id).toBeLessThan(0.6);
    }
  });
  it('as portas de fora ficam ao alcance, e a da vila não acorda a emboscada', () => {
    const land = layPlace(HAVEN), vila = layPlace(VILA), door = vila.doors![0]!, church = land.doors!.find((d) => d.to === 'capela')!, at = bosqueLand.stand(church, 0.36);
    expect(Math.hypot(at.x - church.x, at.z - church.z)).toBeLessThan(0.8);
    expect(near(reach(vila.start, vila, false), door)).toBeLessThan(0.8);
    expect(Math.hypot(door.x - vila.ambush.x, door.z - vila.ambush.z)).toBeGreaterThan(vila.ambush.wake + 1.5);
  });
  it('entrar guarda o lado de fora, e sair devolve tudo como estava', () => {
    const place = layPlace(VILA), f = new Fight(place.start, 5, place), door = place.doors![0]!;
    Object.assign(f.hero, { x: door.x, z: door.z, life: 61 });
    const drop = { x: 1, z: 2 } as never;
    f.drops = [drop];
    f.update(1 / 60, { ...STILL, talk: true });
    expect(f.events).toContainEqual({ type: 'porta', to: 'casa' });
    f.visit(layPlace(ROOM_LAYOUTS.casa), door);
    expect([f.stage, f.place.id, f.drops.length]).toEqual(['refugio', 'casa', 0]);
    for (let i = 0; i < 120; i++) f.update(1 / 60, STILL);
    // Nasce ao lado da saída: a mesma tecla o leva de volta.
    f.update(1 / 60, { ...STILL, talk: true });
    expect(f.events).toContainEqual({ type: 'porta', to: 'fora' });
    f.comeOut();
    expect([f.stage, f.place.id, f.ambushed]).toEqual(['caminho', 'rua', false]);
    expect(f.drops).toEqual([drop]);
    expect(f.hero.x).toBeCloseTo(door.x);
    expect(f.hero.life).toBeGreaterThanOrEqual(61);
  });
  it('em luta, a porta não abre', () => {
    const place = layPlace(VILA), f = new Fight(place.start, 5, place), door = place.doors![0]!;
    f.skipTo(0);
    for (let i = 0; i < 300 && !f.fighting; i++) f.update(1 / 60, STILL);
    Object.assign(f.hero, { x: door.x, z: door.z });
    expect(f.fighting).toBe(true);
    expect(f.door).toBeNull();
  });
  it('a arca rende uma vez, e isso fica salvo', () => {
    const j = freshJourney();
    expect(openChest(j, 'casa')).toBe(true);
    expect(openChest(j, 'casa')).toBe(false);
    expect(j.coins).toBe(CHESTS.casa!.coins);
    expect(restoreJourney(JSON.stringify(j)).chests).toEqual(['casa']);
    expect(restoreJourney('{"chests":[1,null]}').chests).toEqual([]);
  });
});
