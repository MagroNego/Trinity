/** Estender um pano sobre o morro: malhas chatas, como estrada e terra batida, partidas miúdo e deitadas na altura do chão. */
import { BufferAttribute, type BufferGeometry, BufferGeometry as Geometry } from 'three';

/** Altura e inclinação do chão num ponto do mundo. */
export interface Slope { rise(x: number, z: number): number; slope(x: number, z: number): { x: number; z: number } }
/**
 * Para a luz, a ladeira é mais inclinada do que é para o pé: a encosta que olha para o sol clareia e a outra escurece, como num mapa de relevo. Sem isto um morro de
 * vinte graus tem quase as mesmas letras do plano, e não se vê que se está subindo.
 */
export const HILLSHADE = 1.75;
/** Lado máximo de um triângulo, em metros: o chão de baixo é uma grade de um metro. */
const LONG = 1.05;

/** Triângulos soltos, com a altura e a luz do chão. `at` leva um ponto da malha para o mundo; `lift` é quanto ela fica por cima. */
export function drape(flat: BufferGeometry, land: Slope, at: { x: number; y: number; z: number; turn: number }, lift = 0): BufferGeometry {
  const g = flat.index ? flat.toNonIndexed() : flat, p = g.getAttribute('position'), cos = Math.cos(at.turn), sin = Math.sin(at.turn), stack: number[][] = [], out: number[] = [];
  for (let i = 0; i < p.count; i += 3) stack.push([0, 1, 2].flatMap((k) => { const x = p.getX(i + k), z = p.getZ(i + k); return [at.x + x * cos + z * sin, at.z - x * sin + z * cos]; }));
  const base = p.count ? p.getY(0) : 0;
  while (stack.length) {
    const t = stack.pop()!, long = [0, 1, 2].map((k) => { const n = (k + 1) % 3; return Math.hypot(t[n * 2]! - t[k * 2]!, t[n * 2 + 1]! - t[k * 2 + 1]!); }), k = long[0]! >= long[1]! ? (long[0]! >= long[2]! ? 0 : 2) : long[1]! >= long[2]! ? 1 : 2;
    if (long[k]! <= LONG) { out.push(...t); continue; }
    const [a, b, c] = [k, (k + 1) % 3, (k + 2) % 3].map((q) => [t[q * 2]!, t[q * 2 + 1]!] as const) as [readonly [number, number], readonly [number, number], readonly [number, number]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
    stack.push([...a, ...m, ...c], [...m, ...b, ...c]);
  }
  const n = out.length / 2, position = new Float32Array(n * 3), normal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = out[i * 2]!, z = out[i * 2 + 1]!, s = land.slope(x, z), hx = s.x * HILLSHADE, hz = s.z * HILLSHADE, l = Math.hypot(hx, 1, hz), dx = x - at.x, dz = z - at.z;
    // No plano ela fica onde estava; só na ladeira é que sobe um dedo, para o chão não a furar.
    position.set([dx * cos - dz * sin, base + lift * Math.min(1, Math.hypot(s.x, s.z) * 40) + land.rise(x, z) - at.y, dx * sin + dz * cos], i * 3);
    normal.set([(-hx * cos + hz * sin) / l, 1 / l, (-hx * sin - hz * cos) / l], i * 3);
  }
  return new Geometry().setAttribute('position', new BufferAttribute(position, 3)).setAttribute('normal', new BufferAttribute(normal, 3));
}
/** O chão em volta de um ponto é um patamar? */
export const level = (land: Slope, x: number, z: number, r: number): boolean => { const y = land.rise(x, z); return [0.5, 1].every((k) => [0, 1, 2, 3, 4, 5, 6, 7].every((i) => Math.abs(land.rise(x + Math.cos(i * 0.785) * r * k, z + Math.sin(i * 0.785) * r * k) - y) < 0.006)); };
