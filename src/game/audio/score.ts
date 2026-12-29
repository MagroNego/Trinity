/**
 * A música, em dados. Um motivo de três notas atravessa o jogo inteiro (a quinta que sobe e a sétima que não resolve); cada lugar o diz
 * do seu jeito. Na torre a música é uma só, em dez variações sobre o mesmo baixo que desce: a cada andar ela sobe meio tom, e outra
 * voz entra por cima das que já falavam. No alto estão todas, e nenhuma se entende sozinha.
 *
 * Nada aqui toca: `notesAt` só diz que notas começam num passo. O tempo é contado em semicolcheias.
 */
import type { Instrument } from './instruments';

export const STEPS = 16;
/** Do passeio ao fim da luta com um chefe. */
export type Tension = 0 | 1 | 2 | 3;
export interface Note { inst: Instrument; midi: number; /** Em passos. */ long: number; vel: number; pan: number }
/** Uma frase: passo, altura a partir da tônica, duração em passos. */
type Phrase = readonly (readonly [step: number, tone: number, long: number])[];
export interface Theme {
  bpm: number;
  /** A tônica, em MIDI. */
  root: number;
  /** Um acorde por compasso, em semitons a partir da tônica; o primeiro é o baixo. */
  chords: readonly (readonly number[])[];
  /** O canto, contado do começo do ciclo. */
  tune: Phrase;
  lead: Instrument;
  /** Quem dedilha, e em que passos de cada compasso. */
  pluck: Instrument;
  picks: readonly number[];
  bed: Instrument;
  /** Quanto o tempo aperta na luta. */
  drive?: number;
  hits?: Instrument;
}

const MINOR = (r: number) => [r, r + 7, r + 12, r + 15], MAJOR = (r: number) => [r, r + 7, r + 12, r + 16], HANG = (r: number) => [r, r + 7, r + 12, r + 17];
/** O motivo: tônica, quinta, sétima. */
const CALL = (at: number, up = 0, long = 4): Phrase => [[at, up, long], [at + long, up + 7, long], [at + 2 * long, up + 10, long * 2]];

