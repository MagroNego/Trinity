/**
 * Os mestres de arma da Torre: cinco pessoas do tamanho do herói, que subiram antes dele e não desceram. Não lutam como os guardiões, que são grandes e dão um golpe por vez: cada um tem a sua
 * arma, encadeia golpes em sequência, sai da frente do que vê chegando e, da metade da vida em diante, solta as sequências que guardava. Aparar qualquer golpe corta a sequência inteira.
 * Os números daqui já são os da luta: as contas do andar, que endurecem as ondas, não valem para eles.
 */
import type { FoeKind } from '../world/land';
import type { FoeDef } from './foes';

export type MasterKind = Extract<FoeKind, `mestre-${string}` | 'cientista'>;
/** Uma sequência: os golpes pelo número, na ordem, e de que distância ela serve. */
export interface Chain { readonly blows: readonly number[]; readonly near: number; readonly far: number; readonly weight: number; /** Só da metade da vida em diante. */ readonly late?: true }
export interface Duel {
  readonly chains: readonly Chain[];
  /** A que distância ele gosta de ficar enquanto espera. */ readonly space: number;
  /** Com que chance sai da frente de um golpe armado perto dele, o que faz em seguida, e de quantos em quantos segundos pode. */ readonly slip: number; readonly reply: readonly number[]; readonly every: number;
  readonly line: string;
}
/** Da metade da vida em diante ele descansa menos, e as sequências guardadas entram. `break`: a esta distância do alcance ele larga a sequência no meio. */
export const DUEL = { late: 0.5, rest: 0.62, break: 1.7, turn: 7.5 } as const;

const still = { reach: 0, arc: 0, lunge: 0 } as const, away = { shape: 'passo', damage: 0, ...still } as const;
const HUMAN = { clan: 'gente', tall: 2.05, chest: 1.15, tough: true, radius: 0.36, grit: 99, turn: 7 } as const;

interface Master { readonly def: FoeDef; readonly duel: Duel }
const master = (name: string, line: string, def: Omit<FoeDef, 'name' | 'chief' | keyof typeof HUMAN> & Partial<Pick<FoeDef, 'tall' | 'chest' | 'radius'>>, duel: Omit<Duel, 'line'>): Master => ({ def: { ...HUMAN, name, chief: line, ...def }, duel: { ...duel, line } });
const chain = (near: number, far: number, weight: number, ...blows: number[]): Chain => ({ blows, near, far, weight }), late = (near: number, far: number, weight: number, ...blows: number[]): Chain => ({ ...chain(near, far, weight, ...blows), late: true });

