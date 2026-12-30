/** A Torre de Babel, o refúgio e as telas de troca: o que dá para conferir sem tela. */
import { describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { homeOf } from '../../src/game/diary';
import { FOLK, type NeighborId } from '../../src/game/folk';
import { RAW, SPRIGS } from '../../src/game/life';
import { SHOP_GOODS as GOODS, PANTRY } from '../../src/game/pantry';
import { FLASK } from '../../src/game/skills';
import { BODY, choices, equip, freshJourney, type Item, type ItemId, itemOf, ITEMS, might, SKILLS, TOP_SKILL } from '../../src/game/journey';
import { fromCenter, offPath } from '../../src/game/place';
import { cardOf, REALMS } from '../../src/game/realms';
import { layPlace } from '../../src/game/realms/common';
import { LAYOUT as HAVEN } from '../../src/game/realms/bosque';
import { arrival, bosqueLand } from '../../src/world/bosque';
import { CITY_FOLK } from '../../src/world/cidade';
import { AMPARO_FOLK } from '../../src/world/amparo';
import { CROWFOLK } from '../../src/game/realms/crowford';
import { Router } from '../../src/world/route';
import { ROOM_LAYOUTS } from '../../src/game/realms/salas';
import { dressing, floorLayout } from '../../src/game/realms/torre';
import { Fight, type Orders } from '../../src/game/rules';
import { FLOORS, floorOf } from '../../src/game/tower';
import { bodyRows, churchRows, type Desk, sellRows, shopRows, towerRows } from '../../src/game/ui/trade';
import { LOOKS } from '../../src/game/ui/paint';
import { FOLK_IDS } from '../../src/models/folk';
import { FLOOR_R, TOWER_MATERIALS } from '../../src/models/tower';

/** O que alguém daquele nível já teria vestido e aprendido. */
const GEAR = (level: number): readonly ItemId[] => (level < 10 ? ['ambar', 'cobre', 'sal', 'lamelar', 'eco', 'sede'] : level < 18 ? ['galho', 'orvalho', 'vigilia', 'noturna', 'mare', 'galope'] : ['lasca', 'orvalho', 'vigilia', 'inverno', 'cantiga', 'galope']), TRAINS = ['foice', 'encalco', 'colheita', 'condensacao', 'preamar', 'chute', 'aparo'] as const;
const STEP = 1 / 60, NUMBERS = FLOORS.map((_, i) => i + 1), places = NUMBERS.map((n) => layPlace(floorLayout(n)));
const desk = (): Desk & { done: () => void; said: string[] } => { const said: string[] = []; return { journey: freshJourney(), said, done: () => { said.push('feito'); }, deny: () => { said.push('nega'); } }; };
const about = (r: { about: string | (() => string) }) => (typeof r.about === 'string' ? r.about : r.about());

describe('torre', () => {
  it('são dez andares, cada um com seu chefe, e a escada continua em todos menos no último', () => {
    expect(places).toHaveLength(10);
    expect(new Set(places.map((p) => p.boss!.id)).size).toBe(10);
    expect(places.map((p) => !!p.climb)).toEqual([...Array(9).fill(true), false]);
    expect(floorOf('andar10')).toBe(10);
    expect(floorOf('bosque')).toBe(0);
  });
  it('fica mais dura a cada andar, e o prêmio cresce junto', () => {
    for (let i = 1; i < 10; i++) for (const k of ['life', 'harm', 'gain'] as const) expect(places[i]!.tier![k], `${k} no andar ${i + 1}`).toBeGreaterThan(places[i - 1]!.tier![k]);
    for (const p of places) { expect(p.waves.length).toBeGreaterThanOrEqual(2); for (const w of p.waves) expect(w.length).toBeLessThanOrEqual(9); }
  });
  it('nenhum andar encosta no outro, e a ponte leva até a arena', () => {
    for (const [i, a] of places.entries()) {
      for (const b of places.slice(i + 1)) expect(Math.hypot(a.arena.x - b.arena.x, a.arena.z - b.arena.z)).toBeGreaterThan(130);
      expect(offPath(a.start.x, a.start.z, a)).toBeLessThanOrEqual(0);
      expect(fromCenter(a.throne.x, a.throne.z, a)).toBeLessThan(FLOOR_R);
    }
  });
  it('veste só os materiais da torre, com os caracteres deles, e cada andar com cores próprias', () => {
    const floors = NUMBERS.map((n) => dressing(n)), names = Object.keys(TOWER_MATERIALS);
    for (const f of floors) {
      expect(Object.keys(f)).toEqual(names);
      for (const [name, def] of Object.entries(f)) { expect(def.glyphs).toBe(TOWER_MATERIALS[name as keyof typeof TOWER_MATERIALS].glyphs); expect(def.pattern?.kind).toBe((TOWER_MATERIALS[name as keyof typeof TOWER_MATERIALS] as { pattern?: { kind: string } }).pattern?.kind); }
    }
    expect(new Set(floors.map((f) => f['andar-parede'].color)).size).toBe(10);
  });
  it('barra e contraste são só de contorno: nenhum material da torre os usa', () => {
    for (const [name, def] of Object.entries(TOWER_MATERIALS)) expect(def.glyphs, name).not.toMatch(/[/\\|()-]/);
  });
  it.each(['nove', 'antigo'] as const)('dá para subir inteira no nível de cada andar, com os golpes de %s', (kit) => {
    const j = freshJourney();
    for (const [i, place] of places.entries()) {
      // Quem sobe tem o nível do andar, e o que se veste nele. Os golpes de antes não aprendem nada das nove skills.
      j.level = FLOORS[i]!.level;
      Object.assign(j, { owned: [...GEAR(j.level)], worn: [...GEAR(j.level)] });
      if (kit === 'nove') for (let k = 0; k < j.level - 1; k++) j.skills[TRAINS[k % TRAINS.length]!] = Math.min(5, j.skills[TRAINS[k % TRAINS.length]!] + (k < TRAINS.length * 4 ? 1 : 0));
      // As ondas são duras de propósito: vale tentar de novo, como quem joga.
      let stage = 'derrota';
      for (let tries = 0; tries < 5 && stage === 'derrota'; tries++) {
        const f = new Fight(place.start, 41 + i + 100 * tries, place), bot = createBot();
        f.kit = kit;
        f.might = might(j);
        f.hero.life = f.might.life;
        for (let t = 0; t < 420 && !['vencido', 'vitoria', 'derrota'].includes(f.stage); t += STEP) f.update(STEP, bot(f));
        stage = f.stage;
      }
      expect(stage, `andar ${i + 1}`).toBe(i < 9 ? 'vencido' : 'vitoria');
    }
  });
  it('vencido o andar, a escada abre e quem passa por ela atravessa', () => {
    const place = places[0]!, f = new Fight(place.start, 3, place), seen: string[] = [];
    f.skipTo(place.waves.length);
    for (let i = 0; i < 1200 && f.stage !== 'chefe'; i++) f.update(STEP, { x: 0, z: 0 });
    f.boss!.life = 0;
    for (let i = 0; i < 1800 && f.stage !== 'travessia'; i++) {
      const h = f.hero, dx = place.throne.x - h.x, dz = place.throne.z - h.z, d = Math.hypot(dx, dz) || 1;
      f.update(STEP, f.stage === 'passagem' ? { x: dx / d, z: dz / d } : { x: 0, z: 0 });
      if (seen.at(-1) !== f.stage) seen.push(f.stage);
    }
    expect(seen).toEqual(['vencido', 'passagem', 'travessia']);
  });
});

describe('refúgio', () => {
  const land = layPlace(HAVEN), haven = land.havens![0]!, town = new Set<string>(Object.keys(CITY_FOLK)), vale = new Set<string>(Object.keys(AMPARO_FOLK)), snow = new Set<string>(CROWFOLK.map(([id]) => id)), away = (id: string) => town.has(id) || vale.has(id) || snow.has(id), mine = (id: string) => (FOLK_IDS as readonly string[]).includes(id) && !away(id), place = { ...land, folk: land.folk!.filter((p) => mine(p.id)), start: { ...arrival('refugio') } };
  it('todos os moradores estão lá, ao alcance, e nenhum perto demais do outro', () => {
    // A Irmã Celeste atende dentro da igreja; os outros, na praça.
    const folk = place.folk!, inside = ROOM_LAYOUTS.capela.folk!.map(([id]) => id);
    expect([...folk.map((p) => p.id), ...inside].sort()).toEqual(FOLK_IDS.filter((id) => !away(id)).sort());
    for (const [i, p] of folk.entries()) {
      expect(Math.hypot(p.x - haven.x, p.z - haven.z), p.id).toBeLessThan(haven.r);
      for (const q of folk.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.id} e ${q.id}`).toBeGreaterThan(2.4);
    }
  });
  it('dá para andar até cada um e falar; ninguém ataca', () => {
    for (const who of place.folk!) {
      const f = new Fight(place.start, 1, place), route = new Router(bosqueLand).find(place.start, who);
      for (const p of route) for (let i = 0; i < 240 && f.near !== who.id && Math.hypot(p.x - f.hero.x, p.z - f.hero.z) > 0.5; i++) { const h = f.hero, d = Math.hypot(p.x - h.x, p.z - h.z); f.update(STEP, { x: (p.x - h.x) / d, z: (p.z - h.z) / d }); }
      f.update(STEP, { x: 0, z: 0, talk: true } as Orders);
      expect(f.events.filter((e) => e.type === 'conversa'), who.id).toEqual([{ type: 'conversa', id: who.id }]);
      expect(f.foes).toHaveLength(0);
      expect(f.hero.life).toBe(f.might.life);
    }
  });
  it.each([['na cidade', 'cidade', 1], ['no Amparo', 'amparo', 2], ['em Crowford', 'crowford', 3]] as const)('%s é igual: cada um no seu lugar, dentro de onde ninguém luta, e dá para andar até ele e falar', (_where, region, n) => {
    // A Inês mora fora do vilarejo, no alto da beira: escolheu a vista. O resto fica dentro dele.
    // A Brita também: fica perto da montanha, do lado de fora do portão que fecharam na cara dela.
    const who = region === 'cidade' ? town : region === 'amparo' ? vale : snow, folk = land.folk!.filter((p) => who.has(p.id)), safe = land.havens![n]!, there = { ...land, folk, start: arrival(region) };
    expect(folk).toHaveLength(who.size);
    for (const [i, who] of folk.entries()) {
      if (who.id !== 'brita') expect(Math.hypot(who.x - safe.x, who.z - safe.z), who.id).toBeLessThan(safe.r - 4);
      for (const q of folk.slice(i + 1)) expect(Math.hypot(who.x - q.x, who.z - q.z), `${who.id} e ${q.id}`).toBeGreaterThan(2.4);
      const f = new Fight(there.start, 1, there), route = new Router(bosqueLand).find(there.start, who);
      for (const p of route) for (let k = 0; k < 480 && f.near !== who.id && Math.hypot(p.x - f.hero.x, p.z - f.hero.z) > 0.5; k++) { const h = f.hero, d = Math.hypot(p.x - h.x, p.z - h.z); f.update(STEP, { x: (p.x - h.x) / d, z: (p.z - h.z) / d }); }
      f.update(STEP, { x: 0, z: 0, talk: true } as Orders);
      expect(f.events.filter((e) => e.type === 'conversa'), who.id).toEqual([{ type: 'conversa', id: who.id }]);
      // De onde ela está dá para ver os anões; nenhum acorda por causa de uma conversa.
      expect(who.id === 'brita' ? f.foes.filter((o) => o.state !== 'vigia' && o.state !== 'nasce') : f.foes).toHaveLength(0);
    }
  });
  it('tudo o que existe para comprar tem quem venda, uma vez só em cada cidade', () => {
    for (const town of ['refugio', 'cidade', 'crowford'] as const) {
      const sold = (Object.keys(FOLK) as NeighborId[]).filter((who) => homeOf(who) === town).flatMap((who) => FOLK[who].sells ?? []);
      expect([...sold].sort(), town).toEqual([...new Set(ITEMS.filter((i: Item) => i.city === ({ refugio: undefined, cidade: true, crowford: 'crowford' } as const)[town]).map((i) => i.kind))].sort());
    }
    for (const n of Object.values(FOLK)) expect(n.says.length).toBeGreaterThan(0);
  });
});

describe('telas de troca', () => {
  it('sem moeda, a compra nega e diz o que falta; com moeda, compra e já veste', () => {
    const d = desk(), rows = () => shopRows(d, 'mirela', () => {}), first = rows()[0]!;
    first.go!();
    expect(d.said).toEqual(['nega']);
    expect(about(first)).toContain(`Falta: ${itemOf('dente').price} moedas`);
    d.journey.coins = itemOf('dente').price;
    rows()[0]!.go!();
    expect([d.journey.coins, d.journey.worn, d.said]).toEqual([0, ['dente'], ['nega', 'feito']]);
    rows()[0]!.go!();
    expect(d.journey.worn).toEqual([]);
  });
  it('cada loja mostra só o que é dela', () => {
    for (const who of ['mirela', 'bastiao', 'noa', 'firmina', 'isaura', 'dalva', 'benta', 'ciro', 'odete'] as const) {
      const from = homeOf(who) === 'cidade' ? true : homeOf(who) === 'crowford' ? 'crowford' : undefined, city = !!from;
      const names = shopRows(desk(), who, () => {}).slice(0, -1).map((r) => r.name);
      // Só Firmina tem o que se bebe e se come, e os frascos vêm primeiro, numa linha só.
      const flasks = FOLK[who].pantry ? ['Frascos de luar', ...GOODS.filter((g) => !!PANTRY[g].city === city || g === 'seiva').map((g) => PANTRY[g].name)] : [];
      expect(flasks.length > 0).toBe(['firmina', 'benta', 'odete'].includes(who));
      // No Refúgio, o Bastião vende também as primeiras ferramentas, antes das armaduras, e a Firmina, as mudas, depois do resto.
      const tools = who === 'bastiao' ? ['Machado de ferro', 'Foicinha de ferro', 'Picareta de ferro', 'Enxada de ferro'] : [], sprigs = who === 'firmina' ? SPRIGS.map((r) => `Muda de ${RAW[r].name.toLowerCase()}`) : [];
      expect(names).toEqual([...tools, ...flasks, ...sprigs, ...ITEMS.filter((i: Item) => (FOLK[who].sells as readonly string[]).includes(i.kind) && !i.found && i.city === from).map((i) => i.name)]);
      expect(names.length).toBeGreaterThan(2);
    }
  });
  it('os frascos: os lados escolhem quantos, o preço acompanha, e "todos" é o que a bolsa paga', () => {
    const d = desk(), row = shopRows(d, 'firmina', () => {})[0]!, had = d.journey.flasks;
    d.journey.coins = 70 * FLASK.price + 1;
    expect(row.value!()).toContain(String(10 * FLASK.price));
    row.turn!(1);
    row.go!();
    expect([d.journey.flasks, d.journey.coins]).toEqual([had + 50, 20 * FLASK.price + 1]);
    row.turn!(1); // cem: não dá
    expect((row.about as () => string)()).toContain(`Falta: ${80 * FLASK.price - 1} moedas`);
    row.turn!(1); row.turn!(1); // duzentos, e todos
    expect(row.value!()).toContain('todos: 20');
    row.go!();
    expect([d.journey.flasks, d.journey.coins]).toEqual([had + 70, 1]);
    expect(row.off!()).toBe(true);
    row.turn!(1); // dá a volta
    expect(row.value!()).toContain('10');
  });
  it('vender tudo esvazia a bolsa pelo preço anunciado', () => {
    const d = desk();
    Object.assign(d.journey.bag, { retalho: 3, placa: 2 });
    sellRows(d).at(-1)!.go!();
    expect([d.journey.coins, d.journey.bag.retalho, d.journey.bag.placa]).toEqual([3 * 6 + 2 * 22, 0, 0]);
    sellRows(d).at(-1)!.go!();
    expect(d.said).toEqual(['feito', 'nega']);
  });
  it('a igreja sobe o nível com centelhas e reparte os pontos para os dois lados', () => {
    const d = desk(), rows = churchRows(d);
    expect(rows).toHaveLength(1 + SKILLS.length);
    rows[1]!.turn!(1);
    expect(d.said).toEqual(['nega']);
    d.journey.sparks = 1e6;
    for (let i = 0; i < 6; i++) rows[0]!.go!();
    expect(d.journey.level).toBe(7);
    for (let i = 0; i < 9; i++) rows[1]!.turn!(1);
    expect(d.journey.skills.foice).toBe(TOP_SKILL);
    rows[1]!.turn!(-1);
    expect(d.journey.skills.foice).toBe(TOP_SKILL - 1);
  });
  it('no equipamento, cada lugar troca entre o que é dele, sem repetir o mesmo anel, e diz o que a troca muda', () => {
    const d = desk(), rows = bodyRows(d), j = d.journey;
    expect(rows).toHaveLength(BODY.length);
    rows[0]!.go!();
    expect([d.said.length, j.worn]).toEqual([1, []]); // nada para usar: só um tranco
    j.owned.push('dente', 'ambar', 'cobre', 'sal');
    rows[0]!.turn!(1);
    expect(j.worn).toEqual(['dente']);
    expect((rows[0]!.about as () => string)()).toContain('Âmbar do outono: dano 1,10x para 1,22x');
    rows[2]!.turn!(1);
    expect(choices(j, 'anel', 1)).toEqual([null, 'sal']);
    rows[3]!.turn!(1);
    expect(j.worn).toEqual(['dente', 'cobre', 'sal']);
    expect(might(j).taken).toBeCloseTo(1 - 0.19);
    rows[0]!.turn!(-1);
    expect(j.worn).not.toContain('dente');
    equip(j, 'anel', 0, null);
    expect(j.worn).toEqual(['sal']);
    equip(j, 'armadura', 0, 'noturna'); // não é dele
    expect(j.worn).toEqual(['sal']);
  });
  it('a torre só abre até onde ele chegou', () => {
    const d = desk(), went: number[] = [];
    d.journey.floor = 3;
    const rows = towerRows(d, (n) => went.push(n));
    expect(rows).toHaveLength(10);
    for (const r of rows) r.go!();
    expect(went).toEqual([3, 2, 1]);
    expect(d.said).toHaveLength(7);
  });
  it('todo lugar tem cartão de entrada e cores para a interface', () => {
    for (const id of [...REALMS.map((r) => r.id), 'refugio' as const, ...FLOORS.map((f) => f.id)]) { const c = cardOf(id); expect(c.name.length, id).toBeGreaterThan(3); expect(c.line.length, id).toBeGreaterThan(3); expect(LOOKS[id], id).toBeDefined(); }
  });
});
