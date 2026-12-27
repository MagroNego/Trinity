/** Cabelo em mechas: cada uma é uma lâmina de quatro faces que afina até a ponta. É a quina entre elas que desenha o penteado. */
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

/** O meio do crânio na pose de repouso, e os raios dele. */
const C = new Vector3(0, 1.706, 0.002), R = { x: 0.088, y: 0.132, z: 0.112 };
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Um ponto a `r` metros do couro cabeludo. `turn` 0 é a testa e cresce para a esquerda dele; `rise`, 90 é o alto da cabeça. Em graus. */
export function scalp(turn: number, rise: number, r: number): Vector3 {
  const a = (turn * Math.PI) / 180, b = (rise * Math.PI) / 180;
  return new Vector3(C.x + Math.sin(a) * Math.cos(b) * (R.x + r), C.y + Math.sin(b) * (R.y + r), C.z + Math.cos(a) * Math.cos(b) * (R.z + r));
}
type Key = readonly [turn: number, rise: number, r: number];
export interface Lock { path: readonly Vector3[]; wide: number; thick: number }
const curve = (p: readonly Vector3[], t: number): Vector3 => {
  const f = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), k = f - i, a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!, out = new Vector3();
  for (const axis of ['x', 'y', 'z'] as const) out[axis] = 0.5 * (2 * b[axis] + (c[axis] - a[axis]) * k + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * k * k + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * k ** 3);
  return out;
};
/** A mecha pronta. `away` é de onde ela se afasta: a face larga fica virada para fora dali. */
export function strand({ path, wide, thick }: Lock, away = C, steps = 9): BufferGeometry {
  const ring = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, at = curve(path, t), way = curve(path, Math.min(1, t + 0.04)).sub(curve(path, Math.max(0, t - 0.04))).normalize(), out = at.clone().sub(away).addScaledVector(way, -at.clone().sub(away).dot(way)).normalize(), side = way.clone().cross(out).normalize();
    // Entra estreita, enche logo e afina até a ponta.
    const w = wide * Math.min(1, 0.45 + t * 2.6) * (1 - t ** 2.4), h = thick * (1 - 0.8 * t);
    return [at.clone().addScaledVector(side, w / 2), at.clone().addScaledVector(out, h), at.clone().addScaledVector(side, -w / 2), at.clone().addScaledVector(out, -h * 0.4)];
  });
  const p: number[] = [], push = (...v: Vector3[]) => { for (const q of v) p.push(q.x, q.y, q.z); };
  for (let i = 0; i < steps; i++) for (let k = 0; k < 4; k++) { const a = ring[i]![k]!, b = ring[i]![(k + 1) % 4]!, c = ring[i + 1]![k]!, d = ring[i + 1]![(k + 1) % 4]!; push(a, c, b, b, c, d); }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
const lock = (keys: readonly Key[], wide: number, thick = 0.017, flick: readonly [number, number, number] = [0, 0, 0]): Lock => ({ path: keys.map(([t, e, r], i) => { const p = scalp(t, e, r); return i === keys.length - 1 ? p.add(new Vector3(...flick)) : p; }), wide, thick });

