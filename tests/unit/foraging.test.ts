/** O trabalho visto de quem joga: a coleta batida a batida, a colheita dos canteiros vizinhos, o que se lê ao lado de cada coisa, e as telas de casa. */
import { beforeEach, describe, expect, it } from 'vitest';
import { charmId, charmOf, isCharm, RISE } from '../../src/game/charms';
import { FOLK } from '../../src/game/folk';
import { begin, emptyBed, FIELD, harvest, offer, stop, STRIKE, toil } from '../../src/game/foraging';
import { freshJourney, type Journey } from '../../src/game/journey';
import { bedsOf, copies, gain, RAW, RAWS, standing, TALENT_IDS, TOOLS, toNextCraft, workTime } from '../../src/game/life';
import { HOME_GOODS, PANTRY, SHOP_GOODS } from '../../src/game/pantry';
import { benchRows, charmBagRows, harvestSaleRows, kitchenRows, plantRows, rawBagRows, sproutRows, type Tale, toolBagRows, toolShopRows, type Works } from '../../src/game/ui/craft';
import { bagRows, cardOf, shopRows } from '../../src/game/ui/trade';
import { GATHERS, HOME, SPOTS } from '../../src/world/gather';
import { bosqueLand as land } from '../../src/world/bosque';

let j: Journey, tale: Tale | null, asked: string, denied: number;
const desk = (): Works => ({ journey: j, done: () => {}, deny: () => { denied++; }, told: (t) => { tale = t; }, sure: (key) => { if (asked === key) { asked = ''; return true; } asked = key; return false; }, asked: (key) => asked === key });
const text = (v: string | (() => string)) => (typeof v === 'string' ? v : v());
beforeEach(() => { j = freshJourney(); j.time = 1000; tale = null; asked = ''; denied = 0; stop(); });

describe('colher', () => {
  const [betulas] = GATHERS, tree = betulas!.nodes.find((n) => n.grows[0] === 'betula')!, herb = betulas!.nodes.find((n) => n.grows[0] === 'salvia')!;
  it('sem ferramenta não começa, e diz qual falta e onde se compra', () => {
    expect(begin(j, tree.id)).toMatchObject({ why: 'ferramenta', tool: 'machado', level: 1 });
    expect(FIELD.toil).toBeNull();
    expect(offer(j, tree.id)).toMatchObject({ note: expect.stringMatching(/machado: Bastião vende no Refúgio/) as string });
  });
  it('com ela, bate o número certo de vezes no tempo certo, e só no fim vem alguma coisa', () => {
    j.life.tools.machado = 1;
    expect(begin(j, tree.id)).toBeNull();
    let hits = 0, t = 0, haul = null;
    while (FIELD.toil && t < 20) { const s = toil(j, 1 / 60, () => 0.99)!; t += 1 / 60; if (s.hit) { hits++; expect(j.life.raw.betula).toBe(0); } haul = s.haul ?? haul; }
    expect(hits).toBe(4);
    expect(t).toBeCloseTo(workTime(j.life, 'betula'), 1);
    expect(haul).toMatchObject({ raw: 'betula', n: 1 });
    expect(j.life.raw.betula).toBe(1);
    expect(standing(j, tree)).toBe(false);
    expect(begin(j, tree.id)).toEqual({ why: 'nada' });
    expect(offer(j, tree.id)).toBe('');
  });
  it('largar no meio não dá nada e não gasta o pé', () => {
    j.life.tools.foicinha = 1;
    begin(j, herb.id);
    toil(j, 0.3, () => 0);
    stop();
    expect(toil(j, 5, () => 0)).toBeNull();
    expect(j.life.raw.salvia).toBe(0);
    expect(standing(j, herb)).toBe(true);
    expect(STRIKE).toBeLessThan(1);
  });
  it('todo ponto de coleta diz o que é, e nenhum fica sem nome de verbo', () => {
    for (const t of TOOLS) j.life.tools[t] = 3;
    for (const s of SPOTS) expect(offer(j, s.id), s.id).toMatch(/^(cortar|colher|quebrar) /);
    expect(offer(j, 'mirela')).toBeNull();
  });
});

