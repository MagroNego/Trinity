/**
 * O Dragão de Adamantita: comprido e baixo, feito para galeria. Dormiu tanto encostado no veio que a pedra cresceu nele: seis cachos de cristal no corpo. Os
 * lugares deles são os de `FOES.dragao.gems`; quando um se parte nas regras, some daqui e fica o toco.
 */
import { type BufferGeometry, CatmullRomCurve3, DoubleSide, Group, MathUtils, Mesh, OctahedronGeometry, TubeGeometry, Vector3 } from 'three';
import { BufferAttribute, BufferGeometry as Geometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { ball, bare, type Beast, calmStates, hull, type Plan, quadruped, skin, tuft } from './quadruped';

const TEAL = '#46dcbc';
export const DRAGON_MATERIALS: Record<string, AsciiMaterialDef> = {
  'dragao-escama': { glyphs: 'vV8', color: '#8d95ba', ink: [0.44, 1], gamma: 0.9, variety: 0.15, contour: 1, crease: 0.35 },
  'dragao-dorso': { glyphs: 'xX%', color: '#5c5f86', ink: [0.4, 0.95], variety: 0, contour: 1, crease: 0.4 },
  'dragao-ventre': { glyphs: '=o0', color: '#b7a284', ink: [0.42, 1], variety: 0, contour: 0.8, crease: 0.4 },
  'dragao-asa': { glyphs: ':+x', color: '#8d4a5e', ink: [0.34, 0.92], variety: 0, contour: 1, crease: 0.4 },
  adamantita: { glyphs: 'xX8', color: TEAL, core: '#effffa', ink: [0.75, 1], variety: 0, contour: 1, crease: 0.5, glow: 1.5 },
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
const horn = (points: Vector3[], thick: number, tip = 0.25) => {
  const curve = new CatmullRomCurve3(points), g = new TubeGeometry(curve, 10, 1, 7), at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) { const k = Math.floor(i / 8) / 10, c = curve.getPointAt(k), r = thick * (1 - (1 - tip) * k); at.setXYZ(i, c.x + (at.getX(i) - c.x) * r, c.y + (at.getY(i) - c.y) * r, c.z + (at.getZ(i) - c.z) * r); }
  g.computeVertexNormals();
  return bare(g);
};
/** O pano de uma asa dobrada: triângulos entre o braço e os dedos. */
const web = (points: readonly Vector3[]): BufferGeometry => {
  const p: number[] = [];
  for (let i = 1; i + 1 < points.length; i++) for (const [a, b, c] of [[points[0]!, points[i]!, points[i + 1]!], [points[0]!, points[i + 1]!, points[i]!]] as const) p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const g = new Geometry().setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
};

const STAND = 1.72;
/** `gems` são os lugares dos cristais, medidos do chão: para o lado, para cima e para a frente. */
export function dragon(gems: readonly (readonly [number, number, number])[]): Beast {
  const live: Group[] = [], stumps: Group[] = [], wings = [new Group(), new Group()], CHEST = 0.82, HIPS = -0.92;
  let spread = 0, rage = 0;
  const plan: Plan = {
    stand: STAND, fore: [0.86, 0.84], hind: [0.82, 0.8], hock: { up: 0.36, back: 0.16 },
    shoulder: [0.62, -0.18, 0.28], hip: [0.56, -0.14, -0.24], rest: { x: 0.86, fore: 1.35, hind: -1.3 }, chest: CHEST, hips: HIPS,
    foreLimb: [[0.34, 0.22], [0.23, 0.17]], hindLimb: [[0.4, 0.25], [0.24, 0.17], [0.17, 0.16]], paw: () => mergeGeometries([ball(0, 0.1, 0.08, 0.24, 0.12, 0.27), ...[-0.14, 0, 0.14].map((x) => tuft([x, 0.08, 0.3], [x * 0.8, -0.18, 1], 0.24, 0.05))]),
    thigh: 'dragao-escama', shin: 'dragao-dorso', foot: 'dragao-dorso', stride: [2, 0.32], gallop: [4.2, 7.5], idle: { low: 0.06, neck: 0.12, head: -0.32, jaw: 0.08, tail: 0.18 },
    dress({ chest, hips, neck, head, jaw, tails }) {
      chest.add(skin([hull([[-0.95, 0.02, 0.56, 0.6], [-0.4, 0.08, 0.68, 0.7], [0.15, 0.12, 0.7, 0.72], [0.6, 0.14, 0.54, 0.58], [0.9, 0.18, 0.36, 0.4]], 18)], 'dragao-escama'),
        skin([hull([[-0.8, -0.28, 0.42, 0.34], [0, -0.26, 0.5, 0.4], [0.62, -0.14, 0.38, 0.36]], 14)], 'dragao-ventre'),
        // A crista: placas em pé pela espinha.
        skin([-0.7, -0.32, 0.06, 0.44].map((z, i) => tuft([0, 0.62 + 0.1 * Math.sin(i), z], [0, 1, -0.75], 0.5, 0.16)), 'dragao-dorso'));
      hips.add(skin([hull([[0.95, 0.02, 0.56, 0.6], [0.4, 0.04, 0.6, 0.62], [-0.2, 0.04, 0.6, 0.6], [-0.7, 0.04, 0.42, 0.44], [-1, 0.04, 0.27, 0.29]], 18)], 'dragao-escama'),
        skin([0.5, 0.1, -0.32, -0.7].map((z) => tuft([0, 0.54 + 0.12 * z, z], [0, 1, -0.75], 0.44, 0.15)), 'dragao-dorso'));
      neck.position.set(0, 0.26, 0.72);
      neck.add(skin([hull([[-0.25, -0.02, 0.4, 0.44], [0.2, 0.05, 0.33, 0.36], [0.65, 0.22, 0.27, 0.29], [1.05, 0.44, 0.22, 0.24], [1.3, 0.6, 0.19, 0.21]], 14)], 'dragao-escama'),
        skin([[0.1, 0.36], [0.48, 0.42], [0.86, 0.6]].map(([z, y]) => tuft([0, y!, z!], [0, 1, -0.6], 0.34, 0.11)), 'dragao-dorso'));
      head.position.set(0, 0.62, 1.32);
      head.add(skin([hull([[-0.24, 0.02, 0.2, 0.2], [0.02, 0.05, 0.28, 0.24], [0.3, 0.02, 0.22, 0.17], [0.62, -0.03, 0.15, 0.11], [0.86, -0.05, 0.1, 0.075]], 14), ball(0.12, 0.06, 0.8, 0.05, 0.05, 0.07), ball(-0.12, 0.06, 0.8, 0.05, 0.05, 0.07)], 'dragao-escama'),
        // Chifres para trás, e a sobrancelha que faz a cara dele.
        skin([1, -1].flatMap((s) => [horn([v(s * 0.16, 0.18, -0.06), v(s * 0.3, 0.36, -0.4), v(s * 0.34, 0.42, -0.85), v(s * 0.24, 0.62, -1.15)], 0.085), horn([v(s * 0.2, 0.06, -0.1), v(s * 0.4, 0.06, -0.38), v(s * 0.46, 0.16, -0.62)], 0.05), tuft([s * 0.2, 0.2, 0.12], [s * 0.6, 0.25, 1], 0.26, 0.065)]), 'dragao-ventre'),
        skin([1, -1].map((s) => ball(s * 0.215, 0.1, 0.2, 0.05, 0.036, 0.075)), 'dragao-olho'),
        skin([0.34, 0.5, 0.66, 0.8].flatMap((z) => [1, -1].map((s) => tuft([s * (0.19 - 0.12 * (z - 0.34)), -0.11, z], [0, -1, 0], 0.13, 0.026))), 'osso'));
      jaw.position.set(0, -0.08, 0.04);
      jaw.add(skin([hull([[0, -0.04, 0.2, 0.08], [0.4, -0.06, 0.155, 0.06], [0.76, -0.05, 0.085, 0.04]], 12)], 'dragao-dorso'), skin([0.36, 0.54, 0.7].flatMap((z) => [1, -1].map((s) => tuft([s * (0.15 - 0.12 * (z - 0.36)), 0.0, z], [0, 1, 0], 0.11, 0.022))), 'osso'));
      // A cauda: três partes, e na ponta uma clava de osso.
      const parts = [[0.27, 0.2, 1.15], [0.2, 0.13, 1.1], [0.13, 0.07, 1]] as const;
      parts.forEach(([a, b, long], i) => {
        const t = tails[i]!;
        t.position.set(0, i ? 0 : 0.04, i ? -parts[i - 1]![2] : -0.95);
        (i ? tails[i - 1]! : hips).add(t);
        t.add(skin([hull([[0.1, 0, a, a * 1.05], [-long / 2, 0, (a + b) / 2, (a + b) / 2], [-long, 0, b, b]], 12)], 'dragao-escama'), skin([0.2, 0.62].map((k) => tuft([0, a * 0.8, -long * k], [0, 1, -0.9], 0.3 - 0.06 * i, 0.09)), 'dragao-dorso'));
      });
      tails[2]!.add(skin([ball(0, 0, -1.08, 0.17, 0.14, 0.24), ...[[1, 0.2], [-1, 0.2], [0.35, 1], [-0.35, 1]].map(([x, y]) => tuft([0.1 * x!, 0.08 * y!, -1.12], [x!, y!, -0.5], 0.34, 0.06))], 'dragao-ventre'));
      // As asas, encolhidas: naquelas galerias nunca abriram de todo.
      wings.forEach((w, i) => {
        const s = i ? -1 : 1, root = v(0, 0, 0), elbow = v(s * 0.5, 0.86, -0.34), tips = [v(s * 0.62, 0.66, -1.35), v(s * 0.52, 0.18, -1.85), v(s * 0.34, -0.2, -1.6), v(s * 0.1, -0.28, -0.9)];
        w.position.set(s * 0.42, 0.5, 0.05);
        w.add(skin([horn([root, elbow], 0.1, 0.7), ...tips.slice(0, 3).map((t) => horn([elbow, elbow.clone().lerp(t, 0.5).add(v(s * 0.08, 0.1, 0)), t], 0.055, 0.3))], 'dragao-dorso'));
        const cloth = skin([web([elbow, ...tips, root])], 'dragao-asa');
        cloth.traverse((o) => { if ((o as Mesh).isMesh) ((o as Mesh).material as { side?: number }).side = DoubleSide; });
        w.add(cloth);
        chest.add(w);
      });
      gems.forEach(([x, y, z], i) => {
        // Cada cacho vai com a metade do corpo em que está, virado para fora dela.
        const front = z > 0, on = front ? chest : hips, g = new Group(), stump = new Group();
        for (const o of [g, stump]) { o.position.set(x * 0.72, y - STAND - 0.1, z - (front ? CHEST : HIPS)); o.rotation.set(Math.abs(x) < 0.1 ? (front ? 1.15 : -0.95) : 0, 0, -Math.sign(x) * 0.62); }
        g.add(skin(cluster(0.98, i * 1.7 + 0.4), 'adamantita'));
        stump.add(skin(cluster(0.26, i * 2.3 + 1, 5), 'dragao-dorso'));
        stump.visible = false;
        live.push(g); stumps.push(stump);
        on.add(g, stump);
      });
    },
    grounded: (f) => calmStates.has(f.state) || (f.state === 'golpe' && f.blow === 4 && f.t > 1.05 && f.t < 1.95),
    live(f, dt) {
      f.gems?.forEach((left, i) => { live[i]!.visible = left > 0; stumps[i]!.visible = left <= 0; });
      const open = f.state === 'morto' || f.state === 'vigia' ? 0 : (f.state === 'golpe' && (f.blow === 3 || f.blow === 1)) || f.state === 'avisa' ? 1 : 0.28 + 0.4 * rage;
      rage += ((f.gems?.some((g) => g > 0) ? 0 : 1) - rage) * (1 - Math.exp(-2 * dt));
      spread += (open - spread) * (1 - Math.exp(-6 * dt));
      wings.forEach((w, i) => w.rotation.set(0.12 * spread, (i ? 1 : -1) * 0.5 * spread, (i ? 1 : -1) * (0.3 - 0.95 * spread)));
    },
    pose(f, goal, clock) {
      const { state, t } = f;
      // Dormindo, é um monte de pedra: barriga no chão, cabeça entre as patas.
      if (state === 'vigia') { Object.assign(goal, { low: 0.92, neck: -0.62, head: 0.35 + 0.02 * Math.sin(clock * 1.4), jaw: 0, tail: -0.2, lash: 0.9 }); return 2; }
      if (state === 'nasce') return 3;
      // Acorda: ergue-se, abre as asas e ruge.
      if (state === 'avisa') { Object.assign(goal, t < 0.5 ? { low: 0.3, neck: 0.1, head: -0.1 } : { rear: 0.22, neck: 0.75, head: -0.55 + 0.05 * Math.sin(t * 24), jaw: 1.1, roll: 0.02 * Math.sin(t * 20) }); return t < 0.5 ? 5 : 8; }
      if (state === 'golpe') switch (f.blow) {
        // Ergue-se nas patas de trás e cai com o corpo todo.
        case 1: if (t < 1.12) { Object.assign(goal, { rear: 0.8, jaw: 0.8, neck: 0.3 }); return 6; } if (t < 1.6) { Object.assign(goal, { rear: 0, low: 0.4, pitch: 0.12, jaw: 1, neck: -0.35 }); return 26; } return 6;
        // Encolhe para um lado e varre para o outro.
        case 2: if (t < 0.78) { Object.assign(goal, { twist: 0.34 * f.side, lash: 1.1 * f.side, neck: 0.3, low: 0.2 }); return 7; } if (t < 1.2) { Object.assign(goal, { twist: -0.8 * f.side, lash: -1.5 * f.side, low: 0.24, roll: 0.1 * f.side, jaw: 0.5 }); return 17; } return 5;
        // Enche o peito, e solta.
        case 3: if (t < 1.02) { Object.assign(goal, { neck: 0.85, head: -0.5, jaw: 0.1, pitch: -0.12, low: 0 }); return 5; } if (t < 2.75) { Object.assign(goal, { neck: -0.06 + 0.04 * Math.sin(t * 22), head: -0.12, jaw: 1.05, pitch: 0.08, low: 0.22 }); return 15; } return 6;
        case 4: if (t < 1.02) { Object.assign(goal, { neck: -0.2, head: -0.55, low: 0.26, pitch: 0.1, dig: t > 0.15 ? 1 : 0, jaw: 0.25 }); return 8; } if (t < 1.98) { Object.assign(goal, { neck: -0.28, head: -0.62, low: 0.16, jaw: 0.5 }); return 14; } return 5;
        default: if (t < 0.68) { Object.assign(goal, { rear: 0.3, paw: 0.9, sweep: 0.7, roll: -0.12, jaw: 0.5, neck: 0.25 }); return 10; } if (t < 0.98) { Object.assign(goal, { rear: 0.05, paw: 0.35, sweep: -0.9, roll: 0.14, jaw: 0.95, neck: -0.05, low: 0.12 }); return 24; } return 7;
      }
      if (state === 'aparado') { Object.assign(goal, { low: 0.62, pitch: 0.1, roll: 0.06 * Math.sin(t * 5), neck: -0.62, head: 0.1 + 0.14 * Math.sin(t * 4), jaw: 0.35, tail: -0.25 }); return 9; }
      if (state === 'morto') { Object.assign(goal, { low: 1.12, roll: 0.34 * f.side, neck: -0.72, head: 0.4, jaw: 0.5, tail: -0.3 }); return MathUtils.lerp(2, 7, Math.min(1, t * 2)); }
      return 6;
    },
  };
  return quadruped(plan);
}
