/** O Bosque das Folhas e a Vila da Chuva: 264 x 342 m num chão só. */
import { haze, Land, type LandDef } from './land';

/** Onde a cachoeira bate, que é de onde sai o primeiro riacho. */
export const FALL = [21, -6.6] as const;
/** A arena do templo caído, no alto da região. */
export const TEMPLE = { at: [-13, 0], r: 8.6 } as const;

/** O que as pessoas deixaram: tipo, lugar, para onde está virado e o raio que se contorna. */
export type Leaving = 'espantalho' | 'feno' | 'carroca' | 'nicho' | 'barco';
export const LEAVINGS: readonly (readonly [kind: Leaving, u: number, v: number, turn: number, r: number])[] = [
  ['espantalho', 14, 113.4, 0.2, 0.2], ['espantalho', 40.6, 120.4, -0.4, 0.2], ['feno', 23.6, 121.6, 0, 0.95], ['feno', 45.4, 101.6, 1, 0.95], ['feno', 20.8, 100.6, 2, 0.8],
  ['carroca', -35.4, 37.6, 0.5, 1.1], ['carroca', 73.4, 167.6, -0.8, 1.1], ['carroca', 20.6, 84.4, 2.2, 1.1],
  ['nicho', -59.4, 36.6, 0, 0.42], ['nicho', 89.6, 186.4, -0.2, 0.42], ['nicho', -88.6, 107.4, 0.3, 0.42], ['nicho', 5.6, 24.6, 0, 0.42], ['nicho', 19.4, 20.8, 0, 0.42], ['nicho', 68.4, 66.4, 0.1, 0.42],
  ['barco', -28.6, 58.2, 0.3, 0.9], ['barco', 96.4, 126.4, -0.5, 0.9],
];
/** Os trigais: meio, largura e fundo. Neles não nasce mais nada. */
export const FIELDS = [[17, 115, 17, 9], [36, 118, 16, 8], [18, 126, 16, 6]] as const;
/** Onde os corvos pousam, e quantos. */
export const FLOCKS: readonly (readonly [u: number, v: number, count: number])[] = [[12, 111.6, 6], [31, 119.6, 7], [-34, 41, 4], [-9, 34, 3], [54, 74, 5], [-46, 118, 6], [84, 176, 5], [-88, 180, 6], [4, 176, 4], [-104, 40, 4], [100, 222, 5], [-20, 74, 4]];
/** O moinho que já estava parado antes de tudo parar. */
export const OLD_MILL = [-47, 110] as const;

/** A Vila da Chuva: a praça, as casas (frente, largura, fundo, parede, telhado e se são de madeira) e o único lugar onde não chove. */
export const VILLAGE = { at: [100, 272], r: 7.4 } as const;
export const HOUSES: readonly (readonly [u: number, v: number, wide: number, long: number, walls: number, roof: number, wood: boolean])[] = [
  [88, 263, 3.6, 3.2, 2.6, 1.8, false], [94, 260.6, 3.1, 3, 2.2, 1.45, true], [112, 262.6, 3.8, 3.6, 3, 1.9, false], [117.4, 266, 3.2, 3, 2.3, 1.5, true],
  [79.4, 273, 3.5, 3.4, 2.5, 1.7, true], [77.6, 283, 3.4, 3.2, 2.4, 1.6, false], [122, 271.6, 3.6, 3.2, 2.7, 1.7, false], [123.6, 282, 3.2, 3, 2.3, 1.5, true],
];
export const DRY = { at: [125.6, 258.6], r: 2.7 } as const;

