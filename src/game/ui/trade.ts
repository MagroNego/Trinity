/** As linhas das telas de compra, venda, equipamento, igreja e torre: o que cada uma diz e o que faz. Só contas e texto, sem página. */
import { sealed } from '../stories/lua';
import { sources } from '../bounty';
import { ASH, type AshSkill } from '../ashes';
import { FLASK, type Move, MOVES } from '../skills';
import { FOLK, type NeighborId } from '../folk';
import { leaves, STORY } from './notebook';
import { aimOf, closePage, homeOf, locked, openPages, type Page, progress, ready, taskOf, teacher } from '../diary';
import { type Good, GOODS, LARDER, PANTRY, SHOP_GOODS } from '../pantry';
import {
  assign, BODY, buy, buyFlasks, buyGood, choices, type Craft, craftOf, crafts, equip, isAsh, spare, tuneAsh, PER_ASH, type Gift, type Item, type ItemId, itemOf, ITEMS, type Journey, type Kind, lacks, levelUp, type Loot, LOOT, LOOTS, type Might, might, PER_LEVEL, PER_SKILL, sell, type Skill, SLOTS, TOP_LEVEL, TOP_SKILL, toNext, tune, wear, wornOf, RANK_NAMES,
} from '../journey';
import { FLOORS } from '../tower';
import type { Thing } from '../../models/gear';
import { isCharm } from '../charms';
import { isRaw, type Raw, RAW, rawPrice, RAWS, type Tool, TOOL, toolArt, TOOLS } from '../life';
import { BIOMES, charmBagRows, charmName, harvestSaleRows, rawBagRows, sprigRows, STUFFS, toolBagRows, toolName, toolShopRows } from './craft';

export interface Row { /** Na igreja, o poder deste nicho. */ power?: Craft;
  name: string;
  about: string | (() => string);
  go?: () => void;
  turn?: (d: 1 | -1) => void;
  value?: () => string;
  /** O que fica entre o nome e o valor: o efeito de um item, por exemplo. */
  mid?: () => string;
  /** Apagada: não dá para usar agora. */
  off?: () => boolean;
  /** O que esta linha mostra na vitrine; `null` é um lugar vazio. */
  item?: () => Art | null;
  /** O que mais cabe ali, com o da vez marcado. */
  others?: () => string;
  /** Na bolsa: em que parte fica, quantos há, a marca no canto, o que confirmar faz, e as contas do herói se ele confirmar. */
  zone?: Zone;
  count?: () => number;
  badge?: () => string;
  act?: () => string;
  trial?: () => Might | null;
}
export type Zone = 'corpo' | 'despensa' | 'guardado' | 'despojo' | 'ferramenta' | 'coleta' | 'amuleto';
/** Tudo o que tem um modelo para se ver grande. */
export type Art = Thing;
/** O que as linhas pedem à tela: avisar que algo mudou, ou que não deu. */
export interface Desk { journey: Journey; /** `quiet`: só mudou uma escolha, sem compra nem conta nova. */ done(quiet?: boolean): void; deny(): void }

const pct = (v: number) => `${Math.round(v * 100)}%`, num = (v: number) => v.toFixed(2).replace('.', ',');
export const coins = (n: number) => `<span class="moedas">${n}</span>`;
export const sparks = (n: number | string) => `<span class="centelhas">${n}</span>`;
export const many = (l: Loot, n: number) => `${n} ${(n === 1 ? LOOT[l].name : LOOT[l].many).toLowerCase()}`;
export const list = (all: readonly string[]) => (all.length > 1 ? `${all.slice(0, -1).join(', ')} e ${all.at(-1)}` : all[0] ?? '');
const pieces = (bag: Partial<Record<Loot, number>>) => LOOTS.flatMap((l) => (bag[l] ? [many(l, bag[l])] : []));

