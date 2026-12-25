/** Onde fica cada coisa do percurso, em metros. Só números: servem às regras e a quem monta o cenário. */
export interface Spot { readonly x: number; readonly z: number }

/** A arena: um piso redondo de laje cercado de muros quebrados. */
export const ARENA = { x: -15, z: 27, r: 10 } as const;
/** O portão, na borda da arena de frente para o caminho. */
export const GATE = { x: -8.36, z: 19.53, half: 1.7 } as const;
/** Do quintal da casa ao portão: x, z e meia largura. */
export const PATH: readonly (readonly [x: number, z: number, half: number])[] = [
  [-2.4, 7, 0.5], [-2.6, 9.6, 0.55], [-3.7, 12.8, 0.7], [-5.4, 15.8, 0.62], [-7.1, 18.1, 0.75], [-8.36, 19.53, 0.95], [-10.2, 21.6, 1.1],
];
/** Onde os primeiros caídos esperam, e a que distância acordam. */
export const AMBUSH = { x: -4.6, z: 14.4, wake: 4.6 } as const;
/** Pedras de constelação na beira do caminho; acendem quando o herói passa. */
export const STONES: readonly Spot[] = [{ x: -4.1, z: 9.6 }, { x: -5.3, z: 12.5 }, { x: -7.3, z: 15.4 }, { x: -9.4, z: 17.6 }];
/** De que lado da arena a valquíria desce: o fundo da tela, na frente do arco da lua. */
export const THRONE = { x: ARENA.x - 4.2, z: ARENA.z - 4.2 } as const;
/** Ponto de onde se recomeça depois de cair. */
export const CHECKPOINT = { x: -10.6, z: 22.1 } as const;
/** Pilares caídos dentro da arena: ninguém passa por cima. */
export const PILLARS: readonly (Spot & { readonly r: number })[] = [{ x: -21.6, z: 27.8, r: 0.6 }, { x: -13.6, z: 20.2, r: 0.6 }];
/** O que se contorna no caminho: as pedras da lua, o poço e a árvore da saída do quintal. */
export const POSTS: readonly (Spot & { readonly r: number })[] = [...STONES.map((s) => ({ ...s, r: 0.4 })), { x: -0.2, z: 7.1, r: 0.65 }, { x: -4.6, z: 8.4, r: 0.35 }];
/** Até onde dá para sair da linha do caminho: além disso é mata fechada. */
export const LEASH = 2.4;

/** O ponto da linha do caminho mais perto de um lugar, e a distância até ele. */
function onPath(x: number, z: number): Spot & { away: number } {
  let best = { x, z, away: Infinity };
  for (let i = 0; i + 1 < PATH.length; i++) {
    const [ax, az] = PATH[i]!, [bx, bz] = PATH[i + 1]!, dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + dx * t, pz = az + dz * t, away = Math.hypot(x - px, z - pz);
    if (away < best.away) best = { x: px, z: pz, away };
  }
  return best;
}
/** Distância até a linha do caminho. */
export const offPath = (x: number, z: number): number => onPath(x, z).away;
/** Fora da arena: segura quem se afasta demais do caminho, deslizando pela beira da mata. */
export function keepNear(to: Spot, r: number): Spot {
  const near = onPath(to.x, to.z), k = near.away > LEASH ? LEASH / near.away : 1;
  return around(POSTS, { x: near.x + (to.x - near.x) * k, z: near.z + (to.z - near.z) * k }, r);
}
/** Empurra para fora dos obstáculos redondos. */
function around(all: readonly (Spot & { r: number })[], { x, z }: Spot, r: number): Spot {
  for (const p of all) {
    const d = Math.hypot(x - p.x, z - p.z), need = p.r + r;
    if (d < need && d > 0) { x = p.x + ((x - p.x) / d) * need; z = p.z + ((z - p.z) / d) * need; }
  }
  return { x, z };
}
/** Quanto falta até o muro, andando reto a partir de um ponto de dentro. */
export function toWall(at: { x: number; z: number; heading: number }): number {
  const x = at.x - ARENA.x, z = at.z - ARENA.z, along = x * Math.sin(at.heading) + z * Math.cos(at.heading);
  return -along + Math.sqrt(Math.max(0, along * along + ARENA.r ** 2 - x * x - z * z));
}
export const fromCenter = (x: number, z: number) => Math.hypot(x - ARENA.x, z - ARENA.z);

/**
 * Põe um corpo de raio `r` num lugar permitido. Quem está dentro da arena não atravessa o muro, a não ser pelo portão
 * aberto; quem está fora, também não. `closed` é o portão fechado.
 */
export function keepIn(from: Spot, to: Spot, r: number, closed: boolean): Spot {
  let { x, z } = to;
  const inside = fromCenter(from.x, from.z) < ARENA.r;
  // De lado para o portão: 0 é o meio dele.
  const gx = (GATE.x - ARENA.x) / ARENA.r, gz = (GATE.z - ARENA.z) / ARENA.r, across = Math.abs(-(x - ARENA.x) * gz + (z - ARENA.z) * gx), ahead = (x - ARENA.x) * gx + (z - ARENA.z) * gz;
  const throughGate = !closed && ahead > 0 && across < GATE.half - r;
  const away = fromCenter(x, z), limit = inside ? ARENA.r - r : ARENA.r + r + 0.4;
  if (!throughGate && away > 0 && (inside ? away > limit : away < limit)) {
    x = ARENA.x + ((x - ARENA.x) / away) * limit;
    z = ARENA.z + ((z - ARENA.z) / away) * limit;
  }
  return around(PILLARS, { x, z }, r);
}
