/**
 * O leviatã da nascente: uma escultura de uma pele só (`assets/models/leviata.glb`), presa numa linha de juntas do focinho à ponta da cauda. Vive na bacia. Com água, o que se vê dele é a
 * vela cortando a superfície, ou o peito erguido na beira; sem água, ele sobe na pedra e fica ali, aberto, até ela voltar.
 */
import { type Bone, type BufferGeometry, Group, MathUtils, Matrix4, type Mesh, type MeshBasicMaterial, type Object3D, PointLight, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three';
import type { AsciiMaterialDef } from 'glifo3d';
import { bare, type Beast, type Prey, skin } from './quadruped';

export const LEVIATHAN_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Couro de água funda: o claro só no lombo, e o resto some para baixo. O vermelho fica nas membranas e na garganta.
  'leviata-couro': { glyphs: ':=xX8', color: '#5fa3a0', ink: [0.2, 1], gamma: 1, variety: 0, contour: 0.35, crease: 0.12 },
  'leviata-ventre': { glyphs: ':=o', color: '#b9c4a4', ink: [0.24, 1], gamma: 1, variety: 0, contour: 0.3, crease: 0.1 },
  'leviata-osso': { glyphs: '=o8', color: '#d8c79c', ink: [0.4, 1], variety: 0, contour: 0.6, crease: 0.15 },
  'leviata-membrana': { glyphs: ':=x', color: '#e0614c', ink: [0.36, 1], gamma: 0.9, variety: 0, contour: 0.4, crease: 0.1, glow: 0.18 },
  'leviata-boca': { glyphs: 'xX8', color: '#c9402f', core: '#ff9a72', ink: [0.5, 1], variety: 0, contour: 0.2, crease: 0, glow: 0.4 },
  'leviata-olho': { glyphs: '#@', color: '#9dffe9', core: '#ffffff', ink: [1, 1], variety: 0, contour: 0, crease: 0, glow: 2.2 },
};
/** As juntas, na ordem em que o arquivo as numera, e onde cada uma fica na escultura. */
const JOINTS: readonly (readonly [name: string, at: readonly [number, number, number], from: string | null])[] = [
  ['head', [0, 0.15, 5], 'neck'], ['neck', [0, 0, 4.1], 'chest'], ['chest', [0, -0.1, 3], 'trunk'], ['trunk', [0, -0.1, 1.9], null],
  ['tail0', [0, -0.1, 0.8], 'trunk'], ['tail1', [0, -0.1, -1], 'tail0'], ['tail2', [-0.15, -0.1, -2.8], 'tail1'], ['tail3', [-0.4, 0, -4.4], 'tail2'],
  ['jaw', [0, -0.05, 5.35], 'head'], ['finL', [1, -0.25, 3.7], 'chest'], ['finR', [-1, -0.25, 3.7], 'chest'],
];
/** Quanto ele é maior que a escultura. */
const BIG = 1.25;
let sculpture: { name: string; geometry: BufferGeometry }[] | null = null;
/** Guarda a escultura já lida; quem monta o jogo a lê antes. */
export function sculptLeviathan(scene: Object3D): void { const parts: { name: string; geometry: BufferGeometry }[] = []; scene.traverse((o) => { const m = o as Mesh; if (m.isMesh) parts.push({ name: (m.material as MeshBasicMaterial).name, geometry: m.geometry }); }); sculpture = parts; }

/** Altura e avanço do tronco; quanto cada trecho empina (negativo levanta o focinho); boca; cabeça para o lado; tombo; nadadeiras abertas; e quanto ele anda em roda lá embaixo. */
const REST = { y: 0, z: 0, trunk: 0, chest: 0, neck: 0, head: 0, jaw: 0, yaw: 0, roll: 0, fins: 0, tail: 0, lash: 0, swim: 0 };
type Pose = typeof REST;
const UNDER: Partial<Pose> = { y: -1.75, z: -2, swim: 1, fins: 0.2 };
const RAISED: Partial<Pose> = { y: -0.15, z: -2.5, trunk: -0.92, chest: -0.26, neck: 0.46, head: 0.74, jaw: -0.12, fins: 0.35, tail: 0.3 };
const BEACHED: Partial<Pose> = { y: 1.25, z: -2.6, trunk: 0.02, chest: 0.04, neck: 0.02, head: 0.05, jaw: 0.02, fins: -0.2, tail: -0.16 };

