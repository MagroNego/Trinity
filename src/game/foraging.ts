/**
 * O trabalho em si, visto por quem desenha e por quem conta o tempo: qual pé ele está colhendo, em que batida, e a jornada de onde sai o que já foi
 * colhido e o que cresce em cada canteiro. Quem enche isto é o jogo; quem lê é `realms/lar.ts`. Sem tela.
 */
import { spotOf } from '../world/gather';
import { gather, type Haul, nowGrows, type Raw, standing, type Tool, toolFor, unfit, WORK, workTime, RAW } from './life';
import type { Journey } from './journey';

/** Uma coleta em curso. `t` corre dentro da batida, e `each` é quanto ela dura para ele, com a ferramenta e o jeito que tem. */
export interface Toil { readonly id: string; readonly raw: Raw; readonly tool: Tool; readonly beats: number; readonly each: number; beat: number; t: number; struck: boolean }
export const FIELD: { journey: Journey | null; toil: Toil | null } = { journey: null, toil: null };
/** Em que ponto da batida a ferramenta encosta. */
export const STRIKE = 0.62;

export type Refusal = { readonly why: 'nada' } | { readonly why: 'ferramenta'; readonly tool: Tool; readonly level: 1 | 2 | 3 };
/** Começa a colher num ponto. Devolve por que não dá, se não der. */
export function begin(j: Journey, id: string): Refusal | null {
  const spot = spotOf(id);
  if (!spot || !standing(j, spot)) return { why: 'nada' };
  const raw = nowGrows(j.life, spot), less = unfit(j.life, raw);
  if (less) return { why: 'ferramenta', ...less };
  const beats = WORK.beats[RAW[raw].stuff];
  FIELD.toil = { id, raw, tool: toolFor(raw), beats, each: workTime(j.life, raw) / beats, beat: 0, t: 0, struck: false };
  return null;
}
export const stop = (): void => { FIELD.toil = null; };
/** O que aconteceu neste quadro: a ferramenta encostou, começou outra batida, ou acabou e veio alguma coisa. */
export interface Swing { readonly hit: boolean; readonly again: boolean; readonly haul: Haul | null }
export function toil(j: Journey, dt: number, roll: () => number): Swing | null {
  const w = FIELD.toil;
  if (!w) return null;
  w.t += dt;
  const hit = !w.struck && w.t >= w.each * STRIKE;
  if (hit) w.struck = true;
  if (w.t < w.each) return { hit, again: false, haul: null };
  if (++w.beat < w.beats) { w.t -= w.each; w.struck = false; return { hit, again: true, haul: null }; }
  FIELD.toil = null;
  return { hit, again: false, haul: gather(j, spotOf(w.id)!, roll) };
}
