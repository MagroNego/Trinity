/**
 * O trabalho em si, visto por quem desenha e por quem conta o tempo: qual pé ele está colhendo, em que batida, e a jornada de onde sai o que já foi
 * colhido e o que cresce em cada canteiro. Quem enche isto é o jogo; quem lê é `realms/lar.ts`. Sem tela.
 */
import { HOME, spotOf } from '../world/gather';
import { bedsOf, clockOf, gather, growth, type Haul, MAKES, nowGrows, type Raw, RAW, reap, ripe, sprouts, standing, type Stuff, type Tool, TOOL, toolFor, unfit, WORK, workTime } from './life';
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

/** O número do canteiro, se é um; e se ele já está aberto. */
export const bedOf = (id: string): number | null => (id.startsWith('lar:canteiro:') ? Number(id.slice(13)) : null);
const VERBS: Readonly<Record<Stuff, string>> = { arvore: 'cortar', erva: 'colher', arbusto: 'colher', fruta: 'colher', pedra: 'quebrar', minerio: 'quebrar' };
/** Minutos e segundos até um canteiro ficar pronto. */
export function waits(j: Journey, i: number): string { const b = j.life.beds[i]; if (!b) return ''; const s = Math.max(0, Math.ceil(growth(j.life, b.crop) - (clockOf(j) - b.at))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
/** Como se pede a ferramenta que falta. */
export function wants(j: Journey, tool: Tool, level: 1 | 2 | 3): string {
  const { name } = TOOL[tool];
  return level === 1 || !j.life.tools[tool] ? `falta ${tool === 'machado' ? 'o' : 'a'} ${name.toLowerCase()}: Bastião vende no Refúgio` : `pede ${name.toLowerCase()} ${MAKES[level]}: melhore a sua na bancada de casa`;
}
/**
 * O que se lê embaixo da tela ao lado de um pé, de um canteiro ou do que há no terreiro. Nulo, não é nada disso; vazio, não há nada a dizer; `note` é
 * um aviso, sem tecla.
 */
export function offer(j: Journey, id: string): string | { readonly note: string } | null {
  const spot = spotOf(id), i = bedOf(id), { life: l } = j;
  if (spot) {
    if (FIELD.toil || !standing(j, spot)) return '';
    const raw = nowGrows(l, spot), less = unfit(l, raw);
    return less ? { note: `${RAW[raw].name}\n${wants(j, less.tool, less.level)}` } : `${VERBS[RAW[raw].stuff]} ${RAW[raw].name.toLowerCase()}`;
  }
  if (i !== null) {
    if (i >= bedsOf(l)) return '';
    if (!l.tools.enxada) return { note: `terra boa, sem ninguém para mexer nela\n${wants(j, 'enxada', 1)}` };
    const b = l.beds[i];
    return !b ? 'plantar' : ripe(j, i) >= 1 ? `colher ${RAW[b.crop].name.toLowerCase()}` : `${RAW[b.crop].name}: pronto em ${waits(j, i)}`;
  }
  if (id === 'lar:fogao') return 'cozinhar';
  if (id === 'lar:bancada') return 'trabalhar na bancada';
  if (id === 'lar:arvore') { const n = sprouts(l); return `árvore de maestria${n ? `\n<b class="usa">${n} ${n > 1 ? 'brotos' : 'broto'} para abrir</b>` : ''}`; }
  return null;
}
/** Até onde uma colheita só alcança: o canteiro da vez e os encostados nele. */
export const SWEEP = 3.2;
/** Colhe o que estiver maduro no canteiro `i` e nos vizinhos. Os iguais vêm somados. */
export function harvest(j: Journey, i: number, roll: () => number): { readonly hauls: readonly Haul[]; readonly beds: readonly number[] } {
  const [u, v] = HOME.beds[i]!, sum = new Map<Raw, Haul>(), beds: number[] = [];
  HOME.beds.forEach(([a, b], k) => {
    if (Math.hypot(a - u, b - v) > SWEEP) return;
    const h = reap(j, k, roll), old = h && sum.get(h.raw);
    if (!h) return;
    beds.push(k);
    sum.set(h.raw, { raw: h.raw, n: h.n + (old?.n ?? 0), up: h.up || !!old?.up });
  });
  return { hauls: [...sum.values()], beds };
}
/** O próximo canteiro vazio, a começar do que está mais perto deste. */
export function emptyBed(j: Journey, from: number): number | null {
  const [u, v] = HOME.beds[from]!, open = HOME.beds.map((at, i) => ({ i, d: Math.hypot(at[0] - u, at[1] - v) })).filter(({ i }) => i < bedsOf(j.life) && !j.life.beds[i]).sort((a, b) => a.d - b.d);
  return open[0]?.i ?? null;
}
