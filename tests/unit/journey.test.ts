/** O que se junta e o que isso dá: loja, igreja, e o efeito de cada coisa na luta. */
import { describe, expect, it } from 'vitest';
import { freshDiary, PAGES } from '../../src/game/diary';
import { TOWER_GUARDS } from '../../src/game/guardians';
import { buy, buyFlasks, freePoints, freshJourney, type Gift, itemOf, ITEMS, type ItemId, lacks, LEAST_TAKEN, levelUp, LOOT, LOOTS, might, restoreJourney, sell, SLOTS, SPOILS, toNext, TOP_LEVEL, TOP_SKILL, tune, wear, wornOf } from '../../src/game/journey';
import { ARENA, fromCenter, keepIn, keepNear, MOON, type Place } from '../../src/game/place';
import { LAYOUT as BOSQUE } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { FLASK } from '../../src/game/skills';
import { LAYOUT as PASSO } from '../../src/game/realms/passo';
import { LAYOUT as HAVEN_LAYOUT } from '../../src/game/realms/refugio';
import { LAYOUT as VILA } from '../../src/game/realms/vila';
import { GATHER, type Boss, DASH, Fight, FOES, type GameEvent, HERO, type Orders, PARRY, REST, SLASHES, SPELLS } from '../../src/game/rules';

const STILL: Orders = { x: 0, z: 0 }, STEP = 1 / 60;
const run = (f: Fight, time: number, orders: Orders = STILL): GameEvent[] => { const seen: GameEvent[] = []; for (let t = 0; t < time - 1e-9; t += STEP) { f.update(STEP, t === 0 ? orders : { x: orders.x, z: orders.z }); seen.push(...f.events); } return seen; };
const rich = () => Object.assign(freshJourney(), { coins: 1e5, sparks: 1e6, bag: Object.fromEntries(LOOTS.map((l) => [l, 99])) as ReturnType<typeof freshJourney>['bag'], diary: { ...freshDiary(), done: PAGES.map((p) => p.id) } });
/** Um bruto quieto à frente do herói, no meio da arena. */
function duel(place: Place = MOON) {
  const f = new Fight(MOON.start, 7, place);
  f.skipTo(2);
  for (let i = 0; i < 600 && !f.foes.some((o) => o.kind === 'bruto'); i++) f.update(STEP, STILL);
  const foe = f.foes.find((o) => o.kind === 'bruto')!;
  (f as unknown as { queue: unknown[] }).queue = [];
  f.foes = [foe];
  Object.assign(foe, { state: 'anda', t: 0, rest: 1e9, x: ARENA.x, z: ARENA.z + 1.8 });
  Object.assign(f.hero, { x: ARENA.x, z: ARENA.z, heading: 0, safe: 0, act: null });
  return { f, foe };
}

describe('loja', () => {
  it('compra só com moeda e despojo bastantes, uma vez, e gasta exatamente o preço', () => {
    const j = freshJourney();
    expect(buy(j, 'ambar')).toBe(false);
    const { price, needs } = itemOf('ambar'), cloth = needs!.retalho!;
    Object.assign(j, { coins: price + 10 });
    expect(lacks(j, 'ambar')).toEqual({ coins: 0, loot: { retalho: cloth } });
    j.bag.retalho = cloth + 1;
    expect(buy(j, 'ambar')).toBe(true);
    expect([j.coins, j.bag.retalho, j.worn]).toEqual([10, 1, ['ambar']]);
    j.coins = 1e4;
    expect(buy(j, 'ambar')).toBe(false);
  });
  it('vende o que tem, nem mais nem menos', () => {
    const j = freshJourney();
    j.bag.ponta = 3;
    expect(sell(j, 'ponta', 10)).toBe(3 * LOOT.ponta.price);
    expect([j.coins, j.bag.ponta]).toEqual([3 * LOOT.ponta.price, 0]);
    expect([sell(j, 'ponta'), sell(j, 'placa', -4)]).toEqual([0, 0]);
  });
  it('veste até o limite de cada tipo; sem lugar, sai o mais antigo', () => {
    const j = rich();
    for (const i of ITEMS) expect(buy(j, i.id), i.id).toBe(true);
    for (const kind of Object.keys(SLOTS) as (keyof typeof SLOTS)[]) expect(wornOf(j, kind)).toHaveLength(SLOTS[kind]);
    expect(wornOf(j, 'anel')).toEqual(['cobre', 'sal']);
    wear(j, 'vigilia');
    expect(wornOf(j, 'anel')).toEqual(['sal', 'vigilia']);
    wear(j, 'sal');
    expect(wornOf(j, 'anel')).toEqual(['vigilia']);
  });
  it('dentro de cada tipo, o mais caro é o mais forte, e todos fazem alguma coisa', () => {
    const worth = (id: ItemId) => { const { id: _i, kind: _k, name: _n, about: _a, price: _p, needs: _d, ...g } = itemOf(id); return Object.values(g as Gift).length; };
    for (const i of ITEMS) expect(worth(i.id), i.id).toBeGreaterThan(0);
    const of = (kind: string, key: keyof Gift) => ITEMS.filter((i) => i.kind === kind).sort((a, b) => a.price - b.price).map((i) => itemOf(i.id)[key] ?? 0);
    for (const [kind, key] of [['amuleto', 'power'], ['anel', 'guard'], ['armadura', 'life']] as const) { const v = of(kind, key); expect(v).toEqual([...v].sort((a, b) => a - b)); }
  });
});

