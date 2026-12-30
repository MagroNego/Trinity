import { describe, expect, it } from 'vitest';
import { closePage, PAGES, pageOf } from '../../src/game/diary';
import { freshJourney, restoreJourney } from '../../src/game/journey';
import { held, stash } from '../../src/game/life';
import { CHAT, chatter, everything, SCENES } from '../../src/game/stories';
import { MOON_SCENES, OPENING, SEALED, sealed } from '../../src/game/stories/lua';
import { TAKES } from '../../src/game/film';
import { ROOM_LAYOUTS } from '../../src/game/realms/salas';
import { LAYOUT as HAVEN } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight } from '../../src/game/rules';
import { bosqueLand, REFUGE, RESIDENTS } from '../../src/world/bosque';
import { Approach, type Beat, beside, cue, eager, mute, remember, script, seen, settle, spoken, Talk } from '../../src/game/talk';

const SMALL = script(`
  Tobias: Fecha o portão.
  > Qual?
    Tobias: Esse.
    Ele: Não tem.
  > Não.
    + teimoso
    Tobias: Então fica frio.
  ...
  Lua: Pronto.`);

describe('o roteiro', () => {
  it('lê falas, silêncios, respostas com o que vem depois, e marcas', () => {
    expect(SMALL.map((b) => Object.keys(b)[0])).toEqual(['who', 'ask', 'hush', 'who']);
    const [, ask] = SMALL as [Beat, Extract<Beat, { ask: unknown }>];
    expect(ask.ask.map((a) => [a.text, a.then.length])).toEqual([['Qual?', 2], ['Não.', 2]]);
  });
  it('fala sem dono, resposta sozinha e recuo solto são erro', () => {
    for (const bad of ['Fulano: Oi.', 'Tobias: Oi.\n> Só esta.', 'Tobias: Oi.\n    Tobias: Fundo.']) expect(() => script(bad), bad).toThrow(/roteiro/);
  });
  it('anda fala a fala; as respostas aparecem com a pergunta, e a escolhida vira fala dele', () => {
    const marks: string[] = [], t = new Talk(SMALL, (m) => marks.push(m)), said = () => [t.line?.who, t.line?.text];
    expect([said(), t.replies?.length]).toEqual([['tobias', 'Fecha o portão.'], 2]);
    t.next();
    expect(said()).toEqual(['tobias', 'Fecha o portão.']);
    t.choose(1);
    expect([said(), t.replies]).toEqual([['ele', 'Não.'], null]);
    t.next();
    expect([said(), marks]).toEqual([['tobias', 'Então fica frio.'], ['teimoso']]);
    t.next();
    expect([said(), t.pause > 0]).toEqual([['lua', 'Pronto.'], true]);
    t.next();
    expect(t.over).toBe(true);
  });
  it('pergunta respondida some, as outras voltam, e só uma resposta tira dali', () => {
    const t = new Talk(script('Tobias: Fala.\n? Quem é você?\n  Tobias: O porteiro.\n? E a torre?\n  Tobias: É alta.\n> Nada.\n  Tobias: Então tchau.')), replies = () => t.replies?.map((r) => r.text);
    expect(replies()).toEqual(['Quem é você?', 'E a torre?', 'Nada.']);
    t.choose(1);
    expect(replies()).toBeUndefined();
    t.next();
    expect([t.line?.text, replies()]).toEqual(['É alta.', ['Quem é você?', 'Nada.']]);
    t.choose(0);
    t.next();
    expect([t.line?.text, replies()]).toEqual(['O porteiro.', ['Nada.']]);
    t.choose(0);
    t.next();
    expect(t.line?.text).toBe('Então tchau.');
    t.next();
    expect(t.over).toBe(true);
    expect(() => script('Tobias: Oi.\n? Um?\n? Dois?')).toThrow(/nenhuma saída/);
  });
  it('cortar para antes de uma escolha que fica guardada: essa é ele quem faz', () => { const marks: string[] = [], t = new Talk(script('Lua: E agora? | And now?\n> Fica.\n  + um\n> Vem.\n  + dois\nLua: Está bem. | All right.'), (m) => marks.push(m)); t.skip(); expect([t.over, t.replies?.length, marks]).toEqual([false, 2, []]); t.choose(1); t.skip(); expect([t.over, marks]).toEqual([true, ['dois']]); });
  it('cortar uma cena vale como a ouvir até o fim', () => { const marks: string[] = [], t = new Talk(script('Tobias: Oi.\n+ um\nTobias: Tchau.\n+ dois'), (m) => marks.push(m)); t.skip(); expect([t.over, marks]).toEqual([true, ['um', 'dois']]); });
});

