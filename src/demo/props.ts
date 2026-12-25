/** Chão com água do demo, montado com geometria simples: sem modelo nem licença de terceiros. */
import { CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, Path, Shape, ShapeGeometry, Vector2, Vector3 } from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import type { AsciiMaterialDef } from '../engine';
import type { Waterway } from '../models/river';

/** Materiais do chão. Nenhum tem contorno: a mudança de cor e de glifo já separa um do outro. */
export const GROUND_MATERIALS: Record<string, AsciiMaterialDef> = {
  grama: { glyphs: ` .,'\`:;"^vwyYV*`, color: '#596b4f', ink: [0.12, 0.8], gamma: 2, variety: 0.8, contour: 0, pattern: { kind: 'tufts', size: [0.34, 0.24], strength: 0.95, relief: 0.3, grain: 0.85, tint: '#7f8764' } },
  // De `;` para `x` a densidade dobra, e o ASCII quase não tem nada no meio que não seja letra. O sorteio
  // largo (`variety` acima de 1) faz a passagem aos poucos: mais luz, mais `+` e `x` espalhados, sem fileiras.
  terra: { glyphs: ` .,'\`:;+ox`, color: '#8e7966', ink: [0.16, 0.94], gamma: 3.2, variety: 4, contour: 0, pattern: { kind: 'tufts', size: [0.62, 0.4], strength: 0.72, relief: 0.35, grain: 1, tint: '#725f51' } },
  laje: { glyphs: ' .,:;=+oxs0#%8', color: '#8c8d90', ink: [0.2, 0.9], gamma: 1.35, variety: 1, contour: 0, pattern: { kind: 'cells', size: [0.44, 0.36], strength: 1, relief: 0.6, grain: 0.35, tint: '#9f9a90' } },
  margem: { glyphs: ' .:;i=+xo', color: '#6d6559', ink: [0.2, 0.75], variety: 0.8, contour: 1, pattern: { kind: 'cells', size: [0.24, 0.16], strength: 0.8 } },
  // O fundo fica escuro e azul; o verde-água é só do que se move.
  agua: { glyphs: ' .:~=+*#%', color: '#2b6f9c', ink: [0.2, 1], gamma: 1.3, variety: 0, contour: 0.9, water: { waves: 1, shine: 70, current: '#2f9384', speed: 0.9 } },
};

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });

const noise = new ImprovedNoise();
/** Faixa de largura variável ao longo de pontos do chão, com a beirada irregular. */
function trail(points: readonly (readonly [number, number, number])[], seed: number): Vector2[] {
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z))), STEPS = points.length * 14;
  const left: Vector2[] = [], right: Vector2[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS, p = curve.getPoint(t), d = curve.getTangent(t), k = t * (points.length - 1), j = Math.min(points.length - 2, Math.floor(k));
    const half = points[j]![2] + (points[j + 1]![2] - points[j]![2]) * (k - j);
    const edge = (side: number) => half * (1 + 0.5 * noise.noise(p.x * 1.7 + seed, side * 9, p.z * 1.7) + 0.32 * noise.noise(p.x * 5.1, side * 9 + seed, p.z * 5.1));
    left.push(new Vector2(p.x - d.z * edge(1), p.z + d.x * edge(1)));
    right.push(new Vector2(p.x + d.z * edge(-1), p.z - d.x * edge(-1)));
  }
  return [...left, ...right.reverse()];
}

export interface Trail { material: string; seed: number; points: readonly (readonly [x: number, z: number, half: number])[] }

/** Chão com a água cavada e caminhos por cima da grama. As malhas usam `GROUND_MATERIALS`. */
export function groundWithWater(way: Waterway, trails: readonly Trail[] = []): Group {
  const group = new Group();
  // ShapeGeometry fica em XY; girada, y vira -z.
  const flat = (shape: Shape, y: number, material: string) => {
    const mesh = new Mesh(new ShapeGeometry(shape).rotateX(-Math.PI / 2), plain(material));
    mesh.position.y = y;
    group.add(mesh);
  };
  const opening = way.rim.map((p) => new Vector2(p.x, -p.y));
  const land = new Shape([new Vector2(-200, -200), new Vector2(200, -200), new Vector2(200, 200), new Vector2(-200, 200)]);
  land.holes.push(new Path(opening));
  flat(land, 0, 'grama');
  // Um fio acima da grama. Com alguns milímetros a mais, o chão comeria a sola do pé.
  trails.forEach((t, i) => flat(new Shape(trail(t.points, t.seed).map((p) => new Vector2(p.x, -p.y))), 0.0004 * (i + 1), t.material));
  return group.add(way.water, way.bank);
}
