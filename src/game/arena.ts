/** O caminho e a arena, em pedra: piso com a lua incrustada, muro quebrado, arco no fundo e pedras com constelações. */
import { type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, type Mesh, type Object3D, Path, PointLight, RingGeometry, Shape, ShapeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import { Kit } from '../models/kit';
import { brazier, type LightSource, part } from '../models/lamps';
import { bush, flowers, grass, pebbles, pine, rocks, tree } from '../models/nature';
import { BLUE_MOON, MOONLIGHT } from '../models/scythe';
import { ARENA, GATE, PILLARS, type Place, type Spot, STONES } from './place';

export const ARENA_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Lajes grandes e quietas: quem precisa aparecer aqui em cima é quem luta.
  'piso-arena': { glyphs: ` .,'\`:;=+ox`, color: '#7f8597', ink: [0.08, 0.72], gamma: 2, variety: 0.8, shade: 1, fill: 0.25, mirror: 0.5, contour: 0, pattern: { kind: 'cells', size: [1.25, 1.05], strength: 0.9, relief: 0.5, grain: 0.35, tint: '#6b7289' } },
  'faixa-arena': { glyphs: ` .:;=+oxs`, color: '#9aa0b4', ink: [0.16, 0.85], gamma: 1.6, variety: 0.7, shade: 1, fill: 0.3, mirror: 0.42, contour: 0, pattern: { kind: 'cells', size: [0.7, 0.62], strength: 0.9, relief: 0.6, grain: 0.3, tint: '#83899c' } },
  // Prata encaixada no piso. Ela responde à luz e guarda um pouco dela.
  inciso: { glyphs: ':=+*x', color: '#a9bfe6', ink: [0.5, 1], variety: 0.3, contour: 0, crease: 0, glow: 0.3 },
  // A lua grande do centro fica no fundo: quem luta em cima dela tem de aparecer mais.
  'inciso-lua': { glyphs: '.:=+', color: '#7f93c4', ink: [0.4, 0.62], variety: 0.3, contour: 0, crease: 0, glow: 0.12 },
  'inciso-aceso': { glyphs: '+*xo8', color: BLUE_MOON, core: '#eaf2ff', ink: [0.75, 1], variety: 0.3, contour: 0, crease: 0, glow: 1.5 },
  muro: { glyphs: ' .:~+*=oxsn0%#8@', color: '#8b8fa0', ink: [0.02, 1], gamma: 1.2, variety: 0.8, fill: 0.34, shade: 1, contour: 0.7, crease: 0.4, pattern: { kind: 'cells', size: [0.42, 0.3], strength: 0.55, relief: 0.8, grain: 0.7, tint: '#737a86' } },
  'muro-claro': { glyphs: ' .:=+oxs0%#8@', color: '#b1b6c6', ink: [0.1, 1], gamma: 1.1, variety: 0.6, fill: 0.36, shade: 1, contour: 0.9, crease: 0.5 },
};

const wild = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
export const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
/** Desenho plano deitado no chão. Em XY, y aponta para o fundo da tela quando `turn` é 0. */
const flat = (shapes: Shape | Shape[], y: number, turn = 0) => bare(new ShapeGeometry(shapes, 40).rotateX(-Math.PI / 2).rotateY(turn).translate(0, y, 0));

