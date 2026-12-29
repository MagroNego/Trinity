/**
 * Os chefes, só em números: os três que guardam a terra, a valquíria e os dez guardiões da Torre de Babel. Todos obedecem às mesmas regras e aos mesmos tempos de
 * golpe (`BOSS`); o que muda é o tamanho, o ritmo, o que preferem fazer e o desenho que marcam no chão.
 */
import type { Loot } from './journey';
import type { FoeKind } from './place';

/** De que é feito o que sai do chão. Cada um tem a sua cor. */
export type Element = 'gelo' | 'areia' | 'fio' | 'brasa' | 'agua' | 'tinta' | 'seiva' | 'bronze' | 'estrela' | 'rubi' | 'luz';
export const ELEMENTS: Readonly<Record<Element, { color: string; core: string }>> = {
  gelo: { color: '#22aef5', core: '#d9f7ff' }, areia: { color: '#c99a5a', core: '#ffe6b8' }, fio: { color: '#d2465f', core: '#ffd6dc' }, brasa: { color: '#f2682c', core: '#ffe2a0' },
  agua: { color: '#2fb8a6', core: '#d8fff4' }, tinta: { color: '#7d8cc4', core: '#f1efe0' }, seiva: { color: '#7fae4a', core: '#eaffb8' }, bronze: { color: '#d08a3e', core: '#ffe7b0' },
  estrela: { color: '#8b6cf0', core: '#efe6ff' }, rubi: { color: '#d62f4a', core: '#ffd0b8' }, luz: { color: '#f0c659', core: '#ffffff' },
};
/**
 * O desenho que o chefe chama no chão. Cada um pede uma resposta: `chuva` não deixa parar, `anel` abre em ondas a partir dele, `cruz` gira,
 * `grade` alterna as casas de um tabuleiro, `espiral` varre, `rastro` persegue, `muralha` atravessa a arena com uma brecha, `leque` corre
 * para a frente e `corte` chama gente.
 */
export type Pattern = 'chuva' | 'anel' | 'cruz' | 'grade' | 'espiral' | 'rastro' | 'muralha' | 'leque' | 'corte';

export interface Guardian {
  readonly id: string;
  readonly name: string;
  /** Aparece embaixo do nome, na entrada. */
  readonly line: string;
  /** Tamanho em relação à valquíria: alcance, corpo e saltos seguem junto. */
  readonly size: number;
  readonly life: number;
  /** Multiplicadores sobre os números de `BOSS`. */
  readonly harm: number;
  readonly speed: number;
  readonly turn: number;
  /** Quanto descansa entre um golpe e outro. */
  readonly rest: number;
  /** Dano acumulado que o põe de joelhos. */
  readonly poise: number;
  /** Ritmo dos golpes, na primeira metade da vida e na segunda. */
  readonly pace: readonly [number, number];
  /** De perto, a chance da varrida e a do talho; o resto é salto. De longe, a do talho. */
  readonly near: readonly [sweep: number, chop: number];
  readonly far: number;
  /** Chance de emendar a volta da varrida na primeira metade. */
  readonly back: number;
  /** Altura do salto, em metros. Perto de zero, ele vem rente ao chão. */
  readonly hop: number;
  /** Quantas linhas saem do talho. */
  readonly lanes: number;
  readonly element: Element;
  /** Os desenhos, um de cada vez, a partir de qual metade da vida e de quantos em quantos segundos. */
  readonly calls: readonly Pattern[];
  readonly from: 1 | 2;
  readonly every: number;
  /** Quem vem quando ele chama. */
  readonly court?: readonly FoeKind[];
  readonly spoils: { readonly coins: number; readonly sparks: number; readonly loot: Loot; readonly count: number };
}

export const VALKYRIE_GUARD: Guardian = {
  id: 'valquiria', name: 'Valquíria do Inverno', line: 'ela já carregou a lanterna. não quer que mais ninguém carregue.', size: 1, life: 15500, harm: 1.1, speed: 1.1, turn: 1.1, rest: 0.8, poise: 1700, pace: [1.14, 1.32],
  near: [0.62, 0.26], far: 0.45, back: 0.4, hop: 4.2, lanes: 3, element: 'gelo', calls: ['leque', 'chuva', 'anel'], from: 1, every: 8, spoils: { coins: 120, sparks: 260, loot: 'pluma', count: 1 },
};