const PLACES = {
  // Chove. A melodia é a de quem espera alguém voltar.
  vila: { bpm: 72, root: 50, lead: 'flauta', pluck: 'harpa', bed: 'nevoa', picks: [0, 3, 6, 10, 12], chords: [MINOR(0), MAJOR(-4), MAJOR(3), MAJOR(-2), MINOR(5), MINOR(0), HANG(-5), MAJOR(-5)], tune: [...CALL(0, 12), [18, 20, 4], [22, 19, 2], [24, 15, 8], [36, 15, 4], [40, 19, 4], [44, 22, 4], [48, 19, 12], [64, 17, 6], [70, 15, 2], [72, 12, 8], [80, 15, 4], [84, 14, 4], [88, 12, 8], [100, 14, 4], [104, 12, 4], [112, 11, 14]] },
  bosque: { bpm: 88, root: 55, lead: 'flauta', pluck: 'harpa', bed: 'nevoa', picks: [0, 2, 4, 6, 7, 10, 12, 14], chords: [MINOR(0), MAJOR(5), MINOR(0), MAJOR(-2), MAJOR(3), MAJOR(5), MINOR(-5), MINOR(-5)], tune: [...CALL(0, 0, 3), [16, 9, 4], [20, 7, 4], [24, 5, 8], [32, 7, 3], [35, 10, 3], [38, 12, 6], [48, 14, 6], [56, 10, 6], [64, 15, 4], [68, 14, 4], [72, 10, 8], [80, 9, 6], [88, 5, 6], [96, 7, 14]] },
  // Neve: quase nada, e muito espaço entre uma nota e outra.
  passo: { bpm: 58, root: 47, lead: 'vidro', pluck: 'sino', bed: 'nevoa', picks: [0, 7, 11], chords: [MINOR(0), MAJOR(-4), MAJOR(3), MAJOR(-2), MINOR(5), MAJOR(-4), HANG(-5), MAJOR(-5)], tune: [...CALL(0, 12, 6), [32, 27, 10], [48, 26, 10], [64, 24, 6], [70, 20, 8], [84, 19, 10], [100, 17, 6], [112, 18, 12]] },
  lua: { bpm: 96, root: 50, lead: 'coro', pluck: 'harpa', bed: 'nevoa', picks: [0, 3, 6, 8, 11, 14], drive: 1.42, chords: [MINOR(0), MINOR(0), MAJOR(-4), MAJOR(-2), MINOR(5), MAJOR(-4), MINOR(-5), MAJOR(-5)], tune: [...CALL(0, 12), [32, 20, 8], [40, 19, 4], [44, 15, 4], [48, 17, 12], [64, 17, 4], [68, 20, 4], [72, 24, 8], [80, 22, 8], [88, 20, 8], [96, 19, 14], [112, 18, 14]] },
  // Fim de expediente numa cidade a vapor: compasso arrastado, acordes que não resolvem.
  cidade: { bpm: 72, root: 48, lead: 'vidro', pluck: 'harpa', bed: 'nevoa', picks: [0, 3, 6, 11, 14], chords: [MINOR(0), MINOR(5), MAJOR(-2), MAJOR(3), MAJOR(-4), MINOR(5), HANG(-5), MAJOR(-5)], tune: [[0, 19, 6], [7, 22, 2], [10, 20, 6], [20, 15, 8], [32, 17, 6], [39, 20, 2], [42, 19, 8], [54, 14, 8]] },
  // Um lugar de esperar: devagar, sem tambor, e a melodia sempre volta para a mesma nota.
  amparo: { bpm: 60, root: 52, lead: 'flauta', pluck: 'sino', bed: 'nevoa', picks: [0, 6, 11], chords: [MAJOR(0), MINOR(-3), MAJOR(5), HANG(-5), MINOR(2), MAJOR(-4), MAJOR(0), HANG(-5)], tune: [...CALL(0, 12, 6), [40, 19, 8], [48, 24, 12], [66, 22, 6], [74, 19, 12], [96, 17, 8], [108, 19, 16]] },
  // De noite, contando estrela: notas altas e espaçadas, e um acorde que quase resolve.
  crowford: { bpm: 66, root: 49, lead: 'vidro', pluck: 'harpa', bed: 'nevoa', picks: [0, 5, 7, 10, 14], chords: [MINOR(0), MAJOR(3), HANG(-2), MAJOR(-4), MINOR(5), MAJOR(-2), HANG(0), MINOR(-5)], tune: [...CALL(0, 12, 5), [22, 27, 6], [30, 24, 8], [44, 20, 4], [48, 22, 10], [64, 19, 5], [70, 24, 5], [76, 31, 12], [96, 29, 6], [104, 24, 14]] },
  // Onde ninguém luta. A única em modo maior.
  refugio: { bpm: 80, root: 53, lead: 'flauta', pluck: 'harpa', bed: 'nevoa', picks: [0, 4, 6, 8, 10, 14], chords: [MAJOR(0), MINOR(4), MAJOR(5), MAJOR(7), MINOR(9), MAJOR(5), MINOR(2), HANG(-5)], tune: [[0, 12, 4], [4, 19, 4], [8, 16, 8], [18, 16, 2], [20, 19, 4], [24, 23, 8], [32, 21, 6], [38, 17, 2], [40, 16, 8], [48, 14, 12], [64, 16, 4], [68, 12, 4], [72, 9, 8], [80, 12, 6], [88, 9, 6], [96, 14, 6], [104, 12, 6], [112, 14, 12]] },
} as const satisfies Record<string, Theme>;

