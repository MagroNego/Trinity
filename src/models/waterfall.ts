/** Paredão de pedra com uma queda d'água, por código. A água cai de frente para `turn` e bate no poço embaixo. */
import { BufferAttribute, BufferGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { boulder } from './nature';
import { type Bed, LEVEL, sampleBed } from './river';

export const WATERFALL_MATERIALS: Record<string, AsciiMaterialDef> = {
  rocha: { glyphs: '8@%&#0S$B9653ZXox=+:;', color: '#8b8c8e', ink: [0.2, 0.86], variety: 1, contour: 1, crease: 0.55, pattern: { kind: 'cells', size: [0.52, 0.4], strength: 0.85, relief: 0.8, grain: 0.7, tint: '#74766c' } },
  // As pedras em que a água bate: escuras e quentes, para o branco e o verde-água saltarem delas.
  'rocha-molhada': { glyphs: '#%&8XZ3x=+:', color: '#94785f', ink: [0.22, 0.85], variety: 0.5, contour: 1, crease: 0.5 },
  cascata: { glyphs: 'MWN#%8&H$I!il;:.', color: '#f4fbfb', ink: [0.12, 1], gamma: 0.9, variety: 0.5, contour: 0, crease: 0, water: { current: '#5fd9c0', speed: 1, fall: true } },
  // Com brilho próprio: brancas também perto do fogo. Um repertório para cada tamanho de gota.
  'gota-cheia': { glyphs: '@8&%#WB$', color: '#a9b8ba', core: '#f4fbfb', ink: [0.6, 1], variety: 0.8, contour: 0, crease: 0, hold: 0.2, glow: 0.7 },
  'gota-fina': { glyphs: '$S0sei!I7?z', color: '#a9b8ba', core: '#f4fbfb', ink: [0.5, 1], variety: 0.8, contour: 0, crease: 0, hold: 0.2, glow: 0.7 },
  'gota-verde': { glyphs: '&%$*+x', color: '#3f9f8d', core: '#6fe6cb', ink: [0.5, 1], variety: 0.8, contour: 0, crease: 0, hold: 0.2, glow: 0.6 },
  espuma: { glyphs: '*x+o%ezs&c~"', color: '#a9b8ba', core: '#f4fbfb', ink: [0.4, 1], variety: 1, contour: 0, crease: 0, hold: 0.2, glow: 0.7 },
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
  const LEVELS = [-0.05, 0.3, 0.64, 1], grid = LEVELS.map((level, r) => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.y - a.y);
    // Embaixo ela avança; em cima fica exatamente na beira do platô.
    const out = r === 3 ? 0 : 0.34 * (1 - level) + 0.26 * (wild(i * 3.7 + r * 11.3) - 0.35), slip = r === 3 ? 0 : 0.2 * (wild(i * 5.1 + r * 7.9) - 0.5);
    return new Vector3(p.x - ((b.y - a.y) / l) * out + ((b.x - a.x) / l) * slip, height * (level + (r === 1 || r === 2 ? 0.14 * (wild(i * 9.2 + r) - 0.5) : 0)), p.y + ((b.x - a.x) / l) * out + ((b.y - a.y) / l) * slip);
  }));
  const position: number[] = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i + 1 < line.length; i++) {
    const a = grid[r]![i]!, b = grid[r]![i + 1]!, c = grid[r + 1]![i]!, d = grid[r + 1]![i + 1]!;
    for (const p of wild(i * 2.3 + r * 4.1) > 0.5 ? [a, b, d, a, d, c] : [a, b, c, b, d, c]) position.push(p.x, p.y, p.z);
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.computeVertexNormals();
  return g;
}

/** Pedras que saem do paredão no meio da queda, em degraus alternados. `u` e `y` são frações da largura e da altura. */
const LEDGES = [
  { u: -0.5, y: 0.66, out: 0.2, wide: 0.27, tall: 0.13 }, { u: 0.5, y: 0.45, out: 0.28, wide: 0.31, tall: 0.15 }, { u: -0.4, y: 0.2, out: 0.36, wide: 0.29, tall: 0.15 },
  { u: 0.35, y: 0, out: 0.62, wide: 0.24, tall: 0.15 },
] as const;
/** Gotas de cada material ao mesmo tempo, e respingos de cada gota. */
const DROPS = { 'gota-cheia': 96, 'gota-fina': 84, 'gota-verde': 46 }, SPLINTERS = 6;
/** Queda mais lenta que a real (9,8), para dar tempo de seguir cada glifo. O caminho é guardado a cada `STEP`;
 * a gota volta à beira a cada `PERIOD`, e o fim dele, `TAIL`, é o tempo dos últimos respingos. */
