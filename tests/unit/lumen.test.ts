/** A corrida Lúmen: quando começa, quanto rende e o que a encerra. */
import { describe, expect, it } from 'vitest';
import { Fight, FOES, type GameEvent, HERO, LUMEN, type Orders } from '../../src/game/rules';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT } from '../../src/game/realms/bosque';
import { bosqueLand as land } from '../../src/world/bosque';
import { Router, Trip } from '../../src/world/route';

/** Uma reta de 14 m sem água nem obstáculo, e longe dos grupos: o primeiro lugar do mapa que serve. */
const DRY = (() => {
  for (let u = -40; u < 60; u += 4) for (let v = 0; v < 90; v += 4) for (let a = 0; a < 8; a++) {
    const at = land.at(u, v), x = Math.sin(a * 0.785), z = Math.cos(a * 0.785);
    if (Array.from({ length: 40 }, (_, i) => ({ x: at.x + x * i * 0.35, z: at.z + z * i * 0.35 })).every((p) => { const q = land.stand(p, 0.36); return !land.wading(p.x, p.z) && Math.hypot(q.x - p.x, q.z - p.z) < 1e-6; })) return { at, dir: { x, z } };
  }
  throw new Error('não há reta livre');
})(), way = (_: Fight) => DRY.dir;
const STEP = 1 / 60, place = layPlace(LAYOUT), STILL: Orders = { x: 0, z: 0 };
const field = () => { const f = new Fight(place.start, 7, place); f.kit = 'nove'; Object.assign(f.hero, DRY.at); return f; };
const go = (f: Fight, o: Orders, time: number): GameEvent[] => { const seen: GameEvent[] = []; for (let t = 0; t < time - 1e-9; t += STEP) { f.update(STEP, o); seen.push(...f.events); } return seen; };


describe('corrida Lúmen', () => {
  it('segurando a tecla ele dobra a velocidade, e continua depois de soltar; parar encerra', () => {
    const f = field(), d = way(f);
    go(f, d, 0.5);
    expect(f.hero.speed).toBeCloseTo(HERO.speed, 1);
    expect(go(f, { ...d, run: true }, 0.6).filter((e) => e.type === 'lumen')).toHaveLength(1);
    expect(f.hero.speed).toBeGreaterThan(HERO.speed * 1.9);
    expect(f.lumen).toBe(1);
    go(f, way(f), 0.3);
    expect(f.running).toBe(true);
    // Trocar de direção não apaga; parar, sim.
    go(f, STILL, LUMEN.pause * 0.6);
    expect(f.running).toBe(true);
    go(f, STILL, 0.5);
    expect([f.running, f.lumen, f.hero.speed]).toEqual([false, 0, 0]);
  });
  it('não começa com inimigo em cima, mas quem já corre não é freado; bater e apanhar encerram', () => {
    const wake = (f: Fight) => { f.foes.push({ id: 900, kind: 'guerreiro', x: f.hero.x + 4, z: f.hero.z + 4, heading: 0, speed: 0, life: 900, most: 900, state: 'anda', t: 0, rest: 99, struck: false, y: 0, vy: 0, slam: false, mark: 0, fed: 0, hard: 0, feint: 0, leap: 0, side: 1, drift: 1, posture: 0, open: 1.15, calm: 9, hunt: 0, weary: 0, down: 0, push: { x: 0, z: 0 } } as unknown as Fight['foes'][number]); };
    const late = field(); wake(late);
    go(late, { ...way(late), run: true }, 0.4);
    expect([late.fighting, late.running]).toEqual([true, false]);
    const f = field(); go(f, { ...way(f), run: true }, 0.4); wake(f);
    go(f, way(f), 0.3);
    expect([f.fighting, f.running]).toEqual([true, true]);
    go(f, { ...way(f), attack: true }, 0.1);
    expect(f.running).toBe(false);
    const hurt = field(); go(hurt, { ...way(hurt), run: true }, 0.4);
    (hurt as unknown as { strike(d: number, h: number): void }).strike(FOES.guerreiro.damage, 0);
    go(hurt, way(hurt), STEP * 2);
    expect(hurt.running).toBe(false);
  });
  it('atravessa a terra pela estrada sem sair do chão, no dobro da pressa', () => {
    const time = (run: boolean) => {
      const f = field(), to = land.mark('pouso-ponte'), trip = new Trip(new Router(land).find(f.hero, to));
      let t = 0;
      for (; t < 60 && Math.hypot(f.hero.x - to.x, f.hero.z - to.z) > 1.5; t += STEP) {
        trip.follow(f.hero);
        const p = trip.left < 2.5 ? to : trip.ahead(2.5), d = Math.hypot(p.x - f.hero.x, p.z - f.hero.z) || 1;
        f.foes.length = 0;
        f.hero.life = 100;
        f.update(STEP, { x: (p.x - f.hero.x) / d, z: (p.z - f.hero.z) / d, run });
        const at = land.stand(f.hero, HERO.radius);
        expect(Math.hypot(at.x - f.hero.x, at.z - f.hero.z)).toBeLessThan(0.05);
      }
      return t;
    };
    const walk = time(false), run = time(true);
    expect(walk).toBeLessThan(30);
    expect(run / walk).toBeLessThan(0.6);
  });
});
