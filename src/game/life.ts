/**
 * O ofício: colher pelo caminho, plantar em casa, cozinhar, fazer ferramenta e amuleto, e a árvore de maestria que melhora tudo isso. Só contas, sem
 * tela e sem cenário. Onde ficam a casa e os lugares de coleta está em `src/world/gather.ts`; quem desenha é `realms/lar.ts`.
 *
 * O que depende de sorte recebe o dado de fora (`roll`, de 0 a 1): o jogo passa `Math.random`, e os testes passam o número que quiserem.
 */
import { CHARMS, type CharmId, charmId, type CharmItemId, charmOf, type HomeCharm, rise } from './charms';
import type { Journey, Loot, Rank } from './journey';
import { type Good, HOME_GOODS, type HomeGood, LARDER, PANTRY } from './pantry';

// ---------------------------------------------------------------------------------------------------- o que se colhe

export type Biome = 'bosque' | 'vila' | 'passo' | 'cidade' | 'crowford' | 'roca';
/** Que tipo de coisa é: diz a ferramenta, quanto se demora e o gesto. */
export type Stuff = 'arvore' | 'erva' | 'arbusto' | 'fruta' | 'pedra' | 'minerio';
export type Raw =
  | 'betula' | 'salvia' | 'amora' | 'castanha' | 'pederneira'
  | 'salgueiro' | 'hortela' | 'cogumelo' | 'ardosia'
  | 'pinho' | 'mirtilo' | 'liquen' | 'ferrofrio'
  | 'platano' | 'cevada' | 'lupulo' | 'malaquita'
  | 'teixo' | 'anis' | 'azevinho' | 'quartzo'
  | 'trigo' | 'abobora' | 'alho' | 'camomila';