const GRAVITY = 5.2, STEP = 1 / 60, PERIOD = 3, TAIL = 0.95;

interface Rock { at: Vector3; wide: number; tall: number }
interface Path { points: Vector3[]; hits: { time: number; at: Vector3 }[]; span: number }

/** O caminho de uma gota, em (largura, altura, frente), até entrar no poço. */
function drop(rocks: readonly Rock[], u: number, top: number, r: (k: number) => number): Path {
  const at = new Vector3(u, top, 0.02 + 0.06 * r(3)), v = new Vector3(0, -0.35 * r(4), 0.36 + 0.12 * r(5)), n = new Vector3(), points = [at.clone()], hits: Path['hits'] = [];
  for (let i = 1; i < (PERIOD - TAIL) / STEP; i++) {
    v.y -= GRAVITY * STEP;
    if (hits.length === 0) v.z *= 0.985;
    at.addScaledVector(v, STEP);
    for (const rock of rocks) {
      n.copy(at).sub(rock.at).divide(new Vector3(rock.wide, rock.tall, rock.wide));
      if (n.lengthSq() >= 1) continue;
      at.copy(n.normalize()).multiply(new Vector3(rock.wide, rock.tall, rock.wide)).add(rock.at);
      n.divide(new Vector3(rock.wide, rock.tall, rock.wide)).normalize();
      const into = v.dot(n);
      if (into >= 0) continue;
      hits.push({ time: i * STEP, at: at.clone() });
      // Perde quase toda a força da batida, e salta um pouco para o lado e para a frente.
      v.addScaledVector(n, -1.38 * into).multiplyScalar(0.72);
      v.x += (r(6 + hits.length) - 0.5) * 0.9;
      v.z += 0.25 * r(9 + hits.length);
      // Sem isto, uma batida de raspão jogaria a gota para fora do poço ou para dentro do paredão.
      v.x = Math.min(0.7, Math.max(-0.7, v.x));
      v.z = Math.min(0.75, Math.max(0.25, v.z));
    }
    points.push(at.clone());
    if (at.y < LEVEL) { hits.push({ time: i * STEP, at: at.clone().setY(LEVEL + 0.02) }); break; }
  }
  if (!hits.length) hits.push({ time: Infinity, at });
  return { points, hits, span: (points.length - 1) * STEP };
}

export interface WaterfallOptions {
  /** Onde a água passa da beira, no chão (x, z), e para onde ela cai, em radianos: 0 é +z. */
  at: Point;
  turn: number;
  height?: number;
  width?: number;
  /** Beira do platô, à esquerda e à direita da queda, da mais longe para a mais perto e o contrário. */
  left: readonly Point[];
  right: readonly Point[];
  /** Leito em cima do platô, até a queda. */
  bed: Bed;
}
export interface Waterfall {
  object: Group;
  /** Gotas que caem, batem nas pedras e espirram. Uma vez por quadro. */
  splash(time: number): void;
  /** O ponto está em cima do platô? */
  above(x: number, z: number): boolean;
  /** Espuma no poço, de 0 a 1. */
  foam(x: number, z: number): number;
  height: number;
}

