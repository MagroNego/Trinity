/** O ofício: colher, plantar, cozinhar, fazer ferramenta, a árvore de maestria e o que se guarda. */
import { describe, expect, it } from 'vitest';
import { CHARM_ITEMS } from '../../src/game/charms';
import { consume, digest, freshJourney, ITEMS, LOOTS, might, restoreJourney } from '../../src/game/journey';
import { BEDS, bedsOf, buySprig, carve, CHARM_BILLS, charmBill, clockOf, cook, craftLevel, CRATE, CROPS, forge, gather, graft, HARD, has, lacking, lasts, learnt, levelOf, type Node, nowGrows, plant, RAW, type Raw, RAWS, reap, RECIPES, ripe, sellRaw, sprouts, standing, stuck, TALENT_IDS, TALENTS, teach, toNextCraft, TOOL_BILLS, toolBill, toolFor, TOOLS, TOP_CRAFT, unfit, unread, uproot, WORK, workTime } from '../../src/game/life';
import { GOODS, HOME_GOODS, LARDER, PANTRY, SHOP_GOODS } from '../../src/game/pantry';

const never = () => 0.999, always = () => 0, xpTo = (level: number) => Array.from({ length: level - 1 }, (_, i) => toNextCraft(i + 1)).reduce((n, v) => n + v, 0);
const able = () => { const j = freshJourney(); for (const t of TOOLS) j.life.tools[t] = 3; for (const r of RAWS) j.life.raw[r] = 200; j.coins = 1e6; return j; };
const bush: Node = { id: 'b0', grows: ['salvia', 'amora'] };

describe('os nomes', () => {
  it('nada que se colhe, se cozinha ou se usa tem o nome de outra coisa da bolsa', () => {
    const all = [...RAWS, ...GOODS, ...LOOTS, ...ITEMS.map((i) => i.id), ...CHARM_ITEMS];
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });
  it('cada terra tem árvore, planta e pedra, e quanto mais longe, mais vale', () => {
    for (const b of ['bosque', 'vila', 'passo', 'cidade', 'crowford'] as const) { const kinds = RAWS.filter((r) => RAW[r].biome === b).map(toolFor); expect(new Set(kinds), b).toEqual(new Set(['machado', 'foicinha', 'alviao'])); }
    const mean = (b: string) => { const all = RAWS.filter((r) => RAW[r].biome === b); return all.reduce((n, r) => n + RAW[r].price, 0) / all.length; };
    expect(['bosque', 'vila', 'passo', 'cidade', 'crowford'].map(mean)).toEqual([...['bosque', 'vila', 'passo', 'cidade', 'crowford'].map(mean)].sort((a, b) => a - b));
  });
});

describe('colher', () => {
  it('pede a ferramenta certa, e a terra mais dura pede uma melhor', () => {
    const j = freshJourney();
    expect(gather(j, bush, never)).toBeNull();
    expect(unfit(j.life, 'salvia')).toEqual({ tool: 'foicinha', level: 1 });
    j.life.tools.foicinha = 1;
    expect(gather(j, bush, never)).toEqual({ raw: 'salvia', n: 1, up: false });
    expect(unfit(j.life, 'mirtilo')).toEqual({ tool: 'foicinha', level: 2 });
    expect(unfit(j.life, 'anis')).toEqual({ tool: 'foicinha', level: 3 });
    expect(unfit(j.life, 'betula')).toEqual({ tool: 'machado', level: 1 });
  });
  it('some, volta no tempo certo, e volta sendo outra planta', () => {
    const j = freshJourney();
    j.life.tools.foicinha = 1;
    expect(nowGrows(j.life, bush)).toBe('salvia');
    gather(j, bush, never);
    expect([standing(j, bush), gather(j, bush, never)]).toEqual([false, null]);
    j.time += WORK.back - 1;
    expect(standing(j, bush)).toBe(false);
    j.time += 1;
    expect([standing(j, bush), nowGrows(j.life, bush)]).toEqual([true, 'amora']);
    gather(j, bush, never);
    expect([j.life.raw.salvia, j.life.raw.amora]).toEqual([1, 1]);
  });
  it('a ferramenta melhor do que o preciso vai mais depressa e rende mais; a maestria também', () => {
    const j = freshJourney(), rich = able();
    j.life.tools.foicinha = 1;
    expect(workTime(rich.life, 'salvia')).toBeLessThan(workTime(j.life, 'salvia'));
    const mean = (who: typeof j) => { let i = 0, n = 0; const dice = () => ((i++ * 0.6180339887) % 1); for (let k = 0; k < 400; k++) { who.time += 100; n += gather(who, bush, dice)!.n; } return n / 400; };
    expect(mean(j)).toBeCloseTo(1.5, 1);
    expect(mean(rich)).toBeCloseTo(1.9, 1);
    rich.life.learned.mao = 3;
    expect(mean(rich)).toBeGreaterThan(2.3);
    rich.life.learned.jeito = 3;
    expect(workTime(rich.life, 'quartzo')).toBeCloseTo(WORK.beats.minerio * WORK.beat * 0.64);
  });
});

