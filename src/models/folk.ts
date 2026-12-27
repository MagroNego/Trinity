/**
 * A gente do refúgio: quem vende, quem ensina e quem guarda a porta da torre. O mesmo humanoide dos outros, sem armadura, cada um com o seu
 * ofício na roupa e nas mãos. Ficam no lugar, respiram, e viram o rosto para quem chega perto.
 */
import { AnimationMixer, type BufferGeometry, CylinderGeometry, Group, type Object3D, OctahedronGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { clipOf, type Model } from './cast';
import { part } from './lamps';
import { arm, choreographer, type Stance } from './moves';
import { ball, box, dome, dress, type Outfit, type Tailor } from './tailor';

export const FOLK_IDS = ['mirela', 'bastiao', 'noa', 'firmina', 'celeste', 'tobias'] as const;
export type FolkId = (typeof FOLK_IDS)[number];

const cloth = (color: string, glow = 0.06): AsciiMaterialDef => ({ glyphs: '+xX', color, ink: [0.4, 1], variety: 0, crease: 0.35, glow });
export const FOLK_MATERIALS: Record<string, AsciiMaterialDef> = {
  'gente-pele': { glyphs: '=o0', color: '#e0b592', ink: [0.5, 1], gamma: 0.9, variety: 0, crease: 0.2 },
  'gente-pele-escura': { glyphs: '=o0', color: '#a87452', ink: [0.48, 1], gamma: 0.9, variety: 0, crease: 0.2 },
  'gente-cabelo': { glyphs: '~s8', color: '#5e4032', ink: [0.45, 1], variety: 0, contour: 0.8, crease: 0 },
  'gente-grisalho': { glyphs: '~s8', color: '#cfd2dc', ink: [0.5, 1], variety: 0, contour: 0.8, crease: 0.2 },
  'gente-vinho': cloth('#a5405a'), 'gente-musgo': cloth('#7c9a5e'), 'gente-azul': cloth('#5f86cc', 0.12), 'gente-linho': cloth('#efe6d2'),
  'gente-couro': { glyphs: '=x#', color: '#9a6c49', ink: [0.42, 0.96], variety: 0, contour: 0.8, crease: 0.35 },
  'gente-ferro': { glyphs: '=o8', color: '#b4bdcc', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.2 },
  'gente-ouro': { glyphs: '=8', color: '#f3c867', core: '#fff0c0', ink: [0.72, 1], variety: 0, contour: 0, crease: 0, glow: 0.35 },
};

const up = new Vector3(0, 1, 0), H = 'DEF-head', CHEST = 'DEF-spine003', HIPS = 'DEF-hips';
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const tube = (top: number, low: number, h: number, sides = 14, open = false) => new CylinderGeometry(top, low, h, sides, 1, open).deleteAttribute('uv') as BufferGeometry;
const torus = (r: number, thick: number, sides = 20) => new TorusGeometry(r, thick, 5, sides).deleteAttribute('uv') as BufferGeometry;
const gem = (x: number, y: number, z: number, r: number) => (new OctahedronGeometry(r, 0).deleteAttribute('uv') as BufferGeometry).scale(1, 1.4, 0.8).translate(x, y, z);
const both = (sew: (s: 1 | -1, side: 'L' | 'R') => void) => { sew(1, 'L'); sew(-1, 'R'); };
const face = (t: Tailor, brow = 'gente-cabelo') => {
  t.rigid(H, 'gente-cabelo', box(-0.038, 1.705, 0.112, 0.03, 0.03, 0.02), box(0.038, 1.705, 0.112, 0.03, 0.03, 0.02));
  t.rigid(H, brow, box(-0.04, 1.737, 0.114, 0.046, 0.012, 0.016), box(0.04, 1.737, 0.114, 0.046, 0.012, 0.016));
};
const belt = (t: Tailor, material: string, y = 1.03, width = 0.05) => t.band({ material, center: v(0, y, 0), normal: up, width, lift: 0.022, reach: 0.34 });
/** Manga larga, do cotovelo ao pulso, com a barra de outra cor. */
const sleeves = (t: Tailor, wide: number, material: string, trim: string) => both((s, side) => {
  const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), long = a.distanceTo(b);
  t.rigid(`DEF-forearm${side}`, material, tube(wide, 0.06, long, 14, true).rotateZ((-s * Math.PI) / 2).translate((a.x + b.x) / 2, a.y - wide * 0.25, a.z));
  t.rigid(`DEF-forearm${side}`, trim, torus(wide, 0.012, 18).rotateY(Math.PI / 2).translate(b.x - s * 0.006, a.y - wide * 0.25, a.z));
});
const beard = (t: Tailor, material: string, long: number) => t.rigid(H, material, ball(0, 1.625, 0.074, 0.078, 0.052, 0.052), ...Array.from({ length: Math.round(long / 0.06) }, (_, i) => ball(0, 1.585 - i * 0.052, 0.094 + 0.004 * i, 0.062 * (1 - (0.7 * i * 0.06) / long), 0.044, 0.04)));

