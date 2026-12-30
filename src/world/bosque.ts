/** A terra inteira num chão só, 498 x 468 m: o Bosque das Folhas, o Refúgio a oeste, a Vila da Chuva ao sul, depois dela o Passo da Nevasca, e a leste Montferraz. */
import { CITY, CITY_BLOCKS, CITY_POSTS, inCity, paved } from './cidade';
import { haze, Land, type LandDef } from './land';
import { clearOf, DEEDS, sightOf } from './deeds';
import { cleared, EAST_BLOCKS, EAST_POSTS, EAST_ROUNDS, MIRE, OLD_TOWN, SCRAP, WARM_BROOK, WARM_SHALLOWS } from './leste';
import { CROW, CROW_BLOCKS, CROW_POSTS, CROW_ROUNDS, crowCleared, crowPaved, FORGES, inCrowford, OLD_DOORS, THIRTEEN } from './crowford';
import { GATHERS, HOME, kept, SPOT_POSTS } from './gather';
import { AMPARO, AMPARO_BLOCKS, AMPARO_POSTS, FELLING, FELLING_ROUND, LOOKOUT, STUMP_ROUND, tended, thinned } from './amparo';

/** Onde a cachoeira bate, que é de onde sai o primeiro riacho. */
export const FALL = [21, -6.6] as const;
/** A arena do templo caído, no alto da região. */
export const TEMPLE = { at: [-13, 0], r: 8.6 } as const;

