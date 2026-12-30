/**
 * As regras do combate, sem cena, sem relógio e sem sorte escondida: a mesma semente e as mesmas teclas dão a mesma luta.
 * Quem desenha lê o estado e a lista `events` do último passo. Medidas em metros, segundos e radianos.
 */
import { charmAt, CHARMS, type CharmId } from './charms';
import { type Sign, STARS } from '../world/crowford';
import { type Element, type Guardian, hard, type Pattern } from './guardians';
import { freshJourney, type Loot, type Might, might, SPOILS } from './journey';
import type { Camp } from '../world/land';
import { blowOf, BOND, DRAGON_BLOWS, EBB, FOES, GLOOM, HOLE, isSinger, isWolf, KEEPER_BLOWS, KEEPER_WAY, LEVIATHAN_BLOWS, SNARE, SNUFF, SONG, STUMP_BLOWS, STUMP_CALL, TIDE_CALL, type Touch, TOUCH } from './foes';
import { type Art, ART_NAMES, artFor, ARTS, CHORD, idle } from './arts';
import { DOOM, DUEL, type Duel, duelOf, HEIR, type HeirKind, isHeir } from './duelists';
import { ASH, type AshAct, Ashes, type AshEvent, JAB, KEYED, SIP, STEP } from './ashes';
import { BACK, BASIC, CRIT, EMBER, FELLED, FIRM, FLASK, GUARD, HARSH, MOVES, MOVE_NAMES, type Move, POSTURE, REAPED, TIDE, YIELD, restedMoves } from './skills';
import type { Round } from '../world/land';
import type { Tier } from '../world/land';
import { type Door, type FoeKind, fromCenter, keepIn, keepNear, MOON, type Place, type Spot, toWall } from './place';

const TAU = Math.PI * 2;
export const wrapAngle = (a: number) => a - TAU * Math.round(a / TAU);
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const toward = (from: Spot, to: Spot) => Math.atan2(to.x - from.x, to.z - from.z);
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
/** Número de 0 a 1 que depende só da semente. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------------------------------------------- números do herói

export const HERO = { radius: 0.36, life: 100, speed: 5.1, gain: 28, turn: 15, moon: 100 } as const;
/**
 * `safe` é quanto da investida ninguém acerta. Saem até `links` emendadas, uma a cada `link` segundos; depois da última é
 * preciso esperar `rest`. Quem esquiva uma por vez, no tempo dos golpes, nunca chega nela. Tempos contados do começo de cada uma.
 */
/** Quanto se anda com a água na canela. */
export const WADE = 0.74;
export const DASH = { time: 0.23, distance: 3.9, safe: 0.2, links: 3, link: 0.27, /** Parou antes da última: passado isto, as três voltam. */ lull: 1, /** Gastou a última. */ rest: 2 } as const;
/**
 * A corrida Lúmen: a lua da lanterna desce para as pernas, e ele atravessa a terra a `speed` metros por segundo. Não começa no meio de uma luta; quem já
 * vem correndo passa por ela. Para quando ele para por mais de `pause` segundos, bate, apanha ou senta. `glow` é quanto leva para acender e apagar.
 */
export const LUMEN = { speed: 10.4, gain: 15, wade: 0.72, pause: 0.22, glow: 0.35 } as const;
/** Atacar durante a investida: a lâmina vai aberta e corta quem estiver a menos de `reach` do caminho. */
export const RIP = { reach: 1.15, damage: 65 } as const;
/** Sair na hora exata de um golpe: o mundo inteiro anda a `pace` por `time` segundos, e a investida volta na hora. */
export const EVADE = { time: 0.42, pace: 0.34, moon: 14 } as const;
/**
 * Aparar. Nos primeiros `window` segundos, um golpe de lâmina que chegue pela frente (`arc` é a meia abertura) não fere: abre a guarda de
 * quem o deu por `daze` segundos. Fora da janela não protege nada, e ele só se mexe de novo em `end`: errar custa caro. Quem erra e
 * tenta de novo em menos de `again` segundos tem só `rushed` de janela: apertar sem parar não é defesa. O salto da valquíria e o gelo
 * do chão não se aparam.
 */
export const PARRY = { window: 0.2, rushed: 0.07, again: 0.9, end: 0.46, out: 0.32, arc: 1.9, daze: 1.15, safe: 0.4, moon: 16, slow: 0.26, /** Quanto pesa no equilíbrio da valquíria, e por quanto tempo ela fica aberta. */ poise: 320, stagger: 1 } as const;
/**
 * O contra-ataque: um golpe normal até `within` segundos depois de aparar. Ele salta até quem abriu a guarda, a até `far` metros, sem que
 * ninguém o acerte no caminho.
 */
export const RIPOSTE = { index: 6, within: 0.95, far: 4.6 } as const;
/** Pesado saindo de uma investida: a foice voa até `far` metros, girando, e volta para a mão. Fere na ida e na volta. */
export const HURL = { cast: 0.15, end: 0.82, far: 6.4, out: 0.3, back: 0.3, radius: 1.15, damage: 75, window: 0.3 } as const;
/** Os golpes tocam este tanto mais rápido que os tempos da tabela abaixo. */
export const HASTE = 1.42;
/**
 * O combo. Entre `from` e `to` a lâmina fere, uma vez cada inimigo: janela curta, dano alto. `next` é quando o golpe
 * seguinte pode sair, e `arc`, a meia abertura do que ela alcança. O segundo é um giro de corpo inteiro: pega em volta toda.
 */
export interface Slash { from: number; to: number; next: number; end: number; reach: number; arc: number; damage: number; step: number; heavy: boolean; /** Uma segunda passada, de mesma duração, começa neste segundo e pega os mesmos de novo. */ again?: number }
/** Quando o golpe acaba de ferir, contando a segunda passada. */
export const lastCut = (s: Slash): number => (s.again ? s.again + s.to - s.from : s.to);
const bites = (s: Slash, was: number, now: number) => (now > s.from && was < s.to) || (!!s.again && now > s.again && was < lastCut(s));
export const SLASHES: readonly [Slash, Slash, Slash, Slash, Slash, Slash, Slash, Slash, Slash] = [
  { from: 0.14, to: 0.26, next: 0.3, end: 0.5, reach: 2.55, arc: 1.75, damage: 44, step: 0.9, heavy: false },
  { from: 0.12, to: 0.24, next: 0.34, end: 0.54, reach: 2.45, arc: Math.PI, damage: 48, step: 0.9, heavy: false },
  { from: 0.26, to: 0.37, next: 0.6, end: 0.76, reach: 2.95, arc: 0.7, damage: 110, step: 1.5, heavy: true },
  // Pesados: a ceifa que sobe, o moinho de duas voltas e o cometa, que racha o chão à frente.
  { from: 0.19, to: 0.31, next: 0.46, end: 0.66, reach: 2.75, arc: 1.15, damage: 80, step: 0.9, heavy: true },
  { from: 0.14, to: 0.26, next: 0.64, end: 0.9, reach: 2.6, arc: Math.PI, damage: 60, step: 2.4, heavy: false, again: 0.36 },
  { from: 0.37, to: 0.48, next: 0.76, end: 1, reach: 3, arc: 0.8, damage: 150, step: 2.1, heavy: true },
  // O contra-ataque. O passo dele não é o da tabela: é a distância até quem foi aparado.
  { from: 0.13, to: 0.25, next: 0.42, end: 0.66, reach: 2.7, arc: 0.9, damage: 230, step: 0, heavy: true },
  // Os dois do meio da sequência leve: o revés, que volta pelo mesmo caminho do primeiro, e a rasteira, uma volta rente ao chão.
  { from: 0.12, to: 0.24, next: 0.29, end: 0.5, reach: 2.6, arc: 1.75, damage: 46, step: 0.8, heavy: false },
  { from: 0.13, to: 0.25, next: 0.33, end: 0.56, reach: 2.65, arc: Math.PI, damage: 50, step: 0.8, heavy: false },
];
/** Os golpes por nome, na ordem da tabela. */
export const CUT = { corte: 0, giro: 1, salto: 2, sobe: 3, moinho: 4, cometa: 5, troco: 6, reves: 7, rasteira: 8 } as const;
/** Os pesados, que os encaixes de peso aumentam. */
const HARD: ReadonlySet<number> = new Set([CUT.sobe, CUT.moinho, CUT.cometa]);
/** Os que fecham uma sequência: estouram a marca da lua e, com a lâmina acesa, soltam uma crescente. */
export const FINISH: ReadonlySet<number> = new Set([CUT.salto, CUT.cometa, CUT.troco]);
/** O que vem depois de cada golpe, no leve e no pesado. Nada antes: começa em `START`. É daqui que saem os combos. */
const link = (light: number, hard: number) => ({ light, hard });
const START = link(CUT.corte, CUT.sobe), CHAIN = [
  link(CUT.giro, CUT.moinho), link(CUT.reves, CUT.cometa), START, // corte, giro, salto
  link(CUT.giro, CUT.cometa), link(CUT.reves, CUT.cometa), START, // a que sobe, moinho, cometa
  link(CUT.giro, CUT.moinho), link(CUT.rasteira, CUT.sobe), link(CUT.salto, CUT.cometa), // contra-ataque, revés, rasteira
] as const;
/** Por quanto tempo, depois de um golpe, de uma magia ou de uma investida, a sequência ainda continua de onde estava. */
const LINGER = 0.5;
const COMET = CUT.cometa;
/**
 * No ar. A ceifa que sobe joga para cima quem não é pesado; cada corte leve o segura lá, e um pesado o crava no chão, e fere em volta.
 * Quem abriu a guarda sobe, por mais pesado que seja.
 */
export const AIR = { up: 7.6, keep: 3.7, fall: 17, slam: -19, bonus: 1.2, splash: 60, radius: 2 } as const;
/**
 * A marca da lua fica `time` segundos em quem a crescente ou a constelação feriu. Uma finalização a estoura: fere em volta, devolve lua
 * e adianta `rest` segundos de todas as magias.
 */
export const MARK = { time: 5, burst: 70, radius: 2.5, moon: 12, rest: 1.2 } as const;
/** Fervor: quantos acertos seguidos, sem levar um golpe, para cada grau. Cada grau apressa os golpes e rende mais lua. */
export const FERVOR = { steps: [12, 28, 50], left: 3, haste: 0.05, moon: 0.15 } as const;
/** A fenda que o cometa abre no chão: corre para a frente e pega quem está na linha. */
export const RIFT = { damage: 60, speed: 26, life: 0.3, half: 0.95 } as const;
/**
 * O pesado, segurado. O golpe para no fim do armar (`WIND`, no tempo de cada um) e enche por `full` segundos; solto, ou depois
 * de `most`, desce com até `bonus` a mais de dano e `reach` metros a mais. Cheio, racha o chão. Um toque curto não espera nada.
 */
export const CHARGE = { full: 0.75, most: 1.8, bonus: 1, reach: 0.5, turn: 7 } as const;
const WIND: Readonly<Record<number, number>> = { 3: 0.12, 4: 0.03, 5: 0.08 };
/** Quanto da carga já encheu, de 0 a 1. */
export const charged = (act: { charge?: number }): number => clamp((act.charge ?? 0) / CHARGE.full, 0, 1);
/** Golpe que sai colado numa investida: luar na lâmina. */
export const MOONLIT = { within: 0.3, bonus: 1.5 } as const;
export const SPELLS = {
  crescente: { cost: 12, rest: 0.7, cast: 0.13, end: 0.3, damage: 50, speed: 16, life: 0.72, half: 1.15 },
  constelacao: { cost: 30, rest: 3.6, cast: 0.13, end: 0.32, damage: 70, reach: 8, most: 6, fuse: 0.85 },
  /** Um sol negro que puxa todos para o meio por `hold` segundos, ferindo a cada `tick`, e então estoura. */
  eclipse: { cost: 40, rest: 7, cast: 0.17, end: 0.36, radius: 4.6, hold: 1.2, pull: 5.4, tick: 0.24, nip: 11, damage: 115 },
  /** A lanterna acende a lâmina por `time` segundos: alcança `reach` metros a mais, fere `power` vezes, e a crescente sai em leque. */
  encanto: { cost: 25, rest: 10, cast: 0.16, end: 0.34, time: 7, reach: 0.55, power: 1.35 },
  lua: { cost: 100, rest: 1, cast: 0.36, end: 0.72, damage: 400, radius: 3.7, fall: 1.15 },
} as const;
export type Spell = keyof typeof SPELLS;
const rested = () => Object.fromEntries(Object.keys(SPELLS).map((s) => [s, 0])) as Record<Spell, number>;

// ------------------------------------------------------------------------------------------------- números dos inimigos

export type { FoeKind } from './place';
/** Até onde o canto alcança. */
const CHOIR = 10;
/** Quanto cada família quer de espaço para o comprido do corpo, ao lado de outra igual. */
const LONG: Readonly<Record<string, number>> = { lobo: 0.75, cervo: 0.95, urso: 0.7, arvore: 0.9, javali: 0.7, maquina: 0.6 };
export { blowOf, BOND, DRAGON_BLOWS, FOES, isBeast, isSinger, isWolf, SNARE, SONG, tallOf } from './foes';
/**
 * A caçada: de que distância rodam, de que distância sai o bote, até onde ele voa, por quanto tempo fogem depois de morder, e quanto esperam pelas
 * costas dele antes de vir de frente mesmo. Cada um tem o seu lado; nenhum fica na frente por gosto.
 */
export const PACK = { ring: 4.2, spread: 0.55, spring: 3.3, leap: 2.3, flee: 0.7, wait: 2.6, blind: 1.05, places: [2.5, -2.5, 1.6, -1.6, 3.1] } as const;
/**
 * O lugar de caça: de onde os grupos aparecem e somem, de que distância notam o herói, até onde o seguem longe do posto, e quantos espólios de lá
 * ficam no chão. Limpar um grupo devolve `heal` da vida, como limpar uma onda na arena. Quando um nota, ou apanha, o grupo inteiro vem.
 */
export const ROUND = { show: 32, hide: 44, sight: 5.6, leash: 17, drops: 18, heal: 0.25 } as const;
/** As ondas da arena da lua. */
export const WAVES = MOON.waves;
/** Quantos atacam ao mesmo tempo, por onda. Os outros rodeiam. */
const BOLD = [3, 4, 5] as const;
/** A astúcia deles com as nove skills: o lugar de cada um em volta do herói, quanto demoram a notar um golpe carregado e quantos a mais vêm, e de que distância o lanceiro recua. */
const CUNNING = { places: [0.3, 2.1, -2.1, 2.9, -1.4, 1.4], notice: 0.35, rush: 2, space: 1.9 } as const;
const RISE = 0.9, HURT = 0.42, FALL = 1.5, /** Quanto tempo fica tonto quem correu de cabeça contra uma árvore. */ CRASH = 1.9;
/** Quanto falta para o golpe de quem revida, e por quanto tempo nada o interrompe. */
/**
 * Fora da arena da lua, de vez em quando ele segura a arma no alto antes de bater, e quem esquiva de memória esquiva cedo. Ele para com o braço já
 * erguido, e sempre antes da hora de aparar: o sinal dela nunca acende à toa. Solto o golpe, ele salta até `leap` metros a mais atrás de quem fugiu.
 */
export const FEINT = { chance: 0.3, most: 0.6, least: 0.24, more: 0.34, leap: 2.6 } as const;
export const feintAt = (from: number): number => Math.min(from * 0.66, from - PARRY.window - 0.02);
const REACT = { windup: 0.34, hard: 0.9 } as const;

export type BossMove = 'varrida' | 'reves' | 'talho' | 'salto' | 'gelo';
export const BOSS = {
  radius: 1.45, speed: 3, turn: 2.9,
  varrida: { from: 0.84, to: 1.02, end: 1.7, reach: 5.2, arc: 2.1, damage: 26 },
  reves: { from: 0.46, to: 0.65, end: 1.35, reach: 5.2, arc: 2.1, damage: 24 },
  talho: { from: 1.02, to: 1.18, end: 2.2, reach: 5.2, arc: 0.22, damage: 32 },
  /** Cai com o machado `ahead` metros à frente; `radius` é o que o impacto pega. */
  salto: { leave: 0.66, from: 1.32, to: 1.42, end: 2.4, ahead: 4.2, radius: 3.1, damage: 34, far: 9 },
  gelo: { from: 0.45, to: 1.5, end: 1.9, damage: 18 },
  /** Linha de estacas do talho e círculos da chuva de gelo. */
  line: { start: 4, length: 7.5, speed: 17, half: 0.95, damage: 22 },
  rain: { count: 7, radius: 1.35, gap: 0.22, fuse: 0.95 },
  /** Dano acumulado que a põe de joelhos, e por quanto tempo; nesse tempo ela leva `open` vezes o dano. */
  poise: 1100, kneel: 2.6, open: 1.3,
  /** Com menos que esta fração de vida ela acelera e chama o gelo. */
  rage: 0.5,
} as const;

// -------------------------------------------------------------------------------------------------------------- estado

export type HeroAct =
  | { kind: 'golpe'; index: number; t: number; hit: Set<object>; moonlit: boolean; /** Segundos de carga. */ charge?: number; /** O botão ainda está apertado desde o começo. */ held?: boolean; /** Contra-ataque: quantos metros ele salta até o alvo. */ lunge?: number }
  | { kind: 'investida'; t: number; x: number; z: number; /** Quem o corte da investida já pegou; sem corte, nulo. */ rip: Set<object> | null; evaded: boolean }
  | { kind: 'magia'; spell: Spell; t: number; cast: boolean }
  /** Um comando. `n` conta os cortes que já saíram; `out`, no redemoinho, é quando ele estourou; `x` e `z`, no eco, para onde ele recua. */
  | { kind: 'arte'; art: Art; t: number; hit: Set<object>; n: number; x: number; z: number; charge: number; held: boolean; out: number }
  /** Uma das nove skills. `run` é o tempo da corrida do encalço; `x` e `z`, para onde ele anda; `target`, quem ele persegue. */
  | { kind: 'skill'; move: Move; t: number; n: number; hit: Set<object>; run: number; x: number; z: number; target: Foe | Boss | null }
  /** Uma das skills do Ashband. */
  | AshAct
  /** Segurando a guarda. */
  | { kind: 'guarda'; t: number }
  | { kind: 'aparo'; t: number; window: number; /** Já pegou um golpe: pode emendar o que quiser. */ done: boolean }
  | { kind: 'arremesso'; t: number; gone: boolean }
  | { kind: 'coleta'; t: number; done: boolean }
  | { kind: 'descanso'; t: number; from: Spot; at: Spot & { heading: number } }
  | { kind: 'ferido'; t: number }
  /** Investiu para o vazio e está caindo. */
  | { kind: 'despenca'; t: number }
  | { kind: 'caido'; t: number };
export interface Hero extends Spot { x: number; z: number; heading: number; speed: number; life: number; moon: number; act: HeroAct | null; /** Ninguém o acerta por mais este tempo. */ safe: number; /** Por mais quanto tempo o frio prende o passo dele, e a brasa queima. */ chill: number; /** E por quanto tempo a raiz o segura. */ snare: number; /** Por quanto tempo o chute ainda lhe deixa a mão firme: mais crítico em tudo. */ keen: number; burn: number; /** Quanto falta para poder beber outro frasco. */ flask: number; dash: number; rest: Record<Spell, number>; /** Quanto falta para cada comando voltar. */ arts: Record<Art, number>; /** E cada uma das nove skills. */ moves: Record<Move, number>; /** Por quanto tempo a lâmina ainda fica acesa. */ lit: number; /** Para onde a mira aponta, em radianos; `null` sem mira. */ look: number | null; /** Quem ele acabou de aparar, e por quanto tempo ainda dá para revidar. */ opening: { target: Foe | Boss; left: number } | null }
export interface Foe extends Spot { /** Por quanto tempo a cinza em que pisou ainda o deixa sem defesa. */ ashen?: number; /** O golem perdeu a porta. */ bare?: boolean; id: number; kind: FoeKind; x: number; z: number; heading: number; speed: number; life: number; /** A vida inteira dele. */ most: number; /** Qual dos golpes dele está saindo (veja `blowOf`), e onde cai o que cai no chão. */ blow: number; /** Vive na água, e está fora dela. */ dry?: boolean; spot: Spot | null; state: 'nasce' | 'vigia' | 'avisa' | 'retorna' | 'anda' | 'golpe' | 'ferido' | 'ar' | 'derrubado' | 'aparado' | 'rendido' | 'morto'; /** Está ali, mas não luta: ninguém o fere, e ele não fere ninguém. `chore` é aonde ele vai trabalhar, `mime` há quanto tempo dá um golpe à toa, e `gone` há quanto tempo está indo embora. */ truce?: boolean; chore?: Spot | null; mime?: number; gone?: number; /** Um herdeiro: o último ato do herói que ele viu, as skills de que lembra, os cortes seguidos, a skill que vai devolver, por quanto tempo a guarda segura tudo, quantas vezes já buscou força, e a fogueira para onde vai. */ seen?: unknown; notes?: string[]; cuts?: number; echo?: string | null; brace?: number; dips?: number; hearth?: Fire | null; scald?: number; /** Subiu na preamar, ou caiu na vazante, há pouco: por mais este tempo, sobe menos e levanta antes. */ weary: number; /** Quanto ele fica no chão, caído. */ down: number; /** Por mais quanto tempo ele está de pés firmes, e quantas vezes a guarda já se abriu: só conta em quem é grande. */ firm: number; breaks: number; /** O posto de quem é de um lugar de caça. */ post?: Post; /** O golpe que ninguém apara já começou: daqui em diante nada o fere nem o para. */ doom?: boolean; /** Um mestre de arma: o que ainda falta da sequência, até quando não sai da frente de nada, se já passou da metade da vida, e por quanto tempo a corrente ainda puxa. */ chain?: readonly number[]; slip?: number; late?: boolean; drag?: number; t: number; rest: number; struck: boolean; push: { x: number; z: number }; side: number; /** Altura e velocidade, no ar. */ y: number; vy: number; /** Foi cravado: ao cair, fere em volta. */ slam: boolean; /** Segundos que a marca da lua ainda dura. */ mark: number; /** Cortes seguidos que levou, e por quanto tempo nada o interrompe. */ fed: number; hard: number; /** Quanto ele ainda segura a arma no alto antes de bater, e quantos metros a mais salta depois disso. */ feint: number; leap: number; /** Quanto da postura já se foi, e há quanto tempo ninguém bate nela. */ posture: number; calm: number; /** Segundos em que a marca da caçada ainda o enfraquece. */ hunt: number; /** Quanto a queda dele é lenta: 1 é a de sempre. */ drift: number; /** Por quanto tempo ele fica de guarda aberta. */ open: number; /** A árvore: o druida que a fortalece agora, ou zero. */ bond: number; /** Por quanto tempo o canto ainda o fortalece; no druida, quanto falta para cantar de novo. */ sung: number; /** Quanto aguenta ainda cada cristal do corpo dele; zero, partiu. */ gems: number[] }
export interface Post extends Spot { readonly pack: string; readonly round: Round; /** Para onde ele olha enquanto espera. */ readonly look: number }
/** Ainda não está na briga: espera no posto, volta para ele, ou acabou de se levantar nele. */
export const calm = (f: Foe): boolean => !!f.truce || f.state === 'rendido' || f.state === 'vigia' || f.state === 'avisa' || f.state === 'retorna' || (f.state === 'nasce' && !!f.post);
/** Um corte que passou neste instante: de onde, para onde, até que distância e com que abertura. Serve ao que se ceifa e não é inimigo. */
export interface Sweep { readonly x: number; readonly z: number; readonly heading: number; readonly reach: number; readonly arc: number }
export interface Boss extends Spot { ashen?: number; guard: Guardian; x: number; z: number; heading: number; speed: number; life: number; phase: 1 | 2; state: 'desce' | 'anda' | 'aparada' | 'joelhos' | 'vencida' | BossMove; t: number; rest: number; struck: boolean; hurt: number; /** Segundos que a marca da lua ainda dura. */ mark: number; /** Segundos da marca da caçada, e há quanto tempo ninguém bate nela. */ hunt: number; calm: number; /** Altura do salto. */ y: number; jump: { from: Spot; to: Spot } | null; rains: number; rainRest: number }
/** O que corre em linha: a crescente, no ar, e a fenda do cometa, no chão. */
export interface Crescent extends Spot { id: number; kind: 'crescente' | 'fenda'; x: number; z: number; heading: number; t: number; hit: Set<object>; /** Já saiu de um eclipse: outro não a prende. */ free?: boolean }
/** O tiro da marca da caçada. */
export interface Bolt extends Spot { id: number; x: number; z: number; heading: number; t: number; target: Foe | Boss | null }
/** Que golpes valem: as nove skills, ou os de antes delas, guardados inteiros (veja `docs/rpg.md`). */
export type Kit = 'nove' | 'antigo';
/** O que ele tem na mão. */
export type Weapon = 'foice' | 'anel';
export interface Stars { id: number; t: number; marks: readonly { target: Foe | Boss; dx: number; dz: number; up: number }[] }
export interface Moon extends Spot { id: number; t: number; /** Cai sobre um eclipse. */ total?: boolean }
/** Um eclipse aberto; quantas crescentes ele engoliu, e se a foice gira dentro dele. */
export interface Well extends Spot { id: number; t: number; fed: number; saw: boolean }
/** A foice no ar. Depois de `HURL.out` ela vem para a mão, esteja ele onde estiver. */
export interface Thrown { id: number; x: number; z: number; heading: number; t: number; from: Spot; to: Spot; hit: Set<object>; back: boolean }
/** Uma flecha ou uma faca no ar. Apara-se como um golpe, e quem a soltou é que fica de guarda aberta. */
/** Uma fogueira da luta com o Abel. */
export interface Fire extends Spot { lit: boolean }
/** Onde um herdeiro fica, para que lado olha, se está lá, e as fogueiras em volta dele. */
export interface HeirPost { readonly kind: HeirKind; readonly at: Spot; readonly look: number; readonly here: () => boolean; readonly fires?: readonly Spot[] }
/** O herdeiro que está à vista: esperando, lutando ou vencido. `tide` é a água, de 0 a 1; `ebb`, por quanto tempo ela recua; `harm`, quanto o golpe dele pesa no nível do herói. */
export interface Heir { readonly post: HeirPost; readonly foe: Foe; mode: 'espera' | 'luta' | 'rendido'; tide: number; ebb: number; harm: number; readonly fires: Fire[] }
export interface Dart extends Spot { /** Parado no ar: por mais quanto tempo. */ wait?: number; id: number; by: Foe; x: number; z: number; heading: number; fast: number; left: number; damage: number; struck: boolean }
/** Perigo no chão: avisa por `fuse` segundos e fere uma vez. */
/** Quanto a porta cobre, para cada lado da frente dele. */
export const DOOR = { arc: 1.25 } as const;
/** A que distância de um fio ainda se é pego, e por quanto tempo a figura some depois de fechar. */
export const SIGN = { wide: 0.62, fade: 0.45, /** Quantas ficam abertas ao mesmo tempo, e com que frequência quem pode abrir uma a abre. */ most: 2, often: 0.45 } as const;
/** Uma constelação no chão: qual, onde, de que meia largura, há quanto tempo, e quando fecha. */
export interface SignMark extends Spot { id: number; sign: Sign | 'serpentario'; size: number; t: number; fuse: number; damage: number; done: boolean; by: Foe }
/** Na tela, a direita é `x - z`, e para quem olha é `x + z`. */
export const starsOf = ({ sign, x, z, size }: Pick<SignMark, 'sign' | 'x' | 'z' | 'size'>): Spot[] => STARS[sign].at.map(([u, v]) => ({ x: x + (u + v) * size * Math.SQRT1_2, z: z + (v - u) * size * Math.SQRT1_2 }));
export const lineAway = (p: Spot, a: Spot, b: Spot): number => { const dx = b.x - a.x, dz = b.z - a.z, k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k); };
export interface Hazard extends Spot { id: number; kind: 'estaca' | 'chuva'; element: Element; radius: number; t: number; fuse: number; damage: number; done: boolean }

