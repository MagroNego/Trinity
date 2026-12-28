/**
 * A Semana do Papel, na Cidade do Vapor: jornal velho que vira confete e serpentina, bandeirinhas de poste a poste, e a fita que cada um amarra por quem ficou do
 * lado de fora. O papel cai devagar porque o vapor dos canos o segura no ar.
 */
import { BufferAttribute, BufferGeometry, Group } from 'three';
import { type AsciiMaterialDef, LooseGlyphs } from 'glifo3d';
import { part } from './lamps';

/** Rosa, azul, ouro, verde e o branco do jornal. As mesmas no ar, no chão e nas fitas. */
export const PAPERS = ['#e8788f', '#6fa8e0', '#edbd55', '#74c29a', '#efe6d2'] as const;
const NAMES = ['papel-rosa', 'papel-azul', 'papel-ouro', 'papel-verde', 'papel-jornal'] as const;
export const PAPER_MATERIALS: Record<string, AsciiMaterialDef> = Object.fromEntries(NAMES.map((n, i) => [n, { glyphs: '=x*o', color: PAPERS[i]!, ink: [0.5, 1], gamma: 1, fill: 0.5, variety: 0.3, contour: 0, crease: 0, glow: 0.12 }]));
const wild = (n: number) => { const s = Math.sin(n * 57.31 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Triângulos soltos, dos dois lados. */
const flat = (points: readonly number[]): BufferGeometry => {
  const all: number[] = [];
  for (let i = 0; i < points.length; i += 9) { const t = points.slice(i, i + 9); all.push(...t, t[0]!, t[1]!, t[2]!, t[6]!, t[7]!, t[8]!, t[3]!, t[4]!, t[5]!); }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(all), 3));
  g.computeVertexNormals();
  return g;
};
/** Um fio de bandeirinhas entre dois pontos, que cede no meio. Cada ponto é x, y, z. */
export function bunting(lines: readonly (readonly [a: readonly [number, number, number], b: readonly [number, number, number], sag: number])[]): Group {
  const tris: number[][] = NAMES.map(() => []), rope: number[] = [];
  lines.forEach(([a, b, sag], n) => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), count = Math.max(3, Math.round(long / 0.62)), at = (k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k] as const;
    for (let i = 0; i < count; i++) {
      const [x0, y0, z0] = at(i / count), [x1, y1, z1] = at((i + 1) / count), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, in0 = 0.14, w = (p: number, q: number, k: number) => p + (q - p) * k;
      rope.push(x0, y0, z0, x1, y1, z1, x1, y1 + 0.035, z1, x0, y0, z0, x1, y1 + 0.035, z1, x0, y0 + 0.035, z0);
      tris[(i + n * 2) % NAMES.length]!.push(w(x0, x1, in0), w(y0, y1, in0), w(z0, z1, in0), mx, (y0 + y1) / 2 - 0.44, mz + 0.05 * (wild(i + n * 9) - 0.5), w(x0, x1, 1 - in0), w(y0, y1, 1 - in0), w(z0, z1, 1 - in0));
    }
  });
  return new Group().add(part(flat(rope), 'viga'), ...tris.flatMap((t, i) => (t.length ? [part(flat(t), NAMES[i]!)] : [])));
}
/** Uma fita amarrada num poste: o laço, e as duas pontas que caem. `color` é de quem a amarrou. */
export function ribbon(color: number, seed: number): Group {
  const t: number[] = [], strip = (pts: readonly (readonly [number, number, number])[], w: number) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i]!, pts[i + 1]!]; t.push(a[0] - w, a[1], a[2], b[0] - w, b[1], b[2], b[0] + w, b[1], b[2], a[0] - w, a[1], a[2], b[0] + w, b[1], b[2], a[0] + w, a[1], a[2]); } };
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, r = 0.1; t.push(Math.sin(a) * r, 1.5, Math.cos(a) * r, Math.sin(b) * r, 1.5, Math.cos(b) * r, Math.sin(b) * r, 1.62, Math.cos(b) * r, Math.sin(a) * r, 1.5, Math.cos(a) * r, Math.sin(b) * r, 1.62, Math.cos(b) * r, Math.sin(a) * r, 1.62, Math.cos(a) * r); }
  for (const s of [-1, 1]) strip([0, 1, 2, 3, 4].map((k) => [s * (0.05 + 0.035 * k) + 0.02 * Math.sin(k * 2 + seed), 1.54 - k * (0.14 + 0.03 * wild(seed + s)), 0.13 + 0.03 * Math.sin(k * 1.7 + s + seed)] as const), 0.035);
  return new Group().add(part(flat(t), NAMES[color % NAMES.length]!));
}
/** Papel que já chegou ao chão: pedacinhos deitados, onde `where` deixar. */
export function litter(count: number, where: (k: number) => readonly [x: number, z: number] | null, y: number): Group {
  const tris: number[][] = NAMES.map(() => []);
  for (let i = 0; i < count; i++) {
    const at = where(i);
    if (!at) continue;
    const a = wild(i * 3.1) * 6.28, r = 0.05 + 0.035 * wild(i * 7.7), [x, z] = at, p = (k: number) => [x + Math.cos(a + k * Math.PI / 2) * r, y, z - Math.sin(a + k * Math.PI / 2) * r] as const;
    tris[i % NAMES.length]!.push(...p(0), ...p(1), ...p(2), ...p(0), ...p(2), ...p(3));
  }
  return new Group().add(...tris.flatMap((t, i) => (t.length ? [part(flat(t), NAMES[i]!)] : [])));
}
/** Os caminhos do confete num ladrilho: cai devagar, balança e gira. */
export const CONFETTI = { count: 84, period: 18, steps: 36, glyphs: '=x*o+', colors: [...PAPERS, PAPERS[4]], size: [1.25, 2.1] as const, turn: 1.5, glow: 1, tint: 0.12, plate: 0.3, full: 58 };
export const confettiPath = (q: (k: number) => number, t: number): readonly [number, number, number, number] => { const s = q(1) * 6.28, sway = 0.022 * Math.sin(t * 34 + s) + 0.012 * Math.sin(t * 13 + s * 2); return [q(2) - 0.5 + sway + t * 0.05, 6.6 * (1 - t) + 0.12 * Math.sin(t * 34 + s + 1.5), q(3) - 0.5 + 0.02 * Math.cos(t * 27 + s) - t * 0.02, Math.min(1, t * 9, (1 - t) * 22)]; };

