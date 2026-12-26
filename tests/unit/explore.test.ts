import { describe, expect, it } from 'vitest';
import { Explorer } from '../../src/game/explore';
import { freshJourney, restoreJourney } from '../../src/game/journey';
import { MOON_SAYS } from '../../src/game/moon';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT } from '../../src/game/realms/bosque';
import { Fight } from '../../src/game/rules';
import { bosqueLand as land } from '../../src/world/bosque';

const setup = () => { const journey = freshJourney(), said: string[] = [], place = layPlace(LAYOUT), fight = new Fight(place.start, 3, place); for (const c of land.camps) fight.woken.add(c.id); const ex = new Explorer(journey, (l) => said.push(...l), () => {}); return { journey, said, fight, ex, at: (id: string) => { const m = land.mark(id); Object.assign(fight.hero, { x: m.x, z: m.z + 1 }); for (let i = 0; i < 20; i++) ex.update(0.05, fight); } }; };

describe('explorar', () => {
  it('andar acende o mapa, e chegar perto de um lugar faz a Lua falar dele uma vez só', () => {
    const { journey, said, at } = setup();
    at('mina'); at('mina');
    expect(journey.seen.length).toBeGreaterThan(1);
    expect(said.filter((s) => s === MOON_SAYS['marco:mina'][0])).toHaveLength(1);
  });
  it('a árvore fica fora do mapa até ser achada, ou até a raiz a revelar; e o destino some quando se chega', () => {
    const { journey, ex, fight, at } = setup(), tree = land.mark('arvore');
    expect(ex.known(tree)).toBe(false);
    expect(ex.task()).toMatch(/Ache/);
    ex.reveal('arvore');
    expect([ex.known(tree), journey.goal, ex.heading(fight)?.name]).toEqual([true, 'arvore', tree.name]);
    expect(ex.task()).toMatch(/colha/);
    at('arvore');
    expect(journey.goal).toBeNull();
    journey.gifts.push('bosque');
    expect(ex.task()).toMatch(/Vila da Chuva/);
    journey.gifts.push('chuva');
    expect(ex.task()).toMatch(/Passo/);
    journey.gifts.push('neve');
    expect(ex.task()).toMatch(/Babel/);
  });
  it('a seta aponta para onde o destino está na tela', () => {
    const { journey, ex, fight } = setup(), me = land.mark('moinho');
    Object.assign(fight.hero, { x: me.x, z: me.z });
    journey.goal = 'mina'; // a leste e ao fundo
    const h = ex.heading(fight)!;
    expect(Math.cos(h.angle)).toBeGreaterThan(0.7);
    expect(Math.sin(h.angle)).toBeLessThan(0);
    expect(h.away).toBeCloseTo(Math.hypot(land.mark('mina').x - me.x, land.mark('mina').z - me.z), 5);
  });
  it('só se viaja entre fogueiras em que ele já sentou', () => {
    const { ex, fight, at } = setup(), one = land.mark('pouso-ponte'), two = land.mark('pouso-campo');
    at('pouso-ponte'); ex.sit(fight);
    expect([ex.rested(one), ex.rested(two)]).toEqual([true, false]);
    at('pouso-campo'); ex.sit(fight);
    expect(ex.rested(two)).toBe(true);
  });
  it('do alto do mirante a terra inteira fica conhecida, e a jornada guardada volta igual', () => {
    const { journey, ex } = setup();
    ex.survey(land);
    expect(journey.seen.length).toBeGreaterThan(150);
    const back = restoreJourney(JSON.stringify({ ...journey, goal: 'mina', spot: { id: 'bosque', x: 1, z: 2, heading: 0 } }));
    expect([back.seen.length, back.goal, back.spot]).toEqual([journey.seen.length, 'mina', { id: 'bosque', x: 1, z: 2, heading: 0 }]);
    expect(restoreJourney('{"seen":5,"goal":7,"spot":{"id":"bosque","x":"a"},"gifts":[1,"bosque"]}')).toMatchObject({ seen: [], goal: null, spot: null, gifts: ['bosque'] });
  });
  it('todo marco e toda ponte têm fala, menos os pousos, e nenhuma fala é comprida demais para a tela', () => {
    for (const m of land.marks) if (m.kind !== 'pouso') expect(MOON_SAYS, m.id).toHaveProperty([`marco:${m.id}`]);
    for (const lines of Object.values(MOON_SAYS)) for (const l of lines) expect(l.length).toBeLessThan(112);
  });
});
