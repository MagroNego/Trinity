/**
 * O Amparo, só em números: o vilarejo no fundo de uma bacia, para onde Montferraz manda quem está virando árvore; e a Derrubada, onde o
 * escuro ainda corta uma árvore que já caiu. As regras, o cenário e o mapa leem daqui. As medidas do vilarejo são a partir do meio dele; `v` cresce para quem olha.
 */
import type { BlockDef, RoundDef } from './land';

type Uv = readonly [u: number, v: number];
/** O meio do vilarejo, na terra; até onde é plano; e a que altura fica o fundo da bacia. */
export const AMPARO = { at: [36, 212], r: 17, low: -5.2 } as const satisfies { at: Uv; r: number; low: number };
const off = ([u, v]: Uv): Uv => [AMPARO.at[0] + u, AMPARO.at[1] + v];

/** Quem mora ali. A vidreira fica fora do vilarejo, no alto da beira: escolheu o lugar de onde se veem os postes da cidade. */
export const AMPARO_FOLK = { anselmo: [12.6, 1.4, -0.5], vera: [5.6, -7.4, -0.1], dita: [-7.4, 5.6, 0.35], horacio: [3.4, 7.6, 0.1], ines: [25.4, -12.6, 0.5] } as const;
/** O alto da beira, onde ela está. */
export const LOOKOUT: Uv = off([25, -12]);

/**
 * Os que já terminaram: lugar, tamanho, semente, e para que lado está a cadeira de visita. O primeiro é o do meio, a primeira pessoa que chegou; o segundo,
 * o pai da Dita; os dois seguintes escolheram ficar encostados.
 */
export const ROOTED: readonly { readonly at: Uv; readonly size: number; readonly seed: number; readonly chair: number }[] = [
  { at: [-0.6, -1.4], size: 1.5, seed: 1, chair: 0.2 }, { at: [-9.4, 4.2], size: 1.12, seed: 2, chair: 0.6 }, { at: [-5.6, -10.6], size: 1.16, seed: 3, chair: 0.5 }, { at: [-4.1, -10.9], size: 1.02, seed: 4, chair: -0.4 },
  { at: [-13.6, -2.4], size: 1.2, seed: 5, chair: 0.7 }, { at: [12.2, -7.4], size: 1.1, seed: 6, chair: -0.5 }, { at: [-12.4, 11], size: 1, seed: 7, chair: 0.4 }, { at: [10.4, 11.4], size: 1.14, seed: 8, chair: -0.6 },
  { at: [-1.4, 13.6], size: 0.96, seed: 9, chair: 0.1 }, { at: [16.4, -12.6], size: 1.08, seed: 10, chair: -0.3 }, { at: [-19.4, 6.4], size: 1.1, seed: 11, chair: 0.6 },
];
/** As casas: de pedra e palha. Ninguém ali corta madeira. */
export const HUTS: readonly { readonly at: Uv; readonly turn: number; readonly wide: number }[] = [
  { at: [-10.4, -7], turn: 0.35, wide: 2 }, { at: [1.6, -11], turn: 0, wide: 2.2 }, { at: [-15.6, 3.4], turn: 0.5, wide: 1.8 }, { at: [14.6, -3.4], turn: -0.45, wide: 1.9 },
];
export const TENT = { at: [6.4, -9.4], turn: -0.15 } as const;
/** O portão com o sino, no fim da trilha; o poste onde a Dita se mede; o círculo de giz do Horácio; os canteiros; e o cais por onde chega o barco, já no rio. */
export const YARD = { gate: [16.6, 1.2, -1.15], ruler: [-6.2, 4.4], chalk: [3.4, 7.4], beds: [[-11.6, -0.6, 0.3], [8.4, 4.4, -0.2], [-4.6, 9.6, 0.1]], pot: [6.4, 0.6], dock: [2.6, 47.4, 0.05] } as const;

