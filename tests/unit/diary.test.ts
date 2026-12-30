import { describe, expect, it } from 'vitest';
import { aimOf, brief, closePage, current, early, felled, freshDiary, isMain, locked, meet, openPages, PAGES, pageOf, progress, reached, ready, teacher, turnPages, whereOf } from '../../src/game/diary';
import { haunts } from '../../src/game/bounty';
import { FOLK } from '../../src/game/folk';
import { buy, freshJourney, ITEMS, itemOf, type Journey, LOOTS, restoreJourney, SPOILS, TOP_LEVEL } from '../../src/game/journey';
import { isRaw, stash } from '../../src/game/life';
import { MOON_SAYS } from '../../src/game/moon';
import { bosqueLand } from '../../src/world/bosque';

const start = (more: Partial<Journey> = {}): Journey => { const j = Object.assign(freshJourney(), more); turnPages(j); return j; };
const ids = (j: Journey) => openPages(j).map((p) => p.id);

describe('o diário', () => {
  it('toda página leva a um marco que existe, vem de alguém que existe, e só espera por páginas anteriores', () => {
    const seen = new Set<string>();
    for (const p of PAGES) {
      expect(seen.has(p.id), p.id).toBe(false);
      for (const a of p.after ?? []) expect(seen.has(a), `${p.id} espera ${a}`).toBe(true);
      seen.add(p.id);
      expect(FOLK[p.by], p.id).toBeDefined();
      for (const found of [[], ['arvore']]) expect(() => bosqueLand.mark(whereOf(start({ found }), p)), p.id).not.toThrow();
      for (const id of p.pay.opens ?? []) expect(teacher(id)).toBe(p);
      const { goal: g } = p;
      if ('fell' in g && g.at) expect(bosqueLand.rounds.some((r) => r.id === g.at), p.id).toBe(true);
      // O que se pede cai de alguém.
      if ('bring' in g && !isRaw(g.bring)) expect(Object.values(SPOILS).some((s) => s.loot === g.bring || s.rare?.[0] === g.bring), p.id).toBe(true);
    }
  });
  it('jogando do começo ao fim, todas as páginas abrem e fecham', () => {
    const j = start();
    for (let turn = 0; turn < 40 && j.diary.done.length < PAGES.length; turn++) {
      j.level = Math.min(TOP_LEVEL, j.level + 2);
      for (const who of ['tobias', 'firmina', 'mirela', 'bastiao', 'noa', 'celeste', 'quim', 'dalva', 'zulmira', 'caetano', 'isaura', 'benta', 'anselmo', 'vera', 'dita', 'vicente', 'odete', 'ciro', 'iolanda', 'martim', 'augusta', 'brita'] as const) if (j.diary.done.includes('sino')) meet(j, who);
      for (const p of openPages(j)) {
        const { goal: g } = p;
        if ('fell' in g) for (let i = 0; i < g.n; i++) felled(j, g.fell === 'gente' ? 'guerreiro' : g.fell === 'maquina' ? 'mula' : g.fell === 'obscuro' ? 'mancha' : g.fell === 'toco' ? 'toco' : g.fell === 'forja' ? 'malho' : g.fell === 'estrela' ? 'gemeos' : g.fell as 'urso', g.at);
        else if ('bring' in g) stash(j, g.bring, g.n);
        else if ('gift' in g) j.gifts.push(g.gift);
        else if ('reach' in g) reached(j, g.reach);
        else if ('quiet' in g) j.found.push(`arena:${g.quiet}`);
        else if ('learned' in g) j.heard.push(`cena:${g.learned}`);
        else j.crowned = true;
        if (p.by !== 'lua') { expect(ready(j, p), p.id).toBe(true); expect(closePage(j, p.id)).toBe(p); }
      }
      turnPages(j);
    }
    expect(j.diary.done.length).toBe(PAGES.length);
    expect(LOOTS.every((l) => j.bag[l] === 0)).toBe(true);
    expect(ITEMS.some((i) => locked(j, i.id))).toBe(false);
  });
  it('o pedido que tem nível abre um pouco antes do nível do lugar para onde manda, e nunca depois; a campanha não espera por nível', () => {
    for (const p of PAGES) {
      if (isMain(p)) { expect(p.level, p.id).toBeUndefined(); continue; }
      const j = start(), mark = bosqueLand.marks.find((m) => m.id === whereOf(j, p)), low = Math.min(...(mark ? haunts(mark) : []).map((h) => h.level[0]));
      if (Number.isFinite(low)) expect(p.level ?? 1, `${p.id}, lugar de nível ${low}`).toBeLessThanOrEqual(low);
      // Quem vem depois nunca pede menos nível do que o pedido de antes.
      for (const a of p.after ?? []) expect(pageOf(a)!.level ?? 1, `${p.id} depois de ${a}`).toBeLessThanOrEqual(p.level ?? 99);
    }
  });
  it('sem nível o pedido não aparece, e dá para saber qual falta; com ele, aparece', () => {
    const j = start();
    j.diary.done.push('sino', 'clareira', 'galhada');
    expect([meet(j, 'tobias').map((p) => p.id), early(j, 'covil')]).toEqual([[], 3]);
    j.level = 3;
    expect([early(j, 'covil'), meet(j, 'tobias').map((p) => p.id)]).toEqual([null, ['covil']]);
  });
  it('começa com o treino, o sino e a árvore, e os moradores só pedem a quem chegou ao Refúgio', () => {
    const j = start();
    expect(ids(j)).toEqual(['treino', 'sino', 'outono']);
    expect(meet(j, 'firmina')).toEqual([]);
    reached(j, 'refugio');
    expect(turnPages(j).map((t) => [t.page.id, t.how])).toEqual([['sino', 'fecha']]);
    expect(j.coins).toBe(pageOf('sino')!.pay.coins);
    expect(meet(j, 'firmina').map((p) => p.id)).toEqual(['galhada']);
    expect(meet(j, 'firmina')).toEqual([]);
    // O espantalho é briga de nível quatro: antes disso ela nem toca no assunto.
    j.level = 4;
    expect(meet(j, 'firmina').map((p) => p.id)).toEqual(['espantalho']);
  });
  it('o canto da tela diz a missão em poucas palavras, conta, e manda de volta para quem pediu', () => {
    // Cabe numa linha do canto, em qualquer ponto da história.
    for (const p of PAGES) for (const j of [start(), start({ found: ['arvore'], heard: ['cena:celeste:segredo', 'cena:mirela:promessa', 'cena:zulmira:carta'] })]) {
      const text = typeof p.short === 'string' ? p.short : p.short(j);
      expect(text.length, `${p.id}: ${text}`).toBeLessThanOrEqual(34);
      expect(text, p.id).not.toMatch(/[.!]$/);
    }
    const j = start({ level: 30, diary: { ...freshDiary(), done: ['sino'] } });
    expect(brief(j)).toMatchObject({ id: 'outono', count: null, done: false });
    meet(j, 'quim');
    j.diary.follow = 'lampioes';
    felled(j, 'mancha', 'cerco');
    expect(brief(j)).toMatchObject({ id: 'lampioes', text: 'Obscuros da Estrada Apagada', count: [1, 15], done: false });
    expect(aimOf(j, pageOf('lampioes')!)).toBe('cerco');
    for (let i = 0; i < 14; i++) felled(j, 'mancha', 'cerco');
    expect(brief(j)).toMatchObject({ text: 'Volte e fale com o Quim', count: null, done: true });
    // Quem mora na cidade recebe na cidade, e não no Refúgio.
    expect(aimOf(j, pageOf('lampioes')!)).toBe('cidade');
    closePage(j, 'lampioes');
    expect(brief(j)!.id).toBe('outono');
  });
  it('só conta quem cai no lugar pedido, e para na conta certa', () => {
    const j = start({ diary: { ...freshDiary(), done: ['sino'] } });
    meet(j, 'tobias');
    const p = pageOf('clareira')!;
    felled(j, 'guerreiro'); felled(j, 'lobo', 'clareira'); felled(j, 'guerreiro', 'pasto');
    expect(progress(j, p)).toEqual([0, 12]);
    for (let i = 0; i < 20; i++) felled(j, 'bruto', 'clareira');
    expect([progress(j, p), closePage(j, 'clareira')?.id, closePage(j, 'clareira')]).toEqual([[12, 12], 'clareira', null]);
  });
  it('a peça ensinada só se compra depois da página, e a entrega leva o que foi pedido', () => {
    const j = start({ coins: 9999, diary: { ...freshDiary(), done: ['sino', 'galhada'] } });
    for (const l of LOOTS) j.bag[l] = 99;
    expect([locked(j, 'galho'), buy(j, 'galho'), locked(j, 'dente'), buy(j, 'dente')]).toEqual([true, false, false, true]);
    meet(j, 'mirela');
    expect(closePage(j, 'brasa')?.id).toBe('brasa');
    expect([j.bag.brasa, buy(j, 'galho')]).toEqual([96, true]);
    expect(j.bag.brasa).toBe(96 - itemOf('galho').needs!.brasa!);
  });
  it('guarda e lê de volta; estragado, não derruba nem dá nada; de antes do diário, o que foi feito conta como feito', () => {
    const j = start({ diary: { ...freshDiary(), done: ['sino'] } });
    meet(j, 'tobias'); felled(j, 'guerreiro', 'clareira'); j.diary.follow = 'clareira';
    expect(restoreJourney(JSON.stringify(j)).diary).toEqual(j.diary);
    expect(current(restoreJourney(JSON.stringify(j)))?.id).toBe('clareira');
    const bad = restoreJourney(JSON.stringify({ diary: { open: ['nada', 3, 'sino', 'sino'], done: 'x', tally: { sino: -4, nada: 9 }, follow: 'nada' } })).diary;
    expect(bad).toEqual({ open: ['sino'], done: [], tally: {}, follow: null });
    const old = restoreJourney(JSON.stringify({ level: 9, coins: 500, gifts: ['bosque', 'chuva'] }));
    expect(old.diary.done).toEqual(['sino', 'outono', 'chuva']);
    turnPages(old);
    expect([ids(old), old.coins]).toEqual([['verdade', 'calor', 'cobra-simao', 'cobra-lidia'], 500]);
    expect(restoreJourney('{').diary).toEqual(freshDiary());
  });
  // Os lugares em volta de Crowford ainda não têm fala gravada: a lanterna passa por eles calada, até haver crédito para gravar.
  it('a Lua comenta cada lugar de caça', () => { for (const r of bosqueLand.rounds) if (!['toco', 'portas', 'fornos', 'treze', 'heitor'].includes(r.id)) expect(MOON_SAYS[`marco:${r.id}` as keyof typeof MOON_SAYS], r.id).toBeDefined(); });
});
