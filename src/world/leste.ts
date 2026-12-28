/**
 * O que há em volta da Cidade do Vapor, só em números: o brejo para onde escorre a água quente dela, o ferro-velho das máquinas que ninguém desligou, e a segunda
 * linha do cerco, onde ficaram os oficiais. As regras, o cenário e o mapa leem daqui. Medidas da terra, em metros.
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

/** A Segunda Linha: a barraca do comando, os estandartes, e o trabuco que eles nunca terminaram de armar. */
export const LINE = {
  at: [234.6, 133.4], tents: [[214.4, 132.4, 0.4], [225, 123.4, 0.1], [241.4, 119.8, -0.1], [256.4, 122.4, -0.4], [225.4, 148, 0.2]], banners: [[219, 129.6], [237, 122], [252.6, 119.6], [229.6, 146.4], [243.4, 140.4]],
  stakes: [[228, 152.4, 0.1], [241, 150.6, -0.1], [250, 146.4, -0.35], [215.6, 145.4, 0.5]], engine: [241.6, 133.2, 0.5], fires: [[221.6, 126.8], [247, 131.4], [231.6, 137.6]],
} as const satisfies { at: Uv; tents: readonly (readonly [number, number, number])[]; banners: readonly Uv[]; stakes: readonly (readonly [number, number, number])[]; engine: readonly [number, number, number]; fires: readonly Uv[] };

export const EAST_BLOCKS: readonly BlockDef[] = [
  { at: [MIRE.outfall[0] + 0.8, MIRE.outfall[1] - 2], half: [2, 1.5], turn: MIRE.outfall[2] }, { at: [SCRAP.wreck[0], SCRAP.wreck[1]], half: [1.8, 1], turn: SCRAP.wreck[2] },
  ...LINE.tents.map(([u, v, turn]) => ({ at: [u, v - 1.2] as const, half: [1.35, 1.25] as const, turn })), ...LINE.stakes.map(([u, v, turn]) => ({ at: [u, v] as const, half: [1.5, 0.35] as const, turn })),
  { at: [LINE.engine[0], LINE.engine[1]], half: [2.2, 1.3], turn: LINE.engine[2] },
];
export const EAST_POSTS: readonly (readonly [u: number, v: number, r: number])[] = [
  ...SCRAP.heaps.map(([u, v, r]) => [u, v, r * 0.86] as const), [SCRAP.crane[0], SCRAP.crane[1], 0.8], ...SCRAP.lamps.map(([u, v]) => [u, v, 0.24] as const),
  ...LINE.banners.map(([u, v]) => [u, v, 0.2] as const), ...LINE.fires.map(([u, v]) => [u, v, 0.42] as const), [MIRE.boat[0], MIRE.boat[1], 0.9],
];
/** Lugar aberto: quanto da mata sobra ali. */
export const cleared = (u: number, v: number): number => {
  const open = (at: Uv, a: number, b: number, most: number) => most * Math.max(0, 1 - Math.hypot((u - at[0]) / a, (v - at[1]) / b) ** 3);
  return 1 - Math.max(open([247, 274], 27, 26, 0.72), open([262, 164], 23, 30, 0.95), open([235, 134], 29, 20, 0.86));
};

export const EAST_ROUNDS: Readonly<Record<'brejo' | 'ferro' | 'linha', RoundDef>> = {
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
  // Os oficiais. Cada grupo tem um estandarte, e enquanto ele está de pé ninguém recua.
  linha: { id: 'linha', level: [21, 25], every: 18, life: 4, harm: 2.65, gain: 1.92, packs: [
    { at: [219.6, 138.6], foes: [['guerreiro', 0, 0], ['guerreiro', -1.9, 0.7], ['guerreiro', 1.9, 0.7], ['lanceiro', -0.9, 2.4], ['lanceiro', 1, 2.4], ['alferes', 0, -2.6]] },
    { at: [232, 127.4], foes: [['bruto', 0, 0], ['lanceiro', -2.2, 1], ['lanceiro', 2.2, 1], ['guerreiro', 0, 2.5], ['alferes', 0.2, -2.7]] },
    { at: [249.6, 126.4], foes: [['bruto', -1.6, 0], ['bruto', 1.6, 0.5], ['guerreiro', -0.2, 2.6], ['lanceiro', -2.8, 2], ['alferes', 0, -2.8]] },
    { at: [236, 143.6], foes: [['bruto', 0, 0], ['guerreiro', -2.1, 0.7], ['guerreiro', 2.1, 0.7], ['lanceiro', 0, 2.5], ['alferes', 0.2, -2.7]] },
  ] },
};