/** O que as pessoas deixaram: tipo, lugar, para onde está virado e o raio que se contorna. */
export type Leaving = 'espantalho' | 'feno' | 'carroca' | 'nicho' | 'barco';
export const LEAVINGS: readonly (readonly [kind: Leaving, u: number, v: number, turn: number, r: number])[] = [
  ['espantalho', 14, 113.4, 0.2, 0.2], ['espantalho', 40.6, 120.4, -0.4, 0.2], ['feno', 23.6, 121.6, 0, 0.95], ['feno', 45.4, 101.6, 1, 0.95], ['feno', 12.4, 104.2, 2, 0.8],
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
/** O Refúgio da Vigília: a praça. A igreja, a torre, as barracas e o resto são medidos a partir dela. */
export const REFUGE = { at: [-166, 26], r: 8.8 } as const;
/** O Portão do Sul: onde a calçada da vila acaba e a subida começa. */
export const SOUTH = { at: [94, 322], r: 8.6 } as const;
/** O Passo da Nevasca: a cabana, o degelo e o lago são medidos a partir daqui; `lake` é o lago gelado, e `stairs`, o pé da escadaria da lua. */
export const PASS = { at: [96, 392], lake: [83, 392], r: 9.2, thaw: [102.2, 398.5], hut: [104.4, 392], stairs: [57, 381] } as const;
/** Os túmulos da Vigília: lugar, giro e altura. */
export const GRAVES: readonly (readonly [u: number, v: number, turn: number, tall: number])[] = Array.from({ length: 46 }, (_, i) => { const row = Math.floor(i / 8), a = haze(i * 3.1, 1.7, 61), b = haze(i * 5.3, 9.1, 62); return [-187 + (i % 8) * 5.2 + 1.4 * a, 214 + row * 7.4 + 1.6 * b, 0.5 * (a - 0.5), 0.62 + 0.5 * b] as const; })
  .filter(([u, v]) => [[-160, 220], [-179, 226], [-183, 246], [-162, 248], [-171, 235]].every(([a, b]) => Math.hypot(u - a!, v - b!) > 4.6));
/** Quanto já é neve: a beira dela é rasgada, e umas manchas passam para o lado de cá. */
const snow = (u: number, v: number): number => v - 350 + 11 * (haze(u * 0.05, v * 0.05, 41) - 0.5) + 7 * (haze(u * 0.24, v * 0.24, 43) - 0.5);

/** O poste de luz caído, no canto da praça, embaixo de um lampião aceso: o pé dele. Não é daqui, e a Lua sabe de onde é. */
export const FALLEN_LAMP = [104.6, 270.9] as const;
export const DRY = { at: [125.6, 258.6], r: 2.7 } as const;

/** Quem mora no Refúgio, onde fica e para que lado olha: 0 é de frente. A Irmã Celeste atende dentro da igreja. */
export const RESIDENTS = { mirela: [-5.3, 1.5, 0.55], bastiao: [5.1, 1.2, -0.6], noa: [-4, 7, 0.7], firmina: [5.6, 6, -0.75], tobias: [4.4, -5.8, -0.3] } as const;
/** O que se contorna na praça do Refúgio, a partir do meio dela: a fonte, as barracas, o caldeirão, a bigorna, os lampiões e a torre. */
export const HAVEN_POSTS: readonly (readonly [u: number, v: number, r: number])[] = [
  [0, -1.2, 1.5], [-7.4, 0.2, 1.1], [-6.4, 0.3, 0.9], [7.3, 0, 1.1], [6.4, 0.1, 0.9], [7.7, 2.6, 0.9], [-6.6, 6.9, 1.1], [-5.6, 7.1, 0.8], [7.4, 5.2, 1.1], [7, 6.6, 0.9], [4.5, 7.7, 0.5], [8.6, 1.9, 0.4], [-8.6, 1.7, 0.35],
  ...Object.values(RESIDENTS).map(([u, v]) => [u, v, 0.42] as const), [7.6, -12.4, 4.95], [2.3, -7.2, 0.25], [-1.9, 8.6, 0.25], [2.6, 8.7, 0.25], [-1.9, -7.2, 0.25],
];

export const BOSQUE: LandDef = {
  id: 'bosque', origin: { x: 320, z: 0 }, bounds: { u0: -206, u1: 292, v0: -22, v1: 530 },
  pond: { at: [FALL[0] - 1.5, FALL[1] + 3.9], radiusX: 2.9, radiusZ: 2.5 },
  streams: [
    // Sai do lago, desce pela direita e corta a região de um lado ao outro.
    { id: 'riacho-claro', bed: [[21, -6.18, 2.66, 1.1], [21.1, -4.7, 2.6, 0.8], [22, -3, 2.2, 0.7], [24.1, -1.6, 1.4, 0.8], [26.7, -0.6, 1.05, 1], [29.6, 1.4, 1, 1.1], [32.5, 5.4, 1, 1.1], [36, 12.4, 1.1, 1], [39, 26, 1.4, 1], [34, 40, 1.7, 0.95], [20, 52, 1.9, 0.9], [2, 60, 2, 0.9], [-18, 60, 2, 0.95], [-40, 64, 2.1, 1], [-62, 75, 2.2, 1], [-86, 78, 2.2, 0.95], [-110, 88, 2.3, 0.9], [-136, 92, 2.4, 0.9], [-156, 112, 2.4, 0.95], [-182, 117, 2.5, 1], [-212, 110, 2.5, 1]] },
    // Vem de fora, pela direita, e dá a volta no campo do moinho até o fundo.
    { id: 'riacho-fundo', bed: [[298, 92, 2.1, 1], [270, 98, 2.1, 1], [238, 112, 2.2, 1], [206, 118, 2.2, 1.05], [172, 111, 2.2, 1.1], [136, 118, 2.2, 1.1], [112, 122, 2.2, 1.1], [90, 134, 2.1, 1], [64, 142, 2.1, 0.95], [38, 144, 2.2, 0.9], [10, 152, 2.3, 0.9], [-16, 166, 2.3, 0.95], [-40, 182, 2.3, 1], [-52, 204, 2.4, 1], [-56, 226, 2.5, 1], [-58, 244, 2.5, 1], [-62, 270, 2.6, 1], [-58, 296, 2.6, 1], [-64, 322, 2.6, 1], [-80, 338, 2.7, 1], [-108, 346, 2.7, 1], [-142, 344, 2.8, 1], [-176, 350, 2.8, 1], [-212, 346, 2.8, 1]] },
    // A água que não para de cair corre daqui: separa a mata da vila.
    // Antes disso atravessa a cidade, reto, entre dois muros.
    { id: 'riacho-vila', bed: [[298, 222, 2.1, 1], [280, 233, 2.3, 0.9], [264, 238.4, 2.65, 0.75], [243, 238.4, 2.65, 0.75], [222, 238.4, 2.65, 0.75], [201, 238.4, 2.65, 0.75], [180, 238.4, 2.65, 0.75], [158, 234, 2, 1], [136, 240, 1.7, 1.2], [122, 247, 1.8, 1.2], [104, 250, 1.9, 1.15], [84, 249, 1.9, 1.1], [60, 256, 2, 1.1], [34, 268, 2, 1.1], [6, 272, 2, 1.05], [-24, 280, 2.1, 1.05], [-58, 292, 2.2, 1]] },
    WARM_BROOK,
  ],
  roads: [
    { material: 'terra', points: [[24.4, 3.6, 0.7], [21.4, 3.7, 1], [17.4, 3.3, 1.1], [13, 3.2, 1], [8.5, 4.4, 1.1], [4, 3, 1.15], [0, 3.4, 1.1], [-3.4, 2.2, 1], [-7, 1.4, 1.2]] },
    // A Clareira dos Soldados: do lago se entra nela, e a trilha dá a volta pelos três postos.
    { material: 'terra', points: [[17.4, 3.3, 0.8], [16.2, 9.4, 0.8], [13.6, 15.6, 1], [12.6, 22.4, 0.8], [17.6, 29, 1], [23.6, 26, 0.8], [26, 18.6, 1], [20, 14.2, 0.8], [13.6, 15.6, 1]] },
    // Do templo e do lago para o sul, até a ponte grande.
    { material: 'terra', points: [[8.5, 4.4, 0.9], [7, 12, 1], [2, 24, 1.1], [-6, 36, 1.1], [-9, 48, 1.1], [-8.4, 57.4, 1.1]] },
    { material: 'terra', points: [[-8.2, 63, 1.1], [-4, 72, 1.1], [8, 82, 1.1], [24, 90, 1.1], [40, 98, 1.1], [52, 112, 1.1], [58, 126, 1.1], [60, 138.6, 1.1]] },
    { material: 'terra', points: [[60.6, 145.2, 1.1], [64, 158, 1.1], [76, 176, 1.1], [92, 194, 1.1], [104, 214, 1.1], [109.6, 232, 1.1], [107.4, 246.8, 1.1]] },
    // Pela vila: da ponte à praça, e da praça ao portal.
    { material: 'calcada', points: [[106.6, 252.6, 1.2], [102.4, 259, 1.3], [100, 266, 1.4], [100, 276, 1.4], [98, 288, 1.2], [94.6, 302, 1.2], [94, 314, 1.3], [94, 322, 1.4], [93.4, 331, 1.2]] },
    // Do portão para cima: a calçada acaba, a chuva vira neve, e a trilha é a de quem já subiu.
    { material: 'terra', points: [[93.4, 331, 1], [97, 341, 1], [107, 352, 1]] },
    { material: 'neve-pisada', points: [[106, 351, 1], [116, 364, 1], [121, 378, 1], [120, 390, 1], [115.6, 397.6, 1], [111, 397.2, 1], [106.5, 395.8, 1.05], [102, 396.4, 1.05], [97.6, 395, 1.1], [92.4, 394.4, 1.2]] },
    // Da cabana do Passo para o nascente, até o portão de Crowford; e a descida da praça para o sul.
    { material: 'neve-pisada', points: [[120, 390, 1], [126, 399, 0.9], [136, 405, 0.95], [148, 406, 1], [156, 401.4, 1.1], [163, 397, 1.4], [174, 395.4, 1.6]] },
    { material: 'neve-pisada', points: [[214, 424, 1.4], [214, 432, 1.1], [206, 441, 0.9], [197, 449, 0.9], [190.4, 458, 0.9], [190.8, 468, 1], [197, 476, 1.1], [206, 477.6, 1.4]] },
    // A rua que ficou vazia, com as portas de pé: sai da estrada e volta para ela na descida.
    { material: 'neve-pisada', points: [[148, 406, 0.8], [147, 416, 0.9], [156, 427, 1], [170, 428, 1], [178, 436, 0.8], [168, 443, 0.9], [156, 442, 0.9], [156, 427, 0.9]] },
    { material: 'neve-pisada', points: [[178, 436, 0.7], [188, 437, 0.7], [198, 436, 0.7], [207, 440, 0.8]] },
    // Para a Boca da Montanha.
    { material: 'neve-pisada', points: [[214, 432, 0.9], [226, 431, 0.8], [238, 436, 0.9], [252, 437, 1.1], [262, 428, 1], [252, 437, 1.1], [251, 450, 0.9], [240, 453, 0.8], [234, 444, 0.8], [238, 436, 0.8]] },
    { material: 'neve-pisada', points: [[240, 453, 0.7], [234, 463, 0.7], [224, 470, 0.8], [216, 474, 1]] },
    // Do outro lado do lago, a escadaria; e dali para o oeste, o campo branco.
    { material: 'neve-pisada', points: [[73.4, 393.4, 1], [66, 391.4, 0.95], [59, 387, 1], [57, 382.6, 1.1]] },
    { material: 'neve-pisada', points: [[66, 391.4, 0.8], [54, 397, 0.8], [42, 396, 0.9], [32, 389, 0.9], [18, 385, 0.9], [9, 394, 0.8], [16, 404, 0.9], [32, 406, 0.9], [42, 396, 0.9]] },
    { material: 'neve-pisada', points: [[9, 394, 0.7], [-4, 397, 0.7], [-17, 394, 0.8], [-30, 389, 0.9], [-43, 396, 0.8], [-38, 407, 0.9], [-24, 409, 0.8], [-17, 394, 0.8]] },
    // Da toca até a ponte branca, e da ponte, pela mata que ninguém queria, até os túmulos.
    { material: 'neve-pisada', points: [[-43, 396, 0.7], [-62, 389, 0.7], [-84, 376, 0.7], [-104, 362, 0.75], [-111.6, 350, 0.8]] },
    { material: 'terra', points: [[-112, 341, 0.8], [-117, 324, 0.75], [-130, 302, 0.7], [-142, 278, 0.7], [-152, 258, 0.8], [-162, 248, 0.9]] },
    // A Vigília: a volta pelos quatro cantos do cemitério, e a saída para a Mata dos Druidas.
    { material: 'terra', points: [[-162, 248, 0.9], [-183, 246, 0.9], [-184, 236, 0.8], [-179, 226, 0.9], [-160, 220, 0.9], [-157, 234, 0.8], [-162, 248, 0.9]] },
    // Do coro para dentro da mata fechada: a trilha é larga, de passo comprido.
    { material: 'terra', points: [[-117, 177, 0.8], [-127, 173, 0.9], [-136, 168, 0.95], [-146, 163, 1], [-160, 155, 1], [-172, 159, 0.95], [-174, 168, 1], [-167, 177, 0.95], [-156, 180, 1], [-148, 173, 0.95], [-146, 163, 1]] },
    { material: 'terra', points: [[-160, 220, 0.75], [-148, 209, 0.7], [-136, 199, 0.65], [-125, 192, 0.6]] },
    { material: 'calcada', points: [[100, 271, 0.9], [90, 270.4, 0.8], [81, 274.6, 0.8]] }, { material: 'calcada', points: [[100, 271, 0.9], [110, 269.6, 0.8], [121, 273.4, 0.8]] },
    // O beco que ninguém usa.
    { material: 'terra', points: [[113, 267, 0.5], [114.8, 263.4, 0.45], [115.6, 258.4, 0.5], [122.4, 259.4, 0.55]] },
    // Para o oeste: a estrada velha, com a ponte que caiu.
    { material: 'terra', points: [[2, 24, 0.8], [-16, 28, 0.9], [-38, 34, 0.9], [-62, 40, 0.95], [-88, 38, 0.95], [-112, 33, 1], [-130, 33, 1.05], [-144, 40, 1.1], [-156, 43.6, 1.2], [-165, 41, 1.3], [-166, 34, 1.5]] },
    // A praça até a igreja e até o pé da torre.
    { material: 'praca-ouro', points: [[-166, 26, 1.4], [-168.4, 22, 1.4], [-169.6, 19.6, 1.3]] }, { material: 'praca-ouro', points: [[-166, 26, 1.4], [-161.6, 21, 1.4], [-160.2, 18, 1.6]] },
    // Do Refúgio para o sul: o covil, o vau, e a corda do pomar.
    { material: 'terra', points: [[-162, 43, 0.9], [-171, 54, 0.85], [-176, 66, 0.9], [-187, 76, 0.9], [-184, 90, 0.8], [-172, 95, 0.9], [-163, 84, 0.8], [-165, 72, 0.8], [-176, 66, 0.9]] },
    { material: 'terra', points: [[-172, 95, 0.7], [-160, 99, 0.7], [-150, 101.4, 0.7]] },
    { material: 'terra', points: [[-142.6, 107.8, 0.7], [-130, 113, 0.65], [-116, 113, 0.7]] },
    // A Campo da Colheita, entre o trigal e a mina.
    { material: 'terra', points: [[52, 112, 0.8], [64, 107, 0.8], [76, 101, 0.9], [87, 93, 0.9], [99, 95, 0.8], [104, 104, 0.9], [92, 110, 0.8], [79, 109, 0.8], [76, 101, 0.9]] },
    { material: 'terra', points: [[87, 93, 0.6], [88, 80, 0.6], [86, 66, 0.7]] },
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
    // O Pasto dos Cervos: do moinho velho, a trilha dá a volta nos três grupos e sai na ponte torta.
    { material: 'terra', points: [[-48, 114, 0.7], [-36, 115.6, 0.7], [-25, 114.4, 0.8], [-17, 118, 0.9], [-9.4, 126.6, 0.8], [-14, 134, 0.8], [-26, 133, 0.9], [-31, 124.6, 0.8], [-25, 114.4, 0.8]] },
    { material: 'terra', points: [[-9.4, 126.6, 0.55], [-3, 136.6, 0.55], [2, 145.6, 0.55]] },
    // A Barranco dos Ursos: sai da estrada da mina e sobe pela mata.
    { material: 'terra', points: [[66, 70, 0.7], [64.4, 60, 0.7], [68, 50, 0.9], [77, 43, 0.8], [84, 33, 0.9], [76, 24, 0.8], [65, 29, 0.9], [61.6, 40, 0.8], [68, 50, 0.9]] },
    // A Várzea Alagada: da última casa da vila para o oeste, rente ao riacho.
    { material: 'terra', points: [[81, 274.6, 0.7], [73.6, 281, 0.7], [66.4, 288.4, 0.8], [56, 292, 0.9], [46, 299, 0.8], [52, 308, 0.9], [66, 309.6, 0.8], [72.6, 300, 0.9], [66.4, 288.4, 0.8]] },
    // Para o leste, até a cidade; e da ponte de ferro de volta à vila, pelo sul.
    { material: 'terra', points: [[104, 214, 0.9], [118, 213, 1.1], [136, 210, 1.1], [154, 205, 1.1], [168, 205.6, 1.2], [177, 206, 1.5]] },
    { material: 'terra', points: [[168, 205.6, 0.9], [172, 192, 0.9], [177, 178, 0.9], [185, 160, 1], [197, 151, 0.9], [211, 158, 1], [203, 167, 0.9], [185, 160, 0.9]] },
    { material: 'calcada-cidade', points: [[176, 206, 2], [184, 206, 5], [214, 206.4, 5], [222, 210.2, 5], [230, 206.4, 5], [262, 206, 5], [270, 206, 2]] },
    { material: 'calcada-cidade', points: [[222, 210.2, 4], [222, 220, 4], [222, 234.6, 3]] },
    { material: 'calcada-cidade', points: [[182, 231, 3.6], [222, 231, 4], [262, 231, 3.6]] },
    { material: 'terra', points: [[222, 242, 1.5], [221, 250, 1.3], [212, 258.6, 1.2], [194, 261, 1.1], [172, 262, 1.1], [150, 268, 1.1], [134, 271.5, 1], [121, 273.4, 0.9]] },
    // Em volta da cidade: a volta do brejo, que atravessa a água duas vezes, a pé; o ferro-velho, a partir da ponta da avenida; e da estrada apagada até o Bairro Velho.
    { material: 'terra', points: [[221, 250, 0.8], [224, 262, 0.8], [229, 276, 0.9], [234, 278.8, 0.8], [237, 280, 0.7]] },
    { material: 'terra', points: [[241.8, 282.4, 0.7], [246, 284.2, 0.8], [252, 285, 0.9], [262, 271, 0.9], [259.4, 264.7, 0.7]] },
    { material: 'terra', points: [[256, 260.1, 0.7], [250, 258.8, 0.8], [243, 259, 0.8], [232, 260.6, 0.8], [224, 262, 0.8]] },
    { material: 'terra', points: [[266.5, 204, 1], [266.5, 197, 0.9], [266.6, 189, 0.9], [269, 180, 1], [254, 169.6, 0.9], [255, 157, 0.9], [262.4, 149, 0.9], [272, 154, 0.8], [269.4, 166, 0.8], [269, 180, 0.9]] },
    { material: 'terra', points: [[211, 158, 0.8], [213, 147, 0.8], [216, 137, 0.9], [224, 126.6, 1.2], [246, 126.4, 1.2], [255, 133, 0.9], [249.6, 146, 0.9], [235, 149, 0.9], [221, 146.6, 0.9], [213, 147, 0.8]] },
    { material: 'terra', points: [[249.6, 146, 0.7], [256, 147, 0.7], [262.4, 149, 0.7]] },
    // Da trilha até o terreiro da casa dele.
    { material: 'terra', points: [[45.6, 127.6, 0.55], [46, 130.4, 0.6], [45.6, 133.4, 0.7], [44.9, 135.2, 0.8]] },
    // A trilha que se perde na mata do sul, para quem procura.
    { material: 'terra', points: [[58, 126, 0.6], [40, 128, 0.6], [20, 134, 0.55], [2, 145.6, 0.55]] },
    // Para o Amparo: da estrada do sul, descendo a bacia; do cais, onde chega o barco; e do outro lado, para a Derrubada.
    { material: 'terra', points: [[104, 214, 0.7], [90, 216.6, 0.65], [76, 212.6, 0.65], [64, 214.4, 0.7], [54, 213.6, 0.8], [44, 213.4, 0.9], [38, 215, 1]] },
    { material: 'terra', points: [[38, 215, 0.7], [37, 226, 0.65], [35.6, 238, 0.6], [38, 248, 0.6], [38.6, 257, 0.8]] },
    { material: 'terra', points: [[34, 214.6, 0.7], [22, 215.6, 0.6], [10, 219.6, 0.55], [-2, 216.6, 0.6], [-12.6, 222, 0.9], [-20, 226.6, 0.9], [-31, 218.4, 0.9]] },
    { material: 'terra', points: [[56, 213.6, 0.5], [60.4, 208, 0.45], [60.8, 202.4, 0.6]] },
  ],
  bridges: [
    { id: 'ponte-grande', name: 'Ponte Grande', at: [-8.3, 60.2], width: 2.2, gap: 0 },
    { id: 'ponte-moinho', name: 'Ponte do Moinho', at: [60.3, 142], width: 2.2, gap: 0 },
    { id: 'ponte-vila', name: 'Ponte da Vila', at: [107, 249.8], width: 2.2, gap: 0 },
    { id: 'ponte-caida', name: 'Ponte Caída', at: [-72, 76.5], width: 1.8, gap: 1.9 },
    { id: 'ponte-torta', name: 'Ponte Torta', at: [1, 154.6], width: 1.6, gap: 1.8 },
    { id: 'ponte-branca', name: 'Ponte Branca', at: [-112, 346], width: 2, gap: 0 },
    { id: 'ponte-ferro', name: 'Ponte de Ferro', at: [222, 238.4], width: 3.8, gap: 0 },
  ],
  fords: [{ id: 'vau-pedras', at: [31, 44.4], half: 1.7 }, { id: 'vau-fundo', at: [-54, 214], half: 1.7 }, { id: 'vau-covil', at: [-146.4, 104.4], half: 1.8 }],
  // Onde o riacho é raso e se anda por dentro dele. Longe das duas pontes quebradas, que só se passam saltando.
  shallows: [
    { at: [38.4, 20], half: 5 }, { at: [12, 56], half: 5 }, { at: [-33, 62.8], half: 6 }, { at: [-106, 86.4], half: 6.5 }, { at: [-127, 91], half: 4.5 }, { at: [-173, 115.4], half: 6 },
    { at: [112, 122], half: 6 }, { at: [84, 136], half: 5 }, { at: [36, 144.2], half: 5.5 }, { at: [-24, 171], half: 6 }, { at: [-57.2, 236], half: 6.5 }, { at: [-60.6, 280], half: 6.5 }, { at: [-68, 326], half: 5 }, { at: [-134, 344.6], half: 5 },
    { at: [84, 249], half: 5.5 }, { at: [194, 238.4], half: 3 }, { at: [158, 234], half: 5.5 }, { at: [206, 118], half: 6 }, { at: [58, 256.8], half: 6 }, { at: [20, 270], half: 6 }, { at: [-24, 280], half: 6 }, ...WARM_SHALLOWS,
  ],
  lamps: OLD_TOWN.lamps,
  marks: [
    // As provas só entram no mapa depois de vistas.
    ...DEEDS.map((d) => ({ id: sightOf(d), kind: d.kind, name: d.name, at: d.at, clear: clearOf(d) + (d.kind === 'seara' ? 2.5 : 6), secret: true })),
    { id: 'lago', kind: 'lago', name: 'Lago da Queda', at: [20, -1], clear: 0 },
    { id: 'treino', kind: 'treino', name: 'O espantalho', at: [14, 1.2], clear: 3.2 },
    { id: 'templo', kind: 'templo', name: 'Templo Caído', at: [-13, 0], clear: 10.5 },
    { id: 'clareira', kind: 'ronda', name: 'Clareira dos Soldados', at: [19.4, 20.8], clear: 2.4 },
    { id: 'pasto', kind: 'ronda', name: 'Pasto dos Cervos', at: [-20.6, 124.4], clear: 2.4 },
    { id: 'barranca', kind: 'ronda', name: 'Barranco dos Ursos', at: [73, 36.6], clear: 2.4 },
    { id: 'varzea', kind: 'ronda', name: 'Várzea Alagada', at: [59.4, 300], clear: 2.4 },
    { id: 'coro', kind: 'ronda', name: 'Mata dos Druidas', at: [-111, 195], clear: 2.4 },
    { id: 'coracao', kind: 'ronda', name: 'Coração da Mata', at: [-160, 167.4], clear: 2.4 },
    { id: 'covil', kind: 'ronda', name: 'Covil dos Lobos', at: [-174.6, 81], clear: 2.4 },
    { id: 'eira', kind: 'ronda', name: 'Campo da Colheita', at: [90, 102], clear: 2.4 },
    { id: 'cerco', kind: 'ronda', name: 'Estrada Apagada', at: [198, 158.6], clear: 2.4 },
    { id: 'brejo', kind: 'ronda', name: 'Brejo Morno', at: [MIRE.at[0], MIRE.at[1]], clear: 2.4 },
    { id: 'ferro', kind: 'ronda', name: 'Ferro-Velho', at: [SCRAP.at[0], SCRAP.at[1]], clear: 2.4 },
    { id: 'linha', kind: 'ronda', name: 'Bairro Velho', at: [214, 137.4], clear: 2.4 },
    { id: 'praca', kind: 'ronda', name: 'Praça dos Quatro Postes', at: [OLD_TOWN.at[0], OLD_TOWN.at[1]], clear: 2.4 },
    { id: 'branco', kind: 'ronda', name: 'Campo Branco', at: [25, 395], clear: 2.4 },
    { id: 'toca', kind: 'ronda', name: 'Toca do Urso Branco', at: [-30, 399], clear: 2.4 },
    { id: 'vigilia', kind: 'ronda', name: 'Cemitério da Vigília', at: [-171, 235], clear: 2.4 },
    { id: 'moinho', kind: 'moinho', name: 'Moinho Parado', at: [36, 108], clear: 7.5 },
    { id: HOME.id, kind: 'lar', name: HOME.name, at: HOME.at, clear: 9 },
    ...GATHERS.map((g) => ({ id: g.id, kind: 'coleta' as const, name: g.name, at: g.at, clear: 0 })),
    { id: 'mina', kind: 'masmorra', name: 'Mina das Raízes', at: [99, 60], clear: 6 },
    { id: 'moinho-velho', kind: 'moinho', name: 'Moinho Velho', at: [-47, 113.4], clear: 6.5 },
    { id: 'cisterna', kind: 'masmorra', name: 'Cisterna Afogada', at: [12, 186], clear: 6 },
    { id: 'pomar', kind: 'masmorra', name: 'Pomar Suspenso', at: [-116, 110], clear: 7 },
    { id: 'pouso-lago', kind: 'pouso', name: 'Fogueira do Lago', at: [18.2, 1.3], clear: 0 },
    { id: 'pouso-ponte', kind: 'pouso', name: 'Fogueira da Ponte', at: [-14.4, 53.6], clear: 2.6 },
    { id: 'pouso-campo', kind: 'pouso', name: 'Fogueira do Trigal', at: [47, 119], clear: 2.6 },
    { id: 'pouso-casa', kind: 'pouso', name: 'Fogueira de Casa', at: HOME.fire, clear: 0 },
    { id: 'pouso-velho', kind: 'pouso', name: 'Fogueira do Pasto', at: [-36.4, 121.4], clear: 2.6 },
    { id: 'pouso-barranca', kind: 'pouso', name: 'Fogueira do Barranco', at: [58.4, 62], clear: 2.6 },
    { id: 'pouso-mata', kind: 'pouso', name: 'Fogueira da Mata', at: [-100.6, 149], clear: 2.6 },
    { id: 'pouso-coracao', kind: 'pouso', name: 'Fogueira do Coração da Mata', at: [-131, 167.4], clear: 2.6 },
    { id: 'pouso-oeste', kind: 'pouso', name: 'Fogueira do Oeste', at: [-90, 33.4], clear: 2.6 },
    { id: 'pouso-sul', kind: 'pouso', name: 'Fogueira do Sul', at: [82, 192], clear: 2.6 },
    { id: 'pouso-praca', kind: 'pouso', name: 'Fogueira da Praça', at: [88, 278], clear: 2.6 },
    { id: 'pouso-refugio', kind: 'pouso', name: 'Fogueira do Refúgio', at: [-163.4, 30.4], clear: 0 },
    { id: 'pouso-covil', kind: 'pouso', name: 'Fogueira do Covil', at: [-168, 60], clear: 2.6 },
    { id: 'pouso-eira', kind: 'pouso', name: 'Fogueira da Colheita', at: [66, 111.6], clear: 2.6 },
    { id: 'pouso-portao', kind: 'pouso', name: 'Fogueira do Portão', at: [101, 306], clear: 2.6 },
    { id: 'pouso-passo', kind: 'pouso', name: 'Fogueira da Cabana', at: [108.6, 399.4], clear: 2.6 },
    { id: 'pouso-branco', kind: 'pouso', name: 'Fogueira do Campo Branco', at: [52, 401], clear: 2.6 },
    { id: 'pouso-toca', kind: 'pouso', name: 'Fogueira da Toca', at: [-6, 401.6], clear: 2.6 },
    { id: 'pouso-vigilia', kind: 'pouso', name: 'Fogueira da Vigília', at: [-147, 262], clear: 2.6 },
    { id: 'pouso-cidade', kind: 'pouso', name: 'Fogueira do Parque', at: [232.6, 250], clear: 2.6 },
    { id: 'pouso-leste', kind: 'pouso', name: 'Fogueira da Estrada do Leste', at: [146, 210], clear: 2.6 },
    { id: 'pouso-cerco', kind: 'pouso', name: 'Fogueira do Cerco', at: [175.6, 172], clear: 2.6 },
    { id: 'pouso-ferro', kind: 'pouso', name: 'Fogueira do Ferro-Velho', at: [260.6, 186.4], clear: 2.6 },
    { id: 'pouso-linha', kind: 'pouso', name: 'Fogueira do Bairro Velho', at: [205, 143.6], clear: 2.6 },
    { id: 'vila', kind: 'vila', name: 'Vila da Chuva', at: [VILLAGE.at[0], VILLAGE.at[1]], clear: 13 },
    { id: 'cidade', kind: 'vila', name: 'Montferraz', at: [CITY.at[0], CITY.at[1]], clear: 13 },
    { id: 'portao-sul', kind: 'templo', name: 'Portão do Sul', at: [SOUTH.at[0], SOUTH.at[1]], clear: SOUTH.r + 1.6 },
    { id: 'passo', kind: 'vila', name: 'Passo da Nevasca', at: [PASS.hut[0], PASS.hut[1] + 2.4], clear: 5 },
    { id: 'lago-gelado', kind: 'templo', name: 'Lago do Pedágio', at: [PASS.lake[0], PASS.lake[1]], clear: PASS.r + 1.8 },
    { id: 'escadaria', kind: 'saida', name: 'Escadaria da Lua', at: [PASS.stairs[0], PASS.stairs[1]], clear: 5 },
    { id: 'crowford', kind: 'vila', name: 'Crowford', at: [CROW.at[0], CROW.at[1]], clear: 13 },
    { id: 'pouso-crowford', kind: 'pouso', name: 'Fogueira de Crowford', at: [206.6, 428.6], clear: 2.6 },
    { id: 'pouso-nascente', kind: 'pouso', name: 'Fogueira da Estrada Branca', at: [140, 411], clear: 2.6 },
    { id: 'pouso-boca', kind: 'pouso', name: 'Fogueira da Montanha', at: [231, 438.4], clear: 2.6 },
    { id: 'pouso-treze', kind: 'pouso', name: 'Fogueira da Casa Treze', at: [195.6, 455], clear: 2.6 },
    { id: 'portas', kind: 'ronda', name: 'Portas Velhas', at: [OLD_DOORS.at[0], OLD_DOORS.at[1]], clear: 2.4 },
    { id: 'fornos', kind: 'ronda', name: 'Boca da Montanha', at: [FORGES.at[0], FORGES.at[1]], clear: 2.4 },
    { id: 'treze', kind: 'ronda', name: 'Casa Treze', at: [THIRTEEN.at[0], THIRTEEN.at[1]], clear: 9.4 },
    { id: 'amparo', kind: 'vila', name: 'Amparo', at: [AMPARO.at[0], AMPARO.at[1]], clear: 6 },
    { id: 'derrubada', kind: 'ronda', name: 'Derrubada', at: [FELLING.at[0], FELLING.at[1]], clear: 2.4 },
    { id: 'pouso-amparo', kind: 'pouso', name: 'Fogueira do Amparo', at: [AMPARO.at[0] + 21.6, AMPARO.at[1] + 3.6], clear: 2.6 },
    { id: 'degelo', kind: 'dom', name: 'O degelo', at: [PASS.thaw[0], PASS.thaw[1]], clear: 2.6, secret: true },
    { id: 'seco', kind: 'dom', name: 'O lugar seco', at: [DRY.at[0], DRY.at[1]], clear: 4.4, secret: true },
    { id: 'refugio', kind: 'torre', name: 'Refúgio e Torre de Babel', at: [REFUGE.at[0], REFUGE.at[1]], clear: REFUGE.r + 2.4 },
    { id: 'arvore', kind: 'arvore', name: 'A árvore sem folhas', at: [-92, 190], clear: 9, secret: true },
  ],
  blocks: [
    // O morro da mina, e a casa e a torre do moinho.
    { at: [99, 54.6], half: [9.5, 4.4] }, { at: [36, 104.8], half: [1.9, 1.7] }, { at: [27.4, 105.6], half: [1.9, 1.8] }, { at: [12, 184.2], half: [2.9, 2.2] }, { at: [OLD_MILL[0], OLD_MILL[1]], half: [1.9, 1.7] },
    // A casa dele, com o fogão de um lado e a bancada do outro.
    { at: [HOME.house[0], HOME.house[1] - 1.7], half: [1.9, 1.8] }, { at: [HOME.stove[0], HOME.stove[1] - 0.45], half: [0.75, 0.5] }, { at: [HOME.bench[0], HOME.bench[1] - 0.4], half: [0.95, 0.42] },
    ...HOUSES.map(([u, v, w, l]) => ({ at: [u, v - l / 2] as const, half: [w / 2 + 0.15, l / 2 + 0.1] as const })),
    // O Refúgio: a igreja e as duas casas da beira. A torre é redonda, e está nos obstáculos redondos.
    { at: [REFUGE.at[0] - 5.75, REFUGE.at[1] - 11], half: [2.6, 2.95], turn: 0.3 }, { at: [REFUGE.at[0] - 13.1, REFUGE.at[1] - 6.3], half: [1.9, 1.7], turn: 0.35 }, { at: [REFUGE.at[0] + 14, REFUGE.at[1] - 4.1], half: [1.8, 1.7], turn: -0.4 },
    ...CITY_BLOCKS, ...EAST_BLOCKS, ...AMPARO_BLOCKS, ...CROW_BLOCKS,
    // A cabana do Passo, e os degraus da escadaria, que só se sobem pela frente.
    { at: [PASS.hut[0], PASS.hut[1] - 1.6], half: [1.85, 1.75] }, { at: [PASS.stairs[0], PASS.stairs[1] - 3.4], half: [2.9, 3.2] },
  ],
  thickets: [
    // Atrás da torre e da igreja, e entre o Refúgio e a cachoeira.
    [[-210, -26], [-136, -26], [-134, 6], [-144, 10], [-151, 2], [-184, 2], [-191, 12], [-198, 30], [-210, 34]],
    // Entre o covil e os túmulos, em volta do Coração da Mata: quem não vem pela trilha não o acha.
    [[-210, 126], [-176, 127], [-150, 122], [-138, 134], [-129, 152], [-132, 162], [-142, 154], [-160, 145], [-178, 149], [-184, 166], [-178, 182], [-160, 190], [-146, 186], [-138, 174], [-131, 178], [-134, 186], [-150, 198], [-176, 206], [-210, 204]],
    // O canto que a Vigília não alcança, e o fim da neve.
    [[-210, 268], [-178, 262], [-160, 268], [-152, 290], [-146, 316], [-156, 336], [-210, 338]],
    [[-210, 360], [-150, 356], [-122, 366], [-100, 384], [-78, 398], [-58, 404], [-56, 422], [-20, 420], [0, 414], [22, 416], [48, 412], [72, 410], [96, 412], [118, 409], [128, 414], [135, 426], [137, 446], [146, 466], [164, 480], [184, 494], [206, 499], [232, 498], [258, 486], [270, 470], [277, 454], [296, 440], [296, 534], [-210, 534]],
    // Os dois lados da subida.
    [[-50, 340], [-20, 350], [10, 362], [40, 366], [48, 372], [66, 372], [80, 374], [96, 376], [104, 372], [96, 356], [84, 344], [80, 334], [60, 326], [10, 330], [-30, 326]],
    [[136, 322], [114, 326], [108, 338], [120, 350], [130, 364], [136, 372]],
    // O miolo da neve de Crowford: entre a rua velha e a Casa Treze, e entre ela e a montanha.
    [[175, 447], [183, 445], [185, 451], [180, 463], [170, 465], [166, 458]], [[218, 442], [228, 446], [232, 456], [224, 463], [214, 462], [208, 452]],
    // O fim da terra, a leste: por trás da mina, e ao sul da cidade até a neve.
    [[134, -26], [296, -26], [296, 82], [266, 86], [238, 98], [206, 104], [174, 97], [150, 102], [134, 96], [131, 70], [131, 20]],
    [[131, 316], [152, 308], [178, 314], [208, 302], [240, 306], [266, 290], [296, 284], [296, 444], [278, 440], [272, 424], [276, 408], [274, 390], [264, 372], [246, 360], [214, 352], [182, 360], [164, 374], [154, 388], [146, 395], [136, 393], [130, 380], [130, 366], [134, 350]],
    [[284, 82], [296, 82], [296, 288], [284, 288], [279, 270], [285, 252], [281, 238], [286, 214], [280, 190], [285, 160], [278, 130]],
  ],
  snow,
  // A neve e os túmulos são de quem já anda há muito: lá se aguenta, se fere e se ganha mais.
  tier: (u, v) => (v > 334 ? { life: 2.5, harm: 1.8, gain: 1.9, nerve: 2.3 } : u < -138 && v > 200 ? { life: 2.7, harm: 1.95, gain: 2.1, nerve: 2.5 } : null),
  // O paredão da cachoeira, em anfiteatro em volta da queda.
  cliffs: [[[-1.6, -400], [-1, -15.6], [1.2, -14.4], [3.6, -13.4], [8.4, -11.4], [11.4, -9.6], [16, -7.4], [17, -6], [23.6, -6], [47.4, 8.6], [48.4, -400]]],
  posts: [...CITY_POSTS, ...EAST_POSTS, ...AMPARO_POSTS, ...CROW_POSTS, ...SPOT_POSTS, [HOME.tree[0], HOME.tree[1] - 0.2, 0.36], [FELLING.stump[0], FELLING.stump[1], 1.5], [VILLAGE.at[0], VILLAGE.at[1], 1.3], ...[0.6, 1.8, 3, 4.2].map((d) => [FALLEN_LAMP[0] + d, FALLEN_LAMP[1], 0.3] as const), [5.6, -0.9, 0.75], [30.2, 109.4, 0.75], [94.8, 63.4, 0.3], [103.4, 63.2, 0.3], ...HAVEN_POSTS.map(([u, v, r]) => [REFUGE.at[0] + u, REFUGE.at[1] + v, r] as const), ...GRAVES.map(([u, v]) => [u, v, 0.34] as const), ...LEAVINGS.map(([, u, v, , r]) => [u, v, r] as const)],
  // Os caídos daqui levantam de novo. Aguentam uma rotação inteira e batem menos que os da estrada: é lugar de treinar. Um grupo leve, um de lanças e um com quem não sobe na Preamar e pune a Caça às Bruxas.
  rounds: [{ id: 'clareira', level: [1, 4], every: 12, life: 1.9, harm: 0.6, gain: 0.34, packs: [
    { at: [13.6, 15.6], foes: [['guerreiro', 0, 0], ['guerreiro', -1.5, 0.9], ['guerreiro', 1.5, 0.7], ['guerreiro', 0.2, 1.9], ['guerreiro', -0.6, -1.6], ['guerreiro', 1.9, -1.4]] },
    { at: [26, 18.6], foes: [['guerreiro', 0, 0], ['lanceiro', 1.6, 0.9], ['guerreiro', -1.5, 0.7], ['lanceiro', 0.3, 2], ['guerreiro', 0.8, -1.6]] },
    { at: [17.6, 29], foes: [['bruto', 0, 0], ['guerreiro', -1.8, 0.8], ['guerreiro', 1.8, 0.8], ['lanceiro', 0, 2.2], ['guerreiro', -1.2, -1.8], ['guerreiro', 1.4, -1.8]] },
  ] },
  // Só lobos, e nunca poucos: quem fica no meio apanha dos dois lados. Do lado do Refúgio, para quem ainda volta muito a ele.
  { id: 'covil', level: [3, 6], every: 12, life: 2.1, harm: 0.72, gain: 0.85, packs: [
    { at: [-187, 76], foes: [['lobo', 0, 0], ['lobo', -2.2, 0.9], ['lobo', 2.1, 1.1], ['lobo', 0.3, 2.6], ['lobo', -1.4, -2.2], ['lobo', 1.6, -2]] },
    { at: [-172, 95], foes: [['lobo', 0, 0], ['lobo', -2.3, -0.8], ['lobo', 2.2, -1], ['lobo', -1.2, 2.2], ['lobo', 1.6, 2], ['lobo', 0, -2.8]] },
    { at: [-164, 78], foes: [['lobo', 0, 0], ['lobo', -2, 1.2], ['lobo', 2.2, 0.8], ['lobo', 0, -2.4], ['lobo', -2.6, -1.4], ['lobo', 0.4, 2.8]] },
  ] },
  // Campo aberto, com espaço para o cervo correr e para sair da frente dele. O segundo grupo tem lobos atrás dos cervos.
  { id: 'pasto', level: [4, 7], every: 13, life: 1.75, harm: 0.42, gain: 0.85, packs: [
    { at: [-17, 118], foes: [['cervo', 0, 0], ['cervo', -2.2, 1.2], ['cervo', 2, 1.4], ['cervo', -0.4, 2.9]] },
    { at: [-12.4, 131.4], foes: [['cervo', 0, 0], ['cervo', 2.3, 0.8], ['lobo', -2.6, 1.6], ['lobo', -1.6, -2.2], ['lobo', 1.6, 2.8], ['cervo', 0.8, -2.8]] },
    { at: [-29, 129.6], foes: [['cervo', 0, 0], ['cervo', -2.2, -1], ['cervo', 2.1, -1.2], ['cervo', 0.2, 2.6], ['lobo', -2.6, 2]] },
  ] },
  // Um urso, dois, e um com o que a matilha espera sobrar.
  { id: 'barranca', level: [7, 10], every: 18, life: 1.7, harm: 0.78, gain: 1.25, packs: [
    { at: [68, 50], foes: [['urso', 0, 0], ['lobo', -2.7, 1.2], ['lobo', 2.7, 1], ['lobo', 0, -2.9]] },
    { at: [84, 33], foes: [['urso', -1.5, 0], ['urso', 1.7, 0.8], ['lobo', 0, 3.1], ['lobo', -0.2, -2.8]] },
    { at: [65, 29], foes: [['urso', 0, 0], ['lobo', -2.8, 1.2], ['lobo', 2.8, 1.4], ['lobo', 0.2, 3], ['lobo', -1.8, -2.5], ['lobo', 2, -2.4]] },
  ] },
  // Os que ceifavam continuam em fila. É gente: moeda, retalho, lança e escudo.
  { id: 'eira', level: [8, 12], every: 15, life: 2.6, harm: 1.75, gain: 1.12, packs: [
    { at: [87, 93], foes: [['guerreiro', 0, 0], ['guerreiro', -1.8, 0.8], ['guerreiro', 1.8, 0.8], ['lanceiro', -0.8, 2.4], ['lanceiro', 1, 2.4], ['guerreiro', 0, -1.9], ['guerreiro', -2.2, -1.6]] },
    { at: [104, 104], foes: [['bruto', 0, 0], ['lanceiro', -2.1, 1], ['lanceiro', 2.1, 1], ['guerreiro', 0, 2.3], ['guerreiro', 0.4, -2.2], ['guerreiro', -1.7, -1.7]] },
    { at: [79, 109], foes: [['bruto', -1.4, 0], ['bruto', 1.6, 0.6], ['guerreiro', 0, 2.3], ['lanceiro', -2.8, 1.8], ['guerreiro', 3, -1], ['guerreiro', 0.2, -2.4]] },
  ] },
  // Os três bichos juntos, molhados até o osso: cada golpe deles leva lua.
  { id: 'varzea', level: [10, 14], every: 16, life: 2.5, harm: 1.45, gain: 1.28, packs: [
    { at: [56, 292], foes: [['encharcado', 0, 0], ['encharcado', -2.4, 1], ['encharcado', 2.4, 0.8], ['encharcado', -0.8, 2.8], ['encharcado', 1.2, -2.4], ['encharcado', -1.6, -2.2]] },
    { at: [52, 308], foes: [['cervo-chuva', 0, 0], ['cervo-chuva', -2.3, 1], ['cervo-chuva', 2.2, 1.2], ['encharcado', 0, -2.8], ['encharcado', 0.4, 3], ['encharcado', -2.6, -1.6]] },
    { at: [72.6, 300], foes: [['urso-chuva', 0, 0], ['cervo-chuva', -2.6, 1.6], ['cervo-chuva', 2.6, 1.2], ['encharcado', -1.4, -2.6], ['encharcado', 1.6, -2.5]] },
  ] },
  EAST_ROUNDS.brejo,
  // O coro canta em roda, em volta da árvore que já dorme. As outras estão de pé, e enquanto ele cantar não caem.
  { id: 'coro', level: [14, 18], every: 20, life: 1.5, harm: 1.05, gain: 1.0, packs: [
    { at: [-117, 177], foes: [['druida', 0, 1.6], ['arvore', -2.1, -0.8], ['arvore', 2.1, -0.8], ['cervo', -2.7, 1.8], ['cervo', 2.7, 1.8]] },
    { at: [-121, 207], foes: [['druida', 0, 1.8], ['arvore', 0, -1.2], ['cervo', -2.5, 0.2], ['cervo', 2.5, 0.2], ['arvore', 0.2, -3.1]] },
    { at: [-101, 217], foes: [['druida', -1.4, 1.9], ['druida', 1.4, 1.9], ['arvore', -2.6, -0.8], ['arvore', 0, -1.9], ['arvore', 2.6, -0.8]] },
  ] },
  // Neve aberta, sem onde se esconder: os lobos brancos cercam, e os cervos vêm de longe.
  { id: 'branco', level: [16, 20], every: 16, life: 2.9, harm: 2.1, gain: 1.55, packs: [
    { at: [32, 389], foes: [['glacial', 0, 0], ['glacial', -2.3, 0.9], ['glacial', 2.3, 0.8], ['glacial', 0.2, 2.7], ['glacial', -1, -2.3], ['glacial', 1.8, -2.2]] },
    { at: [18, 385], foes: [['cervo-neve', 0, 0], ['cervo-neve', -2.4, 1], ['cervo-neve', 2.4, 1.2], ['glacial', 0.2, 2.9], ['glacial', -1.6, -2.4], ['glacial', 1.7, -2.3]] },
    { at: [16, 404], foes: [['cervo-neve', -1.4, 0], ['cervo-neve', 1.6, 0.4], ['glacial', -2.8, -1.8], ['glacial', 2.8, -1.8], ['glacial', 0, 2.8]] },
    { at: [32, 406], foes: [['glacial', 0, 0], ['glacial', -2.2, 1], ['glacial', 2.2, 1], ['cervo-neve', 0, -2.6], ['glacial', 0, 2.8], ['cervo-neve', -2.5, -1.8]] },
  ] },
  EAST_ROUNDS.ferro,
  // O urso branco não congela, e quem dorme perto dele também não: por isso nunca está só.
  { id: 'toca', level: [20, 24], every: 20, life: 2.6, harm: 1.8, gain: 1.7, packs: [
    { at: [-30, 389], foes: [['urso-neve', 0, 0], ['glacial', -2.8, 1.2], ['glacial', 2.8, 1.2], ['glacial', 0, 3.1], ['glacial', 0.2, -2.9]] },
    { at: [-42, 401], foes: [['urso-neve', -1.6, 0], ['urso-neve', 1.7, 0.7], ['glacial', 0, 3.2], ['glacial', 0, -2.9]] },
    { at: [-24, 409], foes: [['urso-neve', 0, 0], ['cervo-neve', -2.7, 1.4], ['cervo-neve', 2.7, 1.2], ['glacial', 0, 3], ['glacial', -1.8, -2.4], ['glacial', 1.8, -2.4]] },
  ] },
  // Os que juraram vigiar e não ouviram o sino. Levantam em ordem de batalha, com um druida cantando atrás.
  { id: 'vigilia', level: [24, 28], every: 18, life: 4.6, harm: 3.3, gain: 1.9, packs: [
    { at: [-160, 220], foes: [['bruto', 0, 0], ['lanceiro', -2.1, 1], ['lanceiro', 2.1, 1], ['guerreiro', -1, -2], ['guerreiro', 1.2, -2], ['guerreiro', 0, 2.4]] },
    { at: [-179, 226], foes: [['guerreiro', 0, 0], ['guerreiro', -1.9, 0.6], ['guerreiro', 1.9, 0.6], ['lanceiro', -1, 2.4], ['lanceiro', 1, 2.4], ['druida', 0, -3], ['guerreiro', -2.4, -1.6]] },
    { at: [-183, 246], foes: [['bruto', -1.5, 0], ['bruto', 1.5, 0], ['lanceiro', 0, 2.4], ['druida', 0.2, -3], ['guerreiro', -2.3, 2], ['guerreiro', 2.3, 2]] },
    { at: [-162, 248], foes: [['bruto', 0, 0], ['guerreiro', -2.2, 0.4], ['guerreiro', 2.2, 0.4], ['lanceiro', -1.2, 2.5], ['lanceiro', 1.2, 2.5], ['guerreiro', 0, -2.2]] },
  ] },
  CROW_ROUNDS.portas,
  // As que aprenderam a andar em duas pernas. É o último lugar de caça antes dos obscuros: nenhuma delas é pequena.
  { id: 'coracao', level: [26, 30], every: 22, life: 2.2, harm: 1.2, gain: 2.3, packs: [
    { at: [-146, 163], foes: [['andarilho', -1.7, 0], ['andarilho', 1.7, 0.6], ['druida', 0, -3]] },
    { at: [-160, 155], foes: [['anciao', 0, 0], ['andarilho', -3, 1.2]] },
    { at: [-174, 168], foes: [['andarilho', 0, 0], ['andarilho', -2.8, 1.4], ['andarilho', 2.8, 1.2]] },
    { at: [-156, 180], foes: [['anciao', 0, -0.6], ['andarilho', 3, 0.8], ['druida', -1.4, 2.6]] },
  ] },
  CROW_ROUNDS.fornos,
  // Os obscuros ficam para o fim: nenhum lugar deles é para quem ainda não chegou ao último nível.
  // Até onde chegou quem tentou sair. Eles ainda estão em volta das malas.
  { id: 'cerco', level: [30, 30], every: 16, life: 7.4, harm: 4.1, gain: 4.6, packs: [
    { at: [185, 160], foes: [['mancha', 0, 0], ['mancha', -1.9, 0.8], ['mancha', 1.9, 0.9], ['mancha', -0.9, 2.5], ['vulto', 0.6, -2.4]] },
    { at: [197, 151], foes: [['estaca', 0, -1.6], ['mancha', -2.2, 1], ['mancha', 2.2, 1], ['vulto', -1.3, 2.7], ['vulto', 1.4, 2.7]] },
    { at: [211, 158], foes: [['breu', 0, 0], ['mancha', -2.6, 1.6], ['mancha', 2.6, 1.4], ['vulto', 0, 3.1], ['mancha', 0.2, -2.9]] },
    // Estes ficam no alto, olhando a estrada de quem chega à cidade. Não descem até ela.
    { at: [160, 186], foes: [['mancha', -1.4, 0], ['mancha', 1.5, 0.6], ['mancha', 0, 2.2], ['vulto', 0.2, -2]] },
  ] },
  FELLING_ROUND, STUMP_ROUND, EAST_ROUNDS.linha, EAST_ROUNDS.praca, CROW_ROUNDS.treze, CROW_ROUNDS.heitor,
  ],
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
    { id: 'margem', at: [176, 262.4], foes: [['encharcado', -1.8, 0], ['encharcado', 1.8, 0.8], ['cervo-chuva', 0.2, 2.6]] },
    { id: 'subida', at: [112, 358], foes: [['glacial', -1.4, -0.6], ['glacial', -2.6, 1], ['glacial', 1.6, 1.4]] },
    { id: 'curva-branca', at: [120.6, 384], foes: [['lanceiro', -1.4, 0], ['cervo-neve', 1.2, 1], ['guerreiro', 0, -2]] },
    { id: 'oeste-branco', at: [-84, 377], foes: [['urso-neve', 0, 0], ['glacial', -2.6, 1.2], ['glacial', 2.4, 1.4]] },
    { id: 'esquecida', at: [-126, 308], wake: 7, foes: [['bruto', 0, 0], ['lanceiro', -2.2, 1], ['lanceiro', 2.2, 1], ['guerreiro', 0, 2.4]] },
    { id: 'corda', at: [-128, 112.6], foes: [['guerreiro', -1.4, 0], ['lanceiro', 1.4, 0.8], ['guerreiro', 0.2, -2]] },
    { id: 'torta', at: [-6, 172], foes: [['lanceiro', -1.6, 0], ['guerreiro', 1.6, 0.6], ['guerreiro', 0, 2.4]] },
  ],
  wood(u, v) {
    const patch = haze(u * 0.045, v * 0.045, 3) * 0.7 + haze(u * 0.12, v * 0.12, 5) * 0.3;
    // Entre os dois riachos, a leste, é campo aberto: trigo e vento.
    const field = Math.max(0, 1 - Math.hypot((u - 38) / 44, (v - 106) / 27) ** 3), deep = Math.max(0, 1 - Math.hypot((u + 80) / 60, (v - 170) / 60) ** 2);
    // A neve é aberta: os pinheiros ficam na beira dela. E nos túmulos quase nada quis nascer.
    const open = v > 372 ? Math.max(0, 1 - Math.abs(u - 4) / 66) : u < -150 && v > 206 && v < 260 ? 1 : 0;
    return ((patch - 0.18) * 1.15 * (1 - field) + 0.4 * deep) * (1 - 0.72 * open) * cleared(u, v) * thinned(u, v) * crowCleared(u, v);
  },
  // O que foi feito por gente está na cota zero: as cidades, as arenas, os moinhos com o trigal, a mina e o lago da cachoeira. O resto é morro, e as matas fechadas são serra.
  relief: {
    hill: 6, wide: 58, peak: 15, climb: 30,
    pads: [
      { at: [REFUGE.at[0], REFUGE.at[1]], r: 23, blend: 13, y: 0 }, { at: [VILLAGE.at[0], VILLAGE.at[1] + 2], r: 30, blend: 14, y: 0 }, { at: [CITY.at[0] - 20, CITY.at[1] + 10], r: 34, blend: 12, y: 0 }, { at: [CITY.at[0] + 24, CITY.at[1] + 10], r: 36, blend: 12, y: 0 },
      { at: [CITY.at[0] - 14, CITY.at[1] + 46], r: 16, blend: 10, y: 0 }, { at: [PASS.at[0] - 4, PASS.at[1] + 2], r: 26, blend: 13, y: 0 }, { at: [PASS.stairs[0], PASS.stairs[1]], r: 9, blend: 8, y: 0 }, { at: [SOUTH.at[0], SOUTH.at[1]], r: 13, blend: 10, y: 0 },
      { at: [TEMPLE.at[0], TEMPLE.at[1]], r: 13, blend: 10, y: 0 }, { at: [FALL[0] - 4, FALL[1] + 14], r: 31, blend: 13, y: 0 }, { at: [30, 113], r: 23, blend: 13, y: 0 }, { at: [99, 58], r: 15, blend: 10, y: 0 }, { at: HOME.at, r: 11.5, blend: 9, y: 0 }, { at: [12, 185], r: 8, blend: 8, y: 0 },
      { at: [-116, 110], r: 8, blend: 9, y: 0 }, { at: AMPARO.at, r: AMPARO.r, blend: 15, y: AMPARO.low }, { at: CROW.at, r: 28, blend: 12, y: 0 }, { at: [CROW.at[0] - 32, CROW.at[1] - 4], r: 21, blend: 12, y: 0 }, { at: [CROW.at[0] + 32, CROW.at[1] - 4], r: 21, blend: 12, y: 0 }, { at: [CROW.at[0], CROW.at[1] + 34], r: 7, blend: 12, y: 0 }, { at: [CROW.at[0] - 52, CROW.at[1] + 6.6], r: 6, blend: 12, y: 0 }, { at: THIRTEEN.at, r: 15, blend: 11 }, { at: FORGES.gate, r: 6, blend: 9 }, { at: LOOKOUT, r: 3.4, blend: 8 }, { at: FELLING.stump, r: 11, blend: 10 }, { at: [-171, 234], r: 24, blend: 12 }, { at: [-92, 190], r: 9, blend: 8 }, { at: [OLD_TOWN.at[0], OLD_TOWN.at[1] - 4], r: 25, blend: 13 },
    ],
    // A maior fica no miolo da terra, longe das estradas; as outras são clareiras fundas na mata.
    bowls: [[AMPARO.at[0], AMPARO.at[1], 40, 6.5], [FELLING.at[0], FELLING.at[1], 25, 3.4], [-96, 60, 17, 3.6], [130, 160, 24, 4.4], [150, 288, 18, 3.4], [-60, 372, 20, 4.2]],
  },
  tame: (u, v) => tended(u, v) || kept(u, v),
  bare: (u, v) => paved(u, v) || crowPaved(u, v) || inCrowford(u, v) || DEEDS.some((d) => Math.hypot(u - d.at[0], v - d.at[1]) < clearOf(d)) || Math.hypot(u - OLD_TOWN.at[0], v - OLD_TOWN.at[1]) < OLD_TOWN.square + 1.4 || (Math.abs(u - OLD_TOWN.at[0]) < 22 && v > 113 && v < 126) || Math.hypot(u - REFUGE.at[0], v - REFUGE.at[1]) < REFUGE.r + 1.6 || (Math.abs(u - PASS.stairs[0]) < 5.4 && v > PASS.stairs[1] - 9 && v < PASS.stairs[1] + 3) || Math.hypot((u - VILLAGE.at[0]) / 1.35, v - VILLAGE.at[1]) < 17 || FIELDS.some(([a, b, w, d]) => Math.abs(u - a) < w / 2 + 0.6 && Math.abs(v - b) < d / 2 + 1.6) || LEAVINGS.some(([, a, b, , r]) => Math.hypot(u - a, v - b) < r + 0.9) || Math.hypot(u - TEMPLE.at[0], v - TEMPLE.at[1]) < TEMPLE.r + 2.2,
};
export const bosqueLand = new Land(BOSQUE);