const base = { harm: 1, turn: 1, rest: 1, back: 0.4, hop: 4.2, lanes: 1, from: 1 } as const;
const spoils = (floor: number, count = 1) => ({ coins: 60 + 30 * floor, sparks: 150 + 75 * floor, loot: 'selo', count }) as const;
/** Um por andar, de baixo para cima. */
export const TOWER_GUARDS: readonly Guardian[] = [
  { ...base, id: 'porteiro', name: 'O Porteiro', line: 'ele cuida da porta. faz tempo que ninguém bate.', size: 0.84, life: 9500, harm: 1.1, speed: 0.95, turn: 0.95, rest: 0.95, poise: 1250, pace: [1.04, 1.2], near: [0.42, 0.4], far: 0.6, back: 0.4, element: 'areia', calls: ['chuva', 'leque'], every: 10.5, spoils: spoils(1) },
  { ...base, id: 'tecela', name: 'A Tecelã', line: 'ela tece no escuro, só pelo tato', size: 0.78, life: 10800, speed: 1.35, turn: 1.25, rest: 0.72, poise: 1300, pace: [1.16, 1.32], near: [0.66, 0.24], far: 0.3, back: 0.6, element: 'fio', calls: ['cruz'], every: 9, spoils: spoils(2) },
  { ...base, id: 'forneiro', name: 'O Forneiro', line: 'o forno dele é a única luz do andar', size: 0.96, life: 13500, harm: 1.15, speed: 0.95, turn: 0.95, rest: 0.9, poise: 1700, pace: [1.06, 1.22], near: [0.3, 0.42], far: 0.5, back: 0.2, element: 'brasa', calls: ['anel'], every: 10, spoils: spoils(3) },
  { ...base, id: 'cisterna', name: 'A Dama da Cisterna', line: 'a água da torre inteira passa por ela', size: 0.86, life: 15500, speed: 1.15, rest: 0.82, poise: 1650, pace: [1.12, 1.27], near: [0.56, 0.3], far: 0.6, hop: 1.4, element: 'agua', calls: ['muralha'], every: 9.5, spoils: spoils(4) },
  { ...base, id: 'escriba', name: 'O Escriba', line: 'ele escreve sem enxergar o que escreve', size: 0.9, life: 18000, speed: 1, rest: 0.82, poise: 1850, pace: [1.12, 1.28], near: [0.5, 0.36], far: 0.7, lanes: 3, element: 'tinta', calls: ['grade'], every: 9.5, spoils: spoils(5) },
  { ...base, id: 'jardineira', name: 'A Jardineira', line: 'o jardim dela morreu quando a luz foi embora', size: 0.8, life: 20500, speed: 1.4, turn: 1.3, rest: 0.7, poise: 1750, pace: [1.14, 1.3], near: [0.6, 0.16], far: 0.2, back: 0.8, hop: 2.4, element: 'seiva', calls: ['rastro', 'cruz'], every: 9, spoils: spoils(6) },
  { ...base, id: 'sineiro', name: 'O Sineiro', line: 'toca para uma cidade que já foi embora', size: 1.04, life: 25000, harm: 1.15, speed: 0.92, turn: 0.95, rest: 0.88, poise: 2400, pace: [1.07, 1.22], near: [0.26, 0.4], far: 0.45, back: 0.3, hop: 5, element: 'bronze', calls: ['anel', 'leque'], every: 8.5, spoils: spoils(7) },
  { ...base, id: 'astronoma', name: 'A Astrônoma', line: 'ela conta as luzes. falta uma.', size: 0.86, life: 27500, speed: 1.2, turn: 1.15, rest: 0.75, poise: 2150, pace: [1.12, 1.3], near: [0.46, 0.34], far: 0.6, hop: 3, lanes: 3, element: 'estrela', calls: ['espiral', 'grade'], every: 8, spoils: spoils(8) },
  { ...base, id: 'rainha', name: 'A Rainha sem Língua', line: 'ela ficou esperando a cidade voltar', size: 0.94, life: 31500, speed: 1.1, rest: 0.82, poise: 2400, pace: [1.13, 1.3], near: [0.54, 0.26], far: 0.5, back: 0.6, element: 'rubi', calls: ['corte', 'muralha', 'cruz'], every: 9, court: ['guerreiro', 'lanceiro', 'guerreiro'], spoils: spoils(9) },
  { ...base, id: 'arquiteto', name: 'O Primeiro Arquiteto', line: 'foi ele que construiu a torre', size: 1.16, life: 42000, harm: 1.1, speed: 1.1, rest: 0.7, poise: 3000, pace: [1.14, 1.36], near: [0.44, 0.32], far: 0.5, back: 0.7, hop: 5, lanes: 3, element: 'luz', calls: ['espiral', 'anel', 'grade', 'muralha', 'rastro'], every: 7.5, spoils: spoils(10, 3) },
];

