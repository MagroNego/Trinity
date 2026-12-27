/**
 * O Dragão de Adamantita: peito fundo, pescoço em S, chifres para trás e asas que quase não cabem na galeria. Dormiu tanto encostado no veio que a pedra cresceu nele: seis cachos de cristal no corpo. Os
 * lugares deles são os de `FOES.dragao.gems`; quando um se parte nas regras, some daqui e fica o toco.
 */
import { type BufferGeometry, CatmullRomCurve3, CylinderGeometry, Group, MathUtils, OctahedronGeometry, TubeGeometry, Vector3 } from 'three';
import { BufferAttribute, BufferGeometry as Geometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import { ball, bare, type Beast, calmStates, hull, type Plan, quadruped, skin, tuft } from './quadruped';

const TEAL = '#46dcbc';
export const DRAGON_MATERIALS: Record<string, AsciiMaterialDef> = {
  'dragao-escama': { glyphs: 'vV8', color: '#6f86a8', ink: [0.4, 1], gamma: 0.95, variety: 0.12, contour: 1, crease: 0.4 },
  'dragao-dorso': { glyphs: 'xX%', color: '#465a7c', ink: [0.4, 0.95], variety: 0, contour: 1, crease: 0.4 },
  'dragao-ventre': { glyphs: '=o0', color: '#c9ab7e', ink: [0.42, 1], variety: 0, contour: 0.7, crease: 0.4 },
  'dragao-chifre': { glyphs: '=o8', color: '#e2d3ac', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.5 },
  'dragao-asa': { glyphs: '.:+', color: '#a03c4c', ink: [0.24, 0.85], variety: 0, contour: 1, crease: 0.5 },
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
/** Um tubo que segue uma linha, de grossura `thick` em cada ponto dela: pescoço, cauda, chifre e osso. `flat` achata para os lados. */
const sinew = (points: readonly Vector3[], thick: readonly number[], around = 10, flat = 1): BufferGeometry => {
  const curve = new CatmullRomCurve3([...points]), n = (points.length - 1) * 4, g = new TubeGeometry(curve, n, 1, around), at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const k = (Math.floor(i / (around + 1)) / n) * (thick.length - 1), a = Math.min(thick.length - 2, Math.floor(k)), r = MathUtils.lerp(thick[a]!, thick[a + 1]!, k - a), c = curve.getPointAt(Math.floor(i / (around + 1)) / n);
    at.setXYZ(i, c.x + (at.getX(i) - c.x) * r * flat, c.y + (at.getY(i) - c.y) * r, c.z + (at.getZ(i) - c.z) * r);
  }
  g.computeVertexNormals();
  return bare(g);
};
/** Uma placa da crista: triângulo alto e chato, em pé pela espinha, com a ponta para trás. */
const plate = (x: number, y: number, z: number, tall: number, long: number, lean = 0.5): BufferGeometry => {
  const p = [v(x, y, z + long / 2), v(x, y, z - long / 2), v(x, y + tall, z - long / 2 - tall * lean)], w = 0.055, q = [v(w, 0, 0), v(-w, 0, 0)].map((o) => v(x, y + 0.02, z - long * 0.05).add(o)), t: number[] = [];
  for (const [a, b, c] of [[p[0]!, q[0]!, p[2]!], [q[0]!, p[1]!, p[2]!], [q[1]!, p[0]!, p[2]!], [p[1]!, q[1]!, p[2]!]] as const) t.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const g = new Geometry().setAttribute('position', new BufferAttribute(new Float32Array(t), 3));
  g.computeVertexNormals();
  return g;
};

/** Onde fica cada junta de uma asa, encolhida e aberta, a partir do ombro: cotovelo, punho, as quatro pontas e onde o pano se prende no corpo. */
const WING = {
  shut: [[0.5, 0.7, -0.55], [0.72, 1.62, 0.25], [1.05, 1.35, -2.05], [0.98, 0.62, -2.3], [0.82, 0.08, -1.95], [0.62, -0.22, -1.4], [0.18, -0.2, -1.5]],
  open: [[1.0, 0.75, -0.35], [2.05, 1.75, 0.3], [4.3, 2.0, -0.9], [3.95, 0.95, -1.9], [2.95, 0.3, -2.35], [1.75, -0.02, -2.1], [0.18, -0.2, -1.6]],
} as const;
/** Os ossos: de que junta a que junta, e a grossura. Zero é o ombro. */
const BONES = [[0, 1, 0.15], [1, 2, 0.12], [2, 3, 0.075], [2, 4, 0.065], [2, 5, 0.06], [2, 6, 0.055]] as const;
/** Os panos: do vértice às duas pontas. A beira entra entre uma ponta e outra, como vela rasgada. */
const PANELS = [[2, 3, 4], [2, 4, 5], [2, 5, 6], [1, 6, 7]] as const, FOLDS = 6;
/** Uma asa de verdade: as juntas vão de encolhida a aberta, e osso e pano seguem as juntas. */
function wing(side: number): { object: Group; spread(k: number): void } {
  const object = new Group(), at = Array.from({ length: 8 }, () => new Vector3()), bones = BONES.map(([, , r]) => { const o = new Group(); o.add(skin([bare(new CylinderGeometry(r * 0.62, r, 1, 7).translate(0, 0.5, 0))], 'dragao-dorso')); object.add(o); return o; });
  const claw = new Group().add(skin([tuft([0, 0, 0], [0.2 * side, 0.7, 1], 0.42, 0.075)], 'osso')), UP = v(0, 1, 0), way = new Vector3(), a = new Vector3(), b = new Vector3();
  const count = PANELS.length * FOLDS * 6 + 6, cloth = new Geometry().setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
  const veil = part(cloth, 'dragao-asa');
  veil.frustumCulled = false;
  object.add(claw, veil);
  const edge = (from: Vector3, to: Vector3, root: Vector3, k: number, out: Vector3) => out.lerpVectors(from, to, k).lerp(root, 0.2 * Math.sin(Math.PI * k));
  return {
    object,
    spread(k) {
      at.forEach((p, i) => { if (!i) return; const s = WING.shut[i - 1]!, o = WING.open[i - 1]!; p.set((s[0] + (o[0] - s[0]) * k) * side, s[1] + (o[1] - s[1]) * k, s[2] + (o[2] - s[2]) * k); });
      BONES.forEach(([i, j], n) => { const o = bones[n]!; way.subVectors(at[j]!, at[i]!); o.position.copy(at[i]!); o.scale.set(1, way.length(), 1); o.quaternion.setFromUnitVectors(UP, way.normalize()); });
      claw.position.copy(at[2]!);
      const p = cloth.getAttribute('position') as BufferAttribute;
      let n = 0;
      const tri = (x: Vector3, y: Vector3, z: Vector3) => { for (const q of [x, y, z, x, z, y]) p.setXYZ(n++, q.x, q.y, q.z); };
      for (const [r, i, j] of PANELS) for (let f = 0; f < FOLDS; f++) tri(at[r]!, edge(at[i]!, at[j]!, at[r]!, f / FOLDS, a), edge(at[i]!, at[j]!, at[r]!, (f + 1) / FOLDS, b));
      tri(at[0]!, at[1]!, at[7]!);
      p.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
}

const STAND = 2.2;
/** `gems` são os lugares dos cristais, medidos do chão: para o lado, para cima e para a frente. */
export function dragon(gems: readonly (readonly [number, number, number])[]): Beast {
  const live: Group[] = [], stumps: Group[] = [], wings = [wing(1), wing(-1)], CHEST = 0.86, HIPS = -0.9;
  let spread = 0, rage = 0, beat = 0;
  const plan: Plan = {
    stand: STAND, fore: [1.08, 1.02], hind: [1.02, 1.0], hock: { up: 0.5, back: 0.3 },
    shoulder: [0.6, -0.12, 0.3], hip: [0.52, -0.08, -0.1], rest: { x: 0.78, fore: 1.42, hind: -1.02 }, chest: CHEST, hips: HIPS,
    // Coxa e ombro cheios, canela seca: é perna de fera, e não de lagarto.
    foreLimb: [[0.42, 0.2], [0.21, 0.13]], hindLimb: [[0.54, 0.24], [0.25, 0.13], [0.14, 0.13]], paw: () => mergeGeometries([ball(0, 0.1, 0.1, 0.25, 0.13, 0.3), ...[-0.17, 0, 0.17].map((x) => ball(x, 0.1, 0.34, 0.09, 0.1, 0.18))]),
    claw: () => mergeGeometries([-0.18, 0, 0.18].map((x) => tuft([x, 0.12, 0.46], [x * 0.7, -0.32, 1], 0.36, 0.075))),
    thigh: 'dragao-escama', shin: 'dragao-dorso', foot: 'dragao-dorso', stride: [2.3, 0.34], gallop: [4.2, 7.5], idle: { low: 0.04, neck: 0.1, head: -0.26, jaw: 0.1, tail: 0.3 },
    dress({ chest, hips, neck, head, jaw, tails }) {
      // Peito fundo e alto, cintura fina: a quilha desce entre as patas da frente.
      chest.add(skin([hull([[-1, 0.0, 0.42, 0.46], [-0.55, -0.02, 0.56, 0.66], [-0.05, -0.05, 0.68, 0.84], [0.42, -0.02, 0.62, 0.8], [0.78, 0.12, 0.44, 0.56], [0.98, 0.24, 0.28, 0.36]], 20)], 'dragao-escama'),
        skin([hull([[-0.95, -0.24, 0.3, 0.3], [-0.3, -0.42, 0.44, 0.52], [0.3, -0.36, 0.46, 0.56], [0.86, -0.02, 0.32, 0.46]], 16)], 'dragao-ventre'),
        skin([[-0.82, 0.44, 0.42], [-0.42, 0.6, 0.5], [0, 0.74, 0.56], [0.42, 0.74, 0.5]].map(([z, y, tall]) => plate(0, y!, z!, tall!, 0.44)), 'dragao-chifre'));
      hips.add(skin([hull([[0.95, 0.0, 0.42, 0.46], [0.45, 0.03, 0.5, 0.52], [-0.05, 0.05, 0.56, 0.6], [-0.5, 0.06, 0.46, 0.5], [-0.95, 0.06, 0.34, 0.36]], 18)], 'dragao-escama'),
        skin([[0.52, 0.5, 0.4], [0.1, 0.58, 0.44], [-0.34, 0.54, 0.42], [-0.74, 0.42, 0.38]].map(([z, y, tall]) => plate(0, y!, z!, tall!, 0.42)), 'dragao-chifre'));
      // O pescoço sobe em S e a cabeça olha de cima: a silhueta dele é essa.
      neck.position.set(0, 0.3, 0.66);
      const line = [v(0, -0.12, -0.3), v(0, 0.22, 0.24), v(0, 0.78, 0.52), v(0, 1.36, 0.52), v(0, 1.74, 0.78)], girth = [0.52, 0.42, 0.32, 0.255, 0.23], throat = line.map((p, i) => p.clone().add(v(0, -0.05, [0.1, 0.12, 0.1, 0.09, 0.02][i]!)));
      neck.add(skin([sinew(line, girth, 12)], 'dragao-escama'), skin([sinew(throat, girth.map((g) => g * 0.86), 10, 0.72)], 'dragao-ventre'),
        skin([[0.12, 0.26, 0.42, 0.5], [0.5, 0.14, 0.42, 0.9], [0.92, 0.2, 0.38, 1.3], [1.32, 0.24, 0.34, 1.2]].map(([y, z, tall, lean]) => plate(0, y! + 0.14, z! - 0.1, tall!, 0.34, lean)), 'dragao-chifre'));
      head.position.set(0, 1.78, 0.82);
      head.scale.setScalar(1.34);
      // Crânio em cunha: testa baixa, focinho comprido, narina alta.
      head.add(skin([hull([[-0.3, 0.02, 0.16, 0.18], [-0.08, 0.06, 0.27, 0.23], [0.16, 0.06, 0.27, 0.2], [0.42, 0.0, 0.18, 0.135], [0.74, -0.02, 0.145, 0.11], [0.96, -0.02, 0.1, 0.085]], 14), ball(0.09, 0.08, 0.86, 0.055, 0.06, 0.08), ball(-0.09, 0.08, 0.86, 0.055, 0.06, 0.08)], 'dragao-escama'),
        skin([1, -1].flatMap((s) => [
          sinew([v(s * 0.15, 0.2, -0.1), v(s * 0.27, 0.42, -0.42), v(s * 0.36, 0.5, -0.86), v(s * 0.34, 0.78, -1.28)], [0.1, 0.085, 0.055, 0.012], 7),
          sinew([v(s * 0.22, 0.06, -0.12), v(s * 0.42, 0.04, -0.4), v(s * 0.52, 0.16, -0.68)], [0.065, 0.045, 0.01], 6),
          sinew([v(s * 0.22, -0.08, -0.04), v(s * 0.36, -0.16, -0.28), v(s * 0.42, -0.14, -0.5)], [0.05, 0.035, 0.008], 6),
          tuft([s * 0.19, 0.22, 0.12], [s * 0.45, 0.4, 1], 0.32, 0.07)]), 'dragao-chifre'), skin([plate(0, 0.08, 0.72, 0.2, 0.18, 0.5)], 'dragao-chifre'),
        skin([1, -1].map((s) => ball(s * 0.225, 0.11, 0.24, 0.05, 0.042, 0.085)), 'dragao-olho'),
        skin([0.36, 0.5, 0.64, 0.78, 0.9].flatMap((z, i) => [1, -1].map((s) => tuft([s * (0.165 - 0.12 * (z - 0.36)), -0.08, z], [0, -1, 0.1], i === 3 ? 0.24 : 0.15, 0.032))), 'osso'));
      jaw.position.set(0, -0.08, 0.02);
      jaw.add(skin([hull([[-0.06, -0.05, 0.2, 0.09], [0.4, -0.08, 0.145, 0.07], [0.88, -0.05, 0.085, 0.045]], 12)], 'dragao-dorso'), skin([...[0.4, 0.56, 0.72, 0.84].flatMap((z) => [1, -1].map((s) => tuft([s * (0.13 - 0.12 * (z - 0.4)), -0.01, z], [0, 1, 0.1], 0.13, 0.026))), ...[0.3, 0.62].map((z) => tuft([0, -0.13, z], [0, -1, -0.7], 0.24, 0.045))], 'osso'));
      // A cauda: grossa na raiz, comprida, com a crista até o fim e uma lâmina na ponta.
      const parts = [[0.36, 0.26, 1.35], [0.26, 0.16, 1.35], [0.16, 0.075, 1.3]] as const;
      parts.forEach(([a, b, long], i) => {
        const t = tails[i]!;
        t.position.set(0, i ? 0 : 0.05, i ? -parts[i - 1]![2] : -0.9);
        (i ? tails[i - 1]! : hips).add(t);
        t.add(skin([hull([[0.12, 0, a, a * 1.04], [-long / 2, 0, (a + b) / 2, (a + b) / 2], [-long, 0, b, b]], 12)], 'dragao-escama'), skin([0.16, 0.5, 0.84].map((k) => plate(0, MathUtils.lerp(a, b, k) * 0.86, -long * k, 0.36 - 0.075 * i - 0.05 * k, 0.32 - 0.05 * i)), 'dragao-chifre'));
      });
      tails[2]!.add(skin([bare(new OctahedronGeometry(1, 0).scale(0.34, 0.07, 0.46).translate(0, 0.02, -1.62)), tuft([0, 0.02, -1.9], [0, 0, -1], 0.5, 0.08)], 'dragao-chifre'));
      for (const [i, w] of wings.entries()) { w.object.position.set((i ? -1 : 1) * 0.42, 0.52, 0.12); w.spread(0.3); chest.add(w.object); }
      gems.forEach(([x, y, z], i) => {
        // Cada cacho vai com a metade do corpo em que está, virado para fora dela.
        const front = z > 0, on = front ? chest : hips, g = new Group(), stump = new Group();
        for (const o of [g, stump]) { o.position.set(x * 0.66, y - STAND - 0.1, z - (front ? CHEST : HIPS)); o.rotation.set(Math.abs(x) < 0.1 ? (front ? 1.2 : -0.7) : 0, 0, -Math.sign(x) * 0.95); }
        g.add(skin(cluster(1.0, i * 1.7 + 0.4), 'adamantita'));
        stump.add(skin(cluster(0.26, i * 2.3 + 1, 5), 'dragao-dorso'));
        stump.visible = false;
        live.push(g); stumps.push(stump);
        on.add(g, stump);
      });
    },
    grounded: (f) => calmStates.has(f.state) || (f.state === 'golpe' && f.blow === 4 && f.t > 1.05 && f.t < 1.95),
    live(f, dt) {
      f.gems?.forEach((left, i) => { live[i]!.visible = left > 0; stumps[i]!.visible = left <= 0; });
      // Dormindo ou caído, as asas o cobrem; no rugido, no sopro e no baque, tomam a galeria; andando, ficam a meio, e batem de leve.
      const wide = (f.state === 'golpe' && (f.blow === 3 || f.blow === 1)) || f.state === 'avisa', open = f.state === 'morto' || f.state === 'vigia' ? 0 : wide ? 1 : f.state === 'aparado' ? 0.55 : 0.34 + 0.22 * rage;
      rage += ((f.gems?.some((g) => g > 0) ? 0 : 1) - rage) * (1 - Math.exp(-2 * dt));
      spread += (open - spread) * (1 - Math.exp(-7 * dt));
      beat += dt * (wide ? 7 : 1.7);
      const flap = Math.sin(beat) * (f.state === 'morto' || f.state === 'vigia' ? 0.01 : wide ? 0.1 : 0.05);
      wings.forEach((w, i) => { w.spread(spread); w.object.rotation.z = (i ? -1 : 1) * flap; });
    },
    pose(f, goal, clock) {
      const { state, t } = f;
      // Dormindo, é um monte de pedra: barriga no chão, cabeça entre as patas.
      if (state === 'vigia') { Object.assign(goal, { low: 1.3, neck: -1.15, head: 0.95 + 0.02 * Math.sin(clock * 1.4), jaw: 0, tail: -0.1, lash: 0.9 }); return 2; }
      if (state === 'nasce') return 3;
      // Acorda: ergue-se, abre as asas e ruge.
      if (state === 'avisa') { Object.assign(goal, t < 0.5 ? { low: 0.3, neck: 0.1, head: -0.1 } : { rear: 0.26, neck: 0.35, head: -0.6 + 0.05 * Math.sin(t * 24), jaw: 1.1, roll: 0.02 * Math.sin(t * 20) }); return t < 0.5 ? 5 : 8; }
      if (state === 'golpe') switch (f.blow) {
        // Ergue-se nas patas de trás e cai com o corpo todo.
        case 1: if (t < 1.12) { Object.assign(goal, { rear: 0.8, jaw: 0.8, neck: 0.3 }); return 6; } if (t < 1.6) { Object.assign(goal, { rear: 0, low: 0.4, pitch: 0.12, jaw: 1, neck: -0.35 }); return 26; } return 6;
        // Encolhe para um lado e varre para o outro.
        case 2: if (t < 0.78) { Object.assign(goal, { twist: 0.34 * f.side, lash: 1.1 * f.side, neck: 0.3, low: 0.2 }); return 7; } if (t < 1.2) { Object.assign(goal, { twist: -0.8 * f.side, lash: -1.5 * f.side, low: 0.24, roll: 0.1 * f.side, jaw: 0.5 }); return 17; } return 5;
        // Enche o peito, e solta.
        case 3: if (t < 1.02) { Object.assign(goal, { neck: 0.5, head: -0.5, jaw: 0.1, pitch: -0.14, low: 0 }); return 5; } if (t < 2.75) { Object.assign(goal, { neck: -0.62 + 0.04 * Math.sin(t * 22), head: 0.12, jaw: 1.05, pitch: 0.08, low: 0.3 }); return 15; } return 6;
        case 4: if (t < 1.02) { Object.assign(goal, { neck: -0.75, head: 0.1, low: 0.3, pitch: 0.1, dig: t > 0.15 ? 1 : 0, jaw: 0.25 }); return 8; } if (t < 1.98) { Object.assign(goal, { neck: -0.95, head: 0.2, low: 0.22, jaw: 0.5 }); return 14; } return 5;
        default: if (t < 0.68) { Object.assign(goal, { rear: 0.3, paw: 0.9, sweep: 0.7, roll: -0.12, jaw: 0.5, neck: 0.25 }); return 10; } if (t < 0.98) { Object.assign(goal, { rear: 0.05, paw: 0.35, sweep: -0.9, roll: 0.14, jaw: 0.95, neck: -0.05, low: 0.12 }); return 24; } return 7;
      }
      if (state === 'aparado') { Object.assign(goal, { low: 0.8, pitch: 0.1, roll: 0.06 * Math.sin(t * 5), neck: -0.85, head: 0.5 + 0.14 * Math.sin(t * 4), jaw: 0.4, tail: -0.1 }); return 9; }
      if (state === 'morto') { Object.assign(goal, { low: 1.45, roll: 0.34 * f.side, neck: -1.2, head: 0.9, jaw: 0.5, tail: -0.2 }); return MathUtils.lerp(2, 7, Math.min(1, t * 2)); }
      return 6;
    },
  };
  return quadruped(plan);
}