/** As magias que se encontram. */
export type Union = 'estouro' | 'conjuncao' | 'mare' | 'serra' | 'total';
export type GameEvent =
  | AshEvent
  | { type: 'carregado' } | { type: 'uniao'; union: Union; x: number; z: number } | { type: 'sobe'; foe: Foe } | { type: 'baque'; x: number; z: number } | { type: 'revida'; foe: Foe } | { type: 'fervor'; level: number }
  | { type: 'guarda' } | { type: 'aparou'; x: number; z: number; heading: number; target: Foe | Boss } | { type: 'contra'; from: Spot; to: Spot; heading: number; target: Foe | Boss }
  | { type: 'golpe'; index: number; moonlit: boolean } | { type: 'investida'; from: Spot; to: Spot } | { type: 'rasgo'; x: number; z: number; heading: number } | { type: 'esquiva' } | { type: 'magia'; spell: Spell }
  | { type: 'eclipse'; well: Well } | { type: 'colapso'; well: Well } | { type: 'encanto' } | { type: 'apaga' } | { type: 'arremesso'; thrown: Thrown } | { type: 'volta' } | { type: 'fenda'; x: number; z: number; heading: number }
  | { type: 'gelou' } | { type: 'pegou' } | { type: 'ardeu'; damage: number } | { type: 'encharcou' } | { type: 'marulhou' }
  /** Um bicho avisa que é melhor recuar; e outro bateu de cabeça no que havia no caminho. */
  | { type: 'desafio'; foe: Foe } | { type: 'largou'; foe: Foe } | { type: 'rendeu'; foe: Foe } | { type: 'leu'; foe: Foe; move: string } | { type: 'devolve'; foe: Foe; move: string } | { type: 'barrou'; foe: Foe } | { type: 'encheu'; foe: Foe; tide: number } | { type: 'aqueceu'; foe: Foe } | { type: 'roubou'; foe: Foe } | { type: 'fogueira'; x: number; z: number; lit: boolean }
  | { type: 'porteira'; foe: Foe; heading: number } | { type: 'semporta'; foe: Foe } | { type: 'fechou'; sign: SignMark; hit: boolean }
  | { type: 'dardo'; foe: Foe } | { type: 'fisgou'; foe: Foe } | { type: 'desvio'; foe: Foe } | { type: 'metade'; foe: Foe }
  /** O golpe final do cientista: a mira travada no herói, a cada pulso, com o que falta; e a hora em que ele acerta. */
  | { type: 'mira'; foe: Foe; left: number } | { type: 'selou'; foe: Foe }
  | { type: 'avisa'; foe: Foe } | { type: 'trombou'; foe: Foe }
  /** O chute acertou e a mão dele ficou firme. */
  | { type: 'afiou' }
  /** As raízes saem do chão, e o prenderam; o druida cantou; e, morto ele, a árvore murchou. */
  | { type: 'raizes'; x: number; z: number; radius: number; /** Quem as chamou é da água: o que sai do chão é ela. */ water: boolean } | { type: 'enraizou'; water: boolean } | { type: 'cantou'; foe: Foe; radius: number } | { type: 'murchou'; foe: Foe }
  /** Um cristal do corpo dele se partiu: qual, onde, e quantos sobram. E o sopro, um instante dele. */
  | { type: 'cristal'; foe: Foe; gem: number; left: number; x: number; y: number; z: number } | { type: 'sopro'; foe: Foe }
  /** Quem vive na bacia ficou sem água, e sobe na pedra; e a água voltou. */
  | { type: 'encalhou'; foe: Foe } | { type: 'mergulhou'; foe: Foe }
  /** O golpe caiu na água em volta dele, e não nele. */
  | { type: 'abafou'; foe: Foe }
  /** O chão rachou, caiu; e a arma de quem errou ficou presa nele. */
  /** Um dos grandes se levantou da guarda aberta de pés firmes: por um tempo nada a quebra de novo. */
  | { type: 'firmou'; foe: Foe }
  | { type: 'racha'; x: number; z: number } | { type: 'desaba'; x: number; z: number } | { type: 'prendeu'; foe: Foe }
  /** A corrida Lúmen acendeu. */
  | { type: 'lumen' }
  /** A vazante levou as pernas dele. */
  | { type: 'derrubou'; foe: Foe }
  | { type: 'bebeu'; /** Foi a lanterna, e não a mão dele. */ alone: boolean; left: number } | { type: 'naoBebeu'; why: 'vazio' | 'tempo' | 'cheia' }
  | { type: 'limpou'; pack: string; /** Quanto levou, do primeiro golpe ao último. */ time: number; /** Em quanto tempo voltam. */ back: number }
  | { type: 'bote'; foe: Foe }
  /** Uma poção devolveu vida. */
  | { type: 'curou'; life: number }
  | { type: 'acerto'; x: number; z: number; y: number; heading: number; damage: number; heavy: boolean; magic: boolean; /** Golpe crítico; pelas costas. */ crit: boolean; back: boolean; target: Foe | Boss }
  | { type: 'caiu'; drop: Drop } | { type: 'colhe'; drops: readonly Drop[] } | { type: 'coleta'; drops: readonly Drop[] } | { type: 'senta' } | { type: 'levanta' } | { type: 'conversa'; id: string } | { type: 'porta'; to: Door['to'] }
  | { type: 'morte'; foe: Foe } | { type: 'nasce'; foe: Foe } | { type: 'ferido'; damage: number; heading: number } | { type: 'queda' } | { type: 'despenca' } | { type: 'volta' }
  /** Uma skill começou; o golpe dela saiu (`n` diz qual); a postura de alguém quebrou; ele segurou um golpe na guarda; o chute cortou um golpe no meio. */
  | { type: 'skill'; move: Move; x: number; z: number; heading: number } | { type: 'solta'; move: Move; n: number; x: number; z: number; heading: number } | { type: 'quebrou'; target: Foe | Boss } | { type: 'segurou'; heading: number } | { type: 'interrompeu'; foe: Foe } | { type: 'cacado'; target: Foe | Boss } | { type: 'tiro'; bolt: Bolt } | { type: 'falta'; move: Move; why: 'tempo' | 'lua' }
  /** Um comando começou; a crescente em pé saiu, com `long` metros; o redemoinho estourou; o vulto ficou, e depois cortou; o fio da noite caiu. */
  | { type: 'arte'; art: Art } | { type: 'arrebenta'; x: number; z: number; heading: number; long: number; load: number } | { type: 'redemoinho'; x: number; z: number } | { type: 'eco'; echo: Echo } | { type: 'eco-corta'; echo: Echo } | { type: 'noite'; x: number; z: number; heading: number }
  | { type: 'crescente'; shot: Crescent } | { type: 'constelacao'; stars: Stars } | { type: 'estouro'; stars: Stars } | { type: 'lua'; moon: Moon } | { type: 'impacto-lua'; moon: Moon }
  | { type: 'perigo'; hazard: Hazard } | { type: 'gelo'; hazard: Hazard } | { type: 'aviso'; move: BossMove; x: number; z: number; heading: number; time: number }
  /** Ela saiu do chão: o ponto da queda já está decidido. */
  | { type: 'alvo'; x: number; z: number; radius: number; time: number }
  /** Um obscuro sumiu de um lugar e apareceu em outro; abriu um buraco de escuro; e um poste se apagou, ou a lanterna o reacendeu. */
  | { type: 'falha'; foe: Foe; from: Spot; to: Spot } | { type: 'buraco'; x: number; z: number; radius: number; time: number } | { type: 'poste'; lamp: number; on: boolean; x: number; z: number }
  | { type: 'pancada'; x: number; z: number; radius: number; /** Quem bateu é obscuro. */ dark?: boolean } | { type: 'portao'; closed: boolean } | { type: 'dominio'; field: string; x: number; z: number } | { type: 'onda'; index: number } | { type: 'chefe' } | { type: 'pouso'; x: number; z: number } | { type: 'furia' } | { type: 'passagem'; x: number; z: number } | { type: 'travessia' } | { type: 'joelhos' } | { type: 'vitoria' };

/** Uma vez por passo. As ações são verdadeiras só no passo em que a tecla desce. */
/** O vulto que o eco deixa: corta em volta quando `t` chega em `ARTS.eco.fuse`. */
export interface Echo extends Spot { heading: number; t: number }
export interface Orders { x: number; z: number; attack?: boolean; hard?: boolean; dash?: boolean; parry?: boolean; crescente?: boolean; constelacao?: boolean; eclipse?: boolean; encanto?: boolean; lua?: boolean;
  /** O pesado continua apertado. */
  holding?: boolean;
  /** O leve continua apertado. */
  keep?: boolean;
  /** Uma das nove skills. Com o Ashband na mão, sai a dele que fica na mesma tecla. */
  skill?: Move;
  /** A tecla da flecha de cinzas continua apertada: ele mira. */
  aiming?: boolean;
  /** Beber um frasco de luar. */
  drink?: boolean;
  /** Usa o que está numa das teclas rápidas. */
  use?: 0 | 1;
  /** A tecla de correr continua apertada. */
  run?: boolean;
  /** O botão de aparar continua apertado: guarda. */
  guard?: boolean;
  /** Falar com quem está perto, num lugar de descanso. */
  talk?: boolean;
  /** Colher com a lanterna o que está no chão. */
  gather?: boolean;
  /** Onde a mira está, em metros a partir dele. Sem ela, o golpe vai para onde ele anda, puxado para o inimigo mais perto. */
  look?: Spot }
export type Stage = 'caminho' | 'emboscada' | 'entrada' | 'onda' | 'pausa' | 'descida' | 'chefe' | 'passagem' | 'travessia' | 'vencido' | 'refugio' | 'vitoria' | 'derrota' | 'selado';

/** Descansar num pouso: a que distância dá para sentar, quanto leva, e o que volta por segundo, em parte da vida e em lua. */
/** Cair de uma ilha: quanto dura, em segundos, e o que custa de vida. Nunca mata. */
export const PLUNGE = { time: 0.75, hurt: 12, /** Na luta com um chefe, a parte da vida que uma queda leva. */ fight: 0.16 } as const;
export const REST = { near: 2, settle: 0.7, heal: 0.3, moon: 16 } as const;

/** O que um caído deixou no chão. Fica lá até a lanterna o colher. */
export interface Drop extends Spot { id: number; coins: number; sparks: number; loot: Loot | null; count: number; t: number; /** Caiu num lugar de caça. */ round?: boolean; /** Um amuleto, sozinho: não some com o tempo. */ charm?: CharmId }
/** Colher: a lanterna puxa tudo que estiver a menos de `reach` metros. O puxão sai em `cast`; até lá, um golpe levado o desfaz. */
export const GATHER = { reach: 6, cast: 0.34, end: 0.56 } as const;

/** Quanto tempo um toque de tecla espera a vez dele. */
const PATIENCE = 0.26;
/** Uma skill pedida antes da hora espera mais: quem emenda a volta aperta a próxima enquanto a de agora ainda gira. */
const QUEUE = 0.5;
/** Pausa do mundo num acerto: é o peso do golpe. */
const STOP = { light: 0.045, heavy: 0.1 } as const;

/** Por quantos segundos este inimigo fica de pés firmes ao se levantar; zero em quem não é grande. */
const steadfast = (kind: FoeKind): number => { const { chief, tough, tall } = FOES[kind]; return chief ? FIRM.chief : tough && tall >= 4 ? FIRM.big : 0; };

/** A que altura vai quem salta, no meio do salto: só para quem desenha, porque as regras já o levam pelo chão. */
export function aloft(f: Foe): number {
  if (f.state !== 'golpe') return 0;
  const b = blowOf(f), from = b.from * 0.62;
  return b.leap && f.t > from && f.t < b.from ? 3.6 * Math.sin((Math.PI * (f.t - from)) / (b.from - from)) : 0;
}

export class Fight {
  hero: Hero;
  foes: Foe[] = [];
  boss: Boss | null = null;
  shots: Crescent[] = [];
  stars: Stars[] = [];
  moons: Moon[] = [];
  wells: Well[] = [];
  thrown: Thrown | null = null;
  hazards: Hazard[] = [];
  /** O que os mestres de arma soltaram no ar. */
  darts: Dart[] = [];
  stage: Stage = 'caminho';
  wave = -1;
  closed = false;
  /** As arenas desta terra que já se calaram. Quem as guarda é a jornada. */
  readonly won = new Set<string>();
  /** Quanto o chão levou o herói neste passo: ele foi junto, sem andar. */
  ridden: Spot = { x: 0, z: 0 };
  /** A passagem deste lugar. Numa terra aberta ela fica lá, e a vida em volta segue: os bichos voltam, os grupos esperam. `nova` é até a primeira briga depois dela. */
  passage: 'fechada' | 'nova' | 'aberta' = 'fechada';
  /** Andando solto: nada o prende numa arena, e quem espera pelo caminho pode acordar. */
  get roaming(): boolean { return this.stage === 'caminho' || (this.stage === 'passagem' && !!this.place.land); }
  /** O que aconteceu no último `update`. */
  readonly events: GameEvent[] = [];
  /** Tempo na etapa atual. */
  since = 0;
  private queue: { kind: FoeKind; at: number }[] = [];
  /** O que o chefe já chamou e ainda não apareceu no chão. */
  /** As constelações abertas no chão. */
  signs: SignMark[] = [];
  private omens: { wait: number; spots: () => readonly Spot[]; radius: number; fuse: number; damage: number }[] = [];
  private calls = 0;
  /** O que ele veste e o que aprendeu, já em multiplicadores. Quem joga troca isto ao comprar, vestir ou subir de nível. */
  might: Might = might(freshJourney());
  /** O que está no chão, à espera da lanterna. */
  drops: Drop[] = [];
  private pressed = { attack: 9, hard: 9, dash: 9, parry: 9, gather: 9 };
  /** Há quanto tempo cada botão desceu, mesmo que já tenha virado golpe: é o que diz se os dois vieram juntos. */
  private tap = { attack: 9, hard: 9 };
  kit: Kit = 'antigo';
  private get nine(): boolean { return this.kit === 'nove'; }
  weapon: Weapon = 'foice';
  /** As skills do Ashband, e o que elas deixam no mundo. */
  readonly ashes = new Ashes({
    hero: () => this.hero, targets: () => this.target, radius: (t) => radiusOf(t), emit: (e) => void this.events.push(e),
    strike: (t, damage, posture, heading, heavy) => this.deal(t, damage, posture, heading, heavy),
    sweep: (at, heading, reach, arc) => void this.sweeps.push({ x: at.x, z: at.z, heading, reach, arc }),
    seek: (o, reach) => this.seek(o, reach), aim: (o, reach) => this.aim(o, reach), spot: (o, far) => this.spot(o, far),
    pull: (t, to, far) => this.draw(t, to, far), might: () => this.might, pace: () => this.pace,
  });
  private get ringed(): boolean { return this.nine && this.weapon === 'anel'; }
  /** Troca de arma. No meio de uma luta, ou de um golpe, não. */
  wield(weapon: Weapon): boolean {
    if (weapon === this.weapon) return true;
    if (this.fighting || this.hero.act || this.hero.life <= 0) return false;
    this.weapon = weapon;
    this.ashes.clear();
    Object.assign(this.hero, { keen: 0, dash: 0 });
    this.chain = { count: 0, since: 9 };
    return true;
  }
  /** O passo dele agora, em metros por segundo. */
  private get pace(): number { const h = this.hero; return HERO.speed * (this.place.land?.wading?.(h.x, h.z) ? WADE : 1) * (h.chill > 0 ? TOUCH.gelo.walk : 1) * (1 - HEIR.tide.slow * (this.heir?.tide ?? 0)) * (h.snare > 0 ? SNARE.walk : this.sunk ? HOLE.walk : 1); }
  /** Arrasta um inimigo na direção de um ponto, sem passar dele. Pesado vem menos; quem tem os pés firmes, e quem está caído ou no ar, não vem. */
  private draw(t: Foe | Boss, to: Spot, far: number): void {
    if (!isFoe(t) || steadfast(t.kind) || t.state === 'ar') return;
    const d = distance(t, to), k = Math.min(d - 0.5, far * (FOES[t.kind].tough ? 0.35 : 1));
    if (k <= 0) return;
    const at = this.settle(t, { x: t.x + ((to.x - t.x) / d) * k, z: t.z + ((to.z - t.z) / d) * k }, FOES[t.kind].radius);
    t.x = at.x;
    t.z = at.z;
  }
  /** A skill pedida, e há quanto tempo: espera a vez dela por um instante. */
  private asked: { move: Move | null; t: number } = { move: null, t: 9 };
  /** Os tiros da marca da caçada no ar. */
  bolts: Bolt[] = [];
  /** O golpe de agora interrompe até quem já está batendo. */
  private stern = false;
  /** Os vultos do eco que ainda vão cortar. */
  echoes: Echo[] = [];
  /** O golpe que passou, e há quanto tempo: por um instante o combo ainda continua dele. */
  private combo = { next: START as { readonly light: number; readonly hard: number }, since: 9 };
  private dashed = 9;
  /** Correndo: há quanto tempo nada o empurra para a frente, e quanto o corpo dele já brilha, de 0 a 1. */
  private readonly rush = { on: false, idle: 0 };
  lumen = 0;
  get running(): boolean { return this.rush.on; }
  /** Acertos seguidos, e quanto falta para esfriar. */
  readonly streak = { n: 0, left: 0 };
  /** Quantas investidas já saíram emendadas, e há quanto tempo saiu a última. */
  private chain = { count: 0, since: 9 };
  private frozen = 0;
  /** Há quanto tempo um aparo não pegou nada. */
  private missed = 9;
  /** Quanto falta da câmera lenta de uma esquiva exata. */
  slow = 0;
  private ids = 0;
  ambushed = false;
  /** Os grupos que já acordaram, e o que está de pé agora. Quem foge longe os faz voltar ao lugar. */
  /** Frascos de luar que ele leva, e a partir de que fração de lua a lanterna os bebe sozinha. */
  flasks = 0;
  lantern = { on: false, at: 0.5 };
  readonly woken = new Set<string>();
  /** Relógio de verdade, que não para no impacto: é por ele que os lugares de caça se enchem de novo. */
  private clock = 0;
  /** Quando cada grupo caído volta, e quando a briga com cada um começou. */
  private readonly fallen = new Map<string, number>();
  private readonly begun = new Map<string, number>();
  /** O que a foice cortou neste passo, com ou sem alguém na frente. */
  readonly sweeps: Sweep[] = [];
  /** Buracos de escuro no chão: `t` é quanto falta para se fecharem. */
  readonly holes: { x: number; z: number; r: number; t: number }[] = [];
  /** Os postes de quem os apaga: quais estão acesos, e há quanto tempo o último se apagou. */
  lit: boolean[] = [];
  private snuffed = 0;
  private camp: Camp | null = null;
  /** O último pouso em que ele sentou: é onde acorda se cair numa terra aberta. */
  private hearth: (Spot & { heading: number }) | null = null;
  /** O último chão firme em que ele pisou. */
  private solid: Spot = { x: 0, z: 0 };
  private readonly roll: () => number;
  /** A sorte dos despojos é outra: o que se ganha não muda como a luta anda. */
  private readonly luck: () => number;
  /** Os dados do crítico, à parte: um golpe a mais não muda o que os inimigos fariam. */
  private readonly fate: () => number;
  /** E os dos amuletos: o resto do que cai não muda por causa deles. */
  private readonly charmed: () => number;

  constructor(start: Spot & { heading: number } = MOON.start, seed = 7, public place: Place = MOON) {
    this.roll = dice(seed);
    this.luck = dice(seed ^ 0x5bd1e995);
    this.fate = dice(seed ^ 0x2545f491);
    this.charmed = dice(seed ^ 0x3c6ef372);
    this.hero = { x: start.x, z: start.z, heading: start.heading, speed: 0, life: HERO.life, moon: 40, act: null, chill: 0, burn: 0, snare: 0, keen: 0, flask: 0, safe: 0, dash: 0, rest: rested(), arts: idle(), moves: restedMoves(), lit: 0, look: null, opening: null };
    if (place.safe) this.stage = 'refugio';
  }

  /** Avança `dt` segundos e devolve quanto o mundo andou: num acerto, quase nada por um instante. */
  update(dt: number, orders: Orders): number {
    this.ridden = { x: 0, z: 0 };
    this.events.length = 0;
    this.sweeps.length = 0;
    this.clock += dt;
    this.hero.flask = Math.max(0, this.hero.flask - dt);
    this.sip = Math.max(0, this.sip - dt);
    if (orders.drink) this.drink();
    // Sozinha, a lanterna só bebe em luta: fora dela a chama pode esperar.
    else if (this.nine && this.lantern.on && this.flasks > 0 && this.hero.flask <= 0 && this.hero.life > 0 && this.hero.moon < this.lantern.at * HERO.moon && (this.fighting || this.hero.act?.kind === 'skill' || this.hero.act?.kind === 'cinza')) this.drink(true);
    // As recargas e a maré andam no relógio de quem joga: o tranco dos acertos não as atrasa.
    const back = dt * (this.ebbing ? EBB.slow : 1);
    if (this.nine) { const { moves, life } = this.hero; for (const m of MOVE_NAMES) moves[m] = Math.max(0, moves[m] - back); if (life > 0) this.fill((this.hero.moon < EMBER.low ? EMBER.tide : TIDE) * dt); }
    if (this.frozen > 0) {
      const held = Math.min(this.frozen, dt);
      this.frozen -= held;
      this.remember(held, orders);
      dt -= held * 0.94;
    } else this.remember(dt, orders);
    if (this.slow > 0) {
      const drag = Math.min(this.slow, dt);
      this.slow -= drag;
      dt -= drag * (1 - EVADE.pace);
    }
    this.since += dt;
    if (this.streak.n && (this.streak.left -= dt) <= 0) this.streak.n = 0;
    if (this.boss) {
      const b = this.boss;
      b.mark = Math.max(0, b.mark - dt);
      b.hunt = Math.max(0, b.hunt - dt);
      if (b.ashen) b.ashen = Math.max(0, b.ashen - dt);
      b.calm += dt;
      if (this.nine && b.calm > POSTURE.bossWait) b.hurt = Math.max(0, b.hurt - POSTURE.bossBack * dt);
    }
    this.place.land?.tick?.(dt);
    for (const s of this.place.land?.drops?.() ?? []) this.events.push({ type: 'desaba', x: s.x, z: s.z });
    if (this.nine) this.chase(dt);
    if (this.ringed) this.ashes.update(dt, back);
    this.moveHero(dt, orders);
    this.gloom(dt);
    this.magic(dt);
    this.tie(dt);
    this.vigil(dt);
    this.drill();
    for (const f of this.foes) this.moveFoe(f, dt);
    this.separate();
    this.foes = this.foes.filter((f) => f.state !== 'morto' || f.t < (FOES[f.kind].swims ? 3.5 : FALL));
    if (this.boss) this.moveBoss(this.boss, dt);
    this.volley(dt);
    this.danger(dt);
    this.story(dt);
    return dt;
  }

  /** Esta arena ainda chama quem entra nela? */
  private get calling(): boolean { return this.passage === 'fechada' && !(this.place.field && this.won.has(this.place.field)); }
  /** Numa terra com várias arenas, vale a mais perto. */
  private turf(): void {
    const { fields } = this.place, h = this.hero;
    if (!fields) return;
    let best = this.place, far = Infinity;
    for (const p of fields) { const d = fromCenter(h.x, h.z, p) - p.arena.r; if (d < far) { far = d; best = p; } }
    this.place = best;
  }
  /** Dentro do refúgio de uma terra ninguém luta; saindo dele, a estrada volta a ser estrada. */
  private shelter(): void {
    const { havens } = this.place, rest = this.stage === 'refugio';
    if (!havens || (!rest && this.stage !== 'caminho') || this.fighting) return;
    if (havens.some((h) => distance(this.hero, h) < h.r + (rest ? 0.8 : 0)) !== rest) { this.enter(rest ? 'caminho' : 'refugio'); if (!rest) this.foes = this.foes.filter((f) => !f.post); }
  }

  /** Vai para outro lugar, com vida cheia e do começo do caminho. A lua que ele juntou vai junto. */
  travel(place: Place): void {
    this.ashes.clear();
    this.place = place;
    this.outside = null;
    this.clear();
    this.drops = [];
    const h = this.hero, { x, z, heading } = place.start;
    Object.assign(h, { x, z, heading, speed: 0, life: this.might.life, moon: Math.max(40, h.moon), act: null, chill: 0, burn: 0, snare: 0, keen: 0, flask: 0, safe: 1, dash: 0, rest: rested(), arts: idle(), moves: restedMoves(), lit: 0, look: null, opening: null });
    this.ambushed = false;
    this.woken.clear();
    this.fallen.clear();
    this.begun.clear();
    this.camp = this.hearth = null;
    this.closed = !!place.safe;
    this.passage = 'fechada';
    this.wave = -1;
    this.enter(place.safe ? 'refugio' : 'caminho');
  }

  /** O que ficou do lado de fora enquanto ele está numa sala. */
  private outside: { place: Place; door: Door; foes: Foe[]; drops: Drop[]; ambushed: boolean; closed: boolean; passage: Fight['passage']; wave: number; stage: Stage } | null = null;
  /** Entra numa sala. Lá fora tudo para como estava. */
  visit(room: Place, door: Door): void {
    this.ashes.clear();
    const { place, foes, drops, ambushed, closed, passage, wave, stage } = this;
    this.outside = { place, door, foes, drops, ambushed, closed, passage, wave, stage };
    this.passage = 'fechada';
    this.clear();
    this.drops = [];
    this.place = room;
    this.wave = -1;
    this.camp = null;
    this.closed = !!room.safe;
    Object.assign(this.hero, { ...room.start, speed: 0, act: null, dash: 0, look: null });
    this.enter(room.safe ? 'refugio' : 'caminho');
  }
  /** Sai da sala, e o lugar de fora volta como estava. */
  comeOut(): void {
    this.ashes.clear();
    const out = this.outside;
    if (!out) return;
    const { place, door, foes, drops, ambushed, closed, passage, wave, stage } = out;
    this.clear();
    Object.assign(this, { place, foes, drops, ambushed, closed, passage, wave });
    Object.assign(this.hero, { x: door.x, z: door.z, heading: door.heading, speed: 0, act: null, look: null, safe: 1 });
    this.outside = null;
    this.enter(stage);
  }
  /** A porta ao alcance, se há calma para entrar. */
  get door(): Door | null {
    if (this.fighting || !['caminho', 'passagem', 'refugio'].includes(this.stage)) return null;
    return this.place.doors?.find((d) => distance(d, this.hero) < 1.5) ?? null;
  }

  /** O pouso em que ele acorda se cair. Quem sabe onde ele já sentou é a jornada. */
  wakeAt(at: Spot & { heading: number }): void { this.hearth = { x: at.x, z: at.z, heading: at.heading }; }
  /** Caiu fora de uma arena, numa terra aberta ou numa masmorra: acorda no último pouso, com os grupos vivos de volta ao lugar. */
  revive(): boolean {
    this.ashes.clear();
    const { outside } = this, place = outside?.place ?? this.place;
    if (!place.land || (!outside && this.wave >= 0)) return false;
    if (outside) this.comeOut();
    const { x, z, heading } = this.hearth ?? place.start;
    this.clear();
    if (this.camp) this.woken.delete(this.camp.id);
    this.camp = null;
    this.closed = false;
    Object.assign(this.hero, { x, z, heading, speed: 0, life: this.might.life, moon: 40, act: null, chill: 0, burn: 0, snare: 0, keen: 0, flask: 0, safe: 1, dash: 0, rest: rested(), arts: idle(), moves: restedMoves(), lit: 0, look: null, opening: null });
    this.enter(this.passage === 'fechada' ? 'caminho' : 'passagem');
    return true;
  }
  /** Volta à entrada da arena, com vida cheia, na onda em que caiu. */
  retry(): void {
    const wave = Math.max(0, this.wave), { waves, boss, checkpoint, arena } = this.place, atBoss = boss && this.wave >= waves.length, h = this.hero;
    Object.assign(h, { x: checkpoint.x, z: checkpoint.z, heading: toward(checkpoint, arena), speed: 0, life: this.might.life, moon: 40, act: null, chill: 0, burn: 0, snare: 0, keen: 0, flask: 0, safe: 1, dash: 0, rest: rested(), arts: idle(), moves: restedMoves(), lit: 0, look: null, opening: null });
    this.clear();
    this.closed = true;
    this.wave = Math.min(waves.length, atBoss ? waves.length : wave) - 1;
    this.enter('pausa');
  }

