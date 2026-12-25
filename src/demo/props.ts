/** Lago e lamparinas do demo, montados com geometria simples: sem modelo nem licença de terceiros. */
import {
  BufferAttribute, BufferGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, Path,
  PointLight, Shape, ShapeGeometry, Vector2,
} from 'three';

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

export interface Lamp { object: Group; set(on: boolean): void }

/** Poste com uma lâmpada em cima. Materiais `poste`, `vidro-apagado` e o nome dado para o vidro aceso. */
export function lamp(height: number, glass: string, color: string, intensity: number, distance: number): Lamp {
  const object = new Group();
  const pole = new Mesh(new CylinderGeometry(0.035, 0.05, height, 8), plain('poste'));
  pole.position.y = height / 2;
  const cap = new Mesh(new CylinderGeometry(0.03, 0.17, 0.1, 8), plain('poste'));
  cap.position.y = height + 0.27;
  const lit = new Mesh(new IcosahedronGeometry(0.12, 2), plain(glass)), dark = new Mesh(lit.geometry, plain('vidro-apagado'));
  lit.position.y = dark.position.y = height + 0.11;
  const light = new PointLight(color, intensity, distance, 1.4);
  light.position.set(0, height + 0.11, 0);
  object.add(pole, cap, lit, dark, light);
  return { object, set(on) { lit.visible = light.visible = on; dark.visible = !on; } };
}