describe('os canteiros', () => {
  it('uma colheita só leva o que está maduro ali e nos vizinhos, somado, e deixa o resto crescendo', () => {
    j.life.tools.enxada = 1;
    j.life.beds[0] = { crop: 'trigo', at: 0 }; j.life.beds[1] = { crop: 'trigo', at: 0 }; j.life.beds[2] = { crop: 'trigo', at: 0 }; j.life.beds[3] = { crop: 'abobora', at: 990 };
    const { hauls, beds } = harvest(j, 0, () => 0.99);
    expect(beds).toEqual([0, 1]);
    expect(hauls).toEqual([{ raw: 'trigo', n: 6, up: false }]);
    expect(j.life.beds[2]).not.toBeNull();
    expect(j.life.beds[3]).toMatchObject({ crop: 'abobora' });
    expect(offer(j, 'lar:canteiro:3')).toBe('Abóbora: pronto em 11:50');
    expect(offer(j, 'lar:canteiro:0')).toBe('plantar');
    expect(offer(j, 'lar:canteiro:9')).toBe('');
  });
  it('o plantio enche de uma vez os canteiros vazios, a começar pelo que ele tocou, e fecha quando não sobra nenhum', () => {
    j.life.tools.enxada = 1;
    j.life.raw.trigo = 9;
    let closed = false;
    const rows = plantRows(desk(), 4, () => { closed = true; });
    expect(rows.map((r) => r.name)).toEqual(['Trigo']);
    expect(text(rows[0]!.value!())).toContain('6 canteiros');
    rows[0]!.turn!(1);
    expect(text(rows[0]!.value!())).toContain('1 canteiro<');
    rows[0]!.go!();
    expect(j.life.beds.map((b) => !!b).indexOf(true)).toBe(4);
    expect(emptyBed(j, 4)).toBe(3); // o vizinho mais perto do que ele tocou
    rows[0]!.go!();
    expect(closed).toBe(true);
    expect(j.life.beds.filter(Boolean)).toHaveLength(bedsOf(j.life));
    expect(j.life.raw.trigo).toBe(3);
  });
  it('arrancar devolve a muda', () => {
    j.life.beds[1] = { crop: 'amora', at: 900 };
    const [row] = plantRows(desk(), 1, () => {});
    expect(row!.name).toBe('Arrancar amora');
    row!.go!();
    expect([j.life.beds[1], j.life.raw.amora]).toEqual([null, 1]);
  });
});

describe('o fogão', () => {
  it('cozinha quantas panelas ele pedir, e diz o que saiu', () => {
    Object.assign(j.life.raw, { amora: 9, salvia: 6 });
    const row = kitchenRows(desk(), () => 0.99).find((r) => r.name === PANTRY.elixir.name)!;
    row.turn!(1);
    expect(text(row.value!())).toContain('2 de 2');
    row.go!();
    expect(j.pantry.elixir).toBe(4);
    expect(tale).toMatchObject({ how: 'bom', text: expect.stringMatching(/^4 /) as string });
    row.go!();
    expect(denied).toBe(1);
  });
  it('mostra as onze receitas, e o que falta em cada uma', () => {
    const rows = kitchenRows(desk());
    expect(rows).toHaveLength(HOME_GOODS.length);
    for (const r of rows) { expect(r.off!()).toBe(true); expect(text(r.about)).toMatch(/não tem nenhum/); }
  });
});

describe('a bancada', () => {
  it('pergunta duas vezes antes de arriscar um amuleto, e o que falha some da lista e do pescoço', () => {
    gain(j, 'uivo');
    j.worn = ['uivo'];
    const go = () => benchRows(desk(), () => 0.99).find((r) => r.name === 'Osso que uiva')!;
    expect(text(go().value!())).toContain('50%');
    go().go!();
    expect(copies(j, 'uivo')).toBe(1);
    expect(text(go().about)).toMatch(/quebra e se perde/);
    go().go!();
    expect([copies(j, 'uivo'), j.worn, tale?.how]).toEqual([0, [], 'mau']);
    expect(benchRows(desk()).some((r) => r.name.startsWith('Osso'))).toBe(false);
  });
  it('dando certo, o que sobe volta para o pescoço com o nível no nome', () => {
    gain(j, 'uivo-1');
    j.worn = ['uivo-1'];
    for (let k = 0; k < 2; k++) benchRows(desk(), () => RISE[2] - 0.001).find((r) => r.name === 'Osso que uiva I')!.go!();
    expect(j.worn).toEqual(['uivo-2']);
    expect(tale).toMatchObject({ how: 'bom', text: expect.stringContaining('Osso que uiva II') as string });
    expect(cardOf('uivo-2')).toMatchObject({ type: 'Amuleto', name: 'Osso que uiva II' });
  });
  it('ferramenta sobe sem dado nenhum, e a primeira só se compra', () => {
    const row = () => benchRows(desk())[0]!;
    row().go!();
    expect(denied).toBe(1);
    j.life.tools.machado = 1;
    Object.assign(j, { coins: 9999 }); Object.assign(j.life.raw, { betula: 99, ardosia: 99 }); j.bag.placa = 9;
    row().go!();
    expect(j.life.tools.machado).toBe(2);
    expect(tale?.text).toMatch(/^Machado temperado/);
  });
});