interface Body { bulk: number; size?: number; skin?: string; /** O que cobre o tronco, os braços, as pernas e os pés. */ chest: string; arms: string; legs: string; feet?: string; wear: (t: Tailor) => void; cape?: Outfit['cape']; /** Onde ficam as mãos, e o gesto que faz de vez em quando. */ pose: Stance; act: Partial<Stance>; holds?: () => Object3D }
const cape = (cloth_: string, trim: string, length: number, width: number): NonNullable<Outfit['cape']> => ({ cloth: cloth_, trim, length, width, away: 0.07, ragged: 0 });
/** De pé, pés juntos, queixo um pouco erguido: a câmera olha de cima, e o rosto precisa aparecer. */
const stand = (grip: Stance['grip'], way: Stance['way'], free: Stance['grip'], more: Partial<Stance> = {}): Stance => ({
  hips: [0, 0.05, 0.03], turn: [0, 0, 0], bend: [-0.03, 0, 0], look: [-0.3, 0, 0], left: [0.095, 0, 0.03, 0.2], right: [-0.1, 0, -0.01, -0.28], grip, way, edge: [1, 0, 0], free, ...more,
});

const BODIES: Readonly<Record<FolkId, Body>> = {
  // Ourives: vestido comprido, xale claro, coque preso com um alfinete e ouro em tudo.
  mirela: {
    bulk: 0.88, chest: 'gente-vinho', arms: 'gente-vinho', legs: 'gente-vinho',
    wear(t) {
      face(t);
      t.rigid(H, 'gente-cabelo', dome(0, 1.73, -0.026, 0.126, [0.96, 1.02, 1], 0.46), ball(0, 1.68, -0.066, 0.11, 0.12, 0.07), ball(0, 1.87, -0.08, 0.072, 0.064, 0.068), ...[-1, 1].map((q) => ball(q * 0.096, 1.7, 0.028, 0.026, 0.07, 0.05)));
      t.rigid(H, 'gente-ouro', tube(0.008, 0.008, 0.24, 6).rotateZ(1.2).translate(0, 1.868, -0.075), ball(0.112, 1.91, -0.075, 0.02, 0.02, 0.02), ...[-1, 1].flatMap((s) => [torus(0.026, 0.008, 12).translate(s * 0.108, 1.63, 0.012), gem(s * 0.108, 1.59, 0.014, 0.014)]));
      t.skirt('gente-vinho', 0.03, 1.9, { gap: 0.02, flare: 0.86 });
      t.skirt('gente-ouro', 1.9, 1.98, { lift: 0.002, gap: 0.02, flare: 0.86 });
      belt(t, 'gente-ouro', 1.04, 0.034);
      // O xale: duas pontas na frente e a volta nos ombros.
      t.rigid(CHEST, 'gente-linho', tube(0.13, 0.225, 0.13, 16, true).translate(0, 1.42, -0.012), ...[-1, 1].map((s) => box(s * 0.075, 1.27, 0.15, 0.075, 0.24, 0.022)));
      t.rigid(CHEST, 'gente-ouro', torus(0.088, 0.012).rotateX(1.25).translate(0, 1.44, 0.05), gem(0, 1.36, 0.155, 0.026));
      both((s, side) => { const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`); for (const k of [0.74, 0.88]) t.rigid(`DEF-forearm${side}`, 'gente-ouro', torus(0.047, 0.009, 14).rotateY(Math.PI / 2).translate(a.x + (b.x - a.x) * k, a.y, a.z + s * 0)); });
    },
    pose: stand([-0.24, 1.14, 0.3], [0.2, 1, 0.2], [0.24, 1.03, 0.07]), act: { grip: [-0.19, 1.42, 0.3], look: [-0.34, -0.25, 0.12], bend: [-0.06, -0.12, 0] },
    holds: () => new Group().add(part(bare(torus(0.045, 0.012, 16).translate(0, 0.1, 0)), 'gente-ouro'), part(bare(gem(0, 0.155, 0, 0.026)), 'vidro-frio')),
  },
  // Armeiro: largo, braços de fora, avental de couro até a canela e um martelo que ele não larga.
  bastiao: {
    bulk: 1.3, size: 1.06, skin: 'gente-pele-escura', chest: 'gente-linho', arms: 'gente-pele-escura', legs: 'gente-couro',
    wear(t) {
      face(t, 'gente-cabelo');
      beard(t, 'gente-cabelo', 0.16);
      t.rigid(H, 'gente-cabelo', ball(0, 1.68, -0.07, 0.104, 0.09, 0.06));
      t.band({ material: 'gente-vinho', center: v(0, 1.775, -0.004), normal: up, width: 0.034, lift: 0.012, reach: 0.2 });
      t.rigid(CHEST, 'gente-couro', box(0, 1.28, 0.17, 0.28, 0.32, 0.03), ...[-1, 1].map((s) => box(s * 0.11, 1.45, 0.11, 0.04, 0.13, 0.05)));
      t.rigid(HIPS, 'gente-couro', box(0, 0.76, 0.2, 0.36, 0.6, 0.03));
      t.rigid(HIPS, 'gente-ferro', box(0, 0.47, 0.202, 0.37, 0.03, 0.034), ...[-1, 1].map((s) => ball(s * 0.12, 1.02, 0.21, 0.018, 0.018, 0.012)));
      t.skirt('gente-couro', 0.03, 0.7, { gap: 0.42 });
      belt(t, 'gente-couro', 1.03, 0.07);
      t.rigid(CHEST, 'gente-ferro', ...[-1, 1].map((s) => ball(s * 0.11, 1.42, 0.186, 0.018, 0.018, 0.012)));
      // Luva grossa na mão que segura o ferro quente.
      const a = t.joint('DEF-forearmL'), b = t.joint('DEF-handL');
      t.rigid('DEF-forearmL', 'gente-couro', tube(0.084, 0.066, a.distanceTo(b) * 0.55, 12).rotateZ(-Math.PI / 2).translate(a.x * 0.3 + b.x * 0.7, a.y, a.z));
    },
    pose: stand([-0.33, 1.04, 0.2], [-0.25, 0.9, -0.3], [0.33, 1.02, 0.08], { left: [0.14, 0, 0.04, 0.3], right: [-0.15, 0, -0.01, -0.35] }), act: { grip: [-0.3, 1.12, 0.26], way: [-0.3, 0.8, -0.5], bend: [-0.08, 0.14, 0], look: [-0.34, 0.2, 0] },
    holds: () => new Group().add(part(bare(tube(0.02, 0.022, 0.62, 8).translate(0, 0.22, 0)), 'gente-couro'), part(mergeGeometries([bare(box(0, 0.5, 0, 0.26, 0.12, 0.12)), bare(box(0.15, 0.5, 0, 0.05, 0.15, 0.15))]), 'gente-ferro')),
  },
  // Cravadora: túnica curta, óculos de lente na testa, cachecol e um cinto cheio de pedras.
  noa: {
    bulk: 0.86, size: 0.93, chest: 'gente-musgo', arms: 'gente-linho', legs: 'gente-couro',
    wear(t) {
      face(t);
      t.rigid(H, 'gente-cabelo', dome(0, 1.73, -0.026, 0.128, [0.98, 1.06, 1], 0.46), ...[[-0.09, 1.72, 0.05], [0.09, 1.72, 0.05], [-0.06, 1.84, 0.05], [0.05, 1.86, 0.02], [0, 1.85, -0.07], [0.1, 1.68, -0.05], [-0.1, 1.68, -0.05]].map(([x, y, z]) => ball(x!, y!, z!, 0.05, 0.046, 0.05)));
      t.band({ material: 'gente-couro', center: v(0, 1.79, -0.004), normal: up, width: 0.024, lift: 0.028, reach: 0.22 });
      for (const s of [-1, 1]) { t.rigid(H, 'gente-ouro', torus(0.036, 0.011, 14).translate(s * 0.045, 1.8, 0.136)); t.rigid(H, 'vidro-frio', ball(s * 0.045, 1.8, 0.134, 0.028, 0.028, 0.012)); }
      t.skirt('gente-musgo', 0.03, 0.74, { gap: 0.05, flare: 1.1 });
      t.skirt('gente-ouro', 0.74, 0.8, { lift: 0.002, gap: 0.05, flare: 1.1 });
      belt(t, 'gente-couro', 1.03, 0.06);
      t.rigid(CHEST, 'gente-linho', torus(0.1, 0.044, 18).rotateX(Math.PI / 2).scale(1, 0.9, 1).translate(0, 1.485, -0.004), box(0.08, 1.33, 0.155, 0.075, 0.26, 0.026).rotateZ(0.06));
      for (const [i, a] of [-0.9, -0.45, 0.5, 0.95].entries()) t.rigid(HIPS, i % 2 ? 'vidro-frio' : 'gente-ouro', gem(Math.sin(a) * 0.2, 0.97, Math.cos(a) * 0.185, 0.026));
      t.rigid(HIPS, 'gente-couro', box(-0.2, 0.92, 0.04, 0.07, 0.13, 0.11));
    },
    pose: stand([-0.14, 1.36, 0.3], [0.3, 0.9, 0.2], [0.11, 1.2, 0.32]), act: { grip: [-0.1, 1.56, 0.27], look: [-0.42, -0.1, -0.1], bend: [-0.05, -0.08, 0], free: [0.12, 1.24, 0.3] },
    holds: () => new Group().add(part(bare(tube(0.007, 0.01, 0.2, 6).translate(0, 0.08, 0)), 'gente-ferro'), part(bare(gem(0, 0.215, 0, 0.034)), 'vidro-frio')),
  },
  // Boticária: baixa e larga, lenço na cabeça, avental claro com bolsos, frascos na cintura e uma concha que não sai da mão.
  firmina: {
    bulk: 1.24, size: 0.92, skin: 'gente-pele-escura', chest: 'gente-musgo', arms: 'gente-linho', legs: 'gente-vinho',
    wear(t) {
      face(t, 'gente-grisalho');
      t.rigid(H, 'gente-grisalho', ball(0, 1.685, -0.062, 0.112, 0.1, 0.07));
      // O lenço: por cima da testa, com o nó e as duas pontas atrás.
      t.rigid(H, 'gente-vinho', dome(0, 1.735, -0.02, 0.134, [0.98, 0.94, 1.04], 0.5), ball(0, 1.69, -0.15, 0.04, 0.034, 0.03), ...[-1, 1].map((s) => box(s * 0.045, 1.61, -0.165, 0.05, 0.14, 0.02)));
      t.band({ material: 'gente-ouro', center: v(0, 1.77, -0.004), normal: up, width: 0.016, lift: 0.024, reach: 0.22 });
      t.skirt('gente-vinho', 0.03, 1.86, { gap: 0.02, flare: 0.92 });
      t.skirt('gente-linho', 0.03, 1.5, { lift: 0.014, gap: 0.5, flare: 0.94 });
      t.rigid(CHEST, 'gente-linho', box(0, 1.26, 0.17, 0.27, 0.3, 0.026), ...[-1, 1].map((s) => box(s * 0.1, 1.44, 0.115, 0.036, 0.14, 0.05)));
      belt(t, 'gente-couro', 1.03, 0.07);
      for (const [i, a] of [-1.05, -0.72, 0.72, 1.05].entries()) { const x = Math.sin(a) * 0.235, z = Math.cos(a) * 0.215; t.rigid(HIPS, ['vidro-quente', 'vidro-frio', 'gente-ouro', 'vidro-quente'][i]!, ball(x, 0.94, z, 0.034, 0.044, 0.034)); t.rigid(HIPS, 'gente-couro', tube(0.014, 0.014, 0.036, 6).translate(x, 0.996, z)); }
      t.rigid(HIPS, 'gente-couro', box(0.09, 0.8, 0.215, 0.12, 0.1, 0.03), box(-0.09, 0.8, 0.215, 0.12, 0.1, 0.03));
    },
    pose: stand([-0.26, 1.12, 0.3], [0.1, 0.9, 0.36], [0.27, 1.0, 0.2], { left: [0.13, 0, 0.03, 0.3], right: [-0.13, 0, -0.01, -0.32] }), act: { grip: [-0.16, 1.38, 0.3], way: [0.3, 0.7, 0.3], look: [-0.36, -0.2, 0.1], bend: [-0.02, -0.1, 0] },
    holds: () => new Group().add(part(bare(tube(0.012, 0.014, 0.52, 6).translate(0, 0.14, 0)), 'gente-couro'), part(bare(new SphereGeometry(0.062, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).deleteAttribute('uv').rotateX(-1.9).translate(0, 0.42, 0.03)), 'gente-ferro')),
  },
  // Irmã da igreja: hábito claro até o chão, manto azul por cima da cabeça e uma estrela de ouro no peito.
  celeste: {
    bulk: 0.92, chest: 'gente-linho', arms: 'gente-linho', legs: 'gente-linho', cape: cape('gente-azul', 'gente-ouro', 1.42, 1.15),
    wear(t) {
      face(t);
      t.skirt('gente-linho', 0.03, 1.98, { gap: 0.015, flare: 0.72 });
      t.skirt('gente-ouro', 1.98, 2.05, { lift: 0.002, gap: 0.015, flare: 0.72 });
      t.rigid(H, 'gente-linho', dome(0, 1.712, -0.006, 0.124, [0.96, 1.06, 1.05], 0.5));
      t.rigid(H, 'gente-azul', dome(0, 1.71, -0.026, 0.14, [0.98, 1.12, 1.04], 0.54), ball(0, 1.62, -0.075, 0.125, 0.16, 0.08));
      t.rigid(CHEST, 'gente-azul', tube(0.112, 0.225, 0.17, 16, true).translate(0, 1.45, -0.018));
      // A estola desce dos ombros até abaixo do joelho.
      for (const s of [-1, 1]) { t.rigid(CHEST, 'gente-azul', box(s * 0.07, 1.24, 0.152, 0.062, 0.36, 0.02)); t.rigid(HIPS, 'gente-azul', box(s * 0.07, 0.74, 0.185, 0.066, 0.62, 0.02)); t.rigid(HIPS, 'gente-ouro', box(s * 0.07, 0.42, 0.187, 0.07, 0.035, 0.022)); }
      belt(t, 'gente-ouro', 1.04, 0.032);
      t.rigid(CHEST, 'gente-ouro', gem(0, 1.33, 0.165, 0.036), gem(0, 1.33, 0.165, 0.036).translate(0, -1.33, 0).rotateZ(Math.PI / 2).translate(0, 1.33, 0));
      sleeves(t, 0.12, 'gente-linho', 'gente-ouro');
    },
    pose: stand([-0.045, 1.16, 0.27], [0.4, 1, 0.1], [0.055, 1.16, 0.27]), act: { look: [-0.05, 0, 0], bend: [0.08, 0, 0], grip: [-0.045, 1.2, 0.24], free: [0.055, 1.2, 0.24] },
  },
  // Porteiro da torre: capuz fundo, barba até o cinto e um cajado com a luz que mostra os degraus.
  tobias: {
    bulk: 1.02, size: 0.96, chest: 'gente-couro', arms: 'gente-couro', legs: 'gente-couro', cape: cape('gente-musgo', 'gente-linho', 1.3, 1.2),
    wear(t) {
      face(t, 'gente-grisalho');
      beard(t, 'gente-grisalho', 0.36);
      t.skirt('gente-linho', 0.03, 1.7, { gap: 0.06, flare: 0.78 });
      t.skirt('gente-couro', 0.03, 0.9, { lift: 0.014, gap: 0.16, flare: 0.86 });
      belt(t, 'gente-couro', 1.03, 0.07);
      t.rigid(H, 'gente-musgo', dome(0, 1.7, -0.026, 0.142, [0.98, 1.16, 1.06], 0.55), ball(0, 1.63, -0.08, 0.125, 0.15, 0.08));
      t.rigid(CHEST, 'gente-musgo', tube(0.11, 0.24, 0.17, 16, true).translate(0, 1.45, -0.016));
      t.rigid(HIPS, 'gente-ouro', torus(0.05, 0.009).translate(0.14, 0.95, 0.16), ...[-0.35, 0, 0.35].map((a) => box(0, -0.07, 0, 0.013, 0.12, 0.013).rotateZ(a).translate(0.14, 0.91, 0.17)));
      sleeves(t, 0.1, 'gente-couro', 'gente-linho');
    },
    pose: stand([-0.34, 1.14, 0.24], [0.02, 1, 0.03], [0.17, 1.04, 0.22], { bend: [0.07, 0, 0], look: [-0.36, 0, 0] }), act: { free: [0.05, 1.26, 0.26], bend: [0.1, -0.12, 0], look: [-0.4, -0.16, 0.06] },
    holds: () => new Group().add(
      part(mergeGeometries([bare(tube(0.018, 0.024, 2.0, 7).translate(0, -0.12, 0)), bare(torus(0.1, 0.016, 18).translate(0, 0.96, 0))]), 'gente-couro'),
      part(mergeGeometries([bare(tube(0.05, 0.05, 0.018, 8).translate(0, 1.0, 0)), bare(tube(0.05, 0.05, 0.018, 8).translate(0, 0.88, 0))]), 'gente-ouro'),
      part(bare(new SphereGeometry(0.042, 8, 6).deleteAttribute('uv').translate(0, 0.94, 0)), 'vidro-quente')),
  },
};

const outfit = (id: FolkId): Outfit => {
  const { bulk, skin = 'gente-pele', chest, arms, legs, feet = 'gente-couro', wear, cape: back } = BODIES[id];
  return {
    materials: { ...FOLK_MATERIALS, 'vidro-frio': {} as AsciiMaterialDef, 'vidro-quente': {} as AsciiMaterialDef },
    garment(bone, x, y) {
      if (/head|neck|hand|f_|thumb/.test(bone)) return skin;
      if (/upper_arm|forearm/.test(bone)) return Math.abs(x) < 0.24 ? chest : arms;
      if (/shoulder|spine|hips/.test(bone)) return y < 0.98 ? legs : chest;
      return y > 0.3 ? legs : feet;
    },
    ease: { 'gente-linho': 0.012, 'gente-vinho': 0.012, 'gente-musgo': 0.014, 'gente-couro': 0.014, 'gente-pele': 0, 'gente-pele-escura': bulk > 1.2 ? 0.022 : 0 },
    shape(at, bone) { if (/spine|hips/.test(bone)) { at.x *= 1 + (bulk - 1) * 0.6; at.z *= bulk; } },
    wear, cape: back,
  };
};

/** Quanto alguém vira o rosto e o corpo para quem chega, e de que distância começa a olhar. */
const HEAD = 0.9, BODY = 0.6, NOTICE = 5;
/** Segundos entre um gesto e o outro; no meio, só respira. */
const SPELL = 9;

export interface Person { id: FolkId; root: Object3D; /** Passa o tempo; olha para `hero` se ele estiver perto. */ update(dt: number, hero: { x: number; z: number }): void }

/** Monta uma pessoa em pé em `x`, `z`, virada para `heading`. Entra na engine na camada dos personagens. */
export function person(model: Model, id: FolkId, x: number, z: number, heading: number): Person {
  const { size = 1, pose, act, holds } = BODIES[id], root = clone(model.scene), clip = choreographer(root, clipOf(model, 'Idle_Loop'), clipOf(model, 'Idle_Torch_Loop'));
  const [bx, by, bz] = pose.bend!, [hx, hy, hz] = pose.hips!, [gx, gy, gz] = pose.grip, [fx, fy, fz] = pose.free!;
  // Enche o peito: o tronco sobe um pouco e as mãos vão junto.
  const full: Stance = { ...pose, hips: [hx, hy + 0.006, hz], bend: [bx - 0.028, by, bz], grip: [gx, gy + 0.012, gz], free: [fx, fy + 0.012, fz] }, doing: Stance = { ...pose, ...act };
  const life = clip(`${id}, no lugar`, [[0, pose], [1.4, full], [2.8, pose], [4.2, full], [5.4, pose], [6.3, doing], [7.6, doing], [SPELL, pose]], 20), dressed = dress(root, outfit(id));
  if (holds) arm(root, holds());
  root.scale.setScalar(size);
  root.position.set(x, 0, z);
  root.rotation.y = heading;
  const mixer = new AnimationMixer(root), neck = root.getObjectByName('DEF-neck')!, head = root.getObjectByName('DEF-head')!, twist = new Quaternion(), world = new Quaternion(), above = new Quaternion();
  mixer.clipAction(life).play();
  // Cada um respira no seu tempo.
  mixer.update((id.length * 2.3) % SPELL);
  let body = 0, gaze = 0;
  // O animador só escreve num osso quando a pose muda. Sem devolver a de antes, o giro somaria quadro a quadro, e a cabeça daria a volta.
  const turned = [neck, head].map((bone) => ({ bone, pose: bone.quaternion.clone() }));
  /** Vira um osso em volta do eixo do mundo, por cima da pose. */
  const look = (bone: Object3D, a: number) => { bone.parent!.getWorldQuaternion(above); bone.getWorldQuaternion(world).premultiply(twist.setFromAxisAngle(up, a)); bone.quaternion.copy(above.invert().multiply(world)); bone.updateMatrixWorld(true); };
  return {
    id, root,
    update(dt, hero) {
      const away = Math.hypot(hero.x - x, hero.z - z), off = Math.atan2(hero.x - x, hero.z - z) - heading, turn = Math.atan2(Math.sin(off), Math.cos(off)), sees = away < NOTICE && Math.abs(turn) < 2.4, k = 1 - Math.exp(-4 * dt);
      body += ((sees ? Math.max(-BODY, Math.min(BODY, turn * 0.5)) : 0) - body) * k;
      gaze += ((sees ? Math.max(-HEAD, Math.min(HEAD, turn - body)) : 0) - gaze) * k;
      root.rotation.y = heading + body;
      for (const t of turned) t.bone.quaternion.copy(t.pose);
      mixer.update(dt);
      for (const t of turned) t.pose.copy(t.bone.quaternion);
      root.updateMatrixWorld(true);
      look(neck, gaze * 0.4);
      look(head, gaze * 0.6);
      dressed.update(dt);
    },
  };
}
