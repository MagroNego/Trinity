/** A música e os sons, sem placa de som: o que toca, quando e em que altura. */
import { describe, expect, it } from 'vitest';
import { SOUNDS, STEPS_ON } from '../../src/game/audio/effects';
import { hz, VOICES } from '../../src/game/audio/instruments';
import { notesAt, STEPS, stepTime, type Tension, themeOf } from '../../src/game/audio/score';
import { AMBIENCES } from '../../src/game/audio/sound';
import { REALMS } from '../../src/game/realms';
import { FLOOR_IDS } from '../../src/game/tower';

const PLACES = [...REALMS.map((r) => r.id), 'refugio', ...FLOOR_IDS], TENSIONS: readonly Tension[] = [0, 1, 2, 3];
const cycle = (place: string) => themeOf(place).chords.length * STEPS;

describe('música', () => {
  it('todo lugar tem tema, som de fundo e chão, e toda nota tem quem a toque', () => {
    for (const place of PLACES) {
      expect(AMBIENCES[place], place).toBeDefined();
      expect(STEPS_ON[AMBIENCES[place]!.ground]).toBeTypeOf('function');
      for (const t of TENSIONS) for (let k = 0; k < 2 * cycle(place); k++) for (const n of notesAt(place, k, t)) {
        expect(VOICES[n.inst], n.inst).toBeTypeOf('function');
        expect(n.midi, `${place} ${n.inst}`).toBeGreaterThanOrEqual(24);
        expect(n.midi, `${place} ${n.inst}`).toBeLessThanOrEqual(98);
        expect(n.vel).toBeGreaterThan(0);
        expect(n.vel).toBeLessThanOrEqual(1);
        expect(n.long).toBeGreaterThan(0);
      }
    }
  });
  it('a luta entra por cima: mais notas, mais depressa, e o chefe traz as vozes', () => {
    const count = (place: string, t: Tension) => { let n = 0; for (let k = 0; k < cycle(place); k++) n += notesAt(place, k, t).length; return n; };
    for (const place of PLACES.filter((p) => p !== 'refugio')) {
      expect(count(place, 1), place).toBeGreaterThan(1.3 * count(place, 0));
      expect(count(place, 2), place).toBeGreaterThan(count(place, 1));
      expect(count(place, 3), place).toBeGreaterThan(count(place, 2));
      expect(stepTime(themeOf(place), 1)).toBeLessThan(stepTime(themeOf(place), 0));
    }
    expect(notesAt('lua', 0, 2).some((n) => n.inst === 'coro')).toBe(true);
  });
  it('andando, o canto só entra na segunda volta', () => {
    const lead = (round: number) => { const { lead: inst, pluck } = themeOf('bosque'); expect(inst).not.toBe(pluck); let n = 0; for (let k = 0; k < cycle('bosque'); k++) n += notesAt('bosque', round * cycle('bosque') + k, 0).filter((x) => x.inst === inst).length; return n; };
    expect(lead(0)).toBe(0);
    expect(lead(1)).toBe(themeOf('bosque').tune.length);
  });
  it('na torre é a mesma música: o mesmo baixo, meio tom acima a cada andar', () => {
    const bass = (place: string) => { const all: number[] = []; for (let k = 0; k < cycle(place); k++) for (const n of notesAt(place, k, 0)) if (n.inst === 'baixo') all.push(n.midi); return all; };
    const first = bass('andar1');
    FLOOR_IDS.forEach((id, i) => expect(bass(id).map((m) => m - i), id).toEqual(first));
    expect(new Set(FLOOR_IDS.map((id) => JSON.stringify(themeOf(id).tune))).size).toBe(10);
  });
});

it('todo som é uma função, e a altura das notas é a do piano', () => {
  for (const [name, f] of Object.entries(SOUNDS)) expect(f, name).toBeTypeOf('function');
  expect(hz(69)).toBe(440);
  expect(hz(57)).toBeCloseTo(220);
});
