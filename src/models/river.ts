/**
 * Água cavada no chão: lago e rio num contorno só, por código. Cada ponto da superfície sabe a que distância está
 * da margem e para onde a água corre; a malha leva isso no atributo `flow`, que o material de água lê.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, MathUtils, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';

/** Um ponto do leito: x, z, meia-largura e velocidade da água ali (1 é o normal). Do alto para a foz. */
export type Bed = readonly (readonly [x: number, z: number, half: number, speed: number])[];
export interface Pond { x: number; z: number; radiusX: number; radiusZ: number }

export interface Waterway {
  /** Distância até a margem, em metros. Negativa dentro d'água. */
  shore(x: number, z: number): number;
  /** Velocidade da água num ponto, em metros por segundo; zero no meio do lago. */
  current(x: number, z: number): Vector2;
  /** Contorno da água, para abrir o buraco no chão. */
  rim: Vector2[];
  water: Mesh;
  bank: Mesh;
}

/** Altura da água e do fundo da margem, e quanto a margem avança para dentro. */
export const LEVEL = -0.1, BOTTOM = -0.34, BANK = 0.2;
/** Lado do quadrado da malha. Menor que uma célula e meia do cenário, no zoom do demo. */
const GRID = 0.125;

interface Sample { x: number; z: number; half: number; speed: number; /** Metros já percorridos, corrigidos pela velocidade. */ along: number; dx: number; dz: number }

/** Amostra o leito a cada 5 cm, mais ou menos. */
export function sampleBed(bed: Bed): Sample[] {
  const curve = new CatmullRomCurve3(bed.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal'), n = Math.ceil(curve.getLength() / 0.05), out: Sample[] = [];
  let along = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPoint(t), d = curve.getTangent(t), k = t * (bed.length - 1), j = Math.min(bed.length - 2, Math.floor(k)), a = bed[j]!, b = bed[j + 1]!;
    const half = MathUtils.lerp(a[2], b[2], k - j), speed = MathUtils.lerp(a[3], b[3], k - j), last = out.at(-1);
    // Dividido pela velocidade: o desenho anda igual em toda parte, e onde a água corre mais ele estica.
    if (last) along += Math.hypot(p.x - last.x, p.z - last.z) / speed;
    out.push({ x: p.x, z: p.z, half, speed, along, dx: d.x, dz: d.z });
  }
  return out;
}

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });

/** Lago e rio juntos. `foam` recebe um ponto e devolve quanta espuma ele tem, de 0 a 1. */
export function waterway(pond: Pond, bed: Bed, foam: (x: number, z: number) => number = () => 0): Waterway {
  const samples = sampleBed(bed);
  const nearest = (x: number, z: number) => {
    let best = samples[0]!, low = Infinity;
    for (const s of samples) {
      const d = Math.hypot(x - s.x, z - s.z) - s.half;
      if (d < low) { low = d; best = s; }
    }
    return { sample: best, edge: low };
  };
  const inPond = (x: number, z: number) => {
    const u = (x - pond.x) / pond.radiusX, v = (z - pond.z) / pond.radiusZ, a = Math.atan2(v, u);
    return (Math.hypot(u, v) / (1 + 0.09 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5 + 2)) - 1) * Math.min(pond.radiusX, pond.radiusZ);
  };
  const shoreFrom = (river: number, x: number, z: number) => {
    // A margem não é uma régua: serpenteia de leve. E rio e lago se juntam em curva, sem quina.
    const a = river + 0.05 * Math.sin(x * 3.1 + z * 1.7) + 0.035 * Math.sin(x * 5.3 - z * 6.1), b = inPond(x, z), h = MathUtils.clamp(0.5 + (0.5 * (b - a)) / 0.35, 0, 1);
    return MathUtils.lerp(b, a, h) - 0.35 * h * (1 - h);
  };
  const shore = (x: number, z: number) => shoreFrom(nearest(x, z).edge, x, z);
  const strength = (edge: number, x: number, z: number) => MathUtils.smoothstep(-edge, -0.12, 0.12) * MathUtils.lerp(0.45, 1, MathUtils.smoothstep(inPond(x, z), -0.8, 0.1));

  const reach = 1, xs = samples.map((s) => s.x).concat(pond.x - pond.radiusX, pond.x + pond.radiusX), zs = samples.map((s) => s.z).concat(pond.z - pond.radiusZ, pond.z + pond.radiusZ);
  const x0 = Math.floor((Math.min(...xs) - reach) / GRID), z0 = Math.floor((Math.min(...zs) - reach) / GRID), nx = Math.ceil((Math.max(...xs) + reach) / GRID) - x0, nz = Math.ceil((Math.max(...zs) + reach) / GRID) - z0;
  const field = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) field[j * (nx + 1) + i] = shore((x0 + i) * GRID, (z0 + j) * GRID) || 1e-6;

  const position: number[] = [], flow: number[] = [], index: number[] = [], ids = new Map<string, number>(), next = new Map<number, number>();
  const vertex = (key: string, x: number, z: number) => {
    let id = ids.get(key);
    if (id !== undefined) return id;
    ids.set(key, (id = position.length / 3));
    position.push(x, LEVEL, z);
    const { sample: s, edge } = nearest(x, z);
    flow.push((x - s.x) * s.dz - (z - s.z) * s.dx, s.along + ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.speed, strength(edge, x, z), foam(x, z));
    return id;
  };
  // Cada quadrado é cortado na linha da margem. O que sobra vira água; o corte vira contorno.
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const corners = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]] as const, at = corners.map(([a, b]) => field[b * (nx + 1) + a]!);
    if (at.every((v) => v > 0)) continue;
    const kept: number[] = [];
    let into = -1, out = -1;
    corners.forEach(([a, b], k) => {
      const m = (k + 1) % 4, [c, d] = corners[m]!;
      if (at[k]! < 0) kept.push(vertex(`${a},${b}`, (x0 + a) * GRID, (z0 + b) * GRID));
      if (at[k]! < 0 === at[m]! < 0) return;
      const t = at[k]! / (at[k]! - at[m]!), forward = a < c || (a === c && b < d), id = vertex(forward ? `${a},${b}>${c},${d}` : `${c},${d}>${a},${b}`, (x0 + a + (c - a) * t) * GRID, (z0 + b + (d - b) * t) * GRID);
      kept.push(id);
      if (at[k]! < 0) out = id; else into = id;
    });
    if (out >= 0) next.set(out, into);
    for (let k = 1; k + 1 < kept.length; k++) index.push(kept[0]!, kept[k]!, kept[k + 1]!);
  }
  const rim: Vector2[] = [], first = next.keys().next().value!;
  for (let id = first, n = 0; n <= next.size; n++) {
    rim.push(new Vector2(position[id * 3]!, position[id * 3 + 2]!));
    id = next.get(id)!;
    if (id === first) break;
  }
  if (rim.length !== next.size) throw new Error('A água precisa ser um contorno só, sem ilha nem pedaço solto');

  const surface = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setIndex(index);
  surface.setAttribute('normal', new BufferAttribute(new Float32Array(position.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  surface.setAttribute('flow', new BufferAttribute(new Float32Array(flow), 4));

  const foot = rim.map((p) => {
    const e = 0.04, gx = shore(p.x + e, p.y) - shore(p.x - e, p.y), gz = shore(p.x, p.y + e) - shore(p.x, p.y - e), l = Math.hypot(gx, gz) || 1;
    return new Vector2(p.x - (gx / l) * BANK, p.y - (gz / l) * BANK);
  });
  const side: number[] = [];
  rim.forEach((a, i) => {
    const j = (i + 1) % rim.length, b = rim[j]!, c = foot[i]!, d = foot[j]!;
    for (const [p, y] of [[a, 0], [b, 0], [c, BOTTOM], [b, 0], [d, BOTTOM], [c, BOTTOM]] as const) side.push(p.x, y, p.y);
  });
  const wall = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(side), 3));
  wall.computeVertexNormals();
  return {
    shore, rim, water: new Mesh(surface, plain('agua')), bank: new Mesh(wall, plain('margem')),
    current(x, z) {
      const { sample: s, edge } = nearest(x, z);
      return new Vector2(s.dx, s.dz).multiplyScalar(s.speed * strength(edge, x, z));
    },
  };
}