/** Fio reto entre dois pontos, com a grossura dada. */
function bar([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], wide: number): Shape {
  const l = Math.hypot(bx - ax, by - ay), px = (-(by - ay) / l) * wide / 2, py = ((bx - ax) / l) * wide / 2;
  return new Shape([new Vector2(ax - px, ay - py), new Vector2(bx - px, by - py), new Vector2(bx + px, by + py), new Vector2(ax + px, ay + py)]);
}
/** Estrela de quatro pontas. */
function star(x: number, y: number, r: number): Shape {
  return new Shape(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, k = i % 2 ? r * 0.36 : r; return new Vector2(x + Math.cos(a) * k, y + Math.sin(a) * k); }));
}
/** Estrelas ligadas por fios que param antes de tocar nelas. */
export function constellation(stars: readonly (readonly [x: number, y: number, r: number])[], links: readonly (readonly [number, number])[], wide: number): Shape[] {
  return [...stars.map(([x, y, r]) => star(x, y, r)), ...links.map(([i, j]) => {
    const a = stars[i]!, b = stars[j]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s: typeof a, o: typeof a) => [s[0] + ((o[0] - s[0]) / l) * s[2] * 1.15, s[1] + ((o[1] - s[1]) / l) * s[2] * 1.15] as const;
    return bar(at(a, b), at(b, a), wide);
  })];
}
/** Lua crescente: um disco menos outro, menor e fora do centro. */
export function moon(radius: number, inner: number, dx: number, dy: number): Shape {
  // Onde os dois círculos se cruzam; se um cabe no outro, é um anel mais grosso de um lado.
  const s = new Shape().absarc(0, 0, radius, 0, Math.PI * 2, false), hole = new Path().absarc(dx, dy, inner, 0, Math.PI * 2, true);
  const d = Math.hypot(dx, dy);
  if (d + inner <= radius) { s.holes.push(hole); return s; }
  const a = Math.acos((d * d + radius * radius - inner * inner) / (2 * d * radius)), b = Math.acos((d * d + inner * inner - radius * radius) / (2 * d * inner)), t = Math.atan2(dy, dx), out: Vector2[] = [];
  for (let i = 0; i <= 40; i++) { const k = t + a + ((Math.PI * 2 - 2 * a) * i) / 40; out.push(new Vector2(Math.cos(k) * radius, Math.sin(k) * radius)); }
  for (let i = 0; i <= 40; i++) { const k = t + Math.PI + b - (2 * b * i) / 40; out.push(new Vector2(dx + Math.cos(k) * inner, dy + Math.sin(k) * inner)); }
  return new Shape(out);
}

/** Coluna de oito lados com base e capitel; `broken` corta a ponta torta. */
export function column(k: Kit, x: number, z: number, height: number, r: number, broken: boolean): void {
  const ring = (y: number, w: number, tilt = 0) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 - (i * Math.PI) / 4; return new Vector3(x + Math.cos(a) * w, y + tilt * Math.cos(a + x), z + Math.sin(a) * w); }).reverse();
  k.prism('muro-claro', ring(0, r * 1.5), ring(0.22, r * 1.42));
  k.prism('muro', ring(0.22, r * 1.06), ring(height, r * 0.9, broken ? 0.24 : 0));
  if (!broken) { k.prism('muro-claro', ring(height, r * 1.12), ring(height + 0.16, r * 1.4)); k.prism('muro-claro', ring(height + 0.16, r * 1.4), ring(height + 0.32, r * 1.4)); }
}

export interface Monolith extends Spot { object: Object3D; /** `lit`: 0 apagada, 1 acesa. `near`: quanto da luz chega em volta. */ set(lit: number, near?: number): void }
export interface Arena {
  object: Group;
  /** Desenho de prata no piso. */
  inlay: Object3D;
  /** Fio de luz na beira de dentro do arco. */
  arch: Mesh;
  fires: readonly LightSource[];
  stones: readonly Monolith[];
  plants: readonly Object3D[];
}

