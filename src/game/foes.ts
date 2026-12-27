/**
 * Quem luta contra ele, só em números: corpo, golpes e jeito. O bestiário em palavras está em `docs/bestiario.md`; os corpos, em `src/models`.
 */
import type { FoeKind } from './place';

/** A família: é dela que vem o jeito de lutar. */
export type Clan = 'gente' | 'lobo' | 'cervo' | 'urso';
/** O que um golpe deixa nele, conforme a terra: o gelo prende o passo, a brasa segue queimando, a chuva leva lua. */
export type Touch = 'gelo' | 'brasa' | 'chuva';
/**
 * Um golpe. `corte` pega quem está no leque à frente; `carga` corre em linha reta `run` metros, e o corpo é a arma; `baque` cai `ahead` metros à
 * frente e pega o que estiver em `radius`. `near` e `far` são as distâncias de que ele sai.
 */
export interface Blow {
  readonly shape?: 'corte' | 'carga' | 'baque';
  readonly from: number; readonly to: number; readonly end: number;
  readonly reach: number; readonly arc: number; readonly damage: number; readonly lunge: number;
  readonly run?: number; readonly ahead?: number; readonly radius?: number;
  readonly near?: number; readonly far?: number; /** Na distância dele, com que frequência sai. */ readonly often?: number;
}
export interface FoeDef extends Blow {
  readonly name: string; readonly clan: Clan; readonly touch?: Touch;
  readonly life: number; readonly radius: number; readonly speed: number; readonly rest: number;
  /** Pesado: golpe leve não o para, nem sobe na preamar. */ readonly tough: boolean;
  /** Quantos cortes seguidos aguenta antes de revidar. */ readonly grit: number;
  /** A que altura fica a cabeça, e a do peito, onde sai o número do dano. */ readonly tall: number; readonly chest: number;
  /** De que distância nota quem chega, num lugar de caça. Quem não é agressivo só se mexe quando se esbarra nele, ou quando apanha. */ readonly sight?: number;
  /** Antes de atacar ele avisa, por este tempo. Quem recua a tempo é deixado em paz. */ readonly warn?: number;
  readonly more?: readonly Blow[];
}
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

/** `lunge` é quanto ele avança no golpe. Depois de `grit` cortes seguidos ele para de recuar e revida: é hora de sair, aparar ou jogá-lo para cima. */
export const FOES: Readonly<Record<FoeKind, FoeDef>> = {
  guerreiro: { ...MAN, name: 'Guerreiro caído', life: 260, radius: 0.38, speed: 3.5, reach: 1.75, arc: 0.85, from: 0.4, to: 0.52, end: 1, damage: 15, rest: 0.8, lunge: 0.9, grit: 6 },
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
};
export const FOE_KINDS = Object.keys(FOES) as readonly FoeKind[];
/** O golpe que ele está dando: o de sempre, ou um dos outros. */
export const blowOf = (f: { readonly kind: FoeKind; readonly blow: number }): Blow => FOES[f.kind].more?.[f.blow - 1] ?? FOES[f.kind];
export const isWolf = (kind: FoeKind): boolean => FOES[kind].clan === 'lobo';
/** Bicho, e não gente. */
export const isBeast = (kind: FoeKind): boolean => FOES[kind].clan !== 'gente';
/** A que altura do chão fica o alto da cabeça de cada um. */
export const tallOf = (kind: FoeKind): number => FOES[kind].tall;
/** O que fica nele: o frio prende o passo, a esta fração; a brasa fere a cada `tick`; a chuva tira lua de uma vez. */
export const TOUCH = { gelo: { time: 2.2, walk: 0.62 }, brasa: { time: 3, tick: 0.5, share: 0.012 }, chuva: { moon: 22 } } as const;