describe('as cenas do jogo', () => {
  const every = everything();
  it('todo pedido tem cena de pedir e de entregar, de quem o pede, e nenhum nome se repete', () => {
    expect(mute(SCENES)).toEqual([]);
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length);
    for (const s of SCENES) if (s.opens ?? s.closes) expect(pageOf((s.opens ?? s.closes)!)!.by, s.id).toBe(s.who);
  });
  it('cada fala cabe na caixa, e se escreve como as outras', () => {
    for (const [id, beats] of every) for (const { text } of spoken(beats)) { expect(text.length, `${id}: ${text}`).toBeLessThanOrEqual(140); expect(text, id).toMatch(/[.?!]$/); expect(text, id).not.toMatch(/[—–…]|  | $/); }
  });
  it('nunca há mais de quatro respostas à vista, e cada uma cabe numa linha', () => {
    const dig = (id: string, beats: readonly Beat[]): void => { for (const b of beats) if ('ask' in b) { expect(b.ask.length, `${id}: ${b.ask[0]!.text}`).toBeLessThanOrEqual(4); for (const a of b.ask) { expect(a.text.length, `${id}: ${a.text}`).toBeLessThanOrEqual(64); dig(id, a.then); } } };
    for (const [id, beats] of every) dig(id, beats);
  });
  it('quem atende abre a conversa à toa, e ela não acaba', () => { const j = freshJourney(); for (const who of Object.keys(CHAT) as (keyof typeof CHAT)[]) for (let n = 0; n < 9; n++) { const [b] = chatter(j, who, n); expect(b && 'who' in b && b.who, who).toBe(who); } });

  /** Uma jornada inteira: fala com todos até ninguém ter novidade, cumpre tudo o que pediram, colhe o dom seguinte, e de novo. */
  it('numa jornada inteira toda cena acontece uma vez, e nenhuma entrega vem antes do pedido', () => {
    const j = Object.assign(freshJourney(), { level: 30 }), heard: string[] = [], people = [...new Set(SCENES.map((s) => s.who))];
    j.diary.done.push('sino');
    const round = () => { for (let moved = true; moved;) { moved = false; for (const who of people) for (let s = cue(j, who, SCENES); s; s = cue(j, who, SCENES)) { heard.push(s.id); settle(j, s); moved = true; expect(heard.length).toBeLessThan(SCENES.length * 2); } for (const id of [...j.diary.open]) { const { goal: g } = pageOf(id)!; if ('bring' in g) stash(j, g.bring, Math.max(0, g.n - held(j, g.bring))); else if ('fell' in g && j.diary.tally[id] !== g.n) { j.diary.tally[id] = g.n; moved = true; } else if ('quiet' in g && !j.found.includes(`arena:${g.quiet}`)) { j.found.push(`arena:${g.quiet}`); moved = true; } } } };
    round();
    for (const [gift, page] of [['bosque', 'outono'], ['chuva', 'chuva'], ['neve', 'calor']] as const) { j.gifts.push(gift); j.diary.done.push(page); round(); }
    // A verdade da lanterna é cena do fio principal: quem já a ouviu tem mais uma conversa na cidade.
    j.heard.push('cena:lua:chama');
    round();
    expect(heard.slice().sort()).toEqual(SCENES.map((s) => s.id).sort());
    for (const p of PAGES) if (p.by !== 'lua') expect(heard.indexOf(`${p.id}:pede`), p.id).toBeLessThan(heard.indexOf(`${p.id}:recebe`));
    for (const who of people) expect(eager(j, who, SCENES)).toBe(false);
  });
  it('quem chega com a encomenda a entrega antes de ouvir outro pedido; e o que se ouviu fica guardado', () => {
    const j = freshJourney();
    j.diary.done.push('sino');
    expect(cue(j, 'firmina', SCENES)!.id).toBe('firmina');
    remember(j, 'firmina');
    const ask = cue(j, 'firmina', SCENES)!;
    expect([ask.id, settle(j, ask)]).toEqual(['galhada:pede', { page: 'galhada', how: 'abre' }]);
    j.bag.galhada = 9;
    expect(cue(j, 'firmina', SCENES)!.id).toBe('galhada:recebe');
    expect(settle(j, cue(j, 'firmina', SCENES)!)).toEqual({ page: 'galhada', how: 'fecha' });
    expect([j.bag.galhada, closePage(j, 'galhada')]).toEqual([1, null]);
    const back = restoreJourney(JSON.stringify(j));
    expect(seen(back, 'firmina')).toBe(true);
  });
});