export function arena(): Arena {
  const object = new Group(), { r } = ARENA;
  object.position.set(ARENA.x, 0, ARENA.z);
  // Um disco de beira gasta, uma faixa mais clara junto ao muro e outra no meio.
  const edge = new Shape(Array.from({ length: 90 }, (_, i) => { const a = (i / 90) * Math.PI * 2, d = r + 0.55 + 0.35 * wild(i) * Math.sin(a * 7); return new Vector2(Math.cos(a) * d, Math.sin(a) * d); }));
  object.add(part(flat(edge, 0.003), 'piso-arena'), part(mergeGeometries([[8.5, 9.2], [4.75, 5.05]].map(([a, b]) => bare(new RingGeometry(a, b, 96).rotateX(-Math.PI / 2).translate(0, 0.005, 0)))), 'faixa-arena'));
  // No centro a lua; entre as duas faixas, três constelações. Tudo virado para a câmera, que olha na diagonal.
  const facing = Math.PI / 4;
  const drawing = [
    ...constellation([[0.75, 0.5, 0.3], [1.6, 1.25, 0.2], [1.45, -0.35, 0.2]], [[0, 1], [0, 2]], 0.07),
    ...constellation([[-7.6, 1.6, 0.26], [-6.6, 2.9, 0.34], [-5.6, 4.5, 0.24], [-4.0, 5.2, 0.32], [-5.2, 6.1, 0.2]], [[0, 1], [1, 2], [2, 3], [2, 4]], 0.075),
    ...constellation([[7.4, -0.4, 0.26], [6.4, -2.0, 0.34], [6.7, -3.9, 0.22], [4.8, -4.4, 0.3], [5.0, -2.6, 0.2]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]], 0.075),
    ...constellation([[-5.4, -4.0, 0.3], [-3.9, -5.4, 0.24], [-2.0, -5.9, 0.32], [-0.4, -7.2, 0.22], [-6.6, -2.3, 0.2]], [[4, 0], [0, 1], [1, 2], [2, 3]], 0.075),
  ];
  const inlay = new Group().add(part(flat(moon(2.7, 2.35, 1.05, 0.62), 0.007, facing), 'inciso-lua'), part(flat(drawing, 0.008, facing), 'inciso'));

  const k = new Kit(), gate = Math.atan2(GATE.x - ARENA.x, GATE.z - ARENA.z), BLOCKS = 58;
  for (let i = 0; i < BLOCKS; i++) {
    const a = (i / BLOCKS) * Math.PI * 2, off = Math.abs(a - gate - Math.PI * 2 * Math.round((a - gate) / (Math.PI * 2)));
    if (off * r < GATE.half + 0.55) continue;
    // 1 no fundo da tela, 0 na frente: o que é alto fica atrás de quem luta.
    const back = Math.max(0, -Math.cos(a - Math.PI / 4)), courses = Math.max(1, Math.round(0.6 + back * 3.1 + (wild(i * 3) - 0.5) * 1.9)), d = r + 0.62;
    k.within(a, Math.sin(a) * d, Math.cos(a) * d, (b) => {
      for (let c = 0; c < courses; c++) {
        const w = 0.55 - 0.02 * c + 0.03 * wild(i + c * 7), s = (wild(i * 5 + c) - 0.5) * 0.09, top = c === courses - 1 ? 0.12 * wild(i + 40) : 0;
        b.box(c % 3 === 2 ? 'muro-claro' : 'muro', -w, c * 0.44, -0.3 + s, w, (c + 1) * 0.44 - 0.025 - top, 0.3 + s);
      }
    });
  }
  // Colunas no fundo, inteiras e quebradas. Dentro da arena, dois tocos.
  for (const [deg, height, broken] of [[-178, 3.3, true], [-160, 4.6, false], [-110, 4.6, false], [-92, 2.6, true], [-72, 3.6, false], [160, 2.2, true]] as const) { const a = (deg * Math.PI) / 180; column(k, Math.sin(a) * (r + 1.7), Math.cos(a) * (r + 1.7), height, 0.36, broken); }
  for (const p of PILLARS) column(k, p.x - ARENA.x, p.z - ARENA.z, 0.95, 0.42, true);
  // Portão: duas colunas, sem verga, para não tapar quem passa.
  const out = { x: Math.sin(gate), z: Math.cos(gate) };
  for (const s of [-1, 1]) column(k, out.x * (r + 0.55) + out.z * s * (GATE.half + 0.5), out.z * (r + 0.55) - out.x * s * (GATE.half + 0.5), 2.7, 0.34, false);
  object.add(...k.build());

  // O arco: uma lua de pedra em pé, mais grossa de um lado, com um fio de luz na beira de dentro.
  const R = 4.3, inner = 3.5, shift = [0.5, 0.42] as const, stand = (g: BufferGeometry) => bare(g).translate(0, R - 0.55, 0).rotateY(Math.PI / 4).translate(-(r + 1.5) * Math.SQRT1_2, 0, -(r + 1.5) * Math.SQRT1_2);
  const rim = new Shape().absarc(shift[0], shift[1], inner, 0, Math.PI * 2, false);
  rim.holes.push(new Path().absarc(shift[0], shift[1], inner - 0.09, 0, Math.PI * 2, true));
  const marks = [[-3.0, 1.6, 0.2], [-3.45, 0.4, 0.26], [-3.2, -1.0, 0.2], [-2.45, -2.35, 0.3], [-1.1, -3.25, 0.2]] as const;
  const arch = part(mergeGeometries([stand(new ExtrudeGeometry(rim, { depth: 0.1, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, 0.28)), stand(new ExtrudeGeometry(constellation(marks, [[0, 1], [1, 2], [2, 3], [3, 4]], 0.07), { depth: 0.03, bevelEnabled: false }).translate(0, 0, 0.36))]), 'inciso-aceso');
  object.add(part(stand(new ExtrudeGeometry(moon(R, inner, ...shift), { depth: 0.7, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -0.35)), 'muro-claro'));

  const fires = [-166, -104, 12, 82].map((deg, i) => {
    const a = (deg * Math.PI) / 180, f = brazier(i + 3, { height: 0.8, intensity: 7.5, distance: 8.5 });
    // Muita gente se mexe em volta: sem sombra própria, o fogo não é redesenhado a cada passo.
    f.light.castShadow = false;
    f.object.position.set(ARENA.x + Math.sin(a) * (r - 0.55), 0, ARENA.z + Math.cos(a) * (r - 0.55));
    return f;
  });

  const stones = STONES.map(({ x, z }, i): Monolith => {
    const slab = new Kit(), g = new Group(), h = 1.5 + 0.35 * wild(i + 9);
    const at = (y: number, w: number, d: number, s = 0) => [new Vector3(-w + s, y, d), new Vector3(w + s, y, d), new Vector3(w + s, y, -d), new Vector3(-w + s, y, -d)];
    slab.prism('muro-claro', at(0, 0.44, 0.2), at(h, 0.34, 0.15, 0.03));
    slab.prism('muro-claro', at(h, 0.34, 0.15, 0.03), at(h + 0.16, 0.13, 0.09, 0.08));
    const picks = [[[-0.16, 0.0, 0.07], [0.04, 0.2, 0.09], [0.15, 0.46, 0.06], [-0.1, 0.55, 0.07]], [[0.15, 0.02, 0.07], [-0.02, 0.24, 0.09], [-0.17, 0.42, 0.06], [0.1, 0.58, 0.07]]] as const;
    const carve = (material: string) => part(bare(new ExtrudeGeometry([moon(0.17, 0.14, 0.07, 0.04), ...constellation(picks[i % 2]!, [[0, 1], [1, 2], [2, 3]], 0.03)], { depth: 0.02, bevelEnabled: false, curveSegments: 10 }).translate(0, 0.52, 0.185)), material);
    const dark = carve('inciso'), lit = carve('inciso-aceso'), light = new PointLight(MOONLIGHT, 0, 4.2, 1.3);
    light.position.set(0, 1.0, 0.7);
    g.add(...slab.build(), dark, lit, light);
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI / 4 + (wild(i) - 0.5) * 0.5;
    const set = (on: number, near = 1) => { lit.visible = on > 0.02; dark.visible = !lit.visible; light.intensity = 1.5 * on * near; };
    set(0);
    return { x, z, object: g, set };
  });

  const put = (o: Object3D, x: number, z: number, turn = 0) => { o.position.set(x, 0, z); o.rotation.y = turn; return o; };
  const plants = [
    put(grass(41), -1.7, 9.2), put(flowers(12, 'branca', 9, 0.7), -1.5, 10.9), put(bush(41, 0.42), -4.7, 10.9, 1), put(rocks(51, 0.4), -2.4, 12.4), put(grass(43, 0.3), -4.9, 13.9), put(flowers(14, 'roxa', 9, 0.7), -3.1, 14.6),
    put(bush(47, 0.46, true), -4.3, 17.2, 2), put(rocks(57, 0.45), -7.6, 13.8), put(grass(49), -6.0, 17.9), put(pebbles(41, 9, 0.9), -4.3, 14.6), put(pebbles(43, 8, 0.8), -6.7, 17.2), put(flowers(16, 'branca', 8, 0.6), -5.3, 20.3),
    put(bush(53, 0.5), -10.9, 14.9, 3), put(grass(51, 0.36, 12), -8.8, 13.0), put(bush(57, 0.44), -3.6, 21.8), put(grass(53), -2.6, 18.3), put(rocks(61, 0.55), -11.9, 16.1),
    put(tree(23, 3.3), -7.4, 11.0), put(pine(71, 3.9), -9.8, 11.4), put(tree(27, 3.2, 3), -12.8, 12.9), put(pine(73, 3.6), -14.6, 14.5), put(tree(29, 3.3), -11.5, 9.4), put(pine(75, 4), -13.4, 10.4),
    ...[[-17.6, 14.2, 4.1], [-20.4, 14.6, 3.8], [-22.8, 16.4, 4.3], [-25.6, 18.2, 4], [-27.4, 20.9, 4.2], [-28.4, 24.2, 3.8], [-29.4, 27.6, 4.1], [-24.6, 14.4, 4.2], [-19, 12, 4], [-27.6, 16.2, 4.4], [-30.4, 22.4, 4.3]].map(([x, z, h], i) => put(pine(81 + i * 2, h!), x!, z!, i)),
    put(bush(61, 0.5), -5.4, 31.4), put(bush(63, 0.46), -9.6, 36.6, 1), put(rocks(65, 0.5), -13.2, 38.9), put(bush(67, 0.52), -18.4, 38.6, 2), put(grass(61), -7.6, 34.4), put(grass(63), -15.6, 38.2), put(flowers(21, 'branca', 10, 0.9), -3.6, 28.2), put(rocks(69, 0.6), -26.6, 33.6), put(bush(69, 0.5), -24, 36.6),
  ];
  return { object, inlay, arch, fires, stones, plants };
}

/** Lascas de gelo que fecham o portão. Escondidas até `grow` passar de zero. */
export function iceGate(material: string): { object: Group; grow: (k: number) => void; stand: (place: Pick<Place, 'gate' | 'arena'>) => void } {
  const object = new Group();
  const spikes = Array.from({ length: 9 }, (_, i) => {
    const h = 1.3 + 0.9 * wild(i * 3 + 2), g = bare(new CylinderGeometry(0.02, 0.24 + 0.08 * wild(i), h, 5).translate(0, h / 2, 0)).rotateZ((wild(i * 7) - 0.5) * 0.5).rotateY(wild(i) * 6);
    const m = part(g, material);
    m.position.set(((i + 0.5) / 9 - 0.5) * GATE.half * 2.3, 0, (wild(i * 11) - 0.5) * 0.5);
    object.add(m);
    return m;
  });
  const stand = ({ gate, arena: to }: Pick<Place, 'gate' | 'arena'>) => {
    const turn = Math.atan2(gate.x - to.x, gate.z - to.z);
    object.position.set(gate.x + Math.sin(turn) * 0.4, 0, gate.z + Math.cos(turn) * 0.4);
    object.rotation.y = turn;
  };
  stand({ gate: GATE, arena: ARENA });
  const grow = (k: number) => { object.visible = k > 0; spikes.forEach((m, i) => m.scale.setScalar(Math.max(0.001, Math.min(1, k * 1.8 - (Math.abs(i - 4) / 4) * 0.8)))); };
  grow(0);
  return { object, grow, stand };
}