/** O baixo da torre desce quatro degraus e recomeça. Por cima dele, a cada andar, entra mais uma voz. */
const GROUND = [MINOR(0), MINOR(-2), MAJOR(-4), MAJOR(-5)];
const TONGUES: readonly { lead: Instrument; pluck: Instrument; bed: Instrument; picks: readonly number[]; hits?: Instrument }[] = [
  { lead: 'coro', pluck: 'harpa', bed: 'nevoa', picks: [0, 6, 12] }, { lead: 'flauta', pluck: 'harpa', bed: 'nevoa', picks: [0, 2, 4, 6, 8, 10, 12, 14] },
  { lead: 'coro', pluck: 'bigorna', bed: 'nevoa', picks: [0, 6, 8, 14], hits: 'bigorna' }, { lead: 'vidro', pluck: 'vidro', bed: 'nevoa', picks: [0, 5, 10] },
  { lead: 'flauta', pluck: 'harpa', bed: 'orgao', picks: [0, 3, 4, 7, 8, 11, 12, 15] }, { lead: 'flauta', pluck: 'harpa', bed: 'nevoa', picks: [0, 3, 5, 8, 11, 13] },
  { lead: 'sino', pluck: 'sino', bed: 'orgao', picks: [0, 8], hits: 'sino' }, { lead: 'vidro', pluck: 'sino', bed: 'nevoa', picks: [0, 3, 6, 9, 12, 15] },
  { lead: 'coro', pluck: 'harpa', bed: 'orgao', picks: [0, 4, 6, 10, 12] }, { lead: 'coro', pluck: 'sino', bed: 'orgao', picks: [0, 2, 3, 6, 8, 10, 11, 14], hits: 'bigorna' },
];
/** O canto de cada andar: quatro compassos, e o motivo sempre numa altura diferente. */
const VERSES: readonly Phrase[] = [
  [...CALL(0, 12), [32, 20, 8], [40, 19, 8], [48, 14, 14]], [[0, 24, 2], [2, 22, 2], [4, 19, 4], [8, 22, 2], [10, 19, 2], [12, 15, 4], [16, 17, 6], [24, 14, 6], [32, 20, 4], [36, 19, 4], [40, 15, 6], [48, 19, 4], [52, 18, 10]],
  [[0, 12, 6], [6, 12, 2], [8, 19, 8], [16, 17, 6], [22, 17, 2], [24, 14, 8], [32, 15, 8], [40, 12, 8], [48, 11, 14]], [[0, 24, 12], [16, 22, 12], [32, 27, 6], [38, 24, 8], [48, 23, 14]],
  [...CALL(0, 0, 2), [8, 12, 2], [10, 10, 2], [12, 7, 4], [16, 5, 2], [18, 10, 2], [20, 14, 4], [24, 10, 8], [32, 8, 2], [34, 12, 2], [36, 15, 4], [40, 12, 8], [48, 7, 4], [52, 11, 4], [56, 14, 8]],
  [[0, 19, 3], [3, 24, 3], [6, 22, 6], [16, 22, 3], [19, 17, 3], [22, 14, 6], [32, 20, 3], [35, 24, 3], [38, 27, 8], [48, 26, 6], [56, 23, 6]], [[0, 12, 16], [16, 10, 16], [32, 8, 16], [48, 11, 16]],
  [[0, 31, 3], [6, 27, 3], [12, 24, 4], [18, 29, 3], [24, 26, 4], [32, 32, 3], [38, 27, 3], [44, 24, 4], [48, 30, 6], [56, 26, 8]], [...CALL(0, 12, 2), [8, 24, 8], [16, 22, 2], [18, 20, 2], [20, 17, 4], [24, 14, 8], [32, 15, 2], [34, 20, 2], [36, 24, 8], [48, 23, 4], [52, 19, 4], [56, 14, 8]],
  [...CALL(0, 12), [16, 24, 4], [20, 26, 4], [24, 22, 8], [32, 27, 8], [40, 24, 8], [48, 30, 6], [54, 26, 2], [56, 23, 8]],
];