describe('a árvore', () => {
  it('são onze botões, cada um diz o que dá, e Q devolve o broto', () => {
    for (let n = 1; n < 4; n++) j.life.xp += toNextCraft(n);
    const rows = sproutRows(desk());
    expect(rows).toHaveLength(TALENT_IDS.length);
    const mao = rows.find((r) => r.talent === 'mao')!;
    mao.go!(); mao.go!();
    expect(j.life.learned.mao).toBe(2);
    mao.turn!(-1);
    expect(j.life.learned.mao).toBe(1);
    expect(text(rows.find((r) => r.talent === 'olho')!.about)).toMatch(/É Jeito/);
    for (const r of rows) expect(text(r.about).length).toBeGreaterThan(20);
  });
});

describe('lojas e bolsa', () => {
  it('as ferramentas são do Bastião e as mudas, da Firmina; o que se cozinha em casa ninguém vende', () => {
    const names = (who: Parameters<typeof shopRows>[1]) => shopRows(desk(), who, () => {}).map((r) => r.name);
    expect(names('bastiao')).toEqual(expect.arrayContaining(['Machado de ferro', 'Foicinha de ferro', 'Picareta de ferro', 'Enxada de ferro']));
    expect(names('firmina')).toEqual(expect.arrayContaining(['Muda de trigo', 'Muda de abóbora']));
    for (const who of Object.keys(FOLK) as (keyof typeof FOLK)[]) if (FOLK[who].sells) for (const g of HOME_GOODS) expect(names(who), who).not.toContain(PANTRY[g].name);
    expect(SHOP_GOODS).toHaveLength(10);
  });
  it('comprar a ferramenta cobra uma vez só', () => {
    j.coins = 200;
    const [axe] = toolShopRows(desk());
    axe!.go!(); axe!.go!();
    expect([j.coins, j.life.tools.machado, denied]).toEqual([110, 1, 1]);
  });
  it('a bolsa tem um lugar fixo para cada ferramenta, cada coleta e cada nível de amuleto, e amuleto nenhum aparece no guardado', () => {
    gain(j, 'coruja'); gain(j, charmId('uivo', 3));
    const rows = bagRows(desk(), () => null, () => '2'), of = (zone: string) => rows.filter((r) => r.zone === zone);
    expect([of('ferramenta').length, of('coleta').length, of('amuleto').length]).toEqual([4, RAWS.length, 27 * 4]);
    expect(of('guardado').some((r) => { const id = r.item!(); return !!id && isCharm(id); })).toBe(false);
    expect(of('amuleto').filter((r) => !r.off!()).map((r) => r.name).sort()).toEqual(['Coruja de bétula', 'Osso que uiva III']);
    const best = of('amuleto').find((r) => r.name === 'Osso que uiva III')!;
    best.go!();
    expect(j.worn).toEqual(['uivo-3']);
    expect(best.act!()).toBe('tirar');
  });
  it('cada espaço novo explica de onde vem o que falta', () => {
    for (const r of [...toolBagRows(desk()), ...rawBagRows(desk()), ...charmBagRows(desk())]) { const id = r.item!()!, said = text(r.about); expect(said, r.name).toMatch(/Bastião|Nasce em|Só dá em roça|Cai em|bancada/); expect(cardOf(id).effect.length, r.name).toBeGreaterThan(3); }
    expect(text(charmBagRows(desk()).find((r) => charmOf(r.item!() as 'uivo').id === 'uivo')!.about)).toContain('Covil');
  });
  it('vender: o que se colheu e os amuletos entram na lista, menos o que está no pescoço', () => {
    gain(j, 'coruja'); j.worn = ['coruja']; j.life.raw.quartzo = 2;
    const rows = harvestSaleRows(desk());
    expect(rows.map((r) => r.name)).toEqual([RAW.quartzo.name, 'Coruja de bétula']);
    rows[1]!.go!();
    expect([denied, copies(j, 'coruja')]).toEqual([1, 1]);
    rows[0]!.go!();
    expect([j.coins, j.life.raw.quartzo]).toEqual([RAW.quartzo.price, 1]);
  });
});

it('tudo o que se usa em casa fica dentro do terreiro, onde não se luta', () => {
  const [u, v] = HOME.at;
  for (const [a, b] of [...HOME.beds, HOME.stove, HOME.bench, HOME.tree, HOME.fire]) expect(Math.hypot(a - u, b - v)).toBeLessThan(HOME.haven);
  const home = land.mark('lar'), mill = land.mark('moinho');
  expect(Math.hypot(home.x - mill.x, home.z - mill.z)).toBeLessThan(32);
});
