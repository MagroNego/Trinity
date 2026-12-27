/** O fio de luz: marcas acesas no chão que levam ao próximo ponto do mapa, e um facho em cima dele. Ficam no mundo, por baixo de quem pisa. */
import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, type Object3D, OctahedronGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiEngine } from '../engine';
import type { Trip } from '../world/route';

/** Quantas marcas, de quantos em quantos nós do caminho, e a partir de qual: em cima dele não há marca. */
const COUNT = 11, EVERY = 1, FROM = 2;
const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });

export class Guide {
  private readonly marks: Mesh[];
  private readonly beam: Group;
  private seen = 0;
  constructor(private readonly engine: AsciiEngine) {
    // Uma ponta de seta deitada: larga atrás, fina na frente.
    const shape = new ConeGeometry(0.2, 0.62, 4).rotateY(Math.PI / 4).scale(1, 1, 0.22).rotateX(Math.PI / 2).toNonIndexed();
    shape.deleteAttribute('uv');
    const add = <T extends Object3D>(o: T): T => { o.visible = false; return engine.add(o, { layer: 'detail', material: (_m, source) => source.name, castShadow: false }); };
    this.marks = Array.from({ length: COUNT }, () => add(new Mesh(shape, plain('passagem-luz'))));
    const parts = [new CylinderGeometry(0.035, 0.06, 3.4, 6).translate(0, 1.9, 0), new OctahedronGeometry(0.24, 0).scale(1, 1.5, 1).translate(0, 3.9, 0)].map((g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; });
    this.beam = add(new Group().add(new Mesh(mergeGeometries(parts), plain('passagem-luz'))));
  }
  /** `trip` é o caminho sendo andado; sem ele, tudo se apaga. */
  update(dt: number, time: number, trip: Trip | null, floor: (x: number, z: number) => number = () => 0): void {
    this.seen = Math.min(1, Math.max(0, this.seen + (trip ? dt : -dt) / 0.4));
    if (!trip) { if (this.seen <= 0) { for (const m of this.marks) m.visible = false; this.beam.visible = false; } return; }
    const { path } = trip, end = path.at(-1)!;
    this.marks.forEach((m, k) => {
      const i = trip.step + FROM + k * EVERY, p = path[i], q = path[i + 1];
      m.visible = !!p && !!q;
      if (!p || !q) return;
      // Presas aos nós do caminho: quem anda é ele, e não as marcas. A luz corre por elas para a frente.
      m.position.set(p.x, floor(p.x, p.z) + 0.07, p.z);
      m.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), 0);
      const wave = 0.5 + 0.5 * Math.sin(i * 0.9 - time * 7), fade = (1 - k / COUNT) * this.seen;
      this.engine.look(m, { vanish: 1 - fade * (0.45 + 0.55 * wave), color: '#eaf2ff', flash: 0.3 * wave });
    });
    this.beam.visible = trip.left > 1.2 && trip.left < 40;
    if (!this.beam.visible) return;
    this.beam.position.set(end.x, floor(end.x, end.z), end.z);
    this.beam.rotation.y = time * 0.9;
    this.engine.look(this.beam, { vanish: 0.25 + 0.15 * Math.sin(time * 3), color: '#eaf2ff', flash: 0.1 });
  }
}
