/** O Dragão de Adamantita, como está no bestiário: protegido enquanto tem cristais no corpo, vulnerável quando perde o último. */
import { readFileSync } from 'node:fs';
import { type Material, type Mesh, type SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { beforeEach, describe, expect, it } from 'vitest';
import { beastOf } from '../../src/models/beasts';
import { sculpt } from '../../src/models/dragon';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { blowOf, DRAGON_BLOWS, Fight, type Foe, FOES, type GameEvent, type Orders, PARRY } from '../../src/game/rules';
import { FIRM, POSTURE } from '../../src/game/skills';
import { bosqueLand as land } from '../../src/world/bosque';
import { mina } from '../../src/world/mina';

const STEP = 1 / 60, STILL: Orders = { x: 0, z: 0 }, G = FOES.dragao.gems!, place = { ...layPlace(LAYOUT), rounds: [], fields: undefined }, home = land.rounds.find((r) => r.id === 'coro')!.packs[0]!;
let f: Fight, dragon: Foe;
beforeEach(() => {
  f = new Fight(place.start, 5, place);
  f.kit = 'nove';
  f.might = { ...f.might, crit: 0, life: 1e6 };
  for (const c of place.camps ?? []) f.woken.add(c.id);
  Object.assign(f.hero, { x: home.x, z: home.z + 3, life: 1e6, moon: 100 });
  dragon = f['spawn']('dragao', home);
  Object.assign(dragon, { heading: 0, state: 'anda', t: 0, rest: 99 });
  f.foes = [dragon];
});
const hit = (amount = 100, heavy = false) => { const was = { life: dragon.life, gems: [...dragon.gems] }; dragon.state = 'anda'; dragon.hunt = 0; f['wound'](dragon, amount, 0, heavy, false); return { body: was.life - dragon.life, gem: was.gems.findIndex((v, i) => v !== dragon.gems[i]) }; };
const stand = (angle: number, away = 3) => Object.assign(f.hero, { x: dragon.x + Math.sin(angle) * away, z: dragon.z + Math.cos(angle) * away });
const run = (seconds: number, each: (seen: readonly GameEvent[]) => void = () => {}, o: Orders = STILL) => { for (let t = 0; t < seconds; t += STEP) { f.update(STEP, o); each(f.events); } };
const shed = () => { for (let i = 0; i < dragon.gems.length; i++) f['crackGem'](dragon, i, Infinity); };

describe('os cristais', () => {
  it('com eles, o corpo leva quase nada, e o golpe vai para o cristal do lado em que se está', () => {
    dragon.heading = 0;
    // Ângulo em volta dele, e que cristais ficam daquele lado.
    for (const [angle, gems] of [[0, [4]], [Math.PI / 3, [0]], [-Math.PI / 3, [1]], [(2 * Math.PI) / 3, [2]], [(-2 * Math.PI) / 3, [3]], [Math.PI, [5]]] as const) {
      stand(angle);
      const { body, gem } = hit();
      expect(gems, `a ${Math.round((angle * 180) / Math.PI)} graus`).toContain(gem);
      expect(body).toBeLessThanOrEqual(Math.ceil(100 * 1.35 * G.shell));
    }
  });
  it('partido um, ele cambaleia; partido o último, cai aberto por muito mais tempo e passa a levar o dano inteiro', () => {
    const lefts: number[] = [];
    for (let i = 0; i < dragon.gems.length; i++) {
      f['crackGem'](dragon, i, Infinity);
      const e = f.events.filter((o) => o.type === 'cristal').at(-1)!;
      lefts.push(e.type === 'cristal' ? e.left : -1);
      expect(dragon.state).toBe('aparado');
      expect(dragon.open).toBe(i === dragon.gems.length - 1 ? G.open : G.daze);
    }
    expect(lefts).toEqual([5, 4, 3, 2, 1, 0]);
    expect(hit().body).toBeGreaterThan(95);
  });
  it('nenhum golpe o interrompe, nem o põe no ar ou no chão', () => {
    f['wound'](dragon, 500, 0, true, false);
    expect(dragon.state).toBe('anda');
    for (const skill of ['preamar', 'vazante'] as const) { Object.assign(f.hero, { act: null, moon: 100 }); stand(0, 2.6); run(0.9, () => { expect(['ar', 'derrubado', 'ferido']).not.toContain(dragon.state); }, { ...STILL, skill, look: { x: 0, z: -1 } }); }
  });
  it('aberto pelo último cristal, ninguém o ergue nem o derruba, e o tempo aberto não recomeça: ele se levanta, firma os pés e responde', () => {
    shed();
    expect([dragon.state, dragon.open]).toEqual(['aparado', G.open]);
    dragon.rest = 0;
    let open = 0, firm = false, answer = -1;
    for (let t = 0; t < G.open + 3; t += STEP) {
      stand(dragon.heading, 3);
      const skill = Math.floor(t * 60) % 40 === 0 ? (Math.floor(t * 60) % 80 ? 'preamar' : 'vazante') : undefined;
      if (skill) { Object.assign(f.hero, { act: null, moon: 100 }); for (const m of ['preamar', 'vazante'] as const) f.hero.moves[m] = 0; }
      f.update(STEP, { ...STILL, ...(skill && { skill }), look: { x: dragon.x - f.hero.x, z: dragon.z - f.hero.z } });
      expect(['ar', 'derrubado']).not.toContain(dragon.state);
      if (dragon.state === 'aparado') open += STEP;
      if (f.events.some((e) => e.type === 'firmou')) { firm = true; answer = t; }
      if (dragon.state === 'golpe' && answer >= 0) { answer = t - answer; break; }
    }
    expect(firm).toBe(true);
    expect(open).toBeLessThan(G.open * 1.6); // com as pausas de cada acerto
    expect(answer).toBeLessThan(1.6);
  });
  it('de pés firmes a guarda não quebra, um cristal a mais não o para, e cada quebra custa mais que a anterior', () => {
    const cost = () => f.holds(dragon), first = cost();
    dragon.gems = dragon.gems.map(() => 0);
    f['bruise'](dragon, 1e4);
    expect([dragon.state, dragon.open]).toEqual(['aparado', POSTURE.open]);
    expect(cost()).toBeCloseTo(first * (1 + FIRM.more));
    Object.assign(dragon, { state: 'anda', open: PARRY.daze, firm: 2, gems: dragon.gems.map(() => 50) });
    f['bruise'](dragon, 1e4);
    f['crackGem'](dragon, 0, Infinity);
    expect([dragon.state, dragon.posture, dragon.gems[0]]).toEqual(['anda', 0, 0]);
    dragon.breaks = 99;
    expect(cost()).toBeCloseTo(first * FIRM.most);
  });
  it('de cabeça na parede, um cristal se parte sozinho', () => {
    const wall = { ...f.place.land!, stand: (to: { x: number; z: number }, r: number) => ({ x: r > 1 ? Math.min(to.x, home.x + 2) : to.x, z: to.z }) };
    (f as unknown as { place: unknown }).place = { ...f.place, land: wall };
    Object.assign(dragon, { heading: Math.PI / 2, state: 'golpe', blow: DRAGON_BLOWS.carga, t: 0, struck: true });
    stand(Math.PI / 2, 12);
    let broke = 0, crashed = false;
    run(2.4, (seen) => { broke += seen.filter((e) => e.type === 'cristal').length; crashed ||= seen.some((e) => e.type === 'trombou'); });
    expect([crashed, broke]).toEqual([true, 1]);
  });
});

it('correndo, ele não para em quem está na frente: empurra', () => {
  Object.assign(dragon, { heading: Math.PI / 2, state: 'golpe', blow: DRAGON_BLOWS.carga, t: 0, struck: true });
  stand(Math.PI / 2, 3);
  f.hero.safe = 9;
  run(2);
  expect(dragon.x - home.x).toBeGreaterThan(10);
});

describe('os golpes', () => {
  /** Que golpe ele escolhe com o herói parado ali. */
  const picks = (angle: number, away: number, times = 40) => { const seen = new Set<number>(); for (let i = 0; i < times; i++) { Object.assign(dragon, { ...home, heading: 0, state: 'anda', t: 2, rest: 0 }); stand(angle, away); f.update(STEP, STILL); if (dragon.state === 'golpe') seen.add(dragon.blow); } return [...seen].sort(); };
  it('atrás dele vem a cauda; de longe, o sopro ou a corrida; na frente, garra, corpo e sopro', () => {
    expect(picks(Math.PI, 3.6)).toEqual([DRAGON_BLOWS.cauda]);
    expect(picks(0, 8)).toEqual([DRAGON_BLOWS.sopro, DRAGON_BLOWS.carga].sort());
    expect(picks(0, 3.2)).toEqual([DRAGON_BLOWS.garra, DRAGON_BLOWS.baque, DRAGON_BLOWS.sopro].sort());
  });
  const hurt = (blow: number, angle: number, away: number) => { Object.assign(dragon, { ...home, heading: 0, state: 'golpe', blow, t: 0, struck: false, spot: null });
    // Já mirou: dali em diante, quem está fora do golpe continua fora.
    dragon.t = blowOf(dragon).from * 0.65;
    stand(angle, away); const at = { x: f.hero.x, z: f.hero.z }; let n = 0; run(blowOf(dragon).end, (seen) => { Object.assign(f.hero, at, { act: null }); n += seen.filter((e) => e.type === 'ferido').length; }); return n; };
  it('a cauda não alcança quem está na frente, e o sopro não alcança quem está do lado', () => {
    expect(hurt(DRAGON_BLOWS.cauda, Math.PI, 4)).toBe(1);
    expect(hurt(DRAGON_BLOWS.cauda, 0, 3)).toBe(0);
    expect(hurt(DRAGON_BLOWS.sopro, 0, 6)).toBeGreaterThan(1);
    expect(hurt(DRAGON_BLOWS.sopro, Math.PI / 2, 5)).toBe(0);
  });
  it('sem cristais, descansa menos', () => {
    const rest = () => { Object.assign(dragon, { ...home, heading: 0, state: 'golpe', blow: 0, t: blowOf({ ...dragon, blow: 0 }).end - 0.01, struck: true }); f.update(STEP * 2, STILL); return dragon.rest; }, mean = () => Array.from({ length: 60 }, rest).reduce((a, b) => a + b, 0) / 60, calm = mean();
    shed();
    expect(mean()).toBeLessThan(calm * 0.75);
  });
});

describe('a toca', () => {
  it('é grande o bastante para ele, e ele luta em qualquer canto dela sem desistir', () => {
    mina.reset(true, []);
    const bed = mina.rounds.find((r) => r.id === 'ninho')!.packs[0]!, leash = FOES.dragao.leash!;
    let far = 0, cells = 0;
    for (let i = -70; i < 0; i++) for (let j = 40; j < 90; j++) if (mina.open(i, j)) { cells++; const p = mina.at(i + 0.5, j + 0.5); far = Math.max(far, Math.hypot(p.x - bed.x, p.z - bed.z)); }
    expect(cells).toBeGreaterThan(1400);
    expect(far).toBeLessThan(leash);
  });
});

describe('a escultura', () => {
  it('vem inteira, com cada ponto preso a juntas que existem, e ele a veste parado, no rugido e morto sem se desmanchar', async () => {
    const file = readFileSync(new URL('../../assets/models/dragao.glb', import.meta.url)), { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
    sculpt(scene);
    const names: string[] = [];
    scene.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; names.push((m.material as Material).name); const w = m.geometry.getAttribute('skinWeight'), j = m.geometry.getAttribute('skinIndex'); for (let i = 0; i < w.count; i++) { expect(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1)).toBeLessThan(0.01); expect(Math.max(j.getX(i), j.getY(i), j.getZ(i), j.getW(i))).toBeLessThan(22); } });
    expect(names.sort()).toEqual(['dragao-asa', 'dragao-braco', 'dragao-chifre', 'dragao-escama', 'dragao-ventre']);
    const beast = beastOf('dragao')!, prey = { state: 'anda', t: 0, x: 0, z: 0, heading: 0, side: 1, down: 0, blow: 0, gems: [1, 1, 1, 1, 1, 1] }, skins: SkinnedMesh[] = [], p = new Vector3();
    beast.reset(prey);
    beast.root.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) skins.push(o as SkinnedMesh); });
    expect(skins.length).toBe(5);
    for (const [state, blow, time] of [['anda', 0, 1], ['avisa', 0, 1.4], ['golpe', 1, 1], ['golpe', 3, 1.8], ['vigia', 0, 2], ['morto', 0, 2]] as const) {
      for (let t = 0; t < time; t += 1 / 60) beast.update({ ...prey, state, blow, t }, 1 / 60, { x: 0, z: 9 });
      beast.root.updateMatrixWorld(true);
      for (const m of skins) { m.skeleton.update(); for (let i = 0; i < m.geometry.getAttribute('position').count; i += 7) { m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld); expect(Math.hypot(p.x, p.z), state).toBeLessThan(11); expect(p.y, state).toBeGreaterThan(-1.1); expect(p.y, state).toBeLessThan(11); } }
    }
  });
});
