/**
 * Crowford, só em números: a cidade que cresceu em volta do Instituto, e o que há na neve em volta dela. As regras, o cenário e o mapa leem daqui.
 *
 * A planta é um mapa do céu: uma praça redonda, com doze casas em meia-lua, uma por signo, e o Instituto fechando o fundo. A frente fica aberta, para nada tapar
 * quem anda. As medidas da cidade são a partir do meio da praça, em metros: `u` para a direita e `v` para quem olha.
 */
import type { BlockDef, RoundDef } from './land';

type Uv = readonly [u: number, v: number];
export const CROW = { at: [214, 390], /** O meio, com a esfera. */ r: 5.2, /** Até onde vai a praça redonda. */ plaza: 21 } as const;
const off = ([u, v]: Uv): Uv => [CROW.at[0] + u, CROW.at[1] + v];

/** Os doze signos, na ordem do ano. As casas vão da esquerda para a direita, com o Instituto entre a sexta e a sétima. */
export const SIGNS = ['aries', 'touro', 'gemeos', 'cancer', 'leao', 'virgem', 'libra', 'escorpiao', 'sagitario', 'capricornio', 'aquario', 'peixes'] as const;
export type Sign = (typeof SIGNS)[number];
/** As estrelas de cada um, de -1 a 1, e quais se ligam. São as figuras de verdade, simplificadas. */
export const STARS: Readonly<Record<Sign | 'serpentario', { readonly at: readonly Uv[]; readonly lines: readonly (readonly [a: number, b: number])[] }>> = {
  aries: { at: [[-0.9, 0.1], [-0.1, -0.35], [0.55, -0.1], [0.8, 0.3]], lines: [[0, 1], [1, 2], [2, 3]] },
  touro: { at: [[-0.95, -0.7], [-0.25, -0.1], [0.05, 0.15], [0.3, -0.05], [0.95, -0.8], [0.1, 0.45], [-0.35, 0.85]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]] },
  gemeos: { at: [[-0.45, -0.9], [0.4, -0.9], [-0.5, -0.2], [0.42, -0.2], [-0.75, 0.8], [-0.2, 0.75], [0.25, 0.78], [0.8, 0.8]], lines: [[0, 2], [2, 4], [2, 5], [1, 3], [3, 6], [3, 7], [2, 3]] },
  cancer: { at: [[-0.7, 0.8], [0, 0.1], [0.1, -0.25], [0.7, 0.55], [0.15, -0.9]], lines: [[0, 1], [1, 2], [1, 3], [2, 4]] },
  leao: { at: [[-0.9, 0.35], [-0.6, -0.15], [0.3, -0.1], [0.55, -0.5], [0.4, -0.85], [0.8, -0.9], [0.45, 0.45], [-0.55, 0.45]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [7, 0]] },
  virgem: { at: [[-0.9, -0.5], [-0.35, -0.3], [0.1, -0.15], [0.3, 0.4], [-0.15, 0.75], [0.6, -0.55], [0.9, 0.7]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [3, 6]] },
  libra: { at: [[0, -0.85], [-0.65, -0.15], [0.65, -0.2], [-0.8, 0.7], [0.7, 0.65]], lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4]] },
  escorpiao: { at: [[0.8, -0.9], [0.95, -0.55], [0.85, -0.2], [0.4, -0.35], [0.1, 0.05], [-0.05, 0.5], [-0.35, 0.85], [-0.8, 0.8], [-0.95, 0.4], [-0.7, 0.15]], lines: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] },
  sagitario: { at: [[-0.75, -0.1], [-0.25, -0.35], [0.2, -0.1], [0.1, 0.4], [-0.45, 0.45], [0.65, -0.45], [0.95, 0.05], [0.5, 0.85]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [2, 6], [3, 7], [5, 6]] },
  capricornio: { at: [[-0.9, -0.55], [-0.6, -0.3], [0, 0.55], [0.35, 0.65], [0.9, -0.35], [0.2, -0.2]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
  aquario: { at: [[-0.95, -0.25], [-0.45, -0.5], [0.05, -0.4], [0.3, -0.65], [0.4, -0.1], [0.75, 0.35], [0.35, 0.8], [-0.2, 0.4]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 4], [4, 5], [5, 6], [2, 7]] },
  peixes: { at: [[-0.9, -0.75], [-0.65, -0.95], [-0.55, -0.6], [-0.1, 0.35], [0.05, 0.85], [0.45, 0.45], [0.9, 0.2], [0.75, -0.05]], lines: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 5]] },
  // O décimo terceiro. Está no céu como os outros, no meio do caminho do sol; é a cidade que não o conta.
  serpentario: { at: [[0, -0.95], [-0.45, -0.45], [0.45, -0.4], [-0.4, 0.45], [0.35, 0.5], [-0.95, -0.1], [-0.7, 0.2], [0.75, 0.15], [0.98, -0.35]], lines: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [5, 6], [6, 3], [4, 7], [7, 8]] },
};

