/** O ritmo de quadros: corta o que não cabe no tempo da tela, devolve o que sobra, e não fica indo e vindo. */
import { describe, expect, it } from 'vitest';
import { type Graphics, PROFILES } from '../../src/game/graphics';
import { Pace } from '../../src/game/pace';
import { Fight, type Orders } from '../../src/game/rules';

/** Uma placa de mentira: um custo fixo, e cada enfeite com o seu. Revezando, um quadro leva 60% do trabalho e o outro 40%. */
const costOf = (g: Graphics, base: number) => (base + 0.5 * g.shafts + 0.5 * g.body + 0.4 * (g.focus > 0 ? 1 : 0) + 1.6 * g.reflections) * g.scale ** 2;
function play(pace: Pace, g: Graphics, seconds: number, base: (t: number) => number) {
  const turns: { t: number; level: number }[] = [];
  let even = false;
  for (let t = 0; t < seconds; t += 1 / 144) { even = !even; pace.feed(costOf(pace.fit(g), base(t)) * (even ? 1.2 : 0.8)); if (pace.update(1 / 144)) turns.push({ t, level: pace.level }); }
  return turns;
}

describe('ritmo', () => {
  it('com folga, não tira nada; sem meta, nunca', () => {
    expect(play(new Pace(144), PROFILES.fluido, 20, () => 2)).toEqual([]);
    expect(play(new Pace(0), PROFILES.cinema, 20, () => 40)).toEqual([]);
  });
  it('apertada, tira até caber, e o resultado cabe', () => {
    const pace = new Pace(144);
    play(pace, PROFILES.fluido, 30, () => 5);
    expect(pace.level).toBeGreaterThan(0);
    expect(costOf(pace.fit(PROFILES.fluido), 5)).toBeLessThan(1000 / 144);
  });
  it('nunca mexe nas letras do mundo', () => {
    const pace = new Pace(144), { fine, dense, keen } = PROFILES.fluido;
    play(pace, PROFILES.fluido, 60, () => 90);
    expect(pace.fit(PROFILES.fluido)).toMatchObject({ fine, dense, keen });
  });
  it('passado o aperto, tudo volta', () => {
    const pace = new Pace(144);
    play(pace, PROFILES.fluido, 200, (t) => (t < 20 ? 7 : 1));
    expect(pace.level).toBe(0);
  });
  it('na divisa, não fica indo e vindo', () => {
    // Sem um enfeite sobra tempo para devolvê-lo, e com ele não cabe: o pior caso para uma regra simples.
    const pace = new Pace(144), late = (g: Graphics) => (g.reflections ? 6.9 : 3), turns: number[] = [];
    for (let t = 0; t < 600; t += 1 / 144) { pace.feed(late(pace.fit(PROFILES.fluido))); if (pace.update(1 / 144)) turns.push(t); }
    expect(turns.filter((t) => t > 300).length).toBeLessThan(8);
  });
  it('sem cronômetro da placa, o intervalo cheio da tela não conta como aperto; o dobro dele, sim', () => {
    const calm = new Pace(144), late = new Pace(144);
    for (let i = 0; i < 600; i++) { calm.guess(6.94); calm.update(1 / 144); late.guess(13.9); late.update(1 / 72); }
    expect([calm.level, late.level > 0]).toEqual([0, true]);
  });
});

it('a 144 quadros por segundo a luta anda no mesmo tempo que a 60', () => {
  const run = (rate: number) => {
    const f = Object.assign(new Fight(), { kit: 'nove' as const }), at = f.hero.x, order = (n: number): Orders => (n === 0 ? { x: 0, z: 0, skill: 'condensacao' } : { x: 1, z: 0 }), log: number[] = [];
    Object.assign(f, { waves: [] });
    for (let i = 0; i < rate * 3; i++) { const had = !!f.hero.act; f.update(1 / rate, order(i)); if (had && !f.hero.act) log.push((i + 1) / rate); }
    return { free: log[0]!, far: f.hero.x - at };
  };
  const slow = run(60), fast = run(144);
  expect(fast.free).toBeGreaterThan(0.3);
  expect(Math.abs(fast.free - slow.free)).toBeLessThan(0.02);
  expect(fast.far).toBeGreaterThan(2);
  expect(Math.abs(fast.far - slow.far)).toBeLessThan(0.25);
});
