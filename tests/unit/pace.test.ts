import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Fight, type Orders } from '../../src/game/rules';
import { PROFILES } from '../../src/game/graphics';
import { restore } from '../../src/game/ui/settings';

describe('a imagem é a que o jogador escolheu', () => {
  it('o perfil de 144 Hz desenha o mesmo que o Cinema, menos o rastro de movimento', () => {
    const { motion: _m, pace: _p, ...cinema } = PROFILES.cinema, { motion, pace, ...fast } = PROFILES.fluido;
    expect(fast).toEqual(cinema);
    expect([motion, pace]).toEqual([0, 144]);
  });
  it('nada no jogo troca a imagem por uma mais simples: a página só lê as opções dele', () => {
    const main = readFileSync(new URL('../../src/game/main.ts', import.meta.url), 'utf8');
    expect(main).toContain('game.setGraphics(settings.graphics, lens)');
    expect(main.match(/setGraphics\(/g)).toHaveLength(1);
    expect(main).not.toMatch(/settings\.graphics\.\w+ = /);
  });
  it('quem ficou com o herói em letra maior, do perfil antigo, recebe a letra certa', () => {
    expect(restore(JSON.stringify({ quality: 'sua', graphics: { ...PROFILES.cinema, body: 1, pace: 144 } })).graphics).toMatchObject({ body: 2, pace: 144, scale: 1 });
    expect(restore(JSON.stringify({ quality: 'sua', graphics: { ...PROFILES.cinema, fine: false, body: 1 } })).graphics.body).toBe(1);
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
