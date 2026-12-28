/**
 * Os dez guardiões da Torre de Babel e os três que guardam a terra. São o mesmo humanoide e os mesmos golpes da valquíria, com outro corpo, outra roupa e outra arma.
 * Só um aparece por vez, então todos usam os mesmos nove materiais, e quem entra em cena os pinta com a sua paleta (`guardPaint`).
 */
import { type BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, OctahedronGeometry, PointLight, Shape, TorusGeometry, Vector2, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import type { Stance } from './moves';
import { crescent } from './scythe';
import { ball, box, dome, feather, type Outfit, rim, type Tailor, visor, wing } from './tailor';
import type { Weapon } from './cast';

const SLOTS = {
  'guarda-pele': { glyphs: '=o0', color: '#b59a7c', ink: [0.46, 1], gamma: 0.92, variety: 0, crease: 0.35 },
  'guarda-pano': { glyphs: '+xX', color: '#8a5a3c', ink: [0.38, 1], variety: 0, crease: 0.4, glow: 0.08 },
  'guarda-barra': { glyphs: '+#', color: '#e0b56a', ink: [0.6, 1], variety: 0, contour: 0, crease: 0, glow: 0.2 },
  'guarda-malha': { glyphs: '+x#', color: '#6d6258', ink: [0.36, 0.92], variety: 0, crease: 0.25 },
  'guarda-placa': { glyphs: '=o8', color: '#c9a57a', ink: [0.42, 1], gamma: 0.94, variety: 0, contour: 1, crease: 0.4 },
  'guarda-friso': { glyphs: '=8', color: '#ffdf9a', ink: [0.72, 1], variety: 0, contour: 0, crease: 0, glow: 0.2 },
  'guarda-cabelo': { glyphs: '~s8', color: '#5b4636', ink: [0.45, 1], variety: 0, contour: 0.9, crease: 0.2, glow: 0.1 },
  'guarda-olho': { glyphs: '#@', color: '#ffb14a', core: '#ffffff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2 },
  'guarda-cabo': { glyphs: '=X', color: '#7a6350', ink: [0.45, 1], variety: 0, contour: 0.6, crease: 0 },
} as const satisfies Record<string, AsciiMaterialDef>;
export const GUARD_MATERIALS: Record<string, AsciiMaterialDef> = SLOTS;

type V2 = readonly [number, number];
const up = new Vector3(0, 1, 0), out = new Vector3(0, 0, 1), H = 'DEF-head', CHEST = 'DEF-spine003', HIPS = 'DEF-hips';
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
export const tube = (top: number, low: number, h: number, sides = 14, open = false) => new CylinderGeometry(top, low, h, sides, 1, open).deleteAttribute('uv') as BufferGeometry;
export const torus = (r: number, thick: number, sides = 22) => new TorusGeometry(r, thick, 5, sides).deleteAttribute('uv') as BufferGeometry;
export const lathe = (points: readonly V2[], sides = 16) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), sides).deleteAttribute('uv') as BufferGeometry;
export const gem = (x: number, y: number, z: number, r: number, tall = 1.5) => (new OctahedronGeometry(r, 0).deleteAttribute('uv') as BufferGeometry).scale(1, tall, 0.8).translate(x, y, z);
/** Chapa recortada, em pé no plano XY. */
export const plate = (points: readonly V2[], deep: number) => { const g = new ExtrudeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), { depth: deep, bevelEnabled: false }).deleteAttribute('uv').translate(0, 0, -deep / 2) as BufferGeometry; g.clearGroups(); return g; };
export const both = (sew: (s: 1 | -1, side: 'L' | 'R') => void) => { sew(1, 'L'); sew(-1, 'R'); };

// --------------------------------------------------------------------------------------------------------- peças de roupa

