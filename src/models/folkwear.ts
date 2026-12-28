/** O que toda gente veste e segura, para o alfaiate montar um morador: rosto, cinto, mangas, barba, capa e o jeito de ficar de pé. */
import { type BufferGeometry, CylinderGeometry, type Object3D, OctahedronGeometry, TorusGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import type { Stance } from './moves';
import { ball, box, dome, type Outfit, type Tailor } from './tailor';

export { ball, box, dome };
export const cloth = (color: string, glow = 0.06): AsciiMaterialDef => ({ glyphs: '+xX', color, ink: [0.4, 1], variety: 0, crease: 0.35, glow });
export const up = new Vector3(0, 1, 0), H = 'DEF-head', CHEST = 'DEF-spine003', HIPS = 'DEF-hips';
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
export const tube = (top: number, low: number, h: number, sides = 14, open = false) => new CylinderGeometry(top, low, h, sides, 1, open).deleteAttribute('uv') as BufferGeometry;
export const torus = (r: number, thick: number, sides = 20) => new TorusGeometry(r, thick, 5, sides).deleteAttribute('uv') as BufferGeometry;
export const gem = (x: number, y: number, z: number, r: number) => (new OctahedronGeometry(r, 0).deleteAttribute('uv') as BufferGeometry).scale(1, 1.4, 0.8).translate(x, y, z);
export const both = (sew: (s: 1 | -1, side: 'L' | 'R') => void) => { sew(1, 'L'); sew(-1, 'R'); };
export const face = (t: Tailor, brow = 'gente-cabelo') => {
  t.rigid(H, 'gente-cabelo', box(-0.038, 1.705, 0.112, 0.03, 0.03, 0.02), box(0.038, 1.705, 0.112, 0.03, 0.03, 0.02));
  t.rigid(H, brow, box(-0.04, 1.737, 0.114, 0.046, 0.012, 0.016), box(0.04, 1.737, 0.114, 0.046, 0.012, 0.016));
};
export const belt = (t: Tailor, material: string, y = 1.03, width = 0.05) => t.band({ material, center: v(0, y, 0), normal: up, width, lift: 0.022, reach: 0.34 });
/** Manga larga, do cotovelo ao pulso, com a barra de outra cor. */
export const sleeves = (t: Tailor, wide: number, material: string, trim: string) => both((s, side) => {
  const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), long = a.distanceTo(b);
  t.rigid(`DEF-forearm${side}`, material, tube(wide, 0.06, long, 14, true).rotateZ((-s * Math.PI) / 2).translate((a.x + b.x) / 2, a.y - wide * 0.25, a.z));
  t.rigid(`DEF-forearm${side}`, trim, torus(wide, 0.012, 18).rotateY(Math.PI / 2).translate(b.x - s * 0.006, a.y - wide * 0.25, a.z));
});
export const beard = (t: Tailor, material: string, long: number) => t.rigid(H, material, ball(0, 1.625, 0.074, 0.078, 0.052, 0.052), ...Array.from({ length: Math.round(long / 0.06) }, (_, i) => ball(0, 1.585 - i * 0.052, 0.094 + 0.004 * i, 0.062 * (1 - (0.7 * i * 0.06) / long), 0.044, 0.04)));

export interface Body { bulk: number; size?: number; skin?: string; /** O que cobre o tronco, os braços, as pernas e os pés. */ chest: string; arms: string; legs: string; feet?: string; wear: (t: Tailor) => void; cape?: Outfit['cape']; /** Onde ficam as mãos, e o gesto que faz de vez em quando. */ pose: Stance; act: Partial<Stance>; holds?: () => Object3D }
export const cape = (cloth_: string, trim: string, length: number, width: number): NonNullable<Outfit['cape']> => ({ cloth: cloth_, trim, length, width, away: 0.07, ragged: 0 });
/** De pé, pés juntos, queixo um pouco erguido: a câmera olha de cima, e o rosto precisa aparecer. */
export const stand = (grip: Stance['grip'], way: Stance['way'], free: Stance['grip'], more: Partial<Stance> = {}): Stance => ({
  hips: [0, 0.05, 0.03], turn: [0, 0, 0], bend: [-0.03, 0, 0], look: [-0.3, 0, 0], left: [0.095, 0, 0.03, 0.2], right: [-0.1, 0, -0.01, -0.28], grip, way, edge: [1, 0, 0], free, ...more,
});

