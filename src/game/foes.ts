/**
 * Quem luta contra ele, só em números: corpo, golpes e jeito. O bestiário em palavras está em `docs/bestiario.md`; os corpos, em `src/models`.
 */
import type { Sign } from '../world/crowford';
import { MASTERS } from './duelists';
import type { FoeKind } from './place';

/** A família: é dela que vem o jeito de lutar. */
export type Clan = 'palha' | 'gente' | 'lobo' | 'cervo' | 'urso' | 'druida' | 'arvore' | 'atlante' | 'gigante' | 'pomareiro' | 'dragao' | 'leviata' | 'javali' | 'maquina' | 'obscuro' | 'toco' | 'neve' | 'forja' | 'estrela' | 'serpentario';
/** O que um golpe deixa nele, conforme a terra: o gelo prende o passo, a brasa segue queimando, a chuva leva lua. */
export type Touch = 'gelo' | 'brasa' | 'chuva' | 'mare';
/**
 * Um golpe. `corte` pega quem está no leque à frente; `carga` corre em linha reta `run` metros, e o corpo é a arma; `baque` cai `ahead` metros à
 * frente e pega o que estiver em `radius`. `raiz` nasce no chão onde o herói estiver, de longe, e o prende; `canto` não fere: fortalece quem está em
 * volta. `cauda` varre tudo em volta, menos o que está à frente dele; `sopro` dura de `from` a `to`, virando devagar atrás de quem foge. `near` e `far` são
 * as distâncias de que ele sai. `pisca`: some, aparece nas costas do herói e corta dali. `apaga`: some, aparece ao lado de um poste aceso e o apaga.
 */
export interface Blow {
  readonly shape?: 'corte' | 'carga' | 'baque' | 'raiz' | 'canto' | 'cauda' | 'sopro' | 'pisca' | 'apaga' | 'passo' | 'dardo' | 'chuva' | 'gancho' | 'sentenca' | 'aquece' | 'signo';
  /** `signo`: as estrelas de uma constelação caem em volta do herói, os fios se ligam, e `fuse` segundos depois a figura fecha e fere quem estiver em cima de um deles. `radius` é a meia largura dela. */ readonly sign?: Sign | 'serpentario'; readonly fuse?: number;
  /** Numa sequência, em que segundo deste golpe começa o seguinte. */ readonly link?: number;
  /** O passo: para que lado, contado da frente dele, ou quanto da volta em torno do herói. */ readonly veer?: number; readonly orbit?: number;
  /** Quantos dardos saem, ou quantas flechas caem; em que abertura, e a quantos metros por segundo. */ readonly count?: number; readonly fan?: number; readonly fast?: number; /** Em vez de sair da mão, os dardos aparecem parados no ar, em volta do herói, e o primeiro espera isto para vir. */ readonly hang?: number;
  /** O baque racha o chão em linha, para a frente, em tantos pontos. */ readonly crack?: number;
  readonly from: number; readonly to: number; readonly end: number;
  readonly reach: number; readonly arc: number; readonly damage: number; readonly lunge: number;
  readonly run?: number; readonly ahead?: number; readonly radius?: number;
  /** O baque parte o chão onde cai; errando, a arma fica presa por `stuck` segundos, e ele com a guarda aberta. */ readonly stuck?: number;
  /** O baque deixa um buraco de escuro onde caiu, por este tempo: dentro dele o passo prende. */ readonly hole?: number;
  /** O baque é o corpo inteiro: ele salta até onde o herói está. */ readonly leap?: true;
  readonly near?: number; readonly far?: number; /** Na distância dele, com que frequência sai. */ readonly often?: number;
}
export interface FoeDef extends Blow {
  readonly name: string; readonly clan: Clan; readonly touch?: Touch;
  readonly life: number; readonly radius: number; readonly speed: number; readonly rest: number;
  /** Pesado: golpe leve não o para, nem sobe na preamar. */ readonly tough: boolean;
  /** Quantos cortes seguidos aguenta antes de revidar. */ readonly grit: number;
  /** A que altura fica a cabeça, e a do peito, onde sai o número do dano. */ readonly tall: number; readonly chest: number;
  /** Até onde ele segue quem foge, a partir do posto, se não for o de sempre. */ readonly leash?: number;
  /** De que distância nota quem chega, num lugar de caça. Quem não é agressivo só se mexe quando se esbarra nele, ou quando apanha. */ readonly sight?: number;
  /** Antes de atacar ele avisa, por este tempo. Quem recua a tempo é deixado em paz. */ readonly warn?: number;
  readonly more?: readonly Blow[];
  /** Quão depressa ele se vira, em radianos por segundo. Sem isto, 5. */ readonly turn?: number;
  /** Chefe solto pelo mundo: tem a barra grande, a música de chefe, e não se dobra a golpe nenhum. */ readonly chief?: string;
  readonly gems?: Gems;
  /** Traz uma porta na frente do corpo: é quanto do dano passa por ela. Quebrada a guarda, a porta cai, e ele fica sem. */ readonly door?: number;
  /** Casca de pedra: é quanto do dano passa enquanto ele está de guarda fechada. */ readonly hide?: number;
  /** Vive numa bacia: não anda pelo chão. O número é quanto do dano passa enquanto há água em volta dele. */ readonly swims?: number;
}
/**
 * Cristais de adamantita no corpo. Enquanto sobra um, o corpo só leva `shell` do dano; o golpe vai inteiro para o cristal mais perto de quem bate, que
 * aguenta `life` da vida dele. Partido, o bicho cambaleia por `daze`; partido o último, cai aberto por `open`. `at` é o lugar de cada um no corpo: para o
 * lado, para cima e para a frente, em metros.
 */
