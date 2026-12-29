/** Cada lugar de caça com quem ele foi feito para receber: um jogador simulado dá voltas nele, no nível de entrada, com o que se compra até ali. */
import { expect, it } from 'vitest';
import { createBot } from '../../src/game/bot';
import { freshJourney, type ItemId, might, type Skill } from '../../src/game/journey';
import { LAYOUT } from '../../src/game/realms/bosque';
import { layPlace } from '../../src/game/realms/common';
import { Fight, type Orders } from '../../src/game/rules';
import { bosqueLand as land } from '../../src/world/bosque';

const WEARS: Readonly<Record<string, readonly ItemId[]>> = { portas: ['estilhaco', 'vigilia', 'sinete', 'casaca', 'apito', 'picareta'], fornos: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], treze: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], coracao: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], clareira: [], brejo: ['galho', 'cobre', 'orvalho', 'musgo', 'eco', 'pressagio'], ferro: ['ponteiro', 'orvalho', 'mola', 'avental', 'pistao', 'zenite'], linha: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], covil: ['dente', 'cobre', 'viagem'], eira: ['ambar', 'cobre', 'sal', 'lamelar', 'eco', 'sede'], branco: ['galho', 'orvalho', 'vigilia', 'cerne', 'mare', 'cantiga'], toca: ['lasca', 'orvalho', 'vigilia', 'inverno', 'cantiga', 'galope'], derrubada: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], cerco: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], vigilia: ['lasca', 'alianca', 'vigilia', 'veio', 'cantiga', 'picareta'], pasto: ['dente', 'cobre', 'viagem'], barranca: ['ambar', 'cobre', 'sal', 'lamelar', 'eco', 'sede'], varzea: ['galho', 'sal', 'orvalho', 'musgo', 'mare', 'bigorna'], coro: ['galho', 'orvalho', 'vigilia', 'noturna', 'mare', 'bigorna'] };
const TRAINS: readonly Skill[] = ['foice', 'encalco', 'colheita', 'condensacao', 'preamar', 'chute', 'aparo'];

// A praça do Apagador, o toco e o Heitor ficam de fora: são chefes, e têm conta própria em `obscuros.test.ts`, `amparo.test.ts` e `crowford.test.ts`.
it.each(land.rounds.filter((r) => !['praca', 'toco', 'heitor'].includes(r.id)).map((r) => [r.id, r] as const))('%s: no nível de entrada se vence, mas não de graça', (id, round) => {
  const j = freshJourney(), [level] = round.level, place = layPlace(LAYOUT), f = new Fight(place.start, 7, place), bot = createBot();
  Object.assign(j, { level, owned: [...WEARS[id]!], worn: [...WEARS[id]!] });
  for (let k = 0; k < level - 1; k++) j.skills[TRAINS[k % TRAINS.length]!]++;
  f.kit = 'nove';
  f.might = might(j);
  f.flasks = 999;
  for (const c of place.camps ?? []) f.woken.add(c.id);
  const clears = new Map<string, number[]>();
  // Meio minuto de luta com cada grupo, começando à vista dele.
  for (const p of round.packs) {
    f.foes = [];
    Object.assign(f.hero, land.stand({ x: p.x + 2.6, z: p.z + 2.6 }, 0.36), { life: f.might.life, moon: 100, act: null, safe: 0 });
    for (let t = 0; t < 60 * 45 && !clears.has(p.id) && f.hero.life > 0; t++) {
      const d = Math.hypot(p.x - f.hero.x, p.z - f.hero.z) || 1, walk: Orders = { x: (p.x - f.hero.x) / d, z: (p.z - f.hero.z) / d };
      f.update(1 / 60, f.fighting ? bot(f) : walk);
      for (const e of f.events) if (e.type === 'limpou') clears.set(e.pack, [...(clears.get(e.pack) ?? []), e.time]);
    }
    expect(clears.has(p.id), `${p.id} não se vence`).toBe(true);
    expect(clears.get(p.id)![0], `${p.id} cai depressa demais`).toBeGreaterThan(3);
  }
}, 60_000);