export interface RawDef {
  readonly name: string; readonly many: string; readonly stuff: Stuff; readonly biome: Biome; readonly rank: Rank; readonly about: string;
  /** Quanto pagam por um. */
  readonly price: number;
  /** Segundos de jogo para crescer num canteiro. Sem isto, não se planta. */
  readonly grow?: number;
  /** Quanto a Firmina cobra por uma muda. */
  readonly sprig?: number;
}
export const RAW: Readonly<Record<Raw, RawDef>> = {
  // Bosque: outono parado, tudo maduro há vinte anos.
  betula: { name: 'Lenha de bétula', many: 'Lenhas de bétula', stuff: 'arvore', biome: 'bosque', rank: 'comum', price: 2, about: 'Branca por fora, com as marcas pretas de sempre. Pega fogo até molhada.' },
  salvia: { name: 'Sálvia', many: 'Sálvias', stuff: 'erva', biome: 'bosque', rank: 'comum', price: 2, grow: 420, about: 'Folha de veludo, meio prateada. Cheira a cozinha de avó.' },
  amora: { name: 'Amora', many: 'Amoras', stuff: 'arbusto', biome: 'bosque', rank: 'comum', price: 2, grow: 540, about: 'Madura há vinte anos, e ainda não passou do ponto.' },
  castanha: { name: 'Castanha', many: 'Castanhas', stuff: 'fruta', biome: 'bosque', rank: 'comum', price: 2, about: 'Cai do pé dentro de uma casca de espinho. Pise primeiro, pegue depois.' },
  pederneira: { name: 'Pederneira', many: 'Pederneiras', stuff: 'pedra', biome: 'bosque', rank: 'comum', price: 2, about: 'Bate uma na outra e sai faísca.' },
  // Vila da Chuva: o que gosta de água.
  salgueiro: { name: 'Vara de salgueiro', many: 'Varas de salgueiro', stuff: 'arvore', biome: 'vila', rank: 'comum', price: 3, about: 'Verga e não quebra. Na vila se faz cesto com ela.' },
  hortela: { name: 'Hortelã da chuva', many: 'Hortelãs da chuva', stuff: 'erva', biome: 'vila', rank: 'comum', price: 3, grow: 480, about: 'Nasce embaixo das goteiras. Cada casa da vila tem um pé.' },
  cogumelo: { name: 'Cogumelo de telhado', many: 'Cogumelos de telhado', stuff: 'arbusto', biome: 'vila', rank: 'comum', price: 3, grow: 540, about: 'Nove anos de telha molhada dão nisso. O chapéu é azul, e se come.' },
  ardosia: { name: 'Ardósia', many: 'Ardósias', stuff: 'pedra', biome: 'vila', rank: 'comum', price: 4, about: 'Abre em folhas, como um livro. É com ela que cobrem as casas.' },
  // Passo da Nevasca: pouca coisa, e teimosa.
  pinho: { name: 'Pinho do Passo', many: 'Pinhos do Passo', stuff: 'arvore', biome: 'passo', rank: 'incomum', price: 5, about: 'Madeira cheia de resina. Estala no fogo e esquenta o dobro.' },
  mirtilo: { name: 'Mirtilo da neve', many: 'Mirtilos da neve', stuff: 'arbusto', biome: 'passo', rank: 'incomum', price: 5, grow: 780, about: 'Azul-escuro, coberto de geada. Guarda o doce para quem aguenta o frio.' },
  liquen: { name: 'Líquen branco', many: 'Líquens brancos', stuff: 'erva', biome: 'passo', rank: 'incomum', price: 5, grow: 720, about: 'Cresce um dedo por ano, agarrado na pedra. Seco, vira chá contra o frio.' },
  ferrofrio: { name: 'Ferro frio', many: 'Ferros frios', stuff: 'minerio', biome: 'passo', rank: 'incomum', price: 6, about: 'Um ferro que nunca esquenta na mão. Os cobradores do pedágio gostavam dele.' },
  // Montferraz: o que cresce perto de cano quente, e o cobre de tudo.
  platano: { name: 'Plátano de rua', many: 'Plátanos de rua', stuff: 'arvore', biome: 'cidade', rank: 'incomum', price: 5, about: 'A casca solta em placas, de tanta fuligem. É a árvore de calçada de Montferraz.' },
  cevada: { name: 'Cevada brava', many: 'Cevadas bravas', stuff: 'erva', biome: 'cidade', rank: 'incomum', price: 5, grow: 660, about: 'Torrada, é o café deles.' },
  lupulo: { name: 'Lúpulo de muro', many: 'Lúpulos de muro', stuff: 'arbusto', biome: 'cidade', rank: 'incomum', price: 6, grow: 840, about: 'Sobe pelos canos, porque é quente. A flor parece uma pinha verde.' },
  malaquita: { name: 'Cobre verde', many: 'Cobres verdes', stuff: 'minerio', biome: 'cidade', rank: 'incomum', price: 7, about: 'Pedra verde, com cobre dentro. Os canos da cidade saíram daqui.' },
  // Crowford: neve, estrela e carta.
  teixo: { name: 'Teixo', many: 'Teixos', stuff: 'arvore', biome: 'crowford', rank: 'rara', price: 9, about: 'Madeira vermelha e muito velha. As varas do Instituto são todas de teixo.' },
  anis: { name: 'Anis-estrela', many: 'Anises-estrela', stuff: 'fruta', biome: 'crowford', rank: 'rara', price: 10, grow: 1080, about: 'Oito pontas, uma semente em cada. A Odete conta antes de pôr na massa.' },
  azevinho: { name: 'Azevinho', many: 'Azevinhos', stuff: 'arbusto', biome: 'crowford', rank: 'rara', price: 9, about: 'Folha de espinho e fruta vermelha. É de enfeitar porta: não se come.' },
  quartzo: { name: 'Quartzo de estrela', many: 'Quartzos de estrela', stuff: 'minerio', biome: 'crowford', rank: 'rara', price: 12, about: 'No escuro, tem uma luz pequena dentro. Conte até nove, e ela pisca.' },
  // O que só dá em casa.
  trigo: { name: 'Trigo', many: 'Trigos', stuff: 'erva', biome: 'roca', rank: 'comum', price: 2, grow: 240, sprig: 6, about: 'Este não murcha: a foicinha não tem lua nenhuma dentro.' },
  camomila: { name: 'Camomila', many: 'Camomilas', stuff: 'erva', biome: 'roca', rank: 'comum', price: 2, grow: 300, sprig: 9, about: 'Para dormir. Ou para lutar mais calmo.' },
  alho: { name: 'Alho', many: 'Alhos', stuff: 'erva', biome: 'roca', rank: 'comum', price: 2, grow: 420, sprig: 10, about: 'Vai em tudo. Diz a Firmina que até em torta.' },
  abobora: { name: 'Abóbora', many: 'Abóboras', stuff: 'fruta', biome: 'roca', rank: 'comum', price: 4, grow: 720, sprig: 16, about: 'Demora, mas uma enche a panela.' },
};
export const RAWS = Object.keys(RAW) as readonly Raw[];
/** Um nome no meio de uma frase: só a primeira letra desce, porque o Passo é nome de lugar. */
export const low = (name: string): string => name.charAt(0).toLowerCase() + name.slice(1);
export const isRaw = (id: unknown): id is Raw => typeof id === 'string' && id in RAW;
/** O que dá para plantar, do mais rápido ao mais demorado. */
export const CROPS: readonly Raw[] = RAWS.filter((r) => RAW[r].grow).sort((a, b) => RAW[a].grow! - RAW[b].grow!);
export const SPRIGS: readonly Raw[] = RAWS.filter((r) => RAW[r].sprig);