export function leviathan(): Beast {
  const root = new Group(), drift = new Group(), at = new Map(JOINTS.map(([name, p]) => [name, new Vector3(...p)])), bones = Object.fromEntries(JOINTS.map(([name]) => [name, new Group()])) as Record<string, Group>;
  root.scale.setScalar(BIG);
  root.add(drift);
  for (const [name, p, from] of JOINTS) { bones[name]!.position.set(...p); if (from) { bones[name]!.position.sub(at.get(from)!); bones[from]!.add(bones[name]!); } else drift.add(bones[name]!); }
  const { trunk, chest, neck, head, jaw, finL, finR } = bones as Record<'trunk' | 'chest' | 'neck' | 'head' | 'jaw' | 'finL' | 'finR', Group>, tails = [0, 1, 2, 3].map((i) => bones[`tail${i}`]!);
  const skeleton = new Skeleton(JOINTS.map(([name]) => bones[name] as unknown as Bone), JOINTS.map(([, p]) => new Matrix4().makeTranslation(-p[0], -p[1], -p[2])));
  for (const { name, geometry } of sculpture ?? []) { const m = new SkinnedMesh(geometry, skin([bare(new SphereGeometry(0.01, 4, 3))], name).material); m.bind(skeleton, new Matrix4()); m.frustumCulled = false; root.add(m); }
  head.add(skin([1, -1].map((s) => bare(new SphereGeometry(1, 8, 6).scale(0.12, 0.13, 0.22).translate(s * 0.79, 0.27, 1.55))), 'leviata-olho'));
  // A garganta acesa: clareia a pedra embaixo dele quando a boca abre.
  const ember = new PointLight('#7fe9d8', 14, 9, 1.2);
  ember.position.set(0, 0, 2.6);
  head.add(ember);

  const now: Pose = { ...REST, ...UNDER }, goal: Pose = { ...REST };
  /** `veer` é quanto o rumo do nado está virado em relação ao dele, sempre pelo lado curto: a volta que ele dá na bacia não se acumula. */
  let yaw = 0, clock = Math.random() * 9, round = Math.random() * 6, veer = 0;
  const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const place = () => {
    const wave = Math.sin(clock * 1.3), swim = now.swim;
    root.rotation.y = yaw;
    // Lá embaixo ele nada em roda, e só a vela aparece. No meio da subida o lado não troca: segue o que já vinha.
    const off = round + Math.PI / 2 - yaw;
    veer = swim > 0.98 || swim < 0.02 ? near(off) : veer + near(off - veer);
    drift.position.set(Math.sin(round - yaw) * 2.7 * swim, 0, Math.cos(round - yaw) * 2.7 * swim);
    drift.rotation.y = veer * swim;
    trunk.position.set(0, now.y + 0.07 * wave * (1 - 0.6 * swim), now.z + at.get('trunk')!.z * swim);
    trunk.rotation.set(now.trunk + 0.025 * wave, now.yaw * 0.25, now.roll, 'YXZ');
    chest.rotation.set(now.chest + 0.02 * Math.sin(clock * 1.3 - 0.5), now.yaw * 0.35 - 0.1 * swim * Math.sin(clock * 1.8), 0, 'YXZ');
    neck.rotation.set(now.neck, now.yaw * 0.5 - 0.12 * swim * Math.sin(clock * 1.8 - 0.6), 0, 'YXZ');
    head.rotation.set(now.head + 0.03 * Math.sin(clock * 1.7), now.yaw * 0.5, now.roll * 0.4, 'YXZ');
    jaw.rotation.x = now.jaw + 0.03 * Math.sin(clock * 1.7 - 0.4);
    tails.forEach((t, i) => t.rotation.set(now.tail * (i < 3 ? 1 : 0.4), now.lash * (0.5 + 0.2 * i) + (0.1 + 0.05 * i) * Math.sin(clock * 1.8 - 1.1 * (i + 1)) * (0.5 + swim), 0, 'YXZ'));
    const flap = 0.12 * Math.sin(clock * 1.6);
    finL.rotation.set(0, 0, now.fins + flap); finR.rotation.set(0, 0, -now.fins - flap);
    ember.intensity = 5 + 26 * Math.max(0, now.jaw + 0.1);
  };
  /** A pose deste instante, e com que pressa ele chega nela. */
  const aim = (f: Prey): number => {
    const { state, t } = f, up = (more: Partial<Pose>) => Object.assign(goal, REST, RAISED, more);
    if (state === 'morto') { Object.assign(goal, REST, BEACHED, { y: 1.1 - 3.6 * MathUtils.smoothstep(t, 1.6, 3.4), roll: 0.55 * f.side, jaw: 0.25, neck: 0.12, head: 0.2, fins: -0.35 }); return 3; }
    if (f.dry) {
      // Encalhado: o peito na pedra, a cauda na bacia vazia. Debate-se, e arfa.
      const thrash = Math.max(0, Math.sin(t * 2.1)) ** 3;
      Object.assign(goal, REST, BEACHED, { y: 1.25 + 0.22 * thrash, jaw: 0.02 + 0.16 * (0.5 + 0.5 * Math.sin(t * 4.4)), yaw: 0.26 * Math.sin(t * 1.5), roll: 0.09 * Math.sin(t * 2.1), fins: -0.2 + 0.5 * thrash, lash: 0.45 * Math.sin(t * 2.6) });
      return 7;
    }
    if (state === 'vigia' || state === 'retorna' || state === 'nasce') { Object.assign(goal, REST, UNDER); return 2.4; }
    // Acorda: sobe devagar, e ruge com a cabeça para trás.
    if (state === 'avisa') { up(t < 0.7 ? { y: -0.9 } : { y: 0.35, trunk: -1.1, neck: 0.2, head: 0.35 + 0.05 * Math.sin(t * 26), jaw: 0.3, fins: 0.75 }); return t < 0.7 ? 4 : 6; }
    if (state === 'aparado' || state === 'ferido') { up({ y: -0.4, neck: 0.75, head: 0.95 + 0.12 * Math.sin(t * 4), jaw: 0.1, roll: 0.1 * Math.sin(t * 5), fins: 0 }); return 8; }
    if (state === 'golpe') switch (f.blow) {
      // Ergue-se inteiro e cai de peito na pedra.
      case 1: if (t < 1.16) { up({ y: 0.95, z: -2.2, trunk: -1.2, chest: -0.2, neck: 0.3, head: 0.6, jaw: 0.15, fins: 0.9 }); return 6; } if (t < 1.75) { Object.assign(goal, REST, BEACHED, { y: 1.05, z: -1.2, jaw: 0.1, fins: -0.3 }); return 26; } up({}); return 4;
      // Enche a garganta, baixa a cabeça e varre com o jato.
      case 2: if (t < 1.0) { up({ y: 0.1, neck: 0.1, head: 0.4, jaw: -0.25, chest: -0.45 }); return 6; } if (t < 2.5) { up({ y: -0.35, trunk: -0.62, chest: 0.05, neck: 0.42, head: 0.28 + 0.03 * Math.sin(t * 24), jaw: 0.24 }); return 12; } up({}); return 5;
      // Baixa a cabeça para a água, e ela atende lá longe.
      case 3: if (t < 1.1) { up({ y: -0.5, neck: 0.9, head: 1.0, jaw: 0.05, fins: 0.9 }); return 6; } up({ y: 0.1, neck: 0.3, head: 0.6, jaw: 0.2 }); return t < 1.5 ? 14 : 5;
      // Recolhe o pescoço para um lado e morde reto.
      default: if (t < 0.7) { up({ z: -3, trunk: -1.05, chest: -0.5, neck: 0.75, head: 0.85, jaw: 0.28, yaw: 0.3 * f.side }); return 9; } if (t < 1.02) { up({ y: 0.1, z: -1.3, trunk: -0.32, chest: 0.12, neck: 0.1, head: 0.12, jaw: t < 0.86 ? 0.3 : -0.25 }); return 26; } up({}); return 6;
    }
    up({ yaw: 0.1 * Math.sin(clock * 0.9) });
    return 5;
  };
  return {
    root,
    reset(f) { yaw = f.heading; Object.assign(now, REST, UNDER); place(); },
    update(f, dt, look) {
      if (dt <= 0) return;
      clock += dt;
      round += dt * 0.42;
      const quick = aim(f), ease = 1 - Math.exp(-dt * quick);
      for (const k of Object.keys(now) as (keyof Pose)[]) now[k] += (goal[k] - now[k]) * (k === 'swim' ? 1 - Math.exp(-dt * 2.6) : ease);
      if (f.state !== 'morto' && f.state !== 'vigia') { const to = f.state === 'golpe' || f.dry ? f.heading : Math.atan2(look.x - f.x, look.z - f.z), d = to - yaw; yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * (f.state === 'golpe' ? 8 : 4))); }
      place();
    },
  };
}