/** Vestes compridas com barra e cinto. `long`: 1 chega ao joelho, 2 ao pé. */
export function robe(t: Tailor, long: number, { gap = 0.1, flare = 0.9, belt = true } = {}): void {
  t.skirt('guarda-pano', 0.03, long, { lift: -0.004, gap, flare });
  t.skirt('guarda-barra', long, long + 0.09, { lift: 0, gap, flare });
  if (belt) t.band({ material: 'guarda-friso', center: v(0, 1.03, 0), normal: up, width: 0.05, lift: 0.024, reach: 0.34 });
}
export const collar = (t: Tailor, material: string, low: number, high: number, y = 1.46, h = 0.15) => t.rigid(CHEST, material, tube(low, high, h, 16, true).translate(0, y, -0.012));
export function hood(t: Tailor, material = 'guarda-pano', r = 0.138): void {
  t.rigid(H, material, dome(0, 1.7, -0.026, r, [0.96, 1.16, 1.04], 0.56), ball(0, 1.63, -0.075, r * 0.88, 0.14, 0.08));
  collar(t, material, 0.105, 0.21);
}
/** Manga larga: um cone do cotovelo ao pulso. */
export const sleeves = (t: Tailor, wide: number, material = 'guarda-pano') => both((s, side) => {
  const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), long = a.distanceTo(b) * 1.02;
  t.rigid(`DEF-forearm${side}`, material, tube(wide, 0.062, long, 14, true).rotateZ(-s * Math.PI / 2).translate((a.x + b.x) / 2, a.y - wide * 0.3, a.z));
  t.rigid(`DEF-forearm${side}`, 'guarda-barra', torus(wide, 0.013, 18).rotateY(Math.PI / 2).translate(b.x - s * 0.004, a.y - wide * 0.3, a.z));
});
export const pauldrons = (t: Tailor, r: number, away = 0.035, size: readonly [number, number, number] = [1, 1, 1]) => both((s, side) => {
  const at = t.joint(`DEF-upper_arm${side}`), bone = `DEF-upper_arm${side}`;
  t.rigid(bone, 'guarda-placa', dome(at.x + s * away, at.y - 0.006, at.z, r, size));
  t.rigid(bone, 'guarda-friso', rim(at.x + s * away, at.y - 0.006, at.z, r, size));
});
export const greaves = (t: Tailor) => both((_s, side) => {
  const shin = t.joint(`DEF-shin${side}`), foot = t.joint(`DEF-foot${side}`);
  t.rigid(`DEF-shin${side}`, 'guarda-placa', ball(shin.x, shin.y + 0.01, shin.z + 0.046, 0.058, 0.062, 0.04));
  t.band({ material: 'guarda-friso', center: shin.clone().lerp(foot, 0.86), normal: up, width: 0.026, lift: 0.016, reach: 0.13 });
});
export const bracers = (t: Tailor) => both((_s, side) => {
  const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`), along = b.clone().sub(a).normalize();
  for (const k of [0.3, 0.92]) t.band({ material: 'guarda-friso', center: a.clone().lerp(b, k), normal: along, width: 0.028, lift: 0.018, reach: 0.14 });
});
export const eyes = (t: Tailor, y = 1.7, z = 0.118, w = 0.05, h = 0.034) => t.rigid(H, 'guarda-olho', box(-0.045, y, z, w, h, 0.024), box(0.045, y, z, w, h, 0.024));

// ------------------------------------------------------------------------------------------------------------ quem é quem

export interface Body { /** Quanto o corpo é largo. */ bulk: number; wear: (t: Tailor) => void; /** O que cobre o tronco e os braços. */ chest?: string; arms?: string; cape?: Outfit['cape']; plume?: Outfit['plume']; paint: Readonly<Record<keyof typeof SLOTS, string>>; /** Luz própria do pano e do cabelo, para a cor não sumir no escuro. */ glow?: number; carry?: Stance; weapon: () => Forged }
interface Forged { body: BufferGeometry[]; edge: BufferGeometry[]; /** Do pé ao alto, e o raio em cada ponta. */ shaft: readonly [low: number, high: number, top: number, foot: number]; rings?: readonly V2[]; heel: V2; tip: V2 }

const ring = (y: number, r: number, h: number) => bare(new CylinderGeometry(r, r, h, 9).translate(0, y, 0));
const curve = (...xy: readonly V2[]) => xy.map(([x, y]) => new Vector2(x, y));
export const hair = (length: number, thick: number, wide = 1.2): NonNullable<Outfit['plume']> => ({
  material: 'guarda-cabelo', wide, radius: (k) => thick * (0.72 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.1)) - 0.55 * k ** 3),
  points: [0, 1, 2, 3, 4, 5, 6].map((i) => v(0, 1.69 - (i / 6) * length, -0.09 - 0.3 * Math.sqrt(i / 6))),
});
export const cape = (length: number, width: number, ragged = 0, away = 0.08): NonNullable<Outfit['cape']> => ({ cloth: 'guarda-pano', trim: 'guarda-barra', length, width, away, ragged });

const BODIES: Readonly<Record<string, Body>> = {
  // Barro cozido, um capuz fundo e um buraco de fechadura no lugar do rosto.
  porteiro: {
    bulk: 1.28, arms: 'guarda-malha', cape: cape(1.3, 1.5, 0.05),
    paint: { 'guarda-pele': '#c08a5c', 'guarda-pano': '#94683f', 'guarda-barra': '#e3bd7a', 'guarda-malha': '#6e5a48', 'guarda-placa': '#c99b69', 'guarda-friso': '#f2cf8e', 'guarda-cabelo': '#5b4636', 'guarda-olho': '#ffb14a', 'guarda-cabo': '#8b6b4c' },
    wear(t) {
      robe(t, 1.72, { gap: 0.07, flare: 1.05 });
      hood(t, 'guarda-pano', 0.15);
      t.rigid(H, 'guarda-pele', visor([[1.8, 0.118, 0.004], [1.7, 0.13, 0.01], [1.58, 0.112, 0.012]], 1.1));
      t.rigid(H, 'guarda-olho', ball(0, 1.715, 0.146, 0.026, 0.028, 0.014), box(0, 1.665, 0.146, 0.022, 0.075, 0.018));
      pauldrons(t, 0.165, 0.045, [1, 0.92, 1.1]);
      bracers(t);
      // O molho de chaves no cinto.
      t.rigid(HIPS, 'guarda-friso', torus(0.055, 0.01).translate(0.13, 0.97, 0.15), ...[-0.3, 0, 0.3].flatMap((a, i) => { const k = [box(0, -0.07, 0, 0.014, 0.13, 0.014), box(0.018, -0.12 + 0.01 * i, 0, 0.034, 0.022, 0.014)]; return k.map((g) => g.rotateZ(a).translate(0.13, 0.93, 0.16)); }));
    },
    // Uma chave do tamanho de uma pessoa: argola no pé, dentes na ponta.
    weapon: () => ({
      body: [bare(box(0.02, 0.98, 0, 0.16, 0.16, 0.12)), bare(plate([[0.05, 1.12], [0.52, 1.12], [0.52, 0.96], [0.36, 0.96], [0.36, 0.84], [0.52, 0.84], [0.52, 0.62], [0.38, 0.62], [0.38, 0.72], [0.22, 0.72], [0.22, 0.62], [0.05, 0.62]], 0.1)), bare(torus(0.19, 0.045, 26).translate(0, -0.98, 0))],
      edge: [bare(box(0.535, 1.04, 0, 0.03, 0.17, 0.11)), bare(box(0.535, 0.73, 0, 0.03, 0.23, 0.11))], shaft: [-0.82, 1.1, 0.042, 0.036], rings: [[0.5, 0.06], [-0.7, 0.056]], heel: [0.05, 0.62], tip: [0.55, 0.95],
    }),
  },
  // Fina e rápida: véu, leque de agulhas atrás da cabeça e uma fileira de olhos.
  tecela: {
    bulk: 0.82, plume: hair(1.05, 0.05, 1.5), cape: cape(1.5, 1.3, 0.1, 0.1), glow: 0.16,
    paint: { 'guarda-pele': '#d9c0b4', 'guarda-pano': '#a8324a', 'guarda-barra': '#f0a3a0', 'guarda-malha': '#4c2f3f', 'guarda-placa': '#c9b6bd', 'guarda-friso': '#ffd3c4', 'guarda-cabelo': '#e8d6d2', 'guarda-olho': '#ff5a72', 'guarda-cabo': '#8a6a72' },
    wear(t) {
      robe(t, 1.95, { gap: 0.12, flare: 0.7 });
      hood(t, 'guarda-malha', 0.13);
      t.rigid(H, 'guarda-olho', ...[[-0.066, 1.735], [-0.026, 1.75], [0.026, 1.75], [0.066, 1.735], [-0.044, 1.695], [0.044, 1.695]].map(([x, y]) => ball(x!, y!, 0.122 - Math.abs(x!) * 0.35, 0.015, 0.015, 0.012)));
      for (const a of [-1.1, -0.66, -0.22, 0.22, 0.66, 1.1]) t.rigid(H, 'guarda-friso', feather(v(Math.sin(a) * 0.09, 1.75 + Math.cos(a) * 0.08, -0.06), v(Math.sin(a), Math.cos(a) * 1.05, -0.3), out, 0.3 + 0.08 * Math.cos(a), 0.022, 0.016));
      sleeves(t, 0.15);
      // Meadas de fio enroladas nos braços e na cintura.
      both((s, side) => { const a = t.joint(`DEF-upper_arm${side}`), b = t.joint(`DEF-forearm${side}`); for (const k of [0.3, 0.45, 0.6]) t.rigid(`DEF-upper_arm${side}`, 'guarda-barra', torus(0.062, 0.012, 14).rotateY(Math.PI / 2).rotateZ(s * 0.25).translate(a.x + (b.x - a.x) * k, a.y, a.z)); });
    },
    carry: { grip: [-0.34, 1.12, 0.2], way: [-0.12, 1, 0.1], edge: [1, 0, 0.2], free: [0.34, 1.05, 0.2] },
    // Agulha curva, com o fio passado no olho dela.
    weapon: () => {
      const c = crescent(curve([0.0, 0.2], [0.03, 0.7], [0.14, 1.2], [0.52, 1.52]), curve([0.06, 0.2], [0.16, 0.7], [0.3, 1.1], [0.52, 1.52]), 0.06, 18, 0.5);
      return { body: [c.body, bare(torus(0.07, 0.022, 18).scale(0.7, 1.3, 1).translate(0, -0.93, 0))], edge: [c.edge], shaft: [-0.84, 0.3, 0.026, 0.03], rings: [[0.18, 0.045], [0.24, 0.045], [0.3, 0.045]], heel: [0.05, 0.5], tip: [0.5, 1.48] };
    },
  },
  // Largo e lento, de avental, com uma grade no rosto e duas chaminés nas costas.
  forneiro: {
    bulk: 1.42, chest: 'guarda-pele', arms: 'guarda-pele',
    paint: { 'guarda-pele': '#9c6d55', 'guarda-pano': '#5a4038', 'guarda-barra': '#c96f3a', 'guarda-malha': '#4a3a36', 'guarda-placa': '#8d8480', 'guarda-friso': '#d89a62', 'guarda-cabelo': '#3b2f2c', 'guarda-olho': '#ff7a2c', 'guarda-cabo': '#5d4a40' },
    wear(t) {
      robe(t, 1.35, { gap: 0.34, flare: 0.9 });
      // Avental de couro, do peito ao joelho, e o nó dele.
      t.rigid(CHEST, 'guarda-malha', box(0, 1.27, 0.165, 0.27, 0.3, 0.03));
      t.rigid(HIPS, 'guarda-malha', box(0, 0.78, 0.2, 0.33, 0.52, 0.03));
      t.rigid(HIPS, 'guarda-barra', box(0, 0.51, 0.202, 0.34, 0.035, 0.034));
      t.rigid(H, 'guarda-placa', dome(0, 1.71, -0.006, 0.13, [0.98, 1.05, 1.06], 0.52), visor([[1.79, 0.13, 0.01], [1.7, 0.142, 0.024], [1.58, 0.124, 0.02]], 1.2));
      t.rigid(H, 'guarda-olho', ...[-0.05, 0, 0.05].map((x) => box(x, 1.69, 0.166 - Math.abs(x) * 0.5, 0.02, 0.1, 0.016)));
      pauldrons(t, 0.14, 0.05);
      both((s, side) => {
        const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`);
        t.rigid(`DEF-forearm${side}`, 'guarda-placa', tube(0.088, 0.075, a.distanceTo(b) * 0.7, 10).rotateZ(-s * Math.PI / 2).translate(a.x * 0.4 + b.x * 0.6, a.y, a.z));
        t.rigid(CHEST, 'guarda-placa', tube(0.06, 0.07, 0.42, 10).rotateZ(-s * 0.24).translate(s * 0.13, 1.6, -0.2));
        t.rigid(CHEST, 'guarda-friso', torus(0.062, 0.016, 14).rotateX(Math.PI / 2).rotateZ(-s * 0.24).translate(s * 0.182, 1.8, -0.2));
        t.rigid(CHEST, 'guarda-olho', ball(s * 0.185, 1.806, -0.2, 0.046, 0.034, 0.046));
      });
    },
    // Marreta de tijolo com o miolo em brasa.
    weapon: () => ({ body: [bare(box(0, 0.98, 0, 0.62, 0.34, 0.36)), bare(box(0, 0.98, 0, 0.7, 0.16, 0.26))], edge: [bare(box(0.36, 0.98, 0, 0.04, 0.3, 0.32)), bare(box(-0.36, 0.98, 0, 0.04, 0.3, 0.32)), bare(box(0, 1.16, 0, 0.36, 0.03, 0.2))], shaft: [-0.9, 0.84, 0.036, 0.042], rings: [[0.76, 0.06], [-0.86, 0.056], [0.3, 0.05]], heel: [-0.2, 0.8], tip: [0.42, 1.05] }),
  },
  // Escamas verde-água, cabelo comprido e uma coroa de barbatanas.
  cisterna: {
    bulk: 0.9, plume: hair(1.25, 0.066, 1.45), cape: cape(1.72, 1.5, 0.04, 0.12), glow: 0.2,
    paint: { 'guarda-pele': '#a9cfc6', 'guarda-pano': '#1f7f7a', 'guarda-barra': '#aef0dc', 'guarda-malha': '#3f8f92', 'guarda-placa': '#bfe6dc', 'guarda-friso': '#e9fff4', 'guarda-cabelo': '#2f6f86', 'guarda-olho': '#8affe6', 'guarda-cabo': '#5c8d8a' },
    wear(t) {
      robe(t, 1.9, { gap: 0.14, flare: 0.62 });
      t.skirt('guarda-malha', 0.03, 0.62, { lift: 0.012, gap: 0.15, flare: 0.7 });
      eyes(t, 1.7, 0.108);
      t.rigid(H, 'guarda-friso', visor([[1.79, 0.118, 0.016], [1.765, 0.12, 0.02]], 1.5));
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) t.rigid(H, 'guarda-placa', feather(v(Math.sin(a) * 0.1, 1.77 + 0.02 * Math.cos(a), 0.05 * Math.cos(a)), v(Math.sin(a) * 0.8, 1, -0.25), out, 0.2 + 0.09 * Math.cos(a * 1.4), 0.06, 0.014));
      both((s, side) => {
        t.rigid(H, 'guarda-placa', ...wing(v(s * 0.104, 1.7, 0.01), v(s * 0.5, 0.5, -0.8), v(s * 0.4, -0.5, -0.8), v(s, 0.1, 0.3).normalize(), [0.16, 0.11], 3, 0.05));
        const a = t.joint(`DEF-forearm${side}`), b = t.joint(`DEF-hand${side}`);
        t.rigid(`DEF-forearm${side}`, 'guarda-placa', ...wing(a.clone().lerp(b, 0.3), v(-s * 0.3, -0.2, -1), v(-s * 0.9, -0.3, -0.5), v(0, 1, 0), [0.2, 0.12], 3, 0.06));
      });
      pauldrons(t, 0.1, 0.035);
      t.rigid(CHEST, 'guarda-friso', gem(0, 1.34, 0.15, 0.03));
    },
    carry: { grip: [-0.36, 1.12, 0.16], way: [-0.08, 1, 0.04], edge: [1, 0, 0], free: [0.32, 0.96, 0.12] },
    weapon: () => {
      const prong = (x: number, lean: number) => bare(new ConeGeometry(0.045, 0.6, 5).scale(1, 1, 0.55).rotateZ(lean).translate(x, 1.36, 0)), neck = (x: number) => bare(box(x, 1.05, 0, 0.05, 0.16, 0.05));
      return { body: [bare(box(0, 0.98, 0, 0.56, 0.07, 0.06)), neck(0.26), neck(-0.26), neck(0), bare(ball(0, 0.9, 0, 0.07, 0.07, 0.07))], edge: [prong(0, 0), prong(0.29, -0.09), prong(-0.29, 0.09)], shaft: [-1, 0.96, 0.026, 0.028], rings: [[0.8, 0.045], [0.1, 0.04], [-0.5, 0.04]], heel: [0, 0.95], tip: [0.3, 1.6] };
    },
  },
  // Chapéu alto de escriba antigo, barba em quadrados e tabuinhas no cinto.
  escriba: {
    bulk: 1.02, cape: cape(1.55, 1.4, 0, 0.08), glow: 0.1,
    paint: { 'guarda-pele': '#c9b79a', 'guarda-pano': '#39427c', 'guarda-barra': '#e7ddbd', 'guarda-malha': '#4b5070', 'guarda-placa': '#d8cfb2', 'guarda-friso': '#f4ecd0', 'guarda-cabelo': '#23263f', 'guarda-olho': '#a9b8ff', 'guarda-cabo': '#6b6a80' },
    wear(t) {
      robe(t, 1.95, { gap: 0.05, flare: 0.72 });
      eyes(t, 1.71, 0.112);
      // O chapéu: três anéis de pedra clara, cada um com o seu friso.
      t.rigid(H, 'guarda-placa', tube(0.128, 0.122, 0.13).translate(0, 1.84, -0.01), tube(0.12, 0.126, 0.11).translate(0, 1.96, -0.012), tube(0.098, 0.116, 0.1).translate(0, 2.065, -0.014));
      t.rigid(H, 'guarda-friso', ...[1.78, 1.905, 2.015].map((y) => torus(0.126, 0.014).rotateX(Math.PI / 2).translate(0, y, -0.01)));
      t.rigid(H, 'guarda-cabelo', ...[0, 1, 2, 3].flatMap((r) => [-1, 0, 1].map((c) => box(c * 0.05 * (1 - 0.1 * r), 1.6 - r * 0.058, 0.112 + 0.012 * r - 0.012 * Math.abs(c), 0.044 * (1 - 0.1 * r), 0.05, 0.04))));
      // A estola: duas faixas claras até o pé, como folhas escritas.
      for (const s of [-1, 1]) { t.rigid(CHEST, 'guarda-barra', box(s * 0.085, 1.28, 0.158, 0.07, 0.42, 0.018)); t.rigid(HIPS, 'guarda-barra', box(s * 0.085, 0.66, 0.2, 0.08, 0.72, 0.018)); }
      sleeves(t, 0.17);
      for (const [i, a] of [0.9, 1.3, 1.7].entries()) t.rigid(HIPS, 'guarda-placa', box(0, 0, 0, 0.09, 0.13, 0.022).rotateZ(0.1 * (i - 1)).rotateY(a).translate(Math.sin(a) * 0.21, 0.9, Math.cos(a) * 0.19));
    },
    carry: { grip: [-0.34, 1.08, 0.18], way: [-0.1, 1, 0.08], edge: [1, 0, 0.1], free: [0.26, 1.12, 0.26] },
    // Uma pena de escrever: a barba da pena é a lâmina, e a ponta, o bico.
    weapon: () => {
      const c = crescent(curve([0.02, 0.36], [0.02, 0.8], [0.05, 1.2], [0.16, 1.5]), curve([0.12, 0.36], [0.4, 0.66], [0.4, 1.16], [0.16, 1.5]), 0.06, 18, 0.56), d = crescent(curve([-0.02, 0.5], [-0.02, 0.8], [0, 1.2], [0.16, 1.5]), curve([-0.08, 0.5], [-0.24, 0.8], [-0.14, 1.2], [0.16, 1.5]), 0.05, 14, 0.6);
      return { body: [c.body, d.body, bare(new ConeGeometry(0.05, 0.24, 6).rotateX(Math.PI).translate(0, -1, 0))], edge: [c.edge, d.edge], shaft: [-0.9, 0.9, 0.024, 0.03], rings: [[0.32, 0.045], [-0.84, 0.045]], heel: [0.06, 0.45], tip: [0.36, 1.1] };
    },
  },
  // Chapéu de folhas, saia de pétalas, ramos nos braços.
  jardineira: {
    bulk: 0.84, plume: hair(0.72, 0.05, 1.1), cape: cape(1.05, 1.2, 0.16, 0.06), glow: 0.14,
    paint: { 'guarda-pele': '#b99b76', 'guarda-pano': '#4d7a3c', 'guarda-barra': '#c9dd7a', 'guarda-malha': '#4f4a34', 'guarda-placa': '#7f9f4f', 'guarda-friso': '#e6f0a0', 'guarda-cabelo': '#8a4a34', 'guarda-olho': '#d8ff6a', 'guarda-cabo': '#76593f' },
    wear(t) {
      t.skirt('guarda-pano', 0.03, 0.86, { lift: 0.004, gap: 0.08, flare: 1.15 });
      t.band({ material: 'guarda-friso', center: v(0, 1.03, 0), normal: up, width: 0.04, lift: 0.024, reach: 0.34 });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26, d = v(Math.sin(a), 0, Math.cos(a)); t.rigid(HIPS, i % 2 ? 'guarda-placa' : 'guarda-pano', feather(v(d.x * 0.17, 1.0, d.z * 0.15), v(d.x * 0.42, -1, d.z * 0.42), d, i % 2 ? 0.34 : 0.44, 0.13, 0.014)); }
      // Aba larga feita de folhas, caindo para a frente.
      t.rigid(H, 'guarda-placa', new ConeGeometry(0.13, 0.2, 12).deleteAttribute('uv').translate(0, 1.87, -0.02));
      for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; t.rigid(H, i % 2 ? 'guarda-pano' : 'guarda-placa', feather(v(Math.sin(a) * 0.09, 1.8, Math.cos(a) * 0.09 - 0.01), v(Math.sin(a), -0.24, Math.cos(a)), up, 0.24, 0.15, 0.016)); }
      t.rigid(H, 'guarda-friso', ...[0.5, 0.9, 1.3].map((a, i) => ball(Math.sin(a) * 0.14, 1.85 + 0.02 * i, Math.cos(a) * 0.14, 0.03, 0.03, 0.03)));
      eyes(t, 1.69, 0.112, 0.042, 0.026);
      both((s, side) => {
        const a = t.joint(`DEF-upper_arm${side}`), b = t.joint(`DEF-hand${side}`);
        for (const k of [0.16, 0.3, 0.52, 0.66, 0.8]) t.rigid(k < 0.45 ? `DEF-upper_arm${side}` : `DEF-forearm${side}`, 'guarda-placa', torus(0.058, 0.012, 14).rotateY(Math.PI / 2).rotateZ(s * (0.5 - k)).translate(a.x + (b.x - a.x) * k, a.y, a.z));
        t.rigid(`DEF-upper_arm${side}`, 'guarda-pano', ...wing(v(a.x + s * 0.02, a.y + 0.04, a.z), v(s, 0.1, 0.3), v(s * 0.6, 0.2, -0.8), up, [0.16, 0.16], 4, 0.08));
      });
      greaves(t);
    },
    // Podão: gancho para dentro e uma unha nas costas.
    weapon: () => {
      const c = crescent(curve([0.02, 0.5], [-0.02, 1.1], [0.26, 1.5], [0.72, 1.12]), curve([0.12, 0.5], [0.12, 0.96], [0.32, 1.22], [0.72, 1.12]), 0.06, 20, 0.56), d = crescent(curve([-0.02, 1.02], [-0.12, 1.08], [-0.2, 1.02], [-0.3, 0.86]), curve([-0.02, 0.86], [-0.1, 0.92], [-0.18, 0.94], [-0.3, 0.86]), 0.05, 8, 0.5);
      return { body: [c.body, d.body], edge: [c.edge, d.edge], shaft: [-0.96, 0.62, 0.028, 0.026], rings: [[0.5, 0.048], [0.42, 0.048], [-0.4, 0.04]], heel: [0.1, 0.8], tip: [0.68, 1.12] };
    },
  },
  // Tem um sino no lugar do elmo.
  sineiro: {
    bulk: 1.34, cape: cape(1.45, 1.6, 0.04), glow: 0.08,
    paint: { 'guarda-pele': '#a8865c', 'guarda-pano': '#5c3c3a', 'guarda-barra': '#d9a45a', 'guarda-malha': '#54483e', 'guarda-placa': '#c98f45', 'guarda-friso': '#ffd58a', 'guarda-cabelo': '#4b3a30', 'guarda-olho': '#ffd070', 'guarda-cabo': '#75583e' },
    wear(t) {
      robe(t, 1.7, { gap: 0.09, flare: 1.05 });
      t.rigid(H, 'guarda-placa', lathe([[0.03, 0.34], [0.09, 0.33], [0.128, 0.27], [0.138, 0.14], [0.158, 0.04], [0.196, -0.02], [0.18, -0.04], [0.14, 0.02]]).translate(0, 1.63, 0));
      t.rigid(H, 'guarda-friso', torus(0.193, 0.014, 26).rotateX(Math.PI / 2).translate(0, 1.61, 0), torus(0.139, 0.012, 24).rotateX(Math.PI / 2).translate(0, 1.79, 0), torus(0.045, 0.014, 14).translate(0, 2.0, 0));
      // Dentro dele, o badalo aceso.
      t.rigid(H, 'guarda-olho', box(0, 1.7, 0.152, 0.16, 0.022, 0.02), box(0, 1.655, 0.168, 0.016, 0.07, 0.016));
      pauldrons(t, 0.15, 0.05, [1, 1.1, 1]);
      // Cordas cruzadas no peito e sinos pequenos no cinto.
      for (const s of [-1, 1]) t.rigid(CHEST, 'guarda-barra', tube(0.016, 0.016, 0.5, 6).rotateZ(s * 0.62).translate(0, 1.28, 0.172));
      for (const a of [-0.9, -0.3, 0.3, 0.9]) t.rigid(HIPS, 'guarda-friso', lathe([[0.012, 0.075], [0.03, 0.06], [0.034, 0.02], [0.046, 0]], 10).translate(Math.sin(a) * 0.23, 0.87, Math.cos(a) * 0.2));
      bracers(t);
    },
    weapon: () => ({
      body: [bare(lathe([[0.05, 0.52], [0.13, 0.5], [0.19, 0.4], [0.21, 0.2], [0.25, 0.06], [0.33, -0.04], [0.29, -0.06], [0.2, 0.04]], 18).rotateZ(-Math.PI / 2).translate(0.02, 0.94, 0)), bare(box(-0.06, 0.94, 0, 0.16, 0.22, 0.2))],
      edge: [bare(torus(0.32, 0.026, 26).rotateY(Math.PI / 2).translate(-0.02 + 0.0, 0.94, 0)), bare(ball(0.56, 0.94, 0, 0.08, 0.08, 0.08))], shaft: [-0.92, 0.9, 0.034, 0.04], rings: [[0.72, 0.055], [-0.86, 0.055]], heel: [0, 0.7], tip: [0.55, 0.94],
    }),
  },
  // Magra, de capuz em ponta, com um anel de astros girando atrás da cabeça.
  astronoma: {
    bulk: 0.86, plume: hair(0.9, 0.046, 1.2), glow: 0.18,
    cape: { ...cape(1.68, 1.5, 0.03, 0.1), stitch: [{ material: 'guarda-friso', triangles: [[-0.5, 0.3], [0.1, 0.42], [0.45, 0.28], [-0.25, 0.58], [0.38, 0.66], [-0.55, 0.8], [0.06, 0.88]].flatMap(([x, y], i) => { const r = i % 2 ? 0.08 : 0.12; return [[x! - r, y!], [x!, y! - r * 0.26], [x! + r, y!], [x! - r, y!], [x! + r, y!], [x!, y! + r * 0.26]] as V2[]; }) }] },
    paint: { 'guarda-pele': '#c6bad8', 'guarda-pano': '#43357e', 'guarda-barra': '#b9a2ff', 'guarda-malha': '#352f5c', 'guarda-placa': '#a79ad6', 'guarda-friso': '#efe4ff', 'guarda-cabelo': '#cfc4ee', 'guarda-olho': '#c8a8ff', 'guarda-cabo': '#6b629a' },
    wear(t) {
      robe(t, 1.95, { gap: 0.1, flare: 0.66 });
      hood(t, 'guarda-pano', 0.132);
      t.rigid(H, 'guarda-pano', new ConeGeometry(0.1, 0.34, 12).deleteAttribute('uv').rotateX(-0.42).translate(0, 1.93, -0.11));
      eyes(t, 1.7, 0.108, 0.046, 0.026);
      t.rigid(H, 'guarda-friso', gem(0, 1.79, 0.122, 0.022, 1.7));
      t.rigid(CHEST, 'guarda-friso', torus(0.34, 0.013, 40).translate(0, 1.72, -0.2), torus(0.27, 0.009, 36).rotateY(0.5).rotateX(0.4).translate(0, 1.72, -0.2));
      for (const [i, a] of [0.3, 1.5, 2.6, 3.9, 5.2].entries()) t.rigid(CHEST, i % 2 ? 'guarda-placa' : 'guarda-olho', ball(Math.cos(a) * 0.34, 1.72 + Math.sin(a) * 0.34, -0.2, 0.034 + 0.01 * (i % 3), 0.034 + 0.01 * (i % 3), 0.034));
      sleeves(t, 0.16);
      t.rigid(CHEST, 'guarda-friso', feather(v(0, 1.36, 0.145), v(0, -1, -0.04), out, 0.24, 0.03, 0.02));
    },
    carry: { grip: [-0.36, 1.14, 0.16], way: [-0.06, 1, 0.02], edge: [1, 0, 0], free: [0.3, 1.2, 0.24] },
    // Um anel dentro do outro, com um astro no meio: o fio é o anel de fora.
    weapon: () => {
      const c = crescent(curve([0.05, 0.62], [-0.44, 0.76], [-0.36, 1.5], [0.24, 1.5]), curve([0.05, 0.56], [-0.6, 0.66], [-0.5, 1.66], [0.24, 1.5]), 0.055, 22, 0.45), d = crescent(curve([0.0, 0.62], [0.42, 0.66], [0.5, 1.16], [0.3, 1.4]), curve([0.0, 0.54], [0.58, 0.56], [0.66, 1.2], [0.3, 1.4]), 0.055, 18, 0.45);
      return { body: [c.body, d.body, bare(ball(0, 1.06, 0, 0.1, 0.1, 0.1)), bare(torus(0.2, 0.014, 26).rotateY(0.7).translate(0, 1.06, 0))], edge: [c.edge, d.edge], shaft: [-0.98, 0.62, 0.024, 0.026], rings: [[0.52, 0.046], [-0.3, 0.036], [-0.9, 0.04]], heel: [0.1, 0.62], tip: [0.58, 1.1] };
    },
  },
  // Coroa alta, gola em leque e uma placa de ouro sobre a boca.
  rainha: {
    bulk: 0.92, plume: hair(1.1, 0.06, 1.3), cape: cape(1.86, 1.75, 0, 0.14), glow: 0.18,
    paint: { 'guarda-pele': '#dcb9a4', 'guarda-pano': '#8f1730', 'guarda-barra': '#f0c26a', 'guarda-malha': '#4a1a2a', 'guarda-placa': '#d9b26a', 'guarda-friso': '#ffe6a4', 'guarda-cabelo': '#2a1a22', 'guarda-olho': '#ff4060', 'guarda-cabo': '#8a6a44' },
    wear(t) {
      robe(t, 2.0, { gap: 0.1, flare: 1.0 });
      t.skirt('guarda-malha', 0.03, 0.75, { lift: 0.014, gap: 0.12, flare: 1.1 });
      eyes(t, 1.705, 0.108, 0.044, 0.024);
      t.rigid(H, 'guarda-placa', visor([[1.665, 0.112, 0.012], [1.62, 0.106, 0.014], [1.575, 0.092, 0.012]], 1.15), tube(0.124, 0.116, 0.07).translate(0, 1.8, -0.006));
      for (let i = 0; i < 9; i++) { const a = -1.9 + (i / 8) * 3.8; t.rigid(H, 'guarda-friso', feather(v(Math.sin(a) * 0.12, 1.82, Math.cos(a) * 0.12 - 0.006), v(Math.sin(a) * 0.2, 1, Math.cos(a) * 0.2), v(Math.sin(a), 0, Math.cos(a)), 0.17 + 0.12 * Math.cos(a * 0.5) ** 4, 0.04, 0.018)); }
      t.rigid(H, 'guarda-olho', gem(0, 1.805, 0.122, 0.026));
      // A gola: um leque de lâminas de ouro e pano atrás da cabeça.
      for (let i = 0; i < 9; i++) { const a = -1.25 + (i / 8) * 2.5; t.rigid(CHEST, i % 2 ? 'guarda-pano' : 'guarda-placa', feather(v(Math.sin(a) * 0.12, 1.5 + 0.02 * Math.cos(a), -0.12), v(Math.sin(a) * 1.1, 1, -0.4), out, 0.34 + 0.1 * Math.cos(a), 0.12, 0.014)); }
      pauldrons(t, 0.092, 0.03);
      sleeves(t, 0.15);
      t.rigid(CHEST, 'guarda-olho', gem(0, 1.33, 0.155, 0.036, 1.3));
    },
    carry: { grip: [-0.34, 1.02, 0.2], way: [-0.3, -0.62, 0.6], edge: [1, 0, 0], free: [0.3, 1.0, 0.16] },
    // Um montante de rubi, com guarda em arco.
    weapon: () => {
      const blade = plate([[-0.085, 0.22], [0.085, 0.22], [0.11, 0.9], [0.075, 1.3], [0, 1.56], [-0.075, 1.3], [-0.11, 0.9]], 0.05), trim = (s: number) => bare(plate(([[0.085, 0.22], [0.11, 0.9], [0.075, 1.3], [0, 1.56], [0, 1.62], [0.115, 1.32], [0.155, 0.9], [0.125, 0.22]] as V2[]).map(([x, y]) => [x * s, y] as V2).sort(() => 0), 0.02));
      return { body: [bare(blade), bare(gem(0, 0.12, 0, 0.09, 1))], edge: [trim(1), trim(-1)], shaft: [-0.5, 0.2, 0.028, 0.03], rings: [[-0.5, 0.055], [-0.1, 0.036]], heel: [0, 0.3], tip: [0.05, 1.56] };
    },
  },
  // Pedra branca e ouro: ombreiras quadradas, um zigurate na cabeça e uma moldura acesa atrás dela.
  arquiteto: {
    bulk: 1.16, chest: 'guarda-placa', arms: 'guarda-placa', cape: cape(1.72, 1.7, 0, 0.1), glow: 0.2,
    paint: { 'guarda-pele': '#efe6d2', 'guarda-pano': '#d9cfb8', 'guarda-barra': '#f2b84a', 'guarda-malha': '#8f8468', 'guarda-placa': '#f0e8d6', 'guarda-friso': '#ffc95a', 'guarda-cabelo': '#d9c9a0', 'guarda-olho': '#fff0b0', 'guarda-cabo': '#b89654' },
    wear(t) {
      robe(t, 1.9, { gap: 0.13, flare: 0.8 });
      t.rigid(H, 'guarda-pele', dome(0, 1.7, -0.006, 0.126, [0.94, 1.1, 1.04], 0.6), visor([[1.8, 0.118, 0.006], [1.7, 0.13, 0.016], [1.57, 0.108, 0.016]], 1.25));
      t.rigid(H, 'guarda-olho', box(0, 1.69, 0.152, 0.018, 0.2, 0.016), box(0, 1.725, 0.146, 0.13, 0.016, 0.02));
      for (const [i, w] of [0.25, 0.185, 0.12, 0.06].entries()) { t.rigid(H, 'guarda-placa', box(0, 1.83 + i * 0.066, -0.008, w, 0.062, w)); t.rigid(H, 'guarda-friso', box(0, 1.862 + i * 0.066, -0.008, w + 0.014, 0.012, w + 0.014)); }
      // A moldura: um quadrado em pé sobre a ponta, com um prumo no meio.
      const R = 0.4, side = (a: number) => box(0, R * Math.SQRT1_2, 0, R * 1.44, 0.026, 0.026).rotateZ(a + Math.PI / 4).translate(0, 1.74, -0.22);
      t.rigid(CHEST, 'guarda-olho', ...[0, 1, 2, 3].map((i) => side((i * Math.PI) / 2)));
      t.rigid(CHEST, 'guarda-friso', ...[0, 1, 2, 3].map((i) => gem(Math.sin((i * Math.PI) / 2) * R, 1.74 + Math.cos((i * Math.PI) / 2) * R, -0.22, 0.045, 1)));
      both((s, side) => {
        const a = t.joint(`DEF-upper_arm${side}`), bone = `DEF-upper_arm${side}`;
        for (const [i, w] of [0.21, 0.15].entries()) { t.rigid(bone, 'guarda-placa', box(a.x + s * 0.05, a.y + 0.05 + i * 0.085, a.z, w, 0.08, w + 0.04)); t.rigid(bone, 'guarda-friso', box(a.x + s * 0.05, a.y + 0.018 + i * 0.085, a.z, w + 0.016, 0.016, w + 0.056)); }
        t.rigid(HIPS, 'guarda-placa', box(s * 0.17, 0.86, 0.06, 0.05, 0.26, 0.2));
      });
      for (const y of [1.36, 1.29, 1.22]) t.rigid(CHEST, 'guarda-friso', box(0, y, 0.162, 0.2 - (1.36 - y) * 0.9, 0.014, 0.02));
      greaves(t);
      bracers(t);
    },
    // Compasso aberto: duas hastes que se encontram no alto, uma delas com fio.
    weapon: () => {
      const c = crescent(curve([0.0, 1.28], [0.22, 1.2], [0.44, 0.86], [0.56, 0.36]), curve([0.02, 1.42], [0.36, 1.36], [0.62, 0.96], [0.56, 0.36]), 0.08, 18, 0.5), d = crescent(curve([0.0, 1.28], [-0.14, 1.2], [-0.26, 1.02], [-0.32, 0.74]), curve([0.0, 1.42], [-0.24, 1.34], [-0.4, 1.06], [-0.32, 0.74]), 0.07, 12, 0.5);
      return { body: [c.body, d.body, bare(new CylinderGeometry(0.1, 0.1, 0.12, 12).rotateX(Math.PI / 2).translate(0, 1.3, 0)), bare(box(0.2, 0.86, 0, 0.42, 0.035, 0.035))], edge: [c.edge, d.edge, bare(gem(0, 1.52, 0, 0.07, 1.8))], shaft: [-0.98, 1.26, 0.03, 0.03], rings: [[0.5, 0.048], [-0.4, 0.044], [-0.92, 0.05]], heel: [0.1, 0.9], tip: [0.6, 0.8] };
    },
  },
  // Os três da terra. Um chapéu de palha furado, camisa de remendo e palha saindo por toda costura.
  espantalho: {
    bulk: 0.86, arms: 'guarda-pano', chest: 'guarda-pano', glow: 0.1,
    paint: { 'guarda-pele': '#c9a566', 'guarda-pano': '#8a5638', 'guarda-barra': '#d8b25c', 'guarda-malha': '#5d4632', 'guarda-placa': '#d9b863', 'guarda-friso': '#f0d58a', 'guarda-cabelo': '#c79a48', 'guarda-olho': '#ff9d3a', 'guarda-cabo': '#7a5a3a' },
    wear(t) {
      t.skirt('guarda-pano', 0.03, 0.8, { lift: 0.002, gap: 0.09, flare: 0.8 });
      t.band({ material: 'guarda-placa', center: v(0, 1.03, 0), normal: up, width: 0.045, lift: 0.024, reach: 0.34 });
      // O chapéu: aba larga, caída de um lado, e a copa amassada.
      t.rigid(H, 'guarda-placa', new ConeGeometry(0.36, 0.1, 18, 1, true).deleteAttribute('uv').rotateZ(0.12).translate(0, 1.81, -0.01) as BufferGeometry, tube(0.1, 0.135, 0.17).rotateZ(0.1).translate(0.01, 1.9, -0.02));
      t.rigid(H, 'guarda-friso', torus(0.134, 0.016).rotateX(Math.PI / 2).rotateZ(0.12).translate(0, 1.84, -0.015));
      eyes(t, 1.69, 0.114, 0.046, 0.05);
      t.rigid(H, 'guarda-cabo', ...[-2, -1, 0, 1, 2].map((i) => box(i * 0.026, 1.6 - 0.006 * Math.abs(i), 0.122 - 0.004 * i * i, 0.007, 0.036, 0.012)));
      const straw = (x: number, y: number, z: number, wx: number, wy: number, wz: number, n: number, long: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return feather(v(x, y, z), v(wx + 0.5 * Math.sin(a), wy + 0.5 * Math.cos(a), wz + 0.4 * Math.sin(a * 2)), out, long * (0.75 + 0.35 * Math.abs(Math.sin(i * 7.3))), 0.028, 0.01); });
      t.rigid(CHEST, 'guarda-placa', ...straw(0, 1.46, 0.02, 0, 0.35, 0.2, 9, 0.2));
      both((s, side) => { const b = t.joint(`DEF-hand${side}`), a = t.joint(`DEF-upper_arm${side}`); t.rigid(`DEF-forearm${side}`, 'guarda-placa', ...straw(b.x - s * 0.03, b.y, b.z, s, 0, 0, 7, 0.24)); t.rigid(`DEF-upper_arm${side}`, 'guarda-placa', ...straw(a.x, a.y + 0.03, a.z, s * 0.5, 0.7, 0, 6, 0.2)); });
      for (const [x, y, w, h] of [[0.08, 1.2, 0.11, 0.1], [-0.1, 1.34, 0.09, 0.09]] as const) t.rigid(CHEST, 'guarda-barra', box(x, y, 0.15, w, h, 0.014).rotateZ(0.12));
    },
    carry: { grip: [-0.36, 1.12, 0.16], way: [-0.08, 1, 0.04], edge: [1, 0, 0], free: [0.32, 0.96, 0.12] },
    // O forcado do celeiro.
    weapon: () => {
      const prong = (x: number, lean: number) => bare(new ConeGeometry(0.034, 0.72, 5).rotateZ(lean).translate(x, 1.4, 0));
      return { body: [bare(box(0, 1.02, 0, 0.5, 0.06, 0.06)), ...[-0.24, -0.08, 0.08, 0.24].map((x) => bare(box(x, 1.09, 0, 0.045, 0.14, 0.045)))], edge: [prong(-0.25, 0.05), prong(-0.085, 0.015), prong(0.085, -0.015), prong(0.25, -0.05)], shaft: [-1, 0.98, 0.026, 0.03], rings: [[0.84, 0.045], [-0.9, 0.04]], heel: [0, 0.5], tip: [0, 1.72] };
    },
  },
  // Lenço na cabeça, avental até o pé, mangas arregaçadas e a trouxa molhada nas costas.
  lavadeira: {
    bulk: 0.98, arms: 'guarda-pele', cape: cape(1.75, 1.5, 0.05, 0.12), glow: 0.16,
    paint: { 'guarda-pele': '#a9bcc6', 'guarda-pano': '#4d6f94', 'guarda-barra': '#e4eef2', 'guarda-malha': '#5b7489', 'guarda-placa': '#d5e4ea', 'guarda-friso': '#ffffff', 'guarda-cabelo': '#3d5468', 'guarda-olho': '#9fe8ff', 'guarda-cabo': '#8c7458' },
    wear(t) {
      robe(t, 1.95, { gap: 0.09, flare: 0.8 });
      // O avental, claro, por cima de tudo.
      for (const [y, w] of [[0.9, 0.24], [0.66, 0.29], [0.42, 0.33]] as const) t.rigid(HIPS, 'guarda-placa', box(0, y, 0.215 + (0.9 - y) * 0.12, w, 0.24, 0.016));
      t.rigid(HIPS, 'guarda-barra', box(0, 0.3, 0.29, 0.35, 0.03, 0.02));
      hood(t, 'guarda-pano', 0.14);
      t.rigid(H, 'guarda-barra', torus(0.128, 0.016, 18).rotateX(1.35).translate(0, 1.76, 0.012));
      eyes(t, 1.69, 0.112, 0.044, 0.028);
      both((_s, side) => { const a = t.joint(`DEF-upper_arm${side}`), b = t.joint(`DEF-forearm${side}`); t.rigid(`DEF-upper_arm${side}`, 'guarda-barra', torus(0.072, 0.024, 14).rotateY(Math.PI / 2).translate(a.x + (b.x - a.x) * 0.86, a.y, a.z)); });
      t.rigid(CHEST, 'guarda-placa', ball(0, 1.36, -0.24, 0.23, 0.2, 0.16), ball(0.12, 1.5, -0.2, 0.13, 0.11, 0.11), ball(-0.13, 1.47, -0.22, 0.12, 0.1, 0.1));
    },
    carry: { grip: [-0.34, 1.08, 0.18], way: [-0.1, 1, 0.08], edge: [1, 0, 0.1], free: [0.26, 1.12, 0.26] },
    // O batedor de roupa: um cabo comprido e uma pá gasta de um lado.
    weapon: () => ({ body: [bare(box(0, 1.16, 0, 0.36, 0.72, 0.07)), bare(box(0, 0.78, 0, 0.2, 0.1, 0.075))], edge: [bare(box(0.19, 1.16, 0, 0.03, 0.72, 0.05)), bare(box(-0.19, 1.16, 0, 0.03, 0.72, 0.05)), bare(box(0, 1.53, 0, 0.36, 0.03, 0.05))], shaft: [-1, 0.8, 0.03, 0.03], rings: [[0.72, 0.05], [-0.9, 0.042]], heel: [0.1, 0.6], tip: [0.12, 1.55] }),
  },
  // Casaco de pele em cima de casaco de pele, a bolsa cheia e brasas dos outros acesas no peito.
  cobrador: {
    bulk: 1.34, arms: 'guarda-cabelo', chest: 'guarda-cabelo', cape: cape(1.45, 1.8, 0.1, 0.1), glow: 0.08,
    paint: { 'guarda-pele': '#8fa6c4', 'guarda-pano': '#3c4a6b', 'guarda-barra': '#dfe9f7', 'guarda-malha': '#4a5878', 'guarda-placa': '#a7b9d6', 'guarda-friso': '#ffd08a', 'guarda-cabelo': '#7f90b2', 'guarda-olho': '#ff9a4a', 'guarda-cabo': '#6b5a4c' },
    wear(t) {
      robe(t, 1.6, { gap: 0.12, flare: 1.1 });
      hood(t, 'guarda-pano', 0.155);
      // A gola de pelo, em tufos.
      t.rigid(CHEST, 'guarda-barra', ...Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * Math.PI * 2; return feather(v(Math.sin(a) * 0.19, 1.48, Math.cos(a) * 0.15), v(Math.sin(a), 0.1 + 0.2 * Math.sin(i * 5), Math.cos(a)), up, 0.2, 0.09, 0.03); }));
      eyes(t, 1.7, 0.128, 0.04, 0.026);
      t.rigid(H, 'guarda-cabelo', ...[-1, 0, 1].flatMap((c) => [0, 1, 2].map((r) => box(c * 0.05, 1.58 - r * 0.065, 0.13 - 0.01 * Math.abs(c), 0.05, 0.07, 0.04))));
      pauldrons(t, 0.19, 0.05, [1.1, 0.8, 1.1]);
      // O calor que ele cobrou: três frascos acesos, presos no peito, e a bolsa no cinto.
      for (const [x, y] of [[-0.12, 1.26], [0, 1.2], [0.12, 1.26]] as const) { t.rigid(CHEST, 'guarda-friso', torus(0.036, 0.009, 10).translate(x, y + 0.05, 0.19)); t.rigid(CHEST, 'guarda-olho', ball(x, y, 0.19, 0.036, 0.046, 0.03)); }
      t.rigid(HIPS, 'guarda-placa', ball(0.2, 0.9, 0.14, 0.11, 0.13, 0.09));
      t.rigid(HIPS, 'guarda-friso', torus(0.055, 0.014, 12).rotateX(1.4).translate(0.2, 1.01, 0.14));
      bracers(t);
    },
    carry: { grip: [-0.38, 1.12, 0.18], way: [-0.1, 1, 0.06], edge: [1, 0, 0], free: [0.34, 1, 0.14] },
    // A cancela do pedágio, arrancada do lugar: listras claras e escuras, e um contrapeso de pedra na ponta.
    weapon: () => ({ body: [...[0.2, 0.56, 0.92, 1.28].map((y) => bare(box(0, y, 0, 0.15, 0.18, 0.12))), bare(box(0, 1.62, 0, 0.42, 0.3, 0.28))], edge: [...[0.38, 0.74, 1.1, 1.44].map((y) => bare(box(0, y, 0, 0.13, 0.18, 0.1))), bare(box(0, 1.79, 0, 0.36, 0.05, 0.24))], shaft: [-1, 0.14, 0.036, 0.034], rings: [[0.08, 0.06], [-0.9, 0.05]], heel: [0.05, 0.4], tip: [0.16, 1.75] }),
  },
};
export const GUARD_IDS = Object.keys(BODIES);