describe('o fio principal', () => {
  const fits = (j: ReturnType<typeof freshJourney>, id: keyof typeof MOON_SCENES) => { const { when } = MOON_SCENES[id] as { when?: (j: unknown) => boolean }; return when?.(j) ?? true; };
  it('a verdade se pergunta depois de Mirela e Celeste; quem chega ao calor, ou vence Berta, sem ter perguntado também a ouve', () => {
    const j = freshJourney();
    j.diary.done.push('sino');
    for (const id of ['mirela', 'celeste']) remember(j, id);
    expect(fits(j, 'lua:chama')).toBe(false);
    j.gifts.push('bosque', 'chuva');
    expect(cue(j, 'celeste', SCENES)?.id).not.toBe('celeste:segredo');
    remember(j, 'mirela:promessa');
    expect(cue(j, 'celeste', SCENES)?.id).toBe('celeste:segredo');
    remember(j, 'celeste:segredo');
    expect(fits(j, 'lua:chama')).toBe(true);
    expect([fits({ ...freshJourney(), gifts: ['neve'] }, 'lua:chama'), fits({ ...freshJourney(), heard: ['cena:lua:berta-antes'] }, 'lua:chama')]).toEqual([true, true]);
  });
  it('a luta com Berta tem uma cena só, conforme ele já saiba ou não', () => { const no = freshJourney(), yes = { ...freshJourney(), heard: ['cena:lua:chama'] }; expect([fits(no, 'lua:berta-antes'), fits(no, 'lua:berta'), fits(yes, 'lua:berta-antes'), fits(yes, 'lua:berta')]).toEqual([true, false, false, true]); });
  it('no alto da torre a passagem só se atravessa enquanto está aberta; selada, ela não chama de novo', () => {
    const j = freshJourney();
    expect([sealed(j), fits(j, 'lua:topo')]).toEqual([false, true]);
    j.found.push('passagem-selada');
    expect([sealed(j), fits(j, 'lua:topo')]).toEqual([true, false]);
  });
  it('quem conta o que apagou o farol diz as três coisas: a luz que protegia, a ganância e a explosão', () => {
    const said = [...spoken(MOON_SCENES['lua:chama'].beats)].map((b) => b.text).join(' ');
    for (const word of ['farol', 'obscuros', 'ganância', 'explodiu', 'trinta anos']) expect(said.toLowerCase(), word).toContain(word);
    // E o cientista diz quem é antes de lutar.
    expect([...spoken(MOON_SCENES['lua:lazaro'].beats)].filter((b) => b.who === 'lazaro').map((b) => b.text).join(' ')).toMatch(/Lázaro.*cientista.*peito/);
  });
  it('toda vista da abertura e do fim tem a sua tomada, e só a Lua conta', () => { for (const s of [...OPENING, ...SEALED]) { expect(TAKES[s.at], s.at).toBeDefined(); for (const b of spoken(s.beats)) expect(b.who).toBe('lua'); } });
  it('a abertura não passa de um minuto e meio, lida em voz alta', () => { expect(OPENING.flatMap((s) => [...spoken(s.beats)]).reduce((n, b) => n + b.voice!.replace(/\[[^\]]*\]/g, '').length, 0) / 15).toBeLessThan(90); });
});

