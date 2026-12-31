/** Todas as cenas do jogo, na ordem em que se contam. */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import type { Beat, Scene } from '../talk';
import { AMPARO_CHAT, AMPARO_SCENES } from './amparo';
import { CROW_CHAT, CROW_SCENES } from './crowford';
import { CITY_CHAT, CITY_SCENES } from './cidade';
import { MOON_SCENES, OPENING, SEALED } from './lua';
import { REFUGE_CHAT, REFUGE_SCENES } from './refugio';
import { ROUNDS } from './roda';
import { RESUME_LINES } from '../lantern';
import { MOON_SAYS } from '../moon';

export const SCENES: readonly Scene[] = [...REFUGE_SCENES, ...CITY_SCENES, ...AMPARO_SCENES, ...CROW_SCENES];
type Chat = readonly { readonly when?: (j: Journey) => boolean; readonly beats: readonly Beat[] }[];
export const CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = { ...REFUGE_CHAT, ...CITY_CHAT, ...AMPARO_CHAT, ...CROW_CHAT };
/** O que alguém diz à toa na visita `n`: em roda, só o que cabe no momento. */
export const chatter = (j: Journey, who: NeighborId, n: number): readonly Beat[] => { const all = (CHAT[who] ?? []).filter((c) => c.when?.(j) ?? true); return all.length ? all[n % all.length]!.beats : []; };
/** Tudo o que se diz no jogo, com o nome de onde se diz: é o que se confere e o que se grava. */
export const everything = (): (readonly [where: string, beats: readonly Beat[]])[] => [
  ...OPENING.map((s, i) => [`abertura ${i}`, s.beats] as const), ...Object.entries(MOON_SCENES).map(([id, s]) => [id, s.beats] as const), ...SEALED.map((s, i) => [`selada ${i}`, s.beats] as const),
  ...SCENES.map((s) => [s.id, s.beats] as const), ...Object.entries(CHAT).flatMap(([who, all]) => all!.map((c, i) => [`${who} à toa ${i}`, c.beats] as const)),
  ...Object.entries(MOON_SAYS).map(([id, s]) => [id, s.beats] as const), ...RESUME_LINES.map((b, i) => [`retoma ${i}`, b] as const), ...ROUNDS.map((r) => [`roda ${r.id}`, r.beats] as const),
];
