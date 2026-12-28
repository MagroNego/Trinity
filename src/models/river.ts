/**
 * Água cavada no chão: lago e rio num contorno só, por código. Cada ponto da superfície sabe a que distância está
 * da margem e para onde a água corre; a malha leva isso no atributo `flow`, que o material de água lê.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, IcosahedronGeometry, MathUtils, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiMaterialDef, LooseGlyphs } from 'glifo3d';
import { boulder } from './nature';

export const RIVER_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Lisa e quase preta: quem mostra a corrente é a espuma, que são glifos soltos por cima.
  agua: { glyphs: ' .', color: '#0c0b1c', ink: [0.2, 0.32], fill: 1, gamma: 3, variety: 0, contour: 0, water: { waves: 0.15, mirror: 0 } },
  // A do lago: verde-água, como os fios da queda, com o céu por cima e uma onda pequena.
  lago: { glyphs: '.~=', color: '#1f5c62', core: '#a8efe2', ink: [0.34, 0.8], fill: 0.9, gamma: 1.9, variety: 0, contour: 0, water: { waves: 0.42, mirror: 0.2, current: '#8fe6d6', speed: 0.8 } },
  // A dos riachos: clara, com o fundo de pedras à vista, o reflexo da margem por cima e poucos glifos passando.
  riacho: { glyphs: ' .,:~=+oO0', color: '#0a4a54', core: '#e4fbf5', ink: [0.1, 1], fill: 0.7, gamma: 2.1, variety: 0, contour: 0, mirror: 0.93, water: { waves: 0.5, mirror: 0.9, current: '#a9e6d8', speed: 0.8, clear: { stone: '#8f9a86', sand: '#6b5f3c' } } },
  margem: { glyphs: ' .:;', color: '#4a4a58', ink: [0.02, 0.5], gamma: 2.4, fill: 0.2, shade: 1, contour: 0, crease: 0 },
  'pedra-rio': { glyphs: ".:~=+*oxs0%#", color: '#9ea3b2', ink: [0, 1.05], gamma: 1.1, variety: 1.2, fill: 0.3, shade: 1, contour: 0, crease: 0, pattern: { kind: 'cells', size: [0.24, 0.18], strength: 0.5, relief: 0.9, grain: 0.8 } },
  cascalho: { glyphs: '.:~=+*oxs', color: '#8d92a6', ink: [0.02, 0.95], gamma: 1.3, variety: 1.4, fill: 0.1, shade: 1, contour: 0, crease: 0 },
};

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

/** Espalha 0, 1, 2… por 0 a 1 sem amontoar: os que ficam abaixo de qualquer corte estão sempre a distâncias parecidas. */
export const spread = (n: number) => (n * 0.6180339887) % 1;
/** Ordem de desenho de `columns` filas com `places` lugares: qualquer começo dela já são as filas inteiras, mais ralas. */
export function sparse(columns: number, places: number): [column: number, place: number][] {
  const all = Array.from({ length: columns * places }, (_, i): [number, number] => [i % columns, Math.floor(i / columns)]), rank = ([c, p]: [number, number]) => Math.max(spread(c), spread(p));
  return all.sort((a, b) => rank(a) - rank(b));
}

/** Pontos de luz na beira da queda, brancos como os fios dela. */
export const GLINTS = { glyphs: `++*.''`, colors: ['#eef4ff', '#eef4ff', '#c9d2ee'], size: [1, 1.6], glow: 0.8, plate: 0, full: 100 } as const;
/** De cada lugar da fila, só alguns levam um ponto. */
export const sparseGlint = (slot: number) => wild(slot * 1.7 + 5) < 0.42;

