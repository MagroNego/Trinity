/** O cervo e o urso, de cada terra. O elemento está à vista: nas pontas da galhada de um, e no que o outro tem preso nas costas. */
import { crowBeast, isCrowFoe } from './crowfoes';
import { stumpBeast } from './amparo';
import { type BufferGeometry, CatmullRomCurve3, MathUtils, OctahedronGeometry, TubeGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import type { FoeKind } from '../world/land';
import { ball, bare, type Beast, calmStates, hull, type Plan, type Pose, type Prey, quadruped, skin, tuft } from './quadruped';
import { FOES } from '../game/foes';
import { dragon, DRAGON_MATERIALS } from './dragon';
import { boar, mule } from './eastern';
import { GROVE_MATERIALS, tree } from './grove';
import { leviathan, LEVIATHAN_MATERIALS } from './leviathan';
import { trainer } from './life';
import { obscure } from './obscuros';
import { strider, STRIDER_MATERIALS } from './striders';
import { type Coat, wolf, WOLF_MATERIALS } from './wolf';

type Deer = Extract<FoeKind, `cervo${string}`>;
type Bear = Extract<FoeKind, `urso${string}`>;
/** Pelo, a parte escura dele, e o elemento, que brilha. */
const PAINT: Readonly<Record<Deer | Bear, readonly [pelo: string, juba: string, dom: string, core: string]>> = {
  cervo: ['#9f7a5a', '#64483a', '#ff8f3e', '#fff0c4'], 'cervo-chuva': ['#74889a', '#465869', '#5cc0dc', '#eafcff'], 'cervo-neve': ['#e6edf6', '#aebfd8', '#9adfff', '#ffffff'],
  urso: ['#765a43', '#463327', '#ffa544', '#fff0c4'], 'urso-chuva': ['#5b6c7b', '#3a4856', '#58b9d6', '#eafcff'], 'urso-neve': ['#eff3f9', '#bccbe0', '#9adfff', '#ffffff'], 'urso-veio': ['#9086a8', '#544a6a', '#4fe0c0', '#e9fff8'],
};
export const BEAST_MATERIALS: Record<string, AsciiMaterialDef> = { ...WOLF_MATERIALS, ...GROVE_MATERIALS, ...STRIDER_MATERIALS, ...LEVIATHAN_MATERIALS, ...DRAGON_MATERIALS, ...Object.fromEntries((Object.keys(PAINT) as (Deer | Bear)[]).flatMap((kind) => {
  const [pelo, juba, dom, core] = PAINT[kind], fur = { variety: 0, contour: 1, crease: 0.15, ...(kind.endsWith('neve') ? { gamma: 0.72 } : {}) } as const;
  return [
    [`${kind}-pelo`, { glyphs: '~s8', color: pelo, ink: [0.42, 1], ...fur }], [`${kind}-juba`, { glyphs: '~x%', color: juba, ink: [0.42, 0.95], ...fur }],
    [`${kind}-dom`, { glyphs: 'xX', color: dom, core, ink: [0.8, 1], variety: 0, contour: 1, crease: 0, glow: 1.5 }],
  ];
})) };
const cold = (kind: string) => (kind === 'cervo' || kind === 'urso' ? 'brasa' : 'olho-morto');
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Uma haste curva que afina: a galhada, de gomo em gomo. */
const horn = (points: Vector3[], thick: number): BufferGeometry[] => {
  const curve = new CatmullRomCurve3(points), n = 5;
  return [bare(new TubeGeometry(curve, 10, thick, 6)), ...Array.from({ length: n }, (_, i) => { const p = curve.getPoint(i / n); return ball(p.x, p.y, p.z, thick * (1.35 - 0.12 * i), thick * (1.35 - 0.12 * i), thick * (1.35 - 0.12 * i)); })];
};
const spike = (at: readonly [number, number, number], way: readonly [number, number, number], long: number, wide: number) => tuft(at, way, long, wide);

// ------------------------------------------------------------------------------------------------------------- o cervo

const DEER_UP: Partial<Pose> = { low: 0, neck: 0.86, head: -0.62, jaw: 0, tail: 0.3 };
const deerPlan = (kind: Deer, PELO = `${kind}-pelo`, JUBA = `${kind}-juba`, DOM = `${kind}-dom`): Plan => ({
  stand: 1.24, fore: [0.56, 0.58], hind: [0.52, 0.53], hock: { up: 0.38, back: 0.13 },
  shoulder: [0.13, -0.1, 0.2], hip: [0.125, -0.05, -0.2], rest: { x: 0.14, fore: 0.56, hind: -0.6 }, chest: 0.34, hips: -0.3,
  foreLimb: [[0.095, 0.05], [0.048, 0.034]], hindLimb: [[0.125, 0.062], [0.06, 0.036], [0.036, 0.034]], paw: () => ball(0, 0.036, 0.02, 0.046, 0.042, 0.062),
  thigh: PELO, shin: JUBA, foot: JUBA, stride: [1.25, 0.3], gallop: [2.6, 5], idle: DEER_UP,
  dress({ chest, hips, neck, head, jaw, tails }) {
    chest.add(skin([hull([[-0.34, 0.02, 0.165, 0.2], [-0.1, 0, 0.205, 0.255], [0.14, 0.01, 0.215, 0.275], [0.32, 0.06, 0.17, 0.235], [0.44, 0.12, 0.1, 0.15]])], PELO),
      // A juba do peito, comprida: é ela que o separa do lobo de longe.
      skin([ball(0, -0.1, 0.33, 0.15, 0.19, 0.16), tuft([0, -0.2, 0.36], [0, -1, 0.35], 0.26, 0.1), tuft([0.08, -0.16, 0.3], [0.2, -1, 0.1], 0.2, 0.07), tuft([-0.08, -0.16, 0.3], [-0.2, -1, 0.1], 0.2, 0.07)], JUBA), skin([ball(0, -0.18, 0.02, 0.13, 0.11, 0.26)], 'osso'));
    hips.add(skin([hull([[0.32, 0.01, 0.165, 0.2], [0.1, 0, 0.155, 0.185], [-0.12, 0.01, 0.185, 0.225], [-0.3, 0, 0.16, 0.2], [-0.42, 0.01, 0.075, 0.1]])], PELO), skin([ball(0, 0.0, -0.36, 0.11, 0.14, 0.09)], 'osso'));
    neck.position.set(0, 0.16, 0.34);
    neck.add(skin([hull([[-0.12, -0.02, 0.15, 0.2], [0.12, 0.02, 0.115, 0.15], [0.36, 0.05, 0.088, 0.108], [0.52, 0.06, 0.08, 0.09]])], PELO), skin([tuft([0, -0.1, 0.1], [0, -1, -0.5], 0.2, 0.09), tuft([0, -0.06, 0.25], [0, -1, -0.5], 0.16, 0.07)], JUBA));
    head.position.set(0, 0.06, 0.52);
    head.add(skin([hull([[-0.1, 0.01, 0.08, 0.085], [0.02, 0.02, 0.098, 0.095], [0.16, 0, 0.07, 0.068], [0.3, -0.02, 0.05, 0.05], [0.38, -0.025, 0.036, 0.036]]), tuft([0.09, 0.06, -0.06], [1, 0.35, -0.3], 0.22, 0.05), tuft([-0.09, 0.06, -0.06], [-1, 0.35, -0.3], 0.22, 0.05)], PELO),
      skin([ball(0, -0.012, 0.385, 0.036, 0.03, 0.026)], JUBA), skin([ball(0.083, 0.04, 0.08, 0.021, 0.02, 0.024), ball(-0.083, 0.04, 0.08, 0.021, 0.02, 0.024)], cold(kind)));
    // A galhada: duas hastes que abrem para fora e para cima. Osso na base, e o elemento nas pontas.
    for (const s of [1, -1]) {
      head.add(skin([...horn([v(s * 0.05, 0.08, -0.04), v(s * 0.2, 0.3, -0.16), v(s * 0.42, 0.52, -0.16), v(s * 0.46, 0.8, -0.02)], 0.034), ...horn([v(s * 0.09, 0.14, -0.06), v(s * 0.12, 0.28, 0.08), v(s * 0.13, 0.38, 0.22)], 0.026)], 'osso'),
        skin([spike([s * 0.46, 0.8, -0.02], [s * 0.05, 1, 0.4], 0.3, 0.046), spike([s * 0.13, 0.38, 0.22], [0, 0.7, 1], 0.24, 0.04), spike([s * 0.24, 0.36, -0.16], [s * -0.1, 1, 0.25], 0.36, 0.044), spike([s * 0.38, 0.49, -0.16], [s * 0.12, 1, -0.25], 0.38, 0.044), spike([s * 0.42, 0.56, -0.14], [s, 0.5, 0.1], 0.28, 0.042)], DOM));
    }
    jaw.position.set(0, -0.045, 0.1);
    jaw.add(skin([hull([[0, 0, 0.045, 0.026], [0.14, -0.005, 0.034, 0.02], [0.24, -0.004, 0.022, 0.014]])], JUBA));
    tails[0]!.position.set(0, 0.1, -0.4);
    hips.add(tails[0]!);
    tails[0]!.add(skin([tuft([0, 0, 0], [0, 0.4, -1], 0.24, 0.06)], 'osso'));
  },
  grounded: (f) => calmStates.has(f.state) || (f.state === 'golpe' && f.blow === 1 && f.t > 0.78),
  pose(f, goal, clock) {
    const { state, t } = f;
    // Pastando, a cabeça vai ao chão e de vez em quando sobe para escutar.
    if (state === 'vigia') { if (Math.sin(clock * 0.45 + f.side) > -0.35) Object.assign(goal, { neck: -0.98, head: 0.3 + 0.05 * Math.sin(clock * 5), low: 0.06, pitch: 0.06 }); return 3; }
    if (state === 'golpe' && f.blow === 1) {
      if (t < 0.78) { Object.assign(goal, { neck: -0.12, head: -0.98, low: 0.12, pitch: 0.06, dig: t > 0.12 ? 1 : 0, tail: 1 }); return 13; }
      if (t < 1.4) { Object.assign(goal, { neck: -0.1, head: -0.92, low: 0.1, tail: 1 }); return 18; }
      Object.assign(goal, { neck: 0.95, head: -0.2, low: 0.12, pitch: 0.12 });
      return 7;
    }
    if (state === 'golpe') {
      if (t < 0.36) { Object.assign(goal, { neck: 0.35, head: -1, low: 0.04, pitch: -0.05 }); return 18; }
      if (t < 0.54) { Object.assign(goal, { neck: -0.4, head: -0.9, low: 0.1, pitch: 0.1, reach: 0.55 }); return 30; }
      // Depois de espetar, ergue a cabeça de uma vez.
      if (t < 0.75) { Object.assign(goal, { neck: 1.15, head: -0.1, pitch: -0.1 }); return 20; }
      return 9;
    }
    return hurtPose(f, goal, 1.24, { neck: 0.3, head: -0.5 });
  },
});

// -------------------------------------------------------------------------------------------------------------- o urso

const bearPlan = (kind: Bear, PELO = `${kind}-pelo`, JUBA = `${kind}-juba`, DOM = `${kind}-dom`): Plan => ({
  stand: 1.06, fore: [0.5, 0.47], hind: [0.44, 0.42], hock: { up: 0.2, back: 0.05 },
  shoulder: [0.27, -0.14, 0.24], hip: [0.25, -0.08, -0.22], rest: { x: 0.31, fore: 0.62, hind: -0.62 }, chest: 0.38, hips: -0.36,
  foreLimb: [[0.19, 0.13], [0.13, 0.1]], hindLimb: [[0.23, 0.15], [0.15, 0.1], [0.1, 0.095]], paw: () => ball(0, 0.06, 0.06, 0.125, 0.07, 0.17),
  thigh: PELO, shin: JUBA, foot: JUBA, stride: [1.2, 0.24], gallop: [2.7, 4.4], idle: { low: 0.04, neck: 0.02, head: -0.08, jaw: 0.1 },
  dress({ chest, hips, neck, head, jaw, tails }) {
    chest.add(skin([hull([[-0.38, 0.02, 0.33, 0.35], [-0.1, 0.05, 0.38, 0.42], [0.16, 0.08, 0.385, 0.44], [0.36, 0.08, 0.31, 0.36], [0.5, 0.08, 0.2, 0.24]], 16)], PELO),
      // A corcova dos ombros e o pelo comprido do peito.
      skin([ball(0, 0.36, 0.14, 0.24, 0.19, 0.3), ...[-0.1, 0.1, 0.28].flatMap((z) => [tuft([0.13, 0.44, z], [0.5, 1, -0.7], 0.22, 0.09), tuft([-0.13, 0.44, z], [-0.5, 1, -0.7], 0.22, 0.09)]), ball(0, -0.24, 0.28, 0.22, 0.16, 0.24)], JUBA),
      // O elemento, cravado nas costas: resina acesa, chuva parada ou gelo.
      skin([[-0.24, 0.42, -0.5, 0.42, 0.06], [-0.05, 0.5, 0.28, 0.5, 0.075], [0.12, 0.52, -0.3, 0.46, 0.07], [0.28, 0.46, 0.35, 0.34, 0.06]].map(([z, y, x, h, w]) => bare(new OctahedronGeometry(1, 0).scale(w!, h! * 0.55, w!).rotateZ(-x!).rotateX(-0.35).translate(x! * 0.42, y!, z!))), DOM));
    hips.add(skin([hull([[0.4, 0.03, 0.33, 0.36], [0.14, 0.02, 0.35, 0.38], [-0.12, 0.02, 0.36, 0.39], [-0.34, 0, 0.29, 0.32], [-0.5, 0, 0.13, 0.16]], 16)], PELO),
      skin([[0.12, 0.34, 0.24, 0.34, 0.06], [-0.1, 0.34, -0.3, 0.32, 0.06], [-0.26, 0.28, 0.16, 0.24, 0.05]].map(([z, y, x, h, w]) => bare(new OctahedronGeometry(1, 0).scale(w!, h! * 0.55, w!).rotateZ(-x!).rotateX(-0.45).translate(x! * 0.42, y!, z!))), DOM));
    neck.position.set(0, 0.12, 0.44);
    neck.add(skin([hull([[-0.14, 0, 0.26, 0.29], [0.08, 0, 0.23, 0.25], [0.26, 0, 0.19, 0.2]], 14), tuft([0.2, -0.05, 0.12], [1, -0.6, -0.7], 0.2, 0.09), tuft([-0.2, -0.05, 0.12], [-1, -0.6, -0.7], 0.2, 0.09)], PELO));
    head.position.set(0, 0.03, 0.27);
    head.add(skin([hull([[-0.12, 0.02, 0.17, 0.17], [0.03, 0.03, 0.195, 0.185], [0.16, 0.01, 0.15, 0.14], [0.23, -0.01, 0.1, 0.095]], 14), ball(0.155, 0.17, -0.02, 0.075, 0.08, 0.045), ball(-0.155, 0.17, -0.02, 0.075, 0.08, 0.045)], PELO),
      skin([hull([[0.18, -0.02, 0.1, 0.085], [0.32, -0.04, 0.082, 0.068], [0.42, -0.045, 0.06, 0.05]]), ball(0, -0.01, 0.43, 0.046, 0.036, 0.032)], JUBA),
      skin([ball(0.085, 0.07, 0.185, 0.024, 0.022, 0.022), ball(-0.085, 0.07, 0.185, 0.024, 0.022, 0.022)], cold(kind)),
      skin([[0.045, 0.39], [-0.045, 0.39], [0.055, 0.29], [-0.055, 0.29]].map(([x, z]) => tuft([x!, -0.08, z!], [0, -1, 0], 0.085, 0.019)), 'osso'));
    jaw.position.set(0, -0.08, 0.14);
    jaw.add(skin([hull([[0, -0.01, 0.09, 0.045], [0.16, -0.015, 0.07, 0.036], [0.27, -0.01, 0.045, 0.024]])], JUBA), skin([[0.036, 0.24], [-0.036, 0.24]].map(([x, z]) => tuft([x!, 0.02, z!], [0, 1, 0], 0.07, 0.016)), 'osso'));
    tails[0]!.position.set(0, 0.06, -0.5);
    hips.add(tails[0]!);
    tails[0]!.add(skin([ball(0, 0, -0.03, 0.07, 0.07, 0.08)], JUBA));
  },
  grounded: (f) => calmStates.has(f.state) && f.state !== 'avisa',
  pose(f, goal, clock) {
    const { state, t } = f;
    if (state === 'vigia') { Object.assign(goal, Math.sin(clock * 0.4 + f.side) > 0.1 ? { neck: -0.45, head: 0.15 + 0.06 * Math.sin(clock * 6), jaw: 0.05 } : { neck: 0.12, head: 0 }); return 2.6; }
    // De pé, com as patas abertas: ele está mostrando o tamanho que tem.
    if (state === 'avisa') { Object.assign(goal, { rear: Math.min(1, t * 2.4), jaw: t > 0.3 ? 0.95 : 0.2, neck: 0.15 + 0.1 * Math.sin(t * 16), roll: 0.05 * Math.sin(t * 9) }); return 9; }
    if (state === 'golpe' && f.blow === 1) {
      if (t < 0.92) { Object.assign(goal, { rear: 1, jaw: 0.7, neck: 0.2 }); return 7; }
      if (t < 1.3) { Object.assign(goal, { rear: 0, low: 0.2, pitch: 0.14, jaw: 1, neck: -0.25 }); return 26; }
      Object.assign(goal, { low: 0.1, jaw: 0.4, neck: -0.15 });
      return 7;
    }
    if (state === 'golpe') {
      if (t < 0.56) { Object.assign(goal, { rear: 0.42, paw: 0.95, sweep: 0.75, roll: -0.16, jaw: 0.5, neck: 0.1 }); return 13; }
      if (t < 0.84) { Object.assign(goal, { rear: 0.12, paw: 0.42, sweep: -1, roll: 0.2, jaw: 0.95, neck: -0.12, low: 0.06 }); return 26; }
      return 8;
    }
    return hurtPose(f, goal, 1.06, { neck: -0.1, head: -0.1 });
  },
});

/** Apanhar, tontear, voar, cair e morrer: igual para todos, na altura de cada um. */
function hurtPose(f: Prey, goal: Pose, stand: number, face: { neck: number; head: number }): number {
  const { state, t } = f, flat = stand - 0.24;
  if (state === 'ferido') { Object.assign(goal, { low: 0.12, roll: 0.16 * f.side, neck: face.neck - 0.2, head: face.head, jaw: 0.5 }); return 20; }
  if (state === 'aparado') { Object.assign(goal, { low: 0.3 * stand, pitch: 0.1, roll: 0.09 * Math.sin(t * 6), neck: face.neck - 0.75, head: face.head + 0.2 * Math.sin(t * 5), jaw: 0.3 }); return 11; }
  if (state === 'ar') { Object.assign(goal, { low: 0.1, roll: 1.9 * f.side, neck: 0, jaw: 0.6, limp: 1 }); return 12; }
  if (state === 'derrubado') { const up = f.down - t < 0.45; Object.assign(goal, up ? { low: 0.25 * stand, roll: 0.3 * f.side, neck: 0 } : { low: flat, roll: 1.4 * f.side, neck: 0.1 * Math.sin(t * 11), jaw: 0.5, limp: 1 }); return up ? 9 : 14; }
  if (state === 'morto') { Object.assign(goal, { low: flat, roll: 1.48 * f.side, neck: 0.05, head: 0, jaw: 0.35, limp: 1 }); return MathUtils.lerp(4, 10, Math.min(1, t * 3)); }
  return 9;
}

/** O corpo de um bicho, pelo nome dele. Quem não é bicho não tem. */
/** O espantalho do treino: o pau fica no chão, e o corpo vai para onde o golpe o empurrou e volta, cada vez menos. */
function dummy(): Beast {
  const { root, lean } = trainer(), sway = { x: 0, z: 0, vx: 0, vz: 0 };
  return {
    root,
    update(f, dt) {
      const { push } = f as Prey & { push?: { x: number; z: number } }, c = Math.cos(f.heading), s = Math.sin(f.heading), px = push?.x ?? 0, pz = push?.z ?? 0;
      root.rotation.y = f.heading;
      // O empurrão, do mundo para o lado dele; e uma mola frouxa, que balança umas três vezes.
      const to = { x: (px * c - pz * s) * 0.085, z: (px * s + pz * c) * 0.085 };
      for (const k of ['x', 'z'] as const) { const v = k === 'x' ? 'vx' : 'vz'; sway[v] += ((to[k] - sway[k]) * 150 - sway[v] * 5.5) * dt; sway[k] = Math.max(-0.62, Math.min(0.62, sway[k] + sway[v] * dt)); }
      lean.rotation.set(sway.z, 0.35 * sway.x, -sway.x);
    },
    reset() { Object.assign(sway, { x: 0, z: 0, vx: 0, vz: 0 }); lean.rotation.set(0, 0, 0); },
  };
}
export function beastOf(kind: FoeKind): Beast | null {
  if (kind === 'boneco') return dummy();
  if (kind === 'lobo' || kind === 'encharcado' || kind === 'glacial' || kind === 'lobo-veio') return wolf(kind as Coat);
  if (kind.startsWith('cervo')) return quadruped(deerPlan(kind as Deer));
  if (kind.startsWith('urso')) return quadruped(bearPlan(kind as Bear));
  if (kind === 'javali' || kind === 'javali-velho') return boar(kind === 'javali-velho');
  if (kind === 'mula') return mule();
  if (kind === 'mancha' || kind === 'vulto' || kind === 'estaca' || kind === 'breu' || kind === 'apagador' || kind === 'lenhador') return obscure(kind);
  if (isCrowFoe(kind)) return crowBeast(kind);
  if (kind === 'arvore') return tree();
  if (kind === 'andarilho' || kind === 'anciao') return strider(kind);
  if (kind === 'toco') return stumpBeast();
  if (kind === 'leviata') return leviathan();
  if (kind === 'dragao') return dragon(FOES.dragao.gems!.at);
  return null;
}