/** O tema de um lugar. `andar3` é a terceira variação. */
export function themeOf(place: string): Theme {
  const n = /^andar(\d+)$/.exec(place)?.[1];
  if (!n) return PLACES[place as keyof typeof PLACES] ?? PLACES.vila;
  const i = Math.min(10, Math.max(1, Number(n))) - 1;
  return { bpm: 84 + 2 * i, root: 45 + i, chords: GROUND, tune: VERSES[i]!, drive: 1.36, ...TONGUES[i]! };
}
/** Quanto dura um passo, em segundos. */
export const stepTime = (theme: Theme, tension: Tension): number => 60 / (theme.bpm * (tension ? theme.drive ?? 1.3 : 1) * (tension === 3 ? 1.07 : 1)) / 4;

/** O que começa no passo `step`, contado desde que a música entrou. */
export function notesAt(place: string, step: number, tension: Tension): Note[] {
  const theme = themeOf(place), bars = theme.chords.length, cycle = bars * STEPS, at = ((step % cycle) + cycle) % cycle, bar = Math.floor(at / STEPS), beat = at % STEPS, round = Math.floor(step / cycle), chord = theme.chords[bar]!, out: Note[] = [];
  const add = (inst: Instrument, tone: number, long: number, vel: number, pan = 0) => out.push({ inst, midi: theme.root + tone, long, vel, pan });
  const fight = tension > 0;
  if (beat === 0) chord.slice(1).forEach((c, i) => add(theme.bed, c, STEPS, fight ? 0.55 : 0.8, (i - 1) * 0.5));
  // Andando, o baixo respira; lutando, corre em colcheias, com a oitava no contratempo.
  if (!fight ? beat === 0 || beat === 10 : beat % 2 === 0) add('baixo', chord[0]! - 12 + (fight && beat % 4 === 2 ? 12 : 0), fight ? 1.6 : beat ? 5 : 9, fight ? (beat % 8 ? 0.62 : 0.9) : 0.6);
  const pick = theme.picks.indexOf(beat);
  // Com o chefe, o dedilhado cede lugar às vozes, compasso sim, compasso não.
  if (pick >= 0 && (tension < 2 || bar % 2)) add(theme.pluck, chord[1 + ((pick * 2 + bar) % 3)]! + (pick % 3 === 2 ? 12 : 0), 3, 0.5 + 0.2 * (beat % 8 === 0 ? 1 : 0), pick % 2 ? 0.35 : -0.35);
  // O canto espera uma volta para entrar, e na luta comum se cala: quem fala são os golpes.
  if ((!fight && round % 2 === 1) || tension >= 2) for (const [s, tone, long] of theme.tune) if (s === at) add(tension >= 2 && theme.lead === 'flauta' ? 'arco' : theme.lead, tone, tension >= 2 ? long * 0.95 : long, tension >= 2 ? 0.95 : 0.8);
  if (fight) {
    // Cordas em ostinato: 3 + 3 + 2.
    if (beat % 2 === 0) add('arco', chord[1 + ((beat / 2) % 3)]!, 1.4, [0, 6, 12].includes(beat) ? 0.95 : 0.55, 0.3);
    if (beat === 0 || beat === 6 || (tension >= 2 && beat === 10) || (tension === 3 && beat === 14)) add('bumbo', 0, 1, beat ? 0.7 : 1);
    if (beat === 4 || beat === 12) add('tambor', 12, 1, 0.8, -0.2);
    if (tension >= 2 && (beat === 15 || (bar % 2 && beat === 13))) add('tambor', 24, 1, 0.55, 0.4);
    if (beat % (tension === 3 ? 1 : 2) === 0) add('chocalho', 0, 1, beat % 4 === 2 ? 0.9 : 0.5, 0.5);
    if (theme.hits && beat === 8) add(theme.hits, 12, 2, 0.7, 0.5);
    if (tension >= 2 && beat === 0) for (const c of chord.slice(1, 3)) add('coro', c + 12, STEPS * 0.9, tension === 3 ? 0.75 : 0.5, c % 2 ? 0.5 : -0.5);
  }
  return out;
}
