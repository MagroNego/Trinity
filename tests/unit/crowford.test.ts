/** Crowford: a história anda até o fim sem buraco, a porta do golem protege só a frente, a constelação avisa antes de ferir, e o Heitor só está lá quando a reitora pede. */
import { describe, expect, it } from 'vitest';
import { felled, meet, openPages, pageOf, ready } from '../../src/game/diary';
import { freshJourney } from '../../src/game/journey';
import { held, stash } from '../../src/game/life';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, FOES, HERO, lineAway, starsOf } from '../../src/game/rules';
import { SCENES } from '../../src/game/stories';
import { cue, settle } from '../../src/game/talk';
import { bosqueLand as land } from '../../src/world/bosque';
import { CROW, CROW_STROLLS, SIGNS, STARS, THIRTEEN } from '../../src/world/crowford';

const STEP = 1 / 60, place = layPlace(LAYOUT), round = (id: string) => land.rounds.find((r) => r.id === id)!;
type Who = Parameters<typeof cue>[1];

describe('a história de Crowford', () => {
  it('anda do primeiro pedido até a cidade contar até treze', () => {
    const j = Object.assign(freshJourney(), { level: 30 });
    j.diary.done.push('sino');
    const talk = (who: Who) => { meet(j, who); const s = cue(j, who, SCENES); if (s) settle(j, s); return s?.id; }, done = () => j.diary.done;
    // Fala-se com todos, faz-se o que cada um pediu, e volta-se. Se um pedido não abre ou não fecha, a conta para antes do fim.
    const all: Who[] = ['vicente', 'odete', 'ciro', 'iolanda', 'martim', 'augusta', 'brita'], want = ['bonecos', 'lente', 'fornos', 'anel', 'fornada', 'teo', 'treze'];
    for (let day = 0; day < 30 && !want.every((id) => done().includes(id)); day++) {
      for (const who of all) for (let i = 0; i < 6; i++) if (!talk(who)) break;
      for (const p of openPages(j)) { const { goal: g } = p; if (!want.includes(p.id)) continue; if ('bring' in g) stash(j, g.bring, Math.max(0, g.n - held(j, g.bring))); else if ('fell' in g) for (let i = 0; i < g.n; i++) felled(j, g.fell === 'forja' ? 'malho' : g.fell === 'estrela' ? 'gemeos' : 'serpentario', g.at); }
    }
    expect(want.filter((id) => !done().includes(id))).toEqual([]);
    expect(done().indexOf('teo')).toBeLessThan(done().indexOf('treze'));
    expect(done().indexOf('fornos')).toBeLessThan(done().indexOf('fornada'));
    expect(done().indexOf('fornos')).toBeLessThan(done().indexOf('anel'));
    expect([j.ring, j.weapon]).toEqual([true, 'anel']);
    // Depois do fim, quem tinha alguma coisa para dizer disse.
    for (const who of all) for (let i = 0; i < 6; i++) if (!talk(who)) break;
    expect(j.heard).toContain('cena:odete:papel');
  });
  it('quem ainda não tem o nível não vê o pedido', () => {
    const j = Object.assign(freshJourney(), { level: 23 }); j.diary.done.push('sino');
    expect(meet(j, 'vicente')).toEqual([]);
    j.level = 24;
    expect(meet(j, 'vicente').map((p) => p.id)).toEqual(['bonecos']);
  });
  it('a carta desenhada em cada signo tem linhas entre estrelas que existem', () => { for (const s of [...SIGNS, 'serpentario'] as const) for (const [a, b] of STARS[s].lines) expect([STARS[s].at[a], STARS[s].at[b]].every(Boolean), `${s} ${a}-${b}`).toBe(true); });
});

/** Um de cada lado, longe de todo mundo, com o herói sem se mexer. */
const alone = (kind: 'golem' | 'gemeos' | 'escorpiao' | 'sagitario' | 'serpentario', gap = 3) => {
  const f = new Fight(place.start, 5, { ...place, rounds: [] }); f.kit = 'nove';
  for (const c of place.camps ?? []) f.woken.add(c.id);
  const at = land.at(THIRTEEN.at[0], THIRTEEN.at[1]), foe = f['spawn'](kind, at); f.foes = [foe];
  Object.assign(foe, { state: 'anda', heading: Math.PI / 4, life: 1e6, most: 1e6 }); Object.assign(f.hero, { x: at.x + gap * Math.SQRT1_2, z: at.z + gap * Math.SQRT1_2, life: 1e6, act: null, safe: 0 });
  return { f, foe };
};