export interface Gems { readonly at: readonly (readonly [side: number, up: number, front: number])[]; readonly life: number; readonly shell: number; readonly daze: number; readonly open: number }
const MAN = { clan: 'gente', tall: 2.05, chest: 1.1, tough: false } as const;
// Os lobos: pouca vida, muita perna. O alcance é o da boca; o resto é o bote.
const WOLF = { clan: 'lobo', tall: 1.45, chest: 0.75, tough: false, arc: 0.6, lunge: 0.4 } as const;
/** O cervo pasta e não quer briga. Provocado, cava o chão, baixa a galhada e vem em linha reta: quem sai do lado fica atrás dele. */
const DEER = {
  clan: 'cervo', tall: 2.3, chest: 1.15, tough: false, radius: 0.5, speed: 5.4, rest: 1.3, grit: 4, sight: 1.9,
  reach: 1.75, arc: 0.7, from: 0.42, to: 0.54, end: 1.05, lunge: 0.7,
} as const;
const CHARGE = { shape: 'carga', from: 0.78, to: 1.4, end: 2.05, reach: 0.35, arc: 0, lunge: 0, run: 8.4, near: 3, far: 8.5 } as const;
/** O urso avisa, de pé. Depois não larga: patada larga, e o corpo inteiro no chão. */
const BEAR = {
  clan: 'urso', tall: 2.2, chest: 1.15, tough: true, radius: 0.85, speed: 3.5, rest: 1.15, grit: 99, sight: 6.4, warn: 1.25,
  reach: 2.3, arc: 1.15, from: 0.62, to: 0.76, end: 1.4, lunge: 1.1,
} as const;
const SLAM = { shape: 'baque', from: 1.05, to: 1.12, end: 2.05, reach: 0, arc: 0, lunge: 0, ahead: 1.7, radius: 2.6, near: 0, far: 3.8, often: 0.42 } as const;

/**
 * O Pomareiro, o mais velho dos gigantes. A laje que cresceu nele leva quase todo golpe; o que o abre é a pressa dele. A árvore que ele usa de marreta
 * parte o chão da copa: acertando, foi-se o herói; errando, ela fica presa na pedra, e ele com ela.
 */
export const KEEPER_BLOWS = { varrida: 0, marreta: 1, salto: 2, raiz: 3 } as const;
const KEEPER = {
  clan: 'pomareiro', tall: 7, chest: 3.4, tough: true, radius: 1.35, speed: 3.1, rest: 1.05, grit: 99, leash: 26, sight: 10.5, warn: 2, turn: 2.6, hide: 0.3,
  reach: 5.3, arc: 0.85, from: 1.05, to: 1.2, end: 2.1, lunge: 1.1,
} as const;
/** Depois de quanto tempo atrás de um buraco ele desiste de dar a volta e salta; e com quanta vida cada marretada passa a levar duas lajes. */
export const KEEPER_WAY = { wait: 2.2, rage: 0.5 } as const;

/** A árvore é a linha de frente: anda quase nada, e o que faz é ficar no caminho de quem quer chegar ao druida. Parada, é só mais uma na mata. */
const TREE = {
  clan: 'arvore', tall: 3.3, chest: 1.7, tough: true, radius: 0.72, speed: 1.55, rest: 1.35, grit: 99, sight: 4.4,
  reach: 3, arc: 1.35, from: 0.92, to: 1.08, end: 1.85, lunge: 0.35,
} as const;
const STOMP = { shape: 'baque', from: 1.2, to: 1.27, end: 2.3, reach: 0, arc: 0, lunge: 0, ahead: 1.6, radius: 2.9, near: 0, far: 4.2, often: 0.4 } as const;
/** As que aprenderam a andar em duas pernas. O braço alcança longe, o pé esmaga, e o andarilho corre. Estas não esperam ninguém cantar por elas. */
const STRIDER = { ...TREE, reach: 4.1, arc: 1.25, from: 0.9, to: 1.06, end: 1.7, lunge: 0.7, rest: 1, sight: 6.5 } as const;
const TREAD = { shape: 'baque', from: 1.15, to: 1.22, end: 2.05, reach: 0, arc: 0, lunge: 0, ahead: 1.5, radius: 3.1, near: 0, far: 4.4, often: 0.45 } as const;
const MARCH = { shape: 'carga', from: 0.85, to: 1.55, end: 2.3, reach: 0.4, arc: 0, lunge: 0, run: 9.4, near: 4.5, far: 11 } as const;
/** O druida não quer chegar perto: canta, e chama a raiz para debaixo de quem vem. De perto só tem o cajado. */
const DRUID = {
  clan: 'druida', tall: 2.4, chest: 1.2, tough: false, radius: 0.36, speed: 3.3, rest: 1.5, grit: 4, sight: 8.4,
  reach: 1.7, arc: 0.7, from: 0.46, to: 0.58, end: 1.1, lunge: 0.4,
} as const;
const ROOTS = { shape: 'raiz', from: 1.05, to: 1.1, end: 1.7, reach: 0, arc: 0, lunge: 0, radius: 1.5, near: 2.6, far: 12.5 } as const;
const CHANT = { shape: 'canto', from: 1.7, to: 1.75, end: 2.2, reach: 0, arc: 0, lunge: 0, damage: 0, radius: 10, near: 0, far: 40 } as const;

