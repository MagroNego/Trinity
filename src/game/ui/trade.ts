/** As linhas das telas de compra, venda, equipamento, igreja e torre: o que cada uma diz e o que faz. Só contas e texto, sem página. */
import { FLASK } from '../skills';
import { FOLK, type NeighborId } from '../folk';
import {
  BODY, buy, buyFlasks, choices, equip, freePoints, type Gift, type Item, type ItemId, itemOf, ITEMS, type Journey, type Kind, lacks, levelUp, type Loot, LOOT, LOOTS, type Might, might, PER_LEVEL, PER_SKILL, sell, type Skill, SKILLS, SLOTS, TOP_LEVEL, TOP_SKILL, toNext, tune, wear, wornOf,
} from '../journey';
import { FLOORS } from '../tower';

export interface Row {
  name: string;
  about: string | (() => string);
  go?: () => void;
  turn?: (d: 1 | -1) => void;
  value?: () => string;
  /** O que fica entre o nome e o valor: o efeito de um item, por exemplo. */
  mid?: () => string;
  /** Apagada: não dá para usar agora. */
  off?: () => boolean;
  /** O item que esta linha mostra na vitrine; `null` é um lugar vazio. */
  item?: () => ItemId | null;
  /** O que mais cabe ali, com o da vez marcado. */
  others?: () => string;
}
/** O que as linhas pedem à tela: avisar que algo mudou, ou que não deu. */
export interface Desk { journey: Journey; done(): void; deny(): void }

const pct = (v: number) => `${Math.round(v * 100)}%`, num = (v: number) => v.toFixed(2).replace('.', ',');
export const coins = (n: number) => `<span class="moedas">${n}</span>`;
export const sparks = (n: number | string) => `<span class="centelhas">${n}</span>`;
export const many = (l: Loot, n: number) => `${n} ${(n === 1 ? LOOT[l].name : LOOT[l].many).toLowerCase()}`;
const list = (all: readonly string[]) => (all.length > 1 ? `${all.slice(0, -1).join(', ')} e ${all.at(-1)}` : all[0] ?? '');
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
export const KIND_NAMES: Readonly<Record<Kind, string>> = { amuleto: 'Amuleto', anel: 'Anel', armadura: 'Armadura', encaixe: 'Encaixe da foice' };
/** O herói numa linha: nível, vida, dano e quanto do dano chega. */
export function sums(j: Journey): string {
  const m = might(j), cut = 1 - m.taken;
  return [`nível ${j.level}`, `vida ${m.life}`, `dano ${num(m.power)}x`, `crítico ${pct(m.crit)}`, `dano recebido ${cut ? `-${pct(cut)}` : 'inteiro'}`].map((t) => `<span>${t}</span>`).join('');
}