describe('igreja', () => {
  it('cada nível custa mais que o anterior, dá um ponto e para no último', () => {
    const j = freshJourney();
    expect(levelUp(j)).toBe(false);
    j.sparks = toNext(1) + toNext(2) - 1;
    expect([levelUp(j), levelUp(j), j.level, freePoints(j), j.sparks]).toEqual([true, false, 2, 1, toNext(2) - 1]);
    for (let l = 1; l < TOP_LEVEL; l++) expect(toNext(l + 1)).toBeGreaterThan(toNext(l));
    j.sparks = 1e9;
    while (levelUp(j)); // sobe até onde dá
    expect(j.level).toBe(TOP_LEVEL);
  });
  it('os pontos se gastam e voltam, sem passar do nível de cada poder', () => {
    const j = rich();
    expect(tune(j, 'condensacao', 1)).toBe(false);
    for (let i = 0; i < 6; i++) levelUp(j);
    for (let i = 1; i < TOP_SKILL; i++) expect(tune(j, 'condensacao', 1)).toBe(true);
    expect([tune(j, 'condensacao', 1), freePoints(j)]).toEqual([false, 2]);
    expect([tune(j, 'condensacao', -1), freePoints(j), tune(j, 'marca', -1)]).toEqual([true, 3, false]);
  });
});

describe('guardar', () => {
  it('volta igual ao que era', () => { const j = rich(); for (const i of ITEMS) buy(j, i.id); for (let i = 0; i < 9; i++) levelUp(j); tune(j, 'foice', 1); j.floor = 4; expect(restoreJourney(JSON.stringify(j))).toEqual(j); });
  it('um valor estragado não derruba nem dá o que não se ganhou', () => {
    for (const bad of [null, 'x', '[]', '{"level":"9"}', '{"coins":-5,"bag":null}']) expect(restoreJourney(bad)).toEqual(freshJourney());
    const j = restoreJourney(JSON.stringify({ level: 2, skills: { foice: 5, marca: 5 }, worn: ['noturna', 'dente'], owned: ['dente', 'coroa'], floor: 99, coins: 1e99 }));
    expect(j.skills).toEqual(freshJourney().skills);
    expect([j.owned, j.worn, j.floor, j.coins]).toEqual([['dente'], ['dente'], 10, 1e7]);
  });
});