/**
 * O dragão que dormia no veio. Vira-se devagar, e é nisso que se ganha dele: quem dá a volta chega aos cristais de trás, e aí ele usa a cauda. De longe sopra
 * ou vem correndo; se bate na parede, um cristal se parte sozinho.
 */
const DRAGON = {
  clan: 'dragao', tall: 6.2, chest: 3, tough: true, radius: 1.7, speed: 3.3, rest: 1.05, grit: 99, leash: 31, sight: 7.5, warn: 1.9, turn: 1.75,
  reach: 4.9, arc: 0.95, from: 0.72, to: 0.88, end: 1.5, lunge: 0.9,
} as const;
const DRAGON_MORE = [
  { shape: 'baque', from: 1.25, to: 1.32, end: 2.2, reach: 0, arc: 0, lunge: 0, ahead: 2.4, radius: 4.2, near: 0, far: 5.8, damage: 34 },
  { shape: 'cauda', from: 0.8, to: 1.02, end: 1.65, reach: 6.6, arc: 1.15, lunge: 0, near: 0, far: 6.4, damage: 26 },
  { shape: 'sopro', from: 1.1, to: 2.7, end: 3.3, reach: 9.2, arc: 0.36, lunge: 0, near: 2, far: 9, damage: 13 },
  { shape: 'carga', from: 1.05, to: 1.95, end: 2.9, reach: 0.5, arc: 0, lunge: 0, run: 14, near: 6, far: 16, damage: 37 },
] as const satisfies readonly Blow[];
/** Os golpes dele pelo nome, na ordem de `more`; zero é a garra. */
export const DRAGON_BLOWS = { garra: 0, baque: 1, cauda: 2, sopro: 3, carga: 4 } as const;

/**
 * O leviatã da nascente. Nada rente à beira, de frente para o herói, e a água leva quase todo golpe embora. Girar uma comporta o deixa sem ela: sobe na pedra e fica ali, aberto, até a
 * bacia encher. De perto morde e cai de peito; de longe varre com o jato, ou chama a água para debaixo de quem foge.
 */
const LEVIATHAN = {
  clan: 'leviata', tall: 5, chest: 2.4, tough: true, radius: 1.5, speed: 7.5, rest: 1.2, grit: 99, leash: 26, sight: 11.5, warn: 1.9, turn: 2.6, swims: 0.14,
  reach: 4.8, arc: 0.5, from: 0.74, to: 0.9, end: 1.5, lunge: 0,
} as const;
const LEVIATHAN_MORE = [
  { shape: 'baque', from: 1.2, to: 1.27, end: 2.2, reach: 0, arc: 0, lunge: 0, ahead: 3.4, radius: 3.2, near: 0, far: 6, damage: 62 },
  { shape: 'sopro', from: 1.05, to: 2.5, end: 3.1, reach: 10.5, arc: 0.2, lunge: 0, near: 3, far: 10, damage: 20 },
  { shape: 'raiz', from: 1.1, to: 1.15, end: 1.8, reach: 0, arc: 0, lunge: 0, radius: 2, near: 5, far: 24, damage: 40 },
] as const satisfies readonly Blow[];
/** Os golpes dele pelo nome; zero é a mordida. */
export const LEVIATHAN_BLOWS = { mordida: 0, queda: 1, jato: 2, jorro: 3 } as const;
/** Abaixo desta fração da vida, cada volta da água traz dois atlantes, até haver `most` de pé. */
export const TIDE_CALL = { below: 0.55, most: 3 } as const;

/**
 * O javali do brejo avisa pouco e vem reto. De perto levanta a cabeça de lado, com o dente; de longe corre, e quem sai da frente o deixa bater no que houver atrás.
 */
const BOAR = {
  clan: 'javali', tall: 1.5, chest: 0.72, tough: false, radius: 0.5, speed: 5, rest: 1.05, grit: 6, sight: 5.2, warn: 0.75,
  reach: 1.55, arc: 0.85, from: 0.42, to: 0.54, end: 1, lunge: 0.7,
} as const;
const RUSH = { shape: 'carga', from: 0.62, to: 1.18, end: 1.8, reach: 0.35, arc: 0, lunge: 0, run: 7.8, near: 2.6, far: 8.2 } as const;
/**
 * As máquinas do Ferro-Velho andam sozinhas há trinta anos. Viram-se devagar, e é nisso que se ganha delas. A mula escoiceia, e quando a pressão sobe solta tudo pela
 * frente: o vapor queima quem fica, e enquanto ela esfria não faz mais nada.
 */