  private clear(): void {
    this.ashes.clear();
    this.foes = [];
    this.boss = null;
    this.shots = [];
    this.stars = [];
    this.moons = [];
    this.wells = [];
    this.echoes = [];
    this.bolts = [];
    this.darts = [];
    this.thrown = null;
    this.hazards = [];
    this.queue = [];
    this.omens = [];
    this.signs = [];
    this.calls = 0;
    this.slow = this.frozen = 0;
  }

  /** Atalho para testes e prévias: põe o herói na arena com tudo limpo até a onda `wave`; depois da última, o chefe. */
  skipTo(wave: number): void { this.wave = wave; this.ambushed = true; this.retry(); }

  get target(): readonly (Foe | Boss)[] { return [...this.foes.filter((f) => f.state !== 'morto' && f.state !== 'nasce' && !f.truce), ...(this.boss && this.boss.state !== 'desce' && this.boss.state !== 'vencida' ? [this.boss] : [])]; }
  /** O chefe solto que está acordado, se há um: é dele a barra grande. */
  get lord(): Foe | undefined { return this.foes.find((f) => FOES[f.kind].chief && f.state !== 'morto' && f.state !== 'nasce' && !calm(f)); }
  get fighting(): boolean { return this.foes.some((f) => f.state !== 'morto' && !calm(f)) || (!!this.boss && this.boss.state !== 'vencida'); }

  /** Com quem dá para falar daqui, num lugar de descanso. */
  get near(): string | null {
    let best: string | null = null, far = 2.3;
    // Um herdeiro parado, à espera ou vencido, é alguém com quem se fala.
    if (this.heir && this.heir.mode !== 'luta' && this.heir.foe.gone === undefined && !this.heir.foe.chore && this.roaming && distance(this.heir.foe, this.hero) < 2.9) return 'herdeiro';
    for (const p of this.stage === 'refugio' || this.roaming ? this.place.folk ?? [] : []) { const d = distance(p, this.hero) - (p.id === 'arvore' ? 1.6 : 0); if (d < far) { far = d; best = p.id; } }
    return best;
  }
  /** O pouso ao alcance, se há calma para sentar. */
  get seat(): (Spot & { heading: number }) | null {
    if (this.fighting || !['caminho', 'passagem', 'refugio'].includes(this.stage)) return null;
    return this.place.rests?.find((r) => distance(r, this.hero) < REST.near) ?? null;
  }
  /** Enche a lua com o que um golpe ou uma queda rende. */
  private gain(moon: number): void { this.hero.moon = Math.min(this.might.tank, this.hero.moon + moon * this.might.moon * (1 + FERVOR.moon * this.fervor)); }
  /** O grau do fervor, de 0 a 3. */
  get fervor(): number { return FERVOR.steps.filter((n) => this.streak.n >= n).length; }
  /** Adianta a volta de todas as magias. */
  private refresh(time: number): void { const { rest, arts } = this.hero; for (const s of Object.keys(rest) as Spell[]) rest[s] = Math.max(0, rest[s] - time); for (const a of ART_NAMES) arts[a] = Math.max(0, arts[a] - time); }
  private fill(moon: number): void { this.hero.moon = Math.min(this.might.tank, this.hero.moon + moon * this.might.moon); }

  // ------------------------------------------------------------------------------------------------------------ herói

  private remember(dt: number, orders: Orders): void {
    this.pressed.attack = orders.attack ? 0 : this.pressed.attack + dt;
    this.pressed.hard = orders.hard ? 0 : this.pressed.hard + dt;
    this.asked.t += dt;
    if (orders.skill && this.nine) { if (this.weapon === 'foice') this.ask(orders.skill); else if (orders.skill !== 'reversa' && this.stage !== 'refugio' && this.hero.life > 0) this.ashes.ask(KEYED[orders.skill]); }
    this.tap.attack = orders.attack ? 0 : this.tap.attack + dt;
    this.tap.hard = orders.hard ? 0 : this.tap.hard + dt;
    this.pressed.dash = orders.dash ? 0 : this.pressed.dash + dt;
    this.pressed.parry = orders.parry ? 0 : this.pressed.parry + dt;
    this.pressed.gather = orders.gather ? 0 : this.pressed.gather + dt;
  }

  /** O ponto da mira, a não mais de `far` metros dele. */
  private spot({ look }: Orders, far: number): Spot | null {
    const h = this.hero, l = look ? Math.hypot(look.x, look.z) : 0;
    return look && l > 0.3 ? { x: h.x + look.x * Math.min(1, far / l), z: h.z + look.z * Math.min(1, far / l) } : null;
  }
  /** Para onde o golpe vai: a direção pedida, puxada para o inimigo mais perto dela. Com a mira, quem manda é ela: só um erro pequeno é corrigido. */
  private aim(orders: Orders, reach: number): number {
    const h = this.hero, wish = h.look ?? (orders.x || orders.z ? Math.atan2(orders.x, orders.z) : h.heading), wide = h.look === null ? 1.7 : 0.3, pull = h.look === null ? 1.6 : 12;
    let best = wish, score = Infinity;
    for (const t of this.target) {
      const angle = toward(h, t), off = Math.abs(wrapAngle(angle - wish)), away = distance(h, t) - radiusOf(t);
      if (away > reach || off > wide) continue;
      if (away + off * pull < score) { score = away + off * pull; best = angle; }
    }
    return best;
  }

  private moveHero(dt: number, orders: Orders): void {
    const h = this.hero, before = { x: h.x, z: h.z };
    h.safe = Math.max(0, h.safe - dt);
    h.chill = Math.max(0, h.chill - dt);
    this.smoulder(dt);
    h.keen = h.life <= 0 ? 0 : Math.max(0, h.keen - dt);
    // A investida rasga a raiz.
    h.snare = h.act?.kind === 'investida' || h.life <= 0 ? 0 : Math.max(0, h.snare - dt);
    h.dash = Math.max(0, h.dash - dt);
    this.dashed += dt;
    this.chain.since += dt;
    this.combo.since += dt;
    this.missed += dt;
    this.refresh(dt);
    if (h.opening && ((h.opening.left -= dt) <= 0 || h.opening.target.life <= 0)) h.opening = null;
    if (h.lit > 0 && (h.lit = Math.max(0, h.lit - dt)) === 0) this.events.push({ type: 'apaga' });
    const at = this.spot(orders, 99);
    h.look = at && toward(h, at);
    if (h.act?.kind === 'caido') { h.act.t += dt; return; }
    const { land } = this.place;
    if (h.act?.kind === 'despenca') {
      if ((h.act.t += dt) < PLUNGE.time) return;
      // O chão de onde ele caiu pode não estar mais lá. E no meio da luta com um chefe a queda custa caro.
      Object.assign(h, { ...(land?.steady?.(this.solid) ?? this.solid), act: null, speed: 0, safe: 1, life: Math.max(1, h.life - Math.max(PLUNGE.hurt, this.lord ? PLUNGE.fight * this.might.life : 0)) });
      this.events.push({ type: 'volta' });
      return;
    }
    if (land?.firm?.(h.x, h.z)) this.solid = { x: h.x, z: h.z };
    // Acabada a investida, quem ficou sem chão cai.
    else if (h.act?.kind !== 'investida' && !Ashes.aloft(h.act) && land?.hollow?.(h.x, h.z)) { const at = land.stand(h, HERO.radius); if (land.hollow(at.x, at.z)) { h.act = { kind: 'despenca', t: 0 }; h.speed = 0; h.safe = PLUNGE.time + 1; this.events.push({ type: 'despenca' }); return; } h.x = at.x; h.z = at.z; }
    if (h.act?.kind === 'descanso') {
      const { act } = h, k = Math.min(1, (act.t += dt) / REST.settle), go = k * k * (3 - 2 * k);
      Object.assign(h, { x: act.from.x + (act.at.x - act.from.x) * go, z: act.from.z + (act.at.z - act.from.z) * go, heading: turnTo(h.heading, act.at.heading, HERO.turn * 0.4 * dt), speed: 0 });
      if (k === 1) { h.life = Math.min(this.might.life, h.life + REST.heal * this.might.life * dt); h.moon = Math.min(this.might.tank, h.moon + REST.moon * dt); }
      const stir = orders.x || orders.z || orders.attack || orders.hard || orders.dash || orders.parry || (orders.talk && act.t > 0.4);
      if ((stir && act.t > 0.25) || this.fighting) { h.act = null; this.pressed.attack = this.pressed.hard = this.pressed.dash = this.pressed.parry = 9; this.events.push({ type: 'levanta' }); }
      return;
    }
    this.choose(orders);
    const act = h.act;
    let dx = 0, dz = 0;
    const ride = act?.kind === 'investida' ? null : land?.carry?.(h.x, h.z);
    if (ride) { this.ridden = ride; h.x += ride.x; h.z += ride.z; before.x += ride.x; before.z += ride.z; }
    const { rush } = this, moves = orders.x || orders.z;
    rush.idle = moves ? 0 : rush.idle + dt;
    if ((act && act.kind !== 'investida') || rush.idle > LUMEN.pause || h.life <= 0) rush.on = false;
    else if (!rush.on && !act && moves && orders.run && !this.fighting) { rush.on = true; this.events.push({ type: 'lumen' }); }
    this.lumen = clamp(this.lumen + (rush.on ? dt : -dt) / LUMEN.glow, 0, 1);
    if (!act) {
      const wants = moves, wet = this.place.land?.wading?.(h.x, h.z), goal = wants ? (rush.on ? LUMEN.speed * (wet ? LUMEN.wade : 1) : HERO.speed * (wet ? WADE : 1)) * (h.chill > 0 ? TOUCH.gelo.walk : 1) * (1 - HEIR.tide.slow * (this.heir?.tide ?? 0)) * (h.snare > 0 ? SNARE.walk : this.sunk ? HOLE.walk : 1) : 0;
      // Parado, ele fica como o jogador o deixou. A mira só vira o corpo na hora do golpe.
      if (wants) h.heading = turnTo(h.heading, Math.atan2(orders.x, orders.z), HERO.turn * dt);
      h.speed = goal > h.speed ? Math.min(goal, h.speed + (h.speed >= HERO.speed ? LUMEN.gain : HERO.gain) * dt) : Math.max(goal, h.speed - HERO.gain * 1.3 * dt);
      dx = Math.sin(h.heading) * h.speed * dt;
      dz = Math.cos(h.heading) * h.speed * dt;
    } else {
      h.speed = 0;
      const was = act.t;
      // Quem aprendeu a caça enche mais depressa: o relógio dela corre, e a pose e a luz vão junto.
      act.t += act.kind === 'golpe' ? dt * HASTE * (1 + FERVOR.haste * this.fervor) : act.kind === 'skill' && act.move === 'caca' && act.t < MOVES.caca.wind ? dt * (1 + this.might.brisk) : dt;
      // Magia e investida não quebram a sequência: ela espera por elas.
      if (act.kind !== 'golpe') this.combo.since = Math.min(this.combo.since, act.kind === 'magia' || act.kind === 'investida' || act.kind === 'arte' || act.kind === 'skill' || act.kind === 'cinza' || act.kind === 'guarda' ? 0 : 9);
      if (act.kind === 'golpe' && act.held) act.t = this.wind(act, dt, orders);
      if (act.kind === 'investida') {
        // Sai rápido e chega freando: a distância segue uma curva, e não depende do quadro.
        const { time, distance: far } = this.stride, part = (t: number) => 1 - (1 - Math.min(1, t / time)) ** 1.7, go = (part(act.t) - part(was)) * far;
        dx = act.x * go;
        dz = act.z * go;
        if (!this.nine && !act.rip && this.pressed.attack < PATIENCE) { act.rip = new Set(); this.pressed.attack = 9; this.events.push({ type: 'rasgo', x: h.x, z: h.z, heading: Math.atan2(act.x, act.z) }); }
        if (act.rip) this.rip(act.rip, h, { x: h.x + dx, z: h.z + dz });
        // Do corte da investida sai direto o giro.
        if (act.t >= time) { if (act.rip && this.combo.next === START) this.combo = { next: CHAIN[CUT.corte], since: 0 }; h.act = null; h.speed = HERO.speed * (orders.x || orders.z ? 1 : 0.4); this.dashed = 0; }
      } else if (act.kind === 'golpe') {
        const s = SLASHES[act.index]!, a = s.from - 0.09, z = lastCut(s), go = (clamp((act.t - a) / (z - a), 0, 1) - clamp((was - a) / (z - a), 0, 1)) * (act.lunge ?? s.step);
        // Não atravessa quem está na frente.
        const free = this.target.every((t) => distance(h, t) > radiusOf(t) + HERO.radius + 0.35 || Math.abs(wrapAngle(toward(h, t) - h.heading)) > 1.2);
        if (free) { dx = Math.sin(h.heading) * go; dz = Math.cos(h.heading) * go; }
        // Com o anel não há foice para sustentar: ele anda enquanto bate.
        if (this.ringed && (orders.x || orders.z)) { const v = this.pace * JAB * dt; dx += orders.x * v; dz += orders.z * v; this.ashes.stroll = true; }
        // Fere em todo o trecho entre um passo e outro: com o jogo lento, a janela curta não pode ser pulada.
        if (s.again && was < s.again && act.t >= s.again) act.hit.clear();
        if (bites(s, was, act.t)) this.cut(act, s);
        // O cometa sempre racha o chão; cheio, abre três fendas. Os outros, só cheios.
        if (was < s.to && act.t >= s.to) { const full = charged(act) === 1; for (const off of act.index === COMET && full ? [0, -0.5, 0.5] : act.index === COMET || full ? [0] : []) this.crack(off); }
        // Com a lâmina acesa, a finalização solta uma crescente sem gastar lua.
        if (was < s.to && act.t >= s.to && h.lit > 0 && FINISH.has(act.index)) this.loose(h.heading, h, 0.9);
        if (act.t >= s.end) { h.act = null; this.combo = { next: CHAIN[act.index]!, since: 0 }; }
      } else if (act.kind === 'arte') {
        const go = this.perform(act, was, dt, orders);
        dx = go.x;
        dz = go.z;
      } else if (act.kind === 'skill') {
        const go = this.execute(act, was, dt);
        dx = go.x;
        dz = go.z;
      } else if (act.kind === 'cinza') {
        const go = this.ashes.perform(act, was, dt, orders);
        dx = go.x;
        dz = go.z;
      } else if (act.kind === 'guarda') {
        h.heading = turnTo(h.heading, h.look ?? (orders.x || orders.z ? Math.atan2(orders.x, orders.z) : h.heading), 9 * dt);
        dx = orders.x * HERO.speed * GUARD.walk * dt;
        dz = orders.z * HERO.speed * GUARD.walk * dt;
        if (!orders.guard) h.act = null;
      } else if (act.kind === 'aparo' && this.nine && !act.done && orders.guard && act.t >= act.window) h.act = { kind: 'guarda', t: 0 };
      else if (act.kind === 'aparo') {
        if (act.t >= (act.done ? PARRY.out : PARRY.end)) { if (!act.done) this.missed = 0; h.act = null; }
      } else if (act.kind === 'magia') {
        const s = SPELLS[act.spell];
        if (!act.cast && act.t >= s.cast) { act.cast = true; this.release(act.spell, orders); }
        if (act.t >= s.end) h.act = null;
      } else if (act.kind === 'arremesso') {
        if (!act.gone && act.t >= HURL.cast) { act.gone = true; this.hurl(); }
        if (act.t >= HURL.end) h.act = null;
      } else if (act.kind === 'coleta') {
        if (!act.done && act.t >= GATHER.cast) { act.done = true; this.collect(this.within(GATHER.reach)); }
        if (act.t >= GATHER.end) h.act = null;
      } else if (act.t >= HURT) h.act = null;
    }
    const to = this.stand({ x: before.x + dx, z: before.z + dz }, before);
    h.x = to.x;
    h.z = to.z;
  }

  /** O ângulo entre para onde ele anda e para onde ele mira: a do mouse ou, sem ela, o inimigo mais perto. Parado, nulo. */
  private lean(orders: Orders): number | null {
    const h = this.hero;
    if (!orders.x && !orders.z) return null;
    const near = h.look === null ? this.target.filter((t) => distance(h, t) < 7).sort((a, b) => distance(h, a) - distance(h, b))[0] : null;
    return wrapAngle(Math.atan2(orders.x, orders.z) - (h.look ?? (near ? toward(h, near) : h.heading)));
  }
  /** Começa um comando, se ele já recarregou e há lua para ele. */
  private begin(art: Art, orders: Orders): boolean {
    const h = this.hero, { act } = h, s = ARTS[art];
    if (h.arts[art] > 0 || h.moon < s.cost) return false;
    h.moon -= s.cost;
    h.arts[art] = s.rest;
    this.pressed.attack = this.pressed.hard = this.tap.attack = this.tap.hard = 9;
    if (act?.kind === 'golpe') this.combo = { next: act.t >= SLASHES[act.index]!.from ? CHAIN[act.index]! : this.combo.next, since: 0 };
    const back = Math.atan2(orders.x, orders.z), near = h.look === null && (art === 'eco' || art === 'redemoinho') ? this.target.filter((t) => distance(h, t) < 7).sort((a, b) => distance(h, a) - distance(h, b))[0] : null;
    h.heading = near ? toward(h, near) : h.look !== null && art === 'eco' ? h.look : this.aim(orders, art === 'noite' ? 6.5 : 5);
    h.act = { kind: 'arte', art, t: 0, hit: new Set(), n: 0, x: Math.sin(back), z: Math.cos(back), charge: 0, held: art === 'arrebenta' && !!orders.holding, out: 0 };
    this.events.push({ type: 'arte', art });
    if (art === 'eco') {
      const echo = { x: h.x, z: h.z, heading: h.heading, t: 0 };
      h.safe = Math.max(h.safe, ARTS.eco.safe);
      this.echoes.push(echo);
      this.events.push({ type: 'eco', echo });
    }
    return true;
  }
  /** Ferindo, ou saindo: nada o interrompe agora. */
  private striking(act: HeroAct & { kind: 'arte' }): boolean {
    switch (act.art) {
      case 'arrebenta': return act.t >= ARTS.arrebenta.from && act.t < ARTS.arrebenta.to;
      case 'noite': return act.t >= ARTS.noite.from && act.n < ARTS.noite.hits;
      case 'eco': return act.t < ARTS.eco.next;
      case 'redemoinho': return false;
    }
  }
  /** Já pode emendar o próximo golpe? */
  private spent(act: HeroAct & { kind: 'arte' }): boolean { return act.art === 'redemoinho' ? act.out > 0 && act.t >= act.out + ARTS.redemoinho.next : act.t >= ARTS[act.art].next; }

  /** Um passo de um comando. Devolve quanto ele anda. */
  private perform(act: HeroAct & { kind: 'arte' }, was: number, dt: number, orders: Orders): Spot {
    const h = this.hero, go = { x: 0, z: 0 }, ahead = (far: number) => { go.x = Math.sin(h.heading) * far; go.z = Math.cos(h.heading) * far; };
    if (act.art === 'arrebenta') {
      const s = ARTS.arrebenta;
      if (act.held && !orders.holding) act.held = false;
      if (act.held && act.t >= s.top) {
        const before = act.charge;
        act.charge += dt;
        act.t = s.top;
        if (before < CHARGE.full && act.charge >= CHARGE.full) this.events.push({ type: 'carregado' });
        if (act.charge >= CHARGE.most) act.held = false;
        h.heading = turnTo(h.heading, h.look ?? (orders.x || orders.z ? Math.atan2(orders.x, orders.z) : h.heading), CHARGE.turn * dt);
        return go;
      }
      const load = charged(act), long = s.long + s.more * load, a = s.from - 0.08, part = (t: number) => clamp((t - a) / (s.to - a), 0, 1);
      if (this.target.every((t) => distance(h, t) > radiusOf(t) + HERO.radius + 0.35 || Math.abs(wrapAngle(toward(h, t) - h.heading)) > 1.2)) ahead((part(act.t) - part(was)) * s.step);
      if (was < s.from && act.t >= s.from) this.events.push({ type: 'arrebenta', x: h.x, z: h.z, heading: h.heading, long, load });
      if (act.t > s.from && was < s.to) for (const t of this.target) {
        if (act.hit.has(t) || (!isFoe(t) && t.y > 2)) continue;
        const rx = t.x - h.x, rz = t.z - h.z, on = rx * Math.sin(h.heading) + rz * Math.cos(h.heading), side = Math.abs(rx * Math.cos(h.heading) - rz * Math.sin(h.heading)), r = radiusOf(t);
        if (side > s.half + r || on < -0.4 || on > long + r) continue;
        act.hit.add(t);
        this.slice(t, s.damage * (1 + CHARGE.bonus * load) * this.might.heavy, h.heading, true, true);
      }
      if (act.t >= s.end) h.act = null;
    } else if (act.art === 'redemoinho') {
      const s = ARTS.redemoinho;
      if (!act.out) {
        go.x = orders.x * HERO.speed * s.walk * dt;
        go.z = orders.z * HERO.speed * s.walk * dt;
        const inside = this.target.filter((t) => distance(t, h) - radiusOf(t) < s.radius);
        for (const t of inside) if (isFoe(t) && t.hard <= 0) this.whirl(t, dt);
        for (; act.t >= s.from + act.n * s.tick; act.n++) for (const t of inside) {
          // Arrastado, ele não se firma para revidar: quem o segura é o giro.
          const fed = isFoe(t) ? t.fed : 0;
          this.slice(t, s.damage, toward(h, t) + 1.4, false, false, false);
          if (isFoe(t)) { t.fed = fed; t.push.x = t.push.z = 0; }
        }
        if (act.t >= s.most || (act.t >= s.least && !orders.keep)) {
          act.out = act.t;
          this.events.push({ type: 'redemoinho', x: h.x, z: h.z });
          for (const t of this.target) if (distance(t, h) - radiusOf(t) < s.radius) this.slice(t, s.burst, distance(t, h) > 0.05 ? toward(h, t) : h.heading, true, false);
        }
      } else if (act.t >= act.out + s.end) h.act = null;
    } else if (act.art === 'eco') {
      const s = ARTS.eco, part = (t: number) => 1 - (1 - Math.min(1, t / s.time)) ** 1.8, far = (part(act.t) - part(was)) * s.back;
      go.x = act.x * far;
      go.z = act.z * far;
      if (act.t >= s.end) h.act = null;
    } else {
      const s = ARTS.noite;
      if (act.t < s.from) h.heading = turnTo(h.heading, h.look ?? h.heading, 4 * dt);
      if (was < s.from && act.t >= s.from) this.events.push({ type: 'noite', x: h.x, z: h.z, heading: h.heading });
      for (; act.n < s.hits && act.t >= s.from + act.n * s.every; act.n++) {
        const last = act.n === s.hits - 1;
        for (const t of this.target) {
          const away = distance(h, t) - radiusOf(t);
          if (away > s.reach || (away > 0.25 && Math.abs(wrapAngle(toward(h, t) - h.heading)) > s.arc)) continue;
          this.slice(t, s.damage, h.heading, last, last, last);
        }
      }
      if (act.t >= s.end) h.act = null;
    }
    return go;
  }
  /** O corte de um comando. Com `bloom`, estoura a marca de quem estiver marcado. */
  private slice(t: Foe | Boss, damage: number, heading: number, heavy: boolean, bloom: boolean, stop = true): void {
    const marked = bloom && t.mark > 0;
    this.wound(t, damage * this.edge, heading, heavy, false, stop);
    if (marked) this.shatter(t);
    this.gain(heavy ? 4 : 1);
  }
  /** Arrasta alguém em volta dele, para a distância de `orbit`. Quem é duro vem devagar. */
  private whirl(f: Foe, dt: number): void {
    const h = this.hero, s = ARTS.redemoinho, k = FOES[f.kind].tough ? 0.35 : 1, d = Math.max(0.05, distance(f, h)), to = d + clamp(s.orbit + FOES[f.kind].radius - d, -s.pull * k * dt, s.pull * k * dt), a = toward(h, f) + s.spin * k * dt * Math.min(1, s.orbit / d);
    const spot = this.settle(f, { x: h.x + Math.sin(a) * to, z: h.z + Math.cos(a) * to }, FOES[f.kind].radius);
    f.x = spot.x;
    f.z = spot.z;
  }

  // ------------------------------------------------------------------------------------------------------ as nove skills

  /** O que falta para uma skill sair, ou nulo se nada. */
  lacking(move: Move): 'tempo' | 'lua' | null { const h = this.hero; return h.moves[move] > 0 ? 'tempo' : h.moon < MOVES[move].cost ? 'lua' : null; }
  /** De quanto em quanto tempo desce um frasco. */
  get sips(): number { return this.ringed ? SIP : FLASK.rest; }
  /** Bebe um frasco, no meio de qualquer coisa. Quantos restam é assunto de quem os guarda: aqui só se desconta. */
  private drink(alone = false): void {
    const h = this.hero, why = this.flasks <= 0 ? 'vazio' : h.flask > 0 ? 'tempo' : h.moon >= HERO.moon - 1 ? 'cheia' : null;
    if (h.life <= 0 || this.stage === 'refugio') return;
    if (why) { this.events.push({ type: 'naoBebeu', why }); return; }
    this.flasks--;
    h.flask = this.sips;
    h.moon = Math.min(this.might.tank, h.moon + FLASK.moon);
    this.events.push({ type: 'bebeu', alone, left: this.flasks });
  }
  /** Quanto falta para a próxima cura descer. */
  sip = 0;
  /** Por que uma cura não desceria agora; nulo, desce. */
  noHeal(): 'tempo' | 'cheia' | 'morto' | null { const h = this.hero; return h.life <= 0 ? 'morto' : this.sip > 0 ? 'tempo' : h.life >= this.might.life - 0.5 ? 'cheia' : null; }
  /** Bebe uma cura: devolve `share` da vida inteira, sem interromper nada, e descansa. */
  heal(share: number, rest: number): boolean {
    if (this.noHeal()) return false;
    const h = this.hero, back = Math.min(this.might.life - h.life, this.might.life * share);
    h.life += back;
    this.sip = rest;
    this.events.push({ type: 'curou', life: back });
    return true;
  }
  /** Guarda um pedido. Se ainda falta muito, avisa na hora em vez de guardar. */
  private ask(move: Move): void {
    const why = this.lacking(move), h = this.hero;
    if (this.stage === 'refugio' || h.life <= 0) return;
    if (why && (why === 'lua' || h.moves[move] > QUEUE)) { this.events.push({ type: 'falta', move, why }); return; }
    this.asked = { move, t: 0 };
  }
  /** O que sai agora: a skill pedida ou o próximo corte. */
  private pick(orders: Orders, free: boolean): void {
    const h = this.hero, { act } = h, { asked } = this;
    if (this.ringed) {
      // O recuo da flecha é meia esquiva: corta outra skill quando a esquiva cortaria.
      const ash = this.ashes.wanted, soon = act?.kind === 'golpe' ? act.t >= (ash === 'brasas' ? SLASHES[act.index]!.from + 0.03 : lastCut(SLASHES[act.index]!)) : act?.kind === 'cinza' ? ash === 'flecha' && act.ash !== 'flecha' && !Ashes.busy(act) : act?.kind === 'aparo' && act.done;
      if (ash && (free || soon) && this.ashes.cast(orders)) { if (act?.kind === 'golpe') this.combo = { next: CHAIN[act.index]!, since: 0 }; this.pressed.attack = this.dashed = 9; return; }
    } else if (asked.move && asked.t < QUEUE && (free || this.yields(act, asked.move)) && this.enact(asked.move, orders)) return;
    if (!free || this.pressed.attack >= PATIENCE) return;
    if (h.opening) { this.riposte(h.opening.target); return; }
    const next = act?.kind === 'golpe' ? CHAIN[act.index]! : this.combo.since < LINGER ? this.combo.next : START, moonlit = this.dashed < MOONLIT.within;
    this.pressed.attack = this.combo.since = this.dashed = 9;
    h.heading = this.aim(orders, 4.4);
    h.act = { kind: 'golpe', index: next.light, t: 0, hit: new Set(), moonlit };
    this.events.push({ type: 'golpe', index: next.light, moonlit });
  }
  /** `act` deixa `move` cortá-lo antes da hora? */
  private yields(act: HeroAct | null, move: Move): boolean {
    // Do corte comum, o chute sai assim que a lâmina começa a ferir; as outras, quando ela acaba.
    if (act?.kind === 'golpe') return act.t >= (move === 'chute' ? SLASHES[act.index]!.from + 0.03 : lastCut(SLASHES[act.index]!));
    if (act?.kind === 'aparo') return act.done;
    if (act?.kind !== 'skill') return false;
    const from = YIELD[act.move]?.[move];
    return from !== undefined && act.t >= act.run + from && !(act.move === 'caca' && act.t > MOVES.caca.wind - 0.05) && !(move === 'reversa' && act.t > MOVES.colheita.shut);
  }
  /** Ferindo, ou saindo: a investida e o aparo esperam. Encher a lâmina se larga a qualquer hora. */
  private busy(act: HeroAct & { kind: 'skill' }): boolean {
    const { t, move } = act;
    switch (move) {
      case 'encalco': return t < act.run + MOVES.encalco.cut;
      case 'chute': return t < MOVES.chute.to;
      case 'caca': return t >= MOVES.caca.wind - 0.05 && t < MOVES.caca.to;
      default: return t < MOVES[move].from + 0.05;
    }
  }
  /** Quem está na mira: o mais perto do cursor; sem ele, o mais perto da direção pedida. */
  private seek(orders: Orders, reach: number): Foe | Boss | null {
    const h = this.hero, at = orders.look ? { x: h.x + orders.look.x, z: h.z + orders.look.z } : null, wish = h.look ?? (orders.x || orders.z ? Math.atan2(orders.x, orders.z) : h.heading);
    let best: Foe | Boss | null = null, score = Infinity;
    for (const t of this.target) {
      const away = distance(h, t) - radiusOf(t), off = Math.abs(wrapAngle(toward(h, t) - wish));
      if (away > reach || (off > 1.1 && !(at && distance(at, t) < 1.6))) continue;
      const k = at ? distance(at, t) + 0.25 * away : away + 2.4 * off;
      if (k < score) { score = k; best = t; }
    }
    return best;
  }
  /** Começa uma skill, se ela já voltou e há lua. */
  private enact(move: Move, orders: Orders): boolean {
    const h = this.hero, { act } = h, s = MOVES[move];
    if (this.lacking(move)) return false;
    h.moon -= s.cost;
    h.moves[move] = s.rest * (1 - this.might.quick[move]);
    this.asked = { move: null, t: 9 };
    this.pressed.attack = this.dashed = 9;
    if (act?.kind === 'golpe') this.combo = { next: CHAIN[act.index]!, since: 0 };
    let target: Foe | Boss | null = null, x = 0, z = 0, run = 0;
    if (move === 'encalco') {
      const m = MOVES.encalco;
      target = this.seek(orders, m.reach);
      h.heading = target ? toward(h, target) : this.aim(orders, 3);
      const far = target ? Math.max(0, distance(h, target) - radiusOf(target) - m.stop) : m.blind;
      run = clamp(far / m.speed, m.least, m.most);
      x = Math.sin(h.heading) * far;
      z = Math.cos(h.heading) * far;
    } else if (move === 'marca') { target = this.seek(orders, 15); h.heading = target ? toward(h, target) : this.aim(orders, 12); }
    else if (move !== 'reversa') h.heading = this.aim(orders, move === 'caca' ? 7 : 4.6);
    h.act = { kind: 'skill', move, t: 0, n: 0, hit: new Set(), run, x, z, target };
    this.events.push({ type: 'skill', move, x: h.x, z: h.z, heading: h.heading });
    return true;
  }