describe('a roça', () => {
  it('planta uma, cresce com o tempo de jogo, e a colheita paga a muda e sobra', () => {
    const j = freshJourney();
    j.life.raw.trigo = 1;
    expect(plant(j, 0, 'trigo')).toBe(false); // sem enxada
    j.life.tools.enxada = 1;
    expect(plant(j, 0, 'betula')).toBe(false); // árvore não se planta em canteiro
    expect(plant(j, 0, 'trigo')).toBe(true);
    expect([j.life.raw.trigo, plant(j, 0, 'trigo'), reap(j, 0, never)]).toEqual([0, false, null]);
    j.time += RAW.trigo.grow! / 2;
    expect(ripe(j, 0)).toBeCloseTo(0.5);
    j.time += RAW.trigo.grow! / 2;
    expect(reap(j, 0, never)).toEqual({ raw: 'trigo', n: 3, up: false });
    expect([j.life.raw.trigo, j.life.beds[0]]).toEqual([3, null]);
  });
  it('são seis canteiros, e a maestria chega a doze', () => {
    const j = able();
    expect(bedsOf(j.life)).toBe(BEDS.first);
    expect(plant(j, BEDS.first, 'trigo')).toBe(false);
    j.life.learned.canteiros = TALENTS.canteiros.top;
    expect(bedsOf(j.life)).toBe(BEDS.most);
    expect(plant(j, BEDS.most - 1, 'trigo')).toBe(true);
    expect([plant(j, -1, 'trigo'), plant(j, BEDS.most, 'trigo')]).toEqual([false, false]);
  });
  it('a terra adubada cresce antes; arrancar devolve a muda', () => {
    const j = able();
    j.life.learned.adubo = 3;
    plant(j, 0, 'abobora');
    j.time += RAW.abobora.grow! * 0.7 + 0.01;
    expect(ripe(j, 0)).toBe(1);
    plant(j, 1, 'alho');
    expect([j.life.raw.alho, uproot(j, 1), j.life.raw.alho, uproot(j, 1)]).toEqual([199, true, 200, false]);
  });
  it('a Firmina vende muda do que só dá em casa, e vender a colheita paga menos que a muda', () => {
    const j = freshJourney();
    j.coins = RAW.trigo.sprig!;
    expect([buySprig(j, 'trigo'), buySprig(j, 'trigo'), buySprig(j, 'anis'), j.coins, j.life.raw.trigo]).toEqual([true, false, false, 0, 1]);
    for (const r of CROPS) if (RAW[r].sprig) expect(RAW[r].sprig, r).toBeGreaterThan(RAW[r].price * 2);
  });
});

