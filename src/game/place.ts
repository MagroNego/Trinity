/** Onde fica cada coisa do percurso, em metros. Só números: servem às regras e a quem monta o cenário. */
import type { Camp, FoeKind, Round, Tier } from '../world/land';
import { type Guardian, VALKYRIE_GUARD } from './guardians';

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

/** Quem vem lutar, por onda. */
export type { FoeKind };

/** Um lugar do jogo, só em números: um caminho que termina numa arena redonda. As regras não sabem mais nada dele. */
export interface Place {
  readonly id: string;
  /** Onde o herói começa, e para onde olha. */
  readonly start: Spot & { readonly heading: number };
  readonly arena: Spot & { readonly r: number };
  readonly gate: Spot & { readonly half: number };
  readonly path: readonly (readonly [x: number, z: number, half: number])[];
  /** Até onde dá para sair da linha do caminho. */
  readonly leash: number;
  readonly ambush: Spot & { readonly wake: number; readonly foes: readonly (readonly [kind: FoeKind, dx: number, dz: number])[] };
  readonly posts: readonly (Spot & { readonly r: number })[];
  readonly pillars: readonly (Spot & { readonly r: number })[];
  readonly throne: Spot;
  readonly checkpoint: Spot;
  readonly waves: readonly (readonly FoeKind[])[];
  /** Depois das ondas: um chefe, ou a passagem para o próximo lugar. */
  readonly boss: Guardian | null;
  /** Vencido o chefe, abre a passagem em vez de acabar: é assim que se sobe a torre. */
  readonly climb?: boolean;
  /** Quanto os inimigos daqui aguentam, ferem e deixam, em relação aos de sempre. */
  readonly tier?: Tier;
  /** Lugar de descanso: ninguém luta. `folk` são as pessoas com quem se fala. */
  readonly safe?: boolean;
  /** Uma terra com mais de uma arena: esta é a de nome `field`, e `fields` são todas, cada uma com tudo o que é da terra. Vale sempre a mais perto dele. */
  readonly field?: string;
  readonly fields?: readonly Place[];
  /** Numa terra, a arena sem muro: aberta, atravessa-se por qualquer lado; fechada, prende como as outras. */
  readonly open?: boolean;
  /** O lugar de descanso dentro de uma terra: ali ninguém luta. */
  readonly havens?: readonly (Spot & { readonly r: number })[];
  readonly folk?: readonly (Spot & { readonly id: string })[];
  /** Portas: `to` é a sala de dentro, ou 'fora'. Quem sai volta para onde estava, olhando para `heading`. */
  readonly doors?: readonly Door[];
  /** Uma sala: anda-se dentro deste retângulo, e não de uma arena redonda. */
  readonly room?: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number };
  /** Uma escada em volta de um eixo, que é o meio da `arena`: anda-se entre os dois raios. */
  readonly ring?: { readonly inner: number; readonly outer: number };
  /** Terra aberta, ou masmorra: em vez de um caminho com beiras, o chão diz onde se pisa. */
  readonly land?: Ground;
  /** Grupos à espera pelo caminho. Com eles, a emboscada não conta. */
  readonly camps?: readonly Camp[];
  /** Lugares de caça, onde os grupos voltam no relógio. */
  readonly rounds?: readonly Round[];
  /** O dom desta terra já foi colhido? Ou outro, pelo nome. Quem sabe é a jornada. */
  freed?: (gift?: string) => boolean;
  /** Pousos: um tronco e um círculo de pedras. Sentado ali, para onde ele olha. */
  readonly rests?: readonly (Spot & { readonly heading: number; /** Já tem fogo ali: não precisa do tronco nem das pedras. */ readonly bare?: boolean })[];
}
/** Onde se pisa numa terra aberta. `leap` é a investida, que passa por cima do vão de uma ponte caída. */
export interface Ground {
  stand(to: Spot, r: number, leap?: boolean): Spot;
  /** Altura do chão ali; sem isto, tudo é plano. */
  floor?(x: number, z: number): number;
  /** Só a do chão seco, sem o quanto se afunda na água; e para onde ele sobe. */
  rise?(x: number, z: number): number;
  slope?(x: number, z: number): { x: number; z: number };
  /** Há um penhasco entre os dois pontos? */
  parted?(a: Spot, b: Spot): boolean;
  /** Há água na altura do pé? E quanto falta para a margem, negativo dentro dela; para onde ela vai; e a altura dela. */
  wading?(x: number, z: number): boolean;
  shore?(x: number, z: number): number;
  flow?(x: number, z: number): { dx: number; dz: number };
  readonly surface?: number;
  /** Masmorra em que o chão se mexe: o tempo dela, quanto ele leva quem está em cima, onde não há chão nenhum e onde ele é firme. */
  /** Quanto se aguenta e se fere ali, quando muda de um canto a outro. */
  tier?(x: number, z: number): Tier | null;
  tick?(dt: number): void;
  /** Uma bacia com alguém dentro: onde ele fica, de frente para um ponto; se está sem água, e por quanto tempo ainda. */
  berth?(to: Spot): Spot;
  readonly dry?: boolean;
  readonly left?: number;
  carry?(x: number, z: number): Spot;
  /** Chão que se parte: racha as `n` lajes mais perto de `at`, menos a de quem bateu, e diz onde; as que caíram desde a última pergunta; e o chão firme mais perto. */
  crack?(at: Spot, by: Spot, n: number): readonly Spot[];
  drops?(): readonly Spot[];
  steady?(to: Spot): Spot;
  hollow?(x: number, z: number): boolean;
  /** Postes que alguém apaga no meio da luta, e que a lanterna reacende. */
  readonly lamps?: readonly Spot[];
  firm?(x: number, z: number): boolean;
}
export type RoomId = 'capela' | 'casa' | 'mina' | 'cisterna' | 'pomar';
/** Os lugares fora da terra que não são salas: a arena da lua, no alto da escadaria, e a descida de volta. */
export type Beyond = 'lua' | 'passo';
/** `to` é uma sala, a saída dela, ou um lugar fora desta terra. `after` é a arena que precisa estar vencida. */
export interface Door extends Spot { readonly heading: number; readonly to: RoomId | 'fora' | Beyond; readonly after?: string }

