/** As linhas das telas de compra, venda, mochila, igreja e torre: o que cada uma diz e o que faz. Só contas e texto, sem página. */
import { FOLK, type NeighborId } from '../folk';
import {
  buy, freePoints, type Gift, type Item, type ItemId, ITEMS, type Journey, lacks, levelUp, type Loot, LOOT, LOOTS, might, PER_LEVEL, PER_SKILL, sell, type Skill, SKILLS, SLOTS, TOP_LEVEL, TOP_SKILL, toNext, tune, wear, wornOf,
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
  if (g.magic) all.push(`magias +${pct(g.magic)}`);
  if (g.heavy) all.push(`golpes pesados +${pct(g.heavy)}`);
  if (g.riposte) all.push(`contra-ataque +${pct(g.riposte)}`);
  if (g.moon) all.push(`luar +${pct(g.moon)}`);
  if (g.thirst) all.push(`+${g.thirst} de vida por caído`);
  if (g.links) all.push(`+${g.links} investida`);
  return all.join(', ');
}
/** O herói numa linha: nível, vida, dano e quanto do dano chega. */
export function sums(j: Journey): string {
  const m = might(j), cut = 1 - m.taken;
  return [`nível ${j.level}`, `vida ${m.life}`, `dano ${num(m.power)}x`, `dano recebido ${cut ? `-${pct(cut)}` : 'inteiro'}`].map((t) => `<span>${t}</span>`).join('');
}

const KIND_ONE = { amuleto: 'um amuleto', anel: 'dois anéis', armadura: 'uma armadura', encaixe: 'dois encaixes' } as const;
/** Compra; se já é dele, veste ou tira. */
function itemRow({ journey: j, done, deny }: Desk, item: Item & { id: ItemId }): Row {
  const { id, name, kind } = item, mine = () => j.owned.includes(id);
  return {
    name, mid: () => giftText(item), off: () => !mine() && !!lacks(j, id),
    value: () => (j.worn.includes(id) ? '<b class="usa">usando</b>' : mine() ? 'guardado' : coins(item.price)),
    about() {
      if (mine()) return `${item.about}\n${j.worn.includes(id) ? 'Confirme para tirar.' : `Confirme para usar.${wornOf(j, kind).length >= SLOTS[kind] ? ` Dá para usar ${KIND_ONE[kind]}: sai o mais antigo.` : ''}`}`;
      const miss = lacks(j, id), asks = pieces(item.needs ?? {});
      return `${item.about}${asks.length ? ` Pede também ${list(asks)}.` : ''}\n${miss ? `Falta: ${list([...(miss.coins ? [`${miss.coins} moedas`] : []), ...pieces(miss.loot)])}.` : 'Confirme para comprar.'}`;
    },
    go() { if (mine()) { wear(j, id); done(); } else if (buy(j, id)) done(); else deny(); },
  };
}
/** Tudo o que alguém vende, e a porta para vender. */
export function shopRows(desk: Desk, who: NeighborId, toSell: () => void): Row[] {
  const kinds = FOLK[who].sells ?? [];
  return [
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
/** O que ele carrega. Dá para trocar em qualquer lugar. */
export function packRows(desk: Desk): Row[] {
  const { journey: j } = desk, mine = ITEMS.filter((i) => j.owned.includes(i.id));
  const bag: Row = { name: 'Despojos', about: 'Os lojistas do refúgio compram, e pedem alguns em troca do trabalho.', value: () => { const all = pieces(j.bag); return all.length ? all.join(', ') : 'nenhum'; } };
  return [...mine.map((i) => itemRow(desk, i)), bag];
}

const SKILL_WORDS: Readonly<Record<Skill, readonly [name: string, about: string]>> = {
  foice: ['Golpes da foice', 'A lâmina, em qualquer sequência.'], aparo: ['Aparar', 'A janela para desviar e a força do contra-ataque.'], crescente: ['Crescente', 'A lua fina que atravessa a linha.'],
  constelacao: ['Constelação', 'As marcas que estouram juntas.'], eclipse: ['Eclipse', 'O sol negro que puxa todos.'], encanto: ['Lâmina acesa', 'A foice acesa pela lanterna.'], lua: ['Lua cheia', 'A lua inteira, de uma vez.'],
};
/** O que um poder faz no nível `n`. */
export function skillText(s: Skill, n: number): string {
  const up = n - 1;
  if (s === 'foice') return `dano +${pct(up * PER_SKILL.blade)}`;
  if (s === 'aparo') return `janela +${Math.round(up * PER_SKILL.window * 1000)} ms, contra-ataque +${pct(up * PER_SKILL.riposte)}`;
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