  private sweep(reach: number, arc: number, at: Spot = this.hero): true { this.sweeps.push({ x: at.x, z: at.z, heading: this.hero.heading, reach, arc }); return true; }
  /** Um passo de uma skill. Devolve quanto ele anda. */
  private execute(act: HeroAct & { kind: 'skill' }, was: number, dt: number): Spot {
    const h = this.hero, go = { x: 0, z: 0 }, { move } = act, crossed = (at: number) => was < at && act.t >= at, out = (n = 0) => this.events.push({ type: 'solta', move, n, x: h.x, z: h.z, heading: h.heading });
    const cone = (span: number, arc: number) => this.sweep(span, arc) && this.target.filter((t) => { const away = distance(h, t) - radiusOf(t); return away < span && (away < 0.25 || Math.abs(wrapAngle(toward(h, t) - h.heading)) < arc) && (isFoe(t) || t.y < 2); });
    const ring = (ahead: number, radius: number) => { const at = { x: h.x + Math.sin(h.heading) * ahead, z: h.z + Math.cos(h.heading) * ahead }; this.sweep(radius, Math.PI, at); return this.target.map((t) => ({ t, away: distance(at, t) - radiusOf(t) })).filter((o) => o.away < radius).sort((a, b) => a.away - b.away).map((o) => o.t); };
    const slide = (far: number, from: number, to: number, plow = false) => {
      // Não atravessa quem está na frente. Abrindo caminho, só quem é pesado o segura: os leves vão sendo empurrados.
      const k = (clamp((act.t - from) / (to - from), 0, 1) - clamp((was - from) / (to - from), 0, 1)) * far, way = far < 0 ? h.heading + Math.PI : h.heading;
      if (this.target.every((t) => (plow && isFoe(t) && !FOES[t.kind].tough) || distance(h, t) > radiusOf(t) + HERO.radius + 0.3 || Math.abs(wrapAngle(toward(h, t) - way)) > 1.2)) { go.x = Math.sin(h.heading) * k; go.z = Math.cos(h.heading) * k; }
    };
    if (move === 'encalco') {
      const s = MOVES.encalco, part = (t: number) => 1 - (1 - Math.min(1, t / act.run)) ** 1.5, k = part(act.t) - part(was);
      go.x = act.x * k;
      go.z = act.z * k;
      if (crossed(act.run)) out();
      if (act.t >= act.run && was < act.run + s.cut) for (const t of cone(s.span, s.arc)) if (!act.hit.has(t)) { act.hit.add(t); if (act.hit.size === 1) h.moon = Math.min(this.might.tank, h.moon + this.might.refund); this.bite(t, move, s.damage, s.posture, h.heading, act.hit.size === 1); }
    } else if (move === 'chute') {
      const s = MOVES.chute;
      if (crossed(s.from)) out();
      if (act.t >= s.from && was < s.to) for (const t of cone(s.span, s.arc)) if (!act.hit.has(t)) {
        const cut = isFoe(t) && t.state === 'golpe' && !t.struck && t.t < blowOf(t).from;
        if (!act.hit.size) this.fill(s.moon);
        act.hit.add(t);
        if (cut) this.events.push({ type: 'interrompeu', foe: t as Foe });
        this.bite(t, move, s.damage, s.posture * (cut ? 1.75 : 1), h.heading, true);
        // Vale do próximo golpe em diante, e não para ele mesmo.
        if (act.hit.size === 1) { if (h.keen <= 0) this.events.push({ type: 'afiou' }); h.keen = s.keen; }
      }
    } else if (move === 'preamar') {
      const s = MOVES.preamar;
      if (crossed(s.from)) {
        out();
        for (const t of ring(s.ahead, s.radius)) {
          const light = isFoe(t) && !steadfast(t.kind) && (!FOES[t.kind].tough || t.state === 'aparado');
          this.bite(t, move, s.damage, s.posture * (light ? 1 : 1.5), toward(h, t), true);
          if (light && t.life > 0) { const again = isFoe(t) && t.weary > 0; this.launch(t); Object.assign(t, { vy: again ? s.up * 0.72 : s.up, drift: again ? 0.8 : s.drift, weary: s.weary }); t.push = { x: 0, z: 0 }; }
        }
      }
    } else if (move === 'condensacao') {
      const s = MOVES.condensacao;
      if (crossed(s.from)) {
        out();
        const at = { x: h.x + Math.sin(h.heading) * s.ahead, z: h.z + Math.cos(h.heading) * s.ahead };
        ring(s.ahead, s.radius).forEach((t, i) => {
          const air = isFoe(t) && t.y > 0.2;
          // Quem está no ar já leva o que se leva no ar: aqui entra só o que falta para o esmagamento.
          this.bite(t, move, s.damage * (i < s.most ? 1 : s.spare) * (air ? s.slam / AIR.bonus : 1), s.posture * (air ? 2 : 1), distance(at, t) > 0.05 ? toward(at, t) : h.heading, true);
        });
      }
    } else if (move === 'colheita') {
      const s = MOVES.colheita;
      if (act.t < s.from + s.hits * s.tick) h.heading = turnTo(h.heading, h.look ?? h.heading, s.turn * dt);
      slide(s.step, s.from, s.from + s.hits * s.tick, true);
      for (; act.n < s.hits && act.t >= s.from + act.n * s.tick; act.n++) { out(act.n); for (const t of cone(s.span, s.arc)) this.bite(t, move, s.damage, s.posture, h.heading, act.n === s.hits - 1); }
    } else if (move === 'reversa') {
      const s = MOVES.reversa;
      slide(-s.back, s.from, s.from + s.hits * s.tick);
      for (const t of this.foes) if (t.state !== 'morto' && t.state !== 'nasce') {
        const d = distance(t, h);
        if (d > s.span + 1 || d < 1.3) continue;
        const k = Math.min(d - 1.3, s.drag * (FOES[t.kind].tough ? 0.3 : 1) * dt), to = this.settle(t, { x: t.x + ((h.x - t.x) / d) * k, z: t.z + ((h.z - t.z) / d) * k }, FOES[t.kind].radius);
        t.x = to.x;
        t.z = to.z;
      }
      for (; act.n < s.hits && act.t >= s.from + act.n * s.tick; act.n++) { out(act.n); for (const t of cone(s.span, Math.PI)) { const drained = this.bite(t, move, s.damage, s.posture, h.heading, act.n === s.hits - 1); if (this.might.leech && h.life > 0) h.life = Math.min(this.might.life, h.life + drained * this.might.leech); } }
    } else if (move === 'vazante') {
      const s = MOVES.vazante;
      slide(s.step, s.spin, s.from, true);
      if (crossed(s.spin)) { out(0); for (const t of cone(s.span, Math.PI)) { this.bite(t, move, s.damage, s.posture, toward(h, t), false); if (isFoe(t)) t.push = { x: 0, z: 0 }; } }
      if (crossed(s.from)) {
        out(1);
        for (const t of cone(s.span, Math.PI)) {
          const light = isFoe(t) && !steadfast(t.kind) && t.y < 0.3 && (!FOES[t.kind].tough || t.state === 'aparado');
          this.bite(t, move, s.low, s.trip * (light ? 1 : 1.5), toward(h, t), true);
          if (light && t.life > 0) this.trip(t as Foe, s.down + this.might.fall, toward(h, t));
        }
      }
    } else if (move === 'caca') {
      const s = MOVES.caca;
      if (act.t < s.wind) h.heading = turnTo(h.heading, h.look ?? h.heading, 3.2 * dt);
      slide(s.step, s.wind - 0.04, s.to);
      if (crossed(s.wind)) out();
      if (act.t >= s.wind && was < s.to) for (const t of cone(s.span, s.arc)) if (!act.hit.has(t)) { act.hit.add(t); this.bite(t, move, s.damage, s.posture, h.heading, true); }
    } else if (crossed(MOVES.marca.from)) {
      const bolt: Bolt = { id: ++this.ids, x: h.x + Math.sin(h.heading) * 0.8, z: h.z + Math.cos(h.heading) * 0.8, heading: h.heading, t: 0, target: act.target };
      this.bolts.push(bolt);
      this.events.push({ type: 'tiro', bolt });
      out();
    }
    if (act.t >= act.run + MOVES[move].end) h.act = null;
    return go;
  }
  /** O golpe de uma skill em alguém. Devolve quanto feriu. */
  private bite(t: Foe | Boss, move: Move, damage: number, posture: number, heading: number, heavy: boolean): number { return this.deal(t, damage * this.might.move[move], posture, heading, heavy); }
  private deal(t: Foe | Boss, damage: number, posture: number, heading: number, heavy: boolean): number {
    const before = t.life;
    this.stern = true;
    // O que os itens dão às skills vale para todas; o que dão ao que é pesado, vale para a postura.
    this.wound(t, damage * this.edge * this.might.magic, heading, heavy, false, heavy);
    this.stern = false;
    this.bruise(t, posture * this.might.heavy);
    return before - Math.max(0, t.life);
  }
  /** Bate na postura. Cheia, a guarda abre. */
  private bruise(t: Foe | Boss, amount: number): void {
    const hard = amount * (t.hunt > 0 ? MOVES.marca.crack : 1);
    t.calm = 0;
    if (!isFoe(t)) {
      if (t.state === 'joelhos' || t.life <= 0) return;
      t.hurt += hard * POSTURE.boss;
      if (t.hurt >= t.guard.poise && t.y <= 0) { t.hurt = 0; this.turnBoss(t, 'joelhos'); this.events.push({ type: 'joelhos' }); }
      return;
    }
    if (t.life <= 0 || t.doom || t.state === 'aparado' || t.open > PARRY.daze || t.firm > 0) return;
    t.posture += hard;
    if (t.posture < this.holds(t)) return;
    Object.assign(t, { posture: 0, open: POSTURE.open, hard: 0, breaks: t.breaks + 1 });
    if (FOES[t.kind].door && !t.bare) { t.bare = true; this.events.push({ type: 'semporta', foe: t }); }
    // No ar, ele abre a guarda quando cair; caído, quando se levantar.
    if (t.state !== 'ar' && t.state !== 'derrubado') this.shift(t, 'aparado');
    this.events.push({ type: 'quebrou', target: t });
  }
  /** Quanta postura este inimigo tem. */
  holds(f: Foe): number { return POSTURE.hold[f.kind] * (1 + 0.12 * (this.nerve - 1)) * (steadfast(f.kind) ? Math.min(FIRM.most, 1 + FIRM.more * f.breaks) : 1); }
  /** Os tiros da marca andam, curvam para o alvo e param no primeiro que pegam. */
  private chase(dt: number): void {
    const s = MOVES.marca;
    for (const b of this.bolts) {
      b.t += dt;
      if (b.target && b.target.life > 0) b.heading = turnTo(b.heading, toward(b, b.target), s.bend * dt);
      b.x += Math.sin(b.heading) * s.speed * dt;
      b.z += Math.cos(b.heading) * s.speed * dt;
      const t = this.target.find((o) => distance(o, b) < s.half + radiusOf(o) + s.speed * dt * 0.5);
      if (!t) continue;
      b.t = 99;
      t.hunt = s.time * (1 + this.might.long);
      this.bite(t, 'marca', s.damage, s.posture, b.heading, false);
      this.events.push({ type: 'cacado', target: t });
    }
    this.bolts = this.bolts.filter((b) => b.t < s.life);
  }

  /** Segura o golpe armado enquanto o botão estiver apertado, e devolve o tempo em que ele fica. */
  private wind(act: HeroAct & { kind: 'golpe' }, dt: number, orders: Orders): number {
    const h = this.hero, top = WIND[act.index]!, before = act.charge ?? 0;
    if (act.t < top) { if (!orders.holding) act.held = false; return act.t; }
    if (!orders.holding || before >= CHARGE.most) { act.held = false; return Math.min(act.t, top + dt * HASTE); }
    act.charge = before + dt;
    if (before < CHARGE.full && act.charge >= CHARGE.full) this.events.push({ type: 'carregado' });
    const to = h.look ?? (orders.x || orders.z ? Math.atan2(orders.x, orders.z) : h.heading);
    h.heading = turnTo(h.heading, to, CHARGE.turn * dt);
    return top;
  }

  /** Onde o herói pode parar, a partir de onde estava. */
  private stand(to: Spot, from: Spot): Spot {
    const boss = this.boss;
    if (boss && boss.y < 1 && boss.state !== 'vencida' && this.hero.act?.kind !== 'investida' && !Ashes.aloft(this.hero.act)) {
      const d = distance(to, boss), need = radiusOf(boss) + HERO.radius;
      if (d < need && d > 0) to = { x: boss.x + ((to.x - boss.x) / d) * need, z: boss.z + ((to.z - boss.z) / d) * need };
    }
    to = keepIn(from, to, HERO.radius, this.closed, this.place);
    return fromCenter(to.x, to.z, this.place) > this.place.arena.r + 0.5 ? keepNear(to, HERO.radius, this.place, this.hero.act?.kind === 'investida' || Ashes.aloft(this.hero.act)) : to;
  }

  /** Quantas investidas ainda saem emendadas. Voltam todas juntas: logo, se ele parou antes da última; depois da espera, se gastou todas. */
  get dashes(): number { if (this.ringed) return this.chain.since >= this.stride.rest ? 1 : 0; const most = DASH.links + this.might.links, { count, since } = this.chain; return since >= (count < most ? DASH.lull : DASH.rest) ? most : Math.max(0, most - count); }
  /** A esquiva da arma que ele tem na mão: a do Ashband é uma só, mais longa, e as investidas a mais dos itens encurtam a espera dela. */
  get stride(): { readonly time: number; readonly distance: number; readonly safe: number; readonly rest: number } { return this.ringed ? { ...STEP, rest: STEP.rest * (1 - STEP.haste * Math.min(2, this.might.links)) } : DASH; }
  /** Começa a investida, para onde ele anda; parado, para onde olha. */
  private slip(to: Spot): void {
    const h = this.hero, { act } = h;
    const a = to.x || to.z ? Math.atan2(to.x, to.z) : h.look ?? h.heading, x = Math.sin(a), z = Math.cos(a);
    // O golpe cortado depois de ferir conta: a sequência segue do próximo.
    if (act?.kind === 'golpe') this.combo = { next: act.t >= SLASHES[act.index]!.from ? CHAIN[act.index]! : this.combo.next, since: 0 };
    h.act = { kind: 'investida', t: 0, x, z, rip: null, evaded: false };
    h.heading = a;
    const links = DASH.links + this.might.links, { safe, rest, distance: far } = this.stride;
    this.chain = { count: this.dashes < links && this.chain.count < links ? this.chain.count + 1 : 1, since: 0 };
    h.dash = this.ringed ? rest : this.chain.count < links ? DASH.link : DASH.rest;
    h.safe = Math.max(h.safe, safe);
    this.events.push({ type: 'investida', from: { x: h.x, z: h.z }, to: { x: h.x + x * far, z: h.z + z * far } });
  }

  /** Começa a próxima ação, se a atual deixar. */
  private choose(orders: Orders): void {
    const h = this.hero, { act } = h, seat = orders.talk && !act && !this.near ? this.seat : null;
    if (orders.talk && !act && !this.near && this.door) { this.events.push({ type: 'porta', to: this.door.to }); return; }
    if (seat) { h.act = { kind: 'descanso', t: 0, from: { x: h.x, z: h.z }, at: seat }; if (this.place.land && !this.outside) this.hearth = { ...seat }; this.events.push({ type: 'senta' }); return; }
    if (orders.talk && !act && this.roaming && this.near) { this.events.push({ type: 'conversa', id: this.near }); return; }
    if (this.stage === 'refugio') {
      // Num lugar de descanso a foice não sai do ombro.
      this.pressed.attack = this.pressed.hard = this.pressed.parry = this.tap.attack = this.tap.hard = 9;
      const near = this.near;
      if ((orders.talk || orders.attack) && near) { this.events.push({ type: 'conversa', id: near }); return; }
      orders = { x: orders.x, z: orders.z, look: orders.look };
    }
    // A investida corta tudo, menos a janela em que a lâmina está ferindo.
    const cutting = act?.kind === 'golpe' && act.t >= SLASHES[act.index]!.from && act.t < lastCut(SLASHES[act.index]!);
    const loose = !cutting && act?.kind !== 'investida' && !(act?.kind === 'magia' && !act.cast) && !(act?.kind === 'arremesso' && !act.gone) && !(act?.kind === 'aparo' && !act.done) && !(act?.kind === 'arte' && this.striking(act)) && !(act?.kind === 'skill' && this.busy(act)) && !(act?.kind === 'cinza' && Ashes.busy(act));
    if (this.pressed.gather < PATIENCE && (!act || (act.kind === 'golpe' && act.t >= SLASHES[act.index]!.next)) && !this.thrown) {
      const near = this.within(GATHER.reach);
      this.pressed.gather = 9;
      if (near.length) {
        h.heading = toward(h, near[0]!);
        h.act = { kind: 'coleta', t: 0, done: false };
        this.events.push({ type: 'colhe', drops: near });
        return;
      }
    }
    // Durante a colheita, o mesmo botão é o giro de volta.
    if (this.pressed.parry < PATIENCE && act?.kind === 'skill' && act.move === 'colheita') { if (this.yields(act, 'reversa') && this.enact('reversa', orders)) this.pressed.parry = 9; if (act.t < MOVES.colheita.end) return; }
    // Aparar também: é resposta, e não pode esperar o fim de um golpe. Sem a foice na mão, não há com o quê.
    if (this.pressed.parry < PARRY.window * 0.6 && loose && act?.kind !== 'ferido' && !this.thrown) {
      this.pressed.parry = 9;
      const from = this.threat();
      h.heading = from ? toward(h, from) : h.look ?? h.heading;
      h.act = { kind: 'aparo', t: 0, window: this.missed < PARRY.again ? PARRY.rushed : PARRY.window + this.might.window, done: false };
      this.events.push({ type: 'guarda' });
      return;
    }
    if (this.pressed.dash < PATIENCE && h.dash <= 0 && loose) {
      this.pressed.dash = 9;
      this.slip(orders);
      return;
    }
    const free = !act || (act.kind === 'golpe' && act.t >= SLASHES[act.index]!.next) || (act.kind === 'magia' && act.cast && act.t > SPELLS[act.spell].cast + 0.05) || (act.kind === 'aparo' && act.done) || (act.kind === 'arte' && this.spent(act)) || (act.kind === 'skill' && act.t >= act.run + MOVES[act.move].next) || (act.kind === 'cinza' && Ashes.loose(act)) || act.kind === 'guarda';
    if (this.nine) { this.pick(orders, free); return; }
    // Sem a foice na mão não há golpe nem magia: a luz não teria para onde ir.
    if (this.thrown) return;
    // A magia e o comando cortam a volta do golpe: basta a lâmina ter acabado de ferir. É o que emenda uma coisa na outra.
    const passed = free || (act?.kind === 'golpe' && !act.held && act.t >= lastCut(SLASHES[act.index]!));
    // Os dois botões juntos: o primeiro já virou golpe, que mal começou e dá lugar.
    if (this.tap.attack < CHORD && this.tap.hard < CHORD && (passed || ((act?.kind === 'golpe' || act?.kind === 'arte') && act.t < CHORD * HASTE)) && this.begin('noite', orders)) return;
    if (!passed) return;
    if (!h.opening && Math.min(this.pressed.attack, this.pressed.hard) < PATIENCE) {
      const hard = this.pressed.hard < this.pressed.attack, art = artFor(this.lean(orders), hard);
      if (art && !(hard && this.dashed < HURL.window) && this.begin(art, orders)) return;
    }
    for (const spell of ['lua', 'eclipse', 'constelacao', 'encanto', 'crescente'] as const) if (orders[spell] && h.rest[spell] <= 0 && h.moon >= SPELLS[spell].cost) {
      h.moon -= SPELLS[spell].cost;
      h.rest[spell] = SPELLS[spell].rest * this.might.rest[spell];
      h.heading = this.aim(orders, 11);
      if (act?.kind === 'golpe') this.combo = { next: CHAIN[act.index]!, since: 0 };
      h.act = { kind: 'magia', spell, t: 0, cast: false };
      this.events.push({ type: 'magia', spell });
      return;
    }
    if (!free) return;
    if (h.opening && Math.min(this.pressed.attack, this.pressed.hard) < PATIENCE) { this.riposte(h.opening.target); return; }
    const hard = this.pressed.hard < this.pressed.attack;
    if (Math.min(this.pressed.hard, this.pressed.attack) < PATIENCE) {
      this.pressed.attack = this.pressed.hard = 9;
      if (hard && this.dashed < HURL.window) {
        this.dashed = 9;
        h.heading = this.aim(orders, HURL.far + 1);
        h.act = { kind: 'arremesso', t: 0, gone: false };
        return;
      }
      const next = act?.kind === 'golpe' ? CHAIN[act.index]! : this.combo.since < LINGER ? this.combo.next : START, index = hard ? next.hard : next.light, moonlit = this.dashed < MOONLIT.within;
      this.combo.since = 9;
      this.dashed = 9;
      h.heading = this.aim(orders, 4.4);
      h.act = { kind: 'golpe', index, t: 0, hit: new Set(), moonlit, held: hard && !!orders.holding };
      this.events.push({ type: 'golpe', index, moonlit });
    }
  }

  /** O que está no chão a menos de `far` metros, o mais perto primeiro. */
  within(far: number): Drop[] { return this.drops.filter((d) => distance(d, this.hero) < far).sort((a, b) => distance(a, this.hero) - distance(b, this.hero)); }
  private collect(list: readonly Drop[]): void {
    if (!list.length) return;
    this.drops = this.drops.filter((d) => !list.includes(d));
    this.events.push({ type: 'coleta', drops: list });
  }
  private leaveLoot(at: Spot, what: Pick<Drop, 'coins' | 'sparks' | 'loot' | 'count' | 'charm'>, round = false): void {
    const drop: Drop = { id: ++this.ids, x: at.x, z: at.z, t: 0, ...what };
    // Onde os inimigos não acabam, o chão também não pode encher: os mais velhos somem.
    if (round) { drop.round = true; const old = this.drops.filter((d) => d.round && !d.charm); if (old.length >= ROUND.drops) this.drops = this.drops.filter((d) => d !== old[0]); }
    this.drops.push(drop);
    this.events.push({ type: 'caiu', drop });
  }

  /** Quem está para acertá-lo, o mais perto primeiro: é para ele que a guarda se vira. */
  private threat(): Spot | null {
    const h = this.hero, b = this.boss, list: Spot[] = this.foes.filter((f) => f.state === 'golpe' && !f.struck);
    if (b && !b.struck && (b.state === 'varrida' || b.state === 'reves' || b.state === 'talho')) list.push(b);
    return list.filter((f) => distance(h, f) < 7).sort((a, b) => distance(h, a) - distance(h, b))[0] ?? null;
  }

  /** Salta para quem foi aparado e corta. */
  private riposte(target: Foe | Boss): void {
    const h = this.hero, heading = toward(h, target), lunge = clamp(distance(h, target) - radiusOf(target) - HERO.radius - 0.55, 0, RIPOSTE.far);
    this.pressed.attack = this.pressed.hard = 9;
    this.combo.since = 9;
    h.opening = null;
    h.heading = heading;
    h.safe = Math.max(h.safe, (SLASHES[RIPOSTE.index]!.to / HASTE) + 0.12);
    h.act = { kind: 'golpe', index: RIPOSTE.index, t: 0, hit: new Set(), moonlit: false, lunge };
    this.events.push({ type: 'contra', from: { x: h.x, z: h.z }, to: { x: h.x + Math.sin(heading) * lunge, z: h.z + Math.cos(heading) * lunge }, heading, target });
  }

  private cut(act: HeroAct & { kind: 'golpe' }, s: Slash): void {
    const h = this.hero, load = charged(act), reach = s.reach + (h.lit > 0 ? SPELLS.encanto.reach : 0) + CHARGE.reach * load;
    this.sweep(reach, s.arc);
    for (const t of this.target) {
      if (act.hit.has(t) || (!isFoe(t) && t.y > 2)) continue;
      const away = distance(h, t) - radiusOf(t);
      // Colado no corpo, o ângulo não quer dizer nada.
      if (away > reach || (away > 0.25 && Math.abs(wrapAngle(toward(h, t) - h.heading)) > s.arc + Math.asin(Math.min(1, radiusOf(t) / Math.max(radiusOf(t), distance(h, t)))))) continue;
      act.hit.add(t);
      if (this.nine) {
        this.wound(t, s.damage * BASIC.damage * (act.moonlit ? MOONLIT.bonus : 1) * this.edge * (act.index === RIPOSTE.index ? 2 * this.might.riposte : 1), s.arc >= Math.PI ? toward(h, t) : h.heading, s.heavy || act.moonlit, false);
        this.bruise(t, act.index === RIPOSTE.index ? 60 : s.heavy ? BASIC.closing : BASIC.posture);
        this.fill(act.hit.size === 1 ? BASIC.moon : act.hit.size <= 1 + BASIC.most ? BASIC.extra : 0);
        continue;
      }
      // No giro, cada um é jogado para longe dele, e não todos para a frente.
      const { heavy, riposte } = this.might;
      const marked = t.mark > 0 && (FINISH.has(act.index) || load === 1), up = act.index === CUT.sobe && isFoe(t) && t.life > 0 && (!FOES[t.kind].tough || t.state === 'aparado');
      this.wound(t, s.damage * (act.moonlit ? MOONLIT.bonus : 1) * (1 + CHARGE.bonus * load) * this.edge * (act.index === RIPOSTE.index ? riposte : HARD.has(act.index) ? heavy : 1), s.arc >= Math.PI ? toward(h, t) : h.heading, s.heavy || act.moonlit || load === 1, false);
      if (up && isFoe(t) && t.life > 0) this.launch(t);
      if (marked) this.shatter(t);
      this.gain(4);
      this.refresh(0.1);
    }
  }

