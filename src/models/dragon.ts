/**
 * O Dragão de Adamantita: uma serpe, que anda apoiada nas asas, com o cotovelo mais alto que o dorso e o pano rasgado pendurado. Dormiu tanto encostado no veio que a pedra cresceu nele: seis cachos de cristal no corpo. Os
 * lugares deles são os de `FOES.dragao.gems`; quando um se parte nas regras, some daqui e fica o toco.
 */
import { type BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, MathUtils, OctahedronGeometry, TubeGeometry, Vector3 } from 'three';
import { BufferAttribute, BufferGeometry as Geometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';
import { ball, bare, type Beast, calmStates, hull, type Plan, quadruped, skin, tuft } from './quadruped';

const TEAL = '#46dcbc';
export const DRAGON_MATERIALS: Record<string, AsciiMaterialDef> = {
  // Escama grande e desenhada, para o corpo não virar uma mancha só: aço escuro, com o fio de cada uma mais claro.
  'dragao-escama': { glyphs: ':vVY8', color: '#8591b2', ink: [0.28, 1], gamma: 1.15, variety: 0.2, contour: 1, crease: 0.55, pattern: { kind: 'tiles', size: [0.24, 0.2], strength: 0.85, relief: 0.9, grain: 0.2, tint: '#3b4568' } },
  'dragao-dorso': { glyphs: '+xX%', color: '#4b5575', ink: [0.3, 0.95], gamma: 1.1, variety: 0, contour: 1, crease: 0.5 },
  'dragao-ventre': { glyphs: '=o0', color: '#cdb283', ink: [0.34, 1], variety: 0, contour: 0.7, crease: 0.8 },
  'dragao-chifre': { glyphs: '=o8', color: '#d5cbb4', ink: [0.5, 1], variety: 0, contour: 1, crease: 0.5 },
  'dragao-asa': { glyphs: '.:+x', color: '#a83e50', ink: [0.28, 0.95], gamma: 1.2, variety: 0, contour: 1, crease: 0.6 },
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
/** Um espinho da crista: curvo, fino, deitado para trás. Placa em pé seria de outro bicho. */
const spike = (x: number, y: number, z: number, tall: number, side = 0): BufferGeometry => sinew([v(x, y - 0.06, z), v(x + side * tall * 0.4, y + tall * 0.62, z - tall * 0.32), v(x + side * tall * 0.62, y + tall * 0.9, z - tall * 1.05)], [tall * 0.2, tall * 0.12, 0.008], 6);
/** A mesma linha, com gomos: é a couraça da garganta e do peito. */
const gomo = (r: readonly number[], n: number): number[] => Array.from({ length: n }, (_, i) => { const k = (i / (n - 1)) * (r.length - 1), a = Math.min(r.length - 2, Math.floor(k)); return MathUtils.lerp(r[a]!, r[a + 1]!, k - a) * (i % 2 ? 0.84 : 1); });

/**
 * A vela de um braço: os dedos da asa e o pano entre eles. No chão ele se apoia no punho, os dedos sobem do cotovelo como espinhos e o pano pende até o chão, rasgado. Aberta, os
 * dedos saem da mão. `rest` é medido do cotovelo e `wide`, da mão: para fora, para cima e para a frente.
 */
const FINGERS = [
  { rest: [0.55, 1.6, -0.45], wide: [2.3, 1.7, -0.4], r: 0.1 }, { rest: [1.2, 1.0, -0.95], wide: [2.7, 0.2, -1.2], r: 0.09 },
  { rest: [1.45, -0.05, -1.35], wide: [1.9, -1.5, -1.8], r: 0.08 }, { rest: [1.05, -1.2, -1.25], wide: [0.1, -2.2, -2.1], r: 0.07 },
] as const, FOLDS = 9;
interface Sail { object: Group; set(shoulder: Vector3, elbow: Vector3, hand: Vector3, open: number): void }
function sail(side: number): Sail {
  const object = new Group(), tips = FINGERS.map(() => new Vector3()), root = new Vector3(), hem = new Vector3(), flank = new Vector3(), mid = new Vector3(), a = new Vector3(), b = new Vector3(), way = new Vector3(), UP = v(0, 1, 0);
  // Cada dedo é um osso que afina até virar garra, e passa da beira do pano.
  const bones = FINGERS.map(({ r }) => { const o = new Group(); o.add(skin([bare(new CylinderGeometry(r * 0.42, r, 1, 7).translate(0, 0.5, 0))], 'dragao-dorso'), skin([bare(new ConeGeometry(r * 0.62, 0.24, 6).translate(0, 1.1, 0))], 'dragao-chifre')); object.add(o); return o; });
  const count = (4 * FOLDS + FOLDS) * 6, cloth = new Geometry().setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3)), veil = part(cloth, 'dragao-asa');
  veil.frustumCulled = false;
  object.add(veil);
  /** A beira entre duas pontas: entra em curva, e a cada dobra um rasgo. */
  const edge = (from: Vector3, to: Vector3, k: number, tear: number, out: Vector3) => out.lerpVectors(from, to, k / FOLDS).lerp(root, 0.2 * Math.sin((Math.PI * k) / FOLDS) + (k % FOLDS && k % 2 ? 0.1 + 0.16 * wild(k * 3 + tear) : 0));
  return {
    object,
    set(shoulder, elbow, hand, open) {
      FINGERS.forEach(({ rest: r, wide: w }, i) => tips[i]!.set(MathUtils.lerp(elbow.x + r[0] * side, hand.x + w[0] * side, open), Math.max(0.12, MathUtils.lerp(elbow.y + r[1], hand.y + w[1], open)), MathUtils.lerp(elbow.z + r[2], hand.z + w[2], open)));
      root.lerpVectors(elbow, hand, open);
      bones.forEach((o, i) => { way.subVectors(tips[i]!, root); o.position.copy(root); o.scale.set(1, way.length(), 1); o.quaternion.setFromUnitVectors(UP, way.normalize()); });
      flank.set(shoulder.x * 0.72, shoulder.y - 0.35, shoulder.z - 1.5);
      hem.copy(hand).add(a.set(0.25 * side, 0.1, -0.55)).lerp(flank, open);
      const p = cloth.getAttribute('position') as BufferAttribute;
      let n = 0;
      const tri = (x: Vector3, y: Vector3, z: Vector3) => { for (const q of [x, y, z, x, z, y]) p.setXYZ(n++, q.x, q.y, q.z); };
      const line = [...tips, hem];
      for (let i = 0; i < 4; i++) { if (i === 3) root.lerpVectors(elbow, hand, 0.35 * (1 - open)); for (let f = 0; f < FOLDS; f++) tri(root, edge(line[i]!, line[i + 1]!, f, i * 7 + side, a), edge(line[i]!, line[i + 1]!, f + 1, i * 7 + side, b)); }
      // O pano de dentro, do braço ao corpo: um arco, e não uma parede.
      root.copy(shoulder);
      mid.lerpVectors(shoulder, elbow, 0.94);
      for (let f = 0; f < FOLDS; f++) tri(shoulder, edge(mid, flank, f, 40 + side, a), edge(mid, flank, f + 1, 40 + side, b));
      p.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
}

const STAND = 2.05;
/** `gems` são os lugares dos cristais, medidos do chão: para o lado, para cima e para a frente. */
export function dragon(gems: readonly (readonly [number, number, number])[]): Beast {
  const live: Group[] = [], stumps: Group[] = [], sails = new Map([1, -1].map((s) => [s, sail(s)])), CHEST = 0.66, HIPS = -0.82;
  const spines = (long: number, n: number, size: number, side: number, from = 0.12) => skin(Array.from({ length: n }, (_, i) => { const k = from + ((i + 0.5) / n) * (1 - from), t = size * (0.65 + 0.6 * wild(i * 3 + n)); return sinew([v(side * 0.1, -long * k, -0.08), v(side * 0.2, -long * k + 0.1 * t, -0.08 - t * 0.6), v(side * 0.16, -long * k - 0.12 * t, -0.08 - t * 1.15)], [0.075 * size * 1.4, 0.05 * size * 1.4, 0.006], 5); }), 'dragao-dorso');
  const plan: Plan = {
    // Serpe: as asas são os braços. O ombro é alto, o cotovelo passa dele, e o punho é que pisa.
    stand: STAND, fore: [1.72, 2.25], hind: [1.05, 0.98], hock: { up: 0.56, back: 0.42 }, elbow: [0.86, 0.62, -0.28], soar: [2.9, 2.2, 0.1],
    shoulder: [0.56, 0.2, 0.22], hip: [0.5, -0.06, -0.02], rest: { x: 1.62, fore: 1.5, hind: -0.66 }, chest: CHEST, hips: HIPS,
    foreLimb: [[0.36, 0.23], [0.24, 0.13]], hindLimb: [[0.58, 0.27], [0.28, 0.14], [0.15, 0.15]], paw: () => mergeGeometries([ball(0, 0.12, 0.02, 0.24, 0.15, 0.26), ...[-0.16, 0, 0.16].map((x) => ball(x, 0.1, 0.26, 0.085, 0.1, 0.17))]),
    claw: () => mergeGeometries([-0.18, 0, 0.18].map((x) => sinew([v(x, 0.12, 0.34), v(x * 1.2, 0.19, 0.58), v(x * 1.25, 0, 0.8)], [0.075, 0.055, 0.008], 6))),
    thigh: 'dragao-escama', shin: 'dragao-escama', foot: 'dragao-dorso', stride: [2.4, 0.36], gallop: [40, 60], idle: { low: 0.1, pitch: -0.2, neck: 0.02, head: -0.2, jaw: 0.24, tail: 0.18 },
    trim: (hind, bone, side, long) => (hind ? (bone === 0 ? [spines(long, 4, 0.5, side)] : []) : bone === 0 ? [spines(long, 6, 0.62, side)] : [spines(long, 9, 0.8, side, 0)]),
    arm: (side, shoulder, elbow, hand, open) => sails.get(side)!.set(shoulder, elbow, hand, open),
    dress({ root, chest, hips, neck, head, jaw, tails }) {
      for (const w of sails.values()) root.add(w.object);
      /** Escama eriçada em volta de um anel do pescoço: a juba dele. */
      const mane = (y: number, z: number, r: number, n: number, size: number, lean: number) => Array.from({ length: n }, (_, i) => { const a = -2.2 + (i / (n - 1)) * 4.4, t = size * (0.75 + 0.5 * wild(i * 5 + n)), sx = Math.sin(a), cy = Math.cos(a); return sinew([v(sx * r * 0.9, y + cy * r * 0.9, z), v(sx * (r + t * 0.34), y + cy * (r + t * 0.34), z - t * lean * 0.5), v(sx * (r + t * 0.42), y + cy * (r + t * 0.42), z - t * lean)], [0.075 * size + 0.02, 0.05 * size + 0.01, 0.006], 5); });
      // Peito alto e largo, onde o voo mora; daí para trás tudo afina.
      chest.add(skin([hull([[-0.9, -0.02, 0.42, 0.44], [-0.45, 0, 0.58, 0.64], [0, 0.04, 0.7, 0.84], [0.4, 0.1, 0.64, 0.8], [0.7, 0.2, 0.46, 0.58], [0.88, 0.28, 0.3, 0.38]], 22), ball(0.52, 0.24, 0.16, 0.36, 0.42, 0.46), ball(-0.52, 0.24, 0.16, 0.36, 0.42, 0.46)], 'dragao-escama'),
        skin([sinew([v(0, -0.22, -0.9), v(0, -0.4, -0.35), v(0, -0.4, 0.2), v(0, -0.08, 0.66), v(0, 0.28, 0.86)], gomo([0.32, 0.46, 0.52, 0.46, 0.34], 15), 16)], 'dragao-ventre'),
        skin([[-0.74, 0.44, 0.36], [-0.42, 0.62, 0.46], [-0.1, 0.8, 0.54], [0.22, 0.88, 0.56], [0.5, 0.82, 0.5]].map(([z, y, tall]) => spike(0, y!, z!, tall!)), 'dragao-chifre'),
        skin([...mane(0.16, 0.42, 0.72, 13, 0.52, 1.1), ...mane(0.06, 0.02, 0.76, 11, 0.44, 1.2)], 'dragao-dorso'));
      hips.add(skin([hull([[0.78, 0, 0.42, 0.44], [0.35, 0.03, 0.48, 0.48], [-0.05, 0.05, 0.54, 0.52], [-0.48, 0.05, 0.42, 0.42], [-0.85, 0.04, 0.31, 0.32]], 20)], 'dragao-escama'),
        skin([[0.44, 0.46, 0.36], [0.1, 0.54, 0.38], [-0.26, 0.52, 0.38], [-0.6, 0.42, 0.36]].map(([z, y, tall]) => spike(0, y!, z!, tall!)), 'dragao-chifre'));
      // O pescoço sai do alto do peito, sobe em arco e leva a cabeça para a frente.
      neck.position.set(0, 0.36, 0.58);
      const line = [v(0, -0.12, -0.3), v(0, 0.28, 0.16), v(0, 0.76, 0.42), v(0, 1.16, 0.62), v(0, 1.3, 0.98)], girth = [0.52, 0.42, 0.33, 0.28, 0.26];
      neck.add(skin([sinew(line, girth, 14)], 'dragao-escama'), skin([sinew(line.map((p, i) => p.clone().add(v(0, [-0.1, -0.1, -0.08, -0.08, -0.08][i]!, [0.1, 0.1, 0.09, 0.05, 0][i]!))), gomo(girth.map((g) => g * 0.86), 15), 12, 0.8)], 'dragao-ventre'),
        skin([...mane(0.3, 0.14, 0.42, 11, 0.42, 1), ...mane(0.74, 0.38, 0.33, 10, 0.38, 1), ...mane(1.1, 0.56, 0.28, 9, 0.36, 1.1)], 'dragao-dorso'),
        skin([[0.56, -0.02, 0.42], [0.96, 0.2, 0.42], [1.34, 0.42, 0.4]].map(([y, z, tall]) => spike(0, y!, z!, tall!)), 'dragao-chifre'));
      head.position.set(0, 1.34, 1.04);
      head.scale.setScalar(1.5);
      // Crânio largo, focinho de gancho com um chifre em cima, e a coroa: dois chifres grandes e uma fileira de pontas do lado da cara.
      head.add(skin([hull([[-0.3, 0.02, 0.18, 0.18], [-0.08, 0.06, 0.29, 0.24], [0.14, 0.06, 0.29, 0.21], [0.36, 0.02, 0.19, 0.155], [0.66, 0.01, 0.15, 0.125], [0.88, -0.05, 0.085, 0.1]], 14), ball(0.085, 0.09, 0.76, 0.05, 0.055, 0.08), ball(-0.085, 0.09, 0.76, 0.05, 0.055, 0.08)], 'dragao-escama'),
        skin([1, -1].flatMap((s) => [
          sinew([v(s * 0.16, 0.2, -0.12), v(s * 0.32, 0.42, -0.36), v(s * 0.42, 0.52, -0.74), v(s * 0.36, 0.78, -1.04)], [0.09, 0.075, 0.05, 0.008], 7),
          ...[[0.2, 0.1, 0.44], [0.08, 0.04, 0.4], [-0.05, -0.04, 0.36], [-0.17, -0.12, 0.28]].map(([y, z, t]) => sinew([v(s * 0.25, y!, z! - 0.12), v(s * (0.25 + t! * 0.55), y! + 0.04, z! - 0.12 - t! * 0.4), v(s * (0.25 + t! * 0.72), y! + 0.12, z! - 0.12 - t! * 0.95)], [0.05, 0.036, 0.006], 6)),
          sinew([v(s * 0.25, 0.2, -0.06), v(s * 0.265, 0.26, 0.14), v(s * 0.17, 0.19, 0.4)], [0.05, 0.06, 0.014], 6)]), 'dragao-chifre'),
        skin([sinew([v(0, 0.1, 0.72), v(0, 0.3, 0.72), v(0, 0.48, 0.6)], [0.06, 0.045, 0.006], 6), spike(0, 0.24, 0.06, 0.3), spike(0, 0.22, -0.16, 0.34)], 'dragao-chifre'),
        skin([1, -1].map((s) => ball(s * 0.245, 0.12, 0.2, 0.05, 0.04, 0.085)), 'dragao-olho'),
        skin([0.3, 0.42, 0.54, 0.66, 0.78].flatMap((z, i) => [1, -1].map((s) => tuft([s * (0.17 - 0.16 * (z - 0.3)), -0.09, z], [0, -1, 0.08], i === 4 ? 0.24 : i === 2 ? 0.2 : 0.13, 0.03))), 'osso'));
      jaw.position.set(0, -0.09, 0);
      jaw.add(skin([hull([[-0.1, -0.05, 0.23, 0.09], [0.32, -0.08, 0.16, 0.075], [0.78, -0.06, 0.085, 0.045]], 12)], 'dragao-dorso'), skin([ball(0, 0.02, 0.3, 0.1, 0.035, 0.32)], 'dragao-olho'),
        skin([...[0.38, 0.52, 0.64, 0.74].flatMap((z, i) => [1, -1].map((s) => tuft([s * (0.14 - 0.14 * (z - 0.38)), -0.01, z], [0, 1, 0.1], i === 3 ? 0.2 : 0.12, 0.026))), ...[0.1, 0.32, 0.54].map((z) => sinew([v(0, -0.1, z), v(0, -0.24, z - 0.08), v(0, -0.28, z - 0.24)], [0.045, 0.03, 0.006], 6))], 'osso'));
      // A cauda: comprida, fina no fim, com espinhos dos dois lados.
      const parts = [[0.33, 0.21, 1.35], [0.21, 0.12, 1.45], [0.12, 0.04, 1.6]] as const;
      parts.forEach(([a, b, long], i) => {
        const t = tails[i]!;
        t.position.set(0, i ? 0 : 0.04, i ? -parts[i - 1]![2] : -0.8);
        (i ? tails[i - 1]! : hips).add(t);
        t.add(skin([hull([[0.12, 0, a, a * 1.04], [-long / 2, 0, (a + b) / 2, (a + b) / 2], [-long, 0, b, b]], 12)], 'dragao-escama'), skin([0.08, 0.36, 0.64, 0.9].flatMap((k) => { const r = MathUtils.lerp(a, b, k) * 0.9, tall = 0.36 - 0.08 * i - 0.04 * k; return [spike(0, r, -long * k, tall), ...[1, -1].map((s) => spike(s * r * 0.8, r * 0.3, -long * k - 0.12, tall * 0.8, s))]; }), 'dragao-chifre'));
      });
      gems.forEach(([x, y, z], i) => {
        // Cada cacho vai com a metade do corpo em que está, virado para fora dela.
        const front = z > 0, on = front ? chest : hips, g = new Group(), stump = new Group();
        for (const o of [g, stump]) { o.position.set(x * 0.74, y - STAND - 0.1, z - (front ? CHEST : HIPS)); o.rotation.set(Math.abs(x) < 0.1 ? (front ? 1.2 : -0.7) : 0, 0, -Math.sign(x) * 0.95); }
        g.add(skin(cluster(1.0, i * 1.7 + 0.4), 'adamantita'));
        stump.add(skin(cluster(0.26, i * 2.3 + 1, 5), 'dragao-dorso'));
        stump.visible = false;
        live.push(g); stumps.push(stump);
        on.add(g, stump);
      });
    },
    grounded: (f) => calmStates.has(f.state) || (f.state === 'golpe' && f.blow === 4 && f.t > 1.05 && f.t < 1.95),
    live(f) { f.gems?.forEach((left, i) => { live[i]!.visible = left > 0; stumps[i]!.visible = left <= 0; }); },
    pose(f, goal, clock) {
      const { state, t } = f;
      // Dormindo, é um monte de pedra: barriga no chão, as asas por cima e a cabeça de lado.
      if (state === 'vigia') { Object.assign(goal, { low: 1.12, pitch: 0, neck: -0.85, head: 0.5 + 0.02 * Math.sin(clock * 1.4), jaw: 0, tail: 0.1, lash: 0.9 }); return 2; }
      if (state === 'nasce') return 3;
      // Acorda: ergue-se, abre as asas e ruge.
      if (state === 'avisa') { Object.assign(goal, t < 0.5 ? { low: 0.3, neck: -0.2, head: -0.1 } : { rear: 0.3, wings: 0.95, neck: 0.1, head: -0.5 + 0.05 * Math.sin(t * 24), jaw: 1.1, roll: 0.02 * Math.sin(t * 20) }); return t < 0.5 ? 5 : 8; }
      if (state === 'golpe') switch (f.blow) {
        // Abre as asas, ergue-se nelas e cai com o corpo todo.
        case 1: if (t < 1.12) { Object.assign(goal, { rear: 0.62, wings: 1, jaw: 0.8, neck: 0.15 }); return 6; } if (t < 1.6) { Object.assign(goal, { rear: 0, low: 0.5, pitch: 0.08, jaw: 1, neck: -0.45 }); return 26; } return 6;
        // Encolhe para um lado e varre para o outro.
        case 2: if (t < 0.78) { Object.assign(goal, { twist: 0.34 * f.side, lash: 1.1 * f.side, neck: 0.1, low: 0.2 }); return 7; } if (t < 1.2) { Object.assign(goal, { twist: -0.8 * f.side, lash: -1.5 * f.side, low: 0.24, roll: 0.1 * f.side, jaw: 0.5 }); return 17; } return 5;
        // Enche o peito, abre as asas para trás, e solta.
        case 3: if (t < 1.02) { Object.assign(goal, { neck: 0.3, head: -0.4, jaw: 0.15, pitch: -0.36, wings: 0.55 }); return 5; } if (t < 2.75) { Object.assign(goal, { neck: -0.62 + 0.04 * Math.sin(t * 22), head: 0.05, jaw: 1.05, pitch: 0, low: 0.26 }); return 15; } return 6;
        case 4: if (t < 1.02) { Object.assign(goal, { neck: -0.55, head: -0.1, low: 0.4, pitch: 0, jaw: 0.3 }); return 8; } if (t < 1.98) { Object.assign(goal, { neck: -0.75, head: 0, low: 0.24, pitch: 0, jaw: 0.6 }); return 14; } return 5;
        // O braço-asa sobe e desaba de lado.
        default: if (t < 0.68) { Object.assign(goal, { rear: 0.12, paw: 0.95, sweep: 0.5, roll: -0.16, jaw: 0.5, neck: 0.12 }); return 10; } if (t < 0.98) { Object.assign(goal, { rear: 0.02, paw: 0.2, sweep: -1.5, roll: 0.16, jaw: 0.95, neck: -0.2, low: 0.14 }); return 24; } return 7;
      }
      if (state === 'aparado') { Object.assign(goal, { low: 0.75, pitch: 0.06, roll: 0.06 * Math.sin(t * 5), neck: -0.8, head: 0.35 + 0.14 * Math.sin(t * 4), jaw: 0.4, tail: 0 }); return 9; }
      if (state === 'morto') { Object.assign(goal, { low: 1.24, pitch: 0, roll: 0.3 * f.side, neck: -1, head: 0.7, jaw: 0.5, tail: 0 }); return MathUtils.lerp(2, 7, Math.min(1, t * 2)); }
      return 6;
    },
  };
  return quadruped(plan);
}
