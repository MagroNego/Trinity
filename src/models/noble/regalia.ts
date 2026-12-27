/**
 * A foice de gala: lâmina comprida e fina, vazada perto do cabo, com um sol de ouro no encaixe, volutas em volta dele, corrente, pingente e borla.
 * Os pontos que o jogo usa (base, ponta e dorso) ficam onde os da outra ficavam, a menos do tamanho.
 */
import { type BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, OctahedronGeometry, PointLight, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from '../lamps';
import { BLUE_MOON, crescent, MOONLIGHT, type Scythe } from '../scythe';
import { flourish, type Line, type P, ribbon, scroll, star, through } from './filigree';

export const REGALIA_MATERIALS: Record<string, AsciiMaterialDef> = {
  'gala-lamina': { glyphs: '=o8', color: '#ccd1e2', ink: [0.4, 1], variety: 0, contour: 1.1, crease: 0.3 },
  'gala-dorso': { glyphs: ':xX', color: '#6d7186', ink: [0.3, 0.85], variety: 0, contour: 1, crease: 0.3 },
  'gala-fio': { glyphs: 'o8', color: BLUE_MOON, core: '#eef5ff', ink: [0.8, 1], variety: 0, contour: 0.8, crease: 0, glow: 1.7 },
  'gala-gravura': { glyphs: 'o8', color: '#3f7dff', core: '#d6e6ff', ink: [0.65, 1], variety: 0, contour: 0, crease: 0, glow: 1.2, rank: 1.6 },
  'gala-ouro': { glyphs: 'o8', color: '#e0b273', core: '#ffe4b8', ink: [0.58, 1], variety: 0, contour: 0.95, crease: 0, inner: 0.4, glow: 0.4, rank: 0.8 },
  'gala-cabo': { glyphs: ':xX', color: '#54566c', ink: [0.3, 0.85], variety: 0, contour: 0.9, crease: 0 },
  'gala-couro': { glyphs: '+x#', color: '#8a6f5c', ink: [0.4, 0.95], variety: 0, contour: 0.5, crease: 0.3 },
  'gala-joia': { glyphs: '08', color: '#6f9bff', core: '#ffffff', ink: [0.85, 1], variety: 0, contour: 0, crease: 0, glow: 2.2 },
  'gala-borla': { glyphs: ':xX', color: '#a98d70', ink: [0.4, 0.95], variety: 0, contour: 0.8, crease: 0.4 },
};

const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const pts = (...xy: readonly P[]) => xy.map(([x, y]) => new Vector2(x, y));
/** Uma figura plana com espessura, no meio da lâmina ou de um lado dela. */
const plate = (outline: readonly P[], depth: number, z = -depth / 2) => bare(new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false }).translate(0, 0, z));
/** Arame de ouro que segue a linha e afina até a ponta. */
const wire = (line: Line, thick: number, z = 0): BufferGeometry[] => {
  const curve = new CatmullRomCurve3(line.map(([x, y]) => new Vector3(x, y, z))), n = Math.max(8, line.length);
  return [bare(new TubeGeometry(curve, n, thick, 6)), bare(new SphereGeometry(thick * 1.7, 8, 6).translate(line.at(-1)![0], line.at(-1)![1], z)), bare(new SphereGeometry(thick * 1.25, 7, 5).translate(line[0]![0], line[0]![1], z))];
};
/** Triângulos soltos dos dois lados da lâmina, a `z` do meio. */
const inlay = (list: readonly P[], z: number): BufferGeometry[] => [1, -1].map((s) => { const g = new OctahedronGeometry(1, 0), flat: number[] = []; for (const [x, y] of list) flat.push(x, y, s * z); g.setAttribute('position', new (g.getAttribute('position').constructor as typeof import('three').BufferAttribute)(new Float32Array(flat), 3)); g.computeVertexNormals(); return g.deleteAttribute('uv') as BufferGeometry; });