describe('na luta', () => {
  it('sem nada vestido, tudo continua valendo o que valia', () => {
    const m = might(freshJourney());
    expect([m.life, m.power, m.taken, m.moon, m.thirst, m.riposte, m.magic, m.heavy, m.blade, m.links, m.window]).toEqual([HERO.life, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0]);
    for (const s of Object.keys(SPELLS) as (keyof typeof SPELLS)[]) expect([m.spell[s], m.rest[s]]).toEqual([1, 1]);
  });
  it('amuleto fere mais, anel e armadura apanham menos, e ninguém fica imune', () => {
    const j = rich(), hit = () => { const { f, foe } = duel(), before = foe.life; f.might = might(j); run(f, 0.5, { ...STILL, attack: true }); return before - foe.life; };
    const hurt = () => { const { f, foe } = duel(); f.might = might(j); f.hero.life = f.might.life; Object.assign(foe, { state: 'golpe', t: FOES.bruto.from - 0.05, heading: Math.PI }); run(f, 0.2); return f.might.life - f.hero.life; };
    expect([hit(), hurt()]).toEqual([SLASHES[0].damage, FOES.bruto.damage]);
    buy(j, 'estilhaco');
    expect(hit()).toBe(Math.round(SLASHES[0].damage * 1.38));
    for (const id of ['sal', 'vigilia', 'noturna'] as const) buy(j, id);
    expect(might(j).taken).toBeCloseTo(0.58);
    expect(hurt()).toBe(Math.round(FOES.bruto.damage * 0.58));
    j.worn = ITEMS.map((i) => i.id);
    expect(might(j).taken).toBe(LEAST_TAKEN);
  });
  it('os encaixes mudam a foice: mais uma investida, sede e contra-ataque', () => {
    const j = rich();
    buy(j, 'vendaval');
    buy(j, 'sede');
    const { f, foe } = duel();
    f.might = might(j);
    let dashes = 0;
    for (let i = 0; i < DASH.link * 60 * 6; i++) { f.update(STEP, { x: 0, z: -1, dash: true }); dashes += f.events.filter((e) => e.type === 'investida').length; if (f.hero.dash > DASH.link) break; }
    expect(dashes).toBe(DASH.links + 1);
    f.hero.life = 50;
    foe.life = 1;
    Object.assign(f.hero, { x: foe.x, z: foe.z - 1.5, heading: 0, act: null, look: null });
    // Só até ele cair: o fim da onda também cura.
    f.update(STEP, { ...STILL, attack: true });
    for (let i = 0; i < 40 && !f.events.some((e) => e.type === 'morte'); i++) f.update(STEP, STILL);
    expect(f.hero.life).toBeGreaterThanOrEqual(54);
    expect(f.events.some((e) => e.type === 'morte')).toBe(true);
  });
  it('o poder estudado na igreja fere mais e descansa menos, e o aparo abre uma janela maior', () => {
    const j = rich();
    for (let i = 0; i < 12; i++) levelUp(j);
    for (let i = 0; i < 4; i++) { tune(j, 'crescente', 1); tune(j, 'aparo', 1); }
    const m = might(j), { f } = duel();
    f.might = m;
    f.hero.moon = 100;
    f.update(STEP, { ...STILL, crescente: true });
    expect(m.spell.crescente).toBeCloseTo(1.88);
    expect(f.hero.rest.crescente).toBeCloseTo(SPELLS.crescente.rest * 0.72);
    run(f, 0.6);
    f.update(STEP, { ...STILL, parry: true });
    expect(f.hero.act).toMatchObject({ kind: 'aparo', window: PARRY.window + 0.08 });
  });
  it('quem cai deixa moeda e centelha, mais nos lugares difíceis, sem mudar a sorte da luta', () => {
    const drop = (place: Place) => { const { f, foe } = duel(place); foe.life = 1; return run(f, 0.5, { ...STILL, attack: true }).flatMap((e) => (e.type === 'caiu' ? [e.drop] : []))[0]; };
    const a = drop(MOON), b = drop({ ...MOON, tier: { life: 2, harm: 1, gain: 3 } });
    expect(a).toMatchObject({ sparks: SPOILS.bruto.sparks });
    expect(b).toMatchObject({ sparks: SPOILS.bruto.sparks * 3 });
    let kept = 0;
    for (let i = 0; i < 60; i++) { const f = new Fight(MOON.start, i); f.skipTo(2); for (let k = 0; k < 200 && !f.foes.some((o) => o.kind === 'bruto'); k++) f.update(STEP, STILL); const foe = f.foes.find((o) => o.kind === 'bruto')!; (f as unknown as { wound: (t: unknown, n: number, h: number, x: boolean, m: boolean) => void }).wound(foe, 999, 0, false, false); if (f.events.some((e) => e.type === 'caiu' && e.drop.loot === 'placa')) kept++; }
    expect(kept / 60).toBeGreaterThan(0.6);
    expect(kept / 60).toBeLessThan(0.95);
  });
});