/** O efeito de um item, curto: "dano +22%". */
export function giftText(g: Gift): string {
  const all: string[] = [];
  if (g.power) all.push(`dano +${pct(g.power)}`);
  if (g.guard) all.push(`dano recebido -${pct(g.guard)}`);
  if (g.life) all.push(`vida +${g.life}`);
  if (g.magic) all.push(`skills +${pct(g.magic)}`);
  if (g.heavy) all.push(`quebra de postura +${pct(g.heavy)}`);
  if (g.crit) all.push(`chance de crítico +${pct(g.crit)}`);
  if (g.riposte) all.push(`contra-ataque +${pct(g.riposte)}`);
  if (g.moon) all.push(`luar +${pct(g.moon)}`);
  if (g.thirst) all.push(`+${g.thirst} de vida por caído`);
  if (g.links) all.push(`+${g.links} investida`);
  return all.join(', ');
}
/** Minutos e segundos do que ainda faz efeito. */
export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** O que uma poção ou comida faz, curto: "dano +10% por 10 min". */
export function goodText(id: Good): string {
  const { heal, time, boon = {} } = PANTRY[id], all = [heal ? `devolve ${pct(heal)} da vida` : '', giftText(boon), boon.quick ? `recarga das skills -${pct(boon.quick)}` : '', boon.warm ? 'nada prende o passo' : ''].filter(Boolean).join(', ');
  return time ? `${all} por ${time >= 120 ? `${time / 60} min` : `${time} s`}` : all;
}
/** O que a ficha da vitrine diz do que está nela. */
export function cardOf(id: Art): { type: string; name: string; effect: string } {
  if (id === 'luar') return { type: 'Frasco', name: 'Frasco de luar', effect: `devolve ${FLASK.moon} de lua` };
  if (id in PANTRY) { const p = PANTRY[id as Good]; return { type: p.dish === 'pocao' ? 'Poção' : 'Comida', name: p.name, effect: goodText(id as Good) }; }
  if (isRaw(id)) { const { name, stuff, biome } = RAW[id], price = RAW[id].price; return { type: `${STUFFS[stuff]} ${BIOMES[biome]}`, name, effect: `vale ${price} ${price > 1 ? 'moedas' : 'moeda'}` }; }
  if (id in HARVEST_TOOLS) { const [tool, level] = HARVEST_TOOLS[id]!; return { type: 'Ferramenta', name: toolName(tool, level), effect: TOOL[tool].does }; }
  if (id in LOOT) { const l = LOOT[id as Loot]; return { type: 'Despojo', name: l.name, effect: `vale ${l.price} ${l.price > 1 ? 'moedas' : 'moeda'}` }; }
  const it = itemOf(id as ItemId);
  return { type: KIND_NAMES[it.kind], name: isCharm(id) ? charmName(id) : it.name, effect: giftText(it) };
}
const HARVEST_TOOLS: Readonly<Record<string, readonly [Tool, 1 | 2 | 3]>> = Object.fromEntries(TOOLS.flatMap((t) => ([1, 2, 3] as const).map((n) => [toolArt(t, n), [t, n] as const])));
export const KIND_NAMES: Readonly<Record<Kind, string>> = { amuleto: 'Amuleto', anel: 'Anel', armadura: 'Armadura', encaixe: 'Encaixe da foice' };
/** O herói numa linha: nível, vida, dano e quanto do dano chega. */
export function sums(j: Journey): string {
  const m = might(j), cut = 1 - m.taken;
  return [`nível ${j.level}`, `vida ${m.life}`, `dano ${num(m.power)}x`, `crítico ${pct(m.crit)}`, `dano recebido ${cut ? `-${pct(cut)}` : 'inteiro'}`].map((t) => `<span>${t}</span>`).join('');
}

