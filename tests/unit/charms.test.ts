/** Os amuletos que caem e os que se fazem: a sorte de subir, o que cada nível dá, e guardar vários do mesmo. */
import { describe, expect, it } from 'vitest';
import { charmGift, CHARM_IDS, CHARM_ITEMS, CHARMS, charmId, charmOf, HOME_CHARMS, isCharm, RISE, rise, SHARE, type Tier, WORTH } from '../../src/game/charms';
import { buy, choices, equip, freshJourney, type Gift, itemOf, ITEMS, might, restoreJourney } from '../../src/game/journey';
import { charmPrice, copies, gain, raise, sellCharm, TALENT_IDS, TALENTS } from '../../src/game/life';

const worth = (g: Gift) => (Object.keys(WORTH) as (keyof typeof WORTH)[]).reduce((n, k) => n + (g[k] ?? 0) * WORTH[k], 0);

describe('subir de nível', () => {
  it('a chance é a que o Luan pediu: 50% para I, 20% para II, 5% para III', () => { expect(RISE).toEqual({ 1: 0.5, 2: 0.2, 3: 0.05 }); });
  it('dá certo até a chance, e daí para cima quebra', () => {
    expect([rise('uivo', 0.499), rise('uivo', 0.5), rise('uivo-1', 0.199), rise('uivo-1', 0.2), rise('uivo-2', 0.049), rise('uivo-2', 0.05), rise('uivo-3', 0)]).toEqual(['uivo-1', null, 'uivo-2', null, 'uivo-3', null, null]);
  });
  it('a falha quebra o amuleto, e o que estava no pescoço vai junto', () => {
    const j = freshJourney();
    gain(j, 'uivo');
    equip(j, 'amuleto', 0, 'uivo');
    expect(raise(j, 'uivo', () => 0.1)).toMatchObject({ to: 'uivo-1' });
    expect([j.owned, j.worn, j.charms]).toEqual([['uivo-1'], ['uivo-1'], { 'uivo-1': 1 }]);
    expect(raise(j, 'uivo-1', () => 0.9)).toMatchObject({ to: null });
    expect([j.owned, j.worn, j.charms, raise(j, 'uivo-1', () => 0)]).toEqual([[], [], {}, null]);
  });
  it('com dois iguais, tenta com um e o outro continua no pescoço', () => {
    const j = freshJourney();
    gain(j, 'uivo'); gain(j, 'uivo');
    equip(j, 'amuleto', 0, 'uivo');
    raise(j, 'uivo', () => 0.9);
    expect([copies(j, 'uivo'), j.worn, j.owned]).toEqual([1, ['uivo'], ['uivo']]);
    gain(j, 'uivo');
    raise(j, 'uivo', () => 0);
    expect([copies(j, 'uivo'), copies(j, 'uivo-1'), j.worn]).toEqual([1, 1, ['uivo']]);
  });
  it('a maestria não mexe na sorte', () => {
    const luck = (skilled: boolean) => { let up = 0, i = 0; const dice = () => ((i++ * 0.6180339887) % 1); for (let k = 0; k < 2000; k++) { const j = freshJourney(); if (skilled) for (const t of TALENT_IDS) j.life.learned[t] = TALENTS[t].top; gain(j, 'floco-1'); if (raise(j, 'floco-1', dice)!.to) up++; } return up / 2000; };
    expect(luck(true)).toBe(luck(false));
    expect(luck(true)).toBeCloseTo(0.2, 2);
  });
});

