/**
 * O que se bebe e se come: poções, que valem na hora ou por pouco tempo, e comidas, que valem por muito. Uma poção e uma comida ao mesmo tempo;
 * outra do mesmo tipo toma o lugar da que estava. As das lojas são o básico: as fortes se fazem em casa, com o que se colhe. Só dados: quem gasta e
 * conta o tempo é `journey.ts`, quem cura é a luta, e as receitas estão em `life.ts`.
 */
import type { Gift } from './journey';

export type ShopGood = 'seiva' | 'cinza' | 'corvo' | 'pao' | 'caldo' | 'torta' | 'guisado' | 'peixe' | 'tonico' | 'assado';
/** O que só se faz no fogão de casa. */
export type HomeGood = 'elixir' | 'balsamo' | 'xarope' | 'gasosa' | 'cha' | 'licor' | 'broa' | 'ensopado' | 'sopa' | 'geleia' | 'paoestrela' | 'banquete';
export type Good = ShopGood | HomeGood;
export type Dish = 'pocao' | 'comida';
/** O que uma delas dá enquanto dura: o mesmo que um item, e mais duas coisas que só se bebem. */
export interface Boon extends Gift { /** Recarga das skills a menos, em fração. */ quick?: number; /** O frio e o peso da água não prendem o passo. */ warm?: boolean }
export interface Provision {
  readonly name: string; readonly many: string; readonly dish: Dish; readonly about: string; readonly price: number; /** Só se vende em Montferraz. */ readonly city?: true; /** Não se vende: só se cozinha em casa. */ readonly home?: true;
  /** Quanto da vida inteira volta na hora. */
  readonly heal?: number;
  /** Quanto dura, em segundos, e o que dá nesse tempo. */
  readonly time?: number; readonly boon?: Boon;
}
export const PANTRY: Readonly<Record<Good, Provision>> = {
  seiva: { name: 'Seiva de bétula', many: 'Seivas de bétula', dish: 'pocao', price: 22, heal: 0.3, about: 'Fecha os cortes na hora. Arde, mas funciona.' },
  cinza: { name: 'Chá de cinza', many: 'Chás de cinza', dish: 'pocao', price: 28, time: 45, boon: { warm: true, guard: 0.02 }, about: 'Feito com cinza da lenha do Passo. Esquenta por dentro.' },
  corvo: { name: 'Café de corvo', many: 'Cafés de corvo', dish: 'pocao', price: 46, time: 75, boon: { quick: 0.08 }, about: 'Forte e amargo. Deixa você ligado.' },
  tonico: { name: 'Tônico de vapor', many: 'Tônicos de vapor', dish: 'pocao', city: true, price: 48, time: 50, boon: { links: 1 }, about: 'Quente e com gás. Dá mais uma investida seguida.' },
  pao: { name: 'Pão do moinho', many: 'Pães do moinho', dish: 'comida', price: 34, time: 600, boon: { life: 20 }, about: 'Feito com trigo do Bosque, maduro há vinte anos. Ainda está bom.' },
  caldo: { name: 'Caldo de raiz', many: 'Caldos de raiz', dish: 'comida', price: 52, time: 600, boon: { power: 0.07 }, about: 'Raiz da mina, fervida o dia inteiro.' },
  torta: { name: 'Torta do pomar', many: 'Tortas do pomar', dish: 'comida', price: 60, time: 600, boon: { moon: 0.2 }, about: 'Maçã do Pomar Suspenso. Uma maçã dá para seis tortas.' },
  guisado: { name: 'Guisado de caça', many: 'Guisados de caça', dish: 'comida', price: 70, time: 600, boon: { crit: 0.05, thirst: 1 }, about: 'A Firmina não conta qual é o bicho.' },
  assado: { name: 'Javali com trufa', many: 'Javalis com trufa', dish: 'comida', city: true, price: 80, time: 600, boon: { power: 0.05, life: 12 }, about: 'Do brejo direto para o forno a vapor da Benta.' },
  peixe: { name: 'Peixe defumado', many: 'Peixes defumados', dish: 'comida', price: 70, time: 600, boon: { guard: 0.07 }, about: 'Pescado na Cisterna e defumado na lenha.' },
  // De casa: nenhuma tem preço, porque ninguém vende. Cada uma passa da melhor de loja do mesmo tipo, e dura meia vez mais.
  elixir: { name: 'Elixir de amora', many: 'Elixires de amora', dish: 'pocao', home: true, price: 0, heal: 0.55, about: 'Amora amassada com sálvia. Mancha a boca de roxo e fecha até osso.' },
  balsamo: { name: 'Bálsamo do Vale', many: 'Bálsamos do Vale', dish: 'pocao', home: true, price: 0, heal: 0.65, about: 'Sálvia, salgueiro e bétula. Não tem ninguém dentro.' },
  xarope: { name: 'Xarope do Passo', many: 'Xaropes do Passo', dish: 'pocao', home: true, price: 0, time: 90, boon: { warm: true, guard: 0.08 }, about: 'Resina de pinho e líquen. Gruda na colher, e gruda em você também.' },
  gasosa: { name: 'Gasosa de lúpulo', many: 'Gasosas de lúpulo', dish: 'pocao', home: true, price: 0, time: 90, boon: { quick: 0.15, links: 1 }, about: 'Fica pronta quando a rolha acerta o teto.' },
  cha: { name: 'Chá de anis-estrela', many: 'Chás de anis-estrela', dish: 'pocao', home: true, price: 0, time: 90, boon: { power: 0.1, crit: 0.05 }, about: 'Uma estrela por xícara. Duas, e você não dorme até quinta.' },
  licor: { name: 'Licor do ceifeiro', many: 'Licores do ceifeiro', dish: 'pocao', home: true, price: 0, time: 90, boon: { power: 0.12, moon: 0.4 }, about: 'Receita da casa: você inventou, você aguenta.' },
  broa: { name: 'Broa de castanha', many: 'Broas de castanha', dish: 'comida', home: true, price: 0, time: 900, boon: { life: 45 }, about: 'Pesada como um tijolo, e melhor que um tijolo.' },
  ensopado: { name: 'Ensopado de abóbora', many: 'Ensopados de abóbora', dish: 'comida', home: true, price: 0, time: 900, boon: { power: 0.12, life: 15 }, about: 'Abóbora da sua terra, com alho da sua terra. A panela é que é emprestada.' },
  sopa: { name: 'Sopa de telhado', many: 'Sopas de telhado', dish: 'comida', home: true, price: 0, time: 900, boon: { moon: 0.4, guard: 0.04 }, about: 'Cogumelo e hortelã da Vila da Chuva. O caldo fica azul. É assim mesmo.' },
  geleia: { name: 'Geleia de mirtilo', many: 'Geleias de mirtilo', dish: 'comida', home: true, price: 0, time: 900, boon: { guard: 0.12, life: 15 }, about: 'Vem num pedaço de pão. Guarda o frio do lado de fora.' },
  paoestrela: { name: 'Pão de estrela', many: 'Pães de estrela', dish: 'comida', home: true, price: 0, time: 900, boon: { crit: 0.1, power: 0.07 }, about: 'Imitação do pão da Odete. Ela provou e disse que está quase.' },
  banquete: { name: 'Banquete da colheita', many: 'Banquetes da colheita', dish: 'comida', home: true, price: 0, time: 900, boon: { power: 0.13, life: 35, guard: 0.05, moon: 0.15 }, about: 'Mesa para seis. Você come sozinho, em pé, com pressa.' },
};
export const GOODS = Object.keys(PANTRY) as readonly Good[];
/** As que se compram, e as que só saem do fogão de casa. */
export const SHOP_GOODS = GOODS.filter((g) => !PANTRY[g].home) as readonly ShopGood[];
export const HOME_GOODS = GOODS.filter((g) => PANTRY[g].home) as readonly HomeGood[];
/** Quantos de cada um cabem, e quanto a cura descansa entre um gole e outro, em segundos. */
export const LARDER = { most: 20, sip: 14 } as const;
export const isGood = (id: unknown): id is Good => typeof id === 'string' && id in PANTRY;