const KIND_ONE = { amuleto: 'um amuleto', anel: 'dois anéis', armadura: 'uma armadura', encaixe: 'dois encaixes' } as const;
/** Compra; se já é dele, veste ou tira. */
function itemRow({ journey: j, done, deny }: Desk, item: Item & { id: ItemId }): Row {
  const { id, name, kind } = item, mine = () => j.owned.includes(id), shut = () => !mine() && locked(j, id);
  return {
    name, item: () => id, off: () => !mine() && (shut() || !!lacks(j, id)),
    value: () => (j.worn.includes(id) ? '<b class="usa">usando</b>' : mine() ? 'guardado' : shut() ? '<i>por aprender</i>' : coins(item.price)),
    about() {
      if (mine()) return `${item.about}\n${j.worn.includes(id) ? 'Confirme para tirar.' : `Confirme para usar.${wornOf(j, kind).length >= SLOTS[kind] ? ` Dá para usar ${KIND_ONE[kind]}: sai o mais antigo.` : ''}`}`;
      if (shut()) { const p = teacher(id)!; return `${item.about}\n${j.diary.open.includes(p.id) ? `${FOLK[p.by].name} só sabe fazer depois do pedido: ${p.title}.` : 'Ninguém aqui sabe fazer isto ainda.'}`; }
      const miss = lacks(j, id), asks = pieces(item.needs ?? {});
      return `${item.about}${asks.length ? ` Pede também ${list(asks)}.` : ''}\n${miss ? `Falta: ${list([...(miss.coins ? [`${miss.coins} moedas`] : []), ...pieces(miss.loot)])}.` : 'Confirme para comprar.'}`;
    },
    go() { if (mine()) { wear(j, id); done(); } else if (buy(j, id)) done(); else deny(); },
  };
}
/** O que se vende por unidade, numa linha só: os lados escolhem quantos, e o preço acompanha. A última escolha é tudo o que a bolsa paga e carrega. */
export function bulkRow({ journey: j, done, deny }: Desk, o: { name: string; art: Art; price: number; steps: readonly number[]; have: () => number; most: number; about: string; buy: (n: number) => boolean }): Row {
  let at = 0;
  const most = () => Math.min(o.most - o.have(), Math.floor(j.coins / o.price)), all = () => at === o.steps.length, n = () => (all() ? Math.max(1, most()) : o.steps[at]!);
  return {
    name: o.name, item: () => o.art, off: () => most() < 1, turn: (d) => { at = (at + d + o.steps.length + 1) % (o.steps.length + 1); done(true); },
    mid: () => `tem ${o.have()}`, value: () => `<i>&lt; </i>${all() ? `todos: ${n()}` : n()}<i> &gt;</i>${coins(n() * o.price)}`,
    about: () => `${o.about}\n${o.have() >= o.most ? `Não cabem mais de ${o.most}.` : o.have() + n() > o.most ? `Só cabem mais ${o.most - o.have()}.` : j.coins < n() * o.price ? `Falta: ${n() * o.price - j.coins} moedas.` : 'Para os lados, quantos. Confirme para comprar.'}`,
    go() { if (o.buy(n())) done(); else deny(); },
  };
}
/** Frascos de luar, aos montes: numa luta sem parar vão uns vinte por minuto. */
const flaskRow = (desk: Desk): Row => bulkRow(desk, { name: 'Frascos de luar', art: 'luar', price: FLASK.price, steps: [10, 50, 100, 200], have: () => desk.journey.flasks, most: FLASK.most, buy: (n) => buyFlasks(desk.journey, n), about: `Cada um devolve ${FLASK.moon} de lua na hora, e a lanterna bebe sozinha quando ela cai abaixo do risco.` });
/** Uma poção ou comida à venda. */
const goodRow = (desk: Desk, id: Good): Row => bulkRow(desk, { name: PANTRY[id].name, art: id, price: PANTRY[id].price, steps: [1, 5, 10], have: () => desk.journey.pantry[id], most: LARDER.most, buy: (n) => buyGood(desk.journey, id, n), about: PANTRY[id].about });
/** O que uma página paga, por extenso. */
export const wages = ({ pay: { coins: c, sparks: s, goods = [], opens = [], ring } }: Page): string => list([...(ring ? ['o Ashband'] : []), ...(c ? [`${c} moedas`] : []), ...(s ? [`${s} centelhas`] : []), ...goods.map(([g, n]) => `${n} ${(n > 1 ? PANTRY[g].many : PANTRY[g].name).toLowerCase()}`), ...opens.map((id) => `a peça ${itemOf(id).name}`)]);
/** Quanto falta, curto: "5 de 8". */
const count = (j: Journey, p: Page): string => { const [have, need] = progress(j, p); return need > 1 ? `${have} de ${need}` : have ? 'feito' : 'aberta'; };
/** O que alguém pediu, no alto da lista dele: quanto falta, e a entrega quando está pronto. `onClose` avisa o que se ganhou. */
export function askedRows({ journey: j, done, deny }: Desk, who: NeighborId, onClose: (p: Page) => void): Row[] {
  return openPages(j).filter((p) => p.by === who).map((p): Row => ({
    name: p.title, off: () => !ready(j, p) || !j.diary.open.includes(p.id),
    value: () => (j.diary.done.includes(p.id) ? 'feito' : ready(j, p) ? '<b class="usa">entregar</b>' : count(j, p)),
    about: () => (j.diary.done.includes(p.id) ? `Você ganhou ${wages(p)}.` : `${ready(j, p) ? 'Confirme para entregar.' : taskOf(j, p)} Paga ${wages(p)}.`),
    go() { if (closePage(j, p.id)) { onClose(p); done(); } else deny(); },
  }));
}
/** O diário, uma linha por página, na ordem do caderno: confirmar marca o lugar dela no mapa. O que se lê está em `notebook.ts`. */
export function diaryRows({ journey: j, done, deny }: Desk): Row[] {
  return leaves(j).map((p): Row => ({
    name: p.title, about: '', off: () => p === STORY || j.diary.done.includes(p.id),
    go() { if (p === STORY || j.diary.done.includes(p.id)) return deny(); j.diary.follow = p.id; j.goal = aimOf(j, p); done(true); },
  }));
}
/** Tudo o que alguém vende, e a porta para vender. */
export function shopRows(desk: Desk, who: NeighborId, toSell: () => void): Row[] {
  const kinds = FOLK[who].sells ?? [], home = homeOf(who), city = home === 'cidade' || home === 'crowford', from = home === 'crowford' ? 'crowford' : home === 'cidade' ? true : undefined;
  return [
    ...(FOLK[who].tools ? toolShopRows(desk) : []),
    ...(FOLK[who].pantry ? [flaskRow(desk), ...SHOP_GOODS.filter((g) => !PANTRY[g].city === !city || g === 'seiva').map((g) => goodRow(desk, g))] : []),
    ...(FOLK[who].sprigs ? sprigRows(desk) : []),
    ...ITEMS.filter((i: Item) => (kinds as readonly string[]).includes(i.kind) && i.city === from && (!i.found || desk.journey.owned.includes(i.id as ItemId))).map((i) => itemRow(desk, i)),
    { name: 'Vender', about: 'O que os caídos deixaram, o que você colheu e os amuletos viram moeda aqui.', value: () => { const n = worth(desk.journey) + harvestWorth(desk.journey); return n ? `vale ${coins(n)}` : 'bolsa vazia'; }, go: toSell },
  ];
}
const harvestWorth = (j: Journey) => RAWS.reduce((n, r) => n + j.life.raw[r] * rawPrice(j.life, r), 0);
const worth = (j: Journey) => LOOTS.reduce((n, l) => n + j.bag[l] * LOOT[l].price, 0);
export function sellRows({ journey: j, done, deny }: Desk): Row[] {
  return [
    ...LOOTS.map((l): Row => ({
      name: LOOT[l].name, off: () => !j.bag[l], mid: () => `${LOOT[l].price} cada`, value: () => (j.bag[l] ? `tem ${j.bag[l]}` : 'nenhum'),
      about: () => { const w = wanted(j, l); return `${LOOT[l].about}\n${wantedBy(j, l)}${w.length ? `Ainda serve para fazer ${list(w)}.` : 'Nenhum artesão pede mais isto.'}`; },
      go() { if (sell(j, l, 1)) done(); else deny(); },
    })),
    ...harvestSaleRows({ journey: j, done, deny }),
    { name: 'Vender todos os despojos', about: 'Só o que os caídos deixaram: o que você colheu e os amuletos ficam. Os artesãos pedem alguns despojos em troca do trabalho: confira antes.', off: () => !worth(j), value: () => coins(worth(j)), go() { if (!worth(j)) return deny(); for (const l of LOOTS) sell(j, l, j.bag[l]); done(); } },
  ];
}
const PLACES: Readonly<Record<Kind, readonly [names: readonly string[], maker: string]>> = {
  amuleto: [['Pescoço'], 'Mirela faz amuletos no Refúgio, e Isaura, em Montferraz.'], armadura: [['Peito'], 'Bastião faz armaduras no Refúgio, e Dalva, em Montferraz.'],
  anel: [['Anel da lanterna', 'Anel da foice'], 'Mirela faz anéis no Refúgio, e Isaura, em Montferraz.'], encaixe: [['Encaixe da lâmina', 'Encaixe do cabo'], 'Noa faz encaixes para a foice no Refúgio, e Dalva, em Montferraz.'],
};
/** O que muda nas contas do herói ao trocar uma coisa por outra; vazio, nada. */
function change(from: Might, to: Might): string {
  const all: string[] = [], of = (label: string, a: number, b: number, show: (v: number) => string) => { if (Math.abs(a - b) > 1e-6) all.push(`${label} ${show(a)} para ${show(b)}`); };
  of('dano', from.power, to.power, (v) => `${num(v)}x`);
  of('vida', from.life, to.life, String);
  of('dano recebido', from.taken, to.taken, pct);
  of('skills', from.magic, to.magic, (v) => `${num(v)}x`);
  of('quebra de postura', from.heavy, to.heavy, (v) => `${num(v)}x`);
  of('crítico', from.crit, to.crit, pct);
  of('contra-ataque', from.riposte, to.riposte, (v) => `${num(v)}x`);
  of('luar', from.moon, to.moon, (v) => `${num(v)}x`);
  return list(all);
}
/** O corpo dele, lugar por lugar: cada linha troca o que está ali entre o que é dele, e diz o que a próxima troca mudaria. */
export function bodyRows({ journey: j, done, deny }: Desk): Row[] {
  const rows = BODY.map(({ kind, slot }): Row => {
    const now = () => wornOf(j, kind)[slot] ?? null, all = () => choices(j, kind, slot), after = (d: 1 | -1) => { const c = all(); return c[(c.indexOf(now()) + d + c.length) % c.length]!; };
    const turn = (d: 1 | -1) => { if (all().length < 2) return deny(); equip(j, kind, slot, after(d)); done(); };
    return {
      name: PLACES[kind][0][slot]!, turn, go: () => turn(1), off: () => all().length < 2, item: now,
      others: () => all().map((id) => { const text = id ? itemOf(id).name : 'vazio'; return id === now() ? `<b>${text}</b>` : text; }).join('<i>·</i>'),
      value: () => { const id = now(), more = all().length > 1; return `${more ? '<i>&lt; </i>' : ''}${id ? `<b class="usa">${itemOf(id).name}</b>` : 'vazio'}${more ? '<i> &gt;</i>' : ''}`; },
      about() {
        const id = now(), c = all();
        // Dois lugares do mesmo tipo: quem só tem um item não teria como saber que cabe outro.
        if (c.length < 2) return `${SLOTS[kind] > 1 ? `Cabem ${KIND_ONE[kind]} ao mesmo tempo, e este lugar está livre.` : 'Nada para usar aqui ainda.'}\n${PLACES[kind][1]}`;
        const next = after(1), trial: Journey = { ...j, worn: [...j.worn] };
        equip(trial, kind, slot, next);
        const text = change(might(j), might(trial));
        return `${id ? itemOf(id).about : 'Vazio.'}\nA seguir, ${next ? itemOf(next).name : 'vazio'}${text ? `: ${text}` : ''}.`;
      },
    };
  });
  return rows;
}
/** As teclas rápidas, na ordem: como se chamam na tela é com quem chama. */
const KEYS = [0, 1] as const;
/** Quem faz mais, quando acaba. */
export const refill = (id: Good): string => (PANTRY[id].home ? 'Acabou. Cozinhe mais no fogão de casa.' : PANTRY[id].city ? 'Acabou. Benta faz em Montferraz.' : 'Acabou. Firmina faz no Refúgio.');
/** A bolsa: cada poção e comida, o que faz, quantas restam e em que tecla está. `use` a toma na hora; `mark` diz o nome de uma tecla. */
export function pantryRows({ journey: j, done, deny }: Desk, use: (id: Good) => string | null, mark: (key: 0 | 1) => string): Row[] {
  return GOODS.map((id): Row => {
    const { name, about, dish } = PANTRY[id], on = () => (j.quick.indexOf(id) as 0 | 1 | -1), taken = () => (j.taken[dish]?.id === id ? j.taken[dish]!.left : 0);
    // Sem tecla, a primeira, a segunda, e sem tecla outra vez.
    const turn = (d: 1 | -1) => { const at = (on() + 1 + d + 3) % 3 - 1; if (at < 0) { const k = on(); if (k >= 0) assign(j, k as 0 | 1, null); } else { const k = on(); if (k >= 0) assign(j, k as 0 | 1, null); assign(j, at as 0 | 1, id); } done(); };
    return {
      name, item: () => id, turn, off: () => !j.pantry[id],
      value: () => `${taken() ? `<i>faz efeito, ${clock(taken())}</i>  ` : ''}${KEYS.map((k) => (on() === k ? `<b class="usa">tecla ${mark(k)}</b>  ` : '')).join('')}${j.pantry[id] || 'nenhum'}`,
      about: () => `${about}\n${j.pantry[id] ? 'Confirme para tomar agora.' : refill(id)} ${/RB/.test(mark(0)) ? 'Para os lados, escolhe a tecla rápida.' : `Aperte ${mark(0)} ou ${mark(1)} para pôr nessa tecla.`}`,
      go() { if (!j.pantry[id]) return deny(); if (use(id)) deny(); else done(); },
    };
  });
}
/** Os despojos que leva: o que valem e para que ainda servem. */
export function lootRows({ journey: j }: Desk): Row[] {
  return LOOTS.map((l): Row => ({
    name: LOOT[l].name, item: () => l, off: () => !j.bag[l], value: () => (j.bag[l] ? String(j.bag[l]) : 'nenhum'),
    about: () => { const w = wanted(j, l); const from = sources(l); return `${RANK_NAMES[LOOT[l].rank]}. ${LOOT[l].about}\n${from.length ? `Cai em: ${list(from.slice(0, 3))}.\n` : ''}${wantedBy(j, l)}${w.length ? `Serve para fazer ${list(w)}.` : 'Nenhum artesão pede mais isto.'}`; },
  }));
}
/** Quantos espaços há para o que está guardado: cabe tudo o que se pode ter. */
export const STORED = 60;
/**
 * A bolsa inteira, numa tela: o que se come e bebe, o que está guardado, os despojos, e os seis lugares do corpo. Cada linha é um espaço, sempre o
 * mesmo: gastar, vestir ou tirar muda o que há nele, e nunca onde ele fica.
 */
