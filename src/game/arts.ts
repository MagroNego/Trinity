/**
 * Os comandos: golpes que saem dos mesmos dois botões, conforme para onde ele anda na hora do toque. Gastam pouca lua e recarregam depressa;
 * recarregando, ou sem lua, o botão faz o golpe de sempre. É o que deixa a luta sem pausa: há quase sempre um pronto para emendar no outro.
 * Tempos em segundos, distâncias em metros.
 */
export const ARTS = {
  /** Frente e pesado: uma crescente em pé, maior que ele, que anda com o corte. Segurado, enche como o pesado: `top` é onde ele espera. */
  arrebenta: { cost: 8, rest: 2.6, top: 0.1, from: 0.17, to: 0.27, next: 0.36, end: 0.56, long: 5.4, more: 2.2, half: 1.05, damage: 120, step: 1.9 },
  /** Trás e leve: gira, e quem estiver a menos de `radius` é arrastado em volta dele. Dura enquanto o botão estiver apertado; solto, estoura. */
  redemoinho: { cost: 12, rest: 5, from: 0.1, tick: 0.17, least: 0.46, most: 1.5, next: 0.16, end: 0.3, radius: 3.5, orbit: 1.75, spin: 6.4, pull: 5, walk: 0.5, damage: 17, burst: 85 },
  /** Trás e pesado: ele some para trás, sem que ninguém o acerte, e o vulto que ficou corta em volta sozinho depois de `fuse`. Marca. */
  eco: { cost: 10, rest: 4.2, time: 0.24, back: 3.3, safe: 0.26, next: 0.2, end: 0.32, fuse: 0.36, radius: 2.7, damage: 105 },
  /** Os dois juntos: um instante parado, e `hits` cortes de uma vez em tudo o que está à frente. O último estoura as marcas. */
  noite: { cost: 24, rest: 7, from: 0.34, every: 0.055, hits: 5, next: 0.74, end: 0.92, reach: 5.8, arc: 0.95, damage: 42 },
} as const;
export type Art = keyof typeof ARTS;
export const ART_NAMES = Object.keys(ARTS) as readonly Art[];
/** Os dois botões contam como juntos se um veio até este tanto depois do outro. Curto: leve e logo pesado é um combo, e tem de continuar sendo. */
export const CHORD = 0.07;
export const idle = (): Record<Art, number> => ({ arrebenta: 0, redemoinho: 0, eco: 0, noite: 0 });

/** Que comando a direção pede. `off` é o ângulo entre para onde ele anda e para onde ele mira; parado, nulo. */
export function artFor(off: number | null, hard: boolean): Art | null {
  if (off === null) return null;
  const a = Math.abs(off);
  if (a < 0.8) return hard ? 'arrebenta' : null;
  return a > 2.2 ? (hard ? 'eco' : 'redemoinho') : null;
}
