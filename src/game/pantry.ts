/**
 * O que se bebe e se come: poções, que valem na hora ou por pouco tempo, e comidas, que valem por muito. Uma poção e uma comida ao mesmo tempo;
 * outra do mesmo tipo toma o lugar da que estava. Só dados: quem gasta e conta o tempo é `journey.ts`, e quem cura é a luta.
 */
import type { Gift } from './journey';

export type Good = 'seiva' | 'cinza' | 'corvo' | 'pao' | 'caldo' | 'torta' | 'guisado' | 'peixe';
export type Dish = 'pocao' | 'comida';
/** O que uma delas dá enquanto dura: o mesmo que um item, e mais duas coisas que só se bebem. */
export interface Boon extends Gift { /** Recarga das skills a menos, em fração. */ quick?: number; /** O frio e o peso da água não prendem o passo. */ warm?: boolean }
export interface Provision {
  readonly name: string; readonly many: string; readonly dish: Dish; readonly about: string; readonly price: number;
  /** Quanto da vida inteira volta na hora. */
  readonly heal?: number;
  /** Quanto dura, em segundos, e o que dá nesse tempo. */
  readonly time?: number; readonly boon?: Boon;
}
export const PANTRY: Readonly<Record<Good, Provision>> = {
  seiva: { name: 'Seiva de bétula', many: 'Seivas de bétula', dish: 'pocao', price: 32, heal: 0.4, about: 'Fecha o corte por dentro. Arde, e é para arder.' },
  cinza: { name: 'Chá de cinza', many: 'Chás de cinza', dish: 'pocao', price: 42, time: 60, boon: { warm: true, guard: 0.04 }, about: 'Lenha do Passo, queimada antes do último inverno. Quem bebe não sente o frio.' },
  corvo: { name: 'Café de corvo', many: 'Cafés de corvo', dish: 'pocao', price: 68, time: 75, boon: { quick: 0.12 }, about: 'Preto, amargo, e a mão não para mais quieta.' },
  pao: { name: 'Pão do moinho', many: 'Pães do moinho', dish: 'comida', price: 50, time: 600, boon: { life: 30 }, about: 'De um trigo maduro faz vinte anos. Não estraga: nada ali estraga.' },
  caldo: { name: 'Caldo de raiz', many: 'Caldos de raiz', dish: 'comida', price: 78, time: 600, boon: { power: 0.1 }, about: 'As raízes da mina, fervidas até desistirem.' },
  torta: { name: 'Torta do pomar', many: 'Tortas do pomar', dish: 'comida', price: 88, time: 600, boon: { moon: 0.3 }, about: 'Maçã que caiu para cima. Alguém teve de ir buscar.' },
  guisado: { name: 'Guisado de caça', many: 'Guisados de caça', dish: 'comida', price: 105, time: 600, boon: { crit: 0.08, thirst: 2 }, about: 'Ela não diz de que bicho. Você pergunta uma vez só.' },
  peixe: { name: 'Peixe defumado', many: 'Peixes defumados', dish: 'comida', price: 105, time: 600, boon: { guard: 0.1 }, about: 'Pescado na cisterna, no escuro. Ele também não viu nada.' },
};
export const GOODS = Object.keys(PANTRY) as readonly Good[];
/** Quantos de cada um cabem, e quanto a cura descansa entre um gole e outro, em segundos. */
export const LARDER = { most: 20, sip: 14 } as const;
export const isGood = (id: unknown): id is Good => typeof id === 'string' && id in PANTRY;