export function waterfall({ at: [fx, fz], turn, height = 2.5, width = 1.5, left, right, bed }: WaterfallOptions): Waterfall {
  const ahead = new Vector3(Math.sin(turn), 0, Math.cos(turn)), side = new Vector3(ahead.z, 0, -ahead.x), object = new Group(), half = width / 2;
  /** `u` para a direita de quem olha, `out` para a frente. */
  const place = (u: number, y: number, out: number) => new Vector3(fx, y, fz).addScaledVector(side, u).addScaledVector(ahead, out);
  const flat = (p: Vector3): Point => [p.x, p.z];
  // Dois contrafortes avançam ao lado da água, que cai de um recuo entre eles.
  const edge: Point[] = [...left, flat(place(-half - 0.3, 0, 0.42)), flat(place(-half + 0.02, 0, -0.02)), flat(place(half - 0.02, 0, -0.02)), flat(place(half + 0.3, 0, 0.42)), ...right];
  const outline = [...edge, [edge.at(-1)![0], -90], [edge[0]![0], -90]] as Point[];
  const top = new Mesh(new ShapeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, -z)))).rotateX(-Math.PI / 2), plain('grama'));
  top.position.y = height;
  object.add(top);

  const stones = [
    // Pedras no pé da queda, no meio da água e na beira de cima.
    [-half - 0.32, 0.1, 0.75, 0.42], [half + 0.34, 0.08, 0.7, 0.46], [-half - 0.62, 0.02, 1.25, 0.26], [half + 0.7, 0.02, 1.15, 0.3],
    [-half - 0.16, height + 0.04, 0.06, 0.24], [half + 0.18, height + 0.05, 0.04, 0.27], [-half - 0.2, height, -0.75, 0.2], [half + 0.1, height, -1.0, 0.22],
  ] as const;
  object.add(new Mesh(mergeGeometries([face(edge, height), ...stones.map(([u, y, out, s], i) => boulder(place(u, y, out), new Vector3(s * 1.1, s, s), 40 + i * 7))]), plain('rocha')));
  object.add(new Mesh(mergeGeometries(LEDGES.map((l, i) => boulder(place(l.u * half, l.y * height, l.out), new Vector3(l.wide, l.tall, l.wide), 90 + i * 11))), plain('rocha-molhada')));
  object.add(new Mesh(ribbon([...bed, [...flat(place(0, 0, -0.3)), half * 0.94, 1.1]], height + 0.012), plain('agua')));

  // Cortina: sai deitada da beira e cai em curva. `along` cresce com o tempo de queda, então os fios esticam.
  const ACROSS = 16, DOWN = 34, position: number[] = [], flow: number[] = [], index: number[] = [];
  let along = 0;
  const last = new Vector3();
  for (let r = 0; r <= DOWN; r++) {
    const k = Math.max(0, (r - 4) / (DOWN - 4)), out = r < 4 ? -0.34 + 0.085 * r : 0.36 * Math.sqrt(k), y = height + 0.03 - (height + 0.03 - LEVEL + 0.04) * k, middle = place(0, y, out);
    if (r) along += middle.distanceTo(last) / (1.1 + 1.9 * Math.sqrt(k));
    last.copy(middle);
    for (let c = 0; c <= ACROSS; c++) {
      const u = (c / ACROSS) * 2 - 1, wide = half * (0.95 + 0.1 * k + 0.05 * Math.sin(y * 5 + u * 3)), p = place(u * wide, y, out + 0.05 * Math.sin(u * 7 + 1) * k);
      position.push(p.x, p.y, p.z);
      // Em cima de cada pedra a água estoura; embaixo dela, falta.
      let strength = 1, foam = Math.max(0, (k - 0.8) / 0.2) ** 1.5;
      for (const l of LEDGES) {
        const du = Math.abs(u * wide - l.u * half) / l.wide, dy = y - l.y * height;
        if (du < 1.1 && dy < 0) strength = Math.min(strength, Math.min(1, -dy / 0.75 + Math.max(0, du - 0.55) * 1.6));
        if (du < 1.1 && dy >= 0) foam = Math.max(foam, 0.7 - Math.abs(dy - l.tall) / 0.16 - Math.max(0, du - 0.6));
      }
      flow.push(u * wide, along, strength, foam);
      if (r && c) { const a = r * (ACROSS + 1) + c, b = a - ACROSS - 1; index.push(b - 1, a - 1, b, b, a - 1, a); }
    }
  }
  const curtain = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setIndex(index);
  curtain.setAttribute('flow', new BufferAttribute(new Float32Array(flow), 4));
  curtain.computeVertexNormals();
  object.add(new Mesh(curtain, plain('cascata')));

  // Gotas: cada uma desce da beira, bate no que encontrar, quica e solta respingos. O caminho é calculado inteiro
  // quando ela nasce e depois só lido pela hora: a mesma hora dá sempre a mesma imagem.
  const rocks: Rock[] = LEDGES.map((l) => ({ at: new Vector3(l.u * half, l.y * height, l.out), wide: l.wide * 0.95, tall: l.tall * 0.95 }));
  const swarm = (name: string, count: number) => {
    const mesh = new InstancedMesh(new IcosahedronGeometry(1, 0).deleteAttribute('uv'), plain(name), count);
    mesh.frustumCulled = false;
    object.add(mesh);
    return mesh;
  };
  const groups = Object.entries(DROPS).map(([name, count]) => swarm(name, count)), falling = groups.flatMap((mesh) => Array.from({ length: mesh.count }, (_, slot) => ({ mesh, slot }))), spray = swarm('espuma', falling.length * SPLINTERS);
  const paths: { cycle: number; path: Path }[] = falling.map(() => ({ cycle: NaN, path: { points: [], hits: [], span: 1 } }));
  const m = new Matrix4(), p = new Vector3(), put = (mesh: InstancedMesh, slot: number, at: Vector3, w: number, h: number) => {
    mesh.setMatrixAt(slot, w <= 0 ? m.makeScale(0, 0, 0) : m.makeScale(w, h, w).setPosition(place(at.x, at.y, at.z)));
  };
  const splash = (time: number) => {
    falling.forEach(({ mesh, slot }, i) => {
      const clock = time / PERIOD + wild(i * 1.7), cycle = Math.floor(clock), t = (clock - cycle) * PERIOD, own = paths[i]!, r = (k: number) => wild(i * 3.1 + cycle * 17.7 + k * 5.3);
      if (own.cycle !== cycle) { own.cycle = cycle; own.path = drop(rocks, (r(1) * 2 - 1) * half * 0.96, height + 0.03, r); }
      const { points, hits, span } = own.path, f = Math.min(t / STEP, points.length - 1.001), k = Math.max(0, Math.floor(f)), size = (0.026 + 0.02 * r(2)) * (t < span ? 1 : 0);
      p.lerpVectors(points[k]!, points[k + 1]!, f - k);
      const speed = points[k]!.distanceTo(points[k + 1]!) / STEP;
      put(mesh, slot, p, size, size * (1.2 + 0.45 * speed));
      for (let j = 0; j < SPLINTERS; j++) {
        // Metade dos respingos sai da primeira batida, metade da última.
        const end = j % 2 === 1 || hits.length === 1, hit = hits[end ? hits.length - 1 : 0]!, q = (n: number) => r(20 + j * 7 + n), life = (end ? 0.55 : 0.4) + 0.4 * q(1), s = t - hit.time, alive = s >= 0 && s < life;
        p.copy(hit.at).add(new Vector3((q(2) * 2 - 1) * 1.25 * s, ((end ? 1.3 : 0.8) + 1.5 * q(3)) * s - 0.5 * GRAVITY * s * s, (end ? 0.3 + 1.1 * q(4) : 0.15 + 0.9 * q(4)) * s)); // para o lado, para cima e para a frente
        put(spray, i * SPLINTERS + j, p, alive ? (0.022 + 0.018 * q(5)) * Math.min(1, (1 - s / life) * 3) : 0, (0.03 + 0.02 * q(5)) * Math.min(1, (1 - s / life) * 3));
      }
    });
    for (const g of [...groups, spray]) g.instanceMatrix.needsUpdate = true;
  };
  splash(0);

  return {
    object, splash, height,
    above(x, z) {
      let inside = false;
      outline.forEach(([ax, az], i) => {
        const [bx, bz] = outline[(i + 1) % outline.length]!;
        if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) inside = !inside;
      });
      return inside;
    },
    foam(x, z) {
      const dx = x - fx, dz = z - fz, u = dx * side.x + dz * side.z, out = dx * ahead.x + dz * ahead.z, far = Math.hypot(Math.max(0, Math.abs(u) - half * 0.9), out - 0.36);
      return Math.max(0, 1 - far / 1.35) ** 1.2;
    },
  };
}
