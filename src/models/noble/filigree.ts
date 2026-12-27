/** Desenho dos bordados: linhas curvas no plano, em metros, que viram fitas de triângulos. Quem as costura no pano ou no corpo é outro. */
import { ShapeUtils, Vector2 } from 'three';

export type P = readonly [x: number, y: number];
export type Line = readonly P[];

/** Voluta: entra de fora para dentro, a partir do ângulo `from`, em volta de `at`. `turns` negativo gira para o outro lado. */
export const scroll = ([x, y]: P, r: number, turns = 1.15, from = 0): Line => {
  const n = Math.max(8, Math.round(Math.abs(turns) * 16));
  return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, a = from + turns * Math.PI * 2 * k, d = r * (1 - 0.8 * k ** 0.9); return [x + Math.cos(a) * d, y + Math.sin(a) * d] as const; });
};
/** Curva suave que passa pelos pontos. */
export const through = (points: Line, steps = 6): Line => {
  const out: P[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[Math.max(0, i - 1)]!, b = points[i]!, c = points[i + 1]!, d = points[Math.min(points.length - 1, i + 2)]!;
    for (let s = 0; s < steps; s++) { const t = s / steps, q = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); out.push([q(0), q(1)]); }
  }
  return [...out, points.at(-1)!];
};
/** Haste ondulada de `a` a `b`, com uma voluta para cada lado a cada onda, que diminuem até a ponta. */
export function vine(a: P, b: P, waves: number, r: number): Line[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, stem: P[] = [], out: Line[] = [];
  for (let i = 0; i <= waves * 8; i++) { const k = i / (waves * 8), w = Math.sin(k * waves * Math.PI) * r * 0.42 * (1 - 0.4 * k); stem.push([a[0] + dx * k - uy * w, a[1] + dy * k + ux * w]); }
  for (let i = 0; i < waves; i++) {
    const k = (i + 0.62) / waves, s = i % 2 ? 1 : -1, size = r * (1 - 0.45 * (i / waves)), way = Math.atan2(uy, ux);
    out.push(scroll([a[0] + dx * k + uy * s * size * 0.95, a[1] + dy * k - ux * s * size * 0.95], size, s * 1.2, way + (s * Math.PI) / 2));
  }
  return [stem, ...out];
}
/** Estrela de quatro pontas, já em triângulos. */
export const star = ([x, y]: P, r: number, waist = 0.28): P[] => {
  const tip = [0, 1, 2, 3].map((i) => [x + Math.cos(i * Math.PI / 2) * r, y + Math.sin(i * Math.PI / 2) * r] as const), nook = [0, 1, 2, 3].map((i) => [x + Math.cos((i + 0.5) * Math.PI / 2) * r * waist, y + Math.sin((i + 0.5) * Math.PI / 2) * r * waist] as const);
  return tip.flatMap((t, i) => [t, nook[i]!, nook[(i + 3) % 4]!, [x, y] as const, nook[i]!, nook[(i + 3) % 4]!]);
};
/** Folha pontuda que sai de `at` na direção `way`. */
export const leaf = ([x, y]: P, way: number, long: number, wide = 0.34): P[] => {
  const c = Math.cos(way), s = Math.sin(way), at = (u: number, v: number): P => [x + c * u * long - s * v * long, y + s * u * long + c * v * long];
  return [at(0, 0), at(0.45, wide / 2), at(1, 0), at(0, 0), at(1, 0), at(0.45, -wide / 2)];
};
/** Fita ao longo da linha. `width` pode afinar: recebe de 0 a 1. */
export function ribbon(line: Line, width: number | ((k: number) => number)): P[] {
  const wide = typeof width === 'number' ? () => width : width, out: P[] = [], n = line.length - 1;
  const side = (i: number): readonly [P, P] => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide(i / n) / 2, [x, y] = line[i]!, nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w;
    return [[x + nx, y + ny], [x - nx, y - ny]];
  };
  for (let i = 0; i < n; i++) { const [a, b] = side(i), [c, d] = side(i + 1); out.push(a, b, c, c, b, d); }
  return out;
}
/** Fitas que afinam até a ponta, para volutas e hastes. */
export const flourish = (lines: readonly Line[], width: number): P[] => lines.flatMap((l) => ribbon(l, (k) => width * (1 - 0.35 * k)));
/** Enche um contorno, em triângulos de no máximo `most` de lado, para acompanhar a curva do corpo. */
export function fill(outline: Line, most = 0.03): P[] {
  const v = outline.map(([x, y]) => new Vector2(x, y)), out: P[] = [];
  const cut = (a: P, b: P, c: P, deep = 0): void => {
    const ab = Math.hypot(a[0] - b[0], a[1] - b[1]), bc = Math.hypot(b[0] - c[0], b[1] - c[1]), ca = Math.hypot(c[0] - a[0], c[1] - a[1]), top = Math.max(ab, bc, ca);
    if (top <= most || deep > 9) { out.push(a, b, c); return; }
    const mid = (p: P, q: P): P => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (top === ab) { const m = mid(a, b); cut(a, m, c, deep + 1); cut(m, b, c, deep + 1); } else if (top === bc) { const m = mid(b, c); cut(a, b, m, deep + 1); cut(a, m, c, deep + 1); } else { const m = mid(c, a); cut(a, b, m, deep + 1); cut(m, b, c, deep + 1); }
  };
  for (const [i, j, k] of ShapeUtils.triangulateShape(v, [])) cut(outline[i!]!, outline[j!]!, outline[k!]!);
  return out;
}
/** O mesmo desenho do outro lado. */
export const mirror = (list: readonly P[]): P[] => list.map(([x, y]) => [-x, y] as const);
export const move = (list: readonly P[], dx: number, dy: number): P[] => list.map(([x, y]) => [x + dx, y + dy] as const);
/** Corrente pendurada entre dois pontos: elos separados. */
export const chain = (a: P, b: P, sag: number, links: number, size = 0.011): P[] => Array.from({ length: links + 1 }, (_, i) => { const k = i / links; return star([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k)], size, 0.7); }).flat();