export function bagRows(desk: Desk, use: (id: Good) => string | null, mark: (key: 0 | 1) => string): Row[] {
  const { journey: j, done, deny } = desk, stored = () => j.owned.filter((id) => !j.worn.includes(id) && !isCharm(id)), trial = (change: (t: Journey) => void) => { const t: Journey = { ...j, worn: [...j.worn] }; change(t); return might(t); };
  const food = pantryRows(desk, use, mark).map((r, i): Row => {
    const id = GOODS[i]!, { dish } = PANTRY[id], k = () => j.quick.indexOf(id) as 0 | 1 | -1, left = () => (j.taken[dish]?.id === id ? j.taken[dish]!.left : 0);
    return { ...r, turn: undefined, zone: 'despensa', count: () => j.pantry[id], badge: () => (k() >= 0 ? mark(k() as 0 | 1) : ''), about: () => `${PANTRY[id].about}${left() ? `\nFaz efeito por mais ${clock(left())}.` : j.pantry[id] ? '' : `\n${refill(id)}`}`, act: () => (j.pantry[id] ? (dish === 'pocao' ? 'beber' : 'comer') : '') };
  });
  const kept = Array.from({ length: STORED }, (_, i): Row => {
    const id = () => stored()[i] ?? null;
    return {
      name: 'Espaço livre', zone: 'guardado', item: id, off: () => !id(), act: () => (id() ? 'vestir' : ''), trial: () => { const it = id(); return it && trial((t) => wear(t, it)); },
      about() { const it = id(); if (!it) return 'O que você tirar do corpo vem para cá.'; const { kind, about } = itemOf(it), worn = wornOf(j, kind); return `${about}${worn.length >= SLOTS[kind] ? `\nSai: ${itemOf(worn[0]!).name}.` : ''}`; },
      go() { const it = id(); if (!it) return deny(); wear(j, it); done(); },
    };
  });
  const spoils: Row[] = [
    ...lootRows(desk).map((r, i): Row => ({ ...r, zone: 'despojo', count: () => j.bag[LOOTS[i]!], act: () => '' })),
    { name: 'Frascos de luar', zone: 'despojo', item: () => 'luar', off: () => !j.flasks, count: () => j.flasks, badge: () => '', act: () => '', about: 'A lanterna bebe sozinha quando a lua cai abaixo do risco, e a tecla do frasco bebe na hora.\nFirmina vende no Refúgio, e Benta, em Montferraz.' },
  ];
  const body = bodyRows(desk).map((r, i): Row => {
    const { kind, slot } = BODY[i]!, now = () => wornOf(j, kind)[slot] ?? null, first = () => choices(j, kind, slot).find((c) => c !== null && c !== now()) ?? null;
    return {
      ...r, turn: undefined, zone: 'corpo', off: () => !now(), act: () => (now() ? 'tirar' : first() ? `vestir ${itemOf(first()!).name}` : ''),
      trial: () => (now() ? trial((t) => equip(t, kind, slot, null)) : first() ? trial((t) => equip(t, kind, slot, first())) : null),
      about: () => { const id = now(); return id ? itemOf(id).about : `${SLOTS[kind] > 1 ? `Cabem ${KIND_ONE[kind]} ao mesmo tempo, e este lugar está livre.` : 'Este lugar está livre.'}\n${PLACES[kind][1]}`; },
      go() { if (now()) equip(j, kind, slot, null); else if (first()) equip(j, kind, slot, first()); else return deny(); done(); },
    };
  });
  return [...food, ...kept, ...spoils, ...toolBagRows(desk), ...rawBagRows(desk), ...charmBagRows(desk), ...body];
}
/** As contas do herói, uma a uma: como se chamam, como se escrevem, e se subir é bom. */
export const FIGURES: readonly { name: string; of: (m: Might) => number; show: (v: number) => string }[] = [
  { name: 'vida', of: (m) => m.life, show: String }, { name: 'dano', of: (m) => m.power, show: (v) => `${num(v)}x` }, { name: 'skills', of: (m) => m.magic, show: (v) => `${num(v)}x` },
  { name: 'crítico', of: (m) => m.crit, show: pct }, { name: 'defesa', of: (m) => 1 - m.taken, show: pct }, { name: 'postura', of: (m) => m.heavy, show: (v) => `${num(v)}x` }, { name: 'luar', of: (m) => m.moon, show: (v) => `${num(v)}x` },
];
const wanted = (j: Journey, l: Loot) => ITEMS.filter((i: Item) => i.needs?.[l] && !j.owned.includes(i.id as ItemId) && !locked(j, i.id as ItemId)).map((i) => i.name);
/** Quem ainda espera por este despojo. */
export const wantedBy = (j: Journey, l: Loot | Raw): string => { const p = openPages(j).find((o) => 'bring' in o.goal && o.goal.bring === l); return p && 'bring' in p.goal ? `${FOLK[p.by].name} pediu ${p.goal.n}. ` : ''; };

