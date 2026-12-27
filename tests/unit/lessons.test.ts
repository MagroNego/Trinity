import { describe, expect, it } from 'vitest';
import { LESSONS, Lessons, PATIENCE } from '../../src/game/lessons';
import type { Fight, GameEvent } from '../../src/game/rules';
import { DEFAULT_KEYS } from '../../src/game/ui/settings';

const world = (over: object = {}) => ({ hero: { x: 0, z: 0, life: 100, moon: 40 }, might: { life: 100 }, foes: [] as object[], events: [] as GameEvent[], drops: [], flasks: 5, stage: 'caminho', since: 9, fighting: false, place: { land: {} }, ...over }) as unknown as Fight;
const key = (a: string) => `<${a}>`, wait = (l: Lessons, f: Fight, seconds: number) => { for (let t = 0; t < seconds; t += 0.1) { l.update(f, 0.1); (f as unknown as { events: GameEvent[] }).events = []; } };
const foe = { state: 'anda', x: 1, z: 1 };
describe('as lições do começo', () => {
  it('vem uma por vez: primeiro andar, e ela some quando ele anda', () => {
    const l = new Lessons([], 1), f = world();
    wait(l, f, 2);
    expect(l.text(key)).toBe('<andar> anda');
    for (let i = 0; i < 12; i++) { f.hero.x += 0.4; l.update(f, 0.1); }
    expect(l.text(key)).toBe('');
  });
  it('na luta ensina a ceifar, e só passa adiante depois de quatro acertos', () => {
    const heard = ['licao:andar'], l = new Lessons(heard, 1), f = world({ fighting: true, foes: [foe] });
    wait(l, f, 2);
    expect(l.text(key)).toContain('<ataque> ceifa');
    for (let i = 0; i < 4; i++) { (f as unknown as { events: object[] }).events = [{ type: 'acerto' }]; l.update(f, 0.1); }
    expect(heard).toContain('licao:ceifa');
    wait(l, f, 2);
    expect(l.text(key)).toContain('investida');
  });
  it('quem faz antes de ouvir não ouve, e quem não faz é deixado em paz', () => {
    const heard = ['licao:andar', 'licao:ceifa', 'licao:investida'], l = new Lessons(heard, 1), f = world({ fighting: true, foes: [foe], events: [{ type: 'aparou' }] });
    l.update(f, 0.1);
    expect(heard).toContain('licao:aparar');
    wait(l, f, 2);
    expect(l.text(key)).toContain('<colheita>');
    wait(l, f, PATIENCE + 1);
    expect(heard).toContain('licao:colheita');
  });
  it('no Refúgio e para quem já passou do começo, silêncio', () => {
    const l = new Lessons([], 1), f = world({ stage: 'refugio' }), old = new Lessons([], 5);
    wait(l, f, 5); wait(old, world(), 5);
    expect([l.text(key), old.text(key)]).toEqual(['', '']);
  });
  it('toda tecla citada existe, e nenhuma lição passa de uma linha', () => { for (const { id, text } of LESSONS) { for (const [, a] of text.matchAll(/\((\w+)\)/g)) expect(['andar', ...Object.keys(DEFAULT_KEYS)], id).toContain(a); expect(text.length, id).toBeLessThan(96); } });
});