/** Uma casa de signo: onde fica o meio da frente, para que lado olha, e a largura. As seis da esquerda e as seis da direita abrem em arco, viradas para a esfera. */
export interface SignHouse { readonly sign: Sign; readonly at: Uv; readonly turn: number; readonly wide: number; readonly tall: number }
export const HOUSE = { wide: 4.5, deep: 4.4 } as const;
/** A meia-lua das casas: onde fica a frente da casa `k` (0 é a que encosta no Instituto), de um lado ou do outro. Toda fachada olha para a praça e para quem vê a tela. */
export const crescent = (k: number, side: 1 | -1): { at: Uv; turn: number } => ({ at: [side * (17.2 + 5.75 * k), -18.2 + 14.6 * (k / 5) ** 2], turn: -side * (0.06 + 0.1 * k) });
export const SIGN_HOUSES: readonly SignHouse[] = SIGNS.map((sign, i) => ({ sign, ...(i > 5 ? crescent(i - 6, 1) : crescent(5 - i, -1)), wide: HOUSE.wide, tall: 4.7 + 0.45 * ((i * 5) % 3) }));
/** O Instituto: o corpo, as duas alas e a torre do observatório. `at` é o meio da porta. */
export const INSTITUTE = { at: [0, -18.6], wide: 25, deep: 9, wall: 7.2, tower: 4.4, dome: 13.5 } as const;

/** Os canteiros entre a rua das casas e a praça. */
export const PLANTERS: readonly Uv[] = [-1, 1].flatMap((s): Uv[] => [[s * 22.4, -5.4], [s * 27.4, -2.8], [s * 32.6, 0.4], [s * 24.6, 2.6], [s * 37.8, 3.6], [s * 30, 5.8]].map(([u, v]): Uv => [u!, v!])).filter(([u, v]) => u > 0 || v < 2);
/** De que lado da porta cada boneco de neve fica, a partir do meio da casa. */
export const SNOWMEN: readonly Uv[] = SIGN_HOUSES.map(({ at: [u, v], turn }, i): Uv => { const x = i % 2 ? -1.35 : 1.35, z = 1.1; return [u + x * Math.cos(turn) + z * Math.sin(turn), v - x * Math.sin(turn) + z * Math.cos(turn)]; });
/** Lampiões, com a luz presa num vidro: em volta da esfera, na frente das casas, e na descida. */
export const CROW_LAMPS: readonly Uv[] = [
  [-8.2, -6.2], [8.2, -6.2], [-8.6, 6.4], [8.6, 6.4], [-14.4, -13.6], [14.4, -13.6], [-25.6, -11.8], [25.6, -11.8], [-37, -5.2], [37, -5.2], [-3.4, 21], [3.4, 21], [-3.4, 30], [3.4, 30], [-47.6, 4.4], [-29, 6.4], [29, 6.4],
];
/** Coisas da praça que se contornam: a esfera, a banca das cartas, o forno dos pães, o poleiro do correio, a luneta de rua e os bancos. */
export const CROW_THINGS = { sphere: [0, 0], cards: [-10.6, 8.2], oven: [11.6, 7.6], perch: [-6.4, 17.4], glass: [21, -8.6] } as const satisfies Record<string, Uv>;
export const CROW_BENCHES: readonly (readonly [u: number, v: number, turn: number])[] = [[-7.6, 3.4, 1.99], [7.6, 3.4, -1.99], [-3.6, 7.6, 2.7], [3.6, 7.6, -2.7]];
/** Quem tem nome na cidade: onde fica e para que lado olha. */
export const CROW_FOLK = { vicente: [-4.9, 18.6, 0.2], iolanda: [19.4, -8, -0.3], augusta: [0, -15.2, 0], martim: [-19.6, -10.4, 0.5], ciro: [-10.4, 9.8, 0.25], odete: [11.4, 9.2, -0.2] } as const;
/** Por onde se anda na praça. */
export const CROW_STROLLS: readonly { readonly way: readonly Uv[]; readonly loop?: true; readonly pace: number }[] = [
  { way: Array.from({ length: 6 }, (_, k): Uv => { const { at } = crescent(5 - k, -1); return [at[0] + 1, at[1] + 3.2]; }), pace: 1 }, { way: Array.from({ length: 6 }, (_, k): Uv => { const { at } = crescent(k, 1); return [at[0] - 1, at[1] + 3.2]; }), pace: 1.1 },
  { way: Array.from({ length: 12 }, (_, i): Uv => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 15.6, -Math.cos(a) * 15.6 + 1]; }), loop: true, pace: 0.85 },
  { way: [[-1.4, 33], [-1.2, 20], [-1.6, 9]], pace: 1.1 }, { way: [[-48, 6.4], [-30, 4.4], [-18, 2]], pace: 1.2 }, { way: [[1.8, 9], [1.6, 26]], pace: 0.9 }, { way: [[38, 1.4], [20, 1.8]], pace: 0.95 },
];

