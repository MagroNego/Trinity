import { describe, expect, it } from 'vitest';
import { MAX_RIPPLES, RIPPLE_LIFE, Ripples } from '../../src/engine/scene/ripples';
import { Waders } from '../../src/game/waders';
import { BOSQUE, bosqueLand as land } from '../../src/world/bosque';
import { SINK } from '../../src/world/land';

describe('a água sente quem passa', () => {
  it('um anel é levado pela corrente, envelhece e some; cheia, a fila solta o mais velho', () => {
    const r = new Ripples();
    r.drop(10, 3, 4, 0.8, 0.5, -1);
    r.update(11);
    const [x, z, age, force] = r.uniforms.uRipples.value[0]!.toArray();
    expect([r.count, x, z, age, force]).toEqual([1, 3.5, 3, 1, 0.8]);
    r.update(10 + RIPPLE_LIFE + 0.1);
    expect(r.count).toBe(0);
    for (let i = 0; i < MAX_RIPPLES + 5; i++) r.drop(20, i, 0);
    r.update(20.1);
    expect([r.count, r.uniforms.uRipples.value[0]!.x]).toEqual([MAX_RIPPLES, 5]);
  });
  const ford = BOSQUE.fords[0]!, at = land.at(...ford.at), s = land.streams.near(at.x, at.z);
  const listen = () => { const rings: number[] = [], splashes: number[] = []; return { rings, splashes, ring: (_x: number, _z: number, f: number) => { rings.push(f); }, splash: (_x: number, _z: number, f: number) => { splashes.push(f); } }; };
  it('andando no vau ele deixa um rastro e respinga; parado, a corrente bate nele e os anéis são poucos', () => {
    const w = new Waders(), who = { x: at.x - s.dz * 1.9, z: at.z + s.dx * 1.9 }, out = listen();
    // De perto de uma margem até o meio do riacho, a 2,4 m/s.
    for (let i = 0; i < 48; i++) { who.x += (s.dz * 2.4) / 60; who.z -= (s.dx * 2.4) / 60; w.update(1 / 60, land, [who], out); }
    expect(out.rings.length).toBeGreaterThan(6);
    expect(out.splashes.length).toBeGreaterThan(1);
    expect(w.height(who)).toBeLessThan(-SINK * 0.8);
    const still = listen();
    for (let i = 0; i < 120; i++) w.update(1 / 60, land, [who], still);
    expect(still.rings.length).toBeLessThan(5);
    expect(still.splashes).toHaveLength(0);
    // Parado, a água vem com a velocidade e o rumo do riacho.
    expect(w.wet[0]!.dx * s.dx + w.wet[0]!.dz * s.dz).toBeGreaterThan(0.2);
  });
  it('no ar, nascendo ou caído, ele continua na altura do chão dali, e não toca a água', () => {
    const w = new Waders(), high = { ...land, floor: () => 6.4, wading: () => false } as unknown as typeof land, who = { x: 0, z: 0 }, out = listen();
    let up = false;
    for (let i = 0; i < 40; i++) { up = i > 10; w.update(1 / 60, high, [who], out, () => up); expect(w.height(who)).toBe(6.4); }
    const wet = { x: at.x, z: at.z };
    for (let i = 0; i < 40; i++) w.update(1 / 60, land, [wet], out, () => true);
    expect([out.rings.length, out.splashes.length, w.wet.length]).toEqual([0, 0, 0]);
  });
  it('em terra e em cima da ponte ninguém se molha, e fora de terra aberta não há o que molhar', () => {
    const w = new Waders(), out = listen(), dry = { ...land.at(8, 12) }, bridge = { x: land.bridges[0]!.x, z: land.bridges[0]!.z };
    for (let i = 0; i < 30; i++) w.update(1 / 60, land, [dry, bridge], out);
    w.update(1 / 60, undefined, [dry], out);
    expect([w.wet.length, out.rings.length, w.height(dry), w.height(bridge)]).toEqual([0, 0, 0, 0]);
  });
});