// ------------------------------------------------------------------------------------------------------- as ferramentas

export type Tool = 'machado' | 'foicinha' | 'alviao' | 'enxada';
export const TOOLS = ['machado', 'foicinha', 'alviao', 'enxada'] as const satisfies readonly Tool[];
export type ToolLevel = 0 | 1 | 2 | 3;
/** Uma ferramenta num nível, para a vitrine e o desenho. */
export type ToolArt = `${Tool}-${1 | 2 | 3}`;
export const TOOL: Readonly<Record<Tool, { readonly name: string; readonly about: string; readonly does: string }>> = {
  machado: { name: 'Machado', about: 'De um lado corta, do outro racha.', does: 'corta madeira' },
  foicinha: { name: 'Foicinha', about: 'De cabo curto, sem lua nenhuma. Com ela a planta não murcha.', does: 'colhe ervas, arbustos e frutas' },
  alviao: { name: 'Picareta', about: 'Pesada na ida e leve na volta.', does: 'quebra pedras e minérios' },
  enxada: { name: 'Enxada', about: 'Quem cortava trigo dos outros agora tem o seu.', does: 'planta e colhe na sua terra' },
};
export const MAKES = ['', 'de ferro', 'temperada', 'de adamantita'] as const;
export const toolArt = (t: Tool, level: ToolLevel): ToolArt => `${t}-${Math.max(1, level) as 1 | 2 | 3}`;
const KIT: Readonly<Record<Stuff, Tool>> = { arvore: 'machado', erva: 'foicinha', arbusto: 'foicinha', fruta: 'foicinha', pedra: 'alviao', minerio: 'alviao' };
export const toolFor = (r: Raw): Tool => KIT[RAW[r].stuff];
/** De que nível para cima a ferramenta dá conta do que há em cada canto. */
export const HARD: Readonly<Record<Biome, 1 | 2 | 3>> = { roca: 1, bosque: 1, vila: 1, passo: 2, cidade: 2, crowford: 3 };
/** O que custa cada nível: o primeiro se compra no Refúgio, e os outros se fazem na bancada de casa. */
export interface Bill { readonly coins?: number; readonly raw?: Partial<Record<Raw, number>>; readonly loot?: Partial<Record<Loot, number>> }
export const TOOL_BILLS: Readonly<Record<Tool, readonly [Bill, Bill, Bill]>> = {
  machado: [{ coins: 90 }, { coins: 450, raw: { betula: 14, ardosia: 10 }, loot: { placa: 3 } }, { coins: 1900, raw: { pinho: 14, malaquita: 12 }, loot: { adamantita: 1 } }],
  foicinha: [{ coins: 60 }, { coins: 380, raw: { salgueiro: 12, pederneira: 10 }, loot: { placa: 3 } }, { coins: 1700, raw: { platano: 12, ferrofrio: 14 }, loot: { adamantita: 1 } }],
  alviao: [{ coins: 110 }, { coins: 500, raw: { betula: 10, pederneira: 14 }, loot: { placa: 4 } }, { coins: 2100, raw: { platano: 12, ferrofrio: 16 }, loot: { adamantita: 1 } }],
  enxada: [{ coins: 70 }, { coins: 420, raw: { salgueiro: 10, ardosia: 12 }, loot: { placa: 3 } }, { coins: 1800, raw: { pinho: 12, malaquita: 14 }, loot: { adamantita: 1 } }],
};

// ------------------------------------------------------------------------------------------------------------ a maestria

