/** Peças retas para montar construções e objetos por código. */
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';

/** Junta faces planas por material. Cada face tem a sua normal, então as quinas viram dobras limpas. */
export class Kit {
  private readonly faces = new Map<string, { position: number[]; normal: number[] }>();

  /** Polígono convexo, visto de fora no sentido anti-horário. */
  face(material: string, points: readonly Vector3[]): void {
    let f = this.faces.get(material);
    if (!f) this.faces.set(material, (f = { position: [], normal: [] }));
    const n = points[1]!.clone().sub(points[0]!).cross(points[2]!.clone().sub(points[0]!)).normalize();
    for (let i = 1; i + 1 < points.length; i++) for (const p of [points[0]!, points[i]!, points[i + 1]!]) {
      f.position.push(p.x, p.y, p.z);
      f.normal.push(n.x, n.y, n.z);
    }
  }

  /** Sólido entre dois polígonos de mesmos lados: `from` e `to`, este no sentido anti-horário visto de fora. */
  prism(material: string, from: readonly Vector3[], to: readonly Vector3[]): void {
    this.face(material, to);
    this.face(material, [...from].reverse());
    from.forEach((a, i) => {
      const j = (i + 1) % from.length;
      this.face(material, [a, from[j]!, to[j]!, to[i]!]);
    });
  }

  box(material: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const at = (z: number) => [new Vector3(x0, y0, z), new Vector3(x1, y0, z), new Vector3(x1, y1, z), new Vector3(x0, y1, z)];
    this.prism(material, at(z0), at(z1));
  }

  /** Tronco de pirâmide de base quadrada, com meia-largura `low` embaixo e `high` em cima. */
  taper(material: string, x: number, z: number, y0: number, low: number, y1: number, high: number): void {
    const at = (y: number, r: number) => [new Vector3(x - r, y, z + r), new Vector3(x + r, y, z + r), new Vector3(x + r, y, z - r), new Vector3(x - r, y, z - r)];
    this.prism(material, at(y0, low), at(y1, high));
  }

  /** Viga de seção `wide` x `deep` entre dois pontos do plano `z`, saliente dele em `deep`. */
  beam(material: string, ax: number, ay: number, bx: number, by: number, z: number, wide = 0.15, deep = 0.06): void {
    const l = Math.hypot(bx - ax, by - ay), px = (-(by - ay) / l) * wide / 2, py = ((bx - ax) / l) * wide / 2;
    const at = (w: number) => [new Vector3(ax - px, ay - py, w), new Vector3(bx - px, by - py, w), new Vector3(bx + px, by + py, w), new Vector3(ax + px, ay + py, w)];
    this.prism(material, at(z), at(z + deep));
  }

  /** Gira em volta do eixo y e desloca tudo que `draw` desenhar. */
  within(turn: number, x: number, z: number, draw: (k: Kit) => void): void {
    const part = new Kit(), c = Math.cos(turn), s = Math.sin(turn);
    draw(part);
    for (const [material, f] of part.faces) {
      let mine = this.faces.get(material);
      if (!mine) this.faces.set(material, (mine = { position: [], normal: [] }));
      for (let i = 0; i < f.position.length; i += 3) {
        const [px, py, pz] = f.position.slice(i, i + 3) as [number, number, number], [nx, ny, nz] = f.normal.slice(i, i + 3) as [number, number, number];
        mine.position.push(px * c + pz * s + x, py, -px * s + pz * c + z);
        mine.normal.push(nx * c + nz * s, ny, -nx * s + nz * c);
      }
    }
  }

  build(): Mesh[] {
    return [...this.faces].map(([name, f]) => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(f.position), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(f.normal), 3));
      return new Mesh(g, Object.assign(new MeshBasicMaterial(), { name }));
    });
  }
}
