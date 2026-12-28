/** As páginas do diário, já escritas: à esquerda, os títulos; à direita, o que ele anotou sobre o da vez. Só texto e traço, sem estado. */
import { calls, current, homeOf, isMain, openPages, type Page, pageOf, progress, ready, recap, taskOf } from '../diary';
import { FOLK } from '../folk';
import { itemOf, type Journey } from '../journey';
import { PANTRY } from '../pantry';
import { INKED } from './emblems';

/** Quantos títulos cabem numa página. */
export const LINES = 8;
export interface Spread { readonly head: string; readonly from: number; readonly to: number }
/** A folha que não é pedido de ninguém: a história até aqui, para quem quer lembrar. Fica depois do que falta. */
export const STORY: Page = { id: 'historia', art: 'selo', title: 'A história até aqui', by: 'lua', tale: '', close: '', task: '', short: '', goal: { learned: '' }, where: '', pay: {} };
/** Todas as páginas dele, na ordem do caderno: as abertas, com a que ele segue no alto, e as fechadas, da última para a primeira. */
export function leaves(j: Journey): Page[] {
  const now = current(j);
  return [...openPages(j).sort((a, b) => +(b === now) - +(a === now)), STORY, ...[...j.diary.done].reverse().flatMap((id) => pageOf(id) ?? [])];
}
/** Como elas se repartem: nunca abertas e fechadas na mesma folha. */
export function spreads(j: Journey): Spread[] {
  const open = openPages(j).length + 1, all = open + j.diary.done.length, out: Spread[] = [];
  for (const [head, from, to] of [['O que falta', 0, open], ['O que já foi', open, all]] as const) for (let i = from; i < to; i += LINES) out.push({ head, from: i, to: Math.min(to, i + LINES) });
  return out;
}
const list = (all: readonly string[]) => (all.length > 1 ? `${all.slice(0, -1).join(', ')} e ${all.at(-1)}` : all[0] ?? '');
const pay = ({ pay: { coins, sparks, goods = [], opens = [] } }: Page): string => list([...(coins ? [`${coins} moedas`] : []), ...(sparks ? [`${sparks} centelhas`] : []), ...goods.map(([g, n]) => `${n} ${(n > 1 ? PANTRY[g].many : PANTRY[g].name).toLowerCase()}`), ...opens.map((id) => itemOf(id).name)]);
export const writer = (p: Page): string => (p.by === 'lua' ? 'a lanterna' : FOLK[p.by].name);

/** Contagem em riscos de pena, de cinco em cinco, o quinto atravessado. O que falta fica quase apagado. */
export function strokes(have: number, need: number): string {
  const x = (i: number) => 4 + Math.floor(i / 5) * 40 + (i % 5) * 7, w = x(need - 1) + 12;
  return `<svg class="riscos" viewBox="0 0 ${w} 30" style="width:${(w * 0.075).toFixed(2)}rem">${Array.from({ length: need }, (_, i) => { const lean = ((i * 37) % 5) - 2, on = i < have ? '' : ' class="falta"'; return i % 5 === 4 ? `<path${on} d="M${x(i) - 33} 22L${x(i) - 1} 8"/>` : `<path${on} d="M${x(i) + lean * 0.4} 4L${x(i) - lean * 0.3} 26"/>`; }).join('')}</svg>`;
}
/** Um título na página da esquerda. */
export function entry(j: Journey, p: Page): string {
  if (p === STORY) return `<span class="nome">${p.title}</span><span class="quem">para lembrar</span>`;
  const done = j.diary.done.includes(p.id), [have, need] = progress(j, p), state = done ? '' : ready(j, p) ? 'pronto' : need > 1 ? `${have} de ${need}` : '';
  return `${INKED[isMain(p) ? 'campanha' : 'pedido']}<span class="nome">${p.title}</span><span class="quem">${isMain(p) ? 'campanha' : `pedido, ${writer(p)}`}${state ? `, ${state}` : ''}</span>`;
}
/** O que ele escreveu sobre uma página. */
export function note(j: Journey, p: Page): string {
  if (p === STORY) return `<h2>${p.title}</h2>${recap(j).map((t) => `<p class="resumo">${t}</p>`).join('')}`;
  const done = j.diary.done.includes(p.id), [have, need] = progress(j, p), full = ready(j, p) && p.by !== 'lua';
  return `<h2>${p.title}</h2><p class="laia">${INKED[isMain(p) ? 'campanha' : 'pedido']}${isMain(p) ? 'Campanha' : `Pedido de ${writer(p)}`}</p><p>${p.tale}</p>${done ? `<p class="depois">${p.close}</p>` : `<p class="fazer">${full ? `Está tudo aqui. Levar para ${calls(p.by)}, ${homeOf(p.by) === 'cidade' ? 'em Montferraz' : homeOf(p.by) === 'amparo' ? 'no Amparo' : 'no Refúgio'}.` : taskOf(j, p)}</p>${need > 1 ? `<div class="conta">${strokes(have, need)}</div>` : ''}<p class="paga">Em troca: ${pay(p)}.</p>`}`;
}