export type Branch = 'coleta' | 'terra' | 'cozinha' | 'bancada';
export type Talent = 'mao' | 'jeito' | 'olho' | 'canteiros' | 'adubo' | 'fartura' | 'fogo' | 'panela' | 'caderno' | 'medida' | 'freguesia';
export interface TalentDef { readonly name: string; readonly branch: Branch; readonly top: number; /** O que precisa ter ao menos um ponto antes. */ readonly after?: Talent; /** O que cada ponto dá. */ readonly each: number; readonly about: (n: number) => string }
const pct = (v: number) => `${Math.round(v * 100)}%`;
export const TALENTS: Readonly<Record<Talent, TalentDef>> = {
  mao: { name: 'Mão cheia', branch: 'coleta', top: 3, each: 0.12, about: (n) => `${pct(n)} de chance de colher um a mais.` },
  jeito: { name: 'Jeito', branch: 'coleta', top: 3, after: 'mao', each: 0.12, about: (n) => `A coleta leva ${pct(n)} menos tempo.` },
  olho: { name: 'Olho de mateiro', branch: 'coleta', top: 3, after: 'jeito', each: 0.1, about: (n) => `O que se colhe volta a nascer ${pct(n)} mais cedo.` },
  canteiros: { name: 'Mais terra', branch: 'terra', top: 3, each: 2, about: (n) => `${n} canteiros a mais na sua terra.` },
  adubo: { name: 'Terra adubada', branch: 'terra', top: 3, after: 'canteiros', each: 0.1, about: (n) => `O que se planta cresce ${pct(n)} mais depressa.` },
  fartura: { name: 'Fartura', branch: 'terra', top: 3, after: 'adubo', each: 0.25, about: (n) => `${pct(n)} de chance de o canteiro dar um a mais.` },
  fogo: { name: 'Fogo baixo', branch: 'cozinha', top: 3, each: 0.1, about: (n) => `O que você cozinha faz efeito por ${pct(n)} mais tempo.` },
  panela: { name: 'Panela funda', branch: 'cozinha', top: 3, after: 'fogo', each: 0.12, about: (n) => `${pct(n)} de chance de sair uma porção a mais.` },
  caderno: { name: 'Caderno de receitas', branch: 'cozinha', top: 2, after: 'panela', each: 1, about: (n) => (n > 1 ? 'Ensina o Banquete da colheita e o Licor do ceifeiro.' : 'Ensina o Banquete da colheita.') },
  medida: { name: 'Boa medida', branch: 'bancada', top: 3, each: 0.1, about: (n) => `Ferramentas e amuletos pedem ${pct(n)} menos material. A chance de subir de nível não muda.` },
  freguesia: { name: 'Freguesia', branch: 'bancada', top: 3, after: 'medida', each: 0.1, about: (n) => `O que você colhe e os amuletos se vendem por ${pct(n)} mais.` },
};
export const TALENT_IDS = Object.keys(TALENTS) as readonly Talent[];
export const BRANCHES: Readonly<Record<Branch, string>> = { coleta: 'Coleta', terra: 'Terra', cozinha: 'Cozinha', bancada: 'Bancada' };
/** O ofício vai até aqui. Cada nível depois do primeiro dá um broto para a árvore; ela pede mais do que há, e por isso se escolhe. */
export const TOP_CRAFT = 25;
/** Quanto falta para sair do nível `level`. */
export const toNextCraft = (level: number): number => Math.round(20 * level ** 1.5);
/** O que cada coisa ensina. */
export const LESSON = { gather: 2, bed: 4, cook: 4, tool: 20, charm: 14, rise: [0, 10, 25, 80], crack: 6 } as const;

// -------------------------------------------------------------------------------------------------------------- guardar

/** Um canteiro com alguma coisa: o quê, e desde quando. */
export interface Bed { readonly crop: Raw; readonly at: number }
export const BEDS = { first: 6, most: 12 } as const;
export interface Life {
  raw: Record<Raw, number>;
  tools: Record<Tool, ToolLevel>;
  /** Tudo o que o ofício já ensinou. O nível sai daqui. */
  xp: number;
  learned: Record<Talent, number>;
  beds: (Bed | null)[];
  /** O que já foi colhido e ainda não voltou: quando volta, e quantas vezes já foi colhido. */
  picked: Record<string, readonly [back: number, turns: number]>;
  /** As receitas que só se aprendem com alguém, e que alguém já ensinou. */
  taught: HomeGood[];
}
const each = <K extends string, V>(keys: readonly K[], v: V) => Object.fromEntries(keys.map((k) => [k, v])) as Record<K, V>;
export const freshLife = (): Life => ({ raw: each(RAWS, 0), tools: each(TOOLS, 0 as ToolLevel), xp: 0, learned: each(TALENT_IDS, 0), beds: Array.from({ length: BEDS.most }, () => null), picked: {}, taught: [] });
/** Quantos de cada coisa cabem. */
export const CRATE = 999;
/**
 * O relógio da roça e do que volta a nascer: segundos de jogo, sem contar menu nem jogo fechado. É o único lugar que sabe de onde ele vem: quando
 * houver dia e noite, troca-se aqui.
 */
