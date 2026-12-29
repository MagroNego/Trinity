/**
 * As skills da foice: as nove primeiras, e a Vazante. Uma reserva só de lua paga todas; os cortes e o chute a devolvem. Tempos em segundos, distâncias em metros.
 *
 * As recargas têm uma regra só: as cinco da volta curta, e a Vazante, levam o mesmo `BEAT`. Com recargas iguais, cada uma volta na mesma ordem e no mesmo espaço
 * em que foi usada, qualquer que seja a ordem de quem joga; e `BEAT` é quanto leva usar as cinco sem pressa. As duas que abrem e fecham a volta
 * inteira levam `LONG`, menos do que ela dura. Recargas diferentes entre si voltam embaralhadas, e nenhuma sequência fecha.
 *
 * Cada skill diz quando solta: `next` é quando qualquer outra pode sair, e `YIELD`, quem pode cortá-la antes disso.
 */
export const BEAT = 3.5, LONG = 5;
export const MOVES = {
  /** Corre até o alvo da mira, a até `reach`, e corta. Correndo, nada o interrompe. Sem alvo, avança `blind`. */
  encalco: { cost: 8, rest: BEAT, reach: 9.5, blind: 4.2, stop: 1.3, speed: 27, least: 0.09, most: 0.34, cut: 0.1, next: 0.17, end: 0.38, span: 2.6, arc: 1.2, damage: 90, posture: 20 },
  /** Curto e seco. Corta a volta de quase tudo, interrompe quem ia bater e devolve lua se pegar em alguém. Fere pouco: o que ele deixa é a mão firme, com `crit` a mais de chance de crítico em tudo por `keen` segundos. */
  chute: { cost: 0, rest: BEAT / 2, from: 0.07, to: 0.15, next: 0.24, end: 0.38, span: 1.9, arc: 0.95, damage: 35, posture: 40, moon: 3, keen: 6, crit: 0.15 },
  /** Um golpe que sobe do chão, `ahead` à frente. Quem não é pesado fica no ar um segundo e meio. */
  preamar: { cost: 14, rest: BEAT, from: 0.22, next: 0.52, end: 0.72, ahead: 1.5, radius: 2.7, damage: 80, posture: 30, up: 6.2, drift: 0.45, /** Quem subiu há menos disso já sabe cair: sobe metade. */ weary: 7 },
  /** Encolhe e explode. Quem está no ar é cravado no chão e leva `slam` vezes. Passando de `most`, cada um a mais leva `spare`. */
  condensacao: { cost: 16, rest: BEAT, from: 0.26, next: 0.44, end: 0.62, ahead: 1.6, radius: 3, damage: 130, posture: 30, most: 4, spare: 0.5, slam: 2 },
  /** Gira avançando `step`, com `hits` cortes, e a mira o conduz a `turn` radianos por segundo. Os leves ele empurra; só quem é pesado o segura. O giro de volta entra entre `open` e `shut`. */
  colheita: { cost: 14, rest: BEAT, from: 0.1, tick: 0.17, hits: 5, next: 0.95, end: 1.12, step: 4.4, turn: 2.6, span: 2.5, arc: 1.75, damage: 47, posture: 9, open: 0.3, shut: 1.25 },
  /** Só sai de dentro da colheita: volta girando e traz junto quem estiver perto. */
  reversa: { cost: 10, rest: 0, from: 0.06, tick: 0.15, hits: 4, next: 0.62, end: 0.82, back: 1.6, span: 2.8, damage: 43, posture: 10, drag: 3.4 },
  /** Uma volta inteira da foice, em `spin`, e outra rente ao chão, em `from`, que leva as pernas: quem não é pesado fica `down` segundos caído. */
  vazante: { cost: 10, rest: BEAT, spin: 0.07, from: 0.26, next: 0.41, end: 0.6, step: 0.8, span: 2.8, damage: 50, low: 75, posture: 10, trip: 32, down: 1.5, /** Quem caiu, ou subiu, há menos disso já espera por ela: fica metade. */ weary: 7 },
  /** `wind` segundos encolhido, com a mão na lâmina, apanhando sem ser interrompido; e um corte deitado, que pega tudo o que estiver no leque à frente. */
  caca: { cost: 26, rest: LONG, wind: 1.5, to: 1.62, next: 1.8, end: 2.05, span: 5.6, arc: 1.3, step: 1.4, damage: 560, posture: 110 },
  /** Um tiro que se curva para o alvo. Quem leva fica `time` segundos recebendo `weak` vezes o dano e `crack` vezes na postura. */
  marca: { cost: 8, rest: LONG, from: 0.12, next: 0.32, end: 0.46, speed: 24, life: 0.65, half: 0.55, bend: 5, damage: 20, posture: 10, time: 8, weak: 1.25, crack: 1.5 },
} as const;
export type Move = keyof typeof MOVES;
export const MOVE_NAMES = Object.keys(MOVES) as readonly Move[];
export const restedMoves = (): Record<Move, number> => Object.fromEntries(MOVE_NAMES.map((m) => [m, 0])) as Record<Move, number>;

