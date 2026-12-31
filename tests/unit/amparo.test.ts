/** O Amparo: a história anda até o fim sem buraco, e o toco só existe enquanto alguém pede por ele. */
import { describe, expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { felled, meet, pageOf, ready, untold } from '../../src/game/diary';
import { STUMP_CALL } from '../../src/game/foes';
import { freshJourney, type ItemId, might, restoreJourney, type Skill } from '../../src/game/journey';
import { held, stash, unread } from '../../src/game/life';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, FOES, HERO, type Orders } from '../../src/game/rules';
import { chatter, SCENES } from '../../src/game/stories';
import { AMPARO_SCENES } from '../../src/game/stories/amparo';
import { cue, settle, spoken } from '../../src/game/talk';
import { FELLING } from '../../src/world/amparo';
import { bosqueLand as land } from '../../src/world/bosque';

const STEP = 1 / 60, place = layPlace(LAYOUT), post = land.rounds.find((r) => r.id === 'toco')!.packs[0]!;

describe('a história do Amparo', () => {
  it('anda da fita do Quim até o portão aberto, e cada um muda depois', () => {
    const j = Object.assign(freshJourney(), { level: 30 }), talk = (who: Parameters<typeof cue>[1]) => { const s = cue(j, who, SCENES); if (s) settle(j, s); return s?.id; };
    j.diary.done.push('sino', 'lampioes', 'caldeira');
    for (const who of ['quim', 'zulmira', 'caetano', 'dalva'] as const) talk(who);
    // Às vezes a pessoa tem outra coisa para dizer antes: fala-se com ela até chegar no que se quer.
    const until = (who: Parameters<typeof cue>[1], id: string) => { for (let i = 0; i < 12; i++) if (talk(who) === id) return true; return false; };
    expect(until('quim', 'fita:pede')).toBe(true);
    expect(until('ines', 'ines:fita')).toBe(true);
    expect(until('quim', 'fita:recebe')).toBe(true);
    expect(until('dita', 'leitura:pede')).toBe(true);
    expect(until('zulmira', 'zulmira:jornais')).toBe(true);
    expect(until('dita', 'leitura:recebe')).toBe(true);
    // Primeiro ele ajuda e aprende; só depois vai atrás da árvore.
    expect(until('vera', 'balsamo:pede')).toBe(true);
    stash(j, 'salvia', 10);
    expect([unread(j.life, 'balsamo'), until('vera', 'balsamo:recebe'), unread(j.life, 'balsamo'), j.pantry.balsamo, held(j, 'salvia')]).toEqual(['a Vera ensina', true, null, 2, 0]);
    expect(until('vera', 'lascas:pede')).toBe(false);
    expect(until('anselmo', 'licenca:pede')).toBe(true);
    stash(j, 'salgueiro', 10);
    expect(until('anselmo', 'licenca:recebe')).toBe(true);
    expect(until('dita', 'canteiro:pede')).toBe(true);
    stash(j, 'hortela', 8);
    expect(until('dita', 'canteiro:recebe')).toBe(true);
    expect(until('vera', 'lascas:pede')).toBe(true);
    j.bag.farpa = 6;
    expect(until('vera', 'lascas:recebe')).toBe(true);
    expect(until('anselmo', 'toco:pede')).toBe(true);
    felled(j, 'toco', 'toco');
    expect(ready(j, pageOf('toco')!)).toBe(true);
    expect(until('anselmo', 'toco:recebe')).toBe(true);
    expect(until('vera', 'portao:pede')).toBe(true);
    expect(until('caetano', 'caetano:cartas')).toBe(true);
    expect(until('vera', 'portao:recebe')).toBe(true);
    for (const [who, id] of [['dita', 'dita:flor'], ['horacio', 'horacio:danca'], ['ines', 'ines:quim'], ['vera', 'vera:folha'], ['zulmira', 'zulmira:nomes']] as const) expect(until(who, id), id).toBe(true);
    // Quem não volta ganha uma página, e só depois disso a Vera decide a vida dela.
    expect(j.heard).not.toContain('cena:vera:cadeira');
    expect(until('anselmo', 'registro:pede')).toBe(true);
    expect(until('quim', 'quim:janela')).toBe(false);
    expect(until('zulmira', 'zulmira:registro')).toBe(true);
    expect(until('quim', 'quim:janela')).toBe(true);
    expect(until('anselmo', 'registro:recebe')).toBe(true);
    expect(until('vera', 'vera:cadeira')).toBe(true);
    expect(until('dita', 'dita:janela')).toBe(true);
    expect(meet(j, 'anselmo')).toEqual([]);
  });
  it('o Quim conta o que faz depois do último poste antes de pedir pela Inês, e só empresta a vara depois do Apagador', () => {
    const j = Object.assign(freshJourney(), { level: 30 }), next = () => { const s = cue(j, 'quim', SCENES); if (s) settle(j, s); return s?.id; };
    j.diary.done.push('sino', 'caldeira', 'lampioes');
    expect([next(), next(), next()]).toEqual(['quim', 'quim:trigesimo', 'fita:pede']);
    expect(j.heard).not.toContain('cena:quim:aprendiz');
    j.diary.done.push('apagador');
    expect(next()).toBe('quim:aprendiz');
  });
  it('quem já tinha terminado não ouve ninguém vendendo folha: as cenas de antes só valem enquanto o toco vive', () => {
    const j = Object.assign(freshJourney(), { level: 30 }), heard: string[] = [];
    j.diary.done.push('sino', 'lampioes', 'caldeira', 'fita', 'leitura', 'balsamo', 'licenca', 'canteiro', 'lascas', 'toco', 'portao');
    for (const who of ['anselmo', 'vera', 'horacio', 'dita', 'ines'] as const) for (let s = cue(j, who, SCENES); s; s = cue(j, who, SCENES)) { heard.push(s.id); settle(j, s); }
    expect(heard.sort()).toEqual(['anselmo:conta', 'dita:flor', 'dita:valsa', 'horacio:danca', 'ines:dedo', 'ines:quim', 'ines:vidro', 'registro:pede', 'vera:folha']);
    for (const who of ['anselmo', 'vera', 'dita', 'horacio', 'ines'] as const) for (let n = 0; n < 9; n++) for (const { text } of spoken(chatter(j, who, n))) expect(text, who).not.toMatch(/farinha|a vez dele|sobe um dedo/);
  });
  it('um save que já ia atrás do toco conta como aprendido, sem prêmio; um que só tinha as lascas ainda aprende', () => {
    const save = (done: string[], open: string[]) => { const j = freshJourney(); Object.assign(j.diary, { done: ['sino', 'caldeira', 'fita', ...done], open }); return restoreJourney(JSON.stringify(j)); }, late = save(['lascas'], ['toco']), early = save([], ['lascas']);
    expect([['balsamo', 'licenca', 'canteiro'].every((id) => late.diary.done.includes(id)), late.life.taught, late.coins, late.diary.open]).toEqual([true, ['balsamo'], 0, ['toco']]);
    expect([early.diary.done.includes('balsamo'), early.life.taught, untold(Object.assign(early, { level: 30 }), 'balsamo')]).toEqual([false, [], true]);
  });
  it('a conta das pessoas e das cartas é a mesma em toda conversa', () => {
    const said = SCENES.filter((s) => s.beats.length && AMPARO_SCENES.includes(s)).flatMap((s) => [...spoken(s.beats)].map((b) => b.text)).join(' ');
    expect(said).not.toMatch(/quarenta e um|onze cartas/i);
    expect([/vinte e seis doentes/, /vinte e seis pessoas/, /Vinte e seis\. Aurora Leme/, /publiquei os vinte e seis/].map((r) => r.test(said))).toEqual([true, true, true, true]);
    expect(said.match(/sete cartas/g)?.length).toBeGreaterThan(3);
  });
  it('quem corta na Derrubada é o escuro, e não gente', () => { for (const p of land.rounds.find((r) => r.id === 'derrubada')!.packs) for (const [kind] of p.foes) expect(FOES[kind].clan, kind).toBe('obscuro'); });
});

