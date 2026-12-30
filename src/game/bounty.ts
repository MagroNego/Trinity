/** O que se caça em cada lugar do mapa: quem está lá, para que nível foi medido e o que deixa cair. Só lê as tabelas das regras: aqui não há número novo. */
import { charmAt, CHARMS, type HuntCharm } from './charms';
import { bosqueLand } from '../world/bosque';
import { cisterna } from '../world/cisterna';
import type { FoeKind, Mark, Round } from '../world/land';
import { mina } from '../world/mina';
import { pomar } from '../world/pomar';
import { FOES } from './foes';
import { FLOOR_LEVELS, type Guardian, LAND_GUARDS, MOON_LEVEL, TOWER_GUARDS, VALKYRIE_GUARD } from './guardians';
import { type Loot, LOOT, RANKS, SPOILS, TOP_LEVEL } from './journey';

/** Uma coisa que cai ali: a chance da melhor fonte, quantas vêm de uma vez e quem a deixa. */
export interface Drop { readonly loot: Loot; readonly chance: number; /** Quem o deixa tem chances diferentes: `chance` é a maior. */ readonly upto: boolean; readonly count: number; readonly from: readonly string[] }
export interface Haunt { readonly id: string; readonly name: string; readonly level: readonly [from: number, to: number]; readonly foes: readonly string[]; readonly drops: readonly Drop[]; /** O amuleto dali, e a chance por inimigo caído. */ readonly charm?: { readonly id: HuntCharm; readonly chance: number } }

/** De quem é a miniatura que fica de pé em cada lugar de caça: o mais difícil dali, ou o que só há ali. */
export const FACES: Readonly<Record<string, FoeKind>> = { portas: 'golem', fornos: 'malho', treze: 'escorpiao', clareira: 'guerreiro', covil: 'lobo', pasto: 'cervo', barranca: 'urso', eira: 'bruto', varzea: 'cervo-chuva', cerco: 'mancha', brejo: 'javali-velho', ferro: 'mula', linha: 'vulto', praca: 'apagador', coro: 'druida', branco: 'glacial', toca: 'urso-neve', vigilia: 'guerreiro', coracao: 'anciao', derrubada: 'lenhador' };
/** Quem divide o lugar com outro: o toco fica no meio da Derrubada, e só enquanto pedem por ele. */
const SHARED: Readonly<Record<string, readonly (readonly [round: string, name: string])[]>> = { derrubada: [['toco', 'O toco']], treze: [['heitor', 'O décimo terceiro']] };
/** Os lugares de caça de dentro das masmorras, que não têm nome no mapa. */
const INSIDE: Readonly<Record<string, { readonly rounds: readonly Round[]; readonly names: Readonly<Record<string, string>> }>> = {
  mina: { rounds: mina.rounds, names: { veio: 'Veio Fundo', ninho: 'Ninho do Dragão' } },
  cisterna: { rounds: cisterna.rounds, names: { eclusas: 'Eclusas', nascente: 'Nascente' } },
  pomar: { rounds: pomar.rounds, names: { terracos: 'Terraços', copa: 'Copa' } },
};
/** Os chefes de arena, no lugar do mapa em que se luta com eles, e o nível para que foram medidos (docs/rpg.md). */
const ARENAS: Readonly<Record<string, readonly (readonly [Guardian, readonly [number, number]])[]>> = {
  templo: [[LAND_GUARDS.espantalho, [4, 6]]], 'portao-sul': [[LAND_GUARDS.lavadeira, [10, 12]]], 'lago-gelado': [[LAND_GUARDS.cobrador, [15, 20]]], escadaria: [[VALKYRIE_GUARD, [MOON_LEVEL, MOON_LEVEL + 4]]],
};

