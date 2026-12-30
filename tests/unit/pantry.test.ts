/** Poções e comidas: comprar, tomar, quanto dura e o que muda na luta. */
import { describe, expect, it } from 'vitest';
import { assign, buyGood, consume, digest, freshJourney, ITEMS, might, MOST_QUICK, restoreJourney } from '../../src/game/journey';
import { type Good, GOODS, HOME_GOODS, LARDER, PANTRY, SHOP_GOODS } from '../../src/game/pantry';
import { Fight } from '../../src/game/rules';
import { bagRows, goodText, lootRows, pantryRows, STORED } from '../../src/game/ui/trade';

const rich = () => Object.assign(freshJourney(), { coins: 5000 });

describe('a despensa', () => {
  it('toda poção e comida diz o que faz; a que cura não dura, e a que dura não cura', () => {
    for (const g of GOODS) { const p = PANTRY[g]; expect(!!p.heal, g).toBe(!p.time); expect(!!p.boon, g).toBe(!!p.time); expect(goodText(g).length, g).toBeGreaterThan(8); expect(p.price > 0, g).toBe(!p.home); }
  });
  it('comprar cobra, respeita o que cabe, e põe a primeira de cada tipo numa tecla livre', () => {
    const j = rich();
    expect(j.quick).toEqual(['seiva', null]);
    expect(buyGood(j, 'caldo', 2)).toBe(true);
    expect([j.coins, j.pantry.caldo, j.quick]).toEqual([5000 - 2 * PANTRY.caldo.price, 2, ['seiva', 'caldo']]);
    expect(buyGood(j, 'torta')).toBe(true);
    expect(j.quick).toEqual(['seiva', 'caldo']); // sem tecla livre, fica só na bolsa
    expect(buyGood(j, 'torta', LARDER.most)).toBe(false);
    j.coins = 1;
    expect(buyGood(j, 'pao')).toBe(false);
  });
  it('as das lojas são o básico: dão perto de um terço a menos do que davam, e o preço caiu junto', () => {
    // Como eram até a 0.21.0: o preço, e a parte que mais pesa.
    const was: Partial<Record<Good, readonly [price: number, key: string, much: number]>> = { seiva: [32, 'heal', 0.4], cinza: [42, 'guard', 0.04], corvo: [68, 'quick', 0.12], pao: [50, 'life', 30], caldo: [78, 'power', 0.1], torta: [88, 'moon', 0.3], guisado: [105, 'crit', 0.08], assado: [118, 'power', 0.07], peixe: [105, 'guard', 0.1], tonico: [72, 'time', 75] };
    for (const g of SHOP_GOODS) {
      const [price, key, much] = was[g]!, p = PANTRY[g], now = key === 'heal' ? p.heal! : key === 'time' ? p.time! : (p.boon as Record<string, number>)[key]!;
      expect(now / much, g).toBeGreaterThan(0.45); expect(now / much, g).toBeLessThan(0.76);
      expect(p.price / price, g).toBeGreaterThan(0.6); expect(p.price / price, g).toBeLessThan(0.72);
    }
  });
  it('o que é de casa não se compra', () => { const j = rich(); for (const g of HOME_GOODS) expect(buyGood(j, g), g).toBe(false); expect(j.coins).toBe(5000); });
  it('uma comida e uma poção ao mesmo tempo; outra do mesmo tipo toma o lugar', () => {
    const j = rich(), plain = might(j);
    for (const g of ['caldo', 'torta', 'corvo'] as const) buyGood(j, g);
    expect(consume(j, 'caldo')).toBe(true);
    expect(might(j).power).toBeCloseTo(plain.power * (1 + PANTRY.caldo.boon!.power!));
    consume(j, 'corvo');
    expect(might(j).quick.preamar).toBeCloseTo(PANTRY.corvo.boon!.quick!);
    consume(j, 'torta');
    expect([might(j).power, might(j).moon]).toEqual([plain.power, plain.moon + PANTRY.torta.boon!.moon!]);
    expect(j.taken.pocao?.id).toBe('corvo');
    expect(consume(j, 'torta')).toBe(false); // só havia uma
  });
  it('o efeito acaba na hora, uma vez só, e tudo volta ao que era', () => {
    const j = rich(), plain = might(j);
    j.pantry.pao = 1;
    consume(j, 'pao');
    expect(might(j).life).toBe(plain.life + PANTRY.pao.boon!.life!);
    expect(digest(j, PANTRY.pao.time! - 1)).toEqual([]);
    expect(digest(j, 2)).toEqual(['pao']);
    expect(digest(j, 2)).toEqual([]);
    expect(might(j)).toEqual(plain);
  });
  it('nem com tudo junto a recarga cai mais que o teto', () => {
    const j = rich();
    for (const s of Object.keys(j.skills) as (keyof typeof j.skills)[]) j.skills[s] = 5;
    j.pantry.corvo = 1;
    consume(j, 'corvo');
    for (const q of Object.values(might(j).quick)) expect(q).toBeLessThanOrEqual(MOST_QUICK);
  });
  it('as teclas rápidas trocam entre si em vez de repetir', () => {
    const j = rich();
    j.quick = ['seiva', 'caldo'];
    assign(j, 0, 'caldo');
    expect(j.quick).toEqual(['caldo', 'seiva']);
    assign(j, 1, null);
    expect(j.quick).toEqual(['caldo', null]);
  });
});

