/**
 * Morros de pedra: um morro de relva que, do lado de quem olha, acaba em camadas de rocha. Ele é alto no meio e some no chão para os lados e para trás, e é
 * por ali que se sobe. A frente é a única parte alta de repente, e ela está sempre atrás de quem passa ao pé dela: nenhum deles esconde ninguém.
 */
import { haze } from './land';

export interface Crag { readonly u: number; readonly v: number; /** Meia largura, altura no meio e comprimento da rampa de trás. */ readonly wide: number; readonly tall: number; readonly long: number; readonly seed: number }
/** Mais baixo que isto se sobe e se desce andando. */
const STEP = 0.8;
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A beira de baixo da rocha, `a` metros para a direita do meio: quantos metros ela recua para o fundo. Entra e sai, como barranco de verdade. */
export const lip = (c: Crag, a: number): number => 2.6 * (a / c.wide) ** 2 + 3.4 * (haze(a * 0.24 + c.seed, 3.7, 81) - 0.5);
/** A altura do morro ali: cheia no meio, quase nada nas pontas, e nunca reta. */
export const crest = (c: Crag, a: number): number => c.tall * (1 - 0.92 * smooth(0.18, 1, Math.abs(a) / c.wide)) * (0.84 + 0.32 * haze(a * 0.3 + c.seed, 9.1, 83));
/** Quantos metros de chão a rocha ocupa, do pé à beira de cima: quanto mais alta, mais deitada. */
export const face = (h: number): number => 0.8 + 0.46 * h;

export const spans = (c: Crag, u: number, v: number, margin = 0): boolean => Math.abs(u - c.u) < c.wide + margin && v < c.v + 2 + margin && v > c.v - c.long - 8 - margin;
/** Quanto ele levanta o chão num ponto. Por baixo da rocha o chão sobe escondido. */
export function lift(c: Crag, u: number, v: number): number {
  if (!spans(c, u, v)) return 0;
  const a = u - c.u, s = c.v - v - lip(c, a), h = crest(c, a), deep = face(h), k = 1 - Math.max(0, s - deep) / c.long;
  if (s <= 0 || k <= 0) return 0;
  return ((h * (k > 0.2 ? k - 0.1 : k * k * 2.5)) / 0.9) * smooth(0.6 * deep, 1.12 * deep, s) * smooth(1, 0.86, Math.abs(a) / c.wide);
}
/** O ponto permitido mais perto para um corpo de raio `r`: a rocha não se sobe nem se desce. Fora dela, nada. */
export function hold(c: Crag, u: number, v: number, r: number): { u: number; v: number } | null {
  if (!spans(c, u, v, r)) return null;
  const a = u - c.u, h = crest(c, a), s = c.v - v - lip(c, a), foot = -(r + 0.25), edge = face(h) + 0.6 * r;
  if (h < STEP || s <= foot || s >= edge) return null;
  return { u, v: v + s - (s < edge * 0.5 ? foot : edge) };
}
/** Pontos ao longo do pé da rocha, da esquerda para a direita, com a altura do morro ali. */
export const rim = (c: Crag, every: number): { x: number; z: number; top: number }[] => Array.from({ length: Math.round((2 * c.wide) / every) + 1 }, (_, i) => { const a = Math.min(c.wide, -c.wide + i * every); return { x: a, z: -lip(c, a), top: crest(c, a) }; });

/** Semeia os morros: uma chance por quadrado de uma grade, onde `free` disser que cabe, sem encostar um no outro. */
export function scatter(box: { u0: number; u1: number; v0: number; v1: number }, luck: (a: number, b: number, k: number) => number, free: (c: Crag) => boolean): Crag[] {
  const PITCH = 9, APART = 26, all: Crag[] = [], tries: { c: Crag; order: number }[] = [];
  for (let i = 0; i * PITCH < box.u1 - box.u0; i++) for (let j = 0; j * PITCH < box.v1 - box.v0; j++) {
    const q = (k: number) => luck(i, j, 90 + k), tall = 2.1 + 2.9 * q(3);
    tries.push({ order: q(6), c: { u: box.u0 + (i + q(1)) * PITCH, v: box.v0 + (j + q(2)) * PITCH, wide: 2.6 + 1.35 * tall + 1.8 * q(4), tall, long: tall * 2.5, seed: Math.floor(q(5) * 900) } });
  }
  for (const { c } of tries.sort((a, b) => a.order - b.order)) if (all.every((o) => Math.hypot(o.u - c.u, (o.v - c.v) * 1.1) > APART) && free(c)) all.push(c);
  return all;
}
