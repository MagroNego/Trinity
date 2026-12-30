/**
 * O relógio do mundo: que horas são e quanto dura um dia. Só contas, sem tela. Quem conta o tempo é a jornada (`Journey.time`, em segundos de jogo, que não
 * correm nos menus, no mapa nem numa conversa), e por isso a hora já vai no que se guarda: as jornadas de antes continuam valendo, cada uma com a sua.
 *
 * Para o que leva tempo, como uma planta que cresce: guarde o `journey.time` de quando começou, e `daysSince` diz quantos dias do mundo passaram.
 */

/** Um dia, em segundos de jogo: uma hora por minuto. É o passo que o relógio da torre de Montferraz sempre teve. */
export const DAY = 24 * 60;
/** A hora em que uma jornada nova começa. "Bom dia! Dormiu bem?", diz a lanterna. */
export const WAKE = 8;
/** A hora em que cada lugar tem a luz com que foi desenhado. */
export const NOON = 12;

/** Que horas são, de 0 a 24, com `time` segundos de jornada. */
export const hourAt = (time: number): number => (WAKE + (time / DAY) * 24) % 24;
/** Quantos dias do mundo, inteiros ou não, passaram entre dois momentos da jornada. */
export const daysSince = (then: number, now: number): number => Math.max(0, now - then) / DAY;