const IRON = { clan: 'maquina', touch: 'brasa' } as const;
const VENT = { shape: 'sopro', from: 0.9, to: 1.75, end: 2.75, reach: 4.3, arc: 0.42, lunge: 0, near: 0, far: 4, often: 0.45 } as const;

/**
 * Os obscuros: o escuro que se levantou. Nenhum luta como gente. A mancha corre por baixo do chão e brota onde o herói está; o vulto some e aparece nas costas dele; a
 * estaca quase não anda, e varre uma linha de longe; o breu deixa buracos no chão. Quem manda neles é o Apagador, que só se fere de verdade perto de um poste aceso.
 */
const DARK = { clan: 'obscuro' } as const, SNOW = { clan: 'neve', touch: 'gelo' } as const, DWARF = { clan: 'forja', touch: 'brasa' } as const, STAR = { clan: 'estrela' } as const;
/** Os golpes do Apagador pelo nome; zero é a varrida da vara. */
export const SNUFF = { varrida: 0, sino: 1, pisca: 2, apaga: 3 } as const;
/** Quanto do dano passa no escuro, quanto ele corre a mais nele, até onde um poste alcança, de que distância a lanterna o reacende, e o respiro entre um poste e outro. */
export const GLOOM = { take: 0.25, speed: 1.25, reach: 7.6, touch: 1.9, every: 8 } as const;
/** Num buraco de escuro ele anda nesta fração do passo. A investida sai de dentro dele. */
export const HOLE = { walk: 0.42 } as const;

/**
 * O toco da Derrubada não sai do lugar, e não precisa: as raízes dele estão no chão inteiro. De perto varre em leque e em volta; de longe, a raiz nasce debaixo de
 * quem parou. Quem fica colado nele e se mexe apanha menos. Abaixo de `STUMP_CALL.below` da vida, ele chama de volta quem morreu cortando.
 */
const STUMP = {
  clan: 'toco', tall: 3.4, chest: 1.5, tough: true, radius: 1.75, speed: 0, rest: 0.95, grit: 99, leash: 30, sight: 9.5, warn: 1.9, turn: 1.9,
  reach: 4.9, arc: 0.9, from: 0.82, to: 0.98, end: 1.6, lunge: 0,
} as const;
const STUMP_MORE = [
  { shape: 'baque', from: 1.2, to: 1.27, end: 2.15, reach: 0, arc: 0, lunge: 0, ahead: 3.6, radius: 3, near: 0, far: 6.4, damage: 58 },
  { shape: 'cauda', from: 0.95, to: 1.2, end: 1.9, reach: 6, arc: 0.5, lunge: 0, near: 0, far: 6, damage: 46 },
  { shape: 'raiz', from: 1.05, to: 1.1, end: 1.7, reach: 0, arc: 0, lunge: 0, radius: 1.9, near: 4.6, far: 26, damage: 38 },
] as const satisfies readonly Blow[];
/** Os golpes dele pelo nome; zero é a varrida. */
export const STUMP_BLOWS = { varrida: 0, queda: 1, volta: 2, raiz: 3 } as const;
/** Quando ele começa a chamar, de quanto em quanto tempo, e quantos lenhadores há de pé no máximo. */
export const STUMP_CALL = { below: 0.62, every: 13, most: 3 } as const;

