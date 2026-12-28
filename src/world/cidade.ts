/**
 * A Cidade do Vapor, só em números: quarteirões, lampiões e o que se contorna. As regras, o cenário e o mapa leem daqui. As medidas são a partir
 * do meio da praça, em metros: `u` para a direita e `v` para quem olha. A avenida corre de um lado ao outro, as casas do cais ficam na frente dela e
 * são mais baixas, para não a tapar, e o rio passa no pé da cidade.
 */
import type { BlockDef } from './land';

type Uv = readonly [u: number, v: number];
export const CITY = { at: [222, 206], r: 8.4 } as const;
const off = ([u, v]: Uv): Uv => [CITY.at[0] + u, CITY.at[1] + v];

/** Um par de casas geminadas: onde fica o meio da frente, quantos andares, de que tijolo é, e o que há no térreo de cada uma. */
export interface Terrace { readonly at: Uv; readonly floors: 2 | 3; readonly brick: 'tijolo' | 'tijolo-claro' | 'tijolo-escuro'; readonly ground: readonly ['porta' | 'loja', 'porta' | 'loja']; readonly seed: number }
/** Largura de um par, e o fundo dele. */
export const PAIR = { wide: 7.4, deep: 5.6 } as const;
export const TERRACES: readonly Terrace[] = [
  // Do lado de cima da avenida, três andares.
  { at: [-36.2, -7], floors: 3, brick: 'tijolo', ground: ['porta', 'porta'], seed: 1 }, { at: [-28.6, -7], floors: 3, brick: 'tijolo-claro', ground: ['loja', 'porta'], seed: 2 }, { at: [-21, -7], floors: 3, brick: 'tijolo-escuro', ground: ['porta', 'loja'], seed: 3 },
  { at: [31.8, -7], floors: 3, brick: 'tijolo-escuro', ground: ['porta', 'porta'], seed: 4 }, { at: [39.4, -7], floors: 3, brick: 'tijolo', ground: ['loja', 'porta'], seed: 5 },
  // No cais, dois.
  { at: [-36.2, 21], floors: 2, brick: 'tijolo-claro', ground: ['porta', 'loja'], seed: 6 }, { at: [-28.6, 21], floors: 2, brick: 'tijolo-escuro', ground: ['porta', 'porta'], seed: 7 }, { at: [-21, 21], floors: 2, brick: 'tijolo', ground: ['loja', 'porta'], seed: 8 }, { at: [-13.4, 21], floors: 2, brick: 'tijolo-claro', ground: ['porta', 'porta'], seed: 9 },
  { at: [13.4, 21], floors: 2, brick: 'tijolo', ground: ['porta', 'porta'], seed: 10 }, { at: [21, 21], floors: 2, brick: 'tijolo-claro', ground: ['porta', 'loja'], seed: 11 }, { at: [28.6, 21], floors: 2, brick: 'tijolo', ground: ['porta', 'porta'], seed: 12 }, { at: [36.2, 21], floors: 2, brick: 'tijolo-escuro', ground: ['loja', 'porta'], seed: 13 },
];
/** O quanto cada par sobe do chão, com o telhado. */
export const tallOfTerrace = (floors: 2 | 3): number => (floors === 3 ? 9.6 : 6.3);

/** A Casa das Caldeiras, de onde sai todo o vapor da cidade, com a torre do relógio; o Mercado de Vidro; e a usina, no fim da avenida. */
export const BOILERS = { at: [0, -8.6], wide: 21, deep: 9, tower: 6.4 } as const;
export const MARKET = { at: [20.4, -7], wide: 14, deep: 9 } as const;
export const WORKS = { at: [50.4, -6], wide: 9, deep: 8 } as const;
/** O coreto do parque, do outro lado do rio. */
export const BANDSTAND = { at: [-17, 47], r: 2.7 } as const;
/** O meio do rio, que ali corre reto entre dois muros, e o cais. */
export const CANAL = { v: 32.4, half: 2.65, from: -42, to: 42, /** A escadinha por onde se entra na água. */ steps: [-31, -25] } as const;