describe('guardar', () => {
  it('volta o que ele tinha, e o que está estragado não vira nada', () => {
    const j = rich();
    Object.assign(j.pantry, { caldo: 3 });
    consume(j, 'caldo');
    digest(j, 100);
    expect(restoreJourney(JSON.stringify(j))).toMatchObject({ pantry: { caldo: 2 }, taken: { comida: { id: 'caldo', left: 500 }, pocao: null }, quick: ['seiva', null] });
    const bad = restoreJourney(JSON.stringify({ pantry: { caldo: 9999, seiva: 'x' }, quick: ['pedra', 'caldo', 'pao'], taken: { comida: { id: 'corvo', left: 9 }, pocao: { id: 'cinza', left: 1e9 } } }));
    expect(bad.pantry).toMatchObject({ caldo: LARDER.most, seiva: 0 });
    expect(bad.quick).toEqual([null, 'caldo']);
    expect(bad.taken).toEqual({ comida: null, pocao: { id: 'cinza', left: PANTRY.cinza.time } });
  });
  it('quem jogava antes das poções ganha as três primeiras seivas', () => { expect(restoreJourney(JSON.stringify({ coins: 10, level: 4 }))).toMatchObject({ level: 4, pantry: { seiva: 3 }, quick: ['seiva', null] }); });
});

describe('na luta', () => {
  const fight = () => { const f = new Fight({ x: 0, z: 0, heading: 0 }); f.might = might(freshJourney()); f.hero.life = 40; return f; };
  it('a cura devolve uma parte da vida, sem passar do cheio, e a próxima espera', () => {
    const f = fight();
    expect(f.heal(0.4, LARDER.sip)).toBe(true);
    expect(f.hero.life).toBeCloseTo(80);
    expect(f.events.some((e) => e.type === 'curou')).toBe(true);
    expect(f.noHeal()).toBe('tempo');
    for (let t = 0; t < LARDER.sip + 0.1; t += 1 / 30) f.update(1 / 30, { x: 0, z: 0 });
    f.hero.life = 90;
    expect(f.heal(0.4, LARDER.sip)).toBe(true);
    expect(f.hero.life).toBe(100);
    f.sip = 0;
    expect(f.noHeal()).toBe('cheia');
    f.hero.life = 0;
    expect(f.noHeal()).toBe('morto');
  });
});

describe('a bolsa na tela', () => {
  const desk = (j = rich()) => ({ journey: j, done() {}, deny() {} });
  it('mostra as oito, com a tecla de cada uma, e os lados escolhem a tecla', () => {
    const d = desk(), rows = () => pantryRows(d, () => null, (k) => String(k + 2)), row = (g: Good) => rows()[GOODS.indexOf(g)]!;
    expect(rows().length).toBe(GOODS.length);
    d.journey.pantry.caldo = 1;
    row('caldo').turn!(1); // da bolsa para a primeira tecla
    expect(d.journey.quick).toEqual(['caldo', null]);
    row('caldo').turn!(1);
    expect(d.journey.quick).toEqual([null, 'caldo']);
    expect(row('caldo').value!()).toContain('tecla 3');
    row('caldo').turn!(1);
    expect(d.journey.quick).toEqual([null, null]);
  });
  it('os despojos dizem para que ainda servem', () => { const d = desk(); d.journey.bag.presa = 4; const row = lootRows(d).find((r) => r.name === 'Presa de lobo')!; expect(row.value!()).toBe('4'); expect((row.about as () => string)()).toContain('Sede'); });
  it('a bolsa tem sempre os mesmos espaços: vestir e tirar troca o que há neles, e o que se vê antes é o que acontece', () => {
    const d = desk(), j = d.journey, rows = () => bagRows(d, () => null, (k) => String(k + 2)), names = () => rows().map((r) => `${r.zone}:${r.name}`), before = names();
    j.owned.push('dente', 'ambar', 'cobre', 'sal', 'vigilia');
    const kept = () => rows().filter((r) => r.zone === 'guardado'), body = () => rows().filter((r) => r.zone === 'corpo');
    expect(kept().map((r) => r.item!()).slice(0, 6)).toEqual(['dente', 'ambar', 'cobre', 'sal', 'vigilia', null]);
    const told = kept()[1]!.trial!()!;
    kept()[1]!.go!();
    expect(j.worn).toEqual(['ambar']);
    expect(might(j)).toEqual(told);
    expect(body()[0]!.item!()).toBe('ambar');
    // O amuleto que estava sai, e volta para a grade.
    kept()[0]!.go!();
    expect([j.worn, kept().some((r) => r.item!() === 'ambar')]).toEqual([['dente'], true]);
    body()[0]!.go!();
    expect(j.worn).toEqual([]);
    expect(names()).toEqual(before);
  });
  it('cabe na grade tudo o que se pode ter', () => { expect(STORED).toBeGreaterThanOrEqual(ITEMS.length); });
});