/**
 * Serpentinas: cada uma é um fio de letras que desce a mesma espiral, uma atrás da outra. São um enxame por cor, porque num enxame a cor é sorteada letra a letra.
 * `spots` são os lugares, em x e z.
 */
export function streamers(spots: readonly (readonly [x: number, z: number])[]): LooseGlyphs[] {
  const STEPS = 150, LONG = 24, TURNS = 7, FALL = 7.4, GAP = 0.0115;
  return [0, 1, 2, 3].map((c) => {
    const mine = spots.filter((_, i) => i % 4 === c), paths = new Float32Array(mine.length * STEPS * 4), own = new Float32Array(mine.length * LONG * 3);
    mine.forEach(([x, z], n) => {
      const id = n * 4 + c, q = (k: number) => wild(id * 5.3 + k * 2.7), spin = q(1) < 0.5 ? 1 : -1;
      for (let k = 0; k < STEPS; k++) {
        const t = k / (STEPS - 1), a = spin * t * TURNS * Math.PI * 2 + q(2) * 6.28, r = 0.27 + 0.06 * Math.sin(t * 9 + q(3) * 6);
        paths.set([x + Math.cos(a) * r + 0.55 * Math.sin(t * 5 + q(4) * 6) + t * 0.8, FALL * (1 - t) + 0.05, z + Math.sin(a) * r + 0.4 * Math.cos(t * 4 + q(5) * 6) - t * 0.4, Math.min(1, t * 14, (1 - t) * 26)], (n * STEPS + k) * 4);
      }
      for (let k = 0; k < LONG; k++) own.set([n, q(6) + k * GAP, 1], (n * LONG + k) * 3);
    });
    return new LooseGlyphs({ glyphs: '~s', colors: [PAPERS[c]!], size: [1.75, 1.95], turn: 0.4, glow: 1, tint: 0.1, plate: 0.35, full: 50, count: mine.length * LONG, steps: STEPS, period: 20, own, paths });
  });
}
