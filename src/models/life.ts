/** O que faz a terra parecer habitada, ou abandonada há pouco: corvos, espantalho, feno, carroça, nicho de estrada e barco. */
import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import { Kit } from './kit';

export const LIFE_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Corvo é escuro, mas aqui o chão também é: um azul de asa ao luar o separa dele.
  corvo: { glyphs: 'vwyVW8', color: '#7d86b4', ink: [0.45, 1], variety: 0.2, contour: 0.8, crease: 0, fill: 0.35 },
};
const plain = (name: string) => Object.assign(new MeshBasicMaterial(), { name });
const bare = (g: BufferGeometry) => { const n = (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry; n.clearGroups(); return n; };
const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

interface Bird { object: Group; wings: readonly [Mesh, Mesh]; home: Vector3; turn: number; seed: number; way: number }
/** Até onde alguém chega antes de o bando levantar; quanto o voo dura; e de que distância ele volta a pousar, sem ninguém ver. */
const SCARE = 4.6, FLIGHT = 3.4, CALM = 34;
/** Um bando pousado em volta de um ponto. */
export class Crows {
  readonly object = new Group();
  private readonly birds: Bird[] = [];
  private up = -1;
  constructor(private readonly at: { x: number; z: number }, count: number, seed: number, perch = 0) {
    for (let i = 0; i < count; i++) {
      const g = new Group(), k = new Kit(), body = mergeGeometries([bare(new SphereGeometry(0.1, 8, 6).scale(0.8, 0.8, 1.7).translate(0, 0.13, 0)), bare(new SphereGeometry(0.066, 7, 5).translate(0, 0.23, 0.15))]);
      k.face('corvo', [v(-0.06, 0.12, -0.14), v(0.06, 0.12, -0.14), v(0.09, 0.1, -0.36), v(-0.09, 0.1, -0.36)]);
      const wing = (s: number) => { const q = new Kit(); q.face('corvo', [v(0, 0, 0.1), v(s * 0.34, 0, 0.03), v(s * 0.42, 0, -0.1), v(0, 0, -0.12)]); const m = q.build()[0]!; m.position.set(s * 0.05, 0.17, 0); return m; };
      const wings = [wing(-1), wing(1)] as const, a = wild(seed + i) * 6.28, r = 0.4 + 1.5 * wild(seed + i * 3 + 1);
      g.add(new Mesh(body, plain('corvo')), ...k.build(), ...wings);
      const home = v(at.x + Math.cos(a) * r, perch, at.z + Math.sin(a) * r);
      this.birds.push({ object: g, wings, home, turn: wild(seed + i * 5) * 6.28, seed: wild(seed + i * 7), way: 0 });
      this.object.add(g);
    }
    this.rest(0);
  }
  /** Pousados: ciscam, viram a cabeça, dão um pulinho. */
  private rest(time: number): void {
    for (const b of this.birds) {
      const t = time * (0.5 + 0.4 * b.seed) + b.seed * 20, peck = Math.max(0, Math.sin(t * 2.1)) ** 6, hop = Math.max(0, Math.sin(t * 0.7 + 2)) ** 24;
      b.object.position.copy(b.home).setY(b.home.y + 0.12 * hop);
      b.object.rotation.set(0.75 * peck, b.turn + 0.5 * Math.sin(Math.floor(t * 0.7) * 2.3), 0);
      b.wings[0].rotation.z = 1.25; b.wings[1].rotation.z = -1.25;
    }
  }
  /** Devolve verdadeiro no quadro em que o bando levanta voo. */
  update(time: number, dt: number, who: { x: number; z: number }): boolean {
    const away = Math.hypot(who.x - this.at.x, who.z - this.at.z);
    if (this.up < 0) {
      this.object.visible = away < CALM;
      if (!this.object.visible) return false;
      if (away > SCARE) { this.rest(time); return false; }
      this.up = 0;
      for (const b of this.birds) b.way = Math.atan2(b.home.x - who.x, b.home.z - who.z) + (b.seed - 0.5) * 1.3;
      return true;
    }
    this.up += dt;
    if (this.up > FLIGHT) { this.object.visible = false; if (away > CALM) this.up = -1; return false; }
    for (const b of this.birds) {
      const t = Math.max(0, this.up - b.seed * 0.35), far = 6.2 * t * (0.4 + 0.6 * Math.min(1, t)), flap = Math.sin(this.up * (17 + 4 * b.seed) + b.seed * 9);
      const way = b.way + 0.35 * Math.sin(t * 1.6 + b.seed * 6);
      b.object.position.set(b.home.x + Math.sin(way) * far, b.home.y + 2.6 * t ** 1.25 + 0.05 * flap, b.home.z + Math.cos(way) * far);
      b.object.rotation.set(t > 0 ? -0.35 : 0, way, 0.25 * Math.sin(t * 2 + b.seed * 5));
      const open = t > 0 ? 0.75 * flap : 1.25;
      b.wings[0].rotation.z = -open; b.wings[1].rotation.z = open;
    }
    return false;
  }
}

/** Espantalho: dois paus, um casaco velho e um chapéu. A frente é +z. */
export function scarecrow(): Group {
  const k = new Kit(), g = new Group();
  k.box('viga', -0.05, 0, -0.05, 0.05, 1.75, 0.05); k.box('viga', -0.8, 1.2, -0.04, 0.8, 1.29, 0.04);
  k.box('tapete', -0.27, 0.62, -0.11, 0.27, 1.36, 0.11); k.box('tapete', -0.62, 1.12, -0.09, -0.27, 1.36, 0.09); k.box('tapete', 0.27, 1.12, -0.09, 0.62, 1.36, 0.09);
  g.add(...k.build(), new Mesh(bare(new SphereGeometry(0.17, 9, 7).translate(0, 1.58, 0)), plain('linho')), new Mesh(mergeGeometries([bare(new CylinderGeometry(0.34, 0.36, 0.04, 12).translate(0, 1.7, 0)), bare(new CylinderGeometry(0.12, 0.19, 0.24, 10).translate(0, 1.83, 0))]), plain('movel')));
  return g;
}
/**
 * O espantalho do treino, mais inteiro que os do campo: palha saindo das mangas e da gola, remendo no peito, cara costurada. `lean` é o nó que balança: o pau fica fincado, e o corpo volta.
 */
export function trainer(): { root: Group; lean: Group } {
  const root = new Group(), lean = new Group(), k = new Kit(), post = new Kit(), tuft = (x: number, y: number, z: number, n: number, out: number, long: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28 + x * 3; return bare(new ConeGeometry(0.022, long * (0.8 + 0.4 * ((i * 5) % 7) / 7), 4).translate(0, long / 2, 0)).rotateZ(out * Math.cos(a)).rotateX(out * Math.sin(a)).translate(x, y, z); });
  post.box('viga', -0.055, 0, -0.055, 0.055, 0.7, 0.055);
  k.box('viga', -0.05, 0.6, -0.05, 0.05, 1.72, 0.05); k.box('viga', -0.86, 1.2, -0.04, 0.86, 1.29, 0.04);
  k.box('tapete', -0.28, 0.6, -0.12, 0.28, 1.38, 0.12); k.box('tapete', -0.64, 1.1, -0.1, -0.28, 1.38, 0.1); k.box('tapete', 0.28, 1.1, -0.1, 0.64, 1.38, 0.1);
  // O remendo, a corda da cintura e a marca de tanto apanhar.
  k.box('linho', -0.16, 0.98, 0.12, 0.05, 1.18, 0.135); k.box('linho', -0.3, 0.76, -0.135, 0.3, 0.81, 0.135);
  const straw = mergeGeometries([...tuft(-0.68, 1.24, 0, 9, 1.35, 0.26).map((g) => g.translate(0, 0, 0)), ...tuft(0.68, 1.24, 0, 9, 1.35, 0.26), ...tuft(0, 1.36, 0, 11, 1.2, 0.2), ...tuft(-0.14, 0.6, 0, 8, 2.7, 0.24), ...tuft(0.14, 0.6, 0, 8, 2.7, 0.24)])!;
  const face = mergeGeometries([bare(new BoxGeometry(0.045, 0.045, 0.02)).translate(-0.06, 1.61, 0.163), bare(new BoxGeometry(0.045, 0.045, 0.02)).translate(0.06, 1.61, 0.163), bare(new BoxGeometry(0.15, 0.014, 0.02)).translate(0, 1.53, 0.158), ...[-0.05, 0, 0.05].map((x) => bare(new BoxGeometry(0.012, 0.05, 0.02)).translate(x, 1.53, 0.16))])!;
  lean.add(...k.build(), new Mesh(straw, plain('trigo')), new Mesh(bare(new SphereGeometry(0.18, 12, 9).translate(0, 1.58, 0)), plain('linho')), new Mesh(face, plain('viga')), new Mesh(mergeGeometries([bare(new CylinderGeometry(0.36, 0.39, 0.04, 14).rotateZ(0.12).translate(0, 1.72, 0)), bare(new CylinderGeometry(0.1, 0.2, 0.28, 12).rotateZ(0.12).translate(-0.02, 1.87, 0))])!, plain('trigo')));
  root.add(...post.build(), lean);
  return { root, lean };
}
/** Meda de feno: um cone gordo em volta de uma vara. */
export function haystack(size = 1): Group {
  const g = new Group(), p = new CylinderGeometry(0.16 * size, 1.05 * size, 1.7 * size, 13, 5).translate(0, 0.85 * size, 0), at = p.getAttribute('position');
  for (let i = 0; i < at.count; i++) { const y = at.getY(i) / size, f = 1 + 0.32 * Math.sin(Math.min(1, y / 1.7) * Math.PI) + 0.06 * Math.sin(Math.atan2(at.getZ(i), at.getX(i)) * 5); at.setX(i, at.getX(i) * f); at.setZ(i, at.getZ(i) * f); }
  const straw = bare(p);
  straw.computeVertexNormals();
  const k = new Kit();
  k.box('viga', -0.04, 0, -0.04, 0.04, 2.05 * size, 0.04);
  g.add(new Mesh(straw, plain('trigo')), ...k.build());
  return g;
}
/** Carroça largada, com um eixo no chão. */
export function cart(): Group {
  const g = new Group(), bed = new Group(), k = new Kit(), wheel = (x: number, y: number, z: number, lie: boolean) => {
    const rim: BufferGeometry[] = [bare(new CylinderGeometry(0.44, 0.44, 0.08, 16, 1, true)), bare(new CylinderGeometry(0.36, 0.36, 0.08, 16, 1, true)), bare(new CylinderGeometry(0.08, 0.08, 0.14, 8))];
    for (let i = 0; i < 6; i++) rim.push(bare(new CylinderGeometry(0.025, 0.025, 0.8, 5).rotateX(Math.PI / 2).rotateY((i * Math.PI) / 6)));
    const m = new Mesh(mergeGeometries(rim), plain('viga'));
    m.position.set(x, y, z);
    if (!lie) m.rotation.x = Math.PI / 2;
    return m;
  };
  k.box('tabua', -0.95, 0.5, -0.5, 0.95, 0.58, 0.5);
  for (const z of [-0.5, 0.46]) k.box('tabua', -0.95, 0.58, z, 0.95, 0.86, z + 0.04);
  for (const x of [-0.95, 0.91]) k.box('tabua', x, 0.58, -0.5, x + 0.04, 0.8, 0.5);
  for (const z of [-0.36, 0.3]) k.box('viga', 0.95, 0.5, z, 2.1, 0.57, z + 0.06);
  bed.add(...k.build(), wheel(-0.35, 0.44, -0.6, false));
  bed.rotation.x = 0.24;
  g.add(bed, wheel(0.5, 0.06, 1.35, true));
  return g;
}
/** Nicho de estrada: uma pedra com telhadinho, onde se deixa uma vela. */
export function shrine(): Group {
  const k = new Kit();
  k.box('muro-claro', -0.3, 0, -0.24, 0.3, 0.9, 0.24); k.box('escuro', -0.19, 0.42, 0.2, 0.19, 0.8, 0.245);
  k.box('alvenaria', -0.4, 0, -0.32, 0.4, 0.16, 0.34); k.taper('telha', 0, 0, 0.9, 0.44, 1.26, 0.06);
  return new Group().add(...k.build());
}
/** Barco virado na margem. */
export function boat(): Group {
  const g = new Group(), k = new Kit(), N = 9, L = 1.5, side = (f: number) => 0.52 * Math.sqrt(Math.max(0, 1 - (f * 2 - 1) ** 2)) ** 0.8, x = (f: number) => (f * 2 - 1) * L;
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const a = i / N, b = (i + 1) / N, p = [v(x(a), 0.02, s * side(a)), v(x(b), 0.02, s * side(b)), v(x(b), 0.4, s * side(b) * 0.35), v(x(a), 0.4, s * side(a) * 0.35)], q = [p[3]!, p[2]!, v(x(b), 0.46, 0), v(x(a), 0.46, 0)];
    for (const f of [p, q]) k.face(i % 2 ? 'tabua' : 'movel', s > 0 ? f : [...f].reverse());
  }
  k.box('viga', -L * 0.96, 0.42, -0.04, L * 0.96, 0.5, 0.04);
  g.add(...k.build());
  g.rotation.z = 0.06;
  return new Group().add(g);
}
