/**
 * O que há em volta de Montferraz, só em números: o brejo para onde escorre a água quente dela, o ferro-velho das máquinas que ninguém desligou, e o
 * bairro que ficou do lado de fora quando os obscuros chegaram. As regras, o cenário e o mapa leem daqui. Medidas da terra, em metros.
 */
import type { BlockDef, RoundDef, StreamDef } from './land';

type Uv = readonly [u: number, v: number];

/** O Brejo Morno: o cano por onde a cidade solta a água, o riacho que ele faz, e onde o barro ferve. */
export const MIRE = {
  at: [250, 273.4], outfall: [270.4, 250.6, -0.5],
  vents: [[262.6, 258], [253, 265.4], [244.4, 272.6], [238.4, 283.4], [229, 292.4], [257.6, 279], [246.6, 262], [235, 269.6]],
  mud: [[261.4, 263.6, 3.4], [253.6, 268.6, 4], [246.6, 278, 4.4], [240.4, 288.6, 4], [252.6, 261, 3.6], [240.6, 268.4, 4.2], [235, 279, 3.8], [262.4, 272, 4], [252, 285.6, 4.2], [229, 276, 3.6]],
  reeds: [[262.4, 256.6], [252.4, 262.8], [246.6, 266.6], [239.8, 276.4], [244.6, 279.2], [235.6, 288.4], [229.4, 288.8], [264.6, 259.4], [259.4, 257.4], [255.4, 268.4], [249.4, 264.4], [247.4, 275.6], [240.4, 271.4], [241.6, 285.6], [234.4, 281.4], [231.6, 294.6], [226, 290]], boat: [236.4, 277.4, 0.9],
} as const satisfies { at: Uv; outfall: readonly [number, number, number]; vents: readonly Uv[]; /** Onde o chão é barro: lugar e raio. */ mud: readonly (readonly [number, number, number])[]; reeds: readonly Uv[]; boat: readonly [number, number, number] };
/** Sai quente do cano e vai para o sul, tão raso que se anda por dentro dele de ponta a ponta. */
export const WARM_BROOK: StreamDef = { id: 'agua-morna', bed: [[271.6, 248.6, 0.95, 1.1], [266, 255, 1.2, 1], [258, 262, 1.5, 0.8], [250, 267.4, 1.7, 0.7], [243, 274, 1.75, 0.7], [238, 284, 1.7, 0.75], [229, 293, 1.8, 0.8], [217, 304, 1.9, 0.9], [204, 318, 1.9, 1]] };
export const WARM_SHALLOWS = [{ at: [266, 255], half: 6 }, { at: [258, 262], half: 7 }, { at: [250, 267.4], half: 7 }, { at: [243, 274], half: 7 }, { at: [238, 284], half: 7 }, { at: [229, 293], half: 7 }] as const;

/** O Ferro-Velho: montes de peça, o guindaste que descarregava o carvão, um carro tombado e os trilhos que não vão a lugar nenhum. */
export const SCRAP = {
  at: [262, 164], heaps: [[249.4, 164.8, 2.2], [259.6, 175.6, 1.9], [275.4, 174, 2.3], [268.4, 158, 1.8], [256, 143.8, 2], [269.4, 144, 1.9], [247, 175.6, 1.7], [275.6, 185.4, 1.8], [254.6, 183.8, 1.6], [251.6, 158.4, 0.9], [259.4, 161.4, 0.8], [272.6, 161.4, 1], [263.4, 170, 0.8], [274.6, 150.4, 1.1], [251, 150.8, 1], [262.8, 184.4, 0.7], [246.4, 169.8, 0.9]],
  crane: [264.4, 165.4], wreck: [256.4, 164.8, 0.7], soil: [[254, 169, 7.4], [268.6, 178.6, 7.6], [262, 150.4, 8], [263, 161.4, 6.6], [271.4, 166.4, 5], [251.4, 158.6, 4.6]], lamps: [[260.4, 180.4], [257.4, 154.6], [271.4, 170.6]], vents: [[263.6, 153.4], [250.6, 171.6], [273.6, 176.6]],
} as const satisfies { at: Uv; heaps: readonly (readonly [number, number, number])[]; crane: Uv; wreck: readonly [number, number, number]; /** Terra batida, preta de carvão. */ soil: readonly (readonly [number, number, number])[]; lamps: readonly Uv[]; vents: readonly Uv[] };