const KIND_ONE = { amuleto: 'um amuleto', anel: 'dois anéis', armadura: 'uma armadura', encaixe: 'dois encaixes' } as const;
/** Compra; se já é dele, veste ou tira. */
function itemRow({ journey: j, done, deny }: Desk, item: Item & { id: ItemId }): Row {
  const { id, name, kind } = item, mine = () => j.owned.includes(id);
  return {
    name, item: () => id, off: () => !mine() && !!lacks(j, id),
    value: () => (j.worn.includes(id) ? '<b class="usa">usando</b>' : mine() ? 'guardado' : coins(item.price)),
    about() {
      if (mine()) return `${item.about}\n${j.worn.includes(id) ? 'Confirme para tirar.' : `Confirme para usar.${wornOf(j, kind).length >= SLOTS[kind] ? ` Dá para usar ${KIND_ONE[kind]}: sai o mais antigo.` : ''}`}`;
      const miss = lacks(j, id), asks = pieces(item.needs ?? {});
      return `${item.about}${asks.length ? ` Pede também ${list(asks)}.` : ''}\n${miss ? `Falta: ${list([...(miss.coins ? [`${miss.coins} moedas`] : []), ...pieces(miss.loot)])}.` : 'Confirme para comprar.'}`;
    },
    go() { if (mine()) { wear(j, id); done(); } else if (buy(j, id)) done(); else deny(); },
  };
}
/** Frascos de luar, aos montes: numa luta sem parar vão uns vinte por minuto. */
function flaskRow({ journey: j, done, deny }: Desk, n: 10 | 50 | 200): Row {
  const price = n * FLASK.price, full = () => j.flasks + n > FLASK.most;
  return {
    name: { 10: 'Dez frascos de luar', 50: 'Cinquenta frascos', 200: 'Duzentos frascos' }[n], off: () => full() || j.coins < price, value: () => coins(price),
    about: () => `Cada um devolve ${FLASK.moon} de lua na hora, e a lanterna bebe sozinha quando ela cai abaixo do risco.\n${full() ? `Não cabem mais: leva ${j.flasks} de ${FLASK.most}.` : j.coins < price ? `Leva ${j.flasks}. Falta: ${price - j.coins} moedas.` : `Leva ${j.flasks}. Confirme para comprar.`}`,
    go() { if (buyFlasks(j, n)) done(); else deny(); },
  };
}
/** Tudo o que alguém vende, e a porta para vender. */
export function shopRows(desk: Desk, who: NeighborId, toSell: () => void): Row[] {
  const kinds = FOLK[who].sells ?? [];
  return [
    ...(FOLK[who].flasks ? ([10, 50, 200] as const).map((n) => flaskRow(desk, n)) : []),
    ...ITEMS.filter((i) => (kinds as readonly string[]).includes(i.kind)).map((i) => itemRow(desk, i)),
    { name: 'Vender despojos', about: 'O que os caídos deixaram vira moeda aqui.', value: () => { const n = worth(desk.journey); return n ? `vale ${coins(n)}` : 'bolsa vazia'; }, go: toSell },
  ];
}
const worth = (j: Journey) => LOOTS.reduce((n, l) => n + j.bag[l] * LOOT[l].price, 0);
export function sellRows({ journey: j, done, deny }: Desk): Row[] {
  const wanted = (l: Loot) => ITEMS.filter((i: Item) => i.needs?.[l] && !j.owned.includes(i.id as ItemId)).map((i) => i.name);
  return [
    ...LOOTS.map((l): Row => ({
      name: LOOT[l].name, off: () => !j.bag[l], mid: () => `${LOOT[l].price} cada`, value: () => (j.bag[l] ? `tem ${j.bag[l]}` : 'nenhum'),
      about: () => { const w = wanted(l); return `${LOOT[l].about}\n${w.length ? `Ainda serve para fazer ${list(w)}.` : 'Nenhum artesão pede mais isto.'}`; },
      go() { if (sell(j, l, 1)) done(); else deny(); },
    })),
    { name: 'Vender tudo', about: 'Esvazia a bolsa. Os artesãos pedem alguns despojos em troca do trabalho: confira antes.', off: () => !worth(j), value: () => coins(worth(j)), go() { if (!worth(j)) return deny(); for (const l of LOOTS) sell(j, l, j.bag[l]); done(); } },
  ];
}
const PLACES: Readonly<Record<Kind, readonly [names: readonly string[], maker: string]>> = {
  amuleto: [['Pescoço'], 'Mirela faz amuletos no refúgio.'], armadura: [['Peito'], 'Bastião faz armaduras no refúgio.'],
  anel: [['Anel da lanterna', 'Anel da foice'], 'Mirela faz anéis no refúgio.'], encaixe: [['Encaixe da lâmina', 'Encaixe do cabo'], 'Noa faz encaixes para a foice no refúgio.'],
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
  const bag: Row = {
    name: 'Bolsa', value: () => { const n = LOOTS.reduce((k, l) => k + j.bag[l], 0); return n ? `${n} ${n > 1 ? 'despojos' : 'despojo'}` : 'vazia'; },
    about: () => { const all = pieces(j.bag); return `${all.length ? `Leva ${list(all)}.` : 'Nada ainda: o que os caídos deixam no chão, a lanterna colhe.'}\nOs lojistas do refúgio compram, e pedem alguns em troca do trabalho.`; },
  };
  return [...rows, bag];
}