describe('o lugar de quem conversa', () => {
  const HALF = Math.SQRT1_2, ground = (x: number, y: number) => ({ x: (x - y) * HALF, z: (-x - y) * HALF });
  it('de onde quer que ele venha, fica ao lado da pessoa e não a atravessa', () => {
    const who = { x: 10, z: 10 };
    for (let a = 0; a < 6.28; a += 0.2) for (const far of [0.8, 1.4, 2.2]) {
      const hero = { x: 10 + Math.cos(a) * far, z: 10 + Math.sin(a) * far }, at = beside(who, hero, ground, (p) => p), long = Math.hypot(at.x - hero.x, at.z - hero.z);
      const dx = at.x - who.x, dz = at.z - who.z, up = ground(0, 1), right = ground(1, 0);
      expect(Math.hypot(dx, dz)).toBeGreaterThan(0.85);
      // Nunca entre a pessoa e a câmera: a cena tem de mostrar os dois.
      expect(dx * up.x + dz * up.z < 0 && Math.abs(dx * right.x + dz * right.z) < 0.75).toBe(false);
      for (let k = 0; k <= 1; k += 0.05) expect(Math.hypot(hero.x + (at.x - hero.x) * k - who.x, hero.z + (at.z - hero.z) * k - who.z), `${a} ${far}`).toBeGreaterThan(Math.min(far, 0.84) - 0.06);
      expect(long).toBeLessThan(3.6);
    }
  });
  it('não escolhe um lugar tapado', () => { const at = beside({ x: 0, z: 0 }, { x: 0.9, z: 0.9 }, ground, (p) => (p.x < 0.2 ? { x: 0.9, z: 0.4 } : p)); expect(at.x).toBeGreaterThan(0.2); });
});

describe('os passos até a pessoa', () => {
  const HALF = Math.SQRT1_2, ground = (x: number, y: number) => ({ x: (x - y) * HALF, z: (-x - y) * HALF }), near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const church = layPlace(ROOM_LAYOUTS.capela), land = layPlace(HAVEN), outside = () => new Fight(land.start, 5, land), everyone: [string, () => Fight, { x: number; z: number }][] = [
    ['celeste', () => { const f = outside(); f.visit(church, land.doors!.find((d) => d.to === 'capela')!); return f; }, church.folk!.find((p) => p.id === 'celeste')!],
    ...Object.entries(RESIDENTS).map(([id, [u, v]]) => [id, outside, bosqueLand.at(REFUGE.at[0] + u, REFUGE.at[1] + v)] as [string, () => Fight, { x: number; z: number }]),
  ];
  // O que o jogador viu: ele rodava sobre si mesmo antes de falar. Virar para o caminho e depois para a pessoa dá uma volta, no pior caso.
  it.each(everyone)('%s: de qualquer lado, ele chega, olha para a pessoa e não fica rodando', (_id, begin, who) => {
    for (let a = 0; a < 6.28; a += 0.35) for (const far of [0.75, 1.3, 2]) for (const look of [0, 2, 4]) {
      const f = begin(), h = f.hero, from = f.fitting({ x: who.x + Math.sin(a) * far, z: who.z + Math.cos(a) * far });
      Object.assign(h, from, { heading: look, act: null, speed: 0 });
      const way = new Approach(who, beside(who, h, ground, (p) => f.fitting(p)));
      let turned = 0, t = 0, was = h.heading;
      for (; t < 4; t += 1 / 60) { const go = way.step(h, 1 / 60, 9); if (!go) break; f.update(1 / 60, { ...go }); turned += Math.abs(near(h.heading - was)); was = h.heading; }
      const say = `ângulo ${a.toFixed(2)}, a ${far} m, olhando ${look}: ${t.toFixed(2)} s, ${(turned / 6.283).toFixed(2)} voltas`;
      expect(t, say).toBeLessThan(2.3);
      expect(turned, say).toBeLessThan(6.6);
      expect(Math.abs(near(Math.atan2(who.x - h.x, who.z - h.z) - h.heading)), say).toBeLessThan(0.36);
    }
  });
  it('quem já está ao lado não dá um passo', () => { const who = { x: 0, z: 0 }, d = ground(1.4, 0.2), hero = { x: d.x, z: d.z }; expect(beside(who, hero, ground, (p) => p)).toBe(hero); });
});
