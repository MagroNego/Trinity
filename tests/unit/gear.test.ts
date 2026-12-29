/** As peças de Montferraz e de Crowford contra as do Refúgio: nenhuma manda para o lixo o que já existia, e nenhuma nasce inútil. */
import { describe, expect, it } from 'vitest';
import { freshJourney, type Gift, type Item, type ItemId, itemOf, ITEMS, LOOT, type Loot, might, SPOILS } from '../../src/game/journey';
import { PANTRY } from '../../src/game/pantry';
import { haunts, sources } from '../../src/game/bounty';
import { bosqueLand } from '../../src/world/bosque';

const KEYS = ['power', 'guard', 'life', 'moon', 'thirst', 'riposte', 'magic', 'links', 'heavy', 'crit'] as const satisfies readonly (keyof Gift)[];
/** Quanto vale cada coisa, na mesma régua: um ponto é um por cento a mais de dano, ou de tempo de pé. */
const WORTH: Readonly<Record<(typeof KEYS)[number], number>> = { power: 100, crit: 60, magic: 62, heavy: 26, guard: 115, life: 0.42, moon: 24, thirst: 1.6, riposte: 14, links: 12 };
const score = (i: Item) => KEYS.reduce((n, k) => n + (i[k] ?? 0) * WORTH[k], 0), all = ITEMS as readonly Item[], city = all.filter((i) => i.city === true), snow = all.filter((i) => i.city === 'crowford');
/** O que um item custa de verdade: as moedas, e o que os despojos dele valeriam se fossem vendidos. */
const cost = (i: Item) => i.price + Object.entries(i.needs ?? {}).reduce((n, [l, k]) => n + LOOT[l as Loot].price * k!, 0);

describe('as peças de Crowford', () => {
  it('há de todo tipo, pedem o que só cai em volta dela, e o mapa diz onde', () => {
    expect([...new Set(snow.map((i) => i.kind))].sort()).toEqual(['amuleto', 'anel', 'armadura', 'encaixe']);
    for (const c of snow) for (const l of Object.keys(c.needs ?? {}) as Loot[]) expect(sources(l).some((s) => ['Portas Velhas', 'Boca da Montanha', 'Casa Treze'].includes(s)), `${c.id} pede ${l}, que cai em ${sources(l).join(', ')}`).toBe(true);
    for (const id of ['portas', 'fornos', 'treze']) { const [h] = haunts(bosqueLand.mark(id)); expect(h!.drops.length, id).toBeGreaterThan(1); }
  });
  it('rendem pelo preço o mesmo que as peças caras dos outros lugares', () => {
    for (const c of snow) {
      const near = all.filter((i) => i.kind === c.kind && i.city !== 'crowford' && !i.found && cost(i) > cost(c) * 0.4), rate = (i: Item) => score(i) / Math.sqrt(cost(i)), mean = near.reduce((n, i) => n + rate(i), 0) / near.length;
      expect(near.length, c.id).toBeGreaterThan(1);
      expect(rate(c) / mean, `${c.id}: ${score(c).toFixed(1)} por ${cost(c)}`).toBeGreaterThan(0.72);
      expect(rate(c) / mean, `${c.id}: ${score(c).toFixed(1)} por ${cost(c)}`).toBeLessThan(1.34);
    }
  });
});

describe('as peças de Montferraz', () => {
  it('são de duas a quatro de cada tipo, e há comida e poção que só há lá', () => {
    expect(['amuleto', 'anel', 'armadura', 'encaixe'].map((kind) => city.filter((i) => i.kind === kind).length)).toEqual([2, 4, 2, 4]);
    expect(Object.values(PANTRY).filter((p) => p.city).map((p) => p.dish).sort()).toEqual(['comida', 'pocao']);
  });
  it('nenhuma é melhor em tudo que outra do mesmo tipo e mais cara, nem pior em tudo que outra mais barata', () => {
    for (const a of all) for (const b of all) {
      if (a === b || a.kind !== b.kind || a.found || b.found) continue;
      const beats = KEYS.every((k) => (a[k] ?? 0) >= (b[k] ?? 0));
      if (beats && (a.city || b.city)) expect(cost(a), `${a.id} vence ${b.id} em tudo`).toBeGreaterThan(cost(b));
    }
  });
  it('rendem pelo preço o mesmo que as vizinhas do Refúgio', () => {
    for (const c of city) {
      const near = all.filter((i) => i.kind === c.kind && !i.city && !i.found && cost(i) > cost(c) * 0.45 && cost(i) < cost(c) * 2.2);
      expect(near.length, c.id).toBeGreaterThan(1);
      const rate = (i: Item) => score(i) / Math.sqrt(cost(i)), mean = near.reduce((n, i) => n + rate(i), 0) / near.length;
      expect(rate(c) / mean, `${c.id}: ${score(c).toFixed(1)} por ${cost(c)}`).toBeGreaterThan(0.72);
      expect(rate(c) / mean, `${c.id}: ${score(c).toFixed(1)} por ${cost(c)}`).toBeLessThan(1.34);
    }
  });
  it('o que elas pedem cai nos lugares em volta da cidade, e o mapa sabe dizer onde', () => {
    for (const c of city) for (const l of Object.keys(c.needs ?? {}) as Loot[]) {
      expect(Object.values(SPOILS).some((s) => s.loot === l || s.rare?.[0] === l), `${c.id} pede ${l}`).toBe(true);
      expect(sources(l).some((s) => ['Brejo Morno', 'Ferro-Velho', 'Bairro Velho', 'Estrada Apagada', 'Praça dos Quatro Postes', 'Derrubada'].includes(s)), `${l} cai em ${sources(l).join(', ')}`).toBe(true);
    }
    for (const id of ['brejo', 'ferro', 'linha', 'praca']) { const [h] = haunts(bosqueLand.mark(id)); expect(h!.drops.length, id).toBeGreaterThan(1); }
  });
  it('vestir o conjunto da cidade e o do Refúgio, do mesmo preço, dá um herói da mesma força', () => {
    const wear = (ids: ItemId[]) => { const j = freshJourney(); Object.assign(j, { level: 18, owned: ids, worn: ids }); const m = might(j); return { hit: m.power * (1 + m.crit * 0.6) * (0.4 + 0.6 * m.magic), stand: m.life / m.taken }; };
    const vapor = wear(['ponteiro', 'mola', 'sinete', 'avental', 'pistao', 'apito']), refugio = wear(['galho', 'orvalho', 'sal', 'musgo', 'zenite', 'pressagio']);
    expect(vapor.hit / refugio.hit).toBeGreaterThan(0.88);
    expect(vapor.hit / refugio.hit).toBeLessThan(1.12);
    expect(vapor.stand / refugio.stand).toBeGreaterThan(0.9);
    expect(vapor.stand / refugio.stand).toBeLessThan(1.15);
    expect(itemOf('ponteiro').price).toBeGreaterThan(itemOf('galho').price);
  });
});
