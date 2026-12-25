/** Os caídos: a horda da valquíria. Três tipos feitos do mesmo corpo, com ferro velho, osso e olhos de gelo. */
import { type AnimationClip, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, type Object3D, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import { choreographer, type Stance } from './moves';
import { chop, type Strike } from './scythe';
import { ball, box, dome, type Outfit, rim, type Tailor } from './tailor';
import { ICE } from './valkyrie';

export type FallenKind = 'guerreiro' | 'lanceiro' | 'bruto';
/** Quanto o bruto é maior que os outros. */
export const BRUTE = 1.42;
const up = new Vector3(0, 1, 0);

// Quentes e apagados: o herói é azul e lilás, a chefe é prata e vermelha, e no meio da briga a cor é o que os separa.
export const FALLEN_MATERIALS: Record<string, AsciiMaterialDef> = {
  osso: { glyphs: '0O8@Q9Cesc=~', color: '#cdbf9d', ink: [0.45, 1], gamma: 0.95, variety: 0.2, crease: 0.4 },
  'ferro-velho': { glyphs: '@8%#0S$oxs=+', color: '#8a6f58', ink: [0.36, 0.95], variety: 0.2, contour: 1, crease: 0.25 },
  'cobre-velho': { glyphs: '@8%#0o=+', color: '#c98f55', ink: [0.55, 1], variety: 0.1, contour: 0, crease: 0 },
  trapo: { glyphs: '8&%S$B3Z5Xaxos=+:', color: '#5f463c', ink: [0.34, 0.85], variety: 0.3, crease: 0.2 },
  pelego: { glyphs: '%#&8SsJ}{"~', color: '#7d6a55', ink: [0.4, 0.95], variety: 0.5, contour: 0.8, crease: 0 },
  'pele-morta': { glyphs: '0Oo8Q9Cesc=~', color: '#8f8a7c', ink: [0.38, 0.9], variety: 0.2, crease: 0.2 },
  escudo: { glyphs: '#%HX8=+', color: '#7a4f3a', ink: [0.45, 1], variety: 0.1, contour: 1, crease: 0.3 },
  'lamina-velha': { glyphs: '#%8H$=+~', color: '#b8b0a4', ink: [0.6, 1], variety: 0.1, contour: 1, crease: 0 },
  'olho-morto': { glyphs: '#@', color: ICE, core: '#ffffff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2 },
};

const eyes = (t: Tailor) => t.rigid('DEF-head', 'olho-morto', box(-0.036, 1.7, 0.112, 0.036, 0.034, 0.02), box(0.036, 1.7, 0.112, 0.036, 0.034, 0.02));
/** Chifre curvo: gomos que afinam. */
const horn = (s: number, x: number, y: number, z: number, size: number) => Array.from({ length: 5 }, (_, i) => ball(x + s * size * (0.1 + 0.2 * i - 0.018 * i * i), y + size * (0.012 * i + 0.052 * i * i), z, size * (0.14 - 0.022 * i), size * (0.12 - 0.012 * i), size * (0.12 - 0.02 * i)));

function wear(kind: FallenKind) {
  return (t: Tailor): void => {
    eyes(t);
    t.skirt('trapo', 0.05, kind === 'bruto' ? 0.8 : 0.62);
    t.band({ material: 'cobre-velho', center: new Vector3(0, 1.02, 0), normal: up, width: 0.06, lift: 0.026, reach: 0.34 });
    // Pele de bicho nos ombros, de um lado só nos menores.
    t.rigid('DEF-spine003', 'pelego', ball(0, 1.46, -0.07, 0.17, 0.09, 0.11));
    for (const side of ['L', 'R'] as const) {
      const s = side === 'L' ? 1 : -1, shoulder = t.joint(`DEF-upper_arm${side}`), shin = t.joint(`DEF-shin${side}`);
      if (kind === 'bruto' || side === 'R') {
        const at = [shoulder.x + s * 0.03, shoulder.y - 0.004, shoulder.z] as const, r = kind === 'bruto' ? 0.16 : 0.125;
        t.rigid(`DEF-upper_arm${side}`, 'ferro-velho', dome(...at, r));
        t.rigid(`DEF-upper_arm${side}`, 'cobre-velho', rim(...at, r));
        if (kind === 'bruto') for (const [dx, tilt] of [[-0.05, 0.25], [0.05, -0.3]] as const) t.rigid(`DEF-upper_arm${side}`, 'osso', new ConeGeometry(0.032, 0.16, 6).deleteAttribute('uv').rotateZ(s * tilt).translate(at[0] + s * dx, at[1] + 0.21, at[2]));
      } else t.rigid(`DEF-upper_arm${side}`, 'pelego', ball(shoulder.x + s * 0.04, shoulder.y + 0.01, shoulder.z, 0.11, 0.1, 0.12));
      t.rigid(`DEF-shin${side}`, 'cobre-velho', ball(shin.x, shin.y + 0.01, shin.z + 0.046, 0.052, 0.056, 0.036));
    }
    if (kind === 'guerreiro') {
      // Elmo de calota com nasal e um escudo redondo no antebraço.
      t.rigid('DEF-head', 'ferro-velho', dome(0, 1.725, -0.006, 0.122, [0.94, 1.08, 1.05], 0.5), box(0, 1.715, 0.126, 0.026, 0.1, 0.02), new ConeGeometry(0.03, 0.09, 8).deleteAttribute('uv').translate(0, 1.88, -0.006));
      t.rigid('DEF-head', 'cobre-velho', rim(0, 1.725, -0.006, 0.122, [0.94, 1.08, 1.05], 0.5));
      const arm = t.joint('DEF-forearmL'), hand = t.joint('DEF-handL'), c = arm.clone().lerp(hand, 0.62);
      t.rigid('DEF-forearmL', 'escudo', new CylinderGeometry(0.3, 0.3, 0.03, 18).deleteAttribute('uv').translate(c.x, c.y + 0.075, c.z));
      t.rigid('DEF-forearmL', 'cobre-velho', new TorusGeometry(0.3, 0.02, 5, 22).deleteAttribute('uv').rotateX(Math.PI / 2).translate(c.x, c.y + 0.078, c.z), ball(c.x, c.y + 0.09, c.z, 0.08, 0.05, 0.08));
    } else if (kind === 'lanceiro') {
      // Capuz fundo, com a caveira dentro.
      t.rigid('DEF-head', 'trapo', dome(0, 1.7, -0.022, 0.135, [0.95, 1.14, 1.02], 0.56), ball(0, 1.63, -0.07, 0.118, 0.13, 0.075));
      t.rigid('DEF-spine003', 'trapo', new CylinderGeometry(0.11, 0.2, 0.16, 12, 1, true).deleteAttribute('uv').translate(0, 1.46, -0.01));
    } else {
      t.rigid('DEF-head', 'ferro-velho', dome(0, 1.715, -0.006, 0.126, [0.96, 1.05, 1.05], 0.5));
      t.rigid('DEF-head', 'cobre-velho', rim(0, 1.715, -0.006, 0.126, [0.96, 1.05, 1.05], 0.5));
      t.rigid('DEF-head', 'osso', ...horn(1, 0.11, 1.76, -0.01, 0.42), ...horn(-1, -0.11, 1.76, -0.01, 0.42));
      t.rigid('DEF-head', 'pelego', ball(0, 1.58, 0.075, 0.075, 0.09, 0.05));
      t.rigid('DEF-spine003', 'cobre-velho', new TorusGeometry(0.075, 0.014, 5, 14).deleteAttribute('uv').translate(0, 1.33, 0.165));
    }
  };
}

export const fallenOutfit = (kind: FallenKind): Outfit => ({
  materials: FALLEN_MATERIALS,
  garment(bone, x, y) {
    const a = Math.abs(x);
    if (/head/.test(bone)) return 'osso';
    if (/neck/.test(bone)) return 'pele-morta';
    if (/shoulder|upper_arm|forearm/.test(bone)) return a < 0.17 ? (kind === 'lanceiro' ? 'trapo' : 'ferro-velho') : a < 0.3 ? 'trapo' : a > 0.52 ? 'pelego' : 'pele-morta';
    if (/hand|f_|thumb/.test(bone)) return 'osso';
    if (/spine/.test(bone)) return kind === 'lanceiro' ? 'trapo' : y > 1.08 ? 'ferro-velho' : 'trapo';
    if (/hips|thigh/.test(bone)) return 'trapo';
    return y > 0.3 ? 'pele-morta' : 'pelego';
  },
  ease: { 'ferro-velho': kind === 'bruto' ? 0.05 : 0.022, trapo: 0.014, pelego: 0.022, 'pele-morta': kind === 'bruto' ? 0.028 : 0, osso: 0 },
  shape(at, bone) {
    if (kind === 'bruto' && /spine/.test(bone)) at.z *= 1.18;
  },
  wear: wear(kind),
});

const bare = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv') as BufferGeometry;
const stick = (r: number, from: number, to: number) => bare(new CylinderGeometry(r, r, to - from, 7).translate(0, (from + to) / 2, 0));

/** A arma de cada um. Origem na mão; +y é para onde ela aponta. */
export function fallenWeapon(kind: FallenKind): Group {
  if (kind === 'guerreiro') {
    const blade = mergeGeometries([bare(new CylinderGeometry(0.036, 0.046, 0.66, 4).rotateY(Math.PI / 4).scale(1, 1, 0.28).translate(0, 0.45, 0)), bare(new ConeGeometry(0.051, 0.12, 4).rotateY(Math.PI / 4).scale(1, 1, 0.28).translate(0, 0.84, 0))]);
    return new Group().add(part(blade, 'lamina-velha'), part(mergeGeometries([bare(box(0, 0.1, 0, 0.2, 0.036, 0.045)), stick(0.017, -0.08, 0.1), bare(ball(0, -0.1, 0, 0.032, 0.028, 0.032))]), 'cobre-velho'));
  }
  if (kind === 'lanceiro') return new Group().add(
    part(mergeGeometries([bare(new ConeGeometry(0.075, 0.34, 4).scale(1, 1, 0.35).translate(0, 1.42, 0)), bare(new ConeGeometry(0.075, 0.09, 4).rotateX(Math.PI).scale(1, 1, 0.35).translate(0, 1.205, 0))]), 'lamina-velha'),
    part(stick(0.019, -0.85, 1.2), 'escudo'), part(mergeGeometries([stick(0.03, 1.1, 1.18), stick(0.026, 0.3, 0.36)]), 'cobre-velho'));
  // Marreta de pedra e ferro.
  return new Group().add(part(bare(box(0, 0.86, 0, 0.44, 0.26, 0.26)), 'ferro-velho'), part(mergeGeometries([bare(box(0.19, 0.86, 0, 0.05, 0.3, 0.3)), bare(box(-0.19, 0.86, 0, 0.05, 0.3, 0.3)), stick(0.034, -0.5, -0.44)]), 'cobre-velho'), part(stick(0.026, -0.5, 0.75), 'escudo'));
}

export interface FallenMoves { carry: AnimationClip | null; blow: Strike }

/** `sword` é o clipe de espada da biblioteca: o do guerreiro. Os outros dois têm golpes próprios. */
export function fallenMoves(kind: FallenKind, humanoid: Object3D, idle: AnimationClip, fist: AnimationClip, sword: AnimationClip): FallenMoves {
  if (kind === 'guerreiro') return { carry: null, blow: { clip: sword, from: 0.4, to: 0.52 } };
  const clip = choreographer(humanoid, idle, fist);
  if (kind === 'lanceiro') {
    const carry: Stance = { grip: [-0.28, 1.0, 0.16], way: [-0.1, 1, 0.12], edge: [1, 0, 0], free: [0.3, 0.92, 0.08] };
    const aim: Stance = { grip: [-0.3, 1.12, -0.18], way: [0.12, 0.06, 1], edge: [1, 0, 0], low: -0.46, hips: [0, -0.12, -0.1], turn: [0, -0.4, 0], bend: [0, -0.35, 0], left: [0.14, 0, 0.36, 0.1], right: [-0.2, 0, -0.3, -0.9] };
    const back: Stance = { ...aim, grip: [-0.34, 1.16, -0.36], hips: [0, -0.14, -0.18], turn: [0, -0.6, 0] };
    const thrust: Stance = { ...aim, grip: [-0.12, 1.12, 0.42], way: [0.03, -0.06, 1], low: 0.42, hips: [0, -0.24, 0.2], turn: [0.12, 0.1, 0], bend: [0.16, 0.3, 0], left: [0.14, 0, 0.58, 0.05], right: [-0.2, 0.08, -0.42, -0.4] };
    return { carry: clip('Lança em pé', [[0, carry]]), blow: { clip: clip('Estocada', [[0, aim], [0.45, back], [0.6, back], [0.68, thrust], [0.85, thrust], [1.3, aim]], 30), from: 0.62, to: 0.74 } };
  }
  const carry: Stance = { grip: [-0.3, 1.04, 0.16], way: [-0.2, 0.82, -0.5], edge: [1, 0, 0], free: [0.34, 0.92, 0.08] };
  const lift: Stance = { grip: [-0.16, 1.62, 0.02], ...chop(-0.9, -0.08), low: 0.32, hips: [0, 0, -0.1], turn: [-0.14, -0.1, 0], bend: [-0.28, -0.1, 0], left: [0.2, 0.06, 0.22, 0.1], right: [-0.24, 0, -0.24, -0.6] };
  const slam: Stance = { grip: [-0.06, 0.8, 0.56], ...chop(1.95), low: 0.36, hips: [0, -0.32, 0.18], turn: [0.42, 0, 0], bend: [0.42, 0, 0], left: [0.2, 0, 0.52, 0.1], right: [-0.22, 0.1, -0.4, -0.3] };
  return { carry: clip('Marreta no ombro', [[0, carry]]), blow: { clip: clip('Marretada', [[0, { ...lift, ...chop(-0.3, -0.08) }], [0.55, lift], [0.85, { ...lift, ...chop(-1.05, -0.08) }], [1.0, slam], [1.5, slam], [1.9, { ...lift, ...chop(-0.2, -0.08), grip: [-0.2, 1.2, 0.3] }]], 30), from: 0.92, to: 1.04 } };
}
