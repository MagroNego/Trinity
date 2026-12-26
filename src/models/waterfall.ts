/** Paredão de pedra com uma queda d'água, por código. A água cai de frente para `turn` e bate no poço embaixo. */
import { BufferAttribute, BufferGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type AsciiMaterialDef, LooseGlyphs } from 'glifo3d';
import { boulder } from './nature';
import { type Bed, foamLines, LEVEL, sampleBed, sparse, sparseGlint, spread, GLINTS } from './river';

export const WATERFALL_MATERIALS: Record<string, AsciiMaterialDef> = {
  rocha: { glyphs: '.,:;+=xo%', color: '#6c6f74', ink: [0.18, 0.72], gamma: 1.9, variety: 0.6, fill: 0.4, shade: 1, contour: 0, crease: 0, pattern: { kind: 'cells', size: [0.52, 0.4], strength: 0.85, relief: 0.8, grain: 0.7, tint: '#74766c' } },
  // As pedras em que a água bate: quase pretas, sem traço em volta. Quem desenha a silhueta delas é a água e a névoa atrás.
  'rocha-molhada': { glyphs: '.:cosxze03%$', color: '#7d8099', ink: [0.2, 0.85], gamma: 1.8, variety: 0.9, fill: 0.36, shade: 1, contour: 0, crease: 0, pattern: { kind: 'cells', size: [0.5, 0.2], strength: 0.9, relief: 0.6, grain: 0.8, tint: '#4c4f66' } },
};

type Point = readonly [x: number, z: number];
const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const wild = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Água por cima do chão, em fita, com o atributo `flow`. */
function ribbon(bed: Bed, y: number): BufferGeometry {
  const samples = sampleBed(bed).filter((_, i, all) => i % 3 === 0 || i === all.length - 1), ACROSS = 6, position: number[] = [], flow: number[] = [], index: number[] = [];
  samples.forEach((s, i) => {
    for (let k = 0; k <= ACROSS; k++) {
      const u = (k / ACROSS) * 2 - 1, reach = s.half * (1 + 0.1 * Math.sin(s.along * 4 + u * 2));
      position.push(s.x + s.dz * u * reach, y, s.z - s.dx * u * reach);
      flow.push(u * reach, s.along, 1, 0);
      if (i && k) { const a = i * (ACROSS + 1) + k, b = a - ACROSS - 1; index.push(b - 1, a - 1, b, b, a - 1, a); }
    }
  });
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setIndex(index);
  g.setAttribute('flow', new BufferAttribute(new Float32Array(flow), 4));
  g.computeVertexNormals();
  return g;
}

/** Parede de pedra lascada ao longo de `edge`, da esquerda para a direita de quem olha de frente. */
function face(edge: readonly Point[], height: number): BufferGeometry {
  const line = edge.flatMap(([x, z], i) => {
    const [nx, nz] = edge[i + 1] ?? [x, z], n = Math.max(1, Math.round(Math.hypot(nx - x, nz - z) / 0.8));
    return edge[i + 1] ? Array.from({ length: n }, (_, k) => new Vector2(x + ((nx - x) * k) / n, z + ((nz - z) * k) / n)) : [new Vector2(x, z)];
  });
  const rows = Math.max(3, Math.round(height / 1.5)), LEVELS = Array.from({ length: rows + 1 }, (_, r) => (r ? r / rows : -0.15 / height)), grid = LEVELS.map((level, r) => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.y - a.y);
    // Embaixo ela avança; em cima fica exatamente na beira do platô.
    const out = r === rows ? 0 : 0.34 * (1 - level) + 0.26 * (wild(i * 3.7 + r * 11.3) - 0.35), slip = r === rows ? 0 : 0.2 * (wild(i * 5.1 + r * 7.9) - 0.5);
    return new Vector3(p.x - ((b.y - a.y) / l) * out + ((b.x - a.x) / l) * slip, height * level + (r > 0 && r < rows ? 0.4 * (wild(i * 9.2 + r) - 0.5) : 0), p.y + ((b.x - a.x) / l) * out + ((b.y - a.y) / l) * slip);
  }));
  const position: number[] = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i + 1 < line.length; i++) {
    const a = grid[r]![i]!, b = grid[r]![i + 1]!, c = grid[r + 1]![i]!, d = grid[r + 1]![i + 1]!;
    for (const p of wild(i * 2.3 + r * 4.1) > 0.5 ? [a, b, d, a, d, c] : [a, b, c, b, d, c]) position.push(p.x, p.y, p.z);
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.computeVertexNormals();
  return g;
}

