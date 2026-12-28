/** Todas as cenas do jogo, na ordem em que se contam. */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import type { Beat, Scene } from '../talk';
import { REFUGE_CHAT, REFUGE_SCENES } from './refugio';

export const SCENES: readonly Scene[] = [...REFUGE_SCENES];
type Chat = readonly { readonly when?: (j: Journey) => boolean; readonly beats: readonly Beat[] }[];
export const CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = { ...REFUGE_CHAT };
/** O que alguém diz à toa na visita `n`: em roda, só o que cabe no momento. */
export const chatter = (j: Journey, who: NeighborId, n: number): readonly Beat[] => { const all = (CHAT[who] ?? []).filter((c) => c.when?.(j) ?? true); return all.length ? all[n % all.length]!.beats : []; };
