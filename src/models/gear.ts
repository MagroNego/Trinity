/**
 * A arte de cada equipamento: um modelo por item, feito para girar grande na tela. Cada um cabe numa bola de meio metro de raio, com o
 * meio na origem.
 */
import { BoxGeometry, BufferGeometry, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, LatheGeometry, type Mesh, OctahedronGeometry, Path, RingGeometry, Shape, SphereGeometry, TorusGeometry, TorusKnotGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import type { ItemId, Loot } from '../game/journey';
import type { Good } from '../game/pantry';
import { part } from './lamps';

const metal = (color: string, core: string, glow = 0.25): AsciiMaterialDef => ({ glyphs: '=o8', color, core, ink: [0.42, 1], gamma: 1.2, variety: 0, contour: 1, crease: 0.55, glow });
const stone = (color: string, core: string, glow: number): AsciiMaterialDef => ({ glyphs: '+x8', color, core, ink: [0.5, 1], gamma: 1.1, variety: 0, contour: 0.7, crease: 0.5, glow });
const cloth = (color: string): AsciiMaterialDef => ({ glyphs: '+xX', color, ink: [0.4, 0.95], gamma: 1.2, variety: 0, contour: 0.9, crease: 0.4 });
export const GEAR_MATERIALS: Record<string, AsciiMaterialDef> = {
  // O fundo da vitrine: noite lisa, sem letra nenhuma.
  'vitrine-fundo': { glyphs: ' .', color: '#0a0f22', ink: [0, 0.1], variety: 0, contour: 0, crease: 0, fill: 0.2, shade: 0 },
  'arte-prata': metal('#b8c6e4', '#ffffff'), 'arte-ouro': metal('#e2b352', '#fff2c4', 0.4), 'arte-cobre': metal('#c97a4a', '#ffd9b4', 0.3), 'arte-ferro': metal('#7d89a6', '#d8e2f6', 0.1), 'arte-noite': metal('#5468b4', '#c6d6ff', 0.45),
  'arte-osso': { glyphs: '=o0', color: '#e2d8bc', core: '#fffbe8', ink: [0.45, 1], gamma: 1.2, variety: 0, contour: 1, crease: 0.4 },
  'arte-ambar': stone('#ee9a34', '#ffe9ae', 1.5), 'arte-gelo': stone('#7cc4f4', '#f2fcff', 1.7), 'arte-sal': stone('#e6ecf6', '#ffffff', 0.9), 'arte-rubi': stone('#e0455e', '#ffd2cc', 1.4), 'arte-mar': stone('#35b8b0', '#d6fff4', 1.5), 'arte-lua': stone('#8fb0ff', '#f6faff', 1.9), 'arte-folha': stone('#c4502c', '#ffc890', 0.7),
  'arte-couro': cloth('#8a5f42'), 'arte-fita': cloth('#6a78b8'), 'arte-pano': cloth('#3f4f8e'),
};

const bare = (g: BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (n !== 'position' && n !== 'normal') f.deleteAttribute(n); return f; };
const join = (...all: BufferGeometry[]) => mergeGeometries(all.map(bare));
const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const tube = (pts: readonly Vector3[], r: number, closed = false, n = 48) => new TubeGeometry(new CatmullRomCurve3([...pts], closed), n, r, 6, closed);
const around = (n: number, make: (a: number, i: number) => BufferGeometry) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2, i));
/** Uma placa recortada, com um pouco de grossura. */
const plate = (pts: readonly (readonly [number, number])[], depth = 0.05, holes: readonly Path[] = []) => { const s = new Shape(pts.map(([x, y]) => new Vector2(x, y))); s.holes.push(...holes); return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -depth / 2); };
/** O cordão de um amuleto: sobe das duas pontas do pingente e some atrás do pescoço que não está ali. */
const cord = (x: number, y: number, wide = 0.34) => tube([v(-x, y), v(-wide, y + 0.24, 0.02), v(-wide * 0.8, 0.5, -0.06), v(0, 0.58, -0.14), v(wide * 0.8, 0.5, -0.06), v(wide, y + 0.24, 0.02), v(x, y)], 0.014);
/** Uma crescente em pé: dois arcos. */
const moon = (r: number, thin: number, depth: number) => { const s = new Shape(); s.absarc(0, 0, r, 0.5, Math.PI * 2 - 0.5, false); s.absarc(r * thin, 0, r * 0.82, Math.PI * 2 - 0.75, 0.75, true); return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 28 }).translate(0, 0, -depth / 2); };
/** Um engaste de foice: o aro onde a pedra entra, com quatro garras. */
const claw = (r: number) => [new TorusGeometry(r, 0.032, 6, 26), ...around(4, (a) => new CapsuleGeometry(0.022, 0.13, 2, 6).rotateX(0.5).translate(0, r - 0.02, 0.07).rotateZ(a + Math.PI / 4))];
const band = (r: number, thick: number, wide: number) => { const p: Vector2[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; p.push(new Vector2(r + thick * Math.cos(a), wide * Math.sin(a))); } return new LatheGeometry(p, 40).rotateX(Math.PI / 2); };

