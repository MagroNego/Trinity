/** O fim do primeiro ato: a cidade da Lua, a luta com o cientista, o golpe que ninguém apara e a passagem que se fecha. */
import { describe, expect, it } from 'vitest';
import { DOOM, duelOf, MASTERS } from '../../src/game/duelists';
import { freshDiary, openPages, recap, turnPages } from '../../src/game/diary';
import { freshJourney } from '../../src/game/journey';
import { fromCenter, offPath } from '../../src/game/place';
import { cardOf, isRealm } from '../../src/game/realms';
import { layPlace } from '../../src/game/realms/common';
import { BEACON_LAYOUT } from '../../src/game/realms/farol';
import { Fight, type GameEvent } from '../../src/game/rules';
import { sealed } from '../../src/game/stories/lua';
import { FLOORS } from '../../src/game/tower';
import { towerRows } from '../../src/game/ui/trade';

const STEP = 1 / 60, place = layPlace(BEACON_LAYOUT), still = { x: 0, z: 0 };
/** Já na praça, com ele de pé a `away` metros. */
function face(away = 6) {
  const f = new Fight(place.start, 9, place);
  f.kit = 'nove';
  f.skipTo(0);
  for (let i = 0; i < 400 && !f.foes.length; i++) f.update(STEP, still);
  const foe = f.foes[0]!, h = f.hero, all: GameEvent[] = [];
  Object.assign(h, { x: place.arena.x, z: place.arena.z, life: 5000, safe: 0 });
  Object.assign(foe, { state: 'anda', t: 0.5, x: h.x, z: h.z + away });
  return { f, foe, h, all, go(time: number, orders: () => Parameters<Fight['update']>[1] = () => still, each?: () => void) { for (let t = 0; t < time; t += STEP) { f.update(STEP, orders()); all.push(...f.events); each?.(); } } };
}
const wound = (f: Fight, n: number) => (f as unknown as { wound(...a: unknown[]): void }).wound(f.foes[0], n, 0, true, false);

describe('a cidade da Lua', () => {
  it('é um lugar do jogo, com cartão; da passagem à praça se anda sem sair da rua', () => {
    expect(isRealm('farol')).toBe(true);
    expect(cardOf('farol').name).toBe('A Cidade da Lua');
    const { start, arena } = place;
    for (let k = 0; k <= 1; k += 0.02) { const x = start.x + (arena.x - start.x) * k, z = start.z + (arena.z - start.z) * k; expect(offPath(x, z, place) <= 0 || fromCenter(x, z, place) < arena.r).toBe(true); }
    for (const [i] of FLOORS.entries()) expect(Math.abs(place.arena.z - 170 * Math.floor(i / 4))).toBeGreaterThan(130);
  });
  it('quem espera nela é só ele, e luta como os mestres: sequências, esquiva e metade guardada', () => {
    expect(place.waves).toEqual([['cientista']]);
    const d = duelOf('cientista')!;
    expect(d.chains.filter((c) => c.late).length).toBeGreaterThanOrEqual(3);
    // O golpe final nunca sai numa sequência comum.
    for (const c of [...d.chains.map((o) => o.blows), d.reply]) expect(c).not.toContain(DOOM.blow);
    expect(MASTERS.cientista.def.more![DOOM.blow - 1]!.shape).toBe('sentenca');
  });
});

describe('o golpe final', () => {
  it('só vem com um quarto da vida dele, e por mais que se bata ele não cai', () => {
    const { f, foe, go } = face();
    foe.life = foe.most * 0.5;
    go(0.2);
    expect(!!foe.doom).toBe(false);
    wound(f, foe.most * 9);
    expect(foe.life).toBeGreaterThan(foe.most * 0.24);
    go(0.1);
    expect([foe.doom, foe.state, foe.blow]).toEqual([true, 'golpe', DOOM.blow]);
    const left = foe.life;
    wound(f, 1e6);
    expect([foe.life, foe.state]).toEqual([left, 'golpe']);
  });
  it.each([['parado', () => still], ['fugindo e esquivando', () => ({ x: 1, z: 0.2, dash: true })], ['aparando', () => ({ ...still, parry: true })], ['guardando', () => ({ ...still, guard: true })]] as const)('%s, ele acerta, e a luta acaba selada, e não em derrota', (_how, orders) => {
    const { f, foe, h, all, go } = face();
    foe.life = foe.most * 0.2;
    go(DOOM.wind + 0.5, orders as never);
    expect(h.life).toBe(0);
    expect(f.stage).toBe('selado');
    expect(all.filter((e) => e.type === 'selou')).toHaveLength(1);
    expect(all.some((e) => e.type === 'queda')).toBe(false);
    // Avisa antes: a mira pulsa em volta do herói, sempre mais perto da hora.
    const aim = all.flatMap((e) => (e.type === 'mira' ? [e.left] : []));
    expect(aim.length).toBeGreaterThanOrEqual(6);
    expect(aim).toEqual([...aim].sort((a, b) => b - a));
  });
  it('morrer antes disso é derrota comum, e dá para tentar de novo', () => {
    const { f, h, go } = face(1.6);
    h.life = 1;
    go(12);
    expect(f.stage).toBe('derrota');
    f.retry();
    expect([h.life > 0, f.stage]).toEqual([true, 'pausa']);
  });
  it('depois do golpe nada mais acontece com ele no chão', () => {
    const { f, foe, all, go } = face();
    foe.life = foe.most * 0.2;
    go(DOOM.wind + 0.5);
    all.length = 0;
    go(4);
    expect([f.stage, all.filter((e) => e.type === 'ferido' || e.type === 'queda' || e.type === 'onda')]).toEqual(['selado', []]);
  });
});

describe('a passagem', () => {
  const desk = (j = freshJourney()) => ({ journey: j, done: () => {}, deny: () => { said.push('nega'); } }), said: string[] = [];
  it('entra na lista da torre depois do décimo andar; selada, continua lá, fechada, e os andares não mudam', () => {
    const j = freshJourney(), went: number[] = [], rows = () => towerRows(desk(j), (n) => went.push(n));
    expect(rows()).toHaveLength(10);
    Object.assign(j, { crowned: true, floor: 10 });
    expect(rows()).toHaveLength(11);
    rows()[0]!.go!();
    expect(went).toEqual([FLOORS.length + 1]);
    j.found.push('passagem-selada');
    rows()[0]!.go!();
    expect([sealed(j), went.length, said]).toEqual([true, 1, ['nega']]);
    rows()[1]!.go!();
    expect(went.at(-1)).toBe(10);
  });
  it('no diário, vencer a torre abre o farol, e a derrota diante dele fecha a página e entra na história', () => {
    const j = { ...freshJourney(), crowned: true, gifts: ['bosque', 'chuva', 'neve'], diary: { ...freshDiary(), done: ['sino', 'outono', 'chuva', 'verdade', 'calor', 'babel'] } };
    turnPages(j);
    expect(openPages(j).map((p) => p.id)).toContain('farol');
    j.heard.push('cena:lua:selo');
    turnPages(j);
    expect(j.diary.done).toContain('farol');
    expect(recap(j).at(-1)).toContain('Lázaro');
  });
});