export const clockOf = (j: Journey): number => j.time;
export function restoreLife(j: Journey, old: Partial<Life> | undefined): Life {
  const l = freshLife(), whole = (v: unknown, most: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(0, Math.floor(v))) : 0);
  if (!old || typeof old !== 'object') return l;
  for (const r of RAWS) l.raw[r] = whole(old.raw?.[r], CRATE);
  for (const t of TOOLS) l.tools[t] = whole(old.tools?.[t], 3) as ToolLevel;
  l.xp = whole(old.xp, 1e7);
  if (Array.isArray(old.taught)) l.taught = HOME_GOODS.filter((g) => old.taught!.includes(g));
  for (const t of TALENT_IDS) l.learned[t] = whole(old.learned?.[t], TALENTS[t].top);
  // Pontos que não se ganharam, ou um galho sem o que o segura: a árvore volta a ser broto, e os pontos voltam para a mão.
  if (sprouts(l) < 0 || TALENT_IDS.some((t) => l.learned[t] && TALENTS[t].after && !l.learned[TALENTS[t].after!])) l.learned = each(TALENT_IDS, 0);
  const now = clockOf(j);
  if (Array.isArray(old.beds)) l.beds = l.beds.map((_, i) => { const b = old.beds![i]; return b && isRaw(b.crop) && RAW[b.crop].grow && typeof b.at === 'number' && Number.isFinite(b.at) ? { crop: b.crop, at: Math.min(now, Math.max(0, b.at)) } : null; });
  if (old.picked && typeof old.picked === 'object') for (const [id, p] of Object.entries(old.picked).slice(0, 400)) if (id.length < 24 && Array.isArray(p) && p.every((n) => typeof n === 'number' && Number.isFinite(n))) l.picked[id] = [Math.min(now + 3600, p[0]!), whole(p[1], 1e6)];
  return l;
}

export function craftLevel(xp: number): { readonly level: number; readonly have: number; readonly need: number } {
  let level = 1, left = xp;
  while (level < TOP_CRAFT && left >= toNextCraft(level)) left -= toNextCraft(level++);
  return { level, have: left, need: level < TOP_CRAFT ? toNextCraft(level) : 0 };
}
export const levelOf = (l: Life): number => craftLevel(l.xp).level;
/** Brotos ainda não gastos. */
export const sprouts = (l: Life): number => levelOf(l) - 1 - TALENT_IDS.reduce((n, t) => n + l.learned[t], 0);
export const has = (l: Life, t: Talent): number => l.learned[t] * TALENTS[t].each;
/** Aprende algo novo. Verdadeiro se subiu de nível. */
export function learnt(l: Life, xp: number): boolean { const was = levelOf(l); l.xp += xp; return levelOf(l) > was; }
/** Por que este ponto não pode ser posto ou tirado; nulo, pode. */
export function stuck(l: Life, t: Talent, by: 1 | -1): 'cheio' | 'vazio' | 'sem broto' | 'falta o de baixo' | 'segura outro' | null {
  const { top, after } = TALENTS[t], n = l.learned[t];
  if (by > 0) return n >= top ? 'cheio' : after && !l.learned[after] ? 'falta o de baixo' : sprouts(l) < 1 ? 'sem broto' : null;
  return !n ? 'vazio' : n === 1 && TALENT_IDS.some((o) => TALENTS[o].after === t && l.learned[o]) ? 'segura outro' : null;
}
export function graft(l: Life, t: Talent, by: 1 | -1): boolean { if (stuck(l, t, by)) return false; l.learned[t] += by; return true; }

// ------------------------------------------------------------------------------------------------------------- a coleta

/** Um pé, uma árvore ou uma pedra num lugar de coleta. O que nasce nele muda a cada volta. */
export interface Node { readonly id: string; readonly grows: readonly Raw[] }
/** Quanto leva cada coisa, em batidas da ferramenta; quanto dura uma batida; e em quantos segundos volta a nascer. */
export const WORK = { beats: { arvore: 4, erva: 2, arbusto: 2, fruta: 2, pedra: 4, minerio: 4 } as Readonly<Record<Stuff, number>>, beat: 0.56, back: 20, swift: 0.15, sharp: 0.15 } as const;
export const nowGrows = (l: Life, n: Node): Raw => n.grows[(l.picked[n.id]?.[1] ?? 0) % n.grows.length]!;
export const standing = (j: Journey, n: Node): boolean => (j.life.picked[n.id]?.[0] ?? 0) <= clockOf(j);
/** Quantos segundos ele trabalha ali: cai com a ferramenta melhor do que o preciso, e com o jeito. */
export function workTime(l: Life, r: Raw): number {
  const spare = Math.max(0, l.tools[toolFor(r)] - HARD[RAW[r].biome]);
  return WORK.beats[RAW[r].stuff] * WORK.beat * (1 - has(l, 'jeito')) * (1 - WORK.swift * spare);
}
/** O que falta para colher isto: a ferramenta, ou uma melhor. */
export function unfit(l: Life, r: Raw): { readonly tool: Tool; readonly level: 1 | 2 | 3 } | null { const tool = toolFor(r), level = HARD[RAW[r].biome]; return l.tools[tool] >= level ? null : { tool, level }; }
const add = (l: Life, r: Raw, n: number) => { l.raw[r] = Math.min(CRATE, l.raw[r] + n); };
/** Quanto ele tem de um despojo ou de algo que se colhe, e pôr ou tirar da bolsa. */
export const held = (j: Journey, id: Loot | Raw): number => (isRaw(id) ? j.life.raw[id] : j.bag[id]);
export function stash(j: Journey, id: Loot | Raw, n: number): void { if (isRaw(id)) j.life.raw[id] = Math.min(CRATE, Math.max(0, j.life.raw[id] + n)); else j.bag[id] = Math.max(0, j.bag[id] + n); }
export interface Haul { readonly raw: Raw; readonly n: number; readonly up: boolean }
/** Acaba de colher: o que veio, e se o ofício subiu de nível. Nulo, se não havia nada ou falta ferramenta. */
export function gather(j: Journey, node: Node, roll: () => number): Haul | null {
  const l = j.life, r = nowGrows(l, node);
  if (!standing(j, node) || unfit(l, r)) return null;
  const spare = Math.max(0, l.tools[toolFor(r)] - HARD[RAW[r].biome]), n = 1 + (roll() < has(l, 'mao') + WORK.sharp * spare ? 1 : 0);
  add(l, r, n);
  l.picked[node.id] = [clockOf(j) + WORK.back * (1 - has(l, 'olho')), (l.picked[node.id]?.[1] ?? 0) + 1];
  return { raw: r, n, up: learnt(l, LESSON.gather * HARD[RAW[r].biome]) };
}

