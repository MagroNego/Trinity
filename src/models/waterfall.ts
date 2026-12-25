/** Paredão de pedra com uma queda d'água, por código. A água cai de frente para `turn` e bate no poço embaixo. */
import { BufferAttribute, BufferGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { boulder } from './nature';
import { type Bed, LEVEL, sampleBed } from './river';

export const WATERFALL_MATERIALS: Record<string, AsciiMaterialDef> = {
  rocha: { glyphs: '8@%&#0S$B9653ZXox=+:;', color: '#8b8c8e', ink: [0.2, 0.86], variety: 1, contour: 1, crease: 0.55, pattern: { kind: 'cells', size: [0.52, 0.4], strength: 0.85, relief: 0.8, grain: 0.7, tint: '#74766c' } },
  cascata: { glyphs: 'MWN#%8&H$I!i;:', color: '#f4fbfb', ink: [0.4, 1], gamma: 0.9, variety: 0.35, contour: 0, crease: 0, water: { current: '#5fd9c0', speed: 1, fall: true } },
  // Com brilho próprio: branca também perto do fogo.
  espuma: { glyphs: '@8O0o*', color: '#a9b8ba', core: '#f4fbfb', ink: [0.55, 1], variety: 0.4, contour: 0, crease: 0, hold: 0.2, glow: 0.7 },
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
  /** Gotas que saltam do poço. Uma vez por quadro. */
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
    [-half - 0.32, 0.1, 0.75, 0.42], [half + 0.34, 0.08, 0.7, 0.46], [-half - 0.62, 0.02, 1.25, 0.26], [half + 0.7, 0.02, 1.15, 0.3], [0.3, 0.1, 0.42, 0.34],
    [-half - 0.16, height + 0.04, 0.06, 0.24], [half + 0.18, height + 0.05, 0.04, 0.27], [-half - 0.2, height, -0.75, 0.2], [half + 0.1, height, -1.0, 0.22],
  ] as const;
  object.add(new Mesh(mergeGeometries([face(edge, height), ...stones.map(([u, y, out, s], i) => boulder(place(u, y, out), new Vector3(s * 1.1, s, s), 40 + i * 7))]), plain('rocha')));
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
      flow.push(u * wide, along, 1, Math.max(0, (k - 0.72) / 0.28) ** 1.5);
      if (r && c) { const a = r * (ACROSS + 1) + c, b = a - ACROSS - 1; index.push(b - 1, a - 1, b, b, a - 1, a); }
    }
  }
  const curtain = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setIndex(index);
  curtain.setAttribute('flow', new BufferAttribute(new Float32Array(flow), 4));
  curtain.computeVertexNormals();
  object.add(new Mesh(curtain, plain('cascata')));

  const DROPS = 90, drops = new InstancedMesh(new IcosahedronGeometry(1, 1).deleteAttribute('uv'), plain('espuma'), DROPS), m = new Matrix4();
  drops.frustumCulled = false;
  object.add(drops);
  const splash = (time: number) => {
    for (let i = 0; i < DROPS; i++) {
      const life = 0.55 + 0.45 * wild(i + 0.3), clock = time / life + wild(i * 1.7), n = Math.floor(clock), t = (clock - n) * life, r = (k: number) => wild(i * 3.1 + n * 17.7 + k * 5.3);
      const p = place((r(1) * 2 - 1) * half * 1.05 + (r(2) - 0.5) * 0.8 * t, LEVEL + (1.3 + 1.3 * r(3)) * t - 2.6 * t * t, 0.4 + r(4) * 0.2 + (0.2 + 0.9 * r(5)) * t);
      const size = (0.03 + 0.022 * r(6)) * Math.min(1, (1 - t / life) * 3);
      m.makeScale(size, size, size).setPosition(p);
      drops.setMatrixAt(i, m);
    }
    drops.instanceMatrix.needsUpdate = true;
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