const SOCKET = 1.0, BACK: readonly P[] = [[-0.06, 1.05], [0.22, 1.72], [1.16, 1.62], [1.46, 0.42]], EDGE: readonly P[] = [[0.1, 1.03], [0.33, 1.44], [1.05, 1.34], [1.46, 0.42]];
const bezier = (p: readonly P[], t: number): P => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((c) => p.reduce((n, q, i) => n + q[c]! * k[i]!, 0)) as unknown as P; };
const along = (t: number, across: number): P => { const a = bezier(BACK, t), b = bezier(EDGE, t); return [a[0] + (b[0] - a[0]) * across, a[1] + (b[1] - a[1]) * across]; };

export function regalia({ intensity = 3.4, distance = 5 } = {}): Scythe {
  const blade = crescent(pts(...BACK), pts(...EDGE), 0.046, 30, 0.66);
  // O dorso é uma segunda lâmina, escura e estreita, que corre por cima da primeira e se solta dela em três espinhos.
  const ridge = plate([...Array.from({ length: 25 }, (_, i) => along(0.02 + i * 0.034, -0.1)), ...Array.from({ length: 25 }, (_, i) => along(0.836 - i * 0.034, 0.1))], 0.056);
  const thorns = [0.2, 0.36, 0.53].map((t, i) => { const a = along(t, -0.06), b = along(t + 0.075, -0.06), up = along(t - 0.012, -0.52 + 0.1 * i), tip: P = [up[0] - 0.045, up[1] + 0.01]; return plate([a, tip, along(t + 0.045, -0.26 + 0.05 * i), b], 0.03); });
  // Do outro lado do cabo, uma lua pequena, com um arame de ouro dentro.
  const horn = crescent(pts([-0.06, 1.0], [-0.24, 1.34], [-0.52, 1.36], [-0.62, 0.98]), pts([-0.04, 0.93], [-0.22, 1.16], [-0.46, 1.18], [-0.62, 0.98]), 0.036, 12);
  // Volutas de ouro no vão entre a lâmina e o cabo: é o vazado que dá leveza.
  const gold: BufferGeometry[] = [
    ...wire(through([[0.03, 0.72], [0.15, 0.74], [0.24, 0.86], [0.2, 1.0]]), 0.0088), ...wire(scroll([0.255, 0.98], 0.1, 1.25, Math.PI), 0.0078), ...wire(scroll([0.15, 0.79], 0.064, -1.2, Math.PI * 0.9), 0.0065),
    ...wire(through([[-0.03, 0.72], [-0.14, 0.73], [-0.22, 0.83], [-0.19, 0.95]]), 0.0082), ...wire(scroll([-0.235, 0.93], 0.075, -1.2, 0), 0.0071), ...wire(scroll([-0.33, 1.13], 0.062, 1.2, Math.PI * 1.2), 0.0061),
    ...wire(through([[0.3, 1.08], [0.44, 1.14], [0.6, 1.12], [0.7, 1.02]]), 0.0065), ...wire(scroll([0.655, 1.0], 0.052, -1.1, Math.PI * 0.35), 0.0058), ...wire(scroll([0.45, 1.075], 0.058, 1.15, Math.PI * 0.6), 0.0058),
    // As que descem pelo cabo, como a guarda de uma espada.
    ...[1, -1].flatMap((s) => [...wire(through([[s * 0.026, 0.62], [s * 0.1, 0.56], [s * 0.115, 0.46], [s * 0.06, 0.41]]), 0.0071), ...wire(scroll([s * 0.07, 0.445], 0.034, s * 1.1, s > 0 ? 0 : Math.PI), 0.0054)]),
  ];
  // O sol do encaixe: raios compridos e curtos, aro duplo e a pedra no meio.
  const sun: P = [0.0, SOCKET], rays = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + 0.2, long = i % 2 ? 0.055 : 0.098; return bare(new ConeGeometry(0.0145, long, 4).translate(0, 0.108 + long / 2, 0).rotateZ(-a).translate(sun[0], sun[1], 0)); });
  gold.push(...rays, bare(new TorusGeometry(0.102, 0.017, 8, 30).translate(...sun, 0)), bare(new TorusGeometry(0.071, 0.0085, 6, 24).translate(...sun, 0.024)), bare(new TorusGeometry(0.071, 0.0085, 6, 24).translate(...sun, -0.024)));
  // O cabo: escuro, com uma fita de ouro em espiral, nós torneados e punho de couro.
  const line = new CatmullRomCurve3([[0.06, -1.16], [0.03, -0.82], [0, -0.42], [0, 0], [0, 0.45], [-0.012, 0.8], [0, 1.06]].map(([x, y]) => new Vector3(x, y, 0))), middle = (y: number) => { let k = 0.5, s = 0.25; for (let i = 0; i < 18; i++) { k += line.getPoint(k).y < y ? s : -s; s /= 2; } return line.getPoint(k); };
  const coil = (from: number, to: number, turns: number, r: number, thick: number) => bare(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: Math.round(turns * 10) + 1 }, (_, i, all = Math.round(turns * 10)) => { const k = i / all, m = middle(from + (to - from) * k), a = k * turns * Math.PI * 2; return new Vector3(m.x + Math.cos(a) * r, m.y, Math.sin(a) * r); })), Math.round(turns * 14), thick, 5));
  const knot = (y: number, r = 0.036, h = 0.05) => { const m = middle(y); return [bare(new CylinderGeometry(r, r, h, 12).translate(m.x, m.y, 0)), ...[-1, 1].map((s) => bare(new TorusGeometry(r * 1.02, 0.0075, 6, 18).rotateX(Math.PI / 2).translate(m.x, m.y + (s * h) / 2, 0)))]; };
  gold.push(coil(0.24, 0.6, 4.5, 0.0265, 0.0058), coil(-0.98, -0.62, 4.5, 0.0265, 0.0058), ...knot(0.67, 0.042, 0.07), ...knot(0.2), ...knot(-0.2), ...knot(-0.58), ...knot(-1.03, 0.034, 0.04));
  const end = middle(-1.12), foot = [bare(new OctahedronGeometry(1, 0).scale(0.03, 0.13, 0.03).translate(end.x + 0.004, end.y - 0.13, 0)), bare(new SphereGeometry(0.036, 12, 9).translate(end.x, end.y - 0.01, 0))];
  gold.push(...foot, ...wire(scroll([end.x + 0.062, end.y + 0.02], 0.04, 1.1, Math.PI), 0.0075), ...wire(scroll([end.x - 0.058, end.y + 0.02], 0.04, -1.1, 0), 0.0075));
  const grip = Array.from({ length: 13 }, (_, i) => { const m = middle(-0.16 + i * 0.0265); return bare(new CylinderGeometry(0.0305, 0.0305, 0.02, 9).rotateZ(i % 2 ? 0.2 : -0.2).translate(m.x, m.y, 0)); });
  // A corrente: do sol à ponta da lua menor, com um pingente em estrela; e a borla no pescoço do cabo.
  const links = (a: P, b: P, sag: number, n: number, z: number) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return bare(new TorusGeometry(0.0125, 0.0042, 5, 9).rotateY(i % 2 ? Math.PI / 2 : 0).translate(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), z)); });
  gold.push(...links([-0.08, 0.95], [-0.56, 0.97], 0.13, 17, 0.02), ...links([-0.32, 0.83], [-0.32, 0.7], 0, 5, 0.02), plate(star([-0.32, 0.63], 0.075, 0.3).filter((_, i) => i % 6 < 3 && i % 3 !== 2).length ? [[-0.32, 0.72], [-0.297, 0.653], [-0.245, 0.63], [-0.297, 0.607], [-0.32, 0.52], [-0.343, 0.607], [-0.395, 0.63], [-0.343, 0.653]] : [], 0.016, 0.012));
  const tassel = [[0.05, 0.6, 0.3], [0.066, 0.6, 0.27]].flatMap(([x, y, long]) => [bare(new CylinderGeometry(0.0045, 0.0045, 0.12, 5).translate(x!, y! - 0.06, 0.03)), bare(new CylinderGeometry(0.012, 0.03, long!, 9).translate(x!, y! - 0.13 - long! / 2, 0.03))]);
  gold.push(bare(new SphereGeometry(0.02, 9, 7).translate(0.058, 0.475, 0.03)));
  // Gravado na lâmina: um ramo com volutas, as fases da lua e dois sulcos que acompanham o fio.
  const cut: P[] = [];
  for (const [a, b, k, w] of [[0.07, 0.93, 0.61, 0.0075], [0.16, 0.8, 0.17, 0.006]] as const) cut.push(...ribbon(Array.from({ length: 40 }, (_, i) => along(a + ((b - a) * i) / 39, k)), (t) => w * 1.7 * (1 - 0.4 * t)));
  for (let i = 0; i < 7; i++) { const t = 0.15 + i * 0.105, [x, y] = along(t, 0.4), r = 0.05 - 0.004 * i; cut.push(...flourish([scroll([x, y], r, i % 2 ? 1.15 : -1.15, i * 0.9)], 0.0135)); const [sx, sy] = along(t + 0.052, 0.38); cut.push(...star([sx, sy], 0.021 - 0.0014 * i)); }
  const gem = [bare(new SphereGeometry(0.052, 14, 10).scale(1, 1, 0.78).translate(...sun, 0)), bare(new OctahedronGeometry(0.018, 0).translate(-0.32, 0.63, 0.028)), bare(new SphereGeometry(0.017, 9, 7).translate(middle(0.67).x, 0.67, 0.042)), bare(new SphereGeometry(0.017, 9, 7).translate(middle(0.67).x, 0.67, -0.042))];
  const light = new PointLight(MOONLIGHT, intensity, distance, 1.3);
  light.position.set(0.55, 1.05, 0);
  // A mesma lâmina, um pouco mais cheia, para quando a luz entra nela.
  const full = crescent(pts([-0.08, 1.06], [0.2, 1.78], [1.2, 1.68], [1.5, 0.38]), pts([0.12, 0.97], [0.36, 1.3], [1.0, 1.2], [1.5, 0.38]), 0.07, 24, 0.5), lit = part(mergeGeometries([full.body, full.edge]).translate(0, -SOCKET, 0), 'lamina-acesa');
  lit.position.y = SOCKET;
  lit.visible = false;
  const heel = new Vector3(0.02, 1.0, 0), tip = new Vector3(1.46, 0.42, 0), crown = new Vector3(0.86, 1.46, 0), ends = [tip, crown].map((v) => [v, v.clone()] as const);
  const charge = (k: number, grow = 0) => {
    const size = 1 + grow * k;
    lit.visible = k > 0.04;
    lit.scale.set(size, size, 0.4 + 0.6 * k);
    for (const [v, rest] of ends) v.set(rest.x * size, SOCKET + (rest.y - SOCKET) * size, 0);
    light.intensity = intensity * (0.12 + 1.6 * k);
  };
  const object = new Group().add(
    lit, part(mergeGeometries([blade.body, horn.body]), 'gala-lamina'), part(mergeGeometries([ridge, ...thorns]), 'gala-dorso'), part(mergeGeometries([blade.edge, horn.edge]), 'gala-fio'),
    part(mergeGeometries(inlay(cut, 0.0245)), 'gala-gravura'), part(mergeGeometries(gold), 'gala-ouro'), part(new TubeGeometry(line, 30, 0.0215, 9), 'gala-cabo'), part(mergeGeometries(grip), 'gala-couro'),
    part(mergeGeometries(gem), 'gala-joia'), part(mergeGeometries(tassel), 'gala-borla'), light,
  );
  return { object, light, heel, tip, crown, charge };
}