// --------------------------------------------------------------------------------------------------------------- a roça

export const bedsOf = (l: Life): number => BEDS.first + has(l, 'canteiros');
/** Quantos segundos isto leva para crescer na terra dele. */
export const growth = (l: Life, crop: Raw): number => RAW[crop].grow! * (1 - has(l, 'adubo'));
/** Quanto já cresceu, de 0 a 1. */
export function ripe(j: Journey, i: number): number { const b = j.life.beds[i]; return b ? Math.min(1, Math.max(0, (clockOf(j) - b.at) / growth(j.life, b.crop))) : 0; }
/** Planta um: o que se colhe de uma muda paga ela e sobra. */
export function plant(j: Journey, i: number, crop: Raw): boolean {
  const l = j.life;
  if (i < 0 || i >= bedsOf(l) || l.beds[i] || !RAW[crop].grow || l.raw[crop] < 1 || !l.tools.enxada) return false;
  l.raw[crop]--;
  l.beds[i] = { crop, at: clockOf(j) };
  return true;
}
export function reap(j: Journey, i: number, roll: () => number): Haul | null {
  const l = j.life, b = l.beds[i];
  if (!b || ripe(j, i) < 1 || !l.tools.enxada) return null;
  const n = 2 + l.tools.enxada + (roll() < 0.5 ? 1 : 0) + (roll() < has(l, 'fartura') ? 1 : 0);
  l.beds[i] = null;
  add(l, b.crop, n);
  return { raw: b.crop, n, up: learnt(l, LESSON.bed) };
}
/** Arranca o que ainda está crescendo. A muda volta para a bolsa. */
export function uproot(j: Journey, i: number): boolean { const l = j.life, b = l.beds[i]; if (!b) return false; l.beds[i] = null; add(l, b.crop, 1); return true; }
/** Compra mudas com a Firmina. */
export function buySprig(j: Journey, r: Raw, n = 1): boolean { const price = (RAW[r].sprig ?? Infinity) * n; if (j.coins < price || j.life.raw[r] + n > CRATE) return false; j.coins -= price; add(j.life, r, n); return true; }

// ------------------------------------------------------------------------------------------------------------- a cozinha

