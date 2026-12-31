/** As conversas que se ouvem de passagem: mudam com a história, saem uma vez, e não atrapalham nada. */
import { describe, expect, it } from 'vitest';
import { freshJourney, type Journey, restoreJourney } from '../../src/game/journey';
import { type Around, EARSHOT, Overheard, voices } from '../../src/game/overheard';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { SCENES } from '../../src/game/stories';
import { AMPARO_ROUNDS, CITY_ROUNDS, ROUNDS, STAGES } from '../../src/game/stories/roda';
import { type Beat, spoken } from '../../src/game/talk';

const folk = layPlace(LAYOUT).folk!, spot = (id: string) => folk.find((f) => f.id === id)!, PAGES = ['fita', 'leitura', 'balsamo', 'licenca', 'canteiro', 'lascas', 'toco', 'portao', 'registro'];
const at = (...done: string[]): Journey => { const j = freshJourney(); j.diary.done.push(...done); return j; };
/** Uma jornada com as páginas fechadas até esta, inclusive, e tudo o que se ouve pelo caminho. */
const until = (page: string): Journey => { const j = at(...PAGES.slice(0, PAGES.indexOf(page) + 1)); if (page === 'registro') j.heard.push('cena:vera:cadeira', 'cena:quim:trigesimo', 'cena:quim:aprendiz'); return j; };

function setup(j: Journey) {
  const log: string[] = [], state = { left: 0 };
  const o = new Overheard(j, ROUNDS, { speak: (beats: readonly Beat[]) => { log.push([...spoken(beats)][0]!.text); state.left = 6; }, hush: () => { state.left = 0; }, silent: () => state.left <= 0 });
  const run = (seconds: number, m: Partial<Around> = {}) => { for (let t = 0; t < seconds; t += 0.1) { state.left -= 0.1; o.update(0.1, { at: spot('horacio'), folk, fighting: false, busy: false, ...m }); } };
  return { o, log, run };
}

describe('as conversas de passagem', () => {
  it('em cada pedaço da história há pelo menos quatro no Amparo, e nenhuma vale para dois pedaços', () => {
    const stage = { chegada: 'fita', planta: 'canteiro', espera: 'lascas', cura: 'toco', porta: 'portao', registro: 'registro' } as const;
    const all = Object.entries(stage).map(([name, page]) => { const j = until(page), now = AMPARO_ROUNDS.filter((r) => r.when(j)).map((r) => r.id); expect(Object.entries(STAGES).filter(([, w]) => w(j)).map(([k]) => k)).toEqual([name]); expect(now.length, name).toBeGreaterThanOrEqual(4); return now; });
    expect(all.flat().length).toBe(new Set(all.flat()).size);
    expect(all.flat().sort()).toEqual(AMPARO_ROUNDS.map((r) => r.id).sort());
  });
  it('as da cidade também cabem em algum momento, e nenhum nome se repete', () => {
    const met = (j: Journey, ...scenes: string[]) => { j.heard.push(...scenes.map((s) => `cena:${s}`)); return j; }, times = [at(), met(at('fita'), 'quim:trigesimo'), ...PAGES.map(until)];
    for (const r of CITY_ROUNDS) expect(times.some((j) => r.when(j)), r.id).toBe(true);
    expect(new Set(ROUNDS.map((r) => r.id)).size).toBe(ROUNDS.length);
    const known = new Set(SCENES.map((s) => s.id));
    for (const id of ['vera:cadeira', 'quim:trigesimo', 'quim:aprendiz']) expect(known.has(id), id).toBe(true);
  });
  it('quem conversa está ali, e perto o bastante um do outro; cada uma cabe em cinco falas', () => {
    for (const r of ROUNDS) {
      const who = voices(r).map(spot);
      expect(who.every(Boolean) && who.length > 0, r.id).toBe(true);
      for (const a of who) for (const b of who) expect(Math.hypot(a.x - b.x, a.z - b.z), r.id).toBeLessThan(22);
      expect(r.beats.length, r.id).toBeLessThanOrEqual(5);
    }
  });
  it('sai uma vez cada, com silêncio no meio, e fica guardada no save', () => {
    const j = until('toco'), { log, run } = setup(j);
    run(300);
    expect(new Set(log).size).toBe(log.length);
    expect(log.length).toBeGreaterThan(2);
    expect(j.heard.filter((h) => h.startsWith('roda:')).length).toBe(log.length);
    expect(restoreJourney(JSON.stringify(j)).heard.filter((h) => h.startsWith('roda:')).length).toBe(log.length);
    run(5, { at: { x: spot('horacio').x + 200, z: 0 } });
    expect(log.length).toBe(new Set(log).size);
  });
  it('longe de todos, no meio da briga ou com a Lua falando, ninguém começa', () => { const { log, run } = setup(until('toco')); run(60, { fighting: true }); run(60, { busy: true }); run(60, { at: { x: spot('horacio').x + EARSHOT.start * 4, z: spot('horacio').z + EARSHOT.start * 4 } }); expect(log).toEqual([]); run(5); expect(log.length).toBe(1); });
  it('a que foi cortada vai para o fim da fila e volta do começo; a que acabou, não', () => {
    const j = until('toco'), { o, log, run } = setup(j);
    run(EARSHOT.calm + 2);
    expect([log.length, o.on]).toEqual([1, true]);
    run(0.2, { fighting: true });
    expect([o.on, j.heard.some((h) => h.startsWith('roda:'))]).toEqual([false, false]);
    run(300);
    expect(log[1]).not.toBe(log[0]);
    expect(log.filter((t) => t === log[0]).length).toBe(2);
  });
});