/** As mechas do penteado: o que o capuz cobre (`crown`, `nape`) e o que fica à vista com ele (`fringe`). As de baixo são mais escuras. */
export function haircut(): { crown: BufferGeometry[]; under: BufferGeometry[]; nape: BufferGeometry[]; fringe: BufferGeometry[] } {
  const dice = seeded(77), jit = (n: number) => (dice() - 0.5) * 2 * n;
  const crown: BufferGeometry[] = [], under: BufferGeometry[] = [], nape: BufferGeometry[] = [], fringe: BufferGeometry[] = [];
  // Do redemoinho para todos os lados, menos para o rosto. Umas curtas e empinadas, outras compridas: é a diferença que dá as pontas.
  for (let i = 0; i < 17; i++) {
    const turn = 50 + (i / 16) * 260, side = Math.sin((turn * Math.PI) / 180), back = Math.cos((turn * Math.PI) / 180), short = i % 3 === 1, out = (short ? 0.05 : 0.026) + 0.016 * dice(), low = short ? 12 : -12;
    crown.push(strand(lock([[turn - 30 * side, 84, 0.004], [turn - 10 * side, 56 + jit(5), 0.03], [turn + jit(6), (short ? 34 : 24) + jit(5), 0.042], [turn + jit(9), low + jit(7), short ? 0.05 : 0.036]], 0.062 + 0.014 * dice(), 0.025, [side * out, (short ? 0.014 : -0.004) + jit(0.006), back * out])));
  }
  for (let i = 0; i < 13; i++) {
    const turn = 64 + (i / 12) * 232, side = Math.sin((turn * Math.PI) / 180), back = Math.cos((turn * Math.PI) / 180);
    under.push(strand(lock([[turn, 46, 0.01], [turn + jit(5), 12, 0.026], [turn + jit(6), -18, 0.026], [turn + jit(8), -42 + jit(6), 0.018]], 0.056, 0.02, [side * 0.036, -0.006 - 0.02 * dice(), back * 0.03])));
  }
  // A nuca desce até a gola e vira para fora. Uma mecha é bem mais comprida que as outras.
  for (let i = 0; i < 9; i++) {
    const turn = 116 + (i / 8) * 128, side = Math.sin((turn * Math.PI) / 180), low = 0.02 + 0.034 * dice();
    nape.push(strand(lock([[turn, 6, 0.016], [turn, -26, 0.024], [turn + jit(4), -54, 0.01], [turn + jit(6), -72, 0.018]], 0.042, 0.016, [side * 0.06, -low - 0.02, -0.058 - 0.022 * dice()])));
  }
  nape.push(strand({ path: [scalp(104, 0, 0.02), scalp(100, -40, 0.018), new Vector3(0.082, 1.53, 0.03), new Vector3(0.1, 1.44, 0.075), new Vector3(0.088, 1.36, 0.1)], wide: 0.024, thick: 0.01 }));
  // A franja repartida: abre no meio da testa e cai para os lados do olho; só uma mecha fina cruza o nariz. O rosto fica à vista.
  const bang = (keys: readonly Key[], wide: number, flick?: readonly [number, number, number]) => fringe.push(strand(lock(keys, wide, 0.018, flick)));
  bang([[-10, 82, 0.006], [-3, 60, 0.026], [4, 40, 0.026], [7, 20, 0.012]], 0.022, [0.002, 0, 0.002]);
  bang([[14, 82, 0.006], [24, 58, 0.032], [35, 40, 0.034], [44, 24, 0.022]], 0.042, [0.008, 0, 0]);
  bang([[30, 80, 0.006], [42, 54, 0.034], [53, 28, 0.036], [57, 2, 0.022]], 0.04, [0.012, -0.004, 0]);
  bang([[-24, 82, 0.006], [-27, 58, 0.032], [-31, 42, 0.034], [-34, 27, 0.024]], 0.042, [-0.006, 0, 0]);
  bang([[-34, 80, 0.006], [-45, 54, 0.034], [-54, 28, 0.036], [-57, -2, 0.022]], 0.042, [-0.012, -0.006, 0]);
  bang([[2, 84, 0.008], [10, 62, 0.036], [17, 46, 0.04], [27, 34, 0.032]], 0.026, [0.008, 0.006, 0.002]);
  bang([[-8, 84, 0.008], [-15, 62, 0.036], [-17, 48, 0.038], [-13, 36, 0.03]], 0.024, [0, 0.004, 0.004]);
  // As que emolduram o rosto, na frente das orelhas, até o queixo.
  for (const s of [1, -1]) {
    bang([[s * 58, 66, 0.01], [s * 67, 34, 0.036], [s * 68, -2, 0.036], [s * 63, -46, 0.02]], 0.034, [s * -0.002, -0.026, 0.01]);
    bang([[s * 78, 62, 0.01], [s * 84, 28, 0.04], [s * 85, -8, 0.04], [s * 82, -40, 0.032]], 0.044, [s * 0.042, 0, 0.006]);
  }
  // Duas pontas rebeldes no alto.
  crown.push(strand({ path: [scalp(150, 80, 0.03), scalp(120, 82, 0.062), new Vector3(0.062, 1.9, -0.03)], wide: 0.024, thick: 0.01 }), strand({ path: [scalp(-150, 78, 0.03), scalp(-140, 74, 0.066), new Vector3(-0.09, 1.885, -0.07)], wide: 0.026, thick: 0.01 }));
  return { crown, under, nape, fringe };
}