export interface DriftOptions {
  /** As cores dos ciscos: escuras na água preta, claras na água clara. */
  colors?: readonly string[];
  /** De que ponto do leito a que ponto. */
  from?: number;
  to?: number;
  y?: number;
  speed?: number;
  lanes?: number;
}
/** Ciscos apagados que descem com a corrente, em filas que não se atropelam: sem eles, a água entre as linhas pareceria parada. */
export function drift(bed: Bed, { from = 0, to = bed.length - 1, y = LEVEL, speed = 0.9, lanes = 4, colors = ['#34354e', '#4d4f6a', '#74778f'] }: DriftOptions = {}): LooseGlyphs {
  // Um ponto vive SECONDS e nesse tempo passa por TRAVEL lugares da fila. Quem está TRAVEL lugares atrás anda no mesmo
  // passo e chega ao começo dela quando ele some: cada um ocupa o lugar de outro.
  const SECONDS = 3.2, STEPS = 49, TRAVEL = 9, gap = (speed * SECONDS) / TRAVEL, samples = sampleBed(bed);
  // `along` já é tempo de percurso: andar nele anda igual ao desenho da água.
  const time = (point: number) => samples[Math.round((point / (bed.length - 1)) * (samples.length - 1))]!.along, first = time(from), last = time(to);
  // Sobram TRAVEL lugares antes do começo, dos que ainda vão entrar, e TRAVEL depois do fim.
  const places = Math.ceil((last - first) / gap) + 2 * TRAVEL, list = sparse(lanes, places).filter(([lane, place]) => sparseGlint(place * lanes + lane)), count = list.length;
  const out = new Float32Array(count * STEPS * 4), own = new Float32Array(count * 3);
  for (const [i, [lane, place]] of list.entries()) {
    // Cada fila acende e apaga na sua hora: juntas, o rio inteiro pulsaria.
    const slot = place * lanes + lane, phase = (((place * 4 + lane * 7) % TRAVEL) + spread(lane)) / TRAVEL, q = (k: number) => wild(slot * 2.9 + k * 13.7);
    own.set([i, phase, 0.5 + 0.5 * q(2)], i * 3);
    let at = first + (place - TRAVEL + wild(lane + 70) - phase * TRAVEL) * gap, n = 0;
    // O lugar de cada um dentro da fila varia, para as filas não aparecerem.
    const across = ((lane + 0.5 + 0.6 * (q(3) - 0.5)) / lanes) * 2 - 1;
    for (let k = 0; k < STEPS; k++, at += (speed * SECONDS) / (STEPS - 1)) {
      while (n + 1 < samples.length && samples[n]!.along < at) n++;
      const s = samples[n]!, f = k / (STEPS - 1), u = s.half * 0.86 * across;
      out.set([s.x + s.dz * u, y + 0.015, s.z - s.dx * u, Math.max(0, Math.min(1, 6 * f, 6 * (1 - f), 1.5 * (last - at), 4 * (at - first)))], (i * STEPS + k) * 4);
    }
  }
  return new LooseGlyphs({ glyphs: '.x+*o', colors, size: [0.5, 1], glow: 0.8, plate: 0, full: 100, count, steps: STEPS, period: SECONDS, own, paths: out });
}

/** Pedra que sai da água: centro e raio na linha d'água. A espuma desvia dela. */
export interface Stone { x: number; z: number; r: number }

export interface FoamOptions extends Pick<DriftOptions, 'from' | 'to' | 'y' | 'speed'> {
  /** Onde cada linha corre, de -1 (uma margem) a 1 (a outra). */
  lines?: readonly number[];
  stones?: readonly Stone[];
}
/**
 * Linhas de espuma: glifos miúdos encostados uns nos outros, que juntos leem como um risco vivo sobre a água escura.
 * A linha desce inteira com a corrente, com as mesmas dobras e falhas, e contorna as pedras.
 */