/** Pedras que saem dos lados e estreitam a queda, uma de cada vez, e as do pé, onde ela arrebenta. `u` e `y` são frações da largura e da altura. */
const LEDGES = [
  { u: -1, y: 0.84, out: 0.34, wide: 0.72, tall: 0.6 }, { u: 1.02, y: 0.66, out: 0.36, wide: 0.8, tall: 0.66 }, { u: -1.02, y: 0.47, out: 0.4, wide: 0.86, tall: 0.7 },
  { u: 1, y: 0.29, out: 0.44, wide: 0.98, tall: 0.8 }, { u: -0.92, y: 0.14, out: 0.5, wide: 0.94, tall: 0.8 }, { u: 0.24, y: 0.02, out: 1.05, wide: 0.78, tall: 0.86 }, { u: -0.42, y: 0.004, out: 1.35, wide: 0.5, tall: 0.46 },
] as const;
/**
 * A água é feita de filas, e não de sorteio: glifos iguais, em pé, um atrás do outro, que nunca se sobrepõem. É o que deixa
 * o movimento limpo. `FINE` é o zoom em que aparecem todas as filas; de mais longe some uma sim, uma não, e assim por diante.
 */
const FINE = 110, COLUMNS = 136, GAP = 0.034, RANKS = 8;
/**
 * Queda mais lenta que a real (9,8), e com o ar segurando em `FASTEST`: numa queda alta, sem isso, os glifos passariam
 * depressa demais para o olho. A conta anda de `STEP` em `STEP`, e o caminho guarda um ponto a cada `KEEP` deles.
 */
const GRAVITY = 5.2, FASTEST = 6.5, STEP = 1 / 60, KEEP = 3;
const WHITE = '#eef4ff', TEAL = '#5fe6cc';

interface Rock { at: Vector3; wide: number; tall: number }
/** Desce o rio por `stream`, dobra na beira e cai até o poço: um ponto a cada `STEP`. */
function plunge(stream: readonly Vector3[], pace: number): Vector3[] {
  const at = stream[0]!.clone(), v = new Vector3(), points = [at.clone()];
  for (let next = 1; next < stream.length; points.push(at.clone())) {
    for (let left = pace * STEP; left > 0 && next < stream.length;) {
      const gap = at.distanceTo(stream[next]!);
      if (gap > left) { at.lerp(stream[next]!, left / gap); left = 0; } else { at.copy(stream[next++]!); left -= gap; }
    }
  }
  for (v.set(0, 0, pace); at.y > LEVEL; points.push(at.clone())) {
    // O peso só pega por inteiro depois que a água sai de cima da pedra: ela dobra na beira em curva.
    v.y -= GRAVITY * STEP * (1 - (v.y / FASTEST) ** 2) * MathUtils.smoothstep(at.z, -0.06, 0.3);
    v.z = Math.max(0.09, v.z * 0.98);
    at.addScaledVector(v, STEP);
  }
  return points;
}

/** Ruído suave de uma variável, de 0 a 1. */
const smooth = (x: number) => { const i = Math.floor(x), f = x - i; return MathUtils.lerp(wild(i), wild(i + 1), f * f * (3 - 2 * f)); };
/** O mesmo em duas variáveis: manchas, sem faixas. Em `y` ele se repete a cada `loop`, sem emenda. */
const blotch = (x: number, y: number, loop: number) => {
  const mix = (a: number, b: number, f: number) => MathUtils.lerp(a, b, f * f * (3 - 2 * f)), i = Math.floor(x), k = Math.floor(y), at = (n: number, m: number) => wild(n * 31.7 + (m % loop) * 7.3);
  return mix(mix(at(i, k), at(i, k + 1), y - k), mix(at(i + 1, k), at(i + 1, k + 1), y - k), x - i);
};

