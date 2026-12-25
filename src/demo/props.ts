/** Chão com lago do demo, montado com geometria simples: sem modelo nem licença de terceiros. */
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, Path, Shape, ShapeGeometry, Vector2 } from 'three';

const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });

/** Contorno fechado e irregular, em volta de (0, 0). */
function outline(radiusX: number, radiusZ: number, points = 64): Vector2[] {
  return Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2, r = 1 + 0.09 * Math.sin(a * 3 + 0.6) + 0.05 * Math.sin(a * 5 + 2);
    return new Vector2(Math.cos(a) * radiusX * r, Math.sin(a) * radiusZ * r);
  });
}

const LEVEL = -0.1, BOTTOM = -0.34, BANK = 0.2;

/** Chão com um lago cavado. As malhas têm materiais `chao`, `margem` e `agua`. */
export function groundWithPond(x: number, z: number, radiusX: number, radiusZ: number): Group {
  const rim = outline(radiusX, radiusZ), foot = rim.map((p) => p.clone().multiplyScalar(1 - BANK / p.length()));
  const group = new Group();
  // ShapeGeometry fica em XY; girada, y vira -z.
  const flat = (shape: Shape, y: number, material: string) => {
    const mesh = new Mesh(new ShapeGeometry(shape).rotateX(-Math.PI / 2), plain(material));
    mesh.position.y = y;
    group.add(mesh);
  };
  const place = (points: Vector2[]) => points.map((p) => new Vector2(x + p.x, -(z + p.y)));
  const land = new Shape([new Vector2(-200, -200), new Vector2(200, -200), new Vector2(200, 200), new Vector2(-200, 200)]);
  land.holes.push(new Path(place(rim)));
  flat(land, 0, 'chao');
  flat(new Shape(place(rim)), LEVEL, 'agua');

  const position: number[] = [];
  rim.forEach((a, i) => {
    const j = (i + 1) % rim.length, b = rim[j]!, c = foot[i]!, d = foot[j]!;
    for (const [p, y] of [[a, 0], [b, 0], [c, BOTTOM], [b, 0], [d, BOTTOM], [c, BOTTOM]] as const) position.push(x + p.x, y, z + p.y);
  });
  const bank = new BufferGeometry();
  bank.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  bank.computeVertexNormals();
  group.add(new Mesh(bank, plain('margem')));
  return group;
}