describe('o que cada um dá', () => {
  it('são vinte e dois que caem, um por lugar, e cinco que se fazem em casa', () => {
    const hunted = CHARM_IDS.filter((id) => CHARMS[id].from);
    expect([hunted.length, new Set(hunted.map((id) => CHARMS[id].from!.round)).size, HOME_CHARMS.length, CHARM_ITEMS.length]).toEqual([22, 22, 5, 27 * 4]);
    expect(CHARM_IDS.filter((id) => !CHARMS[id].from).sort()).toEqual([...HOME_CHARMS].sort());
    for (const id of CHARM_IDS) expect(Object.values(CHARMS[id].bent).reduce((n, v) => n + v, 0), id).toBeCloseTo(1);
  });
  it('a força de cada nível é a da régua: sem nível fica atrás da loja, com I empata, com II e III passa', () => {
    for (const id of CHARM_IDS) {
      const all = ([0, 1, 2, 3] as Tier[]).map((t) => worth(charmGift(id, t)));
      all.forEach((w, t) => { expect(w / (CHARMS[id].par * SHARE[t]!), `${id} ${t}`).toBeGreaterThan(0.9); expect(w / (CHARMS[id].par * SHARE[t]!), `${id} ${t}`).toBeLessThan(1.1); });
      expect(all, id).toEqual([...all].sort((a, b) => a - b));
    }
  });
  it('o melhor de loja vence qualquer um sem nível, e nem o melhor III passa muito do dobro dele', () => {
    const shop = Math.max(...ITEMS.filter((i) => i.kind === 'amuleto').map((i) => worth(i)));
    for (const id of CHARM_IDS) { expect(worth(charmGift(id, 0)), id).toBeLessThan(shop); expect(worth(charmGift(id, 3)), id).toBeLessThan(shop * 2.2); }
  });
  it('é um item como os outros: tem nome com o nível, veste, e soma na força', () => {
    const j = freshJourney(), plain = might(j).power;
    expect([itemOf('uivo').name, itemOf('uivo-3').name, itemOf('uivo-2').kind]).toEqual(['Osso que uiva', 'Osso que uiva III', 'amuleto']);
    gain(j, 'uivo-3');
    expect(choices(j, 'amuleto', 0)).toEqual([null, 'uivo-3']);
    equip(j, 'amuleto', 0, 'uivo-3');
    expect(might(j).power).toBeCloseTo(plain + itemOf('uivo-3').power!);
    j.coins = 1e6;
    expect(buy(j, 'guizo')).toBe(false); // não está à venda
    expect(charmOf(charmId('uivo', 2))).toEqual({ id: 'uivo', tier: 2 });
    expect([isCharm('uivo-1'), isCharm('uivo-4'), isCharm('ambar')]).toEqual([true, false, false]);
  });
});

/**
 * Inimigos caídos por minuto em cada lugar, no nível do meio dele: o jogador simulado (`src/game/bot.ts`), duas sementes de 7 minutos de jogo por lugar
 * (uma só no Coração da Mata e na Derrubada), com a caminhada entre os grupos e 12 s por queda. Medido em 30/12/2026.
 */
const FELLED = { clareira: 21.5, covil: 24.2, pasto: 16.1, barranca: 14.1, eira: 22.1, varzea: 20.1, coro: 12.5, brejo: 6.3, eclusas: 15.8, branco: 27.4, ferro: 12.3, veio: 15.1, toca: 15.6, terracos: 9.3, vigilia: 21.5, portas: 12.9, fornos: 12.7, coracao: 7, treze: 7.6, derrubada: 11.5, cerco: 12.4, linha: 7.3 } as const;
describe('a chance de cair', () => {
  it('a chance por inimigo muda de lugar para lugar, para que em todos um amuleto custe perto de seis minutos de caça', () => {
    const hunted = CHARM_IDS.filter((id) => CHARMS[id].from);
    expect(hunted.map((id) => CHARMS[id].from!.round).sort()).toEqual(Object.keys(FELLED).sort());
    for (const id of hunted) { const { round, chance } = CHARMS[id].from!, minutes = 1 / (chance * FELLED[round as keyof typeof FELLED]); expect(minutes, round).toBeGreaterThan(5.4); expect(minutes, round).toBeLessThan(6.6); }
  });
  it('contando os que quebram: 2 sem nível para cada I, 10 para cada II e 200 para cada III', () => {
    const cost = [1 / RISE[1], 1 / RISE[1] / RISE[2], 1 / RISE[1] / RISE[2] / RISE[3]];
    expect(cost.map(Math.round)).toEqual([2, 10, 200]);
  });
});

describe('ter vários', () => {
  it('vende os que sobram, e o que está no pescoço só sai se ele tirar', () => {
    const j = freshJourney();
    gain(j, 'lata'); gain(j, 'lata');
    equip(j, 'amuleto', 0, 'lata');
    expect([sellCharm(j, 'lata'), sellCharm(j, 'lata'), copies(j, 'lata'), j.coins]).toEqual([CHARMS.lata.price, 0, 1, CHARMS.lata.price]);
    expect(charmPrice(j.life, 'lata-3')).toBeGreaterThan(charmPrice(j.life, 'lata-2'));
  });
  it('volta do que se guardou, e um nome solto na lista não dá amuleto a ninguém', () => {
    const j = freshJourney();
    gain(j, 'favo'); gain(j, 'favo'); gain(j, 'pinha-2');
    equip(j, 'amuleto', 0, 'pinha-2');
    const back = restoreJourney(JSON.stringify(j));
    expect([back.charms, [...back.owned].sort(), back.worn]).toEqual([{ favo: 2, 'pinha-2': 1 }, ['favo', 'pinha-2'], ['pinha-2']]);
    const bad = restoreJourney(JSON.stringify({ owned: ['uivo-3', 'dente'], worn: ['uivo-3'], charms: { favo: -3, pedra: 9, 'lata-1': 'x' } }));
    expect([bad.owned, bad.worn, bad.charms]).toEqual([['dente'], [], {}]);
  });
});