/** `lunge` é quanto ele avança no golpe. Depois de `grit` cortes seguidos ele para de recuar e revida: é hora de sair, aparar ou jogá-lo para cima. */
export const FOES: Readonly<Record<FoeKind, FoeDef>> = {
  // O espantalho do treino: apanha, balança e não sai do lugar.
  boneco: { clan: 'palha', name: 'Espantalho', tall: 1.9, chest: 1.1, tough: true, life: 100000, radius: 0.34, speed: 0, reach: 0, arc: 0, from: 9, to: 9, end: 9, damage: 0, rest: 9, lunge: 0, grit: 99 },
  cientista: MASTERS.cientista.def, serpentario: MASTERS.serpentario.def, 'herdeiro-outono': MASTERS['herdeiro-outono'].def, 'herdeira-chuva': MASTERS['herdeira-chuva'].def, 'herdeiro-neve': MASTERS['herdeiro-neve'].def,
  // Os mestres de arma da Torre: os números e as sequências de cada um moram em `duelists.ts`.
  'mestre-lanca': MASTERS['mestre-lanca'].def, 'mestre-facas': MASTERS['mestre-facas'].def, 'mestre-arco': MASTERS['mestre-arco'].def, 'mestre-mangual': MASTERS['mestre-mangual'].def, 'mestre-montante': MASTERS['mestre-montante'].def,
  guerreiro: { ...MAN, name: 'Soldado caído', life: 260, radius: 0.38, speed: 3.5, reach: 1.75, arc: 0.85, from: 0.4, to: 0.52, end: 1, damage: 15, rest: 0.8, lunge: 0.9, grit: 6 },
  lanceiro: { ...MAN, name: 'Lanceiro caído', life: 210, radius: 0.36, speed: 3.2, reach: 2.8, arc: 0.24, from: 0.62, to: 0.74, end: 1.2, damage: 19, rest: 1.05, lunge: 1.5, grit: 5 },
  bruto: { ...MAN, name: 'Bruto caído', tall: 2.5, life: 900, radius: 0.55, speed: 2.6, reach: 2.5, arc: 0.6, from: 0.92, to: 1.04, end: 1.8, damage: 32, rest: 1.4, tough: true, lunge: 0.7, grit: 99 },
  lobo: { ...WOLF, name: 'Lobo do Bosque', life: 120, radius: 0.36, speed: 5.4, reach: 1.25, from: 0.46, to: 0.6, end: 1, damage: 11, rest: 1.1, grit: 3 },
  encharcado: { ...WOLF, name: 'Lobo encharcado', touch: 'chuva', life: 145, radius: 0.37, speed: 5.6, reach: 1.25, from: 0.44, to: 0.58, end: 1, damage: 12, rest: 1, grit: 3 },
  glacial: { ...WOLF, name: 'Lobo glacial', touch: 'gelo', life: 165, radius: 0.38, speed: 5.2, reach: 1.3, from: 0.48, to: 0.62, end: 1.05, damage: 13, rest: 1.2, grit: 4 },
  cervo: { ...DEER, name: 'Cervo de brasa', touch: 'brasa', life: 340, damage: 16, more: [{ ...CHARGE, damage: 27 }] },
  'cervo-chuva': { ...DEER, name: 'Cervo da chuva', touch: 'chuva', life: 380, damage: 17, more: [{ ...CHARGE, damage: 29 }] },
  'cervo-neve': { ...DEER, name: 'Cervo de geada', touch: 'gelo', life: 420, damage: 18, more: [{ ...CHARGE, damage: 31 }] },
  urso: { ...BEAR, name: 'Urso de musgo', life: 1250, damage: 29, more: [{ ...SLAM, damage: 41 }] },
  'urso-chuva': { ...BEAR, name: 'Urso do temporal', touch: 'chuva', life: 1400, damage: 31, more: [{ ...SLAM, damage: 44 }] },
  'urso-neve': { ...BEAR, name: 'Urso branco', touch: 'gelo', life: 1550, damage: 33, more: [{ ...SLAM, damage: 47 }] },
  'lobo-veio': { ...WOLF, name: 'Lobo do veio', life: 210, radius: 0.38, speed: 5.5, reach: 1.3, from: 0.45, to: 0.59, end: 1, damage: 15, rest: 1, grit: 4 },
  'urso-veio': { ...BEAR, name: 'Urso do veio', life: 1500, damage: 33, more: [{ ...SLAM, damage: 47 }], gems: { at: [[0, 1.75, 0.2]], life: 0.22, shell: 0.35, daze: 1.6, open: 1.9 } },
  dragao: {
    ...DRAGON, name: 'Dragão de Adamantita', chief: 'o veio que os mineiros cavaram respirava', life: 17000, damage: 26, more: DRAGON_MORE,
    // Dois nos ombros, dois nos quadris, um no peito e um na raiz da cauda.
    gems: { at: [[0.9, 4.8, 0.9], [-0.9, 4.8, 0.9], [0.8, 3.4, -1.1], [-0.8, 3.4, -1.1], [0, 3.2, 2.3], [0, 3.3, -2.4]], life: 0.075, shell: 0.12, daze: 1.1, open: 5 },
  },
  druida: { ...DRUID, name: 'Druida da mata', life: 330, damage: 12, more: [{ ...ROOTS, damage: 17 }, CHANT] },
  // Os da água funda. O atlante bate pouco e atrasa muito; o mareante fica longe, e enquanto ele está de pé nada volta na hora.
  atlante: { clan: 'atlante', name: 'Atlante', touch: 'mare', tall: 2.25, chest: 1.2, tough: false, life: 330, radius: 0.38, speed: 3.9, reach: 2.8, arc: 0.3, from: 0.62, to: 0.74, end: 1.2, damage: 15, rest: 0.95, lunge: 1.7, grit: 5 },
  mareante: { ...DRUID, clan: 'atlante', name: 'Mareante', touch: 'mare', tall: 2.45, life: 420, damage: 12, speed: 3, more: [{ ...ROOTS, radius: 1.7, damage: 18 }] },
  // O das ilhas: poucos, e cada um é uma luta.
  gigante: { clan: 'gigante', name: 'Gigante do pomar', tall: 4.5, chest: 2.4, tough: true, life: 3600, radius: 0.95, speed: 2.5, reach: 3.9, arc: 0.75, from: 0.92, to: 1.04, end: 1.85, damage: 40, rest: 1.15, lunge: 0.8, grit: 99, turn: 3, more: [{ shape: 'baque', from: 1.2, to: 1.27, end: 2.3, reach: 0, arc: 0, lunge: 0, ahead: 2.3, radius: 3.2, near: 0, far: 4.8, often: 0.42, damage: 54 }] },
  pomareiro: { ...KEEPER, name: 'Pomareiro, o mais velho', chief: 'ainda cuida do que caiu para cima', life: 22000, damage: 40, more: [
    { shape: 'baque', from: 1.35, to: 1.42, end: 2.6, reach: 0, arc: 0, lunge: 0, ahead: 3.9, radius: 3, near: 0, far: 6.2, damage: 48, stuck: 2.6 },
    { shape: 'baque', from: 1.5, to: 1.57, end: 2.4, reach: 0, arc: 0, lunge: 0, ahead: 0, radius: 3.3, near: 5, far: 24, damage: 44, leap: true },
    { ...ROOTS, from: 1.2, to: 1.27, end: 1.8, radius: 2, near: 4, far: 18, damage: 30 },
  ] },
  // Os de Montferraz: o brejo de água morna, as máquinas que ninguém desligou, e quem ainda comanda o cerco.
  javali: { ...BOAR, name: 'Javali do brejo', life: 560, damage: 18, more: [{ ...RUSH, damage: 27 }] },
  'javali-velho': { ...BOAR, name: 'Javali velho', tall: 2.15, chest: 1.05, tough: true, radius: 0.78, speed: 4.3, rest: 1.2, grit: 99, sight: 6, warn: 1.1, reach: 2.15, arc: 1, from: 0.52, to: 0.66, end: 1.3, lunge: 1, life: 1650, damage: 30, more: [{ ...RUSH, from: 0.82, to: 1.5, end: 2.3, run: 9.6, near: 3.2, far: 10, damage: 42 }] },
  mula: { ...IRON, name: 'Mula de ferro', tall: 2.3, chest: 1.2, tough: true, radius: 0.8, speed: 3.1, rest: 1.2, grit: 99, turn: 2.3, reach: 2.2, arc: 0.7, from: 0.66, to: 0.8, end: 1.5, lunge: 0.6, life: 1450, damage: 31, more: [{ ...VENT, damage: 12 }] },
  guarda: { ...IRON, name: 'Guarda de corda', tall: 2.25, chest: 1.2, tough: false, radius: 0.4, speed: 3, rest: 1.05, grit: 8, turn: 3.2, reach: 2.75, arc: 0.95, from: 0.7, to: 0.86, end: 1.45, lunge: 0.8, life: 520, damage: 23 },
  alferes: { ...MAN, name: 'Porta-estandarte', tall: 2.4, chest: 1.15, life: 640, radius: 0.38, speed: 3.2, reach: 2.6, arc: 0.3, from: 0.62, to: 0.74, end: 1.25, damage: 20, rest: 1.3, lunge: 1.2, grit: 6, sight: 8, more: [CHANT] },
  // Os de Crowford. O golem guarda uma porta que já não tem casa; o nevão é um boneco menor, que se joga de barriga.
  golem: { ...SNOW, name: 'Guarda-porta', tall: 3, chest: 1.5, tough: true, radius: 0.85, speed: 2.1, rest: 1.35, grit: 99, turn: 1.7, door: 0.25, life: 1500, reach: 2.5, arc: 1, from: 0.74, to: 0.88, end: 1.65, lunge: 0.9, damage: 34, more: [
    { shape: 'carga', from: 0.95, to: 1.7, end: 2.5, reach: 0.5, arc: 0, lunge: 0, run: 7.5, near: 3.4, far: 9, damage: 44 }, { shape: 'baque', from: 1.1, to: 1.16, end: 2.3, reach: 0, arc: 0, lunge: 0, ahead: 2, radius: 2.3, near: 0, far: 4.4, often: 0.42, damage: 48 },
  ] },
  nevao: { ...SNOW, name: 'Boneco torto', tall: 1.7, chest: 0.85, tough: false, radius: 0.5, speed: 3.9, rest: 1.15, grit: 6, life: 430, reach: 1.6, arc: 0.9, from: 0.44, to: 0.56, end: 1.1, lunge: 0.8, damage: 22, more: [{ shape: 'baque', leap: true, from: 0.92, to: 0.98, end: 1.9, reach: 0, arc: 0, lunge: 0, ahead: 0, radius: 1.5, near: 2.4, far: 7, damage: 30 }] },
  // Os da montanha. Baixos, largos e pesados: o do malho racha o chão em brasa, o do fole sopra o fogo do forno.
  malho: { ...DWARF, name: 'Anão do malho', tall: 1.62, chest: 0.85, tough: true, radius: 0.48, speed: 3.2, rest: 1.05, grit: 99, turn: 3.4, life: 780, reach: 2, arc: 1.1, from: 0.56, to: 0.7, end: 1.3, lunge: 1, damage: 31, more: [
    { shape: 'baque', crack: 4, from: 0.98, to: 1.04, end: 2, reach: 0, arc: 0, lunge: 0, ahead: 1.5, radius: 1.5, near: 2.2, far: 8.5, damage: 36 }, { shape: 'cauda', from: 0.7, to: 1, end: 1.7, reach: 2.4, arc: 0, lunge: 0, near: 0, far: 2.6, often: 0.34, damage: 28 },
  ] },
  foleiro: { ...DWARF, name: 'Anão do fole', tall: 1.55, chest: 0.8, tough: false, radius: 0.45, speed: 3, rest: 1.3, grit: 7, turn: 3, life: 500, reach: 1.7, arc: 0.9, from: 0.5, to: 0.62, end: 1.2, lunge: 0.6, damage: 20, more: [
    { shape: 'sopro', from: 0.85, to: 2.2, end: 2.9, reach: 5.6, arc: 0.34, lunge: 0, near: 1.6, far: 5.6, damage: 13 }, { shape: 'chuva', count: 3, from: 0.8, to: 0.9, end: 1.8, reach: 0, arc: 0, lunge: 0, near: 5.6, far: 12, damage: 26 },
  ] },
  // Os homúnculos: obscuros que alguém tentou trazer de volta. Mais fortes do que eram, e cada um com a constelação da casa de onde saiu.
  gemeos: { ...STAR, name: 'Gêmeos', tall: 2.4, chest: 1.25, tough: false, radius: 0.42, speed: 4.1, rest: 0.95, grit: 7, life: 640, reach: 2.2, arc: 1, from: 0.42, to: 0.56, end: 1.1, lunge: 1, damage: 31, more: [
    { shape: 'pisca', from: 0.74, to: 0.86, end: 1.45, reach: 2.3, arc: 0.95, lunge: 0.6, near: 3, far: 10, often: 0.62, damage: 38 }, { shape: 'signo', sign: 'gemeos', radius: 2.7, fuse: 1.35, from: 0.6, to: 0.7, end: 1.5, reach: 0, arc: 0, lunge: 0, near: 2.4, far: 11, damage: 46 },
  ] },
  escorpiao: { ...STAR, name: 'Escorpião', tall: 2.1, chest: 0.95, tough: true, radius: 0.8, speed: 3.4, rest: 1.1, grit: 99, turn: 2.9, life: 1250, reach: 2.6, arc: 0.85, from: 0.5, to: 0.64, end: 1.3, lunge: 1.1, damage: 35, more: [
    { shape: 'baque', from: 0.86, to: 0.92, end: 1.7, reach: 0, arc: 0, lunge: 0, ahead: 2.9, radius: 1.35, near: 0, far: 4.4, often: 0.45, damage: 52 }, { shape: 'signo', sign: 'escorpiao', radius: 3, fuse: 1.45, from: 0.7, to: 0.8, end: 1.7, reach: 0, arc: 0, lunge: 0, near: 3, far: 11, damage: 50 },
  ] },
  sagitario: { ...STAR, name: 'Sagitário', tall: 2.75, chest: 1.45, tough: false, radius: 0.46, speed: 3.2, rest: 1.2, grit: 6, turn: 4.4, life: 560, reach: 2, arc: 0.8, from: 0.48, to: 0.6, end: 1.2, lunge: 0.6, damage: 26, more: [
    { shape: 'dardo', count: 3, fan: 0.5, fast: 13, from: 0.8, to: 0.86, end: 1.5, reach: 13, arc: 0, lunge: 0, near: 3, far: 8, damage: 30 }, { shape: 'signo', sign: 'sagitario', radius: 3, fuse: 1.4, from: 0.65, to: 0.75, end: 1.6, reach: 0, arc: 0, lunge: 0, near: 8, far: 13, damage: 46 },
  ] },
  // Os da Derrubada: o que ficou no lugar de quem cortava, e a árvore em que o escuro entrou.
  lenhador: { ...DARK, name: 'Machadeiro', tall: 2.3, tough: false, chest: 1.15, life: 720, radius: 0.42, speed: 2.9, reach: 2.2, arc: 0.95, from: 0.66, to: 0.8, end: 1.4, damage: 26, rest: 1, lunge: 0.95, grit: 8, more: [{ shape: 'baque', from: 0.98, to: 1.05, end: 1.95, reach: 0, arc: 0, lunge: 0, ahead: 1.6, radius: 1.5, near: 0, far: 2.6, often: 0.34, damage: 39 }] },
  toco: { ...STUMP, name: 'O toco', chief: 'o escuro entrou nele por um corte de machado', life: 31000, damage: 46, more: STUMP_MORE },
  leviata: { ...LEVIATHAN, name: 'Leviatã da nascente', touch: 'mare', chief: 'a água aprendeu a ter fome', life: 19500, damage: 46, more: LEVIATHAN_MORE },
  mancha: { ...DARK, name: 'Mancha', tall: 1.05, chest: 0.45, tough: false, life: 200, radius: 0.42, speed: 4.7, reach: 1.35, arc: 0.85, from: 0.42, to: 0.52, end: 1, damage: 13, rest: 1.05, lunge: 0.7, grit: 4, more: [{ shape: 'baque', leap: true, from: 0.95, to: 1, end: 1.8, reach: 0, arc: 0, lunge: 0, ahead: 0, radius: 1.25, near: 2.2, far: 7.5, damage: 21 }] },
  vulto: { ...DARK, name: 'Vulto', tall: 2.6, chest: 1.35, tough: false, life: 360, radius: 0.36, speed: 3.3, reach: 2.15, arc: 0.75, from: 0.46, to: 0.58, end: 1.2, damage: 19, rest: 1.1, lunge: 0.9, grit: 5, more: [{ shape: 'pisca', from: 0.86, to: 0.98, end: 1.65, reach: 2.2, arc: 0.85, lunge: 0.5, near: 3, far: 9.5, damage: 25 }] },
  estaca: { ...DARK, name: 'Estaca', tall: 3.6, chest: 1.5, tough: true, life: 760, radius: 0.55, speed: 1.1, reach: 1.9, arc: 3.2, from: 0.62, to: 0.74, end: 1.6, damage: 24, rest: 1.5, lunge: 0, grit: 99, turn: 1.7, sight: 9, more: [{ shape: 'sopro', from: 1.05, to: 2.4, end: 3, reach: 10, arc: 0.085, lunge: 0, near: 2.2, far: 9.6, damage: 12 }] },
  breu: { ...DARK, name: 'Breu', tall: 2.8, chest: 1.4, tough: true, life: 1450, radius: 0.95, speed: 2.4, reach: 2.75, arc: 0.8, from: 0.9, to: 1.02, end: 2, damage: 36, rest: 1.3, lunge: 0.9, grit: 99, turn: 2.8, more: [{ shape: 'baque', from: 1.15, to: 1.22, end: 2.3, reach: 0, arc: 0, lunge: 0, ahead: 2.1, radius: 2.5, near: 0, far: 5, often: 0.5, damage: 44, hole: 6 }, { shape: 'cauda', from: 0.85, to: 1.12, end: 1.7, reach: 3.1, arc: 0, lunge: 0, near: 0, far: 3.4, often: 0.4, damage: 30 }] },
  apagador: { ...DARK, name: 'O Apagador', chief: 'apaga um poste por noite, há trinta anos', tall: 2.75, chest: 1.4, tough: true, life: 19000, radius: 0.5, speed: 3.7, reach: 3.5, arc: 1.2, from: 0.56, to: 0.72, end: 1.45, damage: 44, rest: 0.95, lunge: 1, grit: 99, turn: 4.2, leash: 22, sight: 9.5, more: [
    { shape: 'baque', from: 1.02, to: 1.08, end: 1.95, reach: 0, arc: 0, lunge: 0, ahead: 2.9, radius: 1.95, near: 0, far: 5, damage: 56, hole: 5 },
    { shape: 'pisca', from: 0.76, to: 0.88, end: 1.5, reach: 3.3, arc: 0.45, lunge: 0.9, near: 3.6, far: 16, damage: 48 },
    { shape: 'apaga', from: 1.9, to: 1.95, end: 2.3, reach: 0, arc: 0, lunge: 0, near: 0, far: 30, damage: 0 },
  ] },
  arvore: { ...TREE, name: 'Árvore que anda', life: 1500, damage: 32, more: [{ ...STOMP, damage: 42 }] },
  andarilho: { ...STRIDER, name: 'Andarilho de casca', tall: 4.3, chest: 2.4, radius: 0.72, speed: 3.6, life: 1900, damage: 34, more: [{ ...TREAD, damage: 44 }, { ...MARCH, damage: 46 }] },
  anciao: { ...STRIDER, name: 'Ancião da mata', tall: 5.6, chest: 3, radius: 1, speed: 2.6, reach: 5, rest: 1.15, life: 4200, damage: 42, more: [{ ...TREAD, radius: 4.1, ahead: 1.9, far: 5.4, damage: 56 }] },
};
export const FOE_KINDS = Object.keys(FOES) as readonly FoeKind[];
/** O golpe que ele está dando: o de sempre, ou um dos outros. */
export const blowOf = (f: { readonly kind: FoeKind; readonly blow: number }): Blow => FOES[f.kind].more?.[f.blow - 1] ?? FOES[f.kind];
export const isWolf = (kind: FoeKind): boolean => FOES[kind].clan === 'lobo';
/** Quem fica atrás e fortalece os outros do grupo: o druida cantando, e o porta-estandarte com a bandeira. */
export const isSinger = (kind: FoeKind): boolean => kind === 'druida' || kind === 'alferes';
/** Bicho, e não gente. */
export const isBeast = (kind: FoeKind): boolean => FOES[kind].clan !== 'gente';
/** A que altura do chão fica o alto da cabeça de cada um. */
export const tallOf = (kind: FoeKind): number => FOES[kind].tall;
/**
 * O elo: enquanto o druida do grupo vive e está perto, a árvore fere mais e apanha menos. Quando ele cai, ela murcha por um instante, e o que sobra é a
 * força dela mesma. O canto dele fortalece por um tempo todos os outros em volta, e fecha feridas.
 */
export const BOND = { reach: 15, take: 0.5, harm: 1.35, wilt: 1.9 } as const;
export const SONG = { time: 7, every: 8.5, harm: 1.18, speed: 1.3, heal: 0.1 } as const;
/** A raiz segura quem ficou nela: anda nesta fração do passo. A investida a rasga. */
export const SNARE = { time: 1.5, walk: 0.22 } as const;
/** O que fica nele: o frio prende o passo, a esta fração; a brasa fere a cada `tick`; a chuva tira lua de uma vez. */
export const TOUCH = { gelo: { time: 2.2, walk: 0.62 }, brasa: { time: 3, tick: 0.5, share: 0.012 }, chuva: { moon: 22 }, mare: { time: 1.3, late: 1.2 } } as const;
/** A maré: com um mareante de pé a menos de `reach` metros, tudo o que descansa nele descansa mais devagar. */
export const EBB = { reach: 13, slow: 0.55 } as const;