const SKILL_WORDS: Readonly<Record<Skill, readonly [name: string, about: string]>> = {
  foice: ['Ceifa', 'O fio da lâmina: vale para os cortes e para todas as skills.'], aparo: ['Aparar e guardar', 'A janela para desviar e a força do contra-ataque.'],
  encalco: ['Encalço', 'Corre até o alvo e corta.'], chute: ['Chute Ruptor', `Interrompe quem ia bater. Acertando, a mão fica firme por ${MOVES.chute.keen} segundos: crítico +${pct(MOVES.chute.crit)} em tudo.`], preamar: ['Preamar', 'O golpe que sobe do chão e ergue quem não é pesado.'],
  condensacao: ['Condensação', 'A explosão que esmaga quem está no ar.'], colheita: ['Colheita', 'Os giros para a frente, e os de volta.'], caca: ['Caça às Bruxas', 'O golpe que se enche por um segundo e meio.'], marca: ['Marca da Caçada', 'O tiro que enfraquece.'], vazante: ['Vazante', 'O giro e a rasteira que derruba.'], crescente: ['Crescente', 'A lua fina que atravessa a linha.'],
  constelacao: ['Constelação', 'As marcas que estouram juntas.'], eclipse: ['Eclipse', 'O sol negro que puxa todos.'], encanto: ['Lâmina acesa', 'A foice acesa pela lanterna.'], lua: ['Lua cheia', 'A lua inteira, de uma vez.'],
};
const OLD = { crescente: 1, constelacao: 1, eclipse: 1, encanto: 1, lua: 1 };
/** O que um poder faz no nível `n`. */
export function skillText(s: Skill, n: number): string {
  const up = n - 1;
  if (s === 'foice') return `dano de tudo +${pct(up * PER_SKILL.blade)}`;
  if (s === 'aparo') return `janela +${Math.round(up * PER_SKILL.window * 1000)} ms, contra-ataque +${pct(up * PER_SKILL.riposte)}, guarda -${num(up * PER_SKILL.guard)} de lua`;
  if (s === 'chute') return `crítico +${pct(MOVES.chute.crit + up * PER_SKILL.keen)} depois de acertar`;
  if (s === 'marca') return `o alvo sofre +${pct(MOVES.marca.weak - 1 + up * PER_SKILL.weak)} de dano, dura +${pct(up * PER_SKILL.long)}`;
  if (!(s in OLD)) {
    const own = ({ encalco: `, devolve ${num(up * PER_SKILL.refund)} de lua ao acertar`, preamar: `, quem está no ar leva +${pct(up * PER_SKILL.air)}`, vazante: `, derruba por +${num(up * PER_SKILL.fall)} s`, caca: `, enche ${pct(up * PER_SKILL.brisk)} mais depressa`, colheita: up >= PER_SKILL.leechFrom ? `, e a de volta devolve ${pct(PER_SKILL.leech)} do dano em vida` : '' } as Partial<Record<Skill, string>>)[s] ?? '';
    return `dano +${pct(up * PER_SKILL.move[s as Move])}${own}`;
  }
  return `${s === 'encanto' ? 'força' : 'dano'} +${pct(up * PER_SKILL.spell)}, descanso -${pct(up * PER_SKILL.rest)}`;
}
const ASH_WORDS: Readonly<Record<AshSkill, readonly [name: string, about: string]>> = {
  toque: ['Toque de cinzas', 'A força do anel: vale para os golpes de mão e para todas as skills dele.'], punhado: ['Punhado de Cinzas', 'Deixa cinza no chão, e quem pisa nela perde defesa.'], brasas: ['Brasas ao Alto', 'Ergue as brasas da cinza que está no chão.'],
  estalo: ['Estalo', 'Junta a cinza e as brasas, e explode.'], rajada: ['Rajada de Cinzas', 'Metralha para a frente, e guarda a frente.'], roda: ['Roda de Cinzas', 'Gira, puxa, cura e explode.'], flecha: ['Flecha de Cinzas', 'Recua, mira e atira.'], esfera: ['Esfera de Cinzas', 'Uma bolinha que o acompanha e atira junto com as skills.'], salto: ['Salto em Brasa', 'Salta em cima do inimigo e volta.'],
};
/** O que uma skill do anel faz no nível `n`. */
export function ashText(s: AshSkill, n: number): string {
  const up = n - 1, more = pct(up * PER_ASH[s]);
  return s === 'toque' ? `dano de tudo +${more}` : s === 'brasas' ? `crítico +${pct(ASH.brasas.crit * (1 + up * PER_ASH.brasas))} por ${ASH.brasas.keen} segundos` : s === 'esfera' ? `dano dos tiros dela +${more}` : `dano +${more}`;
}
/** Subir de nível e repartir os pontos. */
/** `far` é quando ele só olha, longe da igreja: nada muda, e cada skill diz com que tecla sai. */
export function churchRows({ journey: j, done, deny }: Desk, far?: { /** Como se marca a tecla de uma skill. */ key: (s: Craft) => string; more: () => void }, swap: () => void = () => {}): Row[] {
  const row = (s: Craft): Row => {
    const [name, about] = isAsh(s) ? ASH_WORDS[s] : SKILL_WORDS[s], has = () => craftOf(j, s), tells = (n: number) => (isAsh(s) ? ashText(s, n) : skillText(s, n)), by = (d: 1 | -1) => { if (isAsh(s) ? tuneAsh(j, s, d) : tune(j, s, d)) done(); else deny(); };
    return {
      name, power: s, turn: far ? deny : by, go: () => (far ? deny() : by(1)), off: () => !far && has() === 1 && spare(j) < 1, mid: () => (has() > 1 ? tells(has()) : ''),
      value: () => `<span class="cheia">${'8 '.repeat(has())}</span><span class="vazia">${'. '.repeat(TOP_SKILL - has())}</span>`,
      about: () => `${far ? `${far.key(s)}: ` : ''}${about}\n${has() > 1 ? `Agora: ${tells(has())}.` : 'Uma vela já vem acesa.'}\n${has() < TOP_SKILL ? `Com mais uma: ${tells(has() + 1)}.` : 'Todas as velas acesas: não há mais o que aprender.'}`,
    };
  };
  // Cada arma tem as suas velas. Trocar aqui troca também a que ele leva na mão.
  const arms: Row[] = j.ring ? [{ name: 'Arma na mão', value: () => (j.weapon === 'anel' ? 'Ashband' : 'Foice'), about: 'A foice e o Ashband têm velas separadas, com os mesmos pontos do nível: trocar não custa nada, e nada se perde. O aparo é o mesmo para as duas.', go: swap, turn: swap }] : [];
  if (far) return [
    { name: 'Golpes e rotações', about: j.weapon === 'anel' ? 'Todas as teclas do Ashband, e em que ordem elas se emendam.' : 'Todas as teclas da foice, e em que ordem elas se emendam.', go: far.more }, ...arms,
    {
      name: 'Nível', off: () => false, mid: () => (j.level < TOP_LEVEL ? `${j.sparks < toNext(j.level) ? `faltam ${toNext(j.level) - j.sparks} centelhas para o ${j.level + 1}` : `já dá para o ${j.level + 1}`}` : 'o último'), value: () => (j.level < TOP_LEVEL ? sparks(toNext(j.level)) : ''),
      about: 'Aqui é só para olhar. Quem sobe de nível e acende vela é a irmã Celeste, na igreja do Refúgio.', go: deny,
    },
    ...crafts(j).map(row),
  ];
  return [
    {
      name: 'Subir de nível', off: () => j.level >= TOP_LEVEL || j.sparks < toNext(j.level), mid: () => (j.level < TOP_LEVEL ? `nível ${j.level} para ${j.level + 1}` : `nível ${j.level}, o último`), value: () => (j.level < TOP_LEVEL ? sparks(toNext(j.level)) : ''),
      about: () => (j.level >= TOP_LEVEL ? 'Não há mais degrau acima deste.' : `Cada nível dá ${PER_LEVEL.life} de vida, ${pct(PER_LEVEL.power)} de dano e uma vela para acender.\n${j.sparks < toNext(j.level) ? `Faltam ${toNext(j.level) - j.sparks} centelhas: cada caído deixa algumas.` : 'Confirme para acender.'}`),
      go() { if (levelUp(j)) done(); else deny(); },
    },
    ...arms,
    ...crafts(j).map(row),
  ];
}
/** Os andares, com o topo em cima: a lista tem a forma da torre. */
export function towerRows({ journey: j, deny }: Desk, climb: (floor: number) => void): Row[] {
  const shut = sealed(j);
  // Vencidos os dez, a porta do topo entra na lista. Selada, ela continua lá, para ele saber por quê.
  const door: Row = { name: 'A passagem do topo', off: () => shut, mid: () => 'a cidade da Lua', value: () => (shut ? 'selada' : 'aberta'), about: shut ? 'O Lázaro fechou por dentro. Tem que existir outro caminho até o farol.' : 'Atrás desta porta está a cidade da Lua, e o farol apagado.\nQuem atravessar não luta na torre de novo para voltar aqui.', go: () => (shut ? deny() : climb(FLOORS.length + 1)) };
  const floors = FLOORS.map((f, i): Row => {
    const n = i + 1, open = n <= j.floor, beaten = n < j.floor || j.crowned;
    return {
      name: open ? f.name : 'Fechado', off: () => !open, mid: () => (open ? f.guard.name : ''), value: () => `${beaten ? '<b class="usa">vencido</b>  ' : ''}${f.numeral}`,
      about: open ? `${f.line}\n${beaten ? 'Já foi seu. Quem o guarda voltou.' : `Quem guarda: ${f.guard.line}.`} Nível ${f.level}.` : `A escada só se abre para quem vencer o andar de baixo.`,
      go: () => (open ? climb(n) : deny()),
    };
  }).reverse();
  return j.crowned ? [door, ...floors] : floors;
}