/**
 * O Bairro Velho: a parte de Montferraz que estava do lado de fora na noite em que os postes se apagaram. As casas estão inteiras, e as mesas, postas. No meio há uma
 * praça com quatro postes, e é lá que o Apagador fica.
 */
export const OLD_TOWN = {
  at: [235, 134], square: 13, houses: [[218.6, 122.6, 2, 21], [228.4, 120.4, 3, 22], [241.6, 120.4, 3, 23], [251.4, 122.6, 2, 24]], lamps: [[228, 129.4], [242, 129.4], [228, 139.4], [242, 139.4]],
  car: [251.4, 134.4, 1.2], carts: [[219.6, 131.8, 0.5]], bags: [[229.6, 124.4], [243.6, 124.2], [223.2, 137.6], [248.6, 140.6]],
} as const satisfies { at: Uv; square: number; /** Onde fica o meio da frente, quantos andares, e a semente. */ houses: readonly (readonly [number, number, 2 | 3, number])[]; lamps: readonly Uv[]; car: readonly [number, number, number]; carts: readonly (readonly [number, number, number])[]; bags: readonly Uv[] };
/** A Estrada Apagada: até onde chegou quem tentou sair pelo norte. O que ficou, a partir do meio dela. */
export const DARK_ROAD = {
  at: [198, 158], car: [-1.6, -12.6, -0.25], carts: [[-16, -5.4, 0.4], [12.6, -11, -0.7], [18.4, 1.4, 1.1]], bags: [[-12.6, -8], [-4.8, -9.6], [6.4, -12.4], [14.8, -7.6], [-18, 6.4], [2.6, 11.8]], fallen: [[-9.4, 11.4, 0.4], [9.6, 11, -0.9]], pits: [[-13, 1, 1.5], [0.6, -4, 1.9], [12, 3.4, 1.4], [-5, 7.6, 1.2]],
} as const satisfies { at: Uv; car: readonly [number, number, number]; carts: readonly (readonly [number, number, number])[]; bags: readonly Uv[]; fallen: readonly (readonly [number, number, number])[]; /** Manchas de escuro no chão, só para ver. */ pits: readonly (readonly [number, number, number])[] };
/** A cerca: onde ela corta cada estrada que sai de Montferraz, e para que lado ela corre. Nunca de perfil para quem olha. Ninguém passa; quem leva um poste na mão passa. */
export const FENCE = [[160, 204.6, 1], [172.6, 190.4, 0.2], [266.5, 198, 0.12], [221, 250.3, 0], [200.6, 260.2, -1]] as const satisfies readonly (readonly [u: number, v: number, way: number])[];
/** Meia largura do vão por onde se passa, e a distância de um moirão ao outro dali para fora. */
export const FENCE_HALF = 2.1, FENCE_STEP = 2.3;
/** Os moirões de uma cerca: três de cada lado do vão. */
export const fencePosts = ([u, v, way]: (typeof FENCE)[number]): Uv[] => [-1, 1].flatMap((s) => [0, 1, 2].map((k): Uv => { const d = s * (FENCE_HALF + k * FENCE_STEP); return [u + Math.cos(way) * d, v + Math.sin(way) * d]; }));

export const EAST_BLOCKS: readonly BlockDef[] = [
  { at: [MIRE.outfall[0] + 0.8, MIRE.outfall[1] - 2], half: [2, 1.5], turn: MIRE.outfall[2] }, { at: [SCRAP.wreck[0], SCRAP.wreck[1]], half: [1.8, 1], turn: SCRAP.wreck[2] },
  ...OLD_TOWN.houses.map(([u, v]) => ({ at: [u, v - 2.8] as const, half: [3.75, 3.1] as const })), { at: [OLD_TOWN.car[0], OLD_TOWN.car[1]], half: [1.75, 0.85], turn: OLD_TOWN.car[2] },
  { at: [DARK_ROAD.at[0] + DARK_ROAD.car[0], DARK_ROAD.at[1] + DARK_ROAD.car[1]], half: [1.75, 0.85], turn: DARK_ROAD.car[2] },
];
export const EAST_POSTS: readonly (readonly [u: number, v: number, r: number])[] = [
  ...SCRAP.heaps.map(([u, v, r]) => [u, v, r * 0.86] as const), [SCRAP.crane[0], SCRAP.crane[1], 0.8], ...SCRAP.lamps.map(([u, v]) => [u, v, 0.24] as const),
  ...OLD_TOWN.lamps.map(([u, v]) => [u, v, 0.24] as const), ...OLD_TOWN.carts.map(([u, v]) => [u, v, 1] as const), ...OLD_TOWN.bags.map(([u, v]) => [u, v, 0.55] as const),
  ...DARK_ROAD.carts.map(([u, v]) => [DARK_ROAD.at[0] + u, DARK_ROAD.at[1] + v, 1] as const), ...DARK_ROAD.bags.map(([u, v]) => [DARK_ROAD.at[0] + u, DARK_ROAD.at[1] + v, 0.55] as const),
  ...FENCE.flatMap((f) => fencePosts(f).map(([u, v]) => [u, v, 0.34] as const)), [MIRE.boat[0], MIRE.boat[1], 0.9],
];
/** Lugar aberto: quanto da mata sobra ali. */
export const cleared = (u: number, v: number): number => {
  const open = (at: Uv, a: number, b: number, most: number) => most * Math.max(0, 1 - Math.hypot((u - at[0]) / a, (v - at[1]) / b) ** 3);
  return 1 - Math.max(open([247, 274], 27, 26, 0.72), open([262, 164], 23, 30, 0.95), open([235, 134], 31, 24, 0.94));
};