describe('colheita', () => {
  const fell = () => { const { f, foe } = duel(MOON); foe.life = 1; run(f, 0.5, { ...STILL, attack: true }); f.foes = []; f.hero.act = null; return f; };
  it('o que cai fica no chão até a lanterna colher, e só o que está ao alcance', () => {
    const f = fell(), far = { ...f.drops[0]!, id: 77, x: f.hero.x + GATHER.reach + 1, z: f.hero.z };
    expect(f.drops).toHaveLength(1);
    f.drops.push(far);
    expect(run(f, 3).filter((e) => e.type === 'coleta')).toHaveLength(0);
    const seen = run(f, GATHER.end + 0.05, { ...STILL, gather: true }), got = seen.flatMap((e) => (e.type === 'coleta' ? e.drops : []));
    expect(seen.map((e) => e.type)).toEqual(expect.arrayContaining(['colhe', 'coleta']));
    expect(got).toHaveLength(1);
    expect(f.drops).toEqual([far]);
    expect(f.hero.act).toBeNull();
  });
  it('sem nada por perto a tecla não prende o herói, e um golpe levado desfaz a colheita', () => {
    const f = fell();
    const move = (by: number) => { f.drops = f.drops.map((d) => ({ ...d, x: d.x + by })); };
    move(30);
    run(f, 0.1, { ...STILL, gather: true });
    expect(f.hero.act).toBeNull();
    move(-30);
    run(f, 0.1, { ...STILL, gather: true });
    expect(f.hero.act?.kind).toBe('coleta');
    f.hero.safe = 0;
    (f as unknown as { strike: (n: number, a: number) => void }).strike(5, 0);
    expect(run(f, 1).some((e) => e.type === 'coleta')).toBe(false);
    expect(f.drops).toHaveLength(1);
  });
  it('mudar de lugar deixa para trás; no fim da jornada a lanterna colhe sozinha', () => {
    const f = fell(), end = fell();
    f.travel(MOON);
    expect(f.drops).toEqual([]);
    Object.assign(end, { stage: 'vitoria', since: 0 });
    expect(run(end, 2.2).some((e) => e.type === 'coleta')).toBe(true);
  });
});

describe('descanso', () => {
  const REALM_PLACES = [layPlace(BOSQUE), layPlace(VILA), layPlace(PASSO), layPlace(HAVEN_LAYOUT), MOON];
  it('em todo lugar com pouso dá para chegar nele andando, e ele não fica dentro de nada', () => {
    for (const place of REALM_PLACES) {
      expect(place.rests?.length, place.id).toBeGreaterThan(0);
      for (const r of place.rests!) {
        const to = place.safe ? keepIn(place.start, r, HERO.radius, true, place) : keepNear(r, HERO.radius, place);
        expect(Math.hypot(to.x - r.x, to.z - r.z), place.id).toBeLessThan(REST.near - 0.3);
        if (!place.safe) expect(fromCenter(r.x, r.z, place), place.id).toBeGreaterThan(place.arena.r + 1);
      }
    }
  });
  it('sentado, a vida e a lua voltam; qualquer movimento o põe de pé', () => {
    const f = new Fight(MOON.start), [r] = MOON.rests!;
    Object.assign(f.hero, { x: r!.x + 1, z: r!.z + 0.5, life: 20, moon: 0 });
    expect(f.seat).toEqual(r);
    expect(run(f, 0.1, { ...STILL, talk: true }).map((e) => e.type)).toContain('senta');
    run(f, REST.settle + 1);
    expect(f.hero.act?.kind).toBe('descanso');
    expect([f.hero.x, f.hero.z]).toEqual([r!.x, r!.z]);
    expect(f.hero.life).toBeGreaterThan(40);
    expect(f.hero.moon).toBeGreaterThan(8);
    run(f, 6);
    expect(f.hero.life).toBe(f.might.life);
    expect(run(f, 0.1, { x: 1, z: 0 }).map((e) => e.type)).toContain('levanta');
    expect(f.hero.act).toBeNull();
  });
  it('com inimigo por perto não dá para sentar, e quem está sentado se levanta', () => {
    const { f, foe } = duel(MOON), [r] = MOON.rests!;
    Object.assign(f.hero, { x: r!.x, z: r!.z });
    Object.assign(f, { stage: 'caminho' });
    expect(f.seat).toBeNull();
    f.foes = [];
    run(f, 0.5, { ...STILL, talk: true });
    expect(f.hero.act?.kind).toBe('descanso');
    f.foes = [foe];
    run(f, 0.1);
    expect(f.hero.act?.kind).not.toBe('descanso');
  });
});