describe('o fogão', () => {
  it('toda comida de casa tem receita com o que se colhe, e azevinho não vai em panela nenhuma', () => {
    for (const g of HOME_GOODS) { const { raw, makes, level } = RECIPES[g]; expect(Object.keys(raw).length, g).toBeGreaterThan(1); expect(makes).toBeGreaterThan(0); expect(level).toBeLessThanOrEqual(TOP_CRAFT); expect(raw.azevinho, g).toBeUndefined(); }
    // Tudo o que se colhe serve para alguma coisa.
    const used = new Set([...HOME_GOODS.map((g) => RECIPES[g].raw), ...Object.values(CHARM_BILLS).map((c) => c.bill.raw!), ...TOOLS.flatMap((t) => TOOL_BILLS[t].map((b) => b.raw ?? {}))].flatMap((r) => Object.keys(r)));
    expect(RAWS.filter((r) => !used.has(r))).toEqual([]);
  });
  it('gasta o que pede, põe na despensa, e respeita o que cabe', () => {
    const j = freshJourney();
    j.life.raw.amora = 4;
    expect([lacking(j, { raw: RECIPES.elixir.raw })?.raw, cook(j, 'elixir', never)]).toEqual([{ salvia: 3 }, null]);
    j.life.raw.salvia = 3;
    expect(cook(j, 'elixir', never)).toEqual({ n: 2, up: false });
    expect([j.pantry.elixir, j.life.raw.amora, j.life.raw.salvia, j.quick]).toEqual([2, 0, 0, ['seiva', 'elixir']]);
    const full = able();
    full.pantry.elixir = LARDER.most;
    expect(cook(full, 'elixir', never)).toBeNull();
    full.pantry.elixir = LARDER.most - 1;
    expect(cook(full, 'elixir', never)!.n).toBe(1);
  });
  it('as melhores pedem nível, e as duas do caderno pedem o ponto', () => {
    const j = able();
    expect(unread(j.life, 'banquete')).toContain('nível 16');
    j.life.xp = xpTo(TOP_CRAFT);
    expect(unread(j.life, 'geleia')).toBeNull();
    expect([unread(j.life, 'banquete'), cook(j, 'banquete', never)]).toEqual(['um ponto em Caderno de receitas', null]);
    for (const t of ['fogo', 'panela', 'caderno'] as const) expect(graft(j.life, t, 1)).toBe(true);
    expect([cook(j, 'banquete', never)!.n, unread(j.life, 'licor')]).toEqual([1, 'dois pontos em Caderno de receitas']);
  });
  it('o fogo baixo só estica o que se fez em casa', () => {
    const j = able();
    j.life.learned.fogo = 3;
    Object.assign(j.pantry, { broa: 1, pao: 1 });
    consume(j, 'broa');
    expect(j.taken.comida!.left).toBeCloseTo(PANTRY.broa.time! * 1.3);
    expect(restoreJourney(JSON.stringify({ ...j, life: { ...j.life, xp: xpTo(9) } })).taken.comida!.left).toBeCloseTo(PANTRY.broa.time! * 1.3);
    consume(j, 'pao');
    expect(j.taken.comida!.left).toBe(PANTRY.pao.time);
    expect(digest(j, PANTRY.pao.time! + 1)).toEqual(['pao']);
  });
  it('cada coisa de casa passa da melhor de loja que faz o mesmo', () => {
    const best = (list: readonly (typeof GOODS)[number][], k: string) => Math.max(0, ...list.map((g) => (k === 'heal' ? PANTRY[g].heal : (PANTRY[g].boon as Record<string, number> | undefined)?.[k]) ?? 0));
    for (const k of ['heal', 'life', 'power', 'guard', 'crit', 'moon', 'quick']) expect(best(HOME_GOODS, k), k).toBeGreaterThan(best(SHOP_GOODS, k) * 1.2);
    for (const g of HOME_GOODS) if (PANTRY[g].dish === 'comida') expect(PANTRY[g].time).toBeGreaterThan(PANTRY.pao.time!);
  });
  it('uma receita que alguém ensina fica fechada até ensinarem', () => {
    const j = able(), was = RECIPES.elixir;
    (RECIPES as Record<string, unknown>).elixir = { ...was, from: 'a Vera' };
    expect([unread(j.life, 'elixir'), cook(j, 'elixir', never)]).toEqual(['a Vera ensina', null]);
    expect([teach(j, 'elixir'), teach(j, 'elixir'), unread(j.life, 'elixir')]).toEqual([true, false, null]);
    expect(restoreJourney(JSON.stringify(j)).life.taught).toEqual(['elixir']);
    (RECIPES as Record<string, unknown>).elixir = was;
  });
});

describe('a bancada', () => {
  it('a primeira ferramenta se compra, e as outras pedem material de onde a anterior já alcança', () => {
    const j = freshJourney();
    j.coins = 100;
    expect([forge(j, 'machado')?.level, j.coins, j.life.xp]).toEqual([1, 10, 0]);
    expect(forge(j, 'machado')).toBeNull();
    for (const t of TOOLS) for (const step of [1, 2] as const) for (const r of Object.keys(TOOL_BILLS[t][step].raw!) as Raw[]) expect(HARD[RAW[r].biome], `${t} ${step + 1} pede ${r}`).toBeLessThanOrEqual(step);
    const rich = able();
    rich.life.tools.machado = 1;
    for (const l of LOOTS) rich.bag[l] = 99;
    expect([forge(rich, 'machado')?.level, forge(rich, 'machado')?.level, forge(rich, 'machado'), toolBill(rich.life, 'machado')]).toEqual([2, 3, null, null]);
  });
  it('o amuleto da bancada pede nível, e a boa medida corta material, não moeda', () => {
    const j = able();
    expect(carve(j, 'estrela')).toBeNull();
    j.life.xp = xpTo(16);
    expect(carve(j, 'estrela')).toBeTruthy();
    expect([j.charms.estrela, j.owned]).toEqual([1, ['estrela']]);
    const full = charmBill(j.life, 'coruja').raw!;
    j.life.learned.medida = 3;
    expect(charmBill(j.life, 'coruja').raw!.betula).toBe(Math.ceil(full.betula! * 0.7));
    j.life.tools.machado = 1;
    expect(toolBill(j.life, 'machado')).toMatchObject({ coins: 450, loot: { placa: 3 } });
  });
});

