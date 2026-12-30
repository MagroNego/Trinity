/** As peças com que se monta o que gira na vitrine: chapas, tubos, tigelas, frascos e aros, e as tintas de cada matéria. */
import { BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from '../engine';
import { part } from './lamps';

export const metal = (color: string, core: string, glow = 0.25): AsciiMaterialDef => ({ glyphs: '=o8', color, core, ink: [0.42, 1], gamma: 1.2, variety: 0, contour: 1, crease: 0.55, glow });
export const stone = (color: string, core: string, glow: number): AsciiMaterialDef => ({ glyphs: '+x8', color, core, ink: [0.5, 1], gamma: 1.1, variety: 0, contour: 0.7, crease: 0.5, glow });
export const cloth = (color: string): AsciiMaterialDef => ({ glyphs: '+xX', color, ink: [0.4, 0.95], gamma: 1.2, variety: 0, contour: 0.9, crease: 0.4 });

export const bare = (g: BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (n !== 'position' && n !== 'normal') f.deleteAttribute(n); return f; };
export const join = (...all: BufferGeometry[]) => mergeGeometries(all.map(bare));
export const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
export const tube = (pts: readonly Vector3[], r: number, closed = false, n = 48) => new TubeGeometry(new CatmullRomCurve3([...pts], closed), n, r, 6, closed);
export const around = (n: number, make: (a: number, i: number) => BufferGeometry) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2, i));
/** Uma placa recortada, com um pouco de grossura. */
export const plate = (pts: readonly (readonly [number, number])[], depth = 0.05, holes: readonly Path[] = []) => { const s = new Shape(pts.map(([x, y]) => new Vector2(x, y))); s.holes.push(...holes); return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -depth / 2); };
/** O cordão de um amuleto: sobe das duas pontas do pingente e some atrás do pescoço que não está ali. */
export const cord = (x: number, y: number, wide = 0.34) => tube([v(-x, y), v(-wide, y + 0.24, 0.02), v(-wide * 0.8, 0.5, -0.06), v(0, 0.58, -0.14), v(wide * 0.8, 0.5, -0.06), v(wide, y + 0.24, 0.02), v(x, y)], 0.014);
/** Uma crescente em pé: dois arcos. */
export const moon = (r: number, thin: number, depth: number) => { const s = new Shape(); s.absarc(0, 0, r, 0.5, Math.PI * 2 - 0.5, false); s.absarc(r * thin, 0, r * 0.82, Math.PI * 2 - 0.75, 0.75, true); return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 28 }).translate(0, 0, -depth / 2); };
/** Um engaste de foice: o aro onde a pedra entra, com quatro garras. */
export const claw = (r: number) => [new TorusGeometry(r, 0.032, 6, 26), ...around(4, (a) => new CapsuleGeometry(0.022, 0.13, 2, 6).rotateX(0.5).translate(0, r - 0.02, 0.07).rotateZ(a + Math.PI / 4))];
export const band = (r: number, thick: number, wide: number) => { const p: Vector2[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; p.push(new Vector2(r + thick * Math.cos(a), wide * Math.sin(a))); } return new LatheGeometry(p, 40).rotateX(Math.PI / 2); };

/** Uma roda dentada, recortada numa chapa só. */
export const wheel = (r: number, teeth: number, hole: number, deep: number) => plate(Array.from({ length: teeth * 4 }, (_, i) => { const a = ((i + 0.5) / (teeth * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.8; return [Math.sin(a) * q, Math.cos(a) * q] as const; }), deep, hole ? [new Path().absarc(0, 0, hole, 0, Math.PI * 2, true)] : []);
/** Um dente de javali: meia-lua que engrossa na raiz. */
export const fang = (size: number) => join(...Array.from({ length: 12 }, (_, i) => { const a = -0.5 + i * 0.19, r = 0.36 * size; return new SphereGeometry((0.082 - 0.0058 * i) * size, 9, 7).translate(Math.cos(a) * r - r * 0.6, Math.sin(a) * r - r * 0.25, 0); }));

/** Um corpo torneado: raio e altura, de baixo para cima. */
export const turned = (pts: readonly (readonly [number, number])[], n = 22) => new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), n);
/** Um frasco de barriga redonda, com o que tem dentro e a rolha. */
export const flask = (liquid: string, glass = 'arte-prata') => [part(join(turned([[0.001, -0.36], [0.2, -0.36], [0.27, -0.2], [0.24, -0.02], [0.12, 0.1]])), liquid), part(join(turned([[0.12, 0.1], [0.085, 0.16], [0.08, 0.3], [0.11, 0.33], [0.11, 0.36]]), new TorusGeometry(0.275, 0.014, 5, 30).rotateX(Math.PI / 2).translate(0, -0.2, 0)), glass), part(join(new CylinderGeometry(0.07, 0.06, 0.13, 10).translate(0, 0.41, 0)), 'arte-couro')];
export const bowl = (r: number, deep: number) => turned([[0.001, -deep], [r * 0.5, -deep], [r * 0.86, -deep * 0.5], [r, 0.02], [r * 0.93, 0.02], [r * 0.8, -deep * 0.42]], 26);
export const disc = (r: number, y: number) => new CylinderGeometry(r, r, 0.02, 26).translate(0, y, 0);