/** Um patamar da montanha: `rim` é a beira da frente, em (largura, frente) a partir da queda, da esquerda para a direita. */
export interface Terrace { height: number; rim: readonly Point[]; ground: string; rock: string }

export interface WaterfallOptions {
  /** Onde a água passa da beira, no chão (x, z), e para onde ela cai, em radianos: 0 é +z. */
  at: Point;
  turn: number;
  height?: number;
  width?: number;
  /** Barranco baixo dos dois lados: a altura dele, e a beira, da mais longe para a mais perto e o contrário. */
  bank?: number;
  left: readonly Point[];
  right: readonly Point[];
  /** O topo: do que ele é feito, e a beira dele de cada lado da água, em (largura, frente) e da esquerda para a direita. */
  top?: { ground: string; rock: string; left?: readonly Point[]; right?: readonly Point[] };
  /** Patamares entre o barranco e o topo. Ficam atrás da queda e dos lados dela. */
  terraces?: readonly Terrace[];
  /** Leito em cima, até a queda. */
  bed: Bed;
}
export interface Waterfall {
  object: Group;
  /** Os glifos soltos, que já estão em `object`: pontos de luz do rio que passam da beira, fios que caem, saltos, e os véus da água, da crista das pedras, da arrebentação e da névoa. */
  water: { lip: LooseGlyphs; threads: LooseGlyphs; leaps: LooseGlyphs; body: LooseGlyphs; crest: LooseGlyphs; burst: LooseGlyphs; fog: LooseGlyphs };
  /** Altura do chão num ponto: 0 embaixo, e a do patamar em cima deles. */
  level(x: number, z: number): number;
  /** Espuma no poço, de 0 a 1. */
  foam(x: number, z: number): number;
  /** Ponto do mundo a partir de (largura, altura, frente). */
  place(u: number, y: number, out: number): Vector3;
  height: number;
  half: number;
}