export interface Recipe { readonly raw: Partial<Record<Raw, number>>; /** Quantas porções saem. */ readonly makes: number; /** De que nível do ofício em diante. */ readonly level: number; /** Quantos pontos no caderno de receitas. */ readonly page?: number; /** Só se aprende com alguém: quem. Uma página do diário a ensina, com `pay.teaches`. */ readonly from?: string }
export const RECIPES: Readonly<Record<HomeGood, Recipe>> = {
  elixir: { raw: { amora: 4, salvia: 3 }, makes: 2, level: 1 },
  balsamo: { raw: { salvia: 4, salgueiro: 2, betula: 2 }, makes: 2, level: 1, from: 'a Vera' },
  broa: { raw: { castanha: 4, trigo: 3 }, makes: 1, level: 1 },
  ensopado: { raw: { abobora: 2, alho: 2, salvia: 2 }, makes: 1, level: 3 },
  sopa: { raw: { cogumelo: 4, hortela: 3, alho: 2 }, makes: 1, level: 5 },
  xarope: { raw: { pinho: 2, liquen: 3, camomila: 2 }, makes: 2, level: 7 },
  geleia: { raw: { mirtilo: 5, trigo: 3 }, makes: 1, level: 8 },
  gasosa: { raw: { lupulo: 3, cevada: 4, hortela: 2 }, makes: 2, level: 10 },
  cha: { raw: { anis: 3, camomila: 3 }, makes: 2, level: 13 },
  paoestrela: { raw: { anis: 4, trigo: 4, cevada: 2 }, makes: 1, level: 14 },
  banquete: { raw: { abobora: 2, trigo: 3, mirtilo: 3, cogumelo: 3, anis: 2 }, makes: 1, level: 16, page: 1 },
  licor: { raw: { amora: 5, lupulo: 3, anis: 3 }, makes: 2, level: 18, page: 2 },
};
/** O que ainda falta de cada coisa; vazio, dá para fazer. */
export interface Lack { readonly coins: number; readonly raw: Partial<Record<Raw, number>>; readonly loot: Partial<Record<Loot, number>> }
export function lacking(j: Journey, { coins = 0, raw = {}, loot = {} }: Bill): Lack | null {
  const less = <K extends string>(want: Partial<Record<K, number>>, own: Record<K, number>) => Object.fromEntries((Object.entries(want) as [K, number][]).flatMap(([k, n]) => (own[k] < n ? [[k, n - own[k]]] : []))) as Partial<Record<K, number>>;
  const out = { coins: Math.max(0, coins - j.coins), raw: less(raw, j.life.raw), loot: less(loot, j.bag) };
  return out.coins || Object.keys(out.raw).length || Object.keys(out.loot).length ? out : null;
}
function spend(j: Journey, { coins = 0, raw = {}, loot = {} }: Bill): void {
  j.coins -= coins;
  for (const [r, n] of Object.entries(raw) as [Raw, number][]) j.life.raw[r] -= n;
  for (const [k, n] of Object.entries(loot) as [Loot, number][]) j.bag[k] -= n;
}
/** Entrega o que foi pedido, se tiver tudo. */
export function give(j: Journey, bill: Bill): boolean { if (lacking(j, bill)) return false; spend(j, bill); return true; }
/** Alguém ensina uma receita a ele. Falso, se já sabia. */
export function teach(j: Journey, id: HomeGood): boolean { if (j.life.taught.includes(id)) return false; j.life.taught.push(id); return true; }
/** Ainda não sabe fazer isto: ninguém ensinou, falta nível, ou a página do caderno. */
export const unread = (l: Life, id: HomeGood): string | null => { const { level, page = 0, from } = RECIPES[id]; return from && !l.taught.includes(id) ? `${from} ensina` : levelOf(l) < level ? `nível ${level} do ofício` : l.learned.caderno < page ? `${page > 1 ? 'dois pontos' : 'um ponto'} em ${TALENTS.caderno.name}` : null; };
export interface Dish { readonly n: number; readonly up: boolean }
/** Cozinha uma vez. Nulo, se não deu. */
export function cook(j: Journey, id: HomeGood, roll: () => number): Dish | null {
  const { raw, makes } = RECIPES[id], l = j.life;
  if (unread(l, id) || lacking(j, { raw }) || j.pantry[id] >= LARDER.most) return null;
  spend(j, { raw });
  const n = Math.min(LARDER.most - j.pantry[id], makes + (roll() < has(l, 'panela') ? 1 : 0));
  j.pantry[id] += n;
  const free = j.quick.indexOf(null);
  if (free >= 0 && !j.quick.includes(id)) j.quick[free] = id;
  return { n, up: learnt(l, LESSON.cook) };
}
/** Quanto dura o que ele tomou: o que se fez em casa rende mais com o fogo baixo. */
export const lasts = (l: Life, id: Good): number => (PANTRY[id].time ?? 0) * (PANTRY[id].home ? 1 + has(l, 'fogo') : 1);

// ------------------------------------------------------------------------------------------------------------- a bancada

