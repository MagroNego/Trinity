/** O relógio do mundo: a hora sai do tempo de jornada, e por isso as jornadas de antes já têm a sua. */
import { describe, expect, it } from 'vitest';
import { DAY, daysSince, hourAt, WAKE } from '../../src/game/hours';
import { freshJourney, restoreJourney } from '../../src/game/journey';

describe('o relógio do mundo', () => {
  it('uma jornada nova começa de manhã, uma hora passa num minuto de jogo, e o dia dá a volta', () => {
    expect(hourAt(freshJourney().time)).toBe(WAKE);
    expect(hourAt(60)).toBeCloseTo(WAKE + 1, 9);
    expect(hourAt(DAY)).toBeCloseTo(WAKE, 9);
    for (let t = 0; t < DAY * 3; t += 7) { const h = hourAt(t); expect(h >= 0 && h < 24, `${t}`).toBe(true); }
  });
  it('a hora volta com a jornada guardada; uma de antes, ou estragada, também tem hora', () => {
    const j = Object.assign(freshJourney(), { time: DAY * 2 + 754 });
    expect(hourAt(restoreJourney(JSON.stringify(j)).time)).toBeCloseTo(hourAt(j.time), 9);
    // As de antes deste relógio já contavam o tempo; as mais velhas, nem isso.
    expect(hourAt(restoreJourney('{"level":7,"time":43210.7}').time)).toBeCloseTo(hourAt(43210), 9);
    for (const text of ['{"level":7}', '{"time":"ontem"}', '{"time":-40}', 'nada', null]) expect(hourAt(restoreJourney(text).time), String(text)).toBe(WAKE);
  });
  it('conta os dias que passaram, em frações, e nunca para trás', () => {
    expect(daysSince(100, 100 + DAY)).toBe(1);
    expect(daysSince(0, DAY * 2.5)).toBe(2.5);
    expect(daysSince(500, 100)).toBe(0);
  });
});
