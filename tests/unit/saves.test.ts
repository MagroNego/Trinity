import { describe, expect, it } from 'vitest';
import { freshJourney } from '../../src/game/journey';
import { dated, hours, Saves, SLOTS } from '../../src/game/saves';

const shelf = (start: Record<string, string> = {}) => { const m = new Map(Object.entries(start)); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
describe('os espaços de jornada', () => {
  it('quem já jogava encontra a jornada dele no primeiro espaço', () => {
    const s = new Saves(shelf({ 'trinity.jornada.1': JSON.stringify({ level: 12, coins: 340 }) }));
    expect([s.now, s.load().level, s.load().coins, s.peek(1), s.peek(2)]).toEqual([0, 12, 340, null, null]);
  });
  it('começar num espaço vazio não toca nos outros, e trocar volta para cada um', () => {
    const box = shelf({ 'trinity.jornada.1': JSON.stringify({ level: 12 }) }), first = new Saves(box);
    first.begin(1);
    // Entre apagar e recarregar, o jogo que ainda está na tela não escreve por cima.
    first.save({ ...freshJourney(), level: 12 });
    const second = new Saves(box);
    expect([second.now, second.load().level, second.peek(1)]).toEqual([1, 1, null]);
    second.save({ ...freshJourney(), level: 3 });
    expect(SLOTS.map((_, i) => second.peek(i)?.level ?? null)).toEqual([12, 3, null]);
    second.take(0);
    expect(new Saves(box).load().level).toBe(12);
  });
  it('apagar um espaço cheio guarda uma cópia do que havia', () => {
    const box = shelf({ 'trinity.jornada.1': JSON.stringify({ level: 20 }) });
    new Saves(box).begin(0);
    expect([new Saves(box).load().level, JSON.parse(box.m.get('trinity.jornada.1.antiga')!).level]).toEqual([1, 20]);
  });
  it('sem lugar para guardar, joga-se assim mesmo', () => { const s = new Saves(null); s.save(freshJourney()); expect([s.now, s.load().level, s.peek(0)]).toEqual([0, 1, null]); });
  it('diz o tempo e a data em palavras curtas', () => { expect([hours(20), hours(780), hours(12_240)]).toEqual(['agora há pouco', '13 min', '3 h 24']); expect(dated(new Date(2026, 11, 27, 9, 5).getTime())).toBe('27/12 às 09:05'); });
});