/** O que pede cada amuleto feito em casa, e de que nível do ofício em diante. */
export const CHARM_BILLS: Readonly<Record<HomeCharm, { readonly bill: Bill; readonly level: number }>> = {
  coruja: { bill: { raw: { betula: 14, castanha: 8, pederneira: 8 } }, level: 2 },
  goteira: { bill: { raw: { salgueiro: 12, ardosia: 16, hortela: 6 } }, level: 5 },
  pinha: { bill: { raw: { pinho: 14, liquen: 8, ferrofrio: 10 } }, level: 9 },
  caldeirinha: { bill: { raw: { malaquita: 18, platano: 10, lupulo: 8 } }, level: 12 },
  estrela: { bill: { raw: { quartzo: 16, teixo: 8, anis: 8, azevinho: 8 } }, level: 16 },
};
const thrift = (l: Life, b: Bill): Bill => { const k = 1 - has(l, 'medida'), cut = <K extends string>(all: Partial<Record<K, number>> | undefined) => all && (Object.fromEntries(Object.entries(all).map(([id, n]) => [id, Math.max(1, Math.ceil((n as number) * k))])) as Partial<Record<K, number>>); return { ...(b.coins && { coins: b.coins }), ...(b.raw && { raw: cut(b.raw)! }), ...(b.loot && { loot: b.loot }) }; };
/** O que a próxima ferramenta deste tipo pede a ele. Nulo, se já é a melhor. */
export const toolBill = (l: Life, t: Tool): Bill | null => (l.tools[t] < 3 ? (l.tools[t] ? thrift(l, TOOL_BILLS[t][l.tools[t] as 1 | 2]) : TOOL_BILLS[t][0]) : null);
/** Sobe a ferramenta um nível: a primeira é compra, as outras são trabalho. */
export function forge(j: Journey, t: Tool): { readonly level: ToolLevel; readonly up: boolean } | null {
  const l = j.life, bill = toolBill(l, t);
  if (!bill || lacking(j, bill)) return null;
  spend(j, bill);
  const made = l.tools[t] > 0;
  l.tools[t] = (l.tools[t] + 1) as ToolLevel;
  return { level: l.tools[t], up: made && learnt(l, LESSON.tool * (l.tools[t] - 1)) };
}
export const charmBill = (l: Life, id: HomeCharm): Bill => thrift(l, CHARM_BILLS[id].bill);

/** Quantos ele tem deste amuleto, neste nível, contando o que está no pescoço. */
export const copies = (j: Journey, id: CharmItemId): number => j.charms[id] ?? 0;
/** Ganha um amuleto. */
export function gain(j: Journey, id: CharmItemId): void { j.charms[id] = Math.min(CRATE, copies(j, id) + 1); if (!j.owned.includes(id)) j.owned.push(id); }
/** Perde um. O último leva junto o que está no pescoço. */
export function lose(j: Journey, id: CharmItemId): void {
  const left = copies(j, id) - 1;
  if (left > 0) { j.charms[id] = left; return; }
  delete j.charms[id];
  j.owned = j.owned.filter((o) => o !== id);
  j.worn = j.worn.filter((o) => o !== id);
}
export function carve(j: Journey, id: HomeCharm): { readonly up: boolean } | null {
  const l = j.life, bill = charmBill(l, id);
  if (levelOf(l) < CHARM_BILLS[id].level || lacking(j, bill)) return null;
  spend(j, bill);
  gain(j, id);
  return { up: learnt(l, LESSON.charm) };
}
export interface Trial { /** No que virou; nulo, quebrou. */ readonly to: CharmItemId | null; readonly up: boolean }
/**
 * Tenta subir um amuleto de nível. Dá certo, e ele sobe; dá errado, e ele se perde. A chance é a de `RISE`, e nada a muda. Se era o que ele usava, o
 * que sobe volta para o pescoço.
 */
export function raise(j: Journey, id: CharmItemId, roll: () => number): Trial | null {
  if (!copies(j, id) || charmOf(id).tier >= 3) return null;
  const worn = j.worn.includes(id), to = rise(id, roll());
  lose(j, id);
  if (to) { gain(j, to); if (worn && !j.worn.includes(id)) j.worn.push(to); }
  return { to, up: learnt(j.life, to ? LESSON.rise[charmOf(to).tier] : LESSON.crack) };
}

// --------------------------------------------------------------------------------------------------------------- vender

/** Quanto mais vale um amuleto que subiu. */
const MARKUP = [1, 3, 14, 200] as const;
export const rawPrice = (l: Life, r: Raw): number => Math.round(RAW[r].price * (1 + has(l, 'freguesia')));
export const charmPrice = (l: Life, id: CharmItemId): number => { const { id: base, tier } = charmOf(id); return Math.floor(CHARMS[base as CharmId].price * MARKUP[tier] * (1 + has(l, 'freguesia'))); };
/** Vende até `n` e devolve as moedas ganhas. */
export function sellRaw(j: Journey, r: Raw, n = 1): number { const k = Math.min(Math.max(0, Math.floor(n)), j.life.raw[r]), won = k * rawPrice(j.life, r); j.life.raw[r] -= k; j.coins += won; return won; }
/** Vende um amuleto. O que está no pescoço só vai se ele o tirar antes. */
export function sellCharm(j: Journey, id: CharmItemId): number { if (copies(j, id) < (j.worn.includes(id) ? 2 : 1)) return 0; const won = charmPrice(j.life, id); lose(j, id); j.coins += won; return won; }
export { charmId };