/** Lampiões de rua: os da avenida, os da praça, os do cais e os do parque. */
export const STREETLAMPS: readonly Uv[] = [
  [-37.6, -3.9], [-28.6, -3.9], [-16.2, -3.9], [12.2, -3.9], [28, -3.9], [36.8, -3.9], [-33, 5.6], [-23, 5.6], [-12.6, 5.6], [12.6, 5.6], [23, 5.6], [33, 5.6],
  [-6.6, -5.2], [6.6, -5.2], [-6.8, 7.4], [6.8, 7.4], [-36, 28.6], [-20, 28.6], [-11, 28.6], [11, 28.6], [20, 28.6], [29, 28.6], [38, 28.6], [-2.7, 28.4], [2.7, 28.4], [-3, 37.4], [3, 37.4], [-11, 43], [-24, 43], [-5.2, 14.4], [5.2, 14.4], [-3, 42.6],
];
/** Bancos: lugar e para que lado olham. */
export const BENCHES: readonly (readonly [u: number, v: number, turn: number])[] = [[-5.6, 5.4, 2.4], [5.6, 5.4, -2.4], [-15.4, 28.4, Math.PI], [15.4, 28.4, Math.PI], [24.6, 28.4, Math.PI], [-10.6, 48.4, -1.2], [-23.6, 48.4, 1.2], [8, 41, 0], [-5.2, 11.6, 1.57], [5.2, 11.6, -1.57]];
/** Árvores de rua, em dois renques entre a praça e o cais, e na avenida. */
export const STREET_TREES: readonly Uv[] = [[-7.6, 11], [7.6, 11], [-7.6, 17.4], [7.6, 17.4], [-33, -3.9], [-24, -3.9], [32.4, -3.9], [41, -3.9]];
/** O chafariz de água morna, no meio da praça. */
export const SPRING = { at: [0, 0.6], r: 1.9 } as const;
/** Coisas de rua que se contornam: a banca de jornal, o carro a vapor, a caixa de correio e os caixotes do cais. */
export const STREET = { news: [-10.4, -2.6], clock: [-22, -4.1], cafe: [23.6, -4.1], car: [17.4, 2.2], post: [9.6, 6], crates: [33.8, 27.3] } as const satisfies Record<string, Uv>;

/** Quem tem nome na cidade: onde fica e para que lado olha. A jornaleira na banca, o acendedor debaixo de um lampião, a mecânica junto do carro, e o sobrinho na porta da casa. */
export const CITY_FOLK = { zulmira: [-9.6, -1.1, 0.25], quim: [-15.2, -2.7, -0.2], dalva: [15.6, 3.8, 0.3], caetano: [2.7, -5, -0.25], isaura: [-20.4, -4.3, 0.15], benta: [21.6, -4.2, -0.2] } as const;
/** Por onde anda quem passa na rua. Os de `loop` dão a volta; os outros vão, param um pouco e voltam. */
export const STROLLS: readonly { readonly way: readonly Uv[]; readonly loop?: true; readonly pace: number }[] = [
  { way: [[-44, -5.5], [-12.4, -5.5]], pace: 1.15 }, { way: [[-12, 1.4], [-43, 1]], pace: 1.3 }, { way: [[11, 4.95], [45, 4.95]], pace: 1.05 }, { way: [[13.4, -5.6], [44, -5.5]], pace: 0.95 },
  { way: [[-5.6, 3.6], [0, 6.4], [5.6, 3.6], [4.4, -3.2], [-4.4, -3.2]], loop: true, pace: 0.85 }, { way: [[-40, 25.4], [-9, 25.2], [9, 25.4], [40, 25.2]], pace: 1.2 }, { way: [[30.4, 27], [12, 26.8]], pace: 0.9 },
  { way: [[0.9, 20], [0.9, 41.4], [-9, 42.4], [-15, 42.4]], pace: 1 }, { way: [[-38, 22.2], [-11, 22.2]], pace: 0.9 },
];
/** Os nove lampiões da estrada do oeste, nas medidas da terra: estão fora da cidade, e do lado do cerco. */
export const ROAD_LAMPS: readonly Uv[] = [[110, 211.4], [118, 210.8], [126, 209.6], [134, 208.2], [142, 206.2], [150, 203.8], [158, 202.8], [166, 203.2], [174, 203.4]];
/** O acampamento de quem cercou a cidade: barracas, estandartes e cavaletes de ponta, a partir do meio dele. */
export const SIEGE = {
  at: [198, 158], tents: [[-18, -7, 0.3], [-9, -12, -0.2], [2, -14.4, 0.1], [13, -10, -0.4], [20, -1, -0.2], [-20, 6, 0.5]], banners: [[-14.6, -5], [6.4, -12.6], [17.4, -5.6], [-6, 9]], stakes: [[-10, 12, 0.2], [-2, 13, -0.1], [7, 12.6, 0.15], [15, 10.4, -0.3]],
} as const satisfies { at: Uv; tents: readonly (readonly [number, number, number])[]; banners: readonly Uv[]; stakes: readonly (readonly [number, number, number])[] };