export function waterfall({ at: [fx, fz], turn, height = 5.2, width = 5, bank = Math.min(3, height), left, right, top = { ground: 'grama', rock: 'rocha' }, terraces = [], bed }: WaterfallOptions): Waterfall {
  const ahead = new Vector3(Math.sin(turn), 0, Math.cos(turn)), side = new Vector3(ahead.z, 0, -ahead.x), object = new Group(), half = width / 2;
  /** `u` para a direita de quem olha, `out` para a frente. */
  const place = (u: number, y: number, out: number) => new Vector3(fx, y, fz).addScaledVector(side, u).addScaledVector(ahead, out);
  const flat = (p: Vector3): Point => [p.x, p.z];
  // Cada patamar é um campo sem fundo com um paredão na frente. O mais alto passa por cima dos outros.
  const local = (rim: readonly Point[]) => rim.map(([u, out]) => flat(place(u, 0, out))), behind = ([x, z]: Point): Point => [x - ahead.x * 70, z - ahead.z * 70];
  const levels: { height: number; outline: Point[] }[] = [];
  const raise = (edges: readonly (readonly Point[])[], level: number, ground: string, rock: string) => {
    const edge = edges.flat(), outline = [...edge, behind(edge.at(-1)!), behind(edge[0]!)];
    levels.push({ height: level, outline });
    const field = new Mesh(new ShapeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, -z)))).rotateX(-Math.PI / 2), plain(ground));
    field.position.y = level;
    object.add(field, ...edges.map((line) => new Mesh(face(line, level), plain(rock))));
  };
  // Dois contrafortes avançam ao lado da água, que cai de um recuo entre eles.
  const recess: Point[] = [[-half - 0.3, 0.42], [-half + 0.02, -0.02], [half - 0.02, -0.02], [half + 0.3, 0.42]];
  raise([[...left, ...local([[-half - 0.7, 0.24]])], [...local([[half + 0.7, 0.24]]), ...right]], bank, 'grama', 'rocha');
  for (const t of terraces) raise([local(t.rim)], t.height, t.ground, t.rock);
  raise([local([...(top.left ?? [[-half - 1.6, -1.2], [-half - 1.2, -0.25]]), ...recess, ...(top.right ?? [[half + 1.1, -0.1], [half + 1.6, -1]])])], height, top.ground, top.rock);

  // Pedras grandes dos dois lados: no pé, e subindo encostadas no paredão.
  const stones = [
    [-half - 0.62, 0.22, 0.5, 0.74], [half + 0.68, 0.25, 0.45, 0.8], [-half - 1.35, 0.04, 1.15, 0.46], [half + 1.3, 0.05, 1.1, 0.5],
  ] as const;
  object.add(new Mesh(mergeGeometries(stones.map(([u, y, out, s], i) => boulder(place(u, y, out), new Vector3(s * 1.1, s, s), 40 + i * 7))), plain('rocha-molhada')));
  // Na beira de cima, pedras cobertas do mesmo que o chão.
  object.add(new Mesh(mergeGeometries(([[-half - 0.2, 0.06, 0.26], [half + 0.22, 0.04, 0.28], [-half - 0.25, -0.85, 0.22], [half + 0.2, -1.1, 0.24]] as const).map(([u, out, s], i) => boulder(place(u, height + 0.03, out), new Vector3(s * 1.1, s, s), 70 + i * 7))), plain(top.ground)));
  object.add(new Mesh(mergeGeometries(LEDGES.map((l, i) => boulder(place(l.u * half, l.y * height, l.out), new Vector3(l.wide, l.tall, l.wide), 90 + i * 11))), plain('rocha-molhada')));
  const above: Bed = [...bed, [...flat(place(0, 0, 0.03)), half * 0.98, 1.1]];
  object.add(new Mesh(ribbon(above, height + 0.012), plain('agua')), ...foamLines(above, { from: 1, y: height + 0.012, lines: [-0.4, 0.4] }));

  // O rio em cima, do ponto de vista da queda: `lane` vai de -1 a 1 na largura, e `far` é a distância até a beira.
  const course = sampleBed([...bed, [...flat(place(0, 0, -0.06)), half * 0.96, 1.1]]).reverse();
  const stream = (lane: number, far: number): Vector3[] => {
    const line: Vector3[] = [];
    let gone = 0;
    for (let i = 0; i < course.length && gone <= far; i++) {
      const s = course[i]!, x = s.x + s.dz * s.half * lane - fx, z = s.z - s.dx * s.half * lane - fz;
      line.push(new Vector3(x * side.x + z * side.z, height + 0.04, x * ahead.x + z * ahead.z));
      if (i) gone += line[i]!.distanceTo(line[i - 1]!);
    }
    return line.reverse();
  };
  const rocks: Rock[] = LEDGES.map((l) => ({ at: new Vector3(l.u * half, l.y * height, l.out), wide: l.wide, tall: l.tall }));
  /** Para onde a água desvia: abre em volta de cada pedra e se fecha de novo uns três metros abaixo. `cover` é a sombra dela. */
  const part = (x: number, y: number) => {
    let to = x, cover = 0;
    for (const { at, wide, tall } of rocks) {
      const d = x - at.x, w = wide * 1.35, below = at.y + tall + 0.16 - y;
      if (Math.abs(d) >= w || below <= 0) continue;
      const bend = MathUtils.smoothstep(below, 0, 0.3) * (1 - MathUtils.smoothstep(below, 0.5, 3.2));
      to += (d < 0 ? -1 : 1) * (w - Math.abs(d)) * 0.8 * bend;
      if (Math.abs(d) < w * 0.45) cover = Math.max(cover, MathUtils.smoothstep(below, 0.1, 0.2) * (1 - MathUtils.smoothstep(below, 0.9, 2.4)));
    }
    return { to, cover };
  };
  const table = (count: number, steps: number, point: (path: number, k: number) => readonly [at: Vector3, light: number]) => {
    const out = new Float32Array(count * steps * 4);
    for (let i = 0; i < count; i++) for (let k = 0; k < steps; k++) {
      const [at, light] = point(i, k), p = place(at.x, at.y, at.z);
      out.set([p.x, p.y, p.z, light], (i * steps + k) * 4);
    }
    return out;
  };
  const own = (list: readonly (readonly [path: number, phase: number, light: number])[]) => new Float32Array(list.flat());

  // Fios: a água que cai. Cada um é uma fila, e todos caem no mesmo tempo. O verde-água são fios inteiros, juntos, e não salpico.
  const fall = plunge(stream(0, 0.1), 0.8), steps = Math.floor((fall.length - 1) / KEEP) + 1, seconds = (steps - 1) * KEEP * STEP, places = Math.round(seconds / GAP);
  const fast = fall.map((p, i) => (i ? p.distanceTo(fall[i - 1]!) / STEP / FASTEST : 0)), home = (c: number) => (((c + 0.5) / COLUMNS) * 2 - 1) * half * 0.97;
  const teal = (c: number) => smooth(c * 0.47 + 3) > 0.86;
  const threadPaths = table(COLUMNS * RANKS, steps, (i, k) => {
    const c = Math.floor(i / RANKS), at = fall[k * KEEP]!, { to, cover } = part(home(c), at.y), begins = 0.25 * smooth(c * 0.4 + 40);
    // Em cima a água é lenta e os glifos se encostariam: os lugares do meio só aparecem quando há espaço para eles.
    const room = fast[k * KEEP]! * 1.7 >= (i % RANKS) / RANKS ? 1 : 0;
    return [new Vector3(to + (wild(i * 2.3) - 0.5) * 0.09, at.y, at.z + 0.05 * wild(c)), room * MathUtils.smoothstep(height - at.y, begins, begins + 0.25) * (1 - cover)];
  });
  const slots = sparse(COLUMNS, places);
  const thread = (green: boolean) => {
    const list = slots.filter(([c]) => teal(c) === green);
    return new LooseGlyphs({
      count: list.length, period: seconds, steps, paths: threadPaths, size: [1.05, 1.05], stretch: 0.13, glow: 0.9, plate: 0, full: FINE, glyphs: `!!!!!:'`, colors: [green ? TEAL : WHITE],
      // Manchas claras e escuras que descem junto com a água: é por elas que o olho vê a queda andar.
      // Cada fio tem a sua hora: se todos andassem juntos, os vãos entre os glifos formariam riscos deitados.
      own: own(list.map(([c, p]) => {
        const turn = (p / places + wild(c * 1.7)) % 1;
        return [c * RANKS + Math.floor(spread(p) * RANKS), turn, 0.3 + 0.7 * wild(c * 3.1 + p * 7.7) * (0.45 + 0.55 * blotch(c * 0.22, turn * 13, 13))];
      })),
    });
  };
  const threads = thread(false).add(thread(true)) as LooseGlyphs;

  // Poucos pontos no rio de cima. Na beira eles dobram com a água e somem entre os fios.
  const LANES = 5, lines = Array.from({ length: LANES }, (_, i) => plunge(stream((((i + 0.5) / LANES) * 2 - 1) * 0.9, 9), 0.8));
  const lipSteps = Math.floor((Math.min(...lines.map((l) => l.length)) - 1) / KEEP) + 1, lipSeconds = (lipSteps - 1) * KEEP * STEP, each = Math.round(lipSeconds / 0.32);
  const queue = sparse(LANES, each).filter(([lane, p]) => sparseGlint(p * LANES + lane));
  const lip = new LooseGlyphs({
    ...GLINTS, count: queue.length, period: lipSeconds, steps: lipSteps,
    paths: table(LANES, lipSteps, (i, k) => {
      const at = lines[i]![k * KEEP]!;
      return [at, Math.min(1, k / 12) * (1 - MathUtils.smoothstep(height + 0.04 - at.y, 0.5, 1.8))];
    }),
    own: own(queue.map(([lane, p]) => [lane, ((p + wild(lane + 60)) / each) % 1, 0.5 + 0.5 * wild(lane * 7 + p)])),
  });

  const bottom = fall.at(-1)!.z, rows = (count: number, light = 1) => own(Array.from({ length: count }, (_, i) => [i, spread(i), light]));
  // Corpo da água: um véu azulado que desce junto com os fios e deixa ver as pedras atrás.
  const VEILS = 15, VEIL_GAP = 0.3, veilPlaces = Math.round(seconds / VEIL_GAP);
  // Ele começa ralo em cima do rio e só está cheio quando a água dobra: a cor do rio passa para a da queda sem degrau.
  const veilIn = Math.max(1, Math.round(fall.findIndex((p) => p.y < height - 0.12) / KEEP));
  const body = new LooseGlyphs({
    count: VEILS * veilPlaces, period: seconds, steps, veil: [1.1, 2.4], ragged: 0.45, full: 1, glow: 0.5, glyphs: '.', colors: ['#5f86c9', '#7f9cd6', '#9db0dc', '#8fa9dd'],
    paths: table(VEILS, steps, (i, k) => {
      const at = fall[k * KEEP]!, x = (((i + 0.5) / VEILS) * 2 - 1) * half * 0.88, { to, cover } = part(x, at.y);
      return [new Vector3(to, at.y, at.z - 0.06), MathUtils.smoothstep(k, 0, veilIn) * (1 - 0.92 * cover) * 0.72];
    }),
    own: own(Array.from({ length: VEILS * veilPlaces }, (_, i) => [i % VEILS, (Math.floor(i / VEILS) / veilPlaces + wild(i % VEILS)) % 1, 0.6 + 0.4 * wild(i * 1.3)])),
  });
  // Crista: onde a água cobre a pedra e escorre, o véu é branco.
  const wet = (x: number) => 1 - MathUtils.smoothstep(Math.abs(x), half * 0.94, half * 1.08);
  const CREST = 12, crest = new LooseGlyphs({
    count: rocks.length * CREST, period: 1.1, steps: 12, veil: [0.62, 0.4], full: 1, glow: 0.6, glyphs: '.', colors: ['#e4ecfb', '#cfdcf4'],
    paths: table(rocks.length * CREST, 12, (i, k) => {
      const { at, wide, tall } = rocks[Math.floor(i / CREST)]!, f = k / 11, a = (((i % CREST) + 0.5) / CREST) * 2 - 1, x = a * (0.75 + 0.45 * f);
      return [new Vector3(at.x + x * wide, at.y + tall * Math.sqrt(Math.max(0, 1 - x * x * 0.8)) + 0.05 - 0.25 * f * x * x, at.z + wide * 0.75), Math.sin(Math.PI * f) * 0.9 * wet(at.x + x * wide)];
    }),
    own: rows(rocks.length * CREST),
  });
  // Arrebentação: no pé, a água explode num leque branco, mais alto no meio.
  const BURST = 90, burstSteps = 16, burst = new LooseGlyphs({
    count: BURST, period: 1.7, steps: burstSteps, veil: [1.05, 1.15], full: 1, glow: 0.55, glyphs: '.', colors: ['#c9d2ee', '#b4bfe4', '#dde4f6'],
    paths: table(BURST, burstSteps, (i, k) => {
      const f = k / (burstSteps - 1), q = (n: number) => wild(i * 4.1 + n * 6.3 + 13), x = q(1) * 2 - 1, high = (0.6 + 2.9 * q(2)) * (1 - 0.7 * Math.abs(x) ** 1.5);
      return [new Vector3(x * half * (0.82 + 0.25 * f), LEVEL + 0.1 + high * f * (2 - f), bottom + 0.05 + 0.2 * q(3)), Math.sin(Math.PI * Math.sqrt(f)) * 0.7];
    }),
    own: rows(BURST),
  });
  // Névoa: sobe do pé da queda, se enrola em volta das pedras e se estende por cima do poço.
  const FOG = 110, fogSteps = 20, fog = new LooseGlyphs({
    count: FOG, period: 8, steps: fogSteps, veil: [2.8, 1.1], full: 1, glow: 0.3, glyphs: '.', colors: ['#8b91b8', '#a3abcf', '#7c86b4'],
    paths: table(FOG, fogSteps, (i, k) => {
      const f = k / (fogSteps - 1), q = (n: number) => wild(i * 3.3 + n * 8.1 + 9), x = q(1) * 2 - 1, near = i % 3;
      const at = near ? new Vector3(x * (half + 0.9 * f), LEVEL + 0.15 + (0.2 + 1.7 * q(2) * (1 - 0.5 * Math.abs(x))) * f, bottom + 0.1 + 0.3 * q(3)) : new Vector3(x * half * 0.8, LEVEL + 0.12, bottom + 0.6 + (0.6 + 2 * q(3)) * (0.3 + 0.7 * f));
      // Fora do poço ela passa por cima do chão, mais alta e mais rala: rente a ele, o chão a cortaria em linha reta.
      const aside = MathUtils.smoothstep(Math.abs(at.x), half * 0.8, half + 0.6);
      at.y += 0.5 * aside;
      return [at, Math.sin(Math.PI * f) * (near ? 0.3 : 0.26) * (1 - 0.55 * aside)];
    }),
    own: rows(FOG),
  });

  // Faíscas: onde a água bate, glifos brancos e miúdos saltam em arco, cada um para o seu lado. Umas poucas ficam no ar do poço.
  const LEAP = 1.6, leapSteps = Math.round(LEAP / STEP / KEEP) + 1, BY_ROCK = 130, BY_FOOT = 620, STRAY = 110, sparks = rocks.length * BY_ROCK + BY_FOOT + STRAY;
  const spark = (i: number, k: number): readonly [Vector3, number] => {
    const q = (n: number) => wild(i * 5.7 + n * 8.9 + 20), t = k * STEP * KEEP, a = q(1) * 2 - 1;
    if (i >= sparks - STRAY) return [new Vector3(a * (half + 1.6) + 0.25 * t * (q(2) - 0.5), LEVEL + 0.2 + 2.6 * q(3) ** 2 - 0.18 * t, bottom + 0.4 + 3 * q(4)), Math.sin((Math.PI * t) / LEAP) ** 2 * 0.9];
    const rock = rocks[Math.floor(i / BY_ROCK)], from = rock ? new Vector3(rock.at.x + a * rock.wide * 0.9, rock.at.y + rock.tall * Math.sqrt(1 - 0.75 * a * a), rock.at.z + rock.wide * 0.6) : new Vector3(a * half, LEVEL + 0.02, bottom + 0.3 * q(5));
    // A maioria salta baixo; de vez em quando uma vai longe.
    const rise = 1 + (rock ? 2.6 : 3) * q(2) ** 1.5, across = (rock ? a * 0.8 : 0) + (q(3) - 0.5) * 1.5, life = Math.min(LEAP, (2 * rise) / GRAVITY + 0.25 + 0.25 * q(6));
    from.add(new Vector3(across * t, rise * t - 0.5 * GRAVITY * t * t, (0.1 + 0.8 * q(4)) * t));
    return [from, t < life && from.y > LEVEL && (!rock || wet(rock.at.x + a * rock.wide * 0.9) > 0.5) ? Math.min(1, 2.2 * (1 - t / life)) : 0];
  };
  const leaps = new LooseGlyphs({ count: sparks, period: LEAP, steps: leapSteps, size: [0.65, 1.2], glow: 1, plate: 0, full: 90, glyphs: `*+*+.*`, colors: ['#ffffff'], paths: table(sparks, leapSteps, spark), own: own(sparse(sparks, 1).map(([i]) => [i, wild(i * 1.9), 1])) });
  object.add(body, lip, threads, crest, burst, fog, leaps);

  const within = (outline: readonly Point[], x: number, z: number) => {
    let inside = false;
    outline.forEach(([ax, az], i) => {
      const [bx, bz] = outline[(i + 1) % outline.length]!;
      if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) inside = !inside;
    });
    return inside;
  };
  return {
    object, height, half, place, water: { lip, threads, leaps, body, crest, burst, fog },
    level: (x, z) => levels.reduce((high, l) => (l.height > high && within(l.outline, x, z) ? l.height : high), 0),
    foam(x, z) {
      const dx = x - fx, dz = z - fz, u = dx * side.x + dz * side.z, out = dx * ahead.x + dz * ahead.z, far = Math.hypot(Math.max(0, Math.abs(u) - half * 0.9), out - 0.36);
      return 0.8 * Math.max(0, 1 - far / 2.6) ** 1.6;
    },
  };
}