/** O quintal, a trilha e a arena da lua: o último capítulo. */
export const MOON: Place = {
  id: 'lua', doors: [{ x: PATH[0]![0], z: PATH[0]![1] - 0.6, heading: Math.PI / 4, to: 'passo' }], start: { x: PATH[0]![0], z: PATH[0]![1] + 0.2, heading: 0.1 }, arena: ARENA, gate: GATE, path: PATH, leash: LEASH,
  ambush: { ...AMBUSH, foes: [['guerreiro', -0.6, 0.4], ['guerreiro', -1.9, -0.9], ['guerreiro', 0.4, 1.9]] },
  posts: POSTS, pillars: PILLARS, throne: THRONE, checkpoint: CHECKPOINT,
  waves: [
    ['guerreiro', 'guerreiro', 'guerreiro', 'guerreiro'],
    ['guerreiro', 'lanceiro', 'guerreiro', 'guerreiro', 'lanceiro', 'guerreiro'],
    ['bruto', 'guerreiro', 'lanceiro', 'guerreiro', 'lanceiro', 'guerreiro', 'bruto', 'guerreiro'],
  ],
  boss: VALKYRIE_GUARD,
  rests: [{ x: -1.1, z: 9.2, heading: 0.5 }],
};

/** O ponto da linha do caminho mais perto de um lugar, e a distância até ele. */
function onPath(x: number, z: number, { path }: Place): Spot & { away: number } {
  let best = { x, z, away: Infinity };
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i]!, [bx, bz] = path[i + 1]!, dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const px = ax + dx * t, pz = az + dz * t, away = Math.hypot(x - px, z - pz);
    if (away < best.away) best = { x: px, z: pz, away };
  }
  return best;
}
/** Distância até a linha do caminho. */
export const offPath = (x: number, z: number, place = MOON): number => onPath(x, z, place).away;
/** Fora da arena: segura quem se afasta demais do caminho, deslizando pela beira da mata. */
export function keepNear(to: Spot, r: number, place = MOON, leap = false): Spot {
  if (place.land) return place.land.stand(to, r, leap);
  const near = onPath(to.x, to.z, place), k = near.away > place.leash ? place.leash / near.away : 1;
  return around(place.posts, { x: near.x + (to.x - near.x) * k, z: near.z + (to.z - near.z) * k }, r);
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
export function toWall(at: { x: number; z: number; heading: number }, { arena } = MOON): number {
  const x = at.x - arena.x, z = at.z - arena.z, along = x * Math.sin(at.heading) + z * Math.cos(at.heading);
  return -along + Math.sqrt(Math.max(0, along * along + arena.r ** 2 - x * x - z * z));
}
export const fromCenter = (x: number, z: number, { arena } = MOON) => Math.hypot(x - arena.x, z - arena.z);

/**
 * Põe um corpo de raio `r` num lugar permitido. Quem está dentro da arena não atravessa o muro, a não ser pelo portão
 * aberto; quem está fora, também não. `closed` é o portão fechado.
 */
export function keepIn(from: Spot, to: Spot, r: number, closed: boolean, place = MOON): Spot {
  const { arena, gate, pillars, room, ring } = place;
  if (ring) {
    const d = fromCenter(to.x, to.z, place) || 1, k = Math.min(ring.outer - r, Math.max(ring.inner + r, d)) / d;
    return { x: arena.x + (to.x - arena.x) * k, z: arena.z + (to.z - arena.z) * k };
  }
  if (room) {
    const p = around(pillars, to, r);
    return { x: Math.min(room.x1 - r, Math.max(room.x0 + r, p.x)), z: Math.min(room.z1 - r, Math.max(room.z0 + r, p.z)) };
  }
  let { x, z } = to;
  if (place.open && !closed) return around(pillars, to, r);
  const inside = fromCenter(from.x, from.z, place) < arena.r;
  // De lado para o portão: 0 é o meio dele.
  const gx = (gate.x - arena.x) / arena.r, gz = (gate.z - arena.z) / arena.r, across = Math.abs(-(x - arena.x) * gz + (z - arena.z) * gx), ahead = (x - arena.x) * gx + (z - arena.z) * gz;
  const throughGate = !closed && ahead > 0 && across < gate.half - r;
  const away = fromCenter(x, z, place), limit = inside ? arena.r - r : arena.r + r + 0.4;
  if (!throughGate && away > 0 && (inside ? away > limit : away < limit)) {
    x = arena.x + ((x - arena.x) / away) * limit;
    z = arena.z + ((z - arena.z) / away) * limit;
  }
  return around(pillars, { x, z }, r);
}
