/**
 * O Dragão de Adamantita: uma serpe esculpida, de uma pele só, que anda apoiada nas asas. A forma está em `assets/models/dragao.glb`; aqui ela é vestida no esqueleto de quem anda em
 * quatro patas, ganha os golpes e os espinhos. Dormiu tanto encostado no veio que a pedra cresceu nele: seis fileiras de cristal. Os lugares delas são os de `FOES.dragao.gems`;
 * quando uma se parte nas regras, some daqui e ficam os tocos.
 */
import { type Bone, type BufferGeometry, ConeGeometry, Group, MathUtils, Matrix4, type Mesh, type MeshBasicMaterial, type Object3D, OctahedronGeometry, PointLight, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { bare, type Beast, calmStates, type Plan, quadruped, skin } from './quadruped';

const TEAL = '#1fd0a8';
export const DRAGON_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Bicho quente numa caverna fria. A forma vem do preenchimento, claro em cima e quase preto embaixo: contorno, só um fio. O verde fica só nos cristais.
  'dragao-escama': { glyphs: ':=xX8', color: '#cf8a5e', ink: [0.2, 1], gamma: 1, variety: 0, contour: 0.3, crease: 0.1 },
  'dragao-braco': { glyphs: ':=o8', color: '#ecc392', ink: [0.24, 1], gamma: 1, variety: 0, contour: 0.3, crease: 0.1 },
  'dragao-ventre': { glyphs: ':=x', color: '#8a4c3c', ink: [0.2, 0.95], gamma: 1, variety: 0, contour: 0.25, crease: 0.1 },
  'dragao-chifre': { glyphs: '=o8', color: '#f0dfbe', ink: [0.4, 1], variety: 0, contour: 0.5, crease: 0.1 },
  'dragao-asa': { glyphs: ':=x', color: '#c4482f', ink: [0.34, 0.98], gamma: 0.9, variety: 0, contour: 0.35, crease: 0.1, glow: 0.1 },
  'dragao-toco': { glyphs: '+x', color: '#3f6f66', ink: [0.4, 0.9], variety: 0, contour: 0.8, crease: 0.4 },
  adamantita: { glyphs: 'xX8', color: TEAL, core: '#a8ffe8', ink: [0.62, 1], variety: 0, contour: 0.8, crease: 0.6, glow: 0.95 },
  'dragao-olho': { glyphs: '#@', color: '#7ff5d8', core: '#ffffff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2.2 },
};

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const wild = (n: number) => { const s = Math.sin(n * 71.3 + 5.7) * 43758.5453; return s - Math.floor(s); };
/** Um cacho de cristal: lascas compridas que saem do mesmo ponto, a do meio maior. */
export function cluster(size: number, seed: number, count = 6): BufferGeometry[] {
  return Array.from({ length: count }, (_, i) => {
    const long = size * (i ? 0.5 + 0.35 * wild(seed + i) : 1), wide = size * (i ? 0.13 : 0.19), lean = i ? 0.45 + 0.4 * wild(seed * 3 + i) : 0.08, turn = (i / (count - 1)) * Math.PI * 2 + seed;
    return bare(new OctahedronGeometry(1, 0).scale(wide, long * 0.6, wide).translate(0, long * 0.42, 0).rotateZ(lean).rotateY(turn));
  });
}

// ------------------------------------------------------------------------------------------------------------ a escultura
/** As juntas da escultura, na ordem em que o arquivo as numera. */
const BONES = ['chest', 'hips', 'neck', 'head', 'tail0', 'tail1', 'tail2', ...[1, -1].flatMap((s) => ['upper', 'fore', 'hand', 'thigh', 'shin', 'hock', 'foot'].map((b) => `${b}${s}`)), 'jaw'];
let sculpture: { name: string; geometry: BufferGeometry }[] | null = null;
/** Guarda a escultura já lida. Sem ela o dragão existe, mas é só o que cresceu nele: quem monta o jogo a lê antes. */
export function sculpt(scene: Object3D): void { const parts: { name: string; geometry: BufferGeometry }[] = []; scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) parts.push({ name: (m.material as MeshBasicMaterial).name, geometry: m.geometry }); }); sculpture = parts; }
export const sculpted = (): boolean => !!sculpture;

