/**
 * Água cavada no chão: lago e rio num contorno só, por código. Cada ponto da superfície sabe a que distância está
 * da margem e para onde a água corre; a malha leva isso no atributo `flow`, que o material de água lê.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, MathUtils, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';
import { LooseGlyphs } from 'glifo3d';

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

const wild = (n: number) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };

/**
 * Letras que descem o rio, soltas da grade. Andam em filas que serpenteiam juntas, cada letra atrás da outra e sem se
 * atropelar: é a corrente que se vê, e não um chuvisco. `from` e `to` são o trecho, em pontos do leito; `y`, a altura
 * da água; e `speed`, a velocidade do material embaixo delas.
 */
/** Espalha 0, 1, 2… por 0 a 1 sem amontoar: os que ficam abaixo de qualquer corte estão sempre a distâncias parecidas. */
export const spread = (n: number) => (n * 0.6180339887) % 1;
/** Ordem de desenho de `columns` filas com `places` lugares: qualquer começo dela já são as filas inteiras, mais ralas. */
export function sparse(columns: number, places: number): [column: number, place: number][] {
  const all = Array.from({ length: columns * places }, (_, i): [number, number] => [i % columns, Math.floor(i / columns)]), rank = ([c, p]: [number, number]) => Math.max(spread(c), spread(p));
  return all.sort((a, b) => rank(a) - rank(b));
}

export interface DriftOptions {
  /** De que ponto do leito a que ponto. */
  from?: number;
  to?: number;
  y?: number;
  speed?: number;
  lanes?: number;
  /** Nos primeiros `foam` metros as letras nascem brancas e viram verde-água aos poucos: é a espuma se desfazendo. */
  foam?: number;
}
export function drift(bed: Bed, { from = 0, to = bed.length - 1, y = LEVEL, speed = 0.9, lanes = 9, foam = 0 }: DriftOptions = {}): LooseGlyphs {
  // Uma letra vive SECONDS e nesse tempo passa por TRAVEL lugares da fila. Quem está TRAVEL lugares atrás anda no mesmo
  // passo e chega ao começo dela quando ela some: cada letra ocupa o lugar de outra.
  const SECONDS = 3.2, STEPS = 49, TRAVEL = 15, gap = (speed * SECONDS) / TRAVEL, samples = sampleBed(bed);
  // `along` já é tempo de percurso: andar nele anda igual ao desenho da água.
  const time = (point: number) => samples[Math.round((point / (bed.length - 1)) * (samples.length - 1))]!.along, first = time(from), last = time(to);
  // Sobram TRAVEL lugares antes do começo, das que ainda vão entrar, e TRAVEL depois do fim.
  const places = Math.ceil((last - first) / gap) + 2 * TRAVEL, count = places * lanes, out = new Float32Array(count * STEPS * 4), white = foam ? new Float32Array(out.length) : null, own = new Float32Array(count * 3);
  for (const [i, [lane, place]] of sparse(lanes, places).entries()) {
    // Cada fila acende e apaga na sua hora: juntas, o rio inteiro pulsaria.
    const slot = place * lanes + lane, phase = (((place * 4 + lane * 7) % TRAVEL) + spread(lane)) / TRAVEL, q = (k: number) => wild(slot * 2.9 + k * 13.7), light = 0.7 + 0.3 * q(2);
    own.set([i, phase, 1], i * 3);
    let at = first + (place - TRAVEL + wild(lane + 70) - phase * TRAVEL) * gap, n = 0;
    for (let k = 0; k < STEPS; k++, at += (speed * SECONDS) / (STEPS - 1)) {
      while (n + 1 < samples.length && samples[n]!.along < at) n++;
      const s = samples[n]!, f = k / (STEPS - 1);
      // Cada fila tem a sua curva, presa ao leito: quem vem atrás passa pelo mesmo lugar.
      const across = ((lane + 0.5) / lanes) * 2 - 1, u = s.half * (0.86 * across + 0.04 * Math.sin(s.along * 2.3 + across * 1.2));
      const strong = Math.max(0, Math.min(1, 6 * f, 6 * (1 - f), 1.5 * (last - at), 4 * (at - first))) * light, turned = foam ? MathUtils.smoothstep((at - first) / foam, 0.15, 1) : 1, point = (i * STEPS + k) * 4;
      out.set([s.x + s.dz * u, y + 0.015, s.z - s.dx * u, strong * turned], point);
      // A mesma letra no mesmo lugar, em branco, com o que falta: as duas somadas são uma letra que muda de cor.
      white?.set([s.x + s.dz * u, y + 0.015, s.z - s.dx * u, strong * (1 - turned)], point);
    }
  }
  const letters = { count, steps: STEPS, period: SECONDS, own, full: 100, size: [1.3, 1.7], turn: 0.15, glow: 0.9, plate: 0.5, glyphs: 'sS5eo09c~vnuz&3a6r' } as const;
  const water = new LooseGlyphs({ ...letters, paths: out, colors: ['#5fe6cc', '#5fe6cc', '#38bfa9', '#9af7e2'] });
  if (white) water.add(new LooseGlyphs({ ...letters, paths: white, colors: ['#f6fcfc', '#f6fcfc', '#cfe2e8', '#ffffff'] }));
  return water;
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

  const reach = 0.4 + Math.max(...samples.map((s) => s.half)), xs = samples.map((s) => s.x).concat(pond.x - pond.radiusX, pond.x + pond.radiusX), zs = samples.map((s) => s.z).concat(pond.z - pond.radiusZ, pond.z + pond.radiusZ);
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