/** As cores de um guardião, prontas para `materials.retune`. */
export const guardPaint = (id: string): Record<string, AsciiMaterialDef> => paintOf(BODIES[id]!);
export function paintOf({ paint, glow = 0.08 }: Pick<Body, 'paint' | 'glow'>): Record<string, AsciiMaterialDef> {
  return Object.fromEntries(Object.entries(GUARD_MATERIALS).map(([k, def]) => [k, { ...def, color: paint[k as keyof typeof SLOTS], ...(/pano|cabelo/.test(k) && { glow }) }]));
}
export const guardCarry = (id: string): Stance | undefined => BODIES[id]!.carry;

export const guardOutfit = (id: string): Outfit => outfitOf(BODIES[id]!);
export function outfitOf({ bulk, wear, chest = 'guarda-malha', arms = 'guarda-malha', cape, plume }: Omit<Body, 'weapon'>): Outfit {
  const slim = Math.min(1, bulk);
  return {
    materials: GUARD_MATERIALS, wear, ...(cape && { cape }), ...(plume && { plume }),
    garment(bone, x, y, z) {
      if (/head/.test(bone)) return plume && (z < -0.02 || y > 1.74) ? 'guarda-cabelo' : 'guarda-pele';
      if (/neck/.test(bone)) return 'guarda-malha';
      if (/shoulder|upper_arm|forearm/.test(bone)) return Math.abs(x) < 0.17 ? chest : arms;
      if (/hand|f_|thumb/.test(bone)) return arms === 'guarda-malha' ? 'guarda-pele' : arms;
      if (/spine/.test(bone)) return chest;
      if (/hips|thigh/.test(bone)) return 'guarda-malha';
      return y > 0.3 ? 'guarda-malha' : 'guarda-placa';
    },
    ease: { 'guarda-malha': 0.006 + 0.03 * Math.max(0, bulk - 1), 'guarda-placa': 0.012, 'guarda-pele': 0, 'guarda-cabelo': 0 },
    shape(at, bone) {
      const waist = Math.exp(-(((at.y - 1.1) / 0.1) ** 2));
      if (/spine|hips/.test(bone) || (/shoulder/.test(bone) && Math.abs(at.x) < 0.17)) { at.x *= (0.6 + 0.4 * bulk) * (1 - 0.17 * waist * (bulk < 1 ? 1 : 0.2)); at.z *= 0.62 + 0.4 * bulk; }
      if (/upper_arm|forearm/.test(bone)) { const k = 0.5 + 0.5 * bulk * (bulk > 1 ? 1.06 : 0.84); at.y = 1.441 + (at.y - 1.441) * k; at.z = -0.067 + (at.z + 0.067) * k; }
      if (/thigh|shin/.test(bone)) { const x = Math.sign(at.x) * 0.089; at.x = x + (at.x - x) * (0.4 + 0.6 * slim); at.z *= 0.4 + 0.6 * slim; }
    },
  };
}

/** `gelo` e `fio-gelo` são a matéria da arma: mudam de cor com o elemento do lugar. */
export function guardWeapon(id: string, color: string): Weapon {
  const { body, edge, shaft: [low, high, thin, thick], rings = [], heel, tip } = BODIES[id]!.weapon(), flat = (g: BufferGeometry) => bare(g);
  const light = new PointLight(color, 9, 10, 1.3), object = new Group();
  light.position.set(tip[0] * 0.6, tip[1] * 0.9, 0);
  object.add(part(mergeGeometries(body.map(flat)), 'guarda-placa'), part(mergeGeometries(edge.map(flat)), 'fio-gelo'), part(new CylinderGeometry(thin, thick, high - low, 9).translate(0, (low + high) / 2, 0), 'guarda-cabo'), light);
  if (rings.length) object.add(part(mergeGeometries(rings.map(([y, r]) => ring(y, r, 0.045))), 'guarda-friso'));
  return { object, light, heel: v(heel[0], heel[1], 0), tip: v(tip[0], tip[1], 0) };
}