/** Peças de uma couraça: peito, ombreiras e cinto. `bulk` engrossa; `plates` diz quantas fileiras de lamelas cobrem o peito. */
function cuirass(o: { chest: string; trim: string; under: string; bulk: number; rows: number; pads: number }): Mesh[] {
  const body = (grow: number, low: number, top: number) => { const p = [[0.2, low], [0.215, low + 0.14], [0.27, -0.02], [0.3, 0.12], [0.285, 0.22], [0.19, top], [0.12, top + 0.03]].map(([x, y]) => new Vector2(x! * (1 + grow), y!)); return new LatheGeometry(p, 30).scale(1, 1, 0.66); };
  const out: BufferGeometry[] = [], trim: BufferGeometry[] = [new TorusGeometry(0.135, 0.02, 6, 24).scale(1, 0.7, 1).rotateX(Math.PI / 2).translate(0, 0.33, 0), new TorusGeometry(0.225 * (1 + o.bulk), 0.026, 6, 30).rotateX(Math.PI / 2).scale(1, 1, 0.68).translate(0, -0.25, 0)];
  if (o.rows) for (let r = 0; r < o.rows; r++) for (let i = 0; i < 9; i++) {
    const a = ((i + (r % 2) * 0.5) / 9 - 0.5) * 2.7, y = 0.2 - r * (0.4 / o.rows), w = 0.3 * (1 + o.bulk) - Math.abs(y - 0.12) * 0.14;
    out.push(new BoxGeometry(0.082, 0.42 / o.rows + 0.025, 0.018).rotateX(-0.14).rotateY(a).translate(Math.sin(a) * w, y, Math.cos(a) * w * 0.7));
  } else out.push(tube([v(0, 0.3, 0.13), v(0, 0.1, 0.22), v(0, -0.2, 0.16)], 0.02));
  for (const s of [-1, 1]) for (let k = 0; k < o.pads; k++) {
    const pad = new SphereGeometry(0.13 - k * 0.012, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.12, 0.62, 1).rotateZ(-s * (0.5 + 0.2 * k)).translate(s * (0.315 + 0.045 * k), 0.215 - 0.075 * k, 0);
    out.push(pad);
    trim.push(new TorusGeometry(0.13 - k * 0.012, 0.012, 5, 20).rotateX(Math.PI / 2).scale(1.12, 1, 1).rotateZ(-s * (0.5 + 0.2 * k)).translate(s * (0.315 + 0.045 * k), 0.215 - 0.075 * k, 0));
  }
  // A saia, em tiras.
  const skirt = around(12, (a) => new BoxGeometry(0.1, 0.2, 0.016).rotateX(0.22).rotateY(a).translate(Math.sin(a) * 0.235, -0.36, Math.cos(a) * 0.17));
  return [part(join(body(0, -0.26, 0.31), ...skirt), o.under), part(join(...out, ...(o.rows ? [] : [body(0.03, -0.1, 0.3)])), o.chest), part(join(...trim), o.trim)];
}