function dropsOf(kinds: readonly FoeKind[]): Drop[] {
  const all = new Map<Loot, { chance: number; upto: boolean; count: number; from: string[] }>(), add = (loot: Loot, chance: number, count: number, who: string) => {
    const d = all.get(loot);
    if (!d) { all.set(loot, { chance, upto: false, count, from: [who] }); return; }
    d.upto ||= d.chance !== chance;
    d.chance = Math.max(d.chance, chance); d.count = Math.max(d.count, count); if (!d.from.includes(who)) d.from.push(who);
  };
  for (const k of kinds) {
    const { loot, chance, count = 1, rare } = SPOILS[k], { name } = FOES[k];
    // O raro é sorteado antes, e fica no lugar do de sempre.
    if (loot) add(loot, chance * (1 - (rare?.[1] ?? 0)), count, name);
    if (rare) add(rare[0], rare[1], count, name);
  }
  const dear = (l: Loot) => RANKS.indexOf(LOOT[l].rank) * 1000 + LOOT[l].price;
  return [...all].map(([loot, d]) => ({ loot, ...d })).sort((a, b) => dear(b.loot) - dear(a.loot));
}
const hunt = (r: Round, name: string): Haunt => { const kinds = [...new Set(r.packs.flatMap((p) => p.foes.map(([k]) => k)))]; const charm = charmAt(r.id); return { id: r.id, name, level: r.level, foes: kinds.map((k) => FOES[k].name), drops: dropsOf(kinds), ...(charm && { charm: { id: charm, chance: CHARMS[charm].from!.chance } }) }; };
const duel = (g: Guardian, level: readonly [number, number]): Haunt => ({ id: g.id, name: g.name, level, foes: [g.name], drops: [{ loot: g.spoils.loot, chance: 1, upto: false, count: g.spoils.count, from: [g.name] }] });

/** O que há para caçar num lugar do mapa. Vazio, se ali não se caça nada. */
export function haunts(m: Pick<Mark, 'id' | 'name' | 'kind'>): readonly Haunt[] {
  const round = bosqueLand.rounds.find((r) => r.id === m.id), inside = INSIDE[m.id];
  if (round) return [hunt(round, m.name), ...(SHARED[m.id] ?? []).map(([id, name]) => hunt(bosqueLand.rounds.find((r) => r.id === id)!, name))];
  if (inside) return inside.rounds.map((r) => hunt(r, inside.names[r.id] ?? r.id));
  if (m.kind === 'torre') return [{ id: 'torre', name: 'Guardiões da torre', level: [FLOOR_LEVELS[0], FLOOR_LEVELS.at(-1)!], foes: ['dez andares, um guardião em cada'], drops: [{ loot: 'selo', chance: 1, upto: false, count: Math.max(...TOWER_GUARDS.map((g) => g.spoils.count)), from: TOWER_GUARDS.map((g) => g.name) }] }];
  return (ARENAS[m.id] ?? []).map(([g, level]) => duel(g, level));
}
/** O nível de um lugar por extenso. O que é para quem já chegou ao último não tem teto. */
export const span = ([from, to]: readonly [number, number]): string => (from >= TOP_LEVEL ? `${from}+` : `${from} a ${to}`);
/** Como um nível se compara com o de um lugar: é aviso, e não tranca nada. */
export function fits(level: number, [from, to]: readonly [number, number]): 'cedo' | 'justo' | 'facil' { return level < from ? 'cedo' : level > to ? 'facil' : 'justo'; }
/** O nome de um lugar de caça, com a masmorra em que fica, se fica numa. */
export function groundOf(round: string): string {
  for (const m of bosqueLand.marks) { const h = haunts(m).find((o) => o.id === round); if (h) return h.name === m.name ? m.name : `${h.name} (${m.name})`; }
  return round;
}
/** Em que lugares do mapa cai cada despojo, do mais certo ao mais raro. */
export function sources(loot: Loot): readonly string[] {
  const all = bosqueLand.marks.flatMap((m) => haunts(m).flatMap((h) => h.drops.filter((d) => d.loot === loot).map((d) => ({ name: h.name === m.name || m.kind === 'torre' ? m.name : `${h.name} (${m.name})`, chance: d.chance }))));
  return all.sort((a, b) => b.chance - a.chance).map((s) => s.name);
}