/** As partes desta terra que têm nome, ar e música próprios. */
export type Region = 'bosque' | 'vila' | 'passo' | 'refugio' | 'cidade' | 'amparo' | 'crowford';
export function regionAt(x: number, z: number): Region {
  const { u, v } = bosqueLand.from(x, z), off = ([a, b]: readonly [number, number]) => Math.hypot(u - a, v - b);
  return off(REFUGE.at) < 24 ? 'refugio' : inCity(u, v) ? 'cidade' : inCrowford(u, v) ? 'crowford' : off(AMPARO.at) < 31 ? 'amparo' : snow(u, v) > 0 ? 'passo' : off(VILLAGE.at) < 60 ? 'vila' : 'bosque';
}
/** Onde se chega em cada uma, quando não se vem andando; e se de costas para quem olha a tela. */
const ARRIVE: Readonly<Record<Region, readonly [u: number, v: number, away: boolean]>> = { bosque: [17.4, 4.6, false], vila: [103, 257, false], passo: [113, 361, false], crowford: [170, 396, false], cidade: [184, 207.4, false], amparo: [AMPARO.at[0] + 20, AMPARO.at[1] + 2.4, false], refugio: [REFUGE.at[0], REFUGE.at[1] + REFUGE.r + 1.6, true] };
export const arrival = (r: Region): { x: number; z: number; heading: number } => { const [u, v, away] = ARRIVE[r]; return { ...bosqueLand.at(u, v), heading: Math.PI / 4 + (away ? Math.PI : 0) }; };