export function foamLines(bed: Bed, { from = 0, to = bed.length - 1, y = LEVEL, speed = 0.9, lines = [-0.35, 0.45], stones = [] }: FoamOptions = {}): LooseGlyphs[] {
  // A linha se repete a cada LAP. Cada glifo anda um LAP e volta ao começo dele na hora em que o de trás chega ao fim.
  const SECONDS = 9, STEPS = 91, LAP = speed * SECONDS, GAP = 0.026, samples = sampleBed(bed);
  const time = (point: number) => samples[Math.round((point / (bed.length - 1)) * (samples.length - 1))]!.along, first = time(from), last = time(to);
  const wave = (v: number) => Math.sin(v * Math.PI * 2);
  return lines.map((lane, line) => {
    const q = (k: number) => wild(line * 7.3 + from * 3.1 + k * 11.9), each = Math.round(LAP / GAP), kept: { at: number; across: number; phase: number; show: number }[] = [];
    for (let i = 0; i < each * 3; i++) {
      const p = (i % each) / each, luck = (k: number) => wild(i * 1.37 + line * 41 + k * 5.7);
      // Quanta espuma há neste trecho: onde falta, a linha afina e some.
      const body = MathUtils.clamp(0.24 + 0.55 * wave(2 * p + q(1)) + 0.22 * wave(5 * p + q(2)) + 0.12 * wave(13 * p + q(3)), 0, 1);
      if (body < 0.1 + 0.25 * luck(1)) continue;
      const bend = 0.08 * wave(2 * p + q(4)) + 0.03 * wave(5 * p + q(5)) + 0.007 * wave(17 * p + q(6));
      const across = bend + (luck(2) + luck(3) - 1) * (0.005 + 0.022 * body), phase = luck(4), show = Math.min(1, (0.2 + 0.7 * body) * (0.6 + 0.6 * luck(5)));
      for (let at = first - LAP + p * LAP; at < last + LAP; at += LAP) kept.push({ at, across, phase, show });
    }
    // De longe só entram os primeiros: a ordem espalha, para a linha ficar mais rala e não mais curta.
    const order = kept.map((_, i) => i).sort((a, b) => spread(a) - spread(b)), out = new Float32Array(kept.length * STEPS * 4), own = new Float32Array(kept.length * 3);
    order.forEach((from, i) => {
      const { across, phase, show, at: here } = kept[from]!;
      own.set([i, phase, show], i * 3);
      let at = here - phase * LAP, n = 0;
      for (let k = 0; k < STEPS; k++, at += LAP / (STEPS - 1)) {
        while (n + 1 < samples.length && samples[n]!.along < at) n++;
        const s = samples[n]!, room = s.half - 0.12, u = MathUtils.clamp(lane * room + across * Math.min(1.6, 0.6 + s.half * 0.5), -room, room);
        let x = s.x + s.dz * u, z = s.z - s.dx * u;
        for (const stone of stones) {
          const dx = x - stone.x, dz = z - stone.z, d = Math.hypot(dx, dz) || 1e-3, wide = (d ** 4 + (stone.r * 1.28) ** 4) ** 0.25 / d;
          x = stone.x + dx * wide;
          z = stone.z + dz * wide;
        }
        out.set([x, y + 0.015, z, MathUtils.clamp(Math.min(1.4 * (at - first), 1.4 * (last - at)), 0, 1)], (i * STEPS + k) * 4);
      }
    });
    return new LooseGlyphs({
      glyphs: 'xx+**o', colors: ['#7f94b6', '#9db3cc', '#c2d6e6'], size: [0.6, 1.05], glow: 0.8, tint: 0.4, plate: 0, full: 90,
      count: kept.length, steps: STEPS, period: SECONDS, own, paths: out,
    });
  });
}