/** A Derrubada: o toco no meio, a árvore que caiu, tocos menores, e o que os lenhadores deixaram para trás. As medidas são da terra. */
export const FELLING = {
  at: [-22, 216], stump: [-23, 211.6], trunk: [-33.4, 207.6, 0.18], stumps: [[-13, 208, 0.7], [-16.6, 224.6, 0.6], [-30.6, 222.4, 0.75], [-9.6, 217.6, 0.55], [-36, 215, 0.6], [-24.6, 229, 0.6]],
  piles: [[-11, 212, 0.4], [-31.4, 226.6, -0.3]], cart: [-15.4, 230.4, 0.5],
} as const satisfies { at: Uv; stump: Uv; trunk: readonly [number, number, number]; stumps: readonly (readonly [number, number, number])[]; piles: readonly (readonly [number, number, number])[]; cart: readonly [number, number, number] };
/** O que sobrou da árvore. Só está ali para lutar enquanto o Anselmo pedir, e uma vez terminado não volta. */
export const STUMP_ROUND: RoundDef = { id: 'toco', level: [30, 30], every: 40, life: 1.7, harm: 1.4, gain: 1.6, packs: [{ at: [FELLING.stump[0], FELLING.stump[1]], foes: [['toco', 0, 0]], quest: 'toco' }] };

export const AMPARO_BLOCKS: readonly BlockDef[] = [
  { at: off([TENT.at[0], TENT.at[1] - 1.2]), half: [1.6, 1.3], turn: TENT.turn }, { at: [FELLING.trunk[0], FELLING.trunk[1]], half: [7.4, 1.05], turn: FELLING.trunk[2] },
  ...FELLING.piles.map(([u, v, turn]) => ({ at: [u, v] as const, half: [1.3, 0.75] as const, turn })), { at: [FELLING.cart[0], FELLING.cart[1]], half: [1, 0.7], turn: FELLING.cart[2] },
  ...YARD.beds.map(([u, v, turn]) => ({ at: off([u, v]), half: [1.1, 0.55] as const, turn })),
];
export const AMPARO_POSTS: readonly (readonly [u: number, v: number, r: number])[] = [
  ...ROOTED.map(({ at, size }) => [...off(at), 0.42 * size] as const), ...HUTS.map(({ at, wide }) => [...off([at[0], at[1] - wide * 0.4]), wide * 0.98] as const),
  ...FELLING.stumps.map(([u, v, r]) => [u, v, r * 0.9] as const), [...off([YARD.ruler[0], YARD.ruler[1]]), 0.14], [...off([YARD.pot[0], YARD.pot[1]]), 0.5],
];
/** Quanto da mata sobra ali: na bacia pouca, na Derrubada nenhuma. */
export const thinned = (u: number, v: number): number => {
  const open = (at: Uv, a: number, b: number, most: number) => most * Math.max(0, 1 - Math.hypot((u - at[0]) / a, (v - at[1]) / b) ** 4);
  return 1 - Math.max(open(AMPARO.at, 23, 21, 1), open(LOOKOUT, 9, 8, 1), open(FELLING.at, 21, 18, 1));
};
/** No vilarejo, no alto da beira e em volta do toco não nasce mais nada além de capim. */
export const tended = (u: number, v: number): boolean => Math.hypot(u - AMPARO.at[0], (v - AMPARO.at[1] - 1) * 1.05) < 21 || Math.hypot(u - LOOKOUT[0], v - LOOKOUT[1]) < 5.5 || Math.hypot(u - FELLING.stump[0], v - FELLING.stump[1] - 2) < 14;
/** O escuro continua o serviço de quem estava ali. Corta o que já caiu, e quem chega perto. */
export const FELLING_ROUND: RoundDef = { id: 'derrubada', level: [30, 30], every: 18, life: 8.4, harm: 5.5, gain: 3.6, packs: [
  { at: [-12.6, 222], foes: [['lenhador', 0, 0], ['lenhador', -2, 0.9], ['mancha', 2, 0.8], ['mancha', 0.1, 2.6], ['lenhador', -0.3, -2.3]] },
  { at: [-36, 221.2], foes: [['lenhador', 0, 0], ['lenhador', -2.1, 0.9], ['estaca', 0.4, -2.8], ['mancha', 1.8, 2.2]] },
  { at: [-21.8, 227.6], foes: [['lenhador', -1.5, 0], ['lenhador', 1.6, 0.4], ['vulto', 0, 2.5], ['lenhador', 0.2, -2.4], ['mancha', -3, -0.9]] },
] };