export const EAST_ROUNDS: Readonly<Record<'brejo' | 'ferro' | 'linha' | 'praca', RoundDef>> = {
  // A água é morna o ano inteiro, e os javalis daqui nunca passaram fome. O velho anda com os novos.
  brejo: { id: 'brejo', level: [14, 18], every: 17, life: 2.3, harm: 1.45, gain: 1.62, packs: [
    { at: [262, 271], foes: [['javali', 0, 0], ['javali', -2.4, 1.1], ['javali', 2.3, 1.2], ['javali', 0, 2.9]] },
    { at: [252, 285], foes: [['javali-velho', 0, 0], ['javali', -2.6, 1.3], ['javali', 2.6, 1.2]] },
    { at: [229, 276], foes: [['javali-velho', -1.5, 0], ['javali-velho', 1.8, 0.8], ['javali', 0, 3.2], ['javali', -0.2, -2.9]] },
  ] },
  // As mulas ainda procuram o carvão que carregavam, e os guardas ainda guardam o portão que foi derretido.
  ferro: { id: 'ferro', level: [17, 21], every: 18, life: 2.8, harm: 1.8, gain: 1.6, packs: [
    { at: [254, 169.6], foes: [['guarda', 0, 0], ['guarda', -1.9, 1], ['guarda', 1.9, 1], ['guarda', 0, 2.5], ['guarda', 0.2, -2.1]] },
    { at: [269, 180], foes: [['mula', 0, 0], ['guarda', -2.6, 1.2], ['guarda', 2.6, 1.2], ['guarda', 0, 2.9]] },
    { at: [262.4, 149], foes: [['mula', -1.6, 0], ['mula', 1.8, 0.8], ['guarda', 0, 3.1], ['guarda', -0.2, -2.7]] },
  ] },
  // As ruas do Bairro Velho. O breu fica no meio, a estaca atrás, e os vultos aparecem onde ninguém está olhando.
  linha: { id: 'linha', level: [30, 30], every: 18, life: 5.6, harm: 3.7, gain: 6, packs: [
    { at: [212.6, 133.4], foes: [['vulto', 0, 0], ['vulto', -2.1, 0.9], ['vulto', 2.1, 0.9], ['estaca', 0, -3], ['mancha', -1.1, 2.6], ['mancha', 1.1, 2.6]] },
    { at: [221, 147.4], foes: [['breu', 0, 0], ['mancha', -2.4, 1.2], ['mancha', 2.4, 1.2], ['vulto', 0, 3], ['vulto', 0.2, -3]] },
    { at: [249.6, 147], foes: [['breu', -2, 0], ['breu', 2, 0.6], ['estaca', 0, -3.4], ['mancha', 0, 3]] },
    { at: [261.4, 131.6], foes: [['vulto', -1.4, 0], ['vulto', 1.4, 0.5], ['estaca', -2.6, -2.4], ['estaca', 2.6, -2.2], ['mancha', -0.8, 2.8], ['mancha', 1, 2.8]] },
  ] },
  // Um só, e só ele: volta a cada cinco minutos, como os outros chefes.
  praca: { id: 'praca', level: [30, 30], every: 300, life: 1.7, harm: 1.4, gain: 1.6, packs: [{ at: [OLD_TOWN.at[0], OLD_TOWN.at[1]], foes: [['apagador', 0, 0]] }] },
};