describe('o toco', () => {
  const near = (quest: boolean, seconds = 3) => {
    const f = new Fight(place.start, 5, place), was = land.quests;
    land.quests = (page) => quest && page === 'toco';
    for (const c of place.camps ?? []) f.woken.add(c.id);
    Object.assign(f.hero, land.stand({ x: post.x + 7, z: post.z + 7 }, HERO.radius), { life: 1e6, safe: 1e9 });
    for (let t = 0; t < seconds; t += STEP) f.update(STEP, { x: 0, z: 0 });
    land.quests = was;
    return f.foes.filter((o) => o.kind === 'toco').length;
  };
  it('só está ali para lutar enquanto o Anselmo pede', () => { expect([near(false), near(true)]).toEqual([0, 1]); });
  it('não sai do lugar, por mais que apanhe, e chama ajuda quando está mal', () => {
    const f = new Fight(place.start, 5, { ...place, rounds: [] });
    f.kit = 'nove';
    for (const c of place.camps ?? []) f.woken.add(c.id);
    const foe = f['spawn']('toco', post);
    Object.assign(foe, { state: 'anda', post: { x: post.x, z: post.z, pack: 'toco-0', round: land.rounds.find((r) => r.id === 'toco')!, look: 0 }, life: foe.most * STUMP_CALL.below * 0.9 });
    f.foes = [foe];
    Object.assign(f.hero, land.stand({ x: post.x + 4, z: post.z + 4 }, HERO.radius), { life: 1e6, safe: 1e9 });
    for (let t = 0; t < 8; t += STEP) f.update(STEP, { x: 0, z: 0 });
    // Só conta quem ele chamou: os da Derrubada são de outro grupo.
    f.foes = f.foes.filter((o) => o.post?.pack === 'toco-0');
    expect(Math.hypot(foe.x - post.x, foe.z - post.z)).toBeLessThan(0.05);
    const help = f.foes.filter((o) => o.kind === 'lenhador').length;
    expect(help).toBeGreaterThan(0);
    expect(help).toBeLessThanOrEqual(STUMP_CALL.most);
    expect(Math.hypot(FELLING.stump[0] - land.from(post.x, post.z).u, FELLING.stump[1] - land.from(post.x, post.z).v)).toBeLessThan(0.1);
  });
  it('vence-se no nível dele, com poções, e não de graça', () => {
    const j = freshJourney(), worn: ItemId[] = ['estilhaco', 'vigilia', 'sinete', 'casaca', 'apito', 'picareta'], TRAINS: readonly Skill[] = ['foice', 'encalco', 'colheita', 'condensacao', 'preamar', 'chute', 'aparo'];
    Object.assign(j, { level: 22, owned: worn, worn });
    for (let k = 0; k < 21; k++) j.skills[TRAINS[k % TRAINS.length]!]++;
    const duel = (seed: number) => {
      const f = new Fight(place.start, seed, { ...place, rounds: [] }), bot = createBot();
      Object.assign(f, { kit: 'nove', might: might(j), flasks: 6 });
      for (const c of place.camps ?? []) f.woken.add(c.id);
      const foe = f['spawn']('toco', post);
      Object.assign(foe, { state: 'anda', post: { x: post.x, z: post.z, pack: 'toco-0', round: land.rounds.find((r) => r.id === 'toco')!, look: 0 } });
      f.foes = [foe];
      Object.assign(f.hero, land.stand({ x: post.x + 4, z: post.z + 4 }, HERO.radius), { life: f.might.life, moon: 100 });
      let hurt = 0;
      for (let t = 0; t < 300; t += STEP) {
        const go: Orders = { x: post.x - f.hero.x, z: post.z - f.hero.z };
        f.update(STEP, f.fighting ? bot(f) : go);
        f.foes = f.foes.filter((o) => o.post?.pack === 'toco-0');
        for (const e of f.events) { if (e.type === 'ferido') hurt += e.damage; if (e.type === 'morte' && e.foe.kind === 'toco') return { won: true, t, hurt }; }
        if (f.hero.life <= 0) return { won: false, t, hurt };
      }
      return { won: false, t: 300, hurt };
    };
    const all = [1, 2, 3].map(duel), told = JSON.stringify(all), wins = all.filter((d) => d.won);
    expect(wins.length, told).toBeGreaterThan(0);
    for (const w of wins) { expect(w.t, told).toBeGreaterThan(30); expect(w.hurt, told).toBeGreaterThan(60); }
  }, 60_000);
});