  /** Tirado da guarda aberta, ele volta a ela só pelo que faltava: erguer ou derrubar de novo não recomeça a conta. */
  private resume(f: Foe): void { if (f.state === 'aparado' && f.open > PARRY.daze) f.open = Math.max(PARRY.daze + 0.2, f.open - f.t); }
  /** Leva as pernas dele: cai, e fica no chão. */
  private trip(f: Foe, time: number, heading: number): void {
    this.resume(f);
    Object.assign(f, { down: f.weary > 0 ? time * 0.5 : time, weary: MOVES.vazante.weary, hard: 0, feint: 0, leap: 0, push: { x: Math.sin(heading) * 2.4, z: Math.cos(heading) * 2.4 } });
    this.shift(f, 'derrubado');
    this.events.push({ type: 'derrubou', foe: f });
  }
  /** Joga para cima. */
  private launch(f: Foe): void {
    this.resume(f);
    Object.assign(f, { state: 'ar', t: 0, vy: AIR.up, y: Math.max(f.y, 0.02), slam: false, hard: 0 });
    f.push = { x: Math.sin(this.hero.heading) * 1.4, z: Math.cos(this.hero.heading) * 1.4 };
    this.events.push({ type: 'sobe', foe: f });
  }

  /** Estoura a marca da lua de um alvo, em quem estiver em volta também. */
  private shatter(t: Foe | Boss): void {
    const at = { x: t.x, z: t.z };
    t.mark = 0;
    this.events.push({ type: 'uniao', union: 'estouro', ...at });
    for (const o of this.target) if (o === t || distance(o, at) - radiusOf(o) < MARK.radius) this.wound(o, MARK.burst * this.might.magic, o === t ? this.hero.heading : toward(at, o), false, true, false);
    this.gain(MARK.moon);
    this.refresh(MARK.rest);
  }

  /** Solta uma crescente a partir de um ponto. */
  private loose(heading: number, from: Spot, ahead: number, free = false): void {
    const shot: Crescent = { id: ++this.ids, kind: 'crescente', x: from.x + Math.sin(heading) * ahead, z: from.z + Math.cos(heading) * ahead, heading, t: 0, hit: new Set<object>(), free };
    this.shots.push(shot);
    this.events.push({ type: 'crescente', shot });
  }

  /** Quanto a lâmina fere a mais: pelo que ele aprendeu e por estar acesa. */
  private get edge(): number { return (this.ringed ? this.might.touch : this.might.blade) * (this.hero.lit > 0 ? 1 + (SPELLS.encanto.power - 1) * this.might.spell.encanto : 1); }

  /** Racha o chão à frente, ou `off` radianos para o lado. */
  private crack(off: number): void {
    const h = this.hero, heading = h.heading + off, x = h.x + Math.sin(heading) * 1.6, z = h.z + Math.cos(heading) * 1.6;
    this.shots.push({ id: ++this.ids, kind: 'fenda', x, z, heading, t: 0, hit: new Set() });
    this.events.push({ type: 'fenda', x, z, heading });
  }

  private hurl(): void {
    const h = this.hero, from = { x: h.x, z: h.z }, far = this.closed ? Math.min(HURL.far, Math.max(1.5, toWall(h, this.place) - 0.6)) : HURL.far, to = { x: h.x + Math.sin(h.heading) * far, z: h.z + Math.cos(h.heading) * far };
    this.thrown = { id: ++this.ids, ...from, heading: h.heading, t: 0, from, to, hit: new Set(), back: false };
    this.events.push({ type: 'arremesso', thrown: this.thrown });
  }
  private fly(dt: number): void {
    const w = this.thrown, h = this.hero;
    if (!w) return;
    const was = { x: w.x, z: w.z };
    w.t += dt;
    // Passando por um eclipse, a foice deixa um corte girando lá dentro.
    for (const well of this.wells) if (!well.saw && distance(well, w) < 1.9) { well.saw = true; this.events.push({ type: 'uniao', union: 'serra', x: well.x, z: well.z }); }
    if (!w.back && w.t >= HURL.out) { w.back = true; w.hit.clear(); }
    // Vai freando e volta acelerando, para onde ele estiver agora.
    const k = w.back ? 1 - Math.min(1, (w.t - HURL.out) / HURL.back) ** 1.8 : 1 - (1 - w.t / HURL.out) ** 1.8, start = w.back ? h : w.from;
    w.x = start.x + (w.to.x - start.x) * k;
    w.z = start.z + (w.to.z - start.z) * k;
    const lx = w.x - was.x, lz = w.z - was.z, l = lx * lx + lz * lz;
    for (const t of this.target) {
      if (w.hit.has(t) || (!isFoe(t) && t.y > 2)) continue;
      const u = l > 0 ? clamp(((t.x - was.x) * lx + (t.z - was.z) * lz) / l, 0, 1) : 0;
      if (Math.hypot(t.x - was.x - lx * u, t.z - was.z - lz * u) > HURL.radius + radiusOf(t)) continue;
      w.hit.add(t);
      this.wound(t, HURL.damage * this.edge * this.might.heavy, w.back ? w.heading + Math.PI : w.heading, w.back, false);
      this.gain(6);
    }
    if (w.t >= HURL.out + HURL.back) { this.thrown = null; this.events.push({ type: 'volta' }); }
  }

  /** O corte da investida: pega cada um uma vez, no trecho andado neste passo. */
  private rip(hit: Set<object>, from: Spot, to: Spot): void {
    const lx = to.x - from.x, lz = to.z - from.z, l = lx * lx + lz * lz;
    for (const t of this.target) {
      if (hit.has(t) || (!isFoe(t) && t.y > 2)) continue;
      const k = l > 0 ? clamp(((t.x - from.x) * lx + (t.z - from.z) * lz) / l, 0, 1) : 0;
      if (Math.hypot(t.x - from.x - lx * k, t.z - from.z - lz * k) > RIP.reach + radiusOf(t)) continue;
      hit.add(t);
      this.wound(t, RIP.damage * this.edge, Math.atan2(lx, lz), false, false);
      this.gain(5);
    }
  }

  /** Ele está nas costas de `t`? No ar e no chão não há costas. */
  behind(t: Foe | Boss): boolean { return !(isFoe(t) && (t.y > 0.05 || t.state === 'derrubado')) && Math.abs(wrapAngle(toward(t, this.hero) - t.heading)) > BACK.from; }
  private wound(t: Foe | Boss, amount: number, heading: number, heavy: boolean, magic: boolean, stop = true): void {
    if (isFoe(t) && (t.doom || t.truce)) return;
    // O Simão já viu esta: a guarda dele segura tudo.
    if (isFoe(t) && t.brace) { this.events.push({ type: 'barrou', foe: t }); this.frozen = Math.max(this.frozen, STOP.light); return; }
    if (this.place.land?.parted?.(this.hero, t)) return;
    const open = !isFoe(t) && t.state === 'joelhos' ? BOSS.open : isFoe(t) && t.state === 'ar' ? AIR.bonus + (this.nine ? this.might.air : 0) : this.nine && isFoe(t) && t.state === 'aparado' ? POSTURE.bonus : isFoe(t) && t.state === 'derrubado' ? FELLED : 1, crit = this.nine && this.fate() < this.might.crit + (this.hero.keen > 0 ? (this.ringed ? ASH.brasas.crit * this.might.ash.brasas : MOVES.chute.crit + this.might.keen) : 0), back = this.nine && this.behind(t);
    let damage = Math.round(amount * open * (crit ? CRIT.times : 1) * (back ? BACK.times : 1) * (this.nine && t.hunt > 0 ? MOVES.marca.weak + this.might.weak : 1) * (t.ashen ? ASH.punhado.weak : 1) * (isFoe(t) && t.bond ? BOND.take : 1) * this.might.power);
    const before = this.fervor;
    // A porta do golem leva quase todo golpe que vem de frente; pelas costas, ou com ele aberto, vai inteiro.
    const door = isFoe(t) && !t.bare && !back && t.state !== 'aparado' && t.state !== 'derrubado' && t.state !== 'ar' && Math.abs(wrapAngle(toward(t, this.hero) - t.heading)) < DOOR.arc ? FOES[t.kind].door : undefined;
    if (door !== undefined) { damage = Math.max(1, Math.round(damage * door)); this.events.push({ type: 'porteira', foe: t as Foe, heading }); }
    t.life -= isFoe(t) ? this.chip(t, damage) : damage;
    // Ninguém o derruba: chegando ao fim da conta dele, é ele que acaba a luta.
    if (isFoe(t) && t.kind === 'cientista') t.life = Math.max(t.life, t.most * DOOM.below * 0.999);
    if (isFoe(t) && t.scald !== undefined) t.scald += damage;
    this.streak.n++;
    this.streak.left = FERVOR.left;
    if (this.fervor > before) this.events.push({ type: 'fervor', level: this.fervor });
    this.events.push({ type: 'acerto', x: t.x, z: t.z, y: isFoe(t) ? FOES[t.kind].chest + t.y : 2, heading, damage, heavy, magic, crit, back, target: t });
    if (stop) this.frozen = Math.max(this.frozen, heavy ? STOP.heavy : STOP.light);
    if (isFoe(t)) {
      if (t.post && calm(t)) this.rouse(t.post.pack);
      const force = (FOES[t.kind].tough ? 0.35 : 1) * (heavy ? 6.5 : 4);
      t.push = { x: Math.sin(heading) * force, z: Math.cos(heading) * force };
      if (t.life > 0 && FOES[t.kind].chief) return;
      if (isHeir(t.kind)) { this.surrender(t); return; }
      if (t.life <= 0) {
        t.state = 'morto';
        t.t = 0;
        this.gain(this.nine ? REAPED : 6);
        if (this.hero.life > 0) this.hero.life = Math.min(this.might.life, this.hero.life + this.might.thirst);
        this.events.push({ type: 'morte', foe: t });
        const { coins, sparks, loot, chance, rare, count = 1 } = SPOILS[t.kind], gain = this.tier.gain * (t.post?.round.gain ?? 1);
        this.leaveLoot(t, { coins: Math.round(coins * gain * this.might.gain * (0.8 + 0.4 * this.luck())), sparks: Math.round(sparks * gain * this.might.gain), loot: rare && this.luck() < rare[1] ? rare[0] : this.luck() < chance ? loot : null, count }, !!t.post);
        const charm = t.post && charmAt(t.post.round.id);
        if (charm && this.charmed() < CHARMS[charm].from!.chance) this.leaveLoot({ x: t.x + 0.7, z: t.z - 0.4 }, { coins: 0, sparks: 0, loot: null, count: 1, charm }, true);
        if (t.post) this.fell(t.post);
      } else if (t.state === 'ar') {
        // No ar, o leve segura e o pesado crava.
        t.push = { x: Math.sin(heading) * 0.8, z: Math.cos(heading) * 0.8 };
        if (heavy) { t.vy = AIR.slam; t.slam = true; t.drift = 1; } else if (!t.slam) t.vy = Math.max(t.vy, AIR.keep * (t.drift < 1 ? 0.5 : 1));
      } else if (this.nine && (t.state === 'aparado' || t.state === 'derrubado')) {
        // De guarda aberta, ou no chão, ele só apanha: aquilo acaba na hora dele.
      } else if (this.nine && !this.stern && t.state === 'golpe' && t.t > blowOf(t).from * 0.35) {
        // Já no meio do golpe, corte comum não o para: é hora do chute, de aparar ou de sair.
      } else if (this.nine && this.stern && t.hard <= 0 && (!FOES[t.kind].tough || heavy)) {
        t.state = 'ferido';
        t.t = 0;
      } else if (t.hard <= 0 && (!FOES[t.kind].tough || heavy)) {
        t.fed++;
        if (t.fed >= Math.max(2, Math.round(FOES[t.kind].grit / this.nerve)) && !heavy) {
          // Cansou de apanhar: firma o pé e revida. O golpe dele acende como os outros, e se apara como os outros.
          Object.assign(t, { fed: 0, hard: REACT.hard, feint: 0, leap: 0, blow: 0, state: 'golpe', t: Math.max(0, FOES[t.kind].from - REACT.windup), struck: false, heading: toward(t, this.hero), push: { x: 0, z: 0 } });
          this.events.push({ type: 'revida', foe: t });
        } else { t.state = 'ferido'; t.t = 0; }
      }
      return;
    }
    if (t.state === 'joelhos') return;
    if (!this.nine) t.hurt += damage;
    if (t.life > 0 && t.hurt >= t.guard.poise && t.y <= 0) { t.hurt = 0; this.turnBoss(t, 'joelhos'); this.events.push({ type: 'joelhos' }); }
  }

  /** Há um poste aceso perto? Onde não há postes, conta como se houvesse. */
  lamplit(at: Spot): boolean { const all = this.place.land?.lamps ?? []; return !all.length || all.some((l, i) => this.lit[i] !== false && distance(l, at) < GLOOM.reach); }
  /** Ele está com o pé num buraco de escuro? */
  get sunk(): boolean { return this.holes.some((o) => distance(o, this.hero) < o.r); }
  /** Os buracos se fecham, e a lanterna reacende o poste em que encosta. Sem o Apagador de pé, todos voltam. */
  private gloom(dt: number): void {
    for (const o of this.holes) o.t -= dt;
    for (let i = this.holes.length; i--;) if (this.holes[i]!.t <= 0) this.holes.splice(i, 1);
    const all = this.place.land?.lamps ?? [];
    this.snuffed += dt;
    if (!all.length || !this.lit.includes(false)) return;
    const awake = this.foes.some((f) => f.kind === 'apagador' && f.state !== 'morto' && !calm(f));
    all.forEach((l, i) => { if (this.lit[i] !== false || (awake && (this.hero.life <= 0 || distance(l, this.hero) > GLOOM.touch))) return; this.lit[i] = true; this.events.push({ type: 'poste', lamp: i, on: true, x: l.x, z: l.z }); });
  }
  /**
   * Quanto do golpe chega ao corpo. No escuro o Apagador quase não sente. Quem tem cristais protege o corpo com eles: o golpe vai para o mais perto de quem bate, e o corpo
   * só leva a casca dele.
   */
  private chip(t: Foe, damage: number): number {
    const { gems, swims, hide } = FOES[t.kind];
    if (t.kind === 'apagador' && t.state !== 'aparado' && !this.lamplit(t)) { this.events.push({ type: 'abafou', foe: t }); return Math.max(1, Math.round(damage * GLOOM.take)); }
    if (hide && t.state !== 'aparado') { this.events.push({ type: 'abafou', foe: t }); return Math.max(1, Math.round(damage * hide)); }
    if (swims && !t.dry) { this.events.push({ type: 'abafou', foe: t }); return Math.max(1, Math.round(damage * swims)); }
    if (!gems || !t.gems.some((v) => v > 0)) return damage;
    const dx = this.hero.x - t.x, dz = this.hero.z - t.z, side = dx * Math.cos(t.heading) - dz * Math.sin(t.heading), front = dx * Math.sin(t.heading) + dz * Math.cos(t.heading), far = (i: number) => Math.hypot(gems.at[i]![0] - side, gems.at[i]![2] - front);
    const near = t.gems.map((_, i) => i).filter((i) => t.gems[i]! > 0).sort((a, b) => far(a) - far(b))[0]!;
    this.crackGem(t, near, damage);
    return Math.max(1, Math.round(damage * gems.shell));
  }
  /** Bate num cristal. Partido, ele cambaleia; partido o último, cai aberto. */
  private crackGem(t: Foe, i: number, damage: number): void {
    const gems = FOES[t.kind].gems!, [side, up, front] = gems.at[i]!;
    if ((t.gems[i] = Math.max(0, t.gems[i]! - damage)) > 0) return;
    const left = t.gems.filter((v) => v > 0).length, c = Math.cos(t.heading), s = Math.sin(t.heading);
    this.events.push({ type: 'cristal', foe: t, gem: i, left, x: t.x + side * c + front * s, y: up, z: t.z - side * s + front * c });
    // Já aberto, ou de pés firmes, o cristal se parte e ele aguenta. O último derruba sempre.
    if (left && (t.firm > 0 || t.state === 'aparado')) return;
    Object.assign(t, { posture: 0, open: left ? gems.daze : gems.open, blow: 0, breaks: t.breaks + 1 });
    this.shift(t, 'aparado');
  }

  /** A guarda pegou o golpe: abre a de quem bateu, e por um instante dá para revidar. */
  private deflect(act: HeroAct & { kind: 'aparo' }, by: Foe | Boss): void {
    const h = this.hero, heading = toward(h, by);
    act.done = true;
    act.t = 0;
    h.heading = heading;
    h.safe = Math.max(h.safe, PARRY.safe);
    h.dash = 0;
    h.moon = Math.min(this.might.tank, h.moon + PARRY.moon);
    h.opening = { target: by, left: RIPOSTE.within };
    this.frozen = Math.max(this.frozen, STOP.heavy);
    this.slow = Math.max(this.slow, PARRY.slow);
    this.events.push({ type: 'aparou', x: h.x + Math.sin(heading) * 0.7, z: h.z + Math.cos(heading) * 0.7, heading, target: by });
    if (isFoe(by)) { by.push = { x: Math.sin(heading) * 2.2, z: Math.cos(heading) * 2.2 }; this.shift(by, 'aparado'); return; }
    by.hurt += PARRY.poise;
    if (by.hurt >= by.guard.poise) { by.hurt = 0; this.turnBoss(by, 'joelhos'); this.events.push({ type: 'joelhos' }); } else this.turnBoss(by, 'aparada');
  }

  /** Tenta ferir o herói. Na investida e logo depois de um golpe levado, não pega. `by` é quem deu o golpe; `sure`, se nem aparar nem a guarda o seguram. */
  private strike(damage: number, heading: number, by?: Foe | Boss, sure = false): void {
    const h = this.hero;
    // Nem golpe nem mordida passa por dentro de um penhasco.
    if (by && this.place.land?.parted?.(by, h)) return;
    if (by && !sure && h.life > 0 && h.act?.kind === 'aparo' && (h.act.done || h.act.t < h.act.window) && Math.abs(wrapAngle(toward(h, by) - h.heading)) < PARRY.arc) { this.deflect(h.act, by); return; }
    if (h.act?.kind === 'investida' && h.safe > 0 && !h.act.evaded && h.life > 0) {
      h.act.evaded = true;
      this.slow = EVADE.time;
      h.dash = 0;
      this.chain.count = 0;
      h.moon = Math.min(this.might.tank, h.moon + EVADE.moon);
      this.events.push({ type: 'esquiva' });
    }
    if (h.safe > 0 || h.life <= 0 || this.stage === 'vitoria' || this.stage === 'vencido') return;
    damage = Math.round(damage * this.might.taken * (by && isFoe(by) && !duelOf(by.kind) ? this.tier.harm * (by.post?.round.harm ?? 1) : 1) * (this.nine ? (by && isFoe(by) ? HARSH.foe : HARSH.boss) : 1));
    if (this.nine && this.stands(damage, heading, sure ? undefined : by)) return;
    h.life = Math.max(0, h.life - damage);
    this.streak.n = 0;
    h.safe = 0.75;
    h.act = h.life > 0 ? { kind: 'ferido', t: 0 } : { kind: 'caido', t: 0 };
    this.frozen = Math.max(this.frozen, 0.06);
    this.events.push({ type: 'ferido', damage, heading });
    if (by && isFoe(by) && h.life > 0) this.touch(FOES[by.kind].touch);
    // O calor que ele tira do herói fica com ele.
    if (by && isFoe(by) && by.kind === 'herdeiro-neve') { by.life = Math.min(by.most, by.life + by.most * HEIR.fire.steal); this.events.push({ type: 'roubou', foe: by }); }
    if (h.life <= 0) { this.events.push({ type: 'queda' }); this.enter('derrota'); }
  }

  /** Há um mareante de pé por perto? */
  get ebbing(): boolean { return this.foes.some((f) => f.kind === 'mareante' && f.state !== 'morto' && f.state !== 'vigia' && distance(f, this.hero) < EBB.reach); }
  /** O que o golpe de um bicho deixa nele, conforme a terra de onde o bicho é. */
  private touch(what: Touch | undefined): void {
    const h = this.hero;
    if (what === 'gelo' && !this.might.warm) { h.chill = TOUCH.gelo.time; this.events.push({ type: 'gelou' }); }
    else if (what === 'brasa') { h.burn = TOUCH.brasa.time; this.events.push({ type: 'pegou' }); }
    else if (what === 'chuva') { h.moon = Math.max(0, h.moon - TOUCH.chuva.moon); this.events.push({ type: 'encharcou' }); }
    // A maré prende o passo, e empurra para mais longe tudo o que já estava voltando.
    else if (what === 'mare') { h.chill = Math.max(h.chill, TOUCH.mare.time); if (this.nine) for (const m of MOVE_NAMES) if (h.moves[m] > 0) h.moves[m] = Math.min(MOVES[m].rest, h.moves[m] + TOUCH.mare.late); this.ashes.delay(TOUCH.mare.late); this.events.push({ type: 'marulhou' }); }
  }
  /** A brasa fere aos poucos, e sozinha não derruba ninguém. Pisar na água a apaga. */
  private smoulder(dt: number): void {
    const h = this.hero, { tick, share } = TOUCH.brasa, before = Math.ceil(h.burn / tick);
    if (h.burn <= 0) return;
    h.burn = this.place.land?.wading?.(h.x, h.z) ? 0 : Math.max(0, h.burn - dt);
    if (h.life <= 1 || Math.ceil(h.burn / tick) === before) return;
    const damage = Math.min(h.life - 1, Math.max(1, Math.round(share * this.might.life)));
    h.life -= damage;
    this.events.push({ type: 'ardeu', damage });
  }

  /** Leva o golpe sem parar o que faz: guardando de frente, enchendo a lâmina da caça ou correndo no encalço. Fere igual. */
  private stands(damage: number, heading: number, by?: Foe | Boss): boolean {
    const h = this.hero, { act } = h, ash = Ashes.stands(act, by ? wrapAngle(toward(h, by) - h.heading) : null), guard = act?.kind === 'guarda' && !!by && h.moon >= GUARD.cost - this.might.guard && Math.abs(wrapAngle(toward(h, by) - h.heading)) < GUARD.arc;
    if (h.life <= damage || !(guard || (act?.kind === 'skill' && ((act.move === 'caca' && act.t < MOVES.caca.to) || (act.move === 'encalco' && act.t < act.run))) || ash !== null)) return false;
    if (ash !== null) damage = Math.max(1, Math.round(damage * ash));
    h.life -= damage;
    h.safe = 0.3;
    if (guard) h.moon -= GUARD.cost - this.might.guard;
    this.events.push({ type: 'segurou', heading }, { type: 'ferido', damage, heading });
    return true;
  }

  // ----------------------------------------------------------------------------------------------------------- magias