export const BOSQUE: LandDef = {
  id: 'bosque', origin: { x: 320, z: 0 }, bounds: { u0: -132, u1: 132, v0: -22, v1: 320 },
  pond: { at: [FALL[0] - 1.5, FALL[1] + 3.9], radiusX: 2.9, radiusZ: 2.5 },
  streams: [
    // Sai do lago, desce pela direita e corta a região de um lado ao outro.
    { id: 'riacho-claro', bed: [[21, -6.18, 2.66, 1.1], [21.1, -4.7, 2.6, 0.8], [22, -3, 2.2, 0.7], [24.1, -1.6, 1.4, 0.8], [26.7, -0.6, 1.05, 1], [29.6, 1.4, 1, 1.1], [32.5, 5.4, 1, 1.1], [36, 12.4, 1.1, 1], [39, 26, 1.4, 1], [34, 40, 1.7, 0.95], [20, 52, 1.9, 0.9], [2, 60, 2, 0.9], [-18, 60, 2, 0.95], [-40, 64, 2.1, 1], [-62, 75, 2.2, 1], [-86, 78, 2.2, 0.95], [-110, 88, 2.3, 0.9], [-136, 92, 2.4, 0.9]] },
    // Vem de fora, pela direita, e dá a volta no campo do moinho até o fundo.
    { id: 'riacho-fundo', bed: [[136, 118, 2.2, 1.1], [112, 122, 2.2, 1.1], [90, 134, 2.1, 1], [64, 142, 2.1, 0.95], [38, 144, 2.2, 0.9], [10, 152, 2.3, 0.9], [-16, 166, 2.3, 0.95], [-40, 182, 2.3, 1], [-52, 204, 2.4, 1], [-56, 226, 2.5, 1], [-58, 244, 2.5, 1], [-62, 270, 2.6, 1], [-58, 296, 2.6, 1], [-64, 326, 2.6, 1]] },
    // A água que não para de cair corre daqui: separa a mata da vila.
    { id: 'riacho-vila', bed: [[136, 240, 1.7, 1.2], [122, 247, 1.8, 1.2], [104, 250, 1.9, 1.15], [84, 249, 1.9, 1.1], [60, 256, 2, 1.1], [34, 268, 2, 1.1], [6, 272, 2, 1.05], [-24, 280, 2.1, 1.05], [-58, 292, 2.2, 1]] },
  ],
  roads: [
    { material: 'terra', points: [[24.4, 3.6, 0.7], [21.4, 3.7, 1], [17.4, 3.3, 1.1], [13, 3.2, 1], [8.5, 4.4, 1.1], [4, 3, 1.15], [0, 3.4, 1.1], [-3.4, 2.2, 1], [-7, 1.4, 1.2]] },
    // A Clareira Insone: do lago se entra nela, e a trilha dá a volta pelos três postos.
    { material: 'terra', points: [[17.4, 3.3, 0.8], [16.2, 9.4, 0.8], [13.6, 15.6, 1], [12.6, 22.4, 0.8], [17.6, 29, 1], [23.6, 26, 0.8], [26, 18.6, 1], [20, 14.2, 0.8], [13.6, 15.6, 1]] },
    // Do templo e do lago para o sul, até a ponte grande.
    { material: 'terra', points: [[8.5, 4.4, 0.9], [7, 12, 1], [2, 24, 1.1], [-6, 36, 1.1], [-9, 48, 1.1], [-8.4, 57.4, 1.1]] },
    { material: 'terra', points: [[-8.2, 63, 1.1], [-4, 72, 1.1], [8, 82, 1.1], [24, 90, 1.1], [40, 98, 1.1], [52, 112, 1.1], [58, 126, 1.1], [60, 138.6, 1.1]] },
    { material: 'terra', points: [[60.6, 145.2, 1.1], [64, 158, 1.1], [76, 176, 1.1], [92, 194, 1.1], [104, 214, 1.1], [109.6, 232, 1.1], [107.4, 246.8, 1.1]] },
    // Pela vila: da ponte à praça, e da praça ao portal.
    { material: 'calcada', points: [[106.6, 252.6, 1.2], [102.4, 259, 1.3], [100, 266, 1.4], [100, 276, 1.4], [98, 288, 1.2], [94.6, 302, 1.2], [94, 316, 1.2]] },
    { material: 'calcada', points: [[100, 271, 0.9], [90, 270.4, 0.8], [81, 274.6, 0.8]] }, { material: 'calcada', points: [[100, 271, 0.9], [110, 269.6, 0.8], [121, 273.4, 0.8]] },
    // O beco que ninguém usa.
    { material: 'terra', points: [[113, 267, 0.5], [114.8, 263.4, 0.45], [115.6, 258.4, 0.5], [122.4, 259.4, 0.55]] },
    // Para o oeste: a estrada velha, com a ponte que caiu.
    { material: 'terra', points: [[2, 24, 0.8], [-16, 28, 0.9], [-38, 34, 0.9], [-62, 40, 0.95], [-88, 38, 0.95], [-112, 32, 1], [-130, 28, 1]] },
    { material: 'terra', points: [[-62, 40, 0.8], [-68, 54, 0.85], [-71, 71.6, 0.85]] },
    { material: 'terra', points: [[-73, 81.4, 0.8], [-80, 96, 0.8], [-92, 112, 0.75], [-98, 130, 0.7]] },
    // Mata adentro, até o coro: ninguém abriu esta trilha. São os passos de quem não tem pé.
    { material: 'terra', points: [[-98, 130, 0.7], [-105, 145, 0.6], [-114, 160, 0.6], [-117, 177, 0.9], [-125, 192, 0.6], [-121, 207, 0.9], [-111, 214, 0.6], [-101, 217, 0.9], [-102, 204, 0.6], [-107, 189, 0.6], [-117, 177, 0.9]] },
    // Para a mina, a leste.
    { material: 'terra', points: [[24, 90, 0.8], [44, 80, 0.85], [66, 70, 0.85], [84, 66, 0.85], [96, 62.4, 0.9]] },
    // Sai da estrada velha, do outro lado da ponte caída, até a corda do pomar.
    { material: 'terra', points: [[-91.6, 111.4, 0.6], [-102, 114, 0.65], [-114, 113, 0.7]] },
    // Da estrada do oeste até o moinho velho.
    { material: 'terra', points: [[-80, 96, 0.55], [-70, 104, 0.6], [-58, 112, 0.6], [-48, 114, 0.7]] },
    // Do outro lado da ponte torta, até a cisterna.
    { material: 'terra', points: [[1.4, 163.8, 0.6], [2, 172, 0.7], [7, 181, 0.7], [12, 187.4, 0.8]] },
    // O Pasto das Galhadas: do moinho velho, a trilha dá a volta nos três grupos e sai na ponte torta.
    { material: 'terra', points: [[-48, 114, 0.7], [-36, 115.6, 0.7], [-25, 114.4, 0.8], [-17, 118, 0.9], [-9.4, 126.6, 0.8], [-14, 134, 0.8], [-26, 133, 0.9], [-31, 124.6, 0.8], [-25, 114.4, 0.8]] },
    { material: 'terra', points: [[-9.4, 126.6, 0.55], [-3, 136.6, 0.55], [2, 145.6, 0.55]] },
    // A Barranca do Musgo: sai da estrada da mina e sobe pela mata.
    { material: 'terra', points: [[66, 70, 0.7], [64.4, 60, 0.7], [68, 50, 0.9], [77, 43, 0.8], [84, 33, 0.9], [76, 24, 0.8], [65, 29, 0.9], [61.6, 40, 0.8], [68, 50, 0.9]] },
    // A Várzea Afogada: da última casa da vila para o oeste, rente ao riacho.
    { material: 'terra', points: [[81, 274.6, 0.7], [73.6, 281, 0.7], [66.4, 288.4, 0.8], [56, 292, 0.9], [46, 299, 0.8], [52, 308, 0.9], [66, 309.6, 0.8], [72.6, 300, 0.9], [66.4, 288.4, 0.8]] },
    // A trilha que se perde na mata do sul, para quem procura.
    { material: 'terra', points: [[58, 126, 0.6], [40, 128, 0.6], [20, 134, 0.55], [2, 145.6, 0.55]] },
  ],
  bridges: [
    { id: 'ponte-grande', name: 'Ponte Grande', at: [-8.3, 60.2], width: 2.2, gap: 0 },
    { id: 'ponte-moinho', name: 'Ponte do Moinho', at: [60.3, 142], width: 2.2, gap: 0 },
    { id: 'ponte-vila', name: 'Ponte da Vila', at: [107, 249.8], width: 2.2, gap: 0 },
    { id: 'ponte-caida', name: 'Ponte Caída', at: [-72, 76.5], width: 1.8, gap: 1.9 },
    { id: 'ponte-torta', name: 'Ponte Torta', at: [1, 154.6], width: 1.6, gap: 1.8 },
  ],
  fords: [{ id: 'vau-pedras', at: [31, 44.4], half: 1.7 }, { id: 'vau-fundo', at: [-54, 214], half: 1.7 }],
  marks: [
    { id: 'lago', kind: 'lago', name: 'Lago da Queda', at: [20, -1], clear: 0 },
    { id: 'templo', kind: 'templo', name: 'Templo Caído', at: [-13, 0], clear: 10.5 },
    { id: 'clareira', kind: 'ronda', name: 'Clareira Insone', at: [19.4, 20.8], clear: 2.4 },
    { id: 'pasto', kind: 'ronda', name: 'Pasto das Galhadas', at: [-20.6, 124.4], clear: 2.4 },
    { id: 'barranca', kind: 'ronda', name: 'Barranca do Musgo', at: [73, 36.6], clear: 2.4 },
    { id: 'varzea', kind: 'ronda', name: 'Várzea Afogada', at: [59.4, 300], clear: 2.4 },
    { id: 'coro', kind: 'ronda', name: 'Mata do Coro', at: [-111, 195], clear: 2.4 },
    { id: 'moinho', kind: 'moinho', name: 'Moinho Parado', at: [36, 108], clear: 7.5 },
    { id: 'mina', kind: 'masmorra', name: 'Mina das Raízes', at: [99, 60], clear: 6 },
    { id: 'moinho-velho', kind: 'moinho', name: 'Moinho Velho', at: [-47, 113.4], clear: 6.5 },
    { id: 'cisterna', kind: 'masmorra', name: 'Cisterna Afogada', at: [12, 186], clear: 6 },
    { id: 'pomar', kind: 'masmorra', name: 'Pomar Suspenso', at: [-116, 110], clear: 7 },
    { id: 'pouso-lago', kind: 'pouso', name: 'Pouso do Lago', at: [18.2, 1.3], clear: 0 },
    { id: 'pouso-ponte', kind: 'pouso', name: 'Pouso da Ponte', at: [-14.4, 53.6], clear: 2.6 },
    { id: 'pouso-campo', kind: 'pouso', name: 'Pouso do Campo', at: [47, 119], clear: 2.6 },
    { id: 'pouso-velho', kind: 'pouso', name: 'Pouso do Pasto', at: [-36.4, 121.4], clear: 2.6 },
    { id: 'pouso-barranca', kind: 'pouso', name: 'Pouso da Barranca', at: [58.4, 62], clear: 2.6 },
    { id: 'pouso-mata', kind: 'pouso', name: 'Pouso da Mata', at: [-100.6, 149], clear: 2.6 },
    { id: 'pouso-oeste', kind: 'pouso', name: 'Pouso do Oeste', at: [-90, 33.4], clear: 2.6 },
    { id: 'pouso-sul', kind: 'pouso', name: 'Pouso do Sul', at: [82, 192], clear: 2.6 },
    { id: 'pouso-praca', kind: 'pouso', name: 'Pouso da Praça', at: [88, 278], clear: 2.6 },
    { id: 'vila', kind: 'vila', name: 'Vila da Chuva', at: [VILLAGE.at[0], VILLAGE.at[1]], clear: 13 },
    { id: 'saida-vila', kind: 'saida', name: 'Praça do Portal', at: [94, 312], clear: 3 },
    { id: 'seco', kind: 'dom', name: 'O lugar seco', at: [DRY.at[0], DRY.at[1]], clear: 4.4, secret: true },
    { id: 'saida-refugio', kind: 'torre', name: 'Refúgio e Torre de Babel', at: [-127.6, 28.6], clear: 3 },
    { id: 'arvore', kind: 'arvore', name: 'A árvore sem folhas', at: [-92, 190], clear: 9, secret: true },
  ],
  blocks: [
    // O morro da mina, e a casa e a torre do moinho.
    { at: [99, 54.6], half: [9.5, 4.4] }, { at: [36, 104.8], half: [1.9, 1.7] }, { at: [27.4, 105.6], half: [1.9, 1.8] }, { at: [12, 184.2], half: [2.9, 2.2] }, { at: [OLD_MILL[0], OLD_MILL[1]], half: [1.9, 1.7] },
    ...HOUSES.map(([u, v, w, l]) => ({ at: [u, v - l / 2] as const, half: [w / 2 + 0.15, l / 2 + 0.1] as const })),
  ],
  // O paredão da cachoeira, em anfiteatro em volta da queda.
  cliffs: [[[-1.6, -400], [-1, -15.6], [1.2, -14.4], [3.6, -13.4], [8.4, -11.4], [11.4, -9.6], [16, -7.4], [17, -6], [23.6, -6], [47.4, 8.6], [48.4, -400]]],
  posts: [[VILLAGE.at[0], VILLAGE.at[1], 1.3], [5.6, -0.9, 0.75], [30.2, 109.4, 0.75], [94.8, 63.4, 0.3], [103.4, 63.2, 0.3], ...LEAVINGS.map(([, u, v, , r]) => [u, v, r] as const)],
  // Os caídos daqui levantam de novo. Aguentam uma rotação inteira e batem menos que os da estrada: é lugar de treinar. Um grupo leve, um de lanças e um com quem não sobe na Preamar e pune a Caça às Bruxas.
  rounds: [{ id: 'clareira', level: [1, 4], every: 25, life: 1.9, harm: 0.6, gain: 0.4, packs: [
    { at: [13.6, 15.6], foes: [['guerreiro', 0, 0], ['guerreiro', -1.5, 0.9], ['guerreiro', 1.5, 0.7], ['guerreiro', 0.2, 1.9], ['guerreiro', -0.6, -1.6]] },
    { at: [26, 18.6], foes: [['guerreiro', 0, 0], ['lanceiro', 1.6, 0.9], ['guerreiro', -1.5, 0.7], ['lanceiro', 0.3, 2], ['guerreiro', 0.8, -1.6]] },
    { at: [17.6, 29], foes: [['bruto', 0, 0], ['guerreiro', -1.8, 0.8], ['guerreiro', 1.8, 0.8], ['lanceiro', 0, 2.2]] },
  ] },
  // Campo aberto, com espaço para o cervo correr e para sair da frente dele. O segundo grupo tem lobos atrás dos cervos.
  { id: 'pasto', level: [4, 7], every: 28, life: 1.45, harm: 0.54, gain: 0.95, packs: [
    { at: [-17, 118], foes: [['cervo', 0, 0], ['cervo', -2.2, 1.2], ['cervo', 2, 1.4]] },
    { at: [-12.4, 131.4], foes: [['cervo', 0, 0], ['cervo', 2.3, 0.8], ['lobo', -2.6, 1.6], ['lobo', -1.6, -2.2], ['lobo', 1.6, 2.8]] },
    { at: [-29, 129.6], foes: [['cervo', 0, 0], ['cervo', -2.2, -1], ['cervo', 2.1, -1.2]] },
  ] },
  // Um urso, dois, e um com o que a matilha espera sobrar.
  { id: 'barranca', level: [7, 10], every: 40, life: 1.45, harm: 0.7, gain: 1.15, packs: [
    { at: [68, 50], foes: [['urso', 0, 0]] },
    { at: [84, 33], foes: [['urso', -1.5, 0], ['urso', 1.7, 0.8]] },
    { at: [65, 29], foes: [['urso', 0, 0], ['lobo', -2.8, 1.2], ['lobo', 2.8, 1.4], ['lobo', 0.2, 3]] },
  ] },
  // Os três bichos juntos, molhados até o osso: cada golpe deles leva lua.
  { id: 'varzea', level: [10, 14], every: 36, life: 2.5, harm: 1.45, gain: 1.3, packs: [
    { at: [56, 292], foes: [['encharcado', 0, 0], ['encharcado', -2.4, 1], ['encharcado', 2.4, 0.8], ['encharcado', -0.8, 2.8], ['encharcado', 1.2, -2.4]] },
    { at: [52, 308], foes: [['cervo-chuva', 0, 0], ['cervo-chuva', -2.3, 1], ['cervo-chuva', 2.2, 1.2], ['encharcado', 0, -2.8], ['encharcado', 0.4, 3]] },
    { at: [72.6, 300], foes: [['urso-chuva', 0, 0], ['cervo-chuva', -2.6, 1.6], ['cervo-chuva', 2.6, 1.2]] },
  ] },
  // O coro canta em roda, em volta da árvore que já dorme. As outras estão de pé, e enquanto ele cantar não caem.
  { id: 'coro', level: [14, 18], every: 40, life: 1.5, harm: 1.4, gain: 1.15, packs: [
    { at: [-117, 177], foes: [['druida', 0, 1.6], ['arvore', -2.1, -0.8], ['arvore', 2.1, -0.8]] },
    { at: [-121, 207], foes: [['druida', 0, 1.8], ['arvore', 0, -1.2], ['cervo', -2.5, 0.2], ['cervo', 2.5, 0.2]] },
    { at: [-101, 217], foes: [['druida', -1.4, 1.9], ['druida', 1.4, 1.9], ['arvore', -2.6, -0.8], ['arvore', 0, -1.9], ['arvore', 2.6, -0.8]] },
  ] }],
  camps: [
    { id: 'estrada', at: [2.4, 2.8], wake: 4.6, foes: [['guerreiro', -1, 0.2], ['guerreiro', -2.4, 1.2]] },
    { id: 'curva', at: [-7, 40], foes: [['guerreiro', -1.4, -1], ['lanceiro', 1.6, 0.6], ['guerreiro', 0.2, 2]] },
    { id: 'alcateia', at: [-14, 57], wake: 7.2, foes: [['lobo', -2.6, -1.4], ['lobo', 2.4, -2], ['lobo', -1.2, 2.8], ['lobo', 2.8, 1.8]] },
    { id: 'uivo', at: [20, 140], wake: 7.6, foes: [['lobo', -3, 0], ['lobo', 2.6, -2.2], ['lobo', 0, 3.2], ['lobo', 3.2, 1.6], ['lobo', -1.6, -3]] },
    { id: 'ponte', at: [0, 75], foes: [['guerreiro', -1.6, 0], ['guerreiro', 1.5, 0.8], ['lanceiro', 0, 2.4]] },
    { id: 'velha', at: [-50, 38], foes: [['lanceiro', 0, 0], ['lanceiro', -2.6, 1]] },
    { id: 'trigal', at: [52, 106], foes: [['bruto', 0, 0], ['guerreiro', -2.2, 1.2], ['guerreiro', 2, 1.4]] },
    { id: 'boca', at: [82, 68], foes: [['guerreiro', -1.6, -0.6], ['guerreiro', 1.4, 0.2], ['lanceiro', 0.2, 2.2]] },
    { id: 'sul', at: [72, 170], foes: [['guerreiro', -2, 0], ['bruto', 1, 0.6], ['lanceiro', -0.6, 2.6]] },
    { id: 'saida', at: [100, 210], foes: [['bruto', -1.4, 0], ['bruto', 1.6, 0.8]] },
    { id: 'mata', at: [-90, 118], foes: [['guerreiro', -1.4, 0], ['guerreiro', 1.6, 0.4], ['guerreiro', 0, 2.2], ['lanceiro', 0.4, -2.2]] },
    { id: 'guarda', at: [-88, 172], wake: 7, foes: [['bruto', 0, 0], ['lanceiro', -2.8, 0.8], ['lanceiro', 2.8, 0.8], ['guerreiro', 0, 2.6]] },
    { id: 'vila-praca', at: [96.6, 275.4], wake: 7.6, foes: [['guerreiro', -1.6, 0], ['lanceiro', 1.2, 1.4], ['guerreiro', 1.6, -1], ['lanceiro', -0.8, 2.6]] },
    { id: 'vila-beco', at: [118.4, 258.4], wake: 5.6, foes: [['bruto', 0, 0], ['guerreiro', -2, 0.8], ['lanceiro', 1.8, -0.6]] },
    { id: 'vila-sul', at: [95.6, 298], foes: [['bruto', -1.4, 0], ['guerreiro', 1.4, 0.6], ['guerreiro', 0, 2.2], ['lanceiro', 0.2, -2.2]] },
    { id: 'torta', at: [-6, 172], foes: [['lanceiro', -1.6, 0], ['guerreiro', 1.6, 0.6], ['guerreiro', 0, 2.4]] },
  ],
  wood(u, v) {
    const patch = haze(u * 0.045, v * 0.045, 3) * 0.7 + haze(u * 0.12, v * 0.12, 5) * 0.3;
    // Entre os dois riachos, a leste, é campo aberto: trigo e vento.
    const field = Math.max(0, 1 - Math.hypot((u - 38) / 44, (v - 106) / 27) ** 3), deep = Math.max(0, 1 - Math.hypot((u + 80) / 60, (v - 170) / 60) ** 2);
    return (patch - 0.18) * 1.15 * (1 - field) + 0.4 * deep;
  },
  bare: (u, v) => Math.hypot((u - VILLAGE.at[0]) / 1.35, v - VILLAGE.at[1]) < 17 || FIELDS.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + 0.6 && Math.abs(v - b) < d / 2 + 1.6) || LEAVINGS.some(([, a, b, , r]) => Math.hypot(u - a, v - b) < r + 0.9) || Math.hypot(u - TEMPLE.at[0], v - TEMPLE.at[1]) < TEMPLE.r + 2.2,
};
export const bosqueLand = new Land(BOSQUE);