/** O muro baixo da frente, com o portão no meio, e o portão do poente, por onde se chega do Passo. */
export const CROW_GATES = { south: [0, 33.4], west: [-52, 6.6] } as const satisfies Record<string, Uv>;

/** As Portas Velhas: a rua que ficou vazia. As casas caíram, e as portas continuam de pé, cada uma com o seu guarda. Lugar, giro, e se ainda tem a porta. */
export const OLD_DOORS = {
  at: [160, 430], doors: [[150, 421.4, 0.1, true], [157, 419.6, -0.1, false], [164.6, 420.6, 0.15, true], [172, 423, 0.3, true], [147.6, 434, -0.2, false], [156.4, 436.4, 0.1, true], [166.6, 437, -0.1, true], [174.4, 434.6, 0.25, false], [153, 449.4, 0, true], [163, 451, 0.2, false], [171.6, 449, -0.15, true]],
  hearths: [[153.6, 415.2, 0.1], [168, 416.2, -0.1], [145.4, 441.4, 0.3], [179.6, 444.6, -0.25]],
} as const satisfies { at: Uv; doors: readonly (readonly [number, number, number, boolean])[]; hearths: readonly (readonly [number, number, number])[] };
/** A Boca da Montanha: os fornos do lado de fora, o carvão e o portão que os anões fecharam. */
export const FORGES = {
  at: [254, 440], gate: [262.6, 421.6], kilns: [[246, 430.4], [258.6, 433], [244.6, 447.4], [262, 449.6]], heaps: [[250.6, 426.4, 1.7], [267, 438, 1.9], [240.6, 439.4, 1.5], [253, 455.4, 1.8]], rails: [[262.6, 424], [259, 431], [254, 440], [252, 452]], cart: [256.4, 435.6],
} as const satisfies { at: Uv; gate: Uv; kilns: readonly Uv[]; heaps: readonly (readonly [number, number, number])[]; rails: readonly Uv[]; cart: Uv };
/** A Brita, do lado de fora do portão, perto da fogueira. */
export const BRITA = [233.4, 432.6, 0.4] as const;
/** A Casa Treze: o laboratório que ficou fora da cidade, com o teto aberto para o céu. */
export const THIRTEEN = {
  at: [206, 474], r: 9, wall: 13.4, pillars: [[-6.6, -4.4], [6.6, -4.4], [-6.6, 4.6], [6.6, 4.6]], jars: [[-10.4, -6.8], [-11.6, 0.4], [10.6, -6.4], [11.6, 1], [-3.8, -10.6], [4, -10.6]],
} as const satisfies { at: Uv; r: number; wall: number; pillars: readonly Uv[]; jars: readonly Uv[] };