describe('refúgio', () => {
  const HOME: Place = { ...MOON, id: 'refugio', start: { x: ARENA.x, z: ARENA.z, heading: 0 }, safe: true, folk: [{ id: 'ourives', x: ARENA.x + 1.5, z: ARENA.z }] };
  it('ninguém luta: golpe e magia não saem, a investida sim, e ele não passa da beira', () => {
    const f = new Fight();
    f.travel(HOME);
    f.hero.moon = 100;
    const seen = run(f, 1, { ...STILL, attack: true, hard: true, parry: true, lua: true, crescente: true });
    // Perto de alguém, o botão do golpe é o de falar; longe, não faz nada.
    expect(seen).toEqual([{ type: 'conversa', id: 'ourives' }]);
    f.hero.x -= 5;
    expect(run(f, 1, { ...STILL, attack: true, hard: true, parry: true, lua: true, crescente: true })).toEqual([]);
    expect(f.hero.moon).toBe(100);
    for (let t = 0; t < 6; t += STEP) f.update(STEP, { x: 1, z: 0, dash: true });
    expect(f.stage).toBe('refugio');
    expect(Math.hypot(f.hero.x - ARENA.x, f.hero.z - ARENA.z)).toBeLessThanOrEqual(ARENA.r);
  });
  it('fala-se só com quem está perto', () => {
    const f = new Fight();
    f.travel(HOME);
    expect(f.near).toBe('ourives');
    f.update(STEP, { ...STILL, talk: true });
    expect(f.events).toEqual([{ type: 'conversa', id: 'ourives' }]);
    f.hero.x -= 4;
    expect(f.near).toBeNull();
    f.update(STEP, { ...STILL, talk: true });
    expect(f.events).toEqual([]);
  });
});