const SKILL_WORDS: Readonly<Record<Skill, readonly [name: string, about: string]>> = {
  foice: ['Ceifa', 'Os cortes da foice, que devolvem a lua.'], aparo: ['Aparar e guardar', 'A janela para desviar e a força do contra-ataque.'],
  encalco: ['Encalço', 'Corre até o alvo e corta.'], chute: ['Chute Ruptor', 'Corta a volta de um golpe e interrompe o dos outros.'], preamar: ['Preamar', 'O golpe que sobe do chão e ergue quem não é pesado.'],
  condensacao: ['Condensação', 'A explosão que esmaga quem está no ar.'], colheita: ['Colheita', 'Os giros para a frente, e os de volta.'], caca: ['Caça às Bruxas', 'O golpe que se enche por um segundo e meio.'], marca: ['Marca da Caçada', 'O tiro que enfraquece.'], vazante: ['Vazante', 'O giro e a rasteira que derruba.'], crescente: ['Crescente', 'A lua fina que atravessa a linha.'],
  constelacao: ['Constelação', 'As marcas que estouram juntas.'], eclipse: ['Eclipse', 'O sol negro que puxa todos.'], encanto: ['Lâmina acesa', 'A foice acesa pela lanterna.'], lua: ['Lua cheia', 'A lua inteira, de uma vez.'],
};
const OLD = { crescente: 1, constelacao: 1, eclipse: 1, encanto: 1, lua: 1 };
/** O que um poder faz no nível `n`. */
export function skillText(s: Skill, n: number): string {
  const up = n - 1;
  if (s === 'foice') return `dano +${pct(up * PER_SKILL.blade)}`;
  if (s === 'aparo') return `janela +${Math.round(up * PER_SKILL.window * 1000)} ms, contra-ataque +${pct(up * PER_SKILL.riposte)}`;
  if (!(s in OLD)) return `dano +${pct(up * PER_SKILL.move)}, recarga -${pct(up * PER_SKILL.quick)}${s === 'marca' ? `, dura +${pct(up * PER_SKILL.long)}` : ''}${s === 'colheita' && up >= PER_SKILL.leechFrom ? `, e a de volta devolve ${pct(PER_SKILL.leech)} do dano em vida` : ''}`;
  return `${s === 'encanto' ? 'força' : 'dano'} +${pct(up * PER_SKILL.spell)}, descanso -${pct(up * PER_SKILL.rest)}`;
}
/** Subir de nível e repartir os pontos. */
export function churchRows({ journey: j, done, deny }: Desk): Row[] {
  const row = (s: Skill): Row => {
    const [name, about] = SKILL_WORDS[s], by = (d: 1 | -1) => { if (tune(j, s, d)) done(); else deny(); };
    return {
      name, turn: by, go: () => by(1), off: () => j.skills[s] === 1 && freePoints(j) < 1, mid: () => (j.skills[s] > 1 ? skillText(s, j.skills[s]) : ''),
      value: () => `<span class="cheia">${'8 '.repeat(j.skills[s])}</span><span class="vazia">${'. '.repeat(TOP_SKILL - j.skills[s])}</span>`,
      about: () => `${about} ${j.skills[s] < TOP_SKILL ? `Próximo nível: ${skillText(s, j.skills[s] + 1)}.` : 'Não há mais o que aprender.'}\n${freePoints(j) ? `Você tem ${freePoints(j)} ${freePoints(j) > 1 ? 'pontos livres' : 'ponto livre'}.` : 'Cada nível dá um ponto.'} Tirar um ponto o devolve, sem custo.`,
    };
  };
  return [
    {
      name: 'Subir de nível', off: () => j.level >= TOP_LEVEL || j.sparks < toNext(j.level), mid: () => (j.level < TOP_LEVEL ? `nível ${j.level} para ${j.level + 1}` : `nível ${j.level}, o último`), value: () => (j.level < TOP_LEVEL ? sparks(toNext(j.level)) : ''),
      about: () => (j.level >= TOP_LEVEL ? 'Não há mais degrau acima deste.' : `Cada nível dá ${PER_LEVEL.life} de vida, ${pct(PER_LEVEL.power)} de dano e um ponto de poder.\n${j.sparks < toNext(j.level) ? `Faltam ${toNext(j.level) - j.sparks} centelhas: cada caído deixa algumas.` : 'Confirme para acender.'}`),
      go() { if (levelUp(j)) done(); else deny(); },
    },
    ...SKILLS.map(row),
  ];
}
/** Os andares, com o topo em cima: a lista tem a forma da torre. */
export function towerRows({ journey: j, deny }: Desk, climb: (floor: number) => void): Row[] {
  return FLOORS.map((f, i): Row => {
    const n = i + 1, open = n <= j.floor, beaten = n < j.floor || j.crowned;
    return {
      name: open ? f.name : 'Fechado', off: () => !open, mid: () => (open ? f.guard.name : ''), value: () => `${beaten ? '<b class="usa">vencido</b>  ' : ''}${f.numeral}`,
      about: open ? `${f.line}\n${beaten ? 'Já foi seu. Quem o guarda voltou.' : `Quem guarda: ${f.guard.line}.`}` : `A escada só se abre para quem vencer o andar de baixo.`,
      go: () => (open ? climb(n) : deny()),
    };
  }).reverse();
}
