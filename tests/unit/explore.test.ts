import { describe, expect, it } from 'vitest';
import { Explorer, sceneAfter } from '../../src/game/explore';
import { LAND_GUARDS, TOWER_GUARDS, VALKYRIE_GUARD } from '../../src/game/guardians';
import { freshJourney, might, restoreJourney } from '../../src/game/journey';
import { MOON_SAYS } from '../../src/game/moon';
import { spoken } from '../../src/game/talk';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT } from '../../src/game/realms/bosque';
import { Fight } from '../../src/game/rules';
import { bosqueLand as land } from '../../src/world/bosque';
import { CHUNK } from '../../src/world/land';

const setup = () => { const journey = freshJourney(), said: string[] = [], place = layPlace(LAYOUT), fight = new Fight(place.start, 3, place); for (const c of land.camps) fight.woken.add(c.id); const ex = new Explorer(journey, (id) => { if (journey.heard.includes(id)) return false; journey.heard.push(id); said.push(id); return true; }, () => {}); return { journey, said, fight, ex, at: (id: string) => { const m = land.mark(id); Object.assign(fight.hero, { x: m.x, z: m.z + 1 }); for (let i = 0; i < 20; i++) ex.update(0.05, fight); } }; };

describe('explorar', () => {
  it('andar acende o mapa, e chegar perto de um lugar faz a Lua falar dele uma vez só', () => {
    const { journey, said, at } = setup();
    at('mina'); at('mina');
    expect(journey.seen.length).toBeGreaterThan(1);
    expect(said.filter((s) => s === 'marco:mina')).toHaveLength(1);
  });
  it('a árvore fica fora do mapa até ser achada, ou até a raiz a revelar; e o destino some quando se chega', () => {
    const { journey, ex, fight, at } = setup(), tree = land.mark('arvore');
    expect(ex.known(tree)).toBe(false);
    ex.leaf();
    // Antes de tudo, o treino.
    expect(ex.task()).toMatch(/espantalho/);
    journey.heard.push('cena:treino');
    ex.leaf();
    expect(ex.task()).toMatch(/Refúgio/);
    ex.arrived('refugio');
    expect(ex.task()).toMatch(/raiz no fundo/);
    ex.reveal('arvore');
    expect([ex.known(tree), journey.goal, ex.heading(fight)?.name]).toEqual([true, 'arvore', tree.name]);
    expect(ex.task()).toMatch(/árvore sem folhas/);
    // Quem já falou com o Simão sabe o que falta com ele.
    journey.heard.push('cena:simao:chega');
    expect(ex.task()).toMatch(/corte mais trigo/);
    journey.found.push('prova-simao');
    expect(ex.task()).toMatch(/lute com ele/);
    at('arvore');
    expect(journey.goal).toBeNull();
    journey.gifts.push('bosque');
    ex.leaf();
    expect(ex.task()).toMatch(/Vila da Chuva/);
    journey.gifts.push('chuva');
    ex.leaf();
    // Antes de subir a serra, o que falta é saber o que ela quer: Mirela, Celeste, e a pergunta na fogueira.
    expect(ex.task()).toMatch(/Mirela/);
    journey.heard.push('cena:mirela:promessa');
    expect(ex.task()).toMatch(/Celeste/);
    journey.heard.push('cena:celeste:segredo');
    expect(ex.task()).toMatch(/fogueira/);
    journey.heard.push('cena:lua:chama');
    ex.leaf();
    expect(ex.task()).toMatch(/Passo/);
    journey.gifts.push('neve');
    ex.leaf();
    expect(ex.task()).toMatch(/Babel/);
  });
  it('a seta aponta para a próxima curva do caminho, e a distância é a de quem vai a pé', () => {
    const { journey, ex, fight } = setup(), me = land.mark('moinho'), to = land.mark('mina');
    Object.assign(fight.hero, { x: me.x, z: me.z });
    journey.goal = 'mina'; // a leste e ao fundo
    const h = ex.heading(fight)!, straight = Math.hypot(to.x - me.x, to.z - me.z), next = ex.route(fight)!.ahead(9), a = land.from(me.x, me.z), b = land.from(next.x, next.z);
    expect(h.name).toBe(to.name);
    expect(h.away).toBeGreaterThan(straight * 0.98);
    expect(h.away).toBeLessThan(straight * 1.6);
    expect(h.angle).toBeCloseTo(Math.atan2((b.v - a.v) * 0.577, b.u - a.u), 5);
  });
  it('os pontos se visitam na ordem em que foram postos, e quem se deixa levar passa por todos sem sair do chão', () => {
    const { journey, ex, fight } = setup(), said: number[] = [], start = land.at(-6, 36);
    ex.onPoint = (left) => said.push(left);
    Object.assign(fight.hero, { x: start.x, z: start.z });
    journey.pins = [land.at(-9, 52), land.at(-2, 74), land.at(24, 90)].map((p) => { const q = land.stand(p, 0.5); return { x: q.x, z: q.z }; });
    journey.goal = 'mina';
    const last = { ...journey.pins[2]! };
    let t = 0, off = 0;
    for (; t < 60 && journey.pins.length; t += 1 / 60) {
      const to = ex.stroll(fight)!;
      fight.foes.length = 0;
      fight.update(1 / 60, { ...to, run: true });
      fight.foes.length = 0;
      ex.update(1 / 60, fight);
      const at = land.stand(fight.hero, 0.36);
      off = Math.max(off, Math.hypot(at.x - fight.hero.x, at.z - fight.hero.z));
    }
    expect(said).toEqual([2, 1, 0]);
    expect(Math.hypot(fight.hero.x - last.x, fight.hero.z - last.z)).toBeLessThan(3);
    expect(off).toBeLessThan(0.05);
    expect(t).toBeLessThan(20);
    // Sem pontos, volta a valer o lugar marcado.
    expect(ex.target(fight)!.name).toBe(land.mark('mina').name);
  });
  it('fogueira acende só de passar perto, uma vez, e a do lago já vem acesa; onde ele já andou antes também conta', () => {
    const { journey, ex, fight, at } = setup(), lit: string[] = [], far = land.mark('pouso-sul');
    ex.onFire = (m) => lit.push(m.id);
    expect([ex.rested(land.mark('pouso-lago')), ex.rested(land.mark('pouso-campo')), ex.rested(far)]).toEqual([true, false, false]);
    at('pouso-campo');
    fight.hero.x += 6;
    for (let i = 0; i < 30; i++) ex.update(0.1, fight);
    expect(lit).toEqual(['pouso-campo']);
    expect(ex.rested(land.mark('pouso-campo'))).toBe(true);
    journey.seen.push(`bosque:${Math.floor(far.x / CHUNK)},${Math.floor(far.z / CHUNK)}`);
    expect(ex.rested(far)).toBe(true);
  });
  it('cada dom dá a sua força, e o mapa diz qual', () => {
    const { journey, ex } = setup(), base = might(journey);
    expect(ex.gifts()).toBe('');
    journey.gifts.push('bosque', 'chuva', 'neve');
    const now = might(journey);
    expect([now.life - base.life, now.gain / base.gain]).toEqual([20, 1.6]);
    expect(now.moon - base.moon).toBeCloseTo(0.2, 9);
    expect(now.power / base.power).toBeCloseTo(1.1, 9);
    expect(ex.gifts().split('\n')).toHaveLength(3);
  });
  it('só se viaja entre fogueiras em que ele já sentou', () => {
    const { ex, fight, at } = setup(), one = land.mark('pouso-ponte'), two = land.mark('pouso-campo');
    at('pouso-ponte'); ex.sit(fight);
    expect([ex.rested(one), ex.rested(two)]).toEqual([true, false]);
    at('pouso-campo'); ex.sit(fight);
    expect(ex.rested(two)).toBe(true);
    // Quem cai acorda na mais perto das acesas, mesmo tendo acabado de chegar.
    const near = ex.hearth(land, two.x + 9, two.z)!;
    expect(near.id).toBe('pouso-campo');
    fight.wakeAt({ x: near.x, z: near.z, heading: 0 });
    fight.hero.life = 0; fight.stage = 'derrota';
    expect([fight.revive(), fight.hero.x, fight.hero.z]).toEqual([true, two.x, two.z]);
  });
  it('do alto do mirante a terra inteira fica conhecida, e a jornada guardada volta igual', () => {
    const { journey, ex } = setup();
    ex.survey(land);
    expect(journey.seen.length).toBeGreaterThan(150);
    const back = restoreJourney(JSON.stringify({ ...journey, goal: 'mina', spot: { id: 'bosque', x: 1, z: 2, heading: 0 } }));
    expect([back.seen.length, back.goal, back.spot]).toEqual([journey.seen.length, 'mina', { id: 'bosque', x: 1, z: 2, heading: 0 }]);
    expect(restoreJourney('{"seen":5,"goal":7,"spot":{"id":"bosque","x":"a"},"gifts":[1,"bosque"]}')).toMatchObject({ seen: [], goal: null, spot: null, gifts: ['bosque'] });
  });
  it('todo marco e toda ponte têm fala, menos os pousos e as provas, e nenhuma fala é comprida demais para a tela', () => {
    // Crowford e o que há em volta dela ainda não têm fala gravada, nem a casa dele e os lugares de coleta: a lanterna passa calada.
    for (const m of land.marks) if (!['pouso', 'seara', 'poste', 'treino', 'coleta', 'lar'].includes(m.kind) && !['crowford', 'portas', 'fornos', 'treze'].includes(m.id)) expect(MOON_SAYS, m.id).toHaveProperty([`marco:${m.id}`]);
    // As provas têm a fala delas na hora em que começam, e outra quando acabam.
    for (const id of ['seara', 'seara-pronta', 'poste-fugiu', 'poste-aceso']) expect(MOON_SAYS).toHaveProperty([id]);
    for (const { beats } of Object.values(MOON_SAYS)) for (const { text } of spoken(beats)) expect(text.length, text).toBeLessThan(112);
  });
});