/** Dentro da praça e das casas. */
export const inCrowford = (u: number, v: number): boolean => { const a = u - CROW.at[0], b = v - CROW.at[1]; return Math.hypot(a / 53, (b + 2) / 27) < 1 || (Math.abs(a) < 7 && b > 0 && b < 36); };
/** Onde o chão é calçado: a praça, a rua da meia-lua com o chão das casas, a descida e a entrada do poente. */
export const crowPaved = (u: number, v: number): boolean => {
  const a = u - CROW.at[0], b = v - CROW.at[1], k = (Math.abs(a) - 17.2) / 5.75, front = -18.2 + 14.6 * (Math.max(0, k) / 5) ** 2;
  return Math.hypot(a, b) < 21.4 || (Math.abs(a) < 49 && b > front - 6 && b < front + 6.4) || (Math.abs(a) < 3.6 && b > 0 && b < 35) || (a < 0 && a > -54 && Math.abs(b - 6) < 3.4);
};
/** Quanto sobra da mata nos lugares abertos daqui. */
export const crowCleared = (u: number, v: number): number => {
  const open = (at: Uv, a: number, b: number, most: number) => most * Math.max(0, 1 - Math.hypot((u - at[0]) / a, (v - at[1]) / b) ** 3);
  return 1 - Math.max(open(CROW.at, 70, 44, 1), open(OLD_DOORS.at, 25, 26, 0.92), open(FORGES.at, 25, 26, 0.94), open(THIRTEEN.at, 30, 25, 0.9));
};