/** O que os cortes comuns valem aqui: metade do dano, e a lua de volta. `extra` por inimigo a mais no mesmo corte, até `most`. */
export const BASIC = { damage: 0.5, moon: 2, extra: 0.5, most: 3, posture: 8, closing: 18 } as const;
/** Lua por segundo, sempre; quase apagada (abaixo de `low`), a chama se reacende sozinha, a `ember`: sem frasco ainda se luta, só que a meia rotação. E quanto devolve cada caído. */
export const TIDE = 1, EMBER = { low: 18, tide: 2.5 } as const, REAPED = 1;
/**
 * O tempo não segura mais a rotação: quem a segura é a lua. Cheia, ela paga umas duas voltas; dali em diante é a lanterna que bebe. Um frasco devolve
 * `moon` na hora, sem interromper nada, e o próximo sai em `rest` segundos: juntos, dão conta da rotação inteira sem parar. São feitos para se gastar às
 * centenas. `most` é quantos cabem, e `few`, com quantos o painel avisa.
 */
export const FLASK = { moon: 40, rest: 2.5, most: 999, price: 5, start: 30, few: 20 } as const;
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
  vazante: { chute: MOVES.vazante.from + 0.02 },
};

/**
 * Postura: cada inimigo aguenta `hold` antes de abrir a guarda. Enche com o que as skills batem e volta a esvaziar se passarem `wait` segundos sem
 * nada. Quebrada, ele fica aberto por `open` segundos e leva `bonus` vezes o dano. É ela que cobra constância.
 */
export const POSTURE = { hold: { guerreiro: 90, lanceiro: 70, bruto: 230, lobo: 60, encharcado: 65, glacial: 75, cervo: 100, 'cervo-chuva': 105, 'cervo-neve': 110, urso: 300, 'urso-chuva': 310, 'urso-neve': 330, druida: 70, atlante: 95, mareante: 90, gigante: 560, pomareiro: 1000, arvore: 340, andarilho: 380, anciao: 620, 'lobo-veio': 80, 'urso-veio': 340, dragao: 900, leviata: 900, javali: 120, 'javali-velho': 320, mula: 330, guarda: 125, alferes: 95, mancha: 65, vulto: 110, estaca: 240, breu: 330, apagador: 820, lenhador: 150, toco: 950, 'mestre-lanca': 420, 'mestre-facas': 400, 'mestre-arco': 340, 'mestre-mangual': 640, 'mestre-montante': 720, boneco: 9999, serpentario: 880, golem: 420, nevao: 85, malho: 260, foleiro: 110, gemeos: 150, escorpiao: 380, sagitario: 120, cientista: 900, 'herdeiro-outono': 620, 'herdeira-chuva': 560, 'herdeiro-neve': 760 }, wait: 2.4, back: 42, open: 2.3, bonus: 1.35, /** Quanto da conta passa para um chefe, que tem a dele. */ boss: 2.2, bossWait: 3, bossBack: 130 } as const;
/**
 * Pés firmes: um chefe solto, ou um dos grandes, se levanta da guarda quebrada sem que nada a quebre de novo por estes segundos, e responde depois de
 * `answer`. Cada quebra deixa a seguinte `more` mais cara, até `most` vezes. Sem isto, quem não parasse de bater nunca o deixava se mexer.
 */
export const FIRM = { chief: 4, big: 3, more: 0.15, most: 1.6, answer: 0.6 } as const;
/** Golpe crítico: quantas vezes ele fere, e a chance de quem não veste nada para isso. */
export const CRIT = { times: 1.6, chance: 0.1 } as const;
/** Pelas costas: quantas vezes fere, e a partir de que ângulo, contado da frente de quem apanha. No ar e no chão não há costas. */
export const BACK = { times: 1.25, from: 1.95 } as const;
/** Quem está caído no chão leva isto a mais. */
export const FELLED = 1.15;
/** O que os inimigos têm a mais, agora que ele tem tudo isto na mão e sem espera: a vida deles, e quanto ferem eles e os chefes. */
export const HARSH = { life: 1.25, foe: 1.75, boss: 1.08 } as const;