  private release(spell: Spell, orders: Orders): void {
    // Com a mira, as magias caem onde ela está.
    const h = this.hero, id = ++this.ids, mark = this.spot(orders, 8.5), from = mark ?? h;
    if (spell === 'crescente') {
      // Com a lâmina acesa saem três, em leque.
      for (const off of h.lit > 0 ? [0, -0.42, 0.42] : [0]) this.loose(h.heading + off, h, 0.9);
    } else if (spell === 'constelacao') {
      const s = SPELLS.constelacao, near = this.target.filter((t) => distance(h, t) - radiusOf(t) < s.reach).sort((a, b) => distance(from, a) - distance(from, b)), marks: { target: Foe | Boss; dx: number; dz: number; up: number }[] = [];
      for (const target of near.slice(0, s.most)) marks.push({ target, dx: 0, dz: 0, up: isFoe(target) ? 2.4 : 5 });
      // Num alvo só, como a chefe, a constelação inteira se fecha em volta dele.
      if (near.length === 1 && !isFoe(near[0]!)) for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.6; marks.push({ target: near[0]!, dx: Math.sin(a) * 1.9, dz: Math.cos(a) * 1.9, up: 2.4 + ((i * 7) % 4) * 0.8 }); }
      const stars = { id, t: 0, marks };
      this.stars.push(stars);
      this.events.push({ type: 'constelacao', stars });
    } else if (spell === 'encanto') {
      h.lit = SPELLS.encanto.time;
      this.events.push({ type: 'encanto' });
    } else if (spell === 'eclipse') {
      // Abre no meio de quem está junto; sem ninguém, à frente dele.
      const near = this.target.filter((t) => distance(h, t) < 9).sort((a, b) => crowd(this.target, b) - crowd(this.target, a) || distance(h, a) - distance(h, b)), first = near[0], pack = first ? this.target.filter((t) => distance(t, first) < SPELLS.eclipse.radius) : [];
      const well: Well = mark ? { id, t: 0, fed: 0, saw: false, ...mark } : pack.length ? { id, t: 0, fed: 0, saw: false, x: pack.reduce((s, t) => s + t.x, 0) / pack.length, z: pack.reduce((s, t) => s + t.z, 0) / pack.length } : { id, t: 0, fed: 0, saw: false, x: h.x + Math.sin(h.heading) * 3.5, z: h.z + Math.cos(h.heading) * 3.5 };
      this.wells.push(well);
      this.events.push({ type: 'eclipse', well });
    } else {
      // Cai no inimigo mais perto de onde ele olha; sem nenhum, quatro metros à frente.
      const list = this.target.filter((t) => distance(h, t) < 10).sort((a, b) => crowd(this.target, b) - crowd(this.target, a) || distance(h, a) - distance(h, b)), at = mark ?? list[0] ?? { x: h.x + Math.sin(h.heading) * 4, z: h.z + Math.cos(h.heading) * 4 };
      // Perto de um eclipse aberto, ela cai no meio dele, e mais depressa.
      const well = this.wells.find((w) => distance(w, at) < 5.5), moon: Moon = well ? { id, x: well.x, z: well.z, t: SPELLS.lua.fall * 0.45, total: true } : { id, x: at.x, z: at.z, t: 0 };
      if (well) this.events.push({ type: 'uniao', union: 'total', x: well.x, z: well.z });
      this.moons.push(moon);
      this.events.push({ type: 'lua', moon });
    }
  }

  private power(spell: Spell): number { return this.might.magic * this.might.spell[spell]; }

  private magic(dt: number): void {
    for (const c of this.shots) {
      const s = c.kind === 'fenda' ? RIFT : SPELLS.crescente, from = { x: c.x, z: c.z }, go = s.speed * dt;
      c.t += dt;
      c.x += Math.sin(c.heading) * go;
      c.z += Math.cos(c.heading) * go;
      const well = c.kind === 'crescente' && !c.free ? this.wells.find((w) => distance(w, c) < 1.7) : null;
      if (well) { well.fed = Math.min(3, well.fed + 1); c.t = 99; this.events.push({ type: 'uniao', union: 'mare', x: well.x, z: well.z }); continue; }
      for (const t of this.target) {
        if (c.hit.has(t)) continue;
        // No espaço dela: quanto o alvo está à frente do ponto de partida, e quanto está de lado.
        const rx = t.x - from.x, rz = t.z - from.z, ahead = rx * Math.sin(c.heading) + rz * Math.cos(c.heading), side = Math.abs(rx * Math.cos(c.heading) - rz * Math.sin(c.heading)), r = radiusOf(t);
        if (side < s.half + r && ahead > -r - 0.4 && ahead < go + r + 0.4) { c.hit.add(t); this.wound(t, s.damage * (c.kind === 'fenda' ? this.edge * this.might.heavy : this.power('crescente')), c.heading, c.kind === 'fenda', true); if (c.kind === 'crescente') t.mark = MARK.time; else if (t.mark > 0) this.shatter(t); }
      }
    }
    this.shots = this.shots.filter((c) => c.t < (c.kind === 'fenda' ? RIFT : SPELLS.crescente).life);
    for (const e of this.echoes) {
      e.t += dt;
      if (e.t < ARTS.eco.fuse) continue;
      this.events.push({ type: 'eco-corta', echo: e });
      for (const t of this.target) if (distance(t, e) - radiusOf(t) < ARTS.eco.radius) { this.slice(t, ARTS.eco.damage * this.might.heavy, distance(t, e) > 0.05 ? toward(e, t) : e.heading, true, false); t.mark = MARK.time; }
    }
    this.echoes = this.echoes.filter((e) => e.t < ARTS.eco.fuse);
    this.fly(dt);
    for (const w of this.wells) this.swallow(w, dt);
    this.wells = this.wells.filter((w) => w.t < SPELLS.eclipse.hold);
    for (const s of this.stars) {
      s.t += dt;
      if (s.t < SPELLS.constelacao.fuse) continue;
      this.events.push({ type: 'estouro', stars: s });
      for (const m of s.marks) if (m.target.life > 0) {
        // Em quem já estava marcado, a estrela acha a lua: fere mais, e salta para o mais perto que não estava.
        const met = m.target.mark > 0, power = SPELLS.constelacao.damage * this.power('constelacao') * (isFoe(m.target) ? 1 : 0.8), at = { x: m.target.x, z: m.target.z };
        this.wound(m.target, power * (met ? 1.6 : 1), toward(this.hero, m.target), false, true);
        m.target.mark = met ? 0 : MARK.time;
        if (!met) continue;
        this.events.push({ type: 'uniao', union: 'conjuncao', ...at });
        const next = this.target.filter((t) => t !== m.target && distance(t, at) < 6).sort((a, b) => distance(a, at) - distance(b, at))[0];
        if (next) { this.wound(next, power * 0.7, toward(at, next), false, true, false); next.mark = MARK.time; }
      }
    }
    this.stars = this.stars.filter((s) => s.t < SPELLS.constelacao.fuse);
    for (const m of this.moons) {
      m.t += dt;
      if (m.t < SPELLS.lua.fall) continue;
      this.events.push({ type: 'impacto-lua', moon: m });
      if (m.total) for (const w of this.wells) if (distance(w, m) < 1) w.t = Math.max(w.t, SPELLS.eclipse.hold - 1e-6);
      for (const t of this.target) if (distance(m, t) - radiusOf(t) < SPELLS.lua.radius + (m.total ? 1.6 : 0)) this.wound(t, SPELLS.lua.damage * (m.total ? 1.5 : 1) * this.power('lua'), distance(m, t) > 0.05 ? toward(m, t) : this.hero.heading, true, true);
    }
    this.moons = this.moons.filter((m) => m.t < SPELLS.lua.fall);
  }

  /** Um passo do eclipse: puxa, fere de tempo em tempo e, no fim, estoura. */
  private swallow(w: Well, dt: number): void {
    const s = SPELLS.eclipse, before = Math.floor(w.t / s.tick), inside = this.target.filter((t) => distance(t, w) - radiusOf(t) < s.radius);
    w.t += dt;
    const over = w.t >= s.hold, bite = !over && Math.floor(w.t / s.tick) > before;
    for (const t of inside) {
      const d = distance(t, w);
      // Ela é grande demais para ser puxada, e quem é duro vem devagar.
      if (isFoe(t) && d > 0.5) { const go = Math.min(d - 0.5, s.pull * (FOES[t.kind].tough ? 0.4 : 1) * dt); t.x += ((w.x - t.x) / d) * go; t.z += ((w.z - t.z) / d) * go; }
      if (bite) this.wound(t, s.nip * (w.saw ? 3 : 1) * this.power('eclipse'), toward(t, w), false, true, false);
      if (over) this.wound(t, s.damage * (1 + 0.25 * w.fed) * this.power('eclipse'), d > 0.05 ? toward(w, t) : this.hero.heading, true, true);
    }
    if (!over) return;
    this.events.push({ type: 'colapso', well: w });
    // Cada crescente que ele engoliu volta em várias, para todos os lados.
    const n = w.fed ? 4 + 2 * w.fed : 0;
    for (let i = 0; i < n; i++) this.loose((i / n) * TAU + 0.3, w, 0.6, true);
  }

  // --------------------------------------------------------------------------------------------------------- inimigos

  private get tier(): Tier { const { land, tier } = this.place, { x, z } = this.hero; return (this.closed ? null : land?.tier?.(x, z)) ?? tier ?? { life: 1, harm: 1, gain: 1 }; }
  private get nerve(): number { return this.tier.nerve ?? 1; }

  /** A vida inteira de um deles, nesta terra. */
  private full(kind: FoeKind, round = 1): number { return Math.round(FOES[kind].life * (duelOf(kind) ? 1 : this.tier.life) * round * (this.nine ? HARSH.life : 1)); }
  private spawn(kind: FoeKind, at: Spot): Foe {
    const foe: Foe = { id: ++this.ids, kind, x: at.x, z: at.z, heading: toward(at, this.hero), speed: 0, life: this.full(kind), most: this.full(kind), blow: 0, spot: null, state: 'nasce', firm: 0, breaks: 0, t: 0, rest: 0.5 + this.roll(), struck: false, y: 0, vy: 0, slam: false, mark: 0, fed: 0, hard: 0, feint: 0, leap: 0, posture: 0, calm: 9, hunt: 0, weary: 0, down: 0, drift: 1, open: PARRY.daze, gems: (FOES[kind].gems?.at ?? []).map(() => FOES[kind].gems!.life * this.full(kind)), bond: 0, sung: kind === 'druida' ? 1.5 + 2 * this.roll() : 0, push: { x: 0, z: 0 }, side: this.roll() < 0.5 ? -1 : 1 };
    // Um mestre de arma se apresenta antes de vir.
    if (duelOf(kind)) foe.rest = 1.7;
    this.foes.push(foe);
    this.events.push({ type: 'nasce', foe });
    return foe;
  }

  /** Onde fica o espantalho do treino, se há um nesta terra. Ele está sempre inteiro, no mesmo lugar, e não luta com ninguém. */
  dummy: (Spot & { readonly heading: number }) | null = null;
  private drill(): void {
    const at = this.roaming ? this.dummy : null, mine = this.foes.find((f) => f.kind === 'boneco');
    if (!at || distance(at, this.hero) > ROUND.hide) { if (mine) this.foes = this.foes.filter((f) => f !== mine); return; }
    const f = mine ?? this.spawn('boneco', at);
    Object.assign(f, { x: at.x, z: at.z, heading: at.heading, state: 'vigia', life: f.most, posture: 0, y: 0, vy: 0, drift: 1, slam: false, fed: 0, mark: 0, hunt: 0, weary: 0, down: 0 });
  }
  /** Lua cheia e todas as skills de volta: no treino, a próxima tentativa não espera. */
  refill(): void { const h = this.hero; h.moon = this.might.tank; h.dash = 0; for (const m of MOVE_NAMES) h.moves[m] = 0; this.ashes.refill(); }

  private moveFoe(f: Foe, dt: number): void {
    if (f.kind === 'boneco') { f.t += dt; const slow = Math.exp(-6 * dt); f.push.x *= slow; f.push.z *= slow; return; }
    const h = this.hero, k = FOES[f.kind], before = { x: f.x, z: f.z }, was = f.t;
    f.t += dt;
    // O empurrão do golpe acaba sozinho.
    const slow = Math.exp(-9 * dt);
    let dx = (f.push.x * (1 - slow)) / 9, dz = (f.push.z * (1 - slow)) / 9;
    f.push.x *= slow;
    f.push.z *= slow;
    f.mark = Math.max(0, f.mark - dt);
    f.hard = Math.max(0, f.hard - dt);
    f.hunt = Math.max(0, f.hunt - dt);
    if (f.ashen) f.ashen = Math.max(0, f.ashen - dt);
    f.weary = Math.max(0, f.weary - dt);
    f.firm = Math.max(0, f.firm - dt);
    f.calm += dt;
    if (f.slip) f.slip = Math.max(0, f.slip - dt);
    if (f.brace) f.brace = Math.max(0, f.brace - dt);
    if (f.truce) { this.wait(f, dt); return; }
    if (isHeir(f.kind)) this.craft(f, dt);
    if (f.drag) this.haul(f, dt);
    if (f.kind === 'cientista' && !f.doom && f.life <= f.most * DOOM.below && f.state !== 'morto' && h.life > 0) this.condemn(f);
    if (f.calm > POSTURE.wait) f.posture = Math.max(0, f.posture - POSTURE.back * dt);
    let speed = 0;
    if (f.y > 0) {
      f.vy -= AIR.fall * f.drift * dt;
      f.y = Math.max(0, f.y + f.vy * dt);
      if (f.y === 0) {
        f.vy = 0;
        f.drift = 1;
        if (f.state === 'ar') this.shift(f, f.open > PARRY.daze ? 'aparado' : 'ferido');
        if (f.slam) {
          f.slam = false;
          this.events.push({ type: 'baque', x: f.x, z: f.z });
          for (const o of this.target) if (o !== f && distance(o, f) - radiusOf(o) < AIR.radius) this.wound(o, AIR.splash * this.edge, toward(f, o), true, false, false);
        }
      }
    }
    if (f.state === 'nasce') { if (f.t >= RISE) this.shift(f, f.post ? 'vigia' : 'anda'); }
    else if (f.state === 'vigia') {
      f.heading = turnTo(f.heading, f.post!.look + 0.55 * Math.sin(f.t * 0.45 + f.id), 1.6 * dt);
      // Quem avisa primeiro se levanta e ruge. Os outros vêm.
      if (h.life > 0 && distance(f, h) < (k.sight ?? ROUND.sight)) { if (k.warn && distance(f, h) > k.radius + 2.2) { this.shift(f, 'avisa'); this.events.push({ type: 'avisa', foe: f }); } else this.rouse(f.post!.pack); }
    } else if (f.state === 'avisa') {
      f.heading = turnTo(f.heading, toward(f, h), 4 * dt);
      const away = distance(f, h);
      if (away < k.radius + 1.8 && h.life > 0) this.rouse(f.post!.pack);
      else if (f.t >= k.warn!) { if (away < k.sight! && h.life > 0) this.rouse(f.post!.pack); else this.shift(f, 'vigia'); }
    } else if (f.state === 'retorna') {
      const post = f.post!, left = distance(f, post);
      f.heading = turnTo(f.heading, toward(f, post), 7 * dt);
      speed = k.speed * 0.85;
      dx += Math.sin(f.heading) * Math.min(left, speed * dt);
      dz += Math.cos(f.heading) * Math.min(left, speed * dt);
      // Em casa, inteiro de novo. Quem insiste perto dele antes disso acorda o grupo outra vez.
      if (left < 0.4 || f.t > 12) { f.life = f.most; f.posture = 0; f.gems = f.gems.map(() => k.gems!.life * f.most); this.shift(f, 'vigia'); }
      else if (h.life > 0 && distance(h, f) < (k.sight ?? ROUND.sight) * 0.6 && distance(h, post) < (k.leash ?? ROUND.leash) * 0.8) this.rouse(post.pack);
    }
    else if (f.state === 'ferido') { if (f.t >= HURT) this.shift(f, 'anda'); }
    else if (f.state === 'derrubado') { if (f.t >= f.down) { f.rest = Math.max(f.rest, k.rest * 0.5); this.shift(f, f.open > PARRY.daze ? 'aparado' : 'anda'); } }
    else if (f.state === 'aparado') {
      if (f.t >= f.open) {
        // Quem é grande não aceita ser posto no chão duas vezes seguidas: levanta firme, e já vem com o troco.
        const broken = f.open > PARRY.daze, firm = broken ? steadfast(f.kind) : 0;
        f.open = PARRY.daze;
        f.rest = firm ? FIRM.answer : k.rest * 0.6;
        if (firm) { f.firm = firm; this.events.push({ type: 'firmou', foe: f }); }
        this.shift(f, 'anda');
      }
    }
    else if (f.state === 'golpe') {
      const b = blowOf(f), top = feintAt(b.from), wolf = isWolf(f.kind), swing = k.turn ? k.turn * 1.15 : 6;
      if (f.feint > 0 && f.t > top) { f.feint = Math.max(0, f.feint - (f.t - top)); f.t = top; f.heading = turnTo(f.heading, toward(f, h), 6 * dt); f.leap = clamp(distance(f, h) - b.reach, 0, FEINT.leap); }
      // Até o meio do preparo ele ainda mira; depois, quem sai da frente escapa.
      if (f.t < b.from * 0.62) f.heading = turnTo(f.heading, toward(f, h), (b.shape === 'cauda' ? 0 : b.shape === 'baque' ? Math.min(3.4, swing) : swing) * dt);
      // No corte ele se joga para a frente, até encostar. O bote do lobo começa antes e vai mais longe.
      const a = b.from - (wolf ? 0.2 : 0.14), part = b.shape ? 0 : (clamp((f.t - a) / (b.to - a), 0, 1) - clamp((was - a) / (b.to - a), 0, 1)) * (b.lunge + f.leap);
      if (part > 0 && distance(f, h) > k.radius + HERO.radius + 0.4) { dx += Math.sin(f.heading) * part; dz += Math.cos(f.heading) * part; }
      if (b.shape === 'carga' && f.t > b.from && was < b.to) {
        // Corre reto. Se o chão não deixa, bateu de cabeça: fica tonto.
        const step = (b.run! * (Math.min(f.t, b.to) - Math.max(was, b.from))) / (b.to - b.from);
        dx += Math.sin(f.heading) * step;
        dz += Math.cos(f.heading) * step;
        speed = b.run! / (b.to - b.from);
        const next = this.settle(before, { x: before.x + dx, z: before.z + dz }, k.radius), gone = (next.x - before.x) * Math.sin(f.heading) + (next.z - before.z) * Math.cos(f.heading);
        if (!f.struck && distance(next, h) < k.radius + HERO.radius + b.reach) { f.struck = true; this.strike(this.force(f), f.heading, f); }
        if (step > 0.02 && gone < step * 0.3 && (f.state as string) === 'golpe') {
          f.open = CRASH; this.shift(f, 'aparado'); this.events.push({ type: 'trombou', foe: f });
          // De cabeça na parede, o cristal mais à frente não aguenta.
          const front = f.gems.map((_, i) => i).filter((i) => f.gems[i]! > 0).sort((a, b) => k.gems!.at[b]![2] - k.gems!.at[a]![2])[0];
          if (front !== undefined) this.crackGem(f, front, Infinity);
        }
      } else if (b.shape === 'baque') {
        const lock = b.from * 0.62;
        if (f.t >= lock && was < lock) { f.spot = b.leap ? this.place.land?.steady?.(h) ?? { x: h.x, z: h.z } : { x: f.x + Math.sin(f.heading) * b.ahead!, z: f.z + Math.cos(f.heading) * b.ahead! }; this.events.push({ type: 'alvo', ...f.spot, radius: b.radius!, time: b.from - lock }); }
        // No ar ele passa por cima do que faltar de chão.
        if (b.leap && f.spot && f.t > lock && was < b.from) { const k = Math.min(1, (f.t - Math.max(was, lock)) / Math.max(1e-6, b.from - Math.max(was, lock))); f.x += (f.spot.x - f.x) * k; f.z += (f.spot.z - f.z) * k; f.speed = 0; if (f.t < b.from) return; before.x = f.x; before.z = f.z; }
        if (f.t >= b.from && was < b.from && f.spot) {
          const full = h.life;
          this.events.push({ type: 'pancada', ...f.spot, radius: b.radius!, ...(k.clan === 'obscuro' && { dark: true }) });
          if (distance(f.spot, h) < b.radius! + HERO.radius * 0.6) this.strike(this.force(f), distance(f, h) > 0.05 ? toward(f, h) : f.heading, f, true);
          if (b.crack) for (let i = 0; i < b.crack; i++) { const s = { x: f.spot.x + Math.sin(f.heading) * (1.7 + i * 1.7), z: f.spot.z + Math.cos(f.heading) * (1.7 + i * 1.7) }; this.omens.push({ wait: i * 0.11, spots: () => [s], radius: 1.05, fuse: 0.42, damage: this.spill(b.damage * 0.7 * this.temper(f)) }); }
          if (b.hole) { this.holes.push({ ...f.spot, r: b.radius! * 0.86, t: b.hole }); this.events.push({ type: 'buraco', ...f.spot, radius: b.radius! * 0.86, time: b.hole }); }
          if (b.stuck) {
            for (const s of this.place.land?.crack?.(f.spot, f, f.life < f.most * KEEPER_WAY.rage ? 2 : 1) ?? []) this.events.push({ type: 'racha', x: s.x, z: s.z });
            if (h.life === full && (f.state as string) === 'golpe') { f.open = b.stuck; this.shift(f, 'aparado'); this.events.push({ type: 'prendeu', foe: f }); }
          }
        }
      } else if (b.shape === 'raiz') {
        // Marca o chão onde ele está, e as raízes saem ali: quem continua andando já saiu.
        const lock = b.from * 0.4;
        if (f.t >= lock && was < lock) { f.spot = { x: h.x, z: h.z }; this.events.push({ type: 'alvo', ...f.spot, radius: b.radius!, time: b.from - lock }); }
        if (f.t >= b.from && was < b.from && f.spot) {
          this.events.push({ type: 'raizes', ...f.spot, radius: b.radius!, water: k.touch === 'mare' });
          const before = h.life;
          if (distance(f.spot, h) < b.radius! + HERO.radius * 0.5) this.strike(this.force(f), toward(f, h), f, true);
          if (h.life > 0 && h.life < before) { h.snare = SNARE.time; this.events.push({ type: 'enraizou', water: k.touch === 'mare' }); }
        }
      } else if (b.shape === 'cauda') {
        // Pega em volta, menos à frente dele: lá está a cabeça.
        const off = Math.abs(wrapAngle(toward(f, h) - f.heading));
        if (!f.struck && f.t > b.from && was < b.to && distance(f, h) - HERO.radius < b.reach && off > b.arc) { f.struck = true; this.strike(this.force(f), toward(f, h), f, true); }
      } else if (b.shape === 'sopro') {
        if (f.t >= b.from && f.t < b.to) {
          f.heading = turnTo(f.heading, toward(f, h), 0.62 * dt);
          if (Math.floor(f.t / 0.1) !== Math.floor(was / 0.1)) this.events.push({ type: 'sopro', foe: f });
          // Fere a cada terço de segundo quem continua dentro dele.
          if (Math.floor((f.t - b.from) / 0.34) !== Math.floor((was - b.from) / 0.34) && this.reaches(f, b.reach, b.arc)) this.strike(this.force(f), f.heading, f, true);
        }
      } else if (b.shape === 'pisca' || b.shape === 'apaga') {
        // Some onde está e aparece onde quer: atrás dele, ou ao lado do poste aceso mais perto. Quem ouve o estalo tem tempo de se virar e aparar.
        const go = b.from * (b.shape === 'pisca' ? 0.42 : 0.14), lamps = this.place.land?.lamps ?? [], near = b.shape === 'apaga' ? lamps.map((l, i) => ({ ...l, i })).filter((l) => this.lit[l.i] !== false).sort((p, q) => distance(p, f) - distance(q, f))[0] : undefined;
        if (f.t >= go && was < go && (b.shape === 'pisca' || near)) {
          const back = h.heading + Math.PI + (this.roll() - 0.5) * 1.1, want = near ? { x: near.x + Math.sin(toward(near, h)) * 1.2, z: near.z + Math.cos(toward(near, h)) * 1.2 } : { x: h.x + Math.sin(back) * (b.reach * 0.72), z: h.z + Math.cos(back) * (b.reach * 0.72) }, to = this.settle(h, want, k.radius), from = { x: f.x, z: f.z };
          Object.assign(f, to);
          Object.assign(before, to);
          dx = dz = 0;
          f.heading = toward(f, near ?? h);
          this.events.push({ type: 'falha', foe: f, from, to });
        }
        if (b.shape === 'apaga') { if (near) f.heading = turnTo(f.heading, toward(f, near), 8 * dt); if (f.t >= b.from && was < b.from && near && distance(near, f) < 2.6) { this.lit[near.i] = false; this.snuffed = 0; this.events.push({ type: 'poste', lamp: near.i, on: false, x: near.x, z: near.z }); } }
        else if (!f.struck && f.t > b.from && was < b.to && this.reaches(f, b.reach, b.arc)) { f.struck = true; this.strike(this.force(f), f.heading, f); }
      } else if (b.shape === 'passo') {
        const part = clamp((f.t - b.from) / (b.to - b.from), 0, 1) - clamp((was - b.from) / (b.to - b.from), 0, 1);
        if (part > 0) {
          // Ou dá a volta no herói, sem tirar os olhos dele, ou sai de lado, ou para trás.
          if (b.orbit) { const a = toward(h, f) + b.orbit * f.side * part, d = clamp(distance(f, h), 1.5, 2.5); dx += h.x + Math.sin(a) * d - f.x; dz += h.z + Math.cos(a) * d - f.z; f.heading = toward(f, h); }
          else { const a = f.heading + b.veer! * f.side; dx += Math.sin(a) * b.run! * part; dz += Math.cos(a) * b.run! * part; }
          speed = Math.hypot(dx, dz) / dt;
        }
      } else if (b.shape === 'dardo') {
        // Mira até quase soltar.
        if (f.t < b.from * 0.86) f.heading = turnTo(f.heading, toward(f, h), 5 * dt);
        if (b.hang && f.t >= b.from && was < b.from) {
          // As gotas param no ar, em roda, e vêm uma de cada vez.
          const turn = this.roll() * 6.28;
          for (let i = 0, n = b.count!; i < n; i++) { const a = turn + (i / n) * 2 * Math.PI; this.darts.push({ id: ++this.ids, by: f, x: h.x + Math.sin(a) * 3.6, z: h.z + Math.cos(a) * 3.6, heading: a + Math.PI, fast: b.fast!, left: b.reach, damage: this.force(f), struck: false, wait: b.hang + ((i * 4) % n) * 0.13 }); }
          this.events.push({ type: 'dardo', foe: f });
        } else if (f.t >= b.from && was < b.from) {
          for (let i = 0, n = b.count!; i < n; i++) { const a = f.heading + (n > 1 ? (i / (n - 1) - 0.5) * b.fan! : 0); this.darts.push({ id: ++this.ids, by: f, x: f.x + Math.sin(a) * 0.6, z: f.z + Math.cos(a) * 0.6, heading: a, fast: b.fast!, left: b.reach, damage: this.force(f), struck: false }); }
          this.events.push({ type: 'dardo', foe: f });
        }
      } else if (b.shape === 'chuva') {
        if (f.t >= b.from && was < b.from) { for (let i = 0; i < b.count!; i++) this.omens.push({ wait: 0.25 + i * 0.27, spots: () => [{ x: h.x, z: h.z }], radius: 1.15, fuse: 0.72, damage: this.spill(b.damage) }); this.events.push({ type: 'dardo', foe: f }); }
      } else if (b.shape === 'signo') {
        if (f.t < b.from) f.heading = turnTo(f.heading, toward(f, h), 5 * dt);
        // A figura nasce onde ele está, de frente para quem olha: quem conhece o desenho sabe para onde sair.
        if (f.t >= b.from && was < b.from) this.signs.push({ id: ++this.ids, sign: b.sign!, x: h.x, z: h.z, size: b.radius!, t: 0, fuse: b.fuse!, damage: this.spill(b.damage * this.temper(f)), done: false, by: f });
      } else if (b.shape === 'sentenca') {
        f.heading = turnTo(f.heading, toward(f, h), 9 * dt);
        if (h.life <= 0 || f.t > b.to) return;
        if (Math.floor(f.t / DOOM.pulse) !== Math.floor(was / DOOM.pulse) || was === 0) this.events.push({ type: 'mira', foe: f, left: b.from - f.t });
        if (f.t > b.from - DOOM.hold) Object.assign(h, { speed: 0, dash: 0.3, snare: 0.2 });
        if (f.t >= b.from && was < b.from) this.seal(f);
        return;
      } else if (b.shape === 'gancho') {
        if (!f.struck && f.t > b.from && was < b.to && this.reaches(f, b.reach, b.arc)) {
          f.struck = true;
          const before = h.life;
          this.strike(this.force(f), f.heading, f);
          if (h.life > 0 && h.life < before) { f.drag = 0.34; this.events.push({ type: 'fisgou', foe: f }); }
        }
      } else if (b.shape === 'aquece') this.bask(f, was, dt);
      else if (b.shape === 'canto') { if (f.t >= b.from && was < b.from) this.sing(f, b.radius!); }
      else if (!b.shape && !f.struck && f.t > b.from && was < b.to && this.reaches(f, b.reach, b.arc)) { f.struck = true; this.strike(this.force(f), f.heading, f); }
      if (f.chain?.length && f.state === 'golpe' && f.t >= (b.link ?? b.end)) this.follow(f);
      if (f.t >= b.end && f.state === 'golpe') { f.rest = ((k.rest * (f.late ? DUEL.rest : 1) * (0.7 + this.roll() * 0.7)) / this.nerve) * (k.chief && !f.gems.some((v) => v > 0) ? 0.55 : 1); this.shift(f, 'anda'); }
    } else if (f.state === 'anda' && f.post && distance(h, f.post) > (k.leash ?? ROUND.leash)) this.shift(f, 'retorna');
    else if (f.state === 'anda' && duelOf(f.kind)) { const go = this.duel(f, duelOf(f.kind)!, dt); dx += go.x * dt; dz += go.z * dt; speed = Math.hypot(go.x, go.z); }
    else if (f.state === 'anda') {
      f.rest = Math.max(0, f.rest - dt);
      if (f.t > 1.2) f.fed = 0;
      const away = distance(f, h), angle = toward(f, h), busy = this.foes.filter((o) => o.state === 'golpe' && !isSinger(o.kind) && o.kind !== 'mareante').length, singer = isSinger(f.kind) || f.kind === 'mareante', wall = f.bond ? this.foes.find((o) => o.id === f.bond) : undefined, bold = this.boss ? 1 : (this.tier.bold ?? 0) + BOLD[clamp(this.wave, 0, BOLD.length - 1)]!, wolf = isWolf(f.kind);
      // Só quem está na vez chega perto; os outros rodeiam a uns três metros.
      // Enchendo a lâmina da caça ele não sai do lugar: quem é pesado larga o descanso, e mais dois se jogam nele.
      const still = this.nine && h.act?.kind === 'skill' && h.act.move === 'caca' && h.act.t > CUNNING.notice && h.act.t < MOVES.caca.wind;
      if (still && k.tough) f.rest = 0;
      // Lobo não vem de frente enquanto pode esperar: ataca quem está de costas ou ocupado. No máximo dois por vez.
      const sly = !wolf || still || f.t > PACK.wait || Math.abs(wrapAngle(toward(h, f) - h.heading)) > PACK.blind || h.act?.kind === 'golpe' || h.act?.kind === 'skill' || h.act?.kind === 'cinza';
      const turn = singer ? f.rest <= 0 && h.life > 0 : sly && f.rest <= 0 && busy < (wolf ? Math.min(2, bold) : bold) + (still ? CUNNING.rush : 0) && h.life > 0, near = singer ? 7.6 : k.clan === 'cervo' ? (turn ? (f.side > 0 ? 5.4 : k.reach * 0.72) : 5 + (f.id % 3) * 0.6) : wolf ? (turn ? PACK.spring * 0.8 : PACK.ring + (f.id % 3) * PACK.spread) : turn ? k.reach * 0.72 : 3 + (f.id % 3) * 0.45;
      f.heading = turnTo(f.heading, angle, (k.turn ?? 5) * dt);
      const off = Math.abs(wrapAngle(angle - f.heading)), close = away < (wolf ? PACK.spring : k.reach * 0.86), lash = (k.clan === 'dragao' && off > 1.7 && away < 5.2) || (k.clan === 'toco' && off > 1.25 && away < 5.4), aimed = turn && (off < 0.35 || lash), other = lash ? (k.clan === 'toco' ? STUMP_BLOWS.volta : DRAGON_BLOWS.cauda) : aimed ? this.other(f, away, close) : 0;
      if (aimed && (close || other)) {
        f.struck = false;
        f.spot = null;
        f.blow = other;
        f.leap = wolf ? clamp(away - k.radius - HERO.radius - 0.3 - k.lunge, 0, PACK.leap) : 0;
        f.feint = k.clan === 'gente' && this.place.tier && this.roll() < Math.min(FEINT.most, FEINT.chance * this.nerve) ? FEINT.least + FEINT.more * this.roll() : 0;
        // O cervo alterna: uma vez a investida, na outra a galhada de perto.
        if (k.clan === 'cervo') f.side = -f.side;
        this.shift(f, 'golpe');
        if (wolf || blowOf(f).shape) this.events.push({ type: 'bote', foe: f });
      }
      else {
        // Quem tem alcance não deixa encostar: recua de frente, mais depressa do que chega.
        const wary = this.nine && f.kind === 'lanceiro' && !turn && away < CUNNING.space;
        // E lobo que mordeu, ou apanhou, some do alcance antes de qualquer resposta.
        const go = wary ? -1.25 : wolf && f.t < PACK.flee && f.rest > 0 ? -1.05 : clamp((away - near) * 2, -0.55, 1), round = this.nine ? this.flank(f, turn) * clamp(2.2 - Math.abs(away - near), 0, 1) : turn ? 0 : 0.42 * f.side * clamp(1.4 - Math.abs(away - near), 0, 1);
        let mx = Math.sin(angle) * go + Math.cos(angle) * round, mz = Math.cos(angle) * go - Math.sin(angle) * round;
        // A árvore do coro fica no caminho: entre ele e quem canta, mais perto dele.
        if (wall && !turn) { const d = distance(h, wall), gap = Math.min(2.9, d * 0.5), px = h.x + ((wall.x - h.x) / (d || 1)) * gap - f.x, pz = h.z + ((wall.z - h.z) / (d || 1)) * gap - f.z, l = Math.hypot(px, pz); mx = l > 0.3 ? px / l : 0; mz = l > 0.3 ? pz / l : 0; }
        const pace = k.speed * (f.kind === 'apagador' && !this.lamplit(f) ? GLOOM.speed : 1) * (f.sung > 0 && !singer ? SONG.speed : 1);
        dx += mx * pace * dt;
        dz += mz * pace * dt;
        speed = Math.hypot(mx, mz) * pace;
      }
    }
    f.speed = speed;
    if (k.swims) { this.swim(f, dt); return; }
    if (f.kind === 'toco') { this.rooted(f); return; }
    let to = this.settle(before, { x: before.x + dx, z: before.z + dz }, k.radius);
    // O chão sumiu debaixo dele: dá um passo para o que sobrou.
    if (k.hide && this.place.land?.hollow?.(to.x, to.z)) { const s = this.place.land.steady!(to), d = distance(s, to) || 1, go = Math.min(d, 9 * dt); to = { x: to.x + ((s.x - to.x) / d) * go, z: to.z + ((s.z - to.z) / d) * go }; }
    f.x = to.x;
    f.z = to.z;
  }

  /**
   * O mestre de arma, entre um golpe e outro: guarda a distância da arma dele, anda de lado, sai da frente do que o herói arma por perto, e escolhe a próxima sequência pela distância em que
   * está. Devolve a velocidade, em metros por segundo.
   */
  private duel(f: Foe, d: Duel, dt: number): Spot {
    const h = this.hero, k = FOES[f.kind], away = distance(f, h), angle = toward(f, h), stay = { x: 0, z: 0 };
    f.rest = Math.max(0, f.rest - dt);
    f.heading = turnTo(f.heading, angle, DUEL.turn * dt);
    if (!f.late && f.life < f.most * DUEL.late) { f.late = true; f.rest = 0; this.events.push({ type: 'metade', foe: f }); }
    if (h.life <= 0) return stay;
    const errand = this.errand(f, dt);
    if (errand) return errand;
    if ((h.act?.kind === 'skill' || h.act?.kind === 'cinza' || h.act?.kind === 'golpe') && h.act.t < 0.2 && away < 3.4 && !f.slip) {
      // Tenta uma vez por golpe. Saiu da frente: por um tempo não sai de novo.
      const goes = this.roll() < d.slip;
      f.slip = goes ? d.every * (f.late ? 0.75 : 1) : 0.9;
      if (goes) { this.events.push({ type: 'desvio', foe: f }); this.unleash(f, d.reply); return stay; }
    }
    if (f.rest <= 0 && Math.abs(wrapAngle(angle - f.heading)) < 0.4) {
      const all = d.chains.filter((c) => away >= c.near && away <= c.far && (f.late || !c.late));
      let pick = this.roll() * all.reduce((n, c) => n + c.weight, 0);
      const c = all.find((o) => (pick -= o.weight) <= 0);
      if (c) { this.unleash(f, c.blows); return stay; }
    }
    if (Math.floor(f.t / 1.7) !== Math.floor((f.t - dt) / 1.7) && this.roll() < 0.6) f.side = -f.side;
    const near = f.rest > 0 ? d.space : Math.min(d.space, k.reach * 0.8), go = clamp((away - near) * 2, -0.9, 1), round = 0.62 * f.side * clamp(1.8 - Math.abs(away - near), 0, 1), pace = k.speed * (this.heir?.foe === f ? 1 + HEIR.tide.swift * this.heir.tide : 1);
    return { x: (Math.sin(angle) * go + Math.cos(angle) * round) * pace, z: (Math.cos(angle) * go - Math.sin(angle) * round) * pace };
  }
  // --------------------------------------------------------------------------------------------------------------------------------- os herdeiros
  /** Os lugares deles nesta terra. Quem diz se cada um está lá é a história. */
  heirs: readonly HeirPost[] = [];
  /** Com uma prova deles correndo, os grupos do caminho não acordam: ela já tem o que a atrapalhe. */
  quiet = false;
  heir: Heir | null = null;
  /** O herdeiro aparece quando o herói chega perto, e some quando ele se afasta. No meio da luta, afastar-se é largar. */
  private vigil(dt: number): void {
    const h = this.hero, o = this.heir;
    if (o && !this.foes.includes(o.foe)) this.heir = null;
    if (!this.heir) {
      const post = this.roaming ? this.heirs.find((p) => distance(p.at, h) < ROUND.show && p.here()) : undefined;
      if (!post) return;
      const foe = this.spawn(post.kind, post.at);
      Object.assign(foe, { truce: true, state: 'vigia', heading: post.look });
      this.heir = { post, foe, mode: 'espera', tide: 0, ebb: 0, harm: 1, fires: (post.fires ?? []).map(({ x, z }) => ({ x, z, lit: true })) };
      return;
    }
    const { foe, post, mode } = this.heir, away = distance(post.at, h);
    if (foe.gone !== undefined) { foe.gone += dt; if (foe.gone > HEIR.leave) { this.foes = this.foes.filter((f) => f !== foe); this.heir = null; } return; }
    if (mode !== 'luta') { if (!post.here() && mode === 'rendido') foe.gone = 0; else if (away > ROUND.hide || !post.here()) { this.foes = this.foes.filter((f) => f !== foe); this.heir = null; } return; }
    if (away > HEIR.leash && h.life > 0) { this.recall(); this.events.push({ type: 'largou', foe }); return; }
    // A roda se fecha em volta dos dois.
    for (const o of [h, foe]) { const out = distance(o, post.at), most = HEIR.ring - (o === h ? HERO.radius : FOES[foe.kind].radius); if (out > most) { o.x = post.at.x + ((o.x - post.at.x) / out) * most; o.z = post.at.z + ((o.z - post.at.z) / out) * most; } }
    this.flood(dt);
    this.stoke();
  }
  /** Aceita o desafio: ele se ajusta à força do herói, e a luta começa. */
  challenge(): boolean {
    const o = this.heir;
    if (o?.mode !== 'espera') return false;
    // É só entre os dois: quem mais estava por perto vai embora.
    this.foes = [o.foe];
    const { life, harm } = HEIR.temper(this.might), most = Math.round(FOES[o.foe.kind].life * life);
    o.harm = harm * HEIR.weight[o.post.kind];
    o.mode = 'luta';
    Object.assign(o.foe, { truce: false, state: 'anda', t: 0, rest: 1.1, life: most, most, posture: 0, late: false, chore: null, mime: 0, notes: [], cuts: 0, echo: null, dips: 0, hearth: null, seen: this.hero.act });
    this.events.push({ type: 'desafio', foe: o.foe });
    return true;
  }
  /** Volta para o lugar dele, inteiro, à espera. */
  recall(): void {
    const o = this.heir;
    if (!o) return;
    this.darts = this.darts.filter((d) => d.by !== o.foe);
    this.omens = [];
    this.signs = [];
    for (const f of o.fires) f.lit = true;
    Object.assign(o, { mode: 'espera', tide: 0, ebb: 0 });
    Object.assign(o.foe, { ...o.post.at, truce: true, state: 'vigia', t: 0, life: o.foe.most, chain: [], y: 0, vy: 0, push: { x: 0, z: 0 }, brace: 0, hearth: null, heading: o.post.look });
  }
  /** Sem vida, ele não morre: põe o joelho no chão, e para. */
  private surrender(f: Foe): void {
    this.darts = [];
    this.omens = [];
    this.signs = [];
    Object.assign(f, { life: 0, chain: [], truce: true, y: 0, vy: 0, brace: 0, hearth: null, mark: 0, hunt: 0, push: { x: 0, z: 0 } });
    this.shift(f, 'rendido');
    if (this.heir) this.heir.mode = 'rendido';
    this.events.push({ type: 'rendeu', foe: f });
  }
  /** Fora da luta: olha para o herói quando ele chega perto, ou vai de um serviço a outro e dá um golpe em cada um. */
  private wait(f: Foe, dt: number): void {
    const h = this.hero;
    f.speed = 0;
    f.mime = Math.max(0, (f.mime ?? 0) - dt);
    if (this.heir?.foe === f && this.heir.tide > 0) this.heir.tide = Math.max(0, this.heir.tide - HEIR.tide.rise * dt);
    if (f.state === 'rendido' || f.gone !== undefined) return;
    if (!f.chore) { const want = distance(f, h) < 7 ? toward(f, h) : this.heir?.post.look ?? f.heading; f.heading = turnTo(f.heading, want, 3.4 * dt); return; }
    const left = distance(f, f.chore);
    f.heading = turnTo(f.heading, toward(f, f.chore), 11 * dt);
    if (left > 0.9) { f.speed = Math.min(FOES[f.kind].speed * 1.25, (left - 0.8) / dt); f.x += Math.sin(f.heading) * f.speed * dt; f.z += Math.cos(f.heading) * f.speed * dt; }
    else if (!f.mime) f.mime = 0.42;
  }
  /** O que cada um faz fora dos golpes: o Simão observa, a Lídia chama a água, o Abel conta quando precisa de fogo. */
  private craft(f: Foe, dt: number): void {
    const o = this.heir, k = f.kind as HeirKind;
    if (!o || f.state === 'rendido') return;
    if (k === 'herdeiro-outono') this.study(f);
    const at = k === 'herdeira-chuva' ? HEIR.tide.at : k === 'herdeiro-neve' ? HEIR.fire.at : [], dips = at.filter((v) => f.life < f.most * v).length;
    if (dips > (f.dips ?? 0)) {
      f.dips = dips;
      if (k === 'herdeira-chuva') this.events.push({ type: 'encheu', foe: f, tide: dips * HEIR.tide.each });
      else f.hearth = o.fires.filter((v) => v.lit).sort((a, b) => distance(a, f) - distance(b, f))[0] ?? null;
    }
    // Aparar a espada dela quebra o que ela segura: a água recua um pouco.
    if (k === 'herdeira-chuva' && (f.state === 'aparado' || f.state === 'derrubado')) o.ebb = HEIR.tide.back;
    if (f.hearth && !f.hearth.lit) f.hearth = null;
    void dt;
  }
  /** Ele lembra das últimas skills. A que vê de novo ele apara e revida; a que é nova, guarda para devolver. */
  private study(f: Foe): void {
    const { act } = this.hero;
    if (act === f.seen) return;
    f.seen = act;
    if (!act || this.hero.life <= 0) return;
    const near = distance(f, this.hero) < HEIR.same.reach, able = (f.state === 'anda' || (f.state === 'golpe' && f.t < blowOf(f).from * 0.5)) && !f.brace, repeat = (move: string) => {
      if (!near || !able) return;
      f.brace = HEIR.same.brace;
      f.cuts = 0;
      f.notes = [];
      f.echo = null;
      f.heading = toward(f, this.hero);
      this.unleash(f, [HEIR.same.blow]);
      this.events.push({ type: 'leu', foe: f, move });
    };
    if (act.kind === 'golpe') { f.cuts = (f.cuts ?? 0) + 1; if (f.cuts > HEIR.same.cuts) repeat('corte'); return; }
    if (act.kind !== 'skill' && act.kind !== 'cinza') { if (act.kind === 'investida' || act.kind === 'aparo') f.cuts = 0; return; }
    f.cuts = 0;
    const move = act.kind === 'skill' ? act.move : act.ash, notes = f.notes ?? [];
    if (notes.includes(move)) { repeat(move); return; }
    f.notes = [...notes, move].slice(-(f.late ? HEIR.same.late : HEIR.same.most));
    // As cinzas ele apara, mas não sabe devolver.
    if (act.kind === 'skill' && HEIR.echo[act.move] !== undefined) f.echo = act.move;
  }
  /** O que ele faz em vez de rodear: devolver a skill que viu, ou ir se esquentar. */
  private errand(f: Foe, dt: number): Spot | null {
    const h = this.hero, stay = { x: 0, z: 0 };
    if (f.echo && f.rest < 0.45) {
      const move = f.echo, blow = HEIR.echo[move]!, reach = distance(f, h), far = blow === 5 || blow === 2 || blow === 10 ? 3.6 : 12;
      f.echo = null;
      if (reach < far && this.roll() < HEIR.same.keep) { this.unleash(f, f.late ? [blow, 0, 2] : [blow]); this.events.push({ type: 'devolve', foe: f, move }); return stay; }
    }
    if (!f.hearth) return null;
    const left = distance(f, f.hearth), way = toward(f, f.hearth), pace = FOES[f.kind].speed * 1.35;
    f.heading = turnTo(f.heading, way, 9 * dt);
    if (left < HEIR.fire.near) { f.scald = 0; this.unleash(f, [HEIR.fire.blow]); return stay; }
    return { x: Math.sin(way) * pace, z: Math.cos(way) * pace };
  }
  /** De mãos no fogo, ele se cura. Apagar a fogueira, ou bater bastante, o tira dali de guarda aberta. */
  private bask(f: Foe, was: number, dt: number): void {
    const b = blowOf(f), { hearth } = f;
    if (hearth) f.heading = turnTo(f.heading, toward(f, hearth), 9 * dt);
    if (!hearth?.lit || (f.scald ?? 0) > f.most * HEIR.fire.out) { f.hearth = null; f.scald = undefined; f.open = POSTURE.open; this.shift(f, 'aparado'); this.events.push({ type: 'quebrou', target: f }); return; }
    if (f.t < b.from || f.t > b.to) { if (f.t > b.to) { f.hearth = null; f.scald = undefined; } return; }
    f.life = Math.min(f.most, f.life + f.most * HEIR.fire.heal * dt);
    if (Math.floor(f.t / 0.4) !== Math.floor(was / 0.4)) this.events.push({ type: 'aqueceu', foe: f });
  }
  /** A água sobe até onde ela a chamou, e recua enquanto a guarda dela está quebrada. */
  private flood(dt: number): void {
    const o = this.heir!;
    if (o.post.kind !== 'herdeira-chuva') return;
    o.ebb = Math.max(0, o.ebb - dt);
    const goal = o.ebb > 0 ? 0 : (o.foe.dips ?? 0) * HEIR.tide.each;
    o.tide += clamp(goal - o.tide, -HEIR.tide.rise * 1.6 * dt, HEIR.tide.rise * dt);
  }
  /** As fogueiras: a foice as apaga, e perto de uma acesa o frio dele passa. */
  private stoke(): void {
    const h = this.hero;
    for (const f of this.heir!.fires) {
      if (!f.lit) continue;
      if (distance(f, h) < HEIR.fire.warm) h.chill = 0;
      for (const s of this.sweeps) { const away = Math.hypot(f.x - s.x, f.z - s.z) - 0.4, off = Math.abs(wrapAngle(Math.atan2(f.x - s.x, f.z - s.z) - s.heading)); if (away < s.reach && (away < 0.3 || off < s.arc + 0.12)) { f.lit = false; this.events.push({ type: 'fogueira', x: f.x, z: f.z, lit: false }); break; } }
    }
  }

  /** Começa uma sequência. */
  private unleash(f: Foe, blows: readonly number[]): void {
    Object.assign(f, { chain: blows.slice(1), blow: blows[0]!, struck: false, spot: null, leap: 0, feint: 0 });
    if (this.roll() < 0.5) f.side = -f.side;
    this.shift(f, 'golpe');
    this.events.push({ type: 'bote', foe: f });
  }
  /** O golpe seguinte da sequência. Quem saiu de vez do alcance escapa do resto dela. */
  private follow(f: Foe): void {
    const h = this.hero, [next, ...rest] = f.chain!, k = FOES[f.kind], b = next ? k.more![next - 1]! : k, away = distance(f, h);
    if (h.life <= 0 || (!b.shape && away > b.reach + b.lunge + DUEL.break)) { f.chain = []; return; }
    Object.assign(f, { chain: rest, blow: next, t: 0, struck: false, spot: null });
    this.events.push({ type: 'bote', foe: f });
  }
  /** A corrente pegou: o herói vem até ele. */
  private haul(f: Foe, dt: number): void {
    const h = this.hero, d = distance(f, h);
    f.drag = Math.max(0, f.drag! - dt);
    if (d < 1.9 || f.state === 'morto') return;
    const go = Math.min(d - 1.9, 24 * dt);
    Object.assign(h, this.settle(h, { x: h.x + ((f.x - h.x) / d) * go, z: h.z + ((f.z - h.z) / d) * go }, HERO.radius));
  }
  /** Chegou ao fim da conta dele: larga tudo, e trava a mira no herói. */
  private condemn(f: Foe): void {
    this.darts = [];
    this.omens = [];
    this.signs = [];
    this.hazards = [];
    this.unleash(f, [DOOM.blow]);
    Object.assign(f, { doom: true, posture: 0, y: 0, vy: 0, drift: 1, push: { x: 0, z: 0 }, mark: 0, hunt: 0 });
  }
  /** O golpe: aparece na frente dele, e a luta acaba ali. */
  private seal(f: Foe): void {
    const h = this.hero, from = { x: f.x, z: f.z }, a = toward(h, f), to = this.settle(h, { x: h.x + Math.sin(a) * 1.25, z: h.z + Math.cos(a) * 1.25 }, FOES[f.kind].radius);
    Object.assign(f, to, { heading: toward(to, h), struck: true });
    this.events.push({ type: 'falha', foe: f, from, to }, { type: 'ferido', damage: Math.round(h.life), heading: f.heading }, { type: 'selou', foe: f });
    Object.assign(h, { life: 0, act: { kind: 'caido', t: 0 }, safe: 0, dash: 0, speed: 0, snare: 0 });
    this.frozen = Math.max(this.frozen, 0.16);
    this.enter('selado');
  }
  /** O que um mestre deixa no chão fere pela mesma conta do golpe dele, embora ninguém o dê. */
  private spill(damage: number): number { return (damage * HARSH.foe) / HARSH.boss; }
  /** As flechas e as facas voam reto. Uma fere uma vez só, e a que se apara abre a guarda de quem a soltou. */
  private volley(dt: number): void {
    const h = this.hero;
    for (const d of this.darts) {
      if (d.wait) { d.wait = Math.max(0, d.wait - dt); d.heading = toward(d, h); continue; }
      const go = Math.min(d.left, d.fast * dt), sx = Math.sin(d.heading), sz = Math.cos(d.heading), along = clamp((h.x - d.x) * sx + (h.z - d.z) * sz, 0, go);
      if (!d.struck && h.life > 0 && Math.hypot(d.x + sx * along - h.x, d.z + sz * along - h.z) < HERO.radius + 0.2) {
        d.struck = true;
        const safe = h.safe > 0;
        this.strike(d.damage, d.heading, d.by.state === 'morto' ? undefined : d.by);
        if (!safe) d.left = 0;
      }
      d.x += sx * go; d.z += sz * go; d.left -= go;
      if (this.heir?.mode === 'luta' ? distance(d, this.heir.post.at) > HEIR.leash : fromCenter(d.x, d.z, this.place) > this.place.arena.r) d.left = 0;
    }
    this.darts = this.darts.filter((d) => d.left > 0.01);
  }

  /** Quem vive na bacia não anda: segue a beira por dentro, de frente para o herói. Sem água, sobe na pedra onde estava, e só desce quando ela volta. */
  private swim(f: Foe, dt: number): void {
    const h = this.hero, { land } = this.place, awake = f.state !== 'morto' && f.state !== 'nasce';
    if (awake && land?.dry && !f.dry) {
      if (calm(f)) this.rouse(f.post!.pack);
      Object.assign(f, { dry: true, spot: land.berth!(h), open: land.left!, posture: 0, blow: 0 });
      this.shift(f, 'aparado');
      this.events.push({ type: 'encalhou', foe: f });
    } else if (f.dry && !land?.dry) {
      f.dry = false;
      f.spot = null;
      if (awake) {
        f.rest = 0.8;
        this.shift(f, 'anda');
        this.events.push({ type: 'mergulhou', foe: f });
        // A água volta de uma vez, e empurra quem ficou colado nele.
        if (distance(f, h) < FOES[f.kind].radius + 2.6) this.strike(FOES[f.kind].damage * 0.6, toward(f, h), f, true);
        const post = f.post, mates = this.foes.filter((o) => o !== f && o.state !== 'morto' && o.post?.pack === post?.pack).length;
        if (post && f.life < f.most * TIDE_CALL.below) for (let i = mates; i < Math.min(TIDE_CALL.most, mates + 2); i++) {
          const a = toward(f, h) + (i % 2 ? 1.9 : -1.9), at = land!.stand({ x: h.x + Math.sin(a) * 4, z: h.z + Math.cos(a) * 4 }, FOES.atlante.radius), o = this.spawn('atlante', at);
          Object.assign(o, { life: this.full('atlante', post.round.life), most: this.full('atlante', post.round.life), post: { ...post, ...at }, hunt: 0 });
        }
      }
    }
    if (f.state === 'morto') return;
    const home = f.state === 'vigia' || f.state === 'retorna' || f.state === 'nasce', to = f.dry ? f.spot! : home && f.post ? f.post : land?.berth?.(h) ?? f, left = distance(f, to), hold = !f.dry && f.state !== 'anda' && f.state !== 'retorna' && f.state !== 'avisa';
    const go = hold ? 0 : Math.min(left, (f.dry ? 10 : FOES[f.kind].speed) * dt);
    if (left > 1e-3) { f.x += ((to.x - f.x) / left) * go; f.z += ((to.z - f.z) / left) * go; }
    f.speed = go / dt;
  }

  /**
   * Para que lado ele dá a volta, de -1 a 1. Cada um tem um lugar em volta do herói: um na frente, os outros nos lados e nas costas, onde a guarda
   * não alcança. Na vez dele, quase não gasta tempo com isso.
   */
  private flank(f: Foe, turn: boolean): number {
    const h = this.hero, pack = this.foes.filter((o) => o.state === 'anda' || o.state === 'golpe'), seats = isWolf(f.kind) ? PACK.places : CUNNING.places, place = seats[pack.indexOf(f) % seats.length]!, off = wrapAngle(h.heading + place - toward(h, f));
    if (pack.length < 2 || Math.abs(off) < 0.25) return 0;
    return -Math.sign(off) * Math.min(1, Math.abs(off)) * (turn ? 0.35 : 0.8);
  }
  /** Onde um inimigo que estava em `from` pode parar. */
  /** O toco não sai do lugar. Ferido, chama de volta quem morreu cortando: um de cada vez, longe do alcance da foice. */
  private rooted(f: Foe): void {
    if (f.post) { f.x = f.post.x; f.z = f.post.z; }
    if (!f.post || (f.state !== 'anda' && f.state !== 'golpe') || f.life > f.most * STUMP_CALL.below || this.clock < this.summon) return;
    this.summon = this.clock + STUMP_CALL.every;
    const h = this.hero, { post } = f, mates = this.foes.filter((o) => o !== f && o.state !== 'morto' && o.post?.pack === post.pack).length;
    for (let i = mates; i < Math.min(STUMP_CALL.most, mates + 2); i++) {
      const a = toward(f, h) + (i % 2 ? 2 : -2) + (this.roll() - 0.5), p = this.place.land?.stand({ x: f.x + Math.sin(a) * 6, z: f.z + Math.cos(a) * 6 }, FOES.lenhador.radius);
      if (!p) continue;
      const o = this.spawn('lenhador', p), life = this.full('lenhador', 1.6);
      Object.assign(o, { life, most: life, post: { ...post, ...p }, hunt: 0 });
    }
  }
  /** Quando o toco pode chamar de novo. */
  private summon = 0;
  /** O lugar livre mais perto de `p` em que o herói cabe, na terra ou numa sala. */
  fitting(p: Spot): Spot { return this.place.land ? this.place.land.stand(p, HERO.radius) : keepIn(p, p, HERO.radius, this.closed, this.place); }
  private settle(from: Spot, to: Spot, radius: number): Spot { return fromCenter(from.x, from.z, this.place) < this.place.arena.r ? keepIn(from, to, radius, true, this.place) : this.place.land?.stand(to, radius) ?? to; }
  /** Um dos golpes a mais dele, se a distância é a certa; zero é o de sempre. Os que têm sorteio só entram no lugar do de sempre, quando ele já alcançaria. */
  private other(f: Foe, away: number, close: boolean): number {
    if (FOES[f.kind].clan === 'cervo' && f.side < 0) return 0;
    if (f.kind === 'dragao') {
      // De perto alterna garra e corpo inteiro; de longe, sopra ou vem correndo. Sem cristais, prefere vir para cima.
      const bare = !f.gems.some((v) => v > 0), roll = this.roll();
      if (away > 6) return away < 9 && roll < (bare ? 0.35 : 0.6) ? DRAGON_BLOWS.sopro : DRAGON_BLOWS.carga;
      return close ? (roll < 0.52 ? DRAGON_BLOWS.garra : roll < 0.8 ? DRAGON_BLOWS.baque : DRAGON_BLOWS.sopro) : 0;
    }
    // Perto, varre ou desce a árvore; longe, ou com um buraco no meio, salta ou chama a raiz.
    if (f.kind === 'pomareiro') { const roll = this.roll(); return close ? (roll < 0.42 ? KEEPER_BLOWS.varrida : KEEPER_BLOWS.marreta) : away > 6.4 || f.t > KEEPER_WAY.wait ? (roll < 0.62 ? KEEPER_BLOWS.salto : KEEPER_BLOWS.raiz) : 0; }
    // O toco: de perto varre ou desce uma raiz do alto; de longe, ela sai do chão.
    if (f.kind === 'toco') { const roll = this.roll(); return close ? (roll < 0.46 ? STUMP_BLOWS.varrida : roll < 0.78 ? STUMP_BLOWS.queda : STUMP_BLOWS.volta) : away < 6.2 && roll < 0.5 ? STUMP_BLOWS.queda : STUMP_BLOWS.raiz; }
    // Na bacia: perto, morde ou cai de peito; longe, o jato, ou a água debaixo de quem foge.
    if (f.kind === 'leviata') { const roll = this.roll(); return close ? (roll < 0.45 ? LEVIATHAN_BLOWS.mordida : roll < 0.8 ? LEVIATHAN_BLOWS.queda : LEVIATHAN_BLOWS.jato) : away < 9 && roll < 0.6 ? LEVIATHAN_BLOWS.jato : LEVIATHAN_BLOWS.jorro; }
    // O Apagador: de tempos em tempos vai a um poste. De perto varre ou desce o sino; de longe, some.
    if (f.kind === 'apagador') {
      const roll = this.roll();
      if (this.place.land?.lamps?.length && this.snuffed > GLOOM.every && this.place.land.lamps.some((_, i) => this.lit[i] !== false)) return SNUFF.apaga;
      return close ? (roll < 0.52 ? SNUFF.varrida : SNUFF.sino) : away > 3.8 && roll < 0.75 ? SNUFF.pisca : 0;
    }
    // Quem canta escolhe pela falta: canta quando há quem ouvir, chama a raiz de longe, e de perto usa o cajado.
    if (f.kind === 'druida') return f.sung <= 0 && this.choir(f, CHOIR).length ? 2 : away > FOES.druida.more![0]!.near! && away < FOES.druida.more![0]!.far! ? 1 : 0;
    if (f.kind === 'alferes') return f.sung <= 0 && this.choir(f, CHOIR).length ? 1 : 0;
    // Nunca mais de duas constelações abertas, e nem sempre que daria: sem isto o chão vira uma teia.
    // Só sorteia quem tem uma para abrir: a sorte das outras lutas não muda por causa delas.
    const all = FOES[f.kind].more ?? [], sky = all.some((b) => b.shape === 'signo') && this.signs.filter((s) => !s.done).length < SIGN.most && this.roll() < SIGN.often;
    return all.findIndex((b) => (b.shape !== 'signo' || sky) && away > (b.near ?? 0) && away < (b.far ?? 99) && (b.often === undefined || (close && this.roll() < b.often))) + 1;
  }
  /** Quem ouve o canto dele: os do mesmo grupo, por perto, que não cantam. */
  private choir(f: Foe, radius: number): Foe[] { return this.foes.filter((o) => o !== f && !isSinger(o.kind) && o.state !== 'morto' && o.post?.pack === f.post?.pack && distance(o, f) < radius); }
  private sing(f: Foe, radius: number): void {
    f.sung = SONG.every;
    for (const o of this.choir(f, radius)) { o.sung = SONG.time; o.life = Math.min(o.most, o.life + SONG.heal * o.most); }
    this.events.push({ type: 'cantou', foe: f, radius });
  }
  /** Quanto fere o golpe que ele está dando, com o elo e com o canto. */
  /** Quanto pesa o golpe de um herdeiro: ele luta no nível de quem o desafia. */
  private temper(f: Foe): number { return this.heir?.foe === f ? this.heir.harm : 1; }
  private force(f: Foe): number { return blowOf(f).damage * this.temper(f) * (f.bond ? BOND.harm : 1) * (f.sung > 0 && !isSinger(f.kind) ? SONG.harm : 1); }
  /** Refaz os elos: cada árvore com o druida mais perto do grupo dela. Se o dela morreu e não há outro, ela murcha. */
  private tie(dt: number): void {
    const singers = this.foes.filter((f) => f.kind === 'druida' && f.state !== 'morto');
    for (const f of this.foes) {
      f.sung = Math.max(0, f.sung - dt);
      if (FOES[f.kind].clan !== 'arvore' || f.state === 'morto') continue;
      const was = f.bond, near = singers.filter((s) => s.post?.pack === f.post?.pack && distance(s, f) < BOND.reach).sort((a, b) => distance(a, f) - distance(b, f))[0];
      f.bond = near?.id ?? 0;
      if (!was || f.bond || singers.some((s) => s.id === was)) continue;
      f.open = BOND.wilt;
      this.shift(f, 'aparado');
      this.events.push({ type: 'murchou', foe: f });
    }
  }
  private shift(f: Foe, state: Foe['state']): void { f.state = state; f.t = 0; }

  private reaches(from: Spot & { heading: number }, reach: number, arc: number): boolean {
    const away = distance(from, this.hero) - HERO.radius;
    return away < reach && (away < 0.2 || Math.abs(wrapAngle(toward(from, this.hero) - from.heading)) < arc + 0.12);
  }

  /** Ninguém ocupa o lugar de ninguém. */
  private separate(): void {
    const alive = this.foes.filter((f) => f.state !== 'morto');
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i]!, ra = FOES[a.kind].radius;
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j]!, d = distance(a, b), { clan } = FOES[a.kind], need = ra + FOES[b.kind].radius + (clan === FOES[b.kind].clan ? LONG[clan] ?? 0.28 : 0.28);
        if (d >= need || d === 0) continue;
        if (FOES[a.kind].swims || FOES[b.kind].swims) continue;
        const half = (need - d) / 2, x = ((b.x - a.x) / d) * half, z = ((b.z - a.z) / d) * half;
        a.x -= x; a.z -= z; b.x += x; b.z += z;
      }
      const d = distance(a, this.hero), need = ra + HERO.radius;
      // O dragão correndo não para em ninguém: quem sai do lugar é ele.
      if (d < need && d > 0 && (FOES[a.kind].swims || (FOES[a.kind].chief && a.state === 'golpe' && blowOf(a).shape === 'carga'))) { Object.assign(this.hero, this.settle(this.hero, { x: a.x - ((a.x - this.hero.x) / d) * need, z: a.z - ((a.z - this.hero.z) / d) * need }, HERO.radius)); continue; }
      if (d < need && d > 0 && this.hero.act?.kind !== 'investida') { a.x += ((a.x - this.hero.x) / d) * (need - d); a.z += ((a.z - this.hero.z) / d) * (need - d); }
    }
  }

  // ----------------------------------------------------------------------------------------------------------- chefe

  private turnBoss(b: Boss, state: Boss['state']): void {
    b.state = state;
    b.t = 0;
    b.struck = false;
    b.rains = 0;
    if (state !== 'salto') { b.jump = null; b.y = 0; }
    if (state in BOSS && state !== 'anda') this.events.push({ type: 'aviso', move: state as BossMove, x: b.x, z: b.z, heading: b.heading, time: (BOSS[state as BossMove].from) / this.hurry(b) });
  }

  /** Ela acompanha o ritmo dele, e na segunda fase aperta mais. */
  hurry(b: Boss): number { return b.guard.pace[b.phase - 1]!; }

  private moveBoss(b: Boss, dt: number): void {
    // As medidas dos golpes são as da valquíria; quem é menor ou maior alcança na mesma proporção.
    const h = this.hero, was = b.t, away = distance(b, h), angle = toward(b, h), { guard } = b, { size } = guard;
    if (b.life <= 0 && b.state !== 'vencida') {
      const { coins, sparks, loot, count } = guard.spoils;
      this.turnBoss(b, 'vencida');
      this.hazards = [];
      this.omens = [];
      this.signs = [];
      this.queue = [];
      for (const f of this.foes) if (f.state !== 'morto') { f.life = 0; this.shift(f, 'morto'); this.events.push({ type: 'morte', foe: f }); }
      this.leaveLoot(b, { coins, sparks, loot, count });
      this.events.push({ type: 'vitoria' });
      this.enter(this.place.climb ? 'vencido' : 'vitoria');
      return;
    }
    const pace = b.state in BOSS ? this.hurry(b) : 1;
    b.t += dt * pace;
    b.speed = 0;
    b.rainRest = Math.max(0, b.rainRest - dt);
    if (b.phase === 1 && b.life < guard.life * BOSS.rage && b.state === 'anda') { b.phase = 2; b.rainRest = guard.from === 2 ? 0 : Math.min(b.rainRest, 2); b.rest = 0; this.events.push({ type: 'furia' }); }
    switch (b.state) {
      case 'desce':
        b.y = 16 * Math.max(0, 1 - (b.t / 1.1) ** 2);
        if (was < 1.1 && b.t >= 1.1) this.events.push({ type: 'pouso', x: b.x, z: b.z });
        if (b.t > 2.6) { b.y = 0; b.rest = 0.4; this.turnBoss(b, 'anda'); this.enter('chefe'); }
        break;
      case 'joelhos':
        if (b.t > BOSS.kneel) { b.rest = 0.3; this.turnBoss(b, 'anda'); }
        break;
      case 'aparada':
        if (b.t > PARRY.stagger) this.calm(b);
        break;
      case 'vencida': break;
      case 'anda': {
        b.rest = Math.max(0, b.rest - dt);
        b.heading = turnTo(b.heading, angle, BOSS.turn * guard.turn * dt);
        if (away > 3.4 * size) {
          b.speed = BOSS.speed * guard.speed * this.hurry(b);
          const to = keepIn(b, { x: b.x + Math.sin(b.heading) * b.speed * dt, z: b.z + Math.cos(b.heading) * b.speed * dt }, radiusOf(b), true, this.place);
          b.x = to.x;
          b.z = to.z;
        }
        if (b.rest > 0 || h.life <= 0) break;
        const facing = Math.abs(wrapAngle(angle - b.heading)), dice = this.roll(), [sweeps, chops] = guard.near;
        if (b.phase >= guard.from && b.rainRest <= 0) { b.rainRest = guard.every; this.turnBoss(b, 'gelo'); }
        else if (away < 4.6 * size && facing < 1.2) this.turnBoss(b, dice < sweeps ? 'varrida' : dice < sweeps + chops && facing < 0.4 ? 'talho' : 'salto');
        else if (away >= 4.6 * size && facing < 0.3) this.turnBoss(b, dice < guard.far ? 'talho' : 'salto');
        break;
      }
      case 'varrida': case 'reves': {
        const s = BOSS[b.state];
        if (b.t < s.from * 0.7) b.heading = turnTo(b.heading, angle, BOSS.turn * guard.turn * dt);
        if (!b.struck && b.t > s.from && was < s.to && this.reaches(b, s.reach * size, s.arc)) { b.struck = true; this.strike(s.damage * guard.harm, b.heading, b); if (this.parried(b)) break; }
        // Emenda a volta: sempre na segunda fase, às vezes na primeira.
        if (b.state === 'varrida' && was < s.to + 0.12 && b.t >= s.to + 0.12 && away < 6 * size && (b.phase === 2 || this.roll() < guard.back)) { this.turnBoss(b, 'reves'); break; }
        if (b.t > s.end) this.calm(b);
        break;
      }
      case 'talho': {
        const s = BOSS.talho;
        if (b.t < s.from * 0.72) b.heading = turnTo(b.heading, angle, BOSS.turn * guard.turn * 1.2 * dt);
        if (!b.struck && b.t > s.from && was < s.to && this.reaches(b, s.reach * size, s.arc)) { b.struck = true; this.strike(s.damage * guard.harm, b.heading, b); if (this.parried(b)) break; }
        if (was < s.to && b.t >= s.to) {
          const { length, speed, half, damage } = BOSS.line, start = BOSS.line.start * size, n = 6;
          this.events.push({ type: 'pancada', x: b.x + Math.sin(b.heading) * 4.4 * size, z: b.z + Math.cos(b.heading) * 4.4 * size, radius: 1.4 });
          for (const off of LANES.slice(0, guard.lanes)) for (let i = 0; i < n; i++) { const d = start + ((i + 0.5) / n) * length, a = b.heading + off; this.menace('estaca', b.x + Math.sin(a) * d, b.z + Math.cos(a) * d, half, 0.08 + (d - start) / speed, damage * guard.harm); }
        }
        if (b.t > s.end) this.calm(b);
        break;
      }
      case 'salto': {
        const s = BOSS.salto, ahead = s.ahead * size, radius = s.radius * size;
        if (b.t < s.leave) b.heading = turnTo(b.heading, angle, BOSS.turn * guard.turn * 1.4 * dt);
        else {
          if (!b.jump) {
            const go = clamp(away - ahead, 0, s.far), to = keepIn(b, { x: b.x + Math.sin(b.heading) * go, z: b.z + Math.cos(b.heading) * go }, radiusOf(b), true, this.place);
            b.jump = { from: { x: b.x, z: b.z }, to };
            this.events.push({ type: 'alvo', x: to.x + Math.sin(b.heading) * ahead, z: to.z + Math.cos(b.heading) * ahead, radius, time: (s.from - s.leave) / pace });
          }
          const k = clamp((b.t - s.leave) / (s.from - s.leave), 0, 1);
          b.x = b.jump.from.x + (b.jump.to.x - b.jump.from.x) * k;
          b.z = b.jump.from.z + (b.jump.to.z - b.jump.from.z) * k;
          b.y = guard.hop * 4 * k * (1 - k);
          if (was < s.from && b.t >= s.from) {
            const at = { x: b.x + Math.sin(b.heading) * ahead, z: b.z + Math.cos(b.heading) * ahead };
            b.y = 0;
            this.events.push({ type: 'pancada', ...at, radius });
            if (distance(at, h) - HERO.radius < radius) this.strike(s.damage * guard.harm, distance(at, h) > 0.05 ? toward(at, h) : b.heading);
          }
        }
        if (b.t > s.end) this.calm(b);
        break;
      }
      case 'gelo': {
        const s = BOSS.gelo, { count, radius, gap, fuse } = BOSS.rain, call = guard.calls[this.calls % guard.calls.length]!;
        if (call !== 'chuva') { if (was < s.from && b.t >= s.from) this.foretell(b, call); }
        else while (b.rains < count && b.t > s.from + b.rains * gap * 0.8) {
          // Um em cima dele, o seguinte onde ele estaria, os outros em volta.
          const lead = b.rains % 3 === 1 ? 1.5 : 0, spread = b.rains % 3 === 2 ? 2.6 : 0, a = this.roll() * TAU;
          this.menace('chuva', h.x + Math.sin(h.heading) * lead + Math.sin(a) * spread, h.z + Math.cos(h.heading) * lead + Math.cos(a) * spread, radius, fuse, s.damage * guard.harm);
          b.rains++;
        }
        if (b.t > s.end) { this.calls++; this.calm(b); }
      }
    }
  }

  /** O golpe deste passo foi aparado, e ela já está em outro estado. */
  private parried(b: Boss): boolean { return b.state === 'aparada' || b.state === 'joelhos'; }
  private calm(b: Boss): void { b.rest = (b.phase === 2 ? 0.35 + this.roll() * 0.4 : 0.8 + this.roll() * 0.6) * b.guard.rest; this.turnBoss(b, 'anda'); }

  private menace(kind: Hazard['kind'], x: number, z: number, radius: number, fuse: number, damage: number): void {
    if (fromCenter(x, z, this.place) > this.place.arena.r - 0.2) return;
    const hazard: Hazard = { id: ++this.ids, kind, element: this.boss?.guard.element ?? this.place.boss?.element ?? 'gelo', x, z, radius, t: 0, fuse, damage, done: false };
    this.hazards.push(hazard);
    this.events.push({ type: 'perigo', hazard });
  }

  /** O chefe chama um desenho: aqui só se decide onde e quando; cada ponto ainda avisa antes de ferir. */
  private foretell(b: Boss, pattern: Pattern): void {
    const h = this.hero, { arena } = this.place, spin = this.roll() * TAU, from = { x: b.x, z: b.z }, damage = BOSS.gelo.damage * b.guard.harm;
    const on = (a: number, d: number, at: Spot = from): Spot => ({ x: at.x + Math.sin(a) * d, z: at.z + Math.cos(a) * d }), many = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
    const add = (wait: number, spots: () => readonly Spot[], radius = 1.1, fuse = 0.95) => this.omens.push({ wait, spots, radius, fuse, damage });
    if (pattern === 'anel') for (let i = 0; i < 3; i++) { const n = 9 + i * 6; add(i * 0.46, () => many(n, (j) => on(spin + (j / n) * TAU, 3.2 + i * 2.7)), 1.05); }
    else if (pattern === 'cruz') for (let i = 0; i < 3; i++) add(i * 0.62, () => many(4, (arm) => many(6, (j) => on(spin + i * 0.52 + (arm / 4) * TAU, 2.4 + j * 2))).flat(), 0.98);
    else if (pattern === 'grade') {
      // As casas de um tabuleiro: primeiro as de uma cor, depois as da outra. Quem espera na casa certa só precisa trocar uma vez.
      const step = 3.1, n = Math.ceil(arena.r / step), turn = Math.PI / 4;
      for (let k = 0; k < 2; k++) add(k * 0.95, () => many(2 * n + 1, (i) => many(2 * n + 1, (j) => [i - n, j - n] as const)).flat().filter(([i, j]) => ((i + j) & 1) === k).map(([i, j]) => ({ x: arena.x + (i * Math.cos(turn) + j * Math.sin(turn)) * step, z: arena.z + (j * Math.cos(turn) - i * Math.sin(turn)) * step })), 1.5, 1.05);
    } else if (pattern === 'espiral') for (let i = 0; i < 20; i++) add(i * 0.09, () => [on(spin + i * 0.62, 2.4 + i * 0.44), on(spin + Math.PI + i * 0.62, 2.4 + i * 0.44)], 1.05, 0.9);
    else if (pattern === 'rastro') for (let i = 0; i < 9; i++) add(i * 0.28, () => [{ x: h.x, z: h.z }], 1.15, 0.62);
    else if (pattern === 'muralha') {
      const a = toward(arena, h), gap = Math.floor(this.roll() * 5) - 2, rows = Math.ceil((2 * arena.r) / 2.4);
      for (let i = 0; i < rows; i++) add(i * 0.26, () => many(9, (j) => j - 4).filter((j) => j !== gap && j !== gap + 1).map((j) => { const p = on(a, -arena.r + 1 + i * 2.4, arena); return on(a + Math.PI / 2, (j - 0.5) * 2.15, p); }), 1.1, 0.85);
    } else if (pattern === 'leque') { const a = toward(b, h); for (let i = 0; i < 5; i++) add(i * 0.17, () => many(5, (j) => on(a + (j - 2) * 0.36, 3 + i * 2.1)), 0.95, 0.75); }
    else if (pattern === 'corte') {
      const alive = this.foes.filter((f) => f.state !== 'morto').length;
      if (alive < 3) for (const [i, kind] of (b.guard.court ?? []).entries()) this.queue.push({ kind, at: this.since + 0.2 + i * 0.3 });
      for (let i = 0; i < 4; i++) add(i * 0.3, () => [{ x: h.x, z: h.z }], 1.15, 0.8);
    }
  }

  /** Onde ficam as estrelas de uma figura aberta, no chão. */
  private figure(s: SignMark): Spot[] { return starsOf(s); }
  private constellations(dt: number): void {
    if (!this.signs.length) return;
    const h = this.hero;
    for (const s of this.signs) {
      s.t += dt;
      if (s.done || s.t < s.fuse) continue;
      s.done = true;
      const at = this.figure(s), hit = STARS[s.sign].lines.some(([a, b]) => lineAway(h, at[a]!, at[b]!) < SIGN.wide);
      this.events.push({ type: 'fechou', sign: s, hit });
      if (hit) this.strike(s.damage, distance(s, h) > 0.05 ? toward(s, h) : 0, undefined, true);
    }
    this.signs = this.signs.filter((s) => s.t < s.fuse + SIGN.fade && !(s.t < s.fuse && s.by.state === 'morto'));
  }
  private danger(dt: number): void {
    this.constellations(dt);
    for (const o of this.omens) if ((o.wait -= dt) <= 0) for (const { x, z } of o.spots()) this.menace('chuva', x, z, o.radius, o.fuse, o.damage);
    this.omens = this.omens.filter((o) => o.wait > 0);
    for (const d of this.hazards) {
      d.t += dt;
      if (d.done || d.t < d.fuse) continue;
      d.done = true;
      this.events.push({ type: 'gelo', hazard: d });
      if (distance(d, this.hero) - HERO.radius * 0.6 < d.radius) this.strike(d.damage, distance(d, this.hero) > 0.05 ? toward(d, this.hero) : 0);
    }
    this.hazards = this.hazards.filter((d) => !d.done);
  }

  // --------------------------------------------------------------------------------------------------------- percurso

  private enter(stage: Stage): void { this.stage = stage; this.since = 0; }

  /** Enche os lugares de caça: cada grupo volta inteiro, no tempo dele, a contar da queda do último. */
  private tend(): void {
    const h = this.hero, { rounds, land } = this.place;
    for (const r of rounds ?? []) for (const p of r.packs) {
      if (p.ready && !p.ready()) continue;
      const away = distance(h, p), mine = this.foes.filter((f) => f.post?.pack === p.id && f.state !== 'morto');
      if (mine.length) { if (away > ROUND.hide && mine.every(calm)) this.foes = this.foes.filter((f) => !mine.includes(f)); continue; }
      if (this.heir?.mode === 'luta' || away > ROUND.show || this.clock < (this.fallen.get(p.id) ?? 0)) continue;
      for (const [kind, dx, dz] of p.foes) {
        const at = (FOES[kind].swims ? null : land?.stand({ x: p.x + dx, z: p.z + dz }, FOES[kind].radius)) ?? { x: p.x + dx, z: p.z + dz }, look = Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, dz) : Math.PI / 4;
        const f = this.spawn(kind, at);
        Object.assign(f, { life: this.full(kind, r.life), most: this.full(kind, r.life), gems: f.gems.map(() => FOES[kind].gems!.life * this.full(kind, r.life)), heading: look, post: { ...at, pack: p.id, round: r, look } });
      }
    }
  }
  /** Um notou, ou apanhou: vem o grupo todo, cada um no seu tempo. */
  private rouse(pack: string): void {
    if (!this.begun.has(pack)) this.begun.set(pack, this.clock);
    for (const f of this.foes) if (f.post?.pack === pack && calm(f)) { f.rest = 0.1 + 0.7 * this.roll(); this.shift(f, 'anda'); }
  }
  private fell({ pack, round: { every } }: Post): void {
    if (this.foes.some((f) => f.post?.pack === pack && f.state !== 'morto')) return;
    this.fallen.set(pack, this.clock + every);
    this.events.push({ type: 'limpou', pack, time: this.clock - (this.begun.get(pack) ?? this.clock), back: every });
    this.begun.delete(pack);
    if (this.hero.life > 0) this.hero.life = Math.min(this.might.life, this.hero.life + ROUND.heal * this.might.life);
  }

  private story(dt: number): void {
    for (const d of this.drops) d.t += dt;
    // No fim de tudo não há mais onde apertar nada: a lanterna colhe sozinha.
    if (this.stage === 'vitoria' && this.since > 1.8) this.collect(this.drops);
    if (this.roaming || this.stage === 'refugio') { this.turf(); this.shelter(); }
    if (this.stage === 'refugio') return;
    const h = this.hero, { arena, ambush, waves, throne, boss } = this.place, away = fromCenter(h.x, h.z, this.place);
    while (this.queue.length && this.queue[0]!.at <= this.since) {
      // Nascem na borda, do lado oposto ao herói, um para cada canto.
      const { kind } = this.queue.shift()!, i = this.foes.length, a = toward(h, arena) + (away < 1 ? i : 0) + (((i * 2) % 5) - 2) * 0.55, d = arena.r - 1.7;
      // O cientista não vem da beira: aparece a três passos, do lado do herói, e os dois já ficam de frente.
      if (kind === 'cientista') {
        const h = this.hero, way = toward(this.place.start, arena) - 1.25, at = this.settle(h, { x: h.x + Math.sin(way) * 3, z: h.z + Math.cos(way) * 3 }, FOES[kind].radius);
        h.heading = way;
        Object.assign(this.spawn(kind, at), { heading: way + Math.PI });
        continue;
      }
      this.spawn(kind, { x: arena.x + Math.sin(a) * d, z: arena.z + Math.cos(a) * d });
    }
    if (this.stage === 'passagem') { if (this.since > 0.8 && distance(h, throne) < 1.35) { this.events.push({ type: 'travessia' }); this.enter('travessia'); return; } if (!this.place.land) return; }
    if (this.stage === 'vencido') { if (this.since > 3.6) { this.boss = null; h.life = this.might.life; this.leave(); } return; }
    if (this.roaming || this.stage === 'emboscada') this.tend();
    // Quem é de um lugar de caça não conta: esses nunca acabam.
    const clear = !this.queue.length && this.foes.every((f) => f.state === 'morto' || f.post);
    if (this.roaming) {
      const { camps } = this.place, camp = this.quiet || this.heir?.mode === 'luta' ? undefined : camps?.find((c) => !this.woken.has(c.id) && distance(h, c) < c.wake && (c.ready?.() ?? true));
      if (camp) {
        this.woken.add(camp.id);
        this.camp = camp;
        for (const [kind, dx, dz] of camp.foes) this.spawn(kind, this.place.land?.stand({ x: camp.x + dx, z: camp.z + dz }, FOES[kind].radius) ?? { x: camp.x + dx, z: camp.z + dz });
        this.enter('emboscada');
      } else if (!camps && !this.ambushed && distance(h, ambush) < ambush.wake) {
        this.ambushed = true;
        for (const [kind, dx, dz] of ambush.foes) this.spawn(kind, { x: ambush.x + dx, z: ambush.z + dz });
        this.enter('emboscada');
      } else if (this.calling && away < arena.r - 1.6) this.close();
      if (this.stage as Stage === 'emboscada' && this.passage === 'nova') this.passage = 'aberta';
    } else if (this.stage === 'emboscada') {
      const back: Stage = this.passage === 'fechada' ? 'caminho' : 'passagem';
      if (clear) { this.camp = null; this.enter(back); }
      // Numa terra aberta dá para largar a briga: de longe eles desistem, e voltam para onde estavam.
      else if (this.camp && distance(h, this.camp) > LOST && this.foes.every((f) => f.post || distance(h, f) > LOST / 2)) { this.foes = this.foes.filter((f) => f.post); this.woken.delete(this.camp.id); this.camp = null; this.enter(back); }
      // Dá para passar correndo por eles: aí eles ficam para trás.
      else if (this.calling && away < arena.r - 1.6) { this.foes = this.foes.filter((f) => f.post); this.close(); }
    } else if (this.stage === 'entrada' && this.since > 1.3) this.start(0);
    else if (this.stage === 'onda' && clear) { h.life = Math.min(this.might.life, h.life + 0.35 * this.might.life); this.enter('pausa'); }
    else if (this.stage === 'pausa' && this.since > 2) {
      if (this.wave + 1 < waves.length) this.start(this.wave + 1);
      else if (!boss) this.leave();
      else {
        this.wave = waves.length;
        const guard = this.nine ? hard(boss) : boss;
        this.boss = { guard, x: throne.x, z: throne.z, heading: toward(throne, arena), speed: 0, life: guard.life, phase: 1, state: 'desce', t: 0, rest: 0, struck: false, hurt: 0, mark: 0, hunt: 0, calm: 9, y: 16, jump: null, rains: 0, rainRest: boss.from === 1 ? 5 : 0 };
        this.events.push({ type: 'chefe' });
        this.enter('descida');
      }
    }
  }

  /** Abre a passagem do fundo. */
  private leave(): void {
    const { waves, throne, land, field, arena } = this.place;
    // Numa terra a arena vencida se cala, e a estrada segue: não há passagem para outro lugar.
    if (field) {
      this.won.add(field);
      this.wave = -1;
      this.closed = false;
      this.events.push({ type: 'portao', closed: false }, { type: 'dominio', field, x: arena.x, z: arena.z });
      this.enter('caminho');
      return;
    }
    // Numa terra aberta a arena acabou de vez: quem cair depois acorda no pouso, e não nela.
    this.wave = land ? -1 : waves.length;
    this.closed = false;
    this.passage = 'nova';
    this.events.push({ type: 'portao', closed: false }, { type: 'passagem', x: throne.x, z: throne.z });
    this.enter('passagem');
  }

  /** Não há mais nada ali, nem porta: só resta ir embora. */
  get leaving(): boolean { return this.stage === 'caminho' && this.passage === 'aberta' && !this.place.land && !this.place.doors?.length; }
  /** Vencido o último de um lugar, e dito o que havia a dizer: o portão se abre e ele anda por ali à vontade. */
  onward(): void {
    if (this.stage !== 'vitoria') return;
    this.collect(this.drops);
    this.boss = null;
    this.closed = false;
    this.passage = 'aberta';
    this.hero.life = this.might.life;
    this.events.push({ type: 'portao', closed: false });
    this.enter('caminho');
  }

  private close(): void { this.closed = true; this.events.push({ type: 'portao', closed: true }); this.enter('entrada'); }

  private start(index: number): void {
    this.wave = index;
    this.queue = this.place.waves[index]!.map((kind, i) => ({ kind, at: 0.2 + i * 0.3 }));
    this.events.push({ type: 'onda', index });
    this.enter('onda');
  }
}

/** Até onde um grupo persegue quem foge, em metros do lugar dele. */
const LOST = 26;
/** De que lado saem as linhas do talho: a do meio primeiro. */
export const LANES = [0, -0.44, 0.44] as const;
export const isFoe = (t: Foe | Boss): t is Foe => 'kind' in t;
export const radiusOf = (t: Foe | Boss) => (isFoe(t) ? FOES[t.kind].radius : BOSS.radius * t.guard.size);
const crowd = (all: readonly Spot[], at: Spot) => all.filter((t) => distance(t, at) < SPELLS.lua.radius).length;
function turnTo(from: number, to: number, most: number): number { return wrapAngle(from + clamp(wrapAngle(to - from), -most, most)); }