export const CROW_BLOCKS: readonly BlockDef[] = [
  { at: off([0, INSTITUTE.at[1] - INSTITUTE.deep / 2]), half: [INSTITUTE.wide / 2 + 0.2, INSTITUTE.deep / 2] },
  ...SIGN_HOUSES.map(({ at, turn, wide }) => { const d = HOUSE.deep / 2; return { at: off([at[0] - Math.sin(turn) * d, at[1] - Math.cos(turn) * d]), half: [wide / 2 + 0.1, d + 0.05] as const, turn }; }),
  ...[-1, 1].map((s) => ({ at: off([s * 5.7, CROW_GATES.south[1]]), half: [3.4, 0.5] as const })), ...[-1, 1].map((s) => ({ at: off([CROW_GATES.west[0], CROW_GATES.west[1] + s * 4.2]), half: [0.5, 1.5] as const })),
  { at: [FORGES.gate[0], FORGES.gate[1] - 1], half: [8.2, 1.4] },
  // O fundo da Casa Treze; os lados caíram.
  { at: [THIRTEEN.at[0], THIRTEEN.at[1] - THIRTEEN.wall], half: [11, 0.9] },
];
export const CROW_POSTS: readonly (readonly [u: number, v: number, r: number])[] = [
  ...([[CROW_THINGS.sphere, 2.7], [CROW_THINGS.cards, 1.15], [CROW_THINGS.oven, 1.25], [CROW_THINGS.perch, 0.6], [CROW_THINGS.glass, 0.6]] as const).map(([at, r]) => { const [u, v] = off(at); return [u, v, r] as const; }),
  ...CROW_LAMPS.map((l) => { const [u, v] = off(l); return [u, v, 0.24] as const; }), ...CROW_BENCHES.map(([a, b]) => { const [u, v] = off([a, b]); return [u, v, 0.7] as const; }),
  ...PLANTERS.map((l) => { const [u, v] = off(l); return [u, v, 0.66] as const; }), ...SNOWMEN.map((l) => { const [u, v] = off(l); return [u, v, 0.36] as const; }),
  ...Object.values(CROW_FOLK).map(([a, b]) => { const [u, v] = off([a, b]); return [u, v, 0.42] as const; }),
  [BRITA[0], BRITA[1], 0.42] as const,
  ...OLD_DOORS.doors.map(([u, v]) => [u, v, 0.75] as const), ...OLD_DOORS.hearths.flatMap(([u, v, turn]) => [[u, v, 1], [u + Math.sin(turn) * 1.5, v + Math.cos(turn) * 1.5, 0.72]] as const), [FORGES.cart[0], FORGES.cart[1], 0.85] as const, ...FORGES.kilns.map(([u, v]) => [u, v, 1.35] as const), ...FORGES.heaps.map(([u, v, r]) => [u, v, r * 0.86] as const),
  ...THIRTEEN.pillars.map(([a, b]) => [THIRTEEN.at[0] + a, THIRTEEN.at[1] + b, 0.6] as const), ...THIRTEEN.jars.map(([a, b]) => [THIRTEEN.at[0] + a, THIRTEEN.at[1] + b, 0.75] as const),
];
export const CROW_ROUNDS: Readonly<Record<'portas' | 'fornos' | 'treze' | 'heitor', RoundDef>> = {
  // A rua que ficou vazia. O golem não sai de perto da porta dele; os bonecos pequenos vêm para cima de quem passa.
  portas: { id: 'portas', level: [24, 28], every: 19, life: 3, harm: 2, gain: 2, packs: [
    { at: [156, 427], foes: [['golem', 0, 0], ['nevao', -2.5, 1.3], ['nevao', 2.5, 1.2], ['nevao', 0.2, 2.9]] },
    { at: [170, 428], foes: [['nevao', 0, 0], ['nevao', -2, 1], ['nevao', 2, 1], ['nevao', -1, -2], ['nevao', 1.2, -2.1], ['nevao', 0, 2.6]] },
    { at: [160, 443], foes: [['golem', -1.8, 0], ['golem', 1.9, 0.6], ['nevao', 0, 3], ['nevao', -0.2, -2.8]] },
  ] },
  // Trabalham em dupla: enquanto um sopra o fogo, o outro chega com o malho.
  fornos: { id: 'fornos', level: [26, 30], every: 19, life: 3.1, harm: 2.3, gain: 1.8, packs: [
    { at: [245, 438.4], foes: [['malho', 0, 0], ['malho', -2.2, 0.9], ['foleiro', 1.6, -1.8], ['foleiro', -1, 2.6]] },
    { at: [258, 441], foes: [['malho', -1.4, 0], ['malho', 1.5, 0.4], ['malho', 0, 2.4], ['foleiro', -2.4, -1.8], ['foleiro', 2.4, -1.6]] },
    { at: [250, 451], foes: [['foleiro', 0, -1.8], ['foleiro', -2.4, 0.6], ['foleiro', 2.4, 0.6], ['malho', 0, 1], ['malho', 0.4, 3.2]] },
  ] },
  // O que saiu da Casa Treze. Mais fortes do que qualquer obscuro, porque já foram um, e alguém pôs uma estrela dentro.
  treze: { id: 'treze', level: [30, 30], every: 20, life: 6.6, harm: 4, gain: 5.4, packs: [
    { at: [205, 489], foes: [['escorpiao', 0, 0], ['gemeos', -2.7, 1.2], ['gemeos', 2.7, 1], ['sagitario', 0, -3.4]], calm: 'treze' },
    { at: [191, 466], foes: [['gemeos', -1.4, 0], ['gemeos', 1.5, 0.6], ['sagitario', -0.2, -3], ['gemeos', 0, 3]] },
    { at: [222, 470], foes: [['escorpiao', -1.6, 0], ['escorpiao', 1.9, 0.8], ['sagitario', -2.6, -2.4], ['sagitario', 2.4, -2.2]] },
  ] },
  // Só está ali para lutar enquanto a reitora pedir, e uma vez terminado não volta.
  heitor: { id: 'heitor', level: [30, 30], every: 40, life: 1, harm: 1, gain: 1, packs: [{ at: [THIRTEEN.at[0], THIRTEEN.at[1] - 5.4], foes: [['serpentario', 0, 0]], quest: 'treze' }] },
};