const spoil = (coins: number, sparks: number, loot: Loot, count: number) => ({ coins, sparks, loot, count }) as const;
/** Os que guardam a terra, um em cada arena dela: quem ficou cuidando do que não era para ser guardado. */
export const LAND_GUARDS = {
  espantalho: { ...base, id: 'espantalho', name: 'O Espantalho', line: 'a família morreu. ninguém avisou a ele.', size: 0.9, life: 9800, harm: 1.6, speed: 0.95, turn: 1, rest: 1.05, poise: 1100, pace: [1, 1.16], near: [0.6, 0.26], far: 0.4, back: 0.35, hop: 3.4, element: 'areia', calls: ['chuva', 'corte'], every: 11, court: ['guerreiro', 'guerreiro'], spoils: spoil(320, 700, 'brasa', 2) },
  lavadeira: { ...base, id: 'lavadeira', name: 'A Lavadeira', line: 'só falta terminar este lençol', size: 0.86, life: 25000, harm: 2.6, speed: 1.15, turn: 1.1, rest: 0.88, poise: 1500, pace: [1.08, 1.24], near: [0.5, 0.34], far: 0.55, back: 0.5, hop: 1.6, element: 'agua', calls: ['muralha', 'rastro'], every: 10, spoils: spoil(620, 1500, 'gota', 2) },
  cobrador: { ...base, id: 'cobrador', name: 'O Cobrador', line: 'para passar, se paga com calor do corpo', size: 1.08, life: 46000, harm: 4.1, speed: 0.98, turn: 0.95, rest: 0.85, poise: 2100, pace: [1.06, 1.24], near: [0.62, 0.22], far: 0.5, back: 0.55, hop: 4.6, element: 'gelo', calls: ['cruz', 'anel'], every: 9.5, spoils: spoil(980, 2800, 'geada', 3) },
} as const satisfies Readonly<Record<string, Guardian>>;
/** Para que nível cada andar foi medido, do primeiro ao último, e a Arena da Lua. */
export const FLOOR_LEVELS = [6, 8, 10, 12, 14, 17, 20, 23, 26, 30] as const, MOON_LEVEL = 20;
/**
 * A vida e a força deles contra as nove skills. Os números de cima são os do combate de antes, guardado inteiro: contra as skills novas a torre toda caía sem uma derrota, com uns 40 s
 * por chefe. Estes foram medidos com o jogador simulado que perde metade das esquivas, no nível de `FLOOR_LEVELS`: vence de 4 a 7 vezes em 8. Os das arenas da terra já nasceram medidos.
 */
const HARD: Readonly<Record<string, readonly [life: number, harm: number]>> = {
  porteiro: [13000, 1.5], tecela: [18000, 2.2], forneiro: [23000, 2.7], cisterna: [30000, 3.3], escriba: [37000, 3.9],
  jardineira: [44000, 3.3], sineiro: [56000, 5], astronoma: [66000, 5.6], rainha: [78000, 6.2], arquiteto: [100000, 7], valquiria: [56000, 3.3],
};
const made = new Map<string, Guardian>();
/** O mesmo chefe, com os números de quem luta com as nove skills. */
export function hard(g: Guardian): Guardian {
  const n = HARD[g.id];
  if (!n) return g;
  let h = made.get(g.id);
  if (!h) made.set(g.id, (h = { ...g, life: n[0], harm: n[1] }));
  return h;
}