/** O que a água faz em volta de cada pedra: um arco de espuma no pé dela e uns pingos. `toward` é o lado da câmera. */
export function stoneFoam(stones: readonly Stone[], y = LEVEL, toward = Math.PI / 4): LooseGlyphs[] {
  const ARC = 40, SPRAY = 5, STEPS = 9;
  const table = (each: number, place: (stone: Stone, q: (k: number) => number, f: number, i: number) => [number, number, number, number]) => {
    const paths = new Float32Array(stones.length * each * STEPS * 4), own = new Float32Array(stones.length * each * 3);
    stones.forEach((stone, j) => {
      for (let i = 0; i < each; i++) {
        const id = j * each + i, q = (k: number) => wild(id * 2.3 + k * 9.1 + 3);
        own.set([id, q(9), 1], id * 3);
        for (let k = 0; k < STEPS; k++) paths.set(place(stone, q, k / (STEPS - 1), i), (id * STEPS + k) * 4);
      }
    });
    return { paths, own, count: stones.length * each, steps: STEPS };
  };
  const look = { colors: ['#9db3cc', '#c2d6e6'], plate: 0, full: 90, tint: 0.4, glow: 0.85 };
  return [
    new LooseGlyphs({
      ...look, glyphs: 'xx+**o', size: [0.55, 0.95], period: 2.6,
      ...table(ARC, ({ x, z, r }, q, f, i) => {
        const side = (i / ARC) * 2 - 1, a = toward + side * 0.95 + 0.16 * (f - 0.5), far = r * (1.1 + 0.05 * Math.sin(a * 5 + r * 40)) + 0.018 * q(1);
        return [x + Math.cos(a) * far, y + 0.02, z + Math.sin(a) * far, Math.sin(Math.PI * f) * (1 - 0.75 * side * side)];
      }),
    }),
    new LooseGlyphs({
      ...look, glyphs: "+*.'", size: [0.5, 0.95], period: 0.95,
      ...table(SPRAY, ({ x, z, r }, q, f) => {
        const a = toward + (q(1) * 2 - 1) * 2, far = r * (1.05 + (0.25 + 0.5 * q(2)) * f), high = 0.12 + 0.3 * q(3);
        return [x + Math.cos(a) * far, y + 0.02 + 4 * high * f * (1 - f), z + Math.sin(a) * far, f > 0 && f < 1 ? 1 : 0];
      }),
    }),
  ];
}

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });

/** As pedras dentro do rio, metade enterradas. Malha `pedra-rio`. */
export const riverStones = (stones: readonly Stone[], y = LEVEL) =>
  new Mesh(mergeGeometries(stones.map(({ x, z, r }, i) => boulder(new Vector3(x, y - r * 0.12, z), new Vector3(r * 1.12, r * (0.95 + 0.3 * wild(i)), r), 71 + i * 13))), plain('pedra-rio'));

/** Cascalho: junto da margem as pedrinhas se amontoam e escondem o corte do chão; no meio da água só sai uma ou outra. Malha `cascalho`. */
export function gravel(way: Pick<Waterway, 'shore'>, area: { x: readonly [number, number]; z: readonly [number, number] }, seed = 1): Mesh {
  const STEP = 0.115, parts: BufferGeometry[] = [], kinds = [0, 1, 2].map((k) => {
    const g = mergeVertices(new IcosahedronGeometry(1, 1).deleteAttribute('uv').deleteAttribute('normal')), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + 0.35 * (wild(i + k * 50) - 0.5)), p.getY(i) * 0.62, p.getZ(i) * (0.85 + 0.3 * (wild(i * 3 + k * 70) - 0.5)));
    g.computeVertexNormals();
    return g;
  });
  for (let x = area.x[0], i = 0; x < area.x[1]; x += STEP) for (let z = area.z[0]; z < area.z[1]; z += STEP, i++) {
    const q = (k: number) => wild(i * 0.731 + seed * 17 + k * 23.9), px = x + (q(1) - 0.5) * STEP, pz = z + (q(2) - 0.5) * STEP, d = way.shore(px, pz);
    if (d > 0.09) continue;
    // Mais pedra na linha da água; para dentro ela rareia depressa.
    const chance = d > -0.12 ? 0.26 : 0.09 * Math.exp((d + 0.12) / 0.12);
    if (q(3) > chance) continue;
    const size = 0.03 + 0.055 * q(4) ** 2 + (d < -0.16 ? 0.012 : 0), y = d > 0 ? 0 : Math.max(LEVEL - 0.005, d * 1.4);
    parts.push(kinds[i % 3]!.clone().scale(size * 1.25, size, size).rotateY(q(5) * 6.3).translate(px, y, pz));
  }
  return new Mesh(mergeGeometries(parts), plain('cascalho'));
}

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