/** Onde fica cada junta, nas medidas da escultura: o chão em zero, o meio do corpo em zero, a frente para +z. */
const STAND = 2.4, CHEST = 0.55, HIPS = -0.5, TAIL = [v(0, 1.7, -1.05), v(0.05, 1.35, -2.25), v(0.4, 1.05, -3.35), v(2.02, 1.27, -4.83)] as const;
/** Um espinho de cristal: lasca comprida, facetada, que nasce em `at` e aponta para `way`. Partido, fica o toco. */
type Thorn = readonly [at: readonly [number, number, number], way: readonly [number, number, number], long: number];
const thorn = ([at, way, long]: Thorn, stump: boolean): BufferGeometry => {
  const wide = 0.12 + 0.08 * long, tall = stump ? 0.24 : long;
  return bare(new ConeGeometry(1, 1, 5, 1).translate(0, 0.4, 0).scale(wide, tall, wide).applyQuaternion(new Quaternion().setFromUnitVectors(v(0, 1, 0), v(...way).normalize())).translate(...at));
};
/** Os espinhos de cada cristal das regras, na ordem de `FOES.dragao.gems`: ombros, quadris, peito e raiz da cauda. Cada fileira é uma proteção inteira, e some inteira. */
function row(i: number): readonly (readonly [bone: string, thorns: readonly Thorn[]])[] {
  const s = i % 2 ? -1 : 1;
  if (i < 2) return [['chest', [[[s * 0.46, 2.93, 0.8], [s * 0.6, 1, -0.3], 1.05], [[s * 0.5, 2.8, 0.25], [s * 0.85, 1, -0.6], 1.3]]], [`upper${s}`, [[[s * 1.35, 3.0, 0.55], [s * 0.2, 1, -0.5], 0.85]]]];
  if (i < 4) return [['hips', [[[s * 0.4, 2.05, -0.38], [s * 0.9, 1, -0.7], 1.0], [[s * 0.38, 1.9, -0.9], [s * 1, 1, -1], 0.9]]]];
  if (i === 4) return [['chest', [[[0, 3.05, 0.72], [0, 1, -0.5], 1.2], [[0, 2.95, 0.2], [0, 1, -0.65], 1.35], [[0.12, 1.92, 1.38], [0.25, -0.5, 1], 0.7], [[-0.12, 1.92, 1.38], [-0.25, -0.5, 1], 0.7]]], ['neck', [[[0, 3.2, 1.04], [0, 0.8, -1], 0.75]]]];
  return [['hips', [[[0, 2.5, -0.28], [0, 1, -0.8], 1.2], [[0, 2.2, -0.82], [0, 1, -0.9], 1.1]]], ['tail0', [[[0, 1.9, -1.38], [0, 1, -1], 0.9], [[0.02, 1.62, -1.98], [0, 1, -1.1], 0.7]]], ['tail1', [[[0.14, 1.4, -2.6], [0, 1, -1.1], 0.5]]]];
}

