/**
 * As nove skills da foice. Uma reserva só de lua paga todas; os cortes e o chute a devolvem. As recargas foram acertadas para tudo voltar em
 * `CYCLE` segundos: uns cinco de abertura e o resto de recuperação, com as três mais curtas voltando no meio. Tempos em segundos, distâncias em metros.
 *
 * Cada skill diz quando solta: `next` é quando qualquer outra pode sair, e `YIELD`, quem pode cortá-la antes disso.
 */
export const CYCLE = 12;
export const MOVES = {
  /** Corre até o alvo da mira, a até `reach`, e corta. Correndo, nada o interrompe. Sem alvo, avança `blind`. */
  encalco: { cost: 6, rest: 6, reach: 9.5, blind: 4.2, stop: 1.3, speed: 27, least: 0.09, most: 0.34, cut: 0.1, next: 0.17, end: 0.38, span: 2.6, arc: 1.2, damage: 80, posture: 20 },
  /** Curto e seco. Corta a volta de quase tudo, interrompe quem ia bater e devolve lua se pegar em alguém. */
  chute: { cost: 0, rest: 3, from: 0.07, to: 0.15, next: 0.24, end: 0.38, span: 1.9, arc: 0.95, damage: 35, posture: 40, moon: 10 },
  /** Um golpe que sobe do chão, `ahead` à frente. Quem não é pesado fica no ar um segundo e meio. */
  preamar: { cost: 14, rest: 10, from: 0.22, next: 0.52, end: 0.72, ahead: 1.5, radius: 2.7, damage: 70, posture: 30, up: 6.2, drift: 0.45 },
  /** Encolhe e explode. Quem está no ar é cravado no chão e leva `slam` vezes. Passando de `most`, cada um a mais leva `spare`. */
  condensacao: { cost: 16, rest: 6, from: 0.26, next: 0.44, end: 0.62, ahead: 1.6, radius: 3, damage: 130, posture: 30, most: 4, spare: 0.5, slam: 2 },
  /** Gira avançando `step`, com `hits` cortes. O giro de volta entra entre `open` e `shut`. */
  colheita: { cost: 14, rest: 8, from: 0.1, tick: 0.17, hits: 5, next: 0.95, end: 1.12, step: 2.6, span: 2.5, arc: 1.75, damage: 52, posture: 9, open: 0.3, shut: 1.25 },
  /** Só sai de dentro da colheita: volta girando e traz junto quem estiver perto. */
  reversa: { cost: 12, rest: 0, from: 0.06, tick: 0.15, hits: 4, next: 0.62, end: 0.82, back: 1.6, span: 2.8, damage: 48, posture: 10, drag: 3.4 },
  /** `wind` segundos enchendo a lâmina, apanhando sem ser interrompido, e um corte numa faixa inteira à frente. */
  caca: { cost: 24, rest: 12, wind: 1.5, to: 1.62, next: 1.8, end: 2.05, long: 7.5, half: 1.5, step: 1.4, damage: 420, posture: 110 },
  /** Um tiro que se curva para o alvo. Quem leva fica `time` segundos recebendo `weak` vezes o dano e `crack` vezes na postura. */
  marca: { cost: 8, rest: 12, from: 0.12, next: 0.32, end: 0.46, speed: 24, life: 0.65, half: 0.55, bend: 5, damage: 20, posture: 10, time: 8, weak: 1.25, crack: 1.5 },
} as const;
export type Move = keyof typeof MOVES;
export const MOVE_NAMES = Object.keys(MOVES) as readonly Move[];
export const restedMoves = (): Record<Move, number> => Object.fromEntries(MOVE_NAMES.map((m) => [m, 0])) as Record<Move, number>;

/** O que os cortes comuns valem aqui: metade do dano, e a lua de volta. `extra` por inimigo a mais no mesmo corte, até `most`. */
export const BASIC = { damage: 0.5, moon: 5, extra: 1, most: 3, posture: 8, closing: 18 } as const;
/** Lua por segundo, sempre. Sozinha não paga a rotação: é preciso bater. */
export const TIDE = 2;
/** A guarda: segurado o botão, golpe que venha da frente (`arc` é a meia abertura) fere igual, mas não o interrompe. Cada um custa lua. */
export const GUARD = { arc: 1.25, cost: 6, walk: 0.34 } as const;

/** De quem o chute pode cortar a volta, e a partir de quando. O que não está aqui, ele não corta. A colheita, só depois de dois cortes. */
export const YIELD: Readonly<Partial<Record<Move, Readonly<Partial<Record<Move, number>>>>>> = {
  encalco: { chute: 0.1 },
  preamar: { chute: MOVES.preamar.from, condensacao: MOVES.preamar.from + 0.06 },
  condensacao: { chute: MOVES.condensacao.from + 0.02 },
  colheita: { chute: MOVES.colheita.from + MOVES.colheita.tick * 1.2, reversa: MOVES.colheita.open },
  reversa: { chute: MOVES.reversa.from + MOVES.reversa.tick * 1.2 },
  marca: { chute: MOVES.marca.from + 0.02 },
  // Desistir da caça é uma escolha: a lua gasta não volta.
  caca: { chute: 0.12 },
};

/**
 * Postura: cada inimigo aguenta `hold` antes de abrir a guarda. Enche com o que as skills batem e volta a esvaziar se passarem `wait` segundos sem
 * nada. Quebrada, ele fica aberto por `open` segundos e leva `bonus` vezes o dano. É ela que cobra constância.
 */
export const POSTURE = { hold: { guerreiro: 90, lanceiro: 70, bruto: 230, lobo: 60, glacial: 75 }, wait: 2.4, back: 42, open: 2.3, bonus: 1.35, /** Quanto da conta passa para um chefe, que tem a dele. */ boss: 2.2, bossWait: 3, bossBack: 130 } as const;
/** Quanto os golpes dos inimigos ferem a mais, agora que ele tem tudo isto na mão. */
export const HARSH = { foe: 1.3, boss: 1.08 } as const;