describe('a maestria', () => {
  it('sobe de nível com o que se faz, e para no topo', () => {
    expect(craftLevel(0)).toEqual({ level: 1, have: 0, need: toNextCraft(1) });
    expect(craftLevel(xpTo(5)).level).toBe(5);
    expect(craftLevel(xpTo(5) - 1).level).toBe(4);
    expect(craftLevel(1e9)).toMatchObject({ level: TOP_CRAFT, need: 0 });
    const j = freshJourney();
    expect([learnt(j.life, toNextCraft(1) - 1), learnt(j.life, 1), levelOf(j.life), sprouts(j.life)]).toEqual([false, true, 2, 1]);
  });
  it('cada galho cresce de baixo para cima, e se pode desfazer', () => {
    const { life: l } = freshJourney();
    expect(stuck(l, 'mao', 1)).toBe('sem broto');
    l.xp = xpTo(6);
    expect(stuck(l, 'jeito', 1)).toBe('falta o de baixo');
    expect([graft(l, 'mao', 1), graft(l, 'jeito', 1), sprouts(l)]).toEqual([true, true, 3]);
    expect([stuck(l, 'mao', -1), graft(l, 'mao', -1)]).toEqual(['segura outro', false]);
    expect([graft(l, 'jeito', -1), graft(l, 'mao', -1), sprouts(l), stuck(l, 'mao', -1)]).toEqual([true, true, 5, 'vazio']);
    l.xp = xpTo(TOP_CRAFT);
    for (let i = 0; i < 3; i++) graft(l, 'mao', 1);
    expect([stuck(l, 'mao', 1), has(l, 'mao')]).toEqual(['cheio', TALENTS.mao.each * 3]);
  });
  it('a árvore pede mais do que há: no topo ainda se escolhe', () => { expect(TALENT_IDS.reduce((n, t) => n + TALENTS[t].top, 0)).toBeGreaterThan(TOP_CRAFT - 1); });
  it('a freguesia paga mais pelo que se colhe', () => { const j = able(); const plain = sellRaw(j, 'quartzo', 10); j.life.learned.freguesia = 3; expect(sellRaw(j, 'quartzo', 10)).toBeGreaterThan(plain * 1.3); expect(sellRaw(j, 'quartzo', 1e9)).toBeGreaterThan(0); expect(j.life.raw.quartzo).toBe(0); });
});

describe('guardar', () => {
  it('volta tudo o que ele tinha', () => {
    const j = able();
    Object.assign(j, { time: 5000 });
    Object.assign(j.life, { xp: xpTo(8), home: true });
    graft(j.life, 'mao', 1);
    plant(j, 2, 'camomila');
    gather(j, bush, never);
    expect(restoreJourney(JSON.stringify(j)).life).toEqual(j.life);
  });
  it('quem jogava antes começa do zero, e o que está estragado não vira nada', () => {
    expect(restoreJourney(JSON.stringify({ coins: 10 })).life).toEqual(freshJourney().life);
    const bad = restoreJourney(JSON.stringify({ time: 100, life: { raw: { trigo: 1e9, salvia: -4, pedra: 9 }, tools: { machado: 9, enxada: 'x' }, xp: 'muito', learned: { mao: 3 }, beds: [{ crop: 'betula', at: 0 }, { crop: 'trigo', at: 1e9 }, 7], picked: { b0: ['x', 1], b1: [1e12, 2] }, taught: ['pedra'] } })).life;
    expect([bad.raw.trigo, bad.raw.salvia, bad.tools.machado, bad.tools.enxada, bad.xp, bad.learned.mao, bad.taught]).toEqual([CRATE, 0, 3, 0, 0, 0, []]);
    expect(bad.beds.slice(0, 3)).toEqual([null, { crop: 'trigo', at: 100 }, null]);
    expect(bad.picked).toEqual({ b1: [3700, 2] });
    expect(restoreJourney(JSON.stringify({ life: 7 })).life).toEqual(freshJourney().life);
  });
  it('a roça lê a hora num lugar só', () => { const j = freshJourney(); j.time = 77; expect(clockOf(j)).toBe(77); });
  it('nada disto mexe em quem não usa', () => { const j = freshJourney(); expect(might(j)).toEqual(might(able())); expect(lasts(j.life, 'pao')).toBe(PANTRY.pao.time); expect(always()).toBe(0); });
});