export const MASTERS: Readonly<Record<MasterKind, Master>> = {
  // A lança: longe de tudo. Três estocadas, a varrida comprida e o salto por cima da haste.
  'mestre-lanca': master('Iago da Lança', 'subiu para buscar ajuda. a ajuda nunca veio.', {
    life: 9000, speed: 4.3, rest: 0.95, damage: 20, reach: 3.1, arc: 0.26, from: 0.52, to: 0.62, end: 1.15, link: 0.74, lunge: 1.2,
    more: [
      { from: 0.3, to: 0.39, end: 0.95, link: 0.5, reach: 3, arc: 0.26, lunge: 0.7, damage: 16 },
      { from: 0.64, to: 0.8, end: 1.4, link: 1, reach: 3.1, arc: 1.25, lunge: 0.4, damage: 24 },
      { shape: 'baque', leap: true, from: 0.95, to: 1, end: 1.75, link: 1.25, ...still, ahead: 0, radius: 1.8, damage: 31 },
      { shape: 'carga', from: 0.72, to: 1.14, end: 1.75, link: 1.3, reach: 0.5, arc: 0, lunge: 0, run: 8, damage: 27 },
      { ...away, from: 0.03, to: 0.27, end: 0.36, link: 0.32, run: 3.2, veer: Math.PI },
    ],
  }, { space: 4.2, slip: 0.4, reply: [5, 4], every: 5, chains: [chain(0, 3.7, 3, 0, 1, 1), chain(0, 3.7, 2, 0, 2), chain(0, 3.2, 2, 2, 0), chain(3.6, 9.5, 2, 3), chain(4, 11, 2, 4), late(3.6, 9.5, 3, 3, 2, 1), late(4, 11, 2, 4, 2), late(0, 3.4, 3, 2, 1, 1, 3)] }),
  // Duas facas: colada no herói. Dá a volta nele, corta cinco vezes, e recua jogando lâminas.
  'mestre-facas': master('Berenice das Facas', 'ela contava os degraus. perdeu a conta.', {
    tall: 1.95, life: 16000, speed: 5.4, rest: 0.8, damage: 21, reach: 1.75, arc: 0.9, from: 0.4, to: 0.48, end: 0.9, link: 0.54, lunge: 1.1,
    more: [
      { from: 0.22, to: 0.3, end: 0.8, link: 0.38, reach: 1.75, arc: 0.9, lunge: 0.8, damage: 19 },
      { from: 0.48, to: 0.58, end: 1.3, link: 0.9, reach: 1.9, arc: 1.1, lunge: 1.3, damage: 40 },
      { ...away, from: 0.04, to: 0.36, end: 0.44, link: 0.38, run: 0, orbit: 2.4 },
      { shape: 'dardo', from: 0.6, to: 0.65, end: 1.2, link: 0.86, reach: 11, arc: 0, lunge: 0, count: 5, fan: 0.95, fast: 14, damage: 22 },
      { ...away, from: 0.03, to: 0.3, end: 0.4, link: 0.34, run: 4.4, veer: Math.PI },
    ],
  }, { space: 3.2, slip: 0.55, reply: [3, 1, 2], every: 4, chains: [chain(0, 2.6, 3, 0, 1, 0, 1, 2), chain(0, 2.6, 2, 0, 1, 2), chain(0, 4, 3, 3, 1, 0, 2), chain(3.4, 11, 2, 4), late(0, 3, 3, 5, 4, 3, 1, 2), late(0, 2.6, 3, 0, 1, 3, 1, 0, 2)] }),
  // O arco: a luta é chegar nela. Cada flecha se apara, e a aparada a deixa sem defesa.
  'mestre-arco': master('Jacira do Arco', 'guardou uma flecha para quem fechou a porta', {
    life: 22000, speed: 4.6, rest: 0.75, damage: 27, reach: 1.7, arc: 0.7, from: 0.42, to: 0.52, end: 1, link: 0.62, lunge: 0.7,
    more: [
      { shape: 'dardo', from: 0.78, to: 0.83, end: 1.25, link: 1, reach: 19, arc: 0, lunge: 0, count: 1, fan: 0, fast: 23, damage: 40 },
      { shape: 'dardo', from: 0.9, to: 0.95, end: 1.4, link: 1.1, reach: 17, arc: 0, lunge: 0, count: 3, fan: 0.5, fast: 19, damage: 32 },
      { shape: 'chuva', from: 0.85, to: 0.9, end: 1.7, link: 1.2, ...still, count: 7, damage: 33 },
      { ...away, from: 0.04, to: 0.38, end: 0.5, link: 0.42, run: 5.4, veer: Math.PI },
      { shape: 'dardo', from: 0.42, to: 0.47, end: 1, link: 0.6, reach: 18, arc: 0, lunge: 0, count: 1, fan: 0, fast: 23, damage: 27 },
      { ...away, from: 0.03, to: 0.3, end: 0.4, link: 0.33, run: 3.6, veer: Math.PI / 2 },
    ],
  }, { space: 8.5, slip: 0.6, reply: [4, 5], every: 4.2, chains: [chain(0, 3.2, 4, 0, 4, 5), chain(0, 4, 2, 4, 2), chain(3.2, 20, 3, 1), chain(3.2, 20, 2, 2), chain(3.2, 20, 2, 1, 5), chain(3.2, 20, 2, 6, 5, 5), chain(5, 20, 1.4, 3), late(3.2, 20, 3, 6, 5, 6, 5, 2), late(4, 20, 2, 3, 1, 5)] }),
  // O mangual: a corrente chega longe, puxa quem está fora do alcance e gira em volta de tudo.
  'mestre-mangual': master('Damião da Corrente', 'tocava o sino quando alguém ainda ouvia', {
    tall: 2.2, chest: 1.2, life: 36000, speed: 3.6, rest: 0.95, damage: 33, reach: 3.3, arc: 1.35, from: 0.68, to: 0.84, end: 1.45, link: 1, lunge: 0.5, radius: 0.42,
    more: [
      { shape: 'cauda', from: 0.85, to: 1.2, end: 1.8, link: 1.4, reach: 3.7, arc: 0, lunge: 0, damage: 34 },
      { shape: 'baque', from: 0.98, to: 1.04, end: 1.85, link: 1.35, ...still, ahead: 2.6, radius: 1.7, damage: 45 },
      { shape: 'gancho', from: 0.82, to: 1, end: 1.6, link: 1.22, reach: 8.6, arc: 0.13, lunge: 0, damage: 16 },
      { ...away, from: 0.04, to: 0.32, end: 0.42, link: 0.36, run: 3, veer: Math.PI / 2 },
    ],
  }, { space: 5, slip: 0.3, reply: [4, 0], every: 5.5, chains: [chain(0, 3.6, 3, 0, 0), chain(0, 3.6, 2, 0, 2), chain(0, 3.8, 2, 1), chain(3.6, 9, 3, 3, 0), chain(3.6, 9, 3, 3, 2), chain(0, 4.4, 1, 2), late(0, 4, 3, 1, 3, 2), late(0, 3.8, 3, 0, 1, 2), late(3.6, 9, 2, 3, 1, 0)] }),
  // O montante: uma espada do tamanho dele. Devagar, comprida, e o chão racha na direção do golpe.
  'mestre-montante': master('Otávio do Montante', 'chegou ao topo. não tinha nada lá.', {
    tall: 2.15, chest: 1.2, life: 52000, speed: 4.1, rest: 0.85, damage: 48, reach: 3.1, arc: 1.2, from: 0.7, to: 0.86, end: 1.55, link: 1, lunge: 1.2,
    more: [
      { from: 0.44, to: 0.58, end: 1.4, link: 0.76, reach: 3.1, arc: 1.2, lunge: 1, damage: 42 },
      { shape: 'baque', from: 1, to: 1.06, end: 2, link: 1.45, ...still, ahead: 2.1, radius: 1.5, damage: 64, crack: 5 },
      { shape: 'carga', from: 0.68, to: 1.08, end: 1.65, link: 1.2, reach: 0.7, arc: 0, lunge: 0, run: 8, damage: 52 },
      { shape: 'baque', leap: true, from: 1.02, to: 1.08, end: 2, link: 1.45, ...still, ahead: 0, radius: 2.2, damage: 67 },
      { shape: 'cauda', from: 0.8, to: 1.15, end: 1.75, link: 1.35, reach: 3.3, arc: 0, lunge: 0, damage: 46 },
      { ...away, from: 0.04, to: 0.28, end: 0.36, link: 0.32, run: 2.8, veer: Math.PI / 2 },
    ],
  }, { space: 4, slip: 0.45, reply: [6, 3], every: 5, chains: [chain(0, 3.6, 3, 0, 1, 2), chain(0, 3.6, 3, 0, 1), chain(0, 4.4, 2, 2), chain(3.8, 11, 2, 3), chain(3.8, 11, 2, 3, 1), chain(3.8, 9, 2, 4), late(0, 3.6, 4, 0, 1, 0, 1, 2), late(3.8, 11, 3, 3, 1, 5), late(3.8, 9, 3, 4, 0, 2), late(0, 5, 2, 6, 3)] }),
  // O cientista do farol: metade gente, que joga a chama azul, e metade obscuro, que rasga com a garra e some. Faz com a chama o que o herói faz com a dele.
  cientista: master('Lázaro, o cientista', 'um pedaço do farol ainda queima no peito dele', {
    tall: 2.1, chest: 1.2, life: 100000, speed: 4.7, rest: 0.78, damage: 54, reach: 2.3, arc: 1.1, from: 0.46, to: 0.56, end: 1.1, link: 0.64, lunge: 1.25,
    more: [
      { from: 0.27, to: 0.36, end: 1, link: 0.46, reach: 2.3, arc: 1.1, lunge: 0.95, damage: 49 },
      { shape: 'baque', from: 0.96, to: 1.02, end: 1.9, link: 1.4, ...still, ahead: 1.9, radius: 1.6, damage: 78, crack: 6 },
      { shape: 'pisca', from: 0.8, to: 0.92, end: 1.5, link: 1.08, reach: 2.4, arc: 0.95, lunge: 0.6, damage: 62 },
      { shape: 'dardo', from: 0.66, to: 0.71, end: 1.25, link: 0.92, reach: 17, arc: 0, lunge: 0, count: 3, fan: 0.52, fast: 17, damage: 45 },
      { shape: 'chuva', from: 0.85, to: 0.9, end: 1.7, link: 1.2, ...still, count: 8, damage: 49 },
      { shape: 'cauda', from: 0.92, to: 1.1, end: 1.9, link: 1.45, reach: 4.1, arc: 0, lunge: 0, damage: 62 },
      { ...away, from: 0.03, to: 0.29, end: 0.38, link: 0.33, run: 4.4, veer: Math.PI },
      { shape: 'carga', from: 0.62, to: 1.02, end: 1.6, link: 1.12, reach: 0.6, arc: 0, lunge: 0, run: 9, damage: 65 },
      { shape: 'sentenca', from: 3.2, to: 3.3, end: 9, ...still, damage: 0 },
    ],
  }, { space: 4.6, slip: 0.5, reply: [7, 4], every: 4.2, chains: [chain(0, 3.2, 3, 0, 1, 0), chain(0, 3.2, 3, 0, 1, 2), chain(0, 4, 2, 6), chain(3, 11, 3, 3, 1), chain(3.2, 20, 2, 4), chain(3.6, 12, 2, 8, 0), chain(5, 20, 1.2, 5), late(2.6, 12, 4, 3, 1, 3, 1), late(0, 4, 3, 7, 4, 4), late(3.4, 12, 3, 8, 6), late(4, 20, 2, 5, 3, 1), late(0, 4.4, 3, 0, 1, 0, 2)] }),
};
/** Os cinco da Torre. O cientista não é um deles: guarda o farol, e ninguém o vence. */
export const MASTER_KINDS = (Object.keys(MASTERS) as MasterKind[]).filter((k) => k !== 'cientista') as readonly MasterKind[];
/**
 * O golpe que fecha o primeiro ato. Com `below` da vida, ele para de sentir golpe, acende a chama do peito e trava a mira no herói por `wind` segundos; nos últimos `hold` a luz da lanterna não
 * deixa mais o herói sair do lugar. Aí some, aparece na frente dele, e acerta: nem aparar, nem esquivar, nem a guarda seguram. A luta até ali é de verdade.
 */
export const DOOM = { blow: 9, below: 0.25, wind: 3.2, hold: 0.9, pulse: 0.4 } as const;
export const duelOf = (kind: FoeKind): Duel | undefined => (MASTERS as Partial<Record<FoeKind, Master>>)[kind]?.duel;