/** Um corpo torneado: raio e altura, de baixo para cima. */
const turned = (pts: readonly (readonly [number, number])[], n = 22) => new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), n);
/** Um frasco de barriga redonda, com o que tem dentro e a rolha. */
const flask = (liquid: string, glass = 'arte-prata') => [part(join(turned([[0.001, -0.36], [0.2, -0.36], [0.27, -0.2], [0.24, -0.02], [0.12, 0.1]])), liquid), part(join(turned([[0.12, 0.1], [0.085, 0.16], [0.08, 0.3], [0.11, 0.33], [0.11, 0.36]]), new TorusGeometry(0.275, 0.014, 5, 30).rotateX(Math.PI / 2).translate(0, -0.2, 0)), glass), part(join(new CylinderGeometry(0.07, 0.06, 0.13, 10).translate(0, 0.41, 0)), 'arte-couro')];
const bowl = (r: number, deep: number) => turned([[0.001, -deep], [r * 0.5, -deep], [r * 0.86, -deep * 0.5], [r, 0.02], [r * 0.93, 0.02], [r * 0.8, -deep * 0.42]], 26);
const disc = (r: number, y: number) => new CylinderGeometry(r, r, 0.02, 26).translate(0, y, 0);

const ART: Readonly<Record<ItemId | Good | Loot | 'luar', () => Mesh[]>> = {
  // Um frasco comprido, com a lua dentro.
  luar: () => [part(join(turned([[0.001, -0.4], [0.12, -0.4], [0.17, -0.3], [0.17, 0.08], [0.1, 0.2]])), 'arte-lua'), part(join(turned([[0.1, 0.2], [0.07, 0.25], [0.07, 0.36], [0.1, 0.39]]), ...[-0.3, 0.08].map((y) => new TorusGeometry(0.175, 0.016, 5, 28).rotateX(Math.PI / 2).translate(0, y, 0))), 'arte-prata'), part(join(new CylinderGeometry(0.065, 0.055, 0.12, 10).translate(0, 0.43, 0)), 'arte-couro'), part(join(moon(0.075, 0.42, 0.02).translate(0, -0.11, 0.165)), 'arte-noite')],
  // ---- o que se bebe
  seiva: () => [...flask('arte-ambar'), part(join(plate([[0, 0.14], [0.07, 0.03], [0.05, -0.07], [0, -0.13], [-0.05, -0.07], [-0.07, 0.03]], 0.02).rotateZ(-0.7).translate(0.2, 0.2, 0.05)), 'arte-mar')],
  cinza: () => [part(join(turned([[0.001, -0.3], [0.15, -0.3], [0.2, -0.24], [0.24, 0.05], [0.22, 0.06], [0.2, 0.02]]), new TorusGeometry(0.11, 0.028, 6, 18, Math.PI * 1.1).rotateZ(-Math.PI * 0.55).translate(0.25, -0.12, 0)), 'arte-ferro'), part(join(disc(0.2, 0.01)), 'arte-sal'), part(join(...[-0.07, 0.06].map((x, i) => tube([v(x, 0.1), v(x + 0.06, 0.2), v(x - 0.05, 0.31), v(x + 0.03, 0.44)], 0.016 - i * 0.003))), 'arte-pano')],
  corvo: () => [...flask('arte-noite', 'arte-ferro'), part(join(plate([[0, 0.3], [0.06, 0.12], [0.05, -0.12], [0, -0.26], [-0.05, -0.12], [-0.06, 0.12]], 0.016).rotateZ(0.6).translate(-0.27, 0.12, 0.08), tube([v(-0.13, -0.09, 0.1), v(-0.27, 0.12, 0.1), v(-0.42, 0.34, 0.1)], 0.01)), 'arte-noite')],
  // ---- o que se come
  pao: () => [part(join(new SphereGeometry(0.4, 22, 12).scale(1, 0.56, 0.7).translate(0, -0.05, 0)), 'arte-cobre'), part(join(...[-0.18, 0, 0.18].map((x) => tube([v(x - 0.07, 0.1, 0.2), v(x, 0.2, 0.04), v(x + 0.08, 0.13, -0.14)], 0.026))), 'arte-osso'), part(join(disc(0.44, -0.28)), 'arte-couro')],
  caldo: () => [part(join(bowl(0.4, 0.3)), 'arte-couro'), part(join(disc(0.355, -0.02)), 'arte-rubi'), part(join(tube([v(-0.2, 0, 0.1), v(-0.05, 0.05, 0.02), v(0.12, 0, -0.1), v(0.26, 0.04, -0.06)], 0.032), tube([v(-0.1, 0, -0.16), v(0.02, 0.045, 0.04), v(0.1, 0, 0.2)], 0.025)), 'arte-osso'), part(join(tube([v(0.12, 0.02, 0), v(0.3, 0.26, 0), v(0.42, 0.42, 0)], 0.02)), 'arte-ferro')],
  torta: () => [part(join(turned([[0.001, -0.16], [0.34, -0.16], [0.42, 0.02], [0.39, 0.05]], 28)), 'arte-couro'), part(join(disc(0.38, 0.03)), 'arte-rubi'), part(join(...[-0.2, 0, 0.2].flatMap((k) => { const w = Math.sqrt(0.38 ** 2 - k * k) * 2; return [new BoxGeometry(w, 0.025, 0.055).translate(0, 0.06, k), new BoxGeometry(0.055, 0.025, w).translate(k, 0.08, 0)]; }), new TorusGeometry(0.39, 0.035, 6, 34).rotateX(Math.PI / 2).translate(0, 0.05, 0)), 'arte-ouro')],
  guisado: () => [part(join(bowl(0.36, 0.34), new TorusGeometry(0.36, 0.022, 6, 30).rotateX(Math.PI / 2).translate(0, 0.02, 0), new TorusGeometry(0.33, 0.014, 5, 26, Math.PI).translate(0, 0.04, 0)), 'arte-ferro'), part(join(disc(0.32, -0.03)), 'arte-cobre'), part(join(new CapsuleGeometry(0.036, 0.3, 3, 8).rotateZ(0.7).translate(0.06, 0.12, 0.06), ...[[0.16, 0.27], [0.21, 0.22]].map(([x, y]) => new SphereGeometry(0.055, 10, 8).translate(x!, y!, 0.06))), 'arte-osso')],
  peixe: () => [part(join(new SphereGeometry(0.3, 20, 12).scale(1.05, 0.42, 0.26), plate([[0.26, 0], [0.46, 0.17], [0.41, 0], [0.46, -0.17]], 0.03), plate([[-0.08, 0.1], [0.04, 0.24], [0.14, 0.09]], 0.02)), 'arte-cobre'), part(join(tube([v(-0.5, -0.03), v(0, 0, 0.0), v(0.52, 0.02)], 0.014)), 'arte-couro'), part(join(new SphereGeometry(0.024, 8, 6).translate(-0.2, 0.03, 0.055)), 'arte-lua')],
  // ---- o que os caídos deixam
  retalho: () => [part(join(plate([[-0.26, 0.34], [0.26, 0.34], [0.24, -0.1], [0.14, -0.02], [0.09, -0.3], [-0.02, -0.12], [-0.1, -0.36], [-0.17, -0.06], [-0.25, -0.18]], 0.025)), 'arte-rubi'), part(join(new CylinderGeometry(0.022, 0.022, 0.72, 8).rotateZ(Math.PI / 2).translate(0, 0.37, 0), plate([[-0.26, 0.3], [0.26, 0.3], [0.255, 0.24], [-0.255, 0.24]], 0.04)), 'arte-cobre')],
  ponta: () => [part(join(plate([[0, 0.46], [0.11, 0.1], [0.045, -0.04], [-0.045, -0.04], [-0.11, 0.1]], 0.035)), 'arte-gelo'), part(join(new CylinderGeometry(0.045, 0.035, 0.36, 10).translate(0, -0.2, 0), new TorusGeometry(0.055, 0.016, 5, 16).rotateX(Math.PI / 2).translate(0, -0.05, 0)), 'arte-ferro')],
  placa: () => [part(join(plate([[-0.3, 0.3], [0.04, 0.34], [-0.02, 0.1], [0.08, -0.04], [-0.02, -0.34], [-0.24, -0.22]], 0.06), plate([[0.1, 0.33], [0.3, 0.27], [0.25, -0.2], [0.05, -0.34], [0.15, -0.03], [0.05, 0.11]], 0.06).rotateZ(-0.08)), 'arte-ferro'), part(join(...[[-0.22, 0.22], [0.23, 0.2], [-0.17, -0.18], [0.17, -0.2]].map(([x, y]) => new SphereGeometry(0.034, 10, 6).translate(x!, y!, 0.05))), 'arte-ouro')],
  presa: () => [part(join(tube([v(-0.1, 0.24), v(0.02, 0.06, 0.02), v(0.06, -0.14, 0.02), v(0, -0.32)], 0.07), new ConeGeometry(0.07, 0.2, 10).rotateZ(Math.PI + 0.32).translate(-0.045, -0.4, 0)), 'arte-osso'), part(join(new SphereGeometry(0.1, 12, 8).scale(1, 0.7, 1).translate(-0.12, 0.3, 0)), 'arte-rubi')],
  pluma: () => [part(join(...Array.from({ length: 11 }, (_, i) => { const y = 0.38 - i * 0.065, w = 0.17 * Math.sin(Math.PI * Math.min(1, (i + 1.4) / 12)); return plate([[0, y + 0.06], [w, y - 0.02], [w * 0.8, y - 0.07], [0, y - 0.02], [-w * 0.8, y - 0.07], [-w, y - 0.02]], 0.014); })), 'arte-prata'), part(join(tube([v(0, 0.44, 0.012), v(0.01, 0, 0.012), v(-0.05, -0.46, 0.012)], 0.014)), 'arte-lua')],
  selo: () => [part(join(new CylinderGeometry(0.34, 0.34, 0.09, 10).rotateX(Math.PI / 2)), 'arte-cobre'), part(join(new TorusGeometry(0.27, 0.022, 6, 34).translate(0, 0, 0.05), ...[[0, -0.16, 0.2], [0, -0.05, 0.15], [0, 0.05, 0.1], [0, 0.13, 0.055]].map(([x, y, w]) => new BoxGeometry(w! * 1.6, 0.07, 0.05).translate(x!, y!, 0.055))), 'arte-ouro')],
  // ---- amuletos
  dente: () => [part(join(cord(0.05, 0.16)), 'arte-couro'), part(join(tube([v(0, 0.16), v(0.03, 0, 0.02), v(-0.02, -0.18, 0.02), v(-0.15, -0.36, 0)], 0.05), new ConeGeometry(0.05, 0.16, 8).rotateZ(2.45).translate(-0.19, -0.41, 0)), 'arte-osso'), part(join(new CylinderGeometry(0.075, 0.066, 0.12, 12).translate(0, 0.17, 0), new TorusGeometry(0.036, 0.012, 5, 14).translate(0, 0.25, 0), ...[-1, 1].map((s) => new SphereGeometry(0.034, 8, 6).translate(s * 0.13, 0.25, 0.01))), 'arte-prata')],
  ambar: () => [part(join(cord(0.05, 0.2)), 'arte-couro'), part(join(new IcosahedronGeometry(0.21, 1).scale(0.86, 1.15, 0.6).translate(0, -0.1, 0)), 'arte-ambar'), part(join(plate([[0, 0.12], [0.075, 0.02], [0.05, -0.02], [0.09, -0.06], [0, -0.17], [-0.09, -0.06], [-0.05, -0.02], [-0.075, 0.02]], 0.02).rotateZ(0.3).translate(0, -0.1, 0.14)), 'arte-folha'), part(join(new TorusGeometry(0.21, 0.026, 6, 30).scale(0.92, 1.2, 1).translate(0, -0.1, 0), new TorusGeometry(0.036, 0.013, 5, 14).translate(0, 0.19, 0), ...around(6, (a) => new SphereGeometry(0.03, 7, 5).translate(Math.sin(a) * 0.2, -0.1 + Math.cos(a) * 0.255, 0.02))), 'arte-ouro')],
  estilhaco: () => [part(join(cord(0.06, 0.2, 0.3)), 'arte-prata'), part(join(new OctahedronGeometry(1, 0).scale(0.09, 0.36, 0.07).translate(0, -0.14, 0), new OctahedronGeometry(1, 0).scale(0.055, 0.22, 0.05).rotateZ(0.42).translate(-0.12, -0.05, 0), new OctahedronGeometry(1, 0).scale(0.055, 0.2, 0.05).rotateZ(-0.5).translate(0.12, -0.04, 0), new OctahedronGeometry(1, 0).scale(0.03, 0.12, 0.03).rotateZ(0.9).translate(-0.17, 0.06, 0)), 'arte-gelo'), part(join(...([-1, 1] as const).map((s) => plate([[0, 0.02], [s * 0.1, 0.1], [s * 0.26, 0.15], [s * 0.21, 0.08], [s * 0.24, 0.04], [s * 0.15, 0.02], [s * 0.16, -0.03], [0, -0.05]], 0.03).translate(0, 0.12, 0)), new SphereGeometry(0.045, 10, 8).translate(0, 0.13, 0.03)), 'arte-prata')],
  // ---- anéis
  cobre: () => [part(join(band(0.3, 0.05, 0.1), ...around(16, (a) => new SphereGeometry(0.022, 6, 5).translate(Math.sin(a) * 0.352, Math.cos(a) * 0.352, 0))), 'arte-cobre'), part(join(new TorusGeometry(0.35, 0.014, 5, 40).translate(0, 0, 0.075), new TorusGeometry(0.35, 0.014, 5, 40).translate(0, 0, -0.075)), 'arte-ouro')],
  sal: () => [part(join(band(0.27, 0.036, 0.07).translate(0, -0.08, 0), ...[0.5, -0.5].map((a) => new CapsuleGeometry(0.024, 0.13, 2, 6).rotateZ(a).translate(Math.sin(-a) * 0.17, 0.2, 0))), 'arte-prata'), part(join(new BoxGeometry(0.2, 0.2, 0.2).rotateY(0.5).rotateX(0.3).translate(0, 0.27, 0), new BoxGeometry(0.12, 0.12, 0.12).rotateY(1.1).translate(0.12, 0.2, 0.05), new BoxGeometry(0.1, 0.1, 0.1).rotateZ(0.4).translate(-0.12, 0.2, 0.02), new BoxGeometry(0.075, 0.075, 0.075).rotateX(0.7).translate(0.05, 0.4, 0.03)), 'arte-sal')],
  vigilia: () => [part(join(band(0.28, 0.045, 0.085).translate(0, -0.08, 0)), 'arte-noite'), part(join(new TorusGeometry(0.15, 0.03, 6, 26).scale(1.25, 0.72, 1).translate(0, 0.25, 0.02), ...around(8, (a) => new ConeGeometry(0.026, 0.1, 5).translate(0, 0.17, 0).rotateZ(a).scale(1.2, 0.78, 1).translate(0, 0.25, 0))), 'arte-ouro'), part(join(new SphereGeometry(0.11, 16, 12).scale(1.12, 0.72, 0.8).translate(0, 0.25, 0.02)), 'arte-lua'), part(join(new SphereGeometry(0.045, 10, 8).scale(0.6, 1.3, 0.6).translate(0, 0.25, 0.095)), 'arte-noite')],
  // ---- armaduras
  viagem: () => cuirass({ chest: 'arte-couro', trim: 'arte-ferro', under: 'arte-pano', bulk: 0, rows: 0, pads: 1 }),
  lamelar: () => cuirass({ chest: 'arte-noite', trim: 'arte-prata', under: 'arte-pano', bulk: 0.04, rows: 5, pads: 2 }),
  noturna: () => [...cuirass({ chest: 'arte-ferro', trim: 'arte-noite', under: 'arte-pano', bulk: 0.1, rows: 3, pads: 3 }), part(join(moon(0.075, 0.42, 0.03).translate(0, 0.13, 0.25), ...[[0.12, 0.2], [-0.13, 0.06], [0.1, -0.02], [-0.09, 0.22]].map(([x, y]) => new OctahedronGeometry(0.02, 0).translate(x!, y!, 0.245))), 'arte-lua')],
  // ---- encaixes: uma pedra num engaste, e o que ela faz em volta
  eco: () => [part(join(...claw(0.2)), 'arte-prata'), part(join(new SphereGeometry(0.11, 16, 12)), 'arte-lua'), part(join(new TorusGeometry(0.29, 0.016, 5, 40), new TorusGeometry(0.38, 0.012, 5, 46), new TorusGeometry(0.46, 0.008, 5, 50)), 'arte-noite')],
  sede: () => [part(join(...claw(0.19)), 'arte-ouro'), part(join(new SphereGeometry(0.16, 16, 12).translate(0, -0.04, 0), new ConeGeometry(0.135, 0.26, 16).translate(0, 0.16, 0)), 'arte-rubi'), part(join(...[0, 1, 2].map((i) => tube([v(-0.1 + i * 0.1, -0.2, 0), v(-0.13 + i * 0.13, -0.32, 0.02), v(-0.11 + i * 0.11, -0.44 + (i % 2) * 0.06, 0)], 0.018))), 'arte-ouro')],
  mare: () => [part(join(...claw(0.23)), 'arte-prata'), part(join(tube(Array.from({ length: 40 }, (_, i) => { const a = i * 0.42, r = 0.03 + i * 0.0045; return v(Math.cos(a) * r, Math.sin(a) * r, 0.05 - i * 0.002); }), 0.026, false, 120)), 'arte-mar'), part(join(moon(0.42, 0.3, 0.03).rotateZ(-0.6)), 'arte-lua')],
  vendaval: () => [part(join(...claw(0.15)), 'arte-prata'), part(join(new OctahedronGeometry(0.11, 0).scale(1, 1, 0.7)), 'arte-sal'), part(join(...around(3, (a) => tube([v(0.17, 0.02), v(0.32, 0.12, 0.05), v(0.36, 0.3, 0), v(0.24, 0.41, -0.05), v(0.13, 0.36, -0.02)], 0.022).rotateZ(a))), 'arte-fita')],
  bigorna: () => [part(join(plate([[-0.4, 0.16], [0.24, 0.16], [0.44, 0.1], [0.24, 0.0], [0.1, -0.04], [0.09, -0.16], [0.22, -0.28], [0.22, -0.34], [-0.22, -0.34], [-0.22, -0.28], [-0.09, -0.16], [-0.1, -0.04], [-0.26, 0.0], [-0.4, 0.05]], 0.2)), 'arte-ferro'), part(join(new BoxGeometry(0.64, 0.024, 0.22).translate(-0.08, 0.175, 0)), 'arte-prata'), part(join(new OctahedronGeometry(0.09, 0).translate(-0.02, 0.33, 0), new OctahedronGeometry(0.03, 0).translate(0.13, 0.27, 0.05), new OctahedronGeometry(0.024, 0).translate(-0.17, 0.29, -0.04)), 'arte-ambar')],
  // Um corvo de asas abertas, pousado na pedra: vê o golpe antes dele.
  pressagio: () => [part(join(...claw(0.17)).translate(0, -0.2, 0), 'arte-prata'), part(join(new OctahedronGeometry(0.12, 0).scale(1, 1.1, 0.8)).translate(0, -0.2, 0), 'arte-rubi'), part(join(new SphereGeometry(0.1, 14, 10).scale(0.8, 1.35, 0.8).translate(0, 0.1, 0.02), new SphereGeometry(0.068, 12, 10).translate(0, 0.28, 0.05), ...[-1, 1].map((s) => plate([[0, 0.16], [s * 0.13, 0.3], [s * 0.3, 0.34], [s * 0.47, 0.46], [s * 0.42, 0.24], [s * 0.35, 0.27], [s * 0.36, 0.06], [s * 0.27, 0.18], [s * 0.24, -0.07], [s * 0.16, 0.1], [s * 0.11, -0.1], [0, 0.02]], 0.03)), new ConeGeometry(0.07, 0.2, 4).scale(1, 1, 0.4).rotateX(Math.PI).translate(0, -0.08, -0.05)), 'arte-noite'), part(join(new ConeGeometry(0.026, 0.13, 6).rotateX(1.75).translate(0, 0.27, 0.16)), 'arte-ouro')],
  zenite: () => [part(join(...claw(0.18)), 'arte-ouro'), part(join(new SphereGeometry(0.13, 18, 14)), 'arte-lua'), part(join(...around(12, (a, i) => new ConeGeometry(0.028, i % 2 ? 0.14 : 0.24, 5).translate(0, i % 2 ? 0.31 : 0.36, 0).rotateZ(a))), 'arte-ouro'), part(join(new TorusKnotGeometry(0.25, 0.008, 90, 5, 2, 7)), 'arte-noite')],
};

/**
 * A noite que fica atrás dele: um miolo alto e anéis em volta, de dentro para fora. Quem mostra dissolve cada anel mais que o anterior,
 * para ela não ter beira.
 */
export const backdrop = (): Mesh[] => [0, 0.62, 0.72, 0.82, 0.92, 1.02].map((r, i) => part(bare(i ? new RingGeometry(r, r + 0.1, 48, 1) : new CircleGeometry(0.62, 48)).scale(0.92, 1.08, 1), 'vitrine-fundo'));
/** O modelo de um item. Monta na hora: quem mostra guarda. */
export function gear(id: ItemId | Good | Loot | 'luar'): Group { return new Group().add(...ART[id]()); }