it('quem passa na rua não atravessa casa, banco nem poste', () => {
  const stuck: string[] = [];
  CROW_STROLLS.forEach(({ way, loop }, i) => { const route = loop ? [...way, way[0]!] : way; route.slice(1).forEach(([u, v], k) => { const [a, b] = route[k]!; for (let q = 0; q <= 1; q += 0.05) { const p = land.at(CROW.at[0] + a + (u - a) * q, CROW.at[1] + b + (v - b) * q), free = land.stand(p, 0.22), off = Math.hypot(free.x - p.x, free.z - p.z); if (off > 0.05) { stuck.push(`${i}: ${(a + (u - a) * q).toFixed(1)},${(b + (v - b) * q).toFixed(1)} por ${off.toFixed(2)}`); break; } } }); });
  expect(stuck).toEqual([]);
});

describe('os de fora da cidade', () => {
  it('a porta do golem segura a frente, e as costas ficam livres', () => {
    const hurt = (heading: number) => { const { f, foe } = alone('golem', 1.8); foe.heading = heading; const was = foe.life; f['wound'](foe, 1000, 0, false, false); return was - foe.life; };
    const front = hurt(Math.PI / 4), back = hurt(Math.PI / 4 + Math.PI);
    expect(front).toBeLessThan(back * 0.4);
  });
  it('todo homúnculo abre a constelação dele, com mais de um segundo de aviso, e fora dos fios ninguém se fere', () => {
    for (const kind of ['gemeos', 'escorpiao', 'sagitario', 'serpentario'] as const) {
      const { f } = alone(kind, kind === 'sagitario' ? 6.5 : 4); let seen = 0, wrong = 0;
      for (let t = 0; t < 40; t += STEP) {
        f.update(STEP, { x: 0, z: 0 });
        for (const e of f.events) if (e.type === 'fechou') { seen++; const pts = starsOf(e.sign), away = Math.min(...STARS[e.sign.sign].lines.map(([a, b]) => lineAway(f.hero, pts[a]!, pts[b]!))); if (e.hit !== away < 0.62) wrong++; expect(e.sign.fuse, kind).toBeGreaterThanOrEqual(1); }
        f.hero.life = 1e6;
      }
      expect(seen, kind).toBeGreaterThan(0);
      expect(wrong, kind).toBe(0);
    }
  });
  it('os homúnculos são mais fortes que qualquer obscuro de caça', () => {
    const force = (id: string) => { const r = round(id), foes = r.packs.flatMap((p) => p.foes.map(([k]) => FOES[k])); return { life: (r.life * foes.reduce((n, d) => n + d.life, 0)) / foes.length, harm: (r.harm * foes.reduce((n, d) => n + d.damage, 0)) / foes.length }; };
    const us = force('treze'); for (const id of ['cerco', 'linha', 'derrubada']) { const them = force(id); expect(us.life, `vida contra ${id}`).toBeGreaterThan(them.life); expect(us.harm, `dano contra ${id}`).toBeGreaterThan(them.harm); }
  });
  it('o Heitor só está na Casa Treze enquanto a reitora pede', () => {
    const post = round('heitor').packs[0]!, near = (quest: boolean) => {
      const f = new Fight(place.start, 5, place), was = land.quests; land.quests = (page) => quest && page === 'treze';
      for (const c of place.camps ?? []) f.woken.add(c.id);
      Object.assign(f.hero, land.stand({ x: post.x + 7, z: post.z + 7 }, HERO.radius), { life: 1e6, safe: 1e9 });
      for (let t = 0; t < 3; t += STEP) f.update(STEP, { x: 0, z: 0 });
      land.quests = was; return f.foes.map((o) => o.kind);
    };
    expect(near(false)).not.toContain('serpentario');
    // E a luta é só com ele: o grupo que vigia a frente da casa sai, e os outros dois ficam a mais de quinze metros.
    expect(near(true)).toContain('serpentario');
    for (const p of round('treze').packs) if (!p.ready) expect(Math.hypot(p.x - post.x, p.z - post.z), p.id).toBeGreaterThan(15);
    const was = land.quests; land.quests = (page) => page === 'treze'; expect(round('treze').packs[0]!.ready!()).toBe(false); land.quests = was; expect(round('treze').packs[0]!.ready!()).toBe(true);
  });
  it('e o pedido dele fecha quando ele cai', () => { const j = Object.assign(freshJourney(), { level: 30 }); j.diary.done.push('sino', 'lente', 'teo'); meet(j, 'augusta'); expect(felled(j, 'serpentario', 'heitor').map((p) => p.id)).toEqual(['treze']); expect(ready(j, pageOf('treze')!)).toBe(true); });
});