/** O que ninguém atravessa. */
export const CITY_BLOCKS: readonly BlockDef[] = [
  ...TERRACES.map(({ at: [u, v] }) => ({ at: off([u, v - PAIR.deep / 2]), half: [PAIR.wide / 2 + 0.05, PAIR.deep / 2 + 0.3] as const })),
  { at: off([BOILERS.at[0], BOILERS.at[1] - BOILERS.deep / 2]), half: [BOILERS.wide / 2 + 0.1, BOILERS.deep / 2 + 0.35] },
  { at: off([MARKET.at[0], MARKET.at[1] - MARKET.deep / 2]), half: [MARKET.wide / 2 + 0.1, MARKET.deep / 2 + 0.1] },
  { at: off([WORKS.at[0], WORKS.at[1] - WORKS.deep / 2]), half: [WORKS.wide / 2 + 0.2, WORKS.deep / 2 + 0.2] },
  { at: off([STREET.car[0], STREET.car[1]]), half: [1.75, 0.85] },
  ...SIEGE.tents.map(([u, v, turn]) => ({ at: [SIEGE.at[0] + u, SIEGE.at[1] + v - 1.2] as const, half: [1.35, 1.25] as const, turn })), ...SIEGE.stakes.map(([u, v, turn]) => ({ at: [SIEGE.at[0] + u, SIEGE.at[1] + v] as const, half: [1.5, 0.35] as const, turn })),
  // Os quintais das casas do cais, com a cerca viva que dá para a avenida.
  { at: off([-24.8, 12]), half: [15.3, 4.2] }, { at: off([24.8, 12]), half: [15.3, 4.2] },
];
export const CITY_POSTS: readonly (readonly [u: number, v: number, r: number])[] = [
  ...STREETLAMPS.map(([u, v]) => [...off([u, v]), 0.24] as const), ...BENCHES.map(([u, v]) => [...off([u, v]), 0.62] as const),
  ...Object.values(CITY_FOLK).map(([u, v]) => [...off([u, v]), 0.42] as const), ...ROAD_LAMPS.map(([u, v]) => [u, v, 0.24] as const), ...SIEGE.banners.map(([u, v]) => [SIEGE.at[0] + u, SIEGE.at[1] + v, 0.2] as const),
  ...STREET_TREES.map(([u, v]) => [...off([u, v]), 0.5] as const), [...off(SPRING.at), SPRING.r], [...off(BANDSTAND.at), BANDSTAND.r], [...off(STREET.news), 0.95], [...off(STREET.clock), 0.26], [...off(STREET.cafe), 0.8], [...off(STREET.post), 0.3], [...off(STREET.crates), 1],
];
/** Dentro da cidade nada nasce do chão sozinho. */
export const paved = (u: number, v: number): boolean => { const du = u - CITY.at[0], dv = v - CITY.at[1]; return (Math.abs(du) < 57 && dv > -20 && dv < 36.6) || Math.hypot(du - BANDSTAND.at[0], dv - BANDSTAND.at[1]) < 9 || (Math.abs(du) < 9 && dv < 46 && dv > 30); };
/** Quão dentro dela se está: 1 no meio, 0 na beira. */
export const inCity = (u: number, v: number): boolean => Math.hypot((u - CITY.at[0]) / 60, (v - CITY.at[1] - 14) / 42) < 1;
