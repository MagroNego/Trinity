/**
 * O que se bebe e se come: poções, que valem na hora ou por pouco tempo, e comidas, que valem por muito. Uma poção e uma comida ao mesmo tempo;
 * outra do mesmo tipo toma o lugar da que estava. Só dados: quem gasta e conta o tempo é `journey.ts`, e quem cura é a luta.
 */
import type { Gift } from './journey';

export type Good = 'seiva' | 'cinza' | 'corvo' | 'pao' | 'caldo' | 'torta' | 'guisado' | 'peixe' | 'tonico' | 'assado';
export type Dish = 'pocao' | 'comida';
/** O que uma delas dá enquanto dura: o mesmo que um item, e mais duas coisas que só se bebem. */
export interface Boon extends Gift { /** Recarga das skills a menos, em fração. */ quick?: number; /** O frio e o peso da água não prendem o passo. */ warm?: boolean }
export interface Provision {
  readonly name: string; readonly many: string; readonly dish: Dish; readonly about: string; readonly price: number; /** Só se vende na Cidade do Vapor. */ readonly city?: true;
  /** Quanto da vida inteira volta na hora. */
  readonly heal?: number;
  /** Quanto dura, em segundos, e o que dá nesse tempo. */
  readonly time?: number; readonly boon?: Boon;
}
export const PANTRY: Readonly<Record<Good, Provision>> = {
  seiva: { name: 'Seiva de bétula', many: 'Seivas de bétula', dish: 'pocao', price: 32, heal: 0.4, about: 'Fecha os cortes na hora. Arde, mas funciona.' },
  cinza: { name: 'Chá de cinza', many: 'Chás de cinza', dish: 'pocao', price: 42, time: 60, boon: { warm: true, guard: 0.04 }, about: 'Feito com cinza da lenha do Passo. Esquenta por dentro.' },
  corvo: { name: 'Café de corvo', many: 'Cafés de corvo', dish: 'pocao', price: 68, time: 75, boon: { quick: 0.12 }, about: 'Forte e amargo. Deixa você ligado.' },
  tonico: { name: 'Tônico de vapor', many: 'Tônicos de vapor', dish: 'pocao', city: true, price: 72, time: 75, boon: { links: 1 }, about: 'Quente e com gás. Dá mais uma investida seguida.' },
  pao: { name: 'Pão do moinho', many: 'Pães do moinho', dish: 'comida', price: 50, time: 600, boon: { life: 30 }, about: 'Feito com trigo do Bosque, maduro há vinte anos. Ainda está bom.' },
  caldo: { name: 'Caldo de raiz', many: 'Caldos de raiz', dish: 'comida', price: 78, time: 600, boon: { power: 0.1 }, about: 'Raiz da mina, fervida o dia inteiro.' },
  torta: { name: 'Torta do pomar', many: 'Tortas do pomar', dish: 'comida', price: 88, time: 600, boon: { moon: 0.3 }, about: 'Maçã do Pomar Suspenso. Uma maçã dá para seis tortas.' },
  guisado: { name: 'Guisado de caça', many: 'Guisados de caça', dish: 'comida', price: 105, time: 600, boon: { crit: 0.08, thirst: 2 }, about: 'A Firmina não conta qual é o bicho.' },
  assado: { name: 'Javali com trufa', many: 'Javalis com trufa', dish: 'comida', city: true, price: 118, time: 600, boon: { power: 0.07, life: 20 }, about: 'Do brejo direto para o forno a vapor da Benta.' },
  peixe: { name: 'Peixe defumado', many: 'Peixes defumados', dish: 'comida', price: 105, time: 600, boon: { guard: 0.1 }, about: 'Pescado na Cisterna e defumado na lenha.' },
};
export const GOODS = Object.keys(PANTRY) as readonly Good[];
/** Quantos de cada um cabem, e quanto a cura descansa entre um gole e outro, em segundos. */
export const LARDER = { most: 20, sip: 14 } as const;
export const isGood = (id: unknown): id is Good => typeof id === 'string' && id in PANTRY;