describe('guardiões', () => {
  const at = (i: number): Place => ({ ...MOON, boss: TOWER_GUARDS[i]!, climb: true, waves: [['guerreiro']] });
  const call = (i: number): { f: Fight; b: Boss } => {
    const f = new Fight(MOON.start, 5, at(i));
    f.skipTo(1);
    for (let k = 0; k < 900 && f.stage !== 'chefe'; k++) f.update(STEP, STILL);
    return { f, b: f.boss! };
  };
  it('são dez, com nome e desenho próprios, e cada um aguenta mais que o de baixo', () => {
    expect(TOWER_GUARDS).toHaveLength(10);
    expect(new Set(TOWER_GUARDS.map((g) => g.name)).size).toBe(10);
    expect(new Set(TOWER_GUARDS.map((g) => g.element)).size).toBe(10);
    for (let i = 1; i < 10; i++) expect(TOWER_GUARDS[i]!.life).toBeGreaterThan(TOWER_GUARDS[i - 1]!.life);
  });
  it('todo desenho avisa antes de ferir, cabe na arena e sempre deixa um lugar a salvo', () => {
    const seen = new Set<string>();
    for (const [i, g] of TOWER_GUARDS.entries()) for (const [k, pattern] of g.calls.entries()) {
      if (seen.has(pattern) || pattern === 'chuva') continue;
      seen.add(pattern);
      const { f, b } = call(i);
      Object.assign(f, { calls: k });
      Object.assign(f.hero, { safe: 1e9, life: 1e9 });
      Object.assign(b, { state: 'gelo', t: 0, rains: 0, rest: 1e9, phase: 1, rainRest: 1e9 });
      const marks: { x: number; z: number; radius: number; from: number; to: number }[] = [];
      let t = 0;
      for (; t < 5; t += STEP) { f.update(STEP, STILL); if (b.state !== 'gelo') Object.assign(b, { state: 'joelhos', t: 0 }); for (const e of f.events) if (e.type === 'perigo') { expect(e.hazard.fuse).toBeGreaterThanOrEqual(0.55); marks.push({ ...e.hazard, from: t, to: t + e.hazard.fuse }); } }
      expect(marks.length, pattern).toBeGreaterThan(3);
      for (const m of marks) expect(Math.hypot(m.x - ARENA.x, m.z - ARENA.z)).toBeLessThanOrEqual(ARENA.r);
      // Em cada instante, há onde pisar a até quatro metros dele.
      for (let s = 0; s < 5; s += 0.1) {
        const now = marks.filter((m) => Math.abs(m.to - s) < 0.12);
        let safe = false;
        for (let x = -4; x <= 4 && !safe; x += 0.25) for (let z = -4; z <= 4 && !safe; z += 0.25) { const p = { x: f.hero.x + x, z: f.hero.z + z }; safe = Math.hypot(p.x - ARENA.x, p.z - ARENA.z) < ARENA.r - 0.4 && now.every((m) => Math.hypot(m.x - p.x, m.z - p.z) > m.radius + 0.3); }
        expect(safe, `${pattern} em ${s.toFixed(1)}`).toBe(true);
      }
    }
    expect(seen.size).toBe(8);
  });
  it('a corte chama gente, e todos caem com ela', () => {
    const { f, b } = call(8);
    Object.assign(f.hero, { safe: 1e9 });
    Object.assign(b, { state: 'gelo', t: 0, rest: 1e9 });
    run(f, 2.5);
    expect(f.foes).toHaveLength(3);
    b.life = 0;
    const seen = run(f, 0.1);
    expect(f.foes.every((o) => o.state === 'morto')).toBe(true);
    expect(seen.filter((e) => e.type === 'caiu')).toHaveLength(1);
  });
  it('vencido, abre a passagem para o andar de cima, com vida cheia', () => {
    const { f, b } = call(0);
    f.hero.life = 12;
    b.life = 0;
    const seen = run(f, 5);
    expect(f.stage).toBe('passagem');
    expect([f.boss, f.hero.life]).toEqual([null, HERO.life]);
    expect(seen.some((e) => e.type === 'passagem')).toBe(true);
  });
  it('quem é maior alcança mais longe', () => {
    const reach = (i: number) => { let far = 0; for (let d = 2.5; d < 8; d += 0.1) { const { f, b } = call(i); Object.assign(b, { x: ARENA.x, z: ARENA.z, heading: 0, state: 'varrida', t: 0.8, struck: false, y: 0 }); Object.assign(f.hero, { x: ARENA.x, z: ARENA.z + d, safe: 0, act: null }); const life = f.hero.life; run(f, 0.25); if (f.hero.life < life) far = d; } return far; };
    expect(reach(9)).toBeGreaterThan(reach(1) + 1.5);
  });
});

describe('frascos de luar', () => {
  it('quem começa leva alguns, e quem já jogava também ganha os dele', () => {
    expect(freshJourney().flasks).toBe(FLASK.start);
    expect(restoreJourney(JSON.stringify({ coins: 50, level: 3 })).flasks).toBe(FLASK.start);
    expect(restoreJourney(JSON.stringify({ flasks: 0 })).flasks).toBe(0);
    expect(restoreJourney(JSON.stringify({ flasks: 9999 })).flasks).toBe(FLASK.most);
  });
  it('compra só com moeda e com lugar, e nunca pela metade', () => {
    const j = freshJourney();
    expect([buyFlasks(j, 1), j.flasks]).toEqual([false, FLASK.start]);
    j.coins = FLASK.price * 50;
    expect([buyFlasks(j, 50), j.coins, j.flasks]).toEqual([true, 0, FLASK.start + 50]);
    Object.assign(j, { coins: 1e4, flasks: FLASK.most - 20 });
    expect([buyFlasks(j, 50), j.coins, j.flasks]).toEqual([false, 1e4, FLASK.most - 20]);
  });
});