describe('a cena da Berta', () => {
  it('só vem depois da luta dela: os chefes das masmorras e os da torre não a chamam', () => {
    const j = freshJourney();
    expect(sceneAfter(j, VALKYRIE_GUARD.id, 0)).toBe('lua:berta-antes');
    for (const { id } of Object.values(LAND_GUARDS)) expect(sceneAfter(j, id, 0), id).toBeNull();
    expect(TOWER_GUARDS.map(({ id }, i) => sceneAfter(j, id, i + 1))).toEqual([null, null, null, null, 'lua:escriba', null, null, null, null, 'lua:topo']);
    j.heard.push('cena:lua:chama');
    expect(sceneAfter(j, VALKYRIE_GUARD.id, 0)).toBe('lua:berta');
  });
  it('quem a ouviu cedo, por engano, volta a poder ouvi-la, e à verdade que ela liberava; quem venceu a luta guarda as duas', () => {
    const wrong = ['cena:lua:comeco', 'cena:lua:berta-antes', 'cena:lua:chama'], load = (more: object) => restoreJourney(JSON.stringify({ level: 5, heard: wrong, ...more })).heard;
    expect(load({ found: ['arena:templo'] })).toEqual(['cena:lua:comeco']);
    // Veio de outro caminho: a verdade fica.
    expect(load({ gifts: ['bosque', 'chuva', 'neve'] })).toEqual(['cena:lua:comeco', 'cena:lua:chama']);
    for (const won of [{ bag: { pluma: 1 } }, { floor: 3 }, { crowned: true }]) expect(load(won)).toEqual(wrong);
    expect(restoreJourney(JSON.stringify({ heard: ['cena:lua:comeco', 'cena:lua:chama'] })).heard).toEqual(['cena:lua:comeco', 'cena:lua:chama']);
  });
});
