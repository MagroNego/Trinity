/** A falha do Lázaro: quando, quanto, e o que nunca falha. */
import { Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { DOOM } from '../../src/game/duelists';
import type { Foe } from '../../src/game/rules';
import { Falter, garble, STEADY } from '../../src/game/tear';

const STEP = 1 / 60, him = (over: Partial<Foe> = {}): Foe => ({ kind: 'cientista', state: 'anda', t: 1, blow: 0, life: 100, most: 100, ...over }) as Foe;
/** Quanto ele falha em `time` segundos: a média, o pior momento e quantas vezes o desenho trocou. */
function run(f: Foe, time = 20, each?: (falter: Falter, t: number) => void) {
  const falter = new Falter(new Object3D(), 2), beats = new Set<number>();
  let sum = 0, top = 0, stuck = 0, held = 0, n = 0;
  for (let t = 0; t < time; t += STEP, n++) {
    each?.(falter, t);
    const { amount, beat } = falter.update(f, STEP);
    sum += amount; top = Math.max(top, amount); beats.add(beat);
    if (falter.stuck) { falter.owed += STEP; stuck++; } else falter.owed = 0;
    held = Math.max(held, falter.owed);
  }
  return { mean: sum / n, top, beats: beats.size, stuck, held, falter };
}

describe('a falha do Lázaro', () => {
  it('nunca para de todo, vem em rajadas, e cresce conforme ele apanha', () => {
    const whole = run(him()), worn = run(him({ life: 30 }));
    expect(whole.mean).toBeGreaterThan(0.15);
    expect(whole.mean).toBeLessThan(0.4);
    expect(whole.top).toBeGreaterThan(0.4);
    expect(worn.mean).toBeGreaterThan(whole.mean * 1.3);
    // Troca de desenho umas quinze vezes por segundo: menos lê como lentidão, mais lê como chuvisco.
    expect(whole.beats / 20).toBeGreaterThan(13);
    expect(whole.beats / 20).toBeLessThan(17);
  });
  it('a chama no peito não está entre o que falha', () => { const { tear } = new Falter(new Object3D(), 2); expect([...tear.first, ...tear.rest]).not.toContain('guarda-olho'); expect(tear.first).toContain('obscuro'); });
  it('o corpo só trava andando, e por um instante: num golpe ele chega na hora', () => {
    const walking = run(him({ life: 30 }));
    expect(walking.stuck).toBeGreaterThan(5);
    expect(walking.held).toBeLessThan(0.13);
    expect(run(him({ life: 30, state: 'golpe', blow: 1, t: 0.1 })).stuck).toBe(0);
  });
  it('apanhar e sumir dão um tranco que passa logo', () => {
    const falter = new Falter(new Object3D(), 2), f = him();
    falter.jolt(1);
    expect(falter.update(f, STEP).amount).toBeGreaterThan(0.85);
    expect(falter.tear.spread).toBeGreaterThan(0.9);
    for (let t = 0; t < 1; t += STEP) falter.update(f, STEP);
    expect(falter.tear.amount).toBeLessThan(0.75);
  });
  it('no golpe final ela só cresce, e toma o corpo inteiro', () => {
    const falter = new Falter(new Object3D(), 2), f = him({ state: 'golpe', blow: DOOM.blow, life: 25, t: 0 });
    const late: number[] = [];
    for (f.t = 0; f.t < DOOM.wind; f.t += STEP) { falter.update(f, STEP); if (f.t > DOOM.wind * 0.8) late.push(falter.tear.amount); }
    expect(Math.min(...late)).toBeGreaterThan(0.6);
    expect(falter.tear.spread).toBe(1);
  });
});

describe('o nome embaralhado', () => {
  it('sem falha é o nome, letra por letra; com falha, tem o mesmo tamanho e os mesmos espaços', () => {
    const name = 'Lázaro, o cientista';
    expect(garble(name, STEADY)).toBe(name);
    let changed = 0;
    for (let beat = 0; beat < 60; beat++) { const out = garble(name, { k: 0.6, beat }); expect([...out]).toHaveLength([...name].length); expect([...out].map((c) => c === ' ')).toEqual([...name].map((c) => c === ' ')); expect(out).not.toMatch(/[<>&"]/); changed += [...out].filter((c, i) => c !== [...name][i]).length; }
    // Dá para ler: em média, menos de um terço das letras troca.
    expect(changed / 60).toBeGreaterThan(1);
    expect(changed / 60).toBeLessThan(name.length / 3);
  });
});