export function dragon(gems: readonly (readonly [number, number, number])[]): Beast {
  const live: Group[][] = gems.map(() => []), stumps: Group[][] = gems.map(() => []);
  const plan: Plan = {
    // Serpe: as asas são os braços. O cotovelo passa do dorso, e o punho é que pisa.
    big: 1.66, whip: 1.7, stand: STAND, fore: [1.52, 3.3], hind: [0.77, 0.89], hock: { up: 0.62, back: 0.25 }, elbow: [0.73, 0.51, -0.46], soar: [4.5, 2.5, 0.2],
    shoulder: [0.75, 0.25, 0.25], hip: [0.55, -0.65, 0.1], rest: { x: 2.75, fore: 1.05, hind: -0.45, back: 0.85 }, chest: CHEST, hips: HIPS,
    foreLimb: [[0.1, 0.1], [0.1, 0.1]], hindLimb: [[0.1, 0.1], [0.1, 0.1], [0.1, 0.1]], paw: () => bare(new OctahedronGeometry(0.01, 0)), thigh: 'dragao-escama', shin: 'dragao-escama', foot: 'dragao-escama',
    stride: [2.2, 0.36], gallop: [40, 60], idle: { neck: 0, head: 0, tail: 0.34 },
    dress({ neck, head, jaw, hips, tails }) {
      neck.position.set(0, 0.5, 0.6);
      head.position.set(0, 0.75, 0.85);
      jaw.position.set(0, -0.4, 0.3);
      tails.forEach((t, i) => { const from = TAIL[i]!, long = i ? TAIL[i - 1]!.distanceTo(from) : 0; t.position.set(0, i ? 0 : from.y - STAND, i ? -long : from.z - HIPS); (i ? tails[i - 1]! : hips).add(t); });
    },
    flesh(bones, root) {
      const at = new Matrix4().copy(root.matrixWorld).invert(), inverse = new Map(BONES.map((name) => [name, new Matrix4().multiplyMatrices(at, bones[name]!.matrixWorld).invert()]));
      // A cauda foi esculpida em curva: cada parte se prende na direção em que está, e o esqueleto a endireita.
      TAIL.slice(0, 3).forEach((from, i) => inverse.set(`tail${i}`, new Matrix4().compose(from, new Quaternion().setFromUnitVectors(v(0, 0, -1), TAIL[i + 1]!.clone().sub(from).normalize()), v(1, 1, 1)).invert()));
      const skeleton = new Skeleton(BONES.map((name) => bones[name] as Bone), BONES.map((name) => inverse.get(name)!));
      for (const { name, geometry } of sculpture ?? []) { const m = new SkinnedMesh(geometry, skin([bare(new OctahedronGeometry(0.01, 0))], name).material); m.bind(skeleton, new Matrix4()); m.frustumCulled = false; root.add(m); }
      /** Prende uma peça, feita nas medidas da escultura, à junta `bone`. */
      const pin = (bone: string, parts: BufferGeometry[], material: string): Group => { const g = new Group().add(skin(parts.map((o) => o.applyMatrix4(inverse.get(bone)!)), material)); bones[bone]!.add(g); return g; };
      gems.forEach((_, i) => { for (const [bone, thorns] of row(i)) { live[i]!.push(pin(bone, thorns.map((t) => thorn(t, false)), 'adamantita')); const s = pin(bone, thorns.map((t) => thorn(t, true)), 'dragao-toco'); s.visible = false; stumps[i]!.push(s); } });
      pin('head', [1, -1].map((s) => bare(new SphereGeometry(1, 8, 6).scale(0.045, 0.04, 0.06).translate(s * 0.19, 3.41, 2.6))), 'dragao-olho');
      // O fogo dele aparece por fora: uma luz quente na frente do peito, que acende a cara, os braços e quem está perto.
      const ember = new PointLight('#ffc496', 24, 11.5, 1.1);
      ember.position.set(0, 3.7, 3.6);
      root.add(ember);
    },
    grounded: (f) => calmStates.has(f.state) || (f.state === 'golpe' && f.blow === 4 && f.t > 1.05 && f.t < 1.95),
    live(f) { f.gems?.forEach((left, i) => { for (const g of live[i]!) g.visible = left > 0; for (const g of stumps[i]!) g.visible = left <= 0; }); },
    pose(f, goal, clock) {
      const { state, t } = f;
      // Dormindo, é um monte de pedra: barriga no chão, as asas por cima e a cabeça de lado.
      if (state === 'vigia') { Object.assign(goal, { low: 1.2, neck: -0.72, head: 0.35 + 0.02 * Math.sin(clock * 1.4), tail: 0.72, lash: 0.8 }); return 2; }
      if (state === 'nasce') return 3;
      // Acorda: ergue-se, abre as asas e ruge.
      if (state === 'avisa') { Object.assign(goal, t < 0.5 ? { low: 0.3, neck: -0.2 } : { rear: 0.2, wings: 1, tail: 0.6, neck: 0.12, head: 0.5 + 0.05 * Math.sin(t * 24), jaw: 0.75, roll: 0.02 * Math.sin(t * 20) }); return t < 0.5 ? 5 : 8; }
      if (state === 'golpe') switch (f.blow) {
        // Abre as asas, ergue-se nas patas e cai com o corpo todo.
        case 1: if (t < 1.12) { Object.assign(goal, { rear: 0.5, wings: 1, tail: 0.95, jaw: 0.6, head: 0.3 }); return 6; } if (t < 1.6) { Object.assign(goal, { low: 0.55, pitch: 0.08, jaw: 0.75, neck: -0.35, head: 0.35 }); return 26; } return 6;
        // Encolhe para um lado e varre para o outro.
        case 2: if (t < 0.78) { Object.assign(goal, { twist: 0.34 * f.side, lash: 1.1 * f.side, low: 0.2 }); return 7; } if (t < 1.2) { Object.assign(goal, { twist: -0.8 * f.side, lash: -1.5 * f.side, low: 0.24, roll: 0.1 * f.side, jaw: 0.4 }); return 17; } return 5;
        // Enche o peito, e solta.
        case 3: if (t < 1.02) { Object.assign(goal, { neck: 0.28, head: 0.05, jaw: 0.05, pitch: -0.14 }); return 5; } if (t < 2.75) { Object.assign(goal, { neck: -0.45 + 0.04 * Math.sin(t * 22), head: 0.42, jaw: 0.75, low: 0.26 }); return 15; } return 6;
        case 4: if (t < 1.02) { Object.assign(goal, { neck: -0.4, head: 0.3, low: 0.35, jaw: 0.2 }); return 8; } if (t < 1.98) { Object.assign(goal, { neck: -0.55, head: 0.45, low: 0.24, jaw: 0.45 }); return 14; } return 5;
        // O braço-asa sobe e desaba de lado.
        default: if (t < 0.68) { Object.assign(goal, { rear: 0.1, paw: 0.8, sweep: 0.5, roll: -0.14, jaw: 0.35, neck: 0.08 }); return 10; } if (t < 0.98) { Object.assign(goal, { rear: 0.02, paw: 0.15, sweep: -1.5, roll: 0.14, jaw: 0.65, neck: -0.15, head: 0.2, low: 0.14 }); return 24; } return 7;
      }
      if (state === 'aparado') { Object.assign(goal, { low: 0.8, tail: 0.6, pitch: 0.06, roll: 0.05 * Math.sin(t * 5), neck: -0.6, head: 0.2 + 0.14 * Math.sin(t * 4), jaw: 0.25 }); return 9; }
      if (state === 'morto') { Object.assign(goal, { low: 1.3, roll: 0.26 * f.side, tail: 0.75, neck: -0.85, head: 0.35, jaw: 0.3 }); return MathUtils.lerp(2, 7, Math.min(1, t * 2)); }
      return 6;
    },
  };
  return quadruped(plan);
}
