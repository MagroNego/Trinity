/**
 * O lobo do bosque e o do gelo. Corpo próprio, sem o esqueleto dos caídos: peito e quadris que se dobram na corrida, e quatro patas que pisam de
 * verdade, porque o passo sai da distância andada, e não do relógio.
 */
import { type BufferGeometry, BufferAttribute, BufferGeometry as Geometry, ConeGeometry, Group, MathUtils, type Object3D, Quaternion, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AsciiMaterialDef } from 'glifo3d';
import { part } from './lamps';

export type Coat = 'lobo' | 'glacial';
/** Cor do pelo e da juba. */
const PAINT: Record<Coat, readonly [pelo: string, juba: string]> = { lobo: ['#8c7660', '#574539'], glacial: ['#f1f5fb', '#b4c4dd'] };
/**
 * Só o pelo e a juba são da fera, e mudam de cor conforme a terra: o jogo inteiro tem 256 materiais, e duas espécies nunca dividem a mesma. O
 * resto é emprestado: osso no ventre, nas patas e nos dentes; nos olhos, brasa ou o gelo dos caídos.
 */
export const wolfPaint = (coat: Coat): Record<string, AsciiMaterialDef> => {
  const [pelo, juba] = PAINT[coat], fur = { variety: 0, contour: 1, crease: 0.15, ...(coat === 'glacial' ? { gamma: 0.72 } : {}) } as const;
  return { 'fera-pelo': { glyphs: '~s8', color: pelo, ink: [0.42, 1], ...fur }, 'fera-juba': { glyphs: '~x%', color: juba, ink: [0.42, 0.95], ...fur } };
};
const SKIN = { pelo: 'fera-pelo', juba: 'fera-juba', ventre: 'osso', focinho: 'fera-juba', brasa: 'brasa', gelo: 'olho-morto' } as const;

/** Tubo por anéis ao longo de z: `[z, y, meia largura, meia altura]`. As pontas fecham. */
function hull(rows: readonly (readonly [z: number, y: number, w: number, h: number])[], around = 12): BufferGeometry {
  const p: number[] = [], index: number[] = [], n = rows.length;
  for (const [z, y, w, h] of rows) for (let i = 0; i < around; i++) { const a = (i / around) * Math.PI * 2; p.push(Math.sin(a) * w, y + Math.cos(a) * h, z); }
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i < around; i++) { const a = j * around + i, b = j * around + ((i + 1) % around); index.push(a, b, a + around, b, b + around, a + around); }
  for (const [j, flip] of [[0, false], [n - 1, true]] as const) {
    const c = p.length / 3, [z, y] = rows[j]!;
    p.push(0, y, z);
    for (let i = 0; i < around; i++) { const a = j * around + i, b = j * around + ((i + 1) % around); index.push(...(flip ? [c, a, b] : [c, b, a])); }
  }
  const g = new Geometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  // Do rabo para a cabeça, as faces ficam do avesso: a ordem depende do sentido de z.
  if (rows[n - 1]![0] > rows[0]![0]) for (let i = 0; i < index.length; i += 3) { const t = index[i]!; index[i] = index[i + 1]!; index[i + 1] = t; }
  g.setIndex(index);
  g.computeVertexNormals();
  return g.toNonIndexed();
}
const bare = (g: BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); return o; };
const ball = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new SphereGeometry(1, 10, 7).scale(w, h, d).translate(x, y, z));
/** Tufo de pelo: um cone achatado que sai de `at` na direção `way`. */
const tuft = (at: readonly [number, number, number], way: readonly [number, number, number], long: number, wide: number) => bare(new ConeGeometry(wide, long, 5).translate(0, long * 0.4, 0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...way).normalize())).translate(...at));
/** Osso com carne, de `y = 0` até `-long`. */
const limb = (long: number, top: number, low: number) => { const g = hull([[0.02, 0, top * 0.8, top * 0.8], [-long * 0.3, 0, top, top], [-long * 0.75, 0, (top + low) / 2, (top + low) / 2], [-long, 0, low, low]], 8); return g.rotateX(-Math.PI / 2); };

const FORE = [0.41, 0.42] as const, HIND = [0.38, 0.38] as const, HOCK = { up: 0.25, back: 0.085 }, STAND = 0.86;
interface Leg { side: number; hind: boolean; hip: Vector3; bones: Object3D[]; paw: Object3D; /** Onde a pata descansa. */ rest: Vector3; trot: number; run: number; foot: Vector3 }

/** O que a pose lê de quem luta. */
export interface Prey { state: string; t: number; x: number; z: number; heading: number; side: number; /** Quanto ele fica caído, se derrubado. */ down: number }
export interface Wolf { root: Group; /** De que terra ele é: só os olhos trocam aqui; o pelo é do material. */ wear(coat: Coat): void; update(f: Prey, dt: number, look: { x: number; z: number }): void; reset(f: Prey): void }

export function wolf(): Wolf {
  const skin = (g: BufferGeometry[], name: keyof typeof SKIN) => part(g.length > 1 ? mergeGeometries(g) : g[0]!, SKIN[name]);
  const root = new Group(), body = new Group(), chest = new Group(), hips = new Group(), neck = new Group(), head = new Group(), jaw = new Group(), tails = [new Group(), new Group(), new Group()];
  root.add(body); body.add(chest, hips); chest.add(neck); neck.add(head); head.add(jaw);

  chest.add(skin([hull([[-0.24, 0.02, 0.155, 0.17], [-0.05, 0.015, 0.19, 0.225], [0.14, 0.02, 0.205, 0.255], [0.30, 0.05, 0.175, 0.235], [0.42, 0.09, 0.11, 0.16]])], 'pelo'),
    // A juba: a cernelha alta e eriçada, que faz a silhueta.
    skin([ball(0, 0.17, 0.12, 0.17, 0.13, 0.27), ...[-0.14, 0, 0.13, 0.26].flatMap((z, i) => [tuft([0, 0.24 - 0.02 * i, z], [0, 1, -0.75], 0.19, 0.065), tuft([0.11, 0.19, z + 0.03], [0.7, 0.7, -0.8], 0.16, 0.055), tuft([-0.11, 0.19, z + 0.03], [-0.7, 0.7, -0.8], 0.16, 0.055)])], 'juba'),
    skin([ball(0, -0.13, 0.17, 0.13, 0.13, 0.23), tuft([0, -0.20, 0.26], [0, -1, 0.25], 0.15, 0.07), tuft([0.05, -0.20, 0.13], [0.1, -1, -0.2], 0.12, 0.06)], 'ventre'));
  hips.add(skin([hull([[0.28, 0.015, 0.145, 0.155], [0.10, 0, 0.135, 0.15], [-0.10, 0, 0.165, 0.185], [-0.27, -0.005, 0.145, 0.165], [-0.37, 0, 0.07, 0.08]])], 'pelo'),
    skin([0.12, -0.03, -0.17].map((z) => tuft([0, 0.13, z], [0, 0.9, -1], 0.13, 0.05)), 'juba'), skin([ball(0, -0.09, 0.12, 0.10, 0.07, 0.19)], 'ventre'));

  neck.position.set(0, 0.12, 0.32);
  neck.add(skin([hull([[-0.08, -0.02, 0.15, 0.19], [0.10, 0.03, 0.135, 0.165], [0.27, 0.06, 0.105, 0.12]]), tuft([0.10, -0.03, 0.08], [1, -0.5, -0.9], 0.16, 0.06), tuft([-0.10, -0.03, 0.08], [-1, -0.5, -0.9], 0.16, 0.06), tuft([0.09, -0.02, 0.20], [1, -0.4, -0.9], 0.14, 0.05), tuft([-0.09, -0.02, 0.20], [-1, -0.4, -0.9], 0.14, 0.05)], 'pelo'),
    skin([0, 0.10, 0.19].map((z) => tuft([0, 0.13 + z * 0.12, z], [0, 1, -0.6], 0.17, 0.06)), 'juba'));
  head.position.set(0, 0.07, 0.27);
  const eyes = (['brasa', 'gelo'] as const).map((name) => skin([ball(0.062, 0.045, 0.118, 0.019, 0.016, 0.02), ball(-0.062, 0.045, 0.118, 0.019, 0.016, 0.02)], name));
  head.add(skin([hull([[-0.10, 0, 0.09, 0.09], [0, 0.015, 0.115, 0.105], [0.10, 0.01, 0.10, 0.09], [0.17, -0.005, 0.062, 0.062]]), tuft([0.085, 0.09, -0.03], [0.30, 1, -0.10], 0.17, 0.052), tuft([-0.085, 0.09, -0.03], [-0.30, 1, -0.10], 0.17, 0.052)], 'pelo'),
    skin([hull([[0.13, -0.005, 0.062, 0.052], [0.25, -0.02, 0.048, 0.040], [0.34, -0.026, 0.036, 0.030]]), ball(0, -0.008, 0.352, 0.026, 0.022, 0.02)], 'focinho'),
    ...eyes,
    skin([[0.026, 0.31], [-0.026, 0.31], [0.034, 0.24], [-0.034, 0.24]].map(([x, z]) => tuft([x!, -0.045, z!], [0, -1, 0], 0.048, 0.011)), 'ventre'));
  jaw.position.set(0, -0.045, 0.10);
  jaw.add(skin([hull([[0, -0.006, 0.050, 0.026], [0.12, -0.010, 0.036, 0.020], [0.21, -0.008, 0.026, 0.015]])], 'focinho'));

  tails[0]!.position.set(0, 0.07, -0.33);
  hips.add(tails[0]!);
  tails.forEach((t, i) => { const w = [0.055, 0.085, 0.070][i]!, n = [0.085, 0.080, 0.012][i]!; t.add(skin([hull([[0.02, 0, w * 0.8, w * 0.8], [-0.10, 0, w * 1.08, w * 1.08], [-0.21, 0, n, n]], 8)], i === 2 ? 'juba' : 'pelo')); if (i) { t.position.z = -0.19; tails[i - 1]!.add(t); } });

  const legs: Leg[] = [[1, false, 0, 0], [-1, false, 0.5, 0.13], [1, true, 0.5, 0.52], [-1, true, 0, 0.64]].map(([side, hind, trot, run]) => {
    const s = side as number, back = hind as boolean, hip = new Vector3(s * (back ? 0.105 : 0.115), back ? -0.03 : -0.08, back ? -0.19 : 0.17), paw = new Group(), sizes = back ? [[HIND[0], 0.105, 0.058], [HIND[1], 0.060, 0.034], [Math.hypot(HOCK.up, HOCK.back), 0.034, 0.032]] : [[FORE[0], 0.088, 0.050], [FORE[1], 0.050, 0.034]];
    const bones = sizes.map(([long, top, low], i) => { const b = new Group(); b.add(skin([limb(long!, top!, low!)], i ? 'ventre' : 'pelo')); root.add(b); return b; });
    paw.add(skin([ball(0, 0.030, 0.035, 0.050, 0.036, 0.078)], 'ventre'));
    root.add(paw);
    return { side: s, hind: back, hip, bones, paw, rest: new Vector3(s * 0.125, 0, back ? -0.50 : 0.46), trot: trot as number, run: run as number, foot: new Vector3() };
  });

  // ------------------------------------------------------------------------------------------------------------ pose
  const at = { low: 0, pitch: 0, roll: 0, neck: 0.25, head: -0.2, jaw: 0, tail: 0, air: 0, reach: 0, limp: 0 }, goal = { ...at }, was = { x: 0, z: 0 }, way = new Vector3(0, 0, 1);
  let phase = 0, speed = 0, clock = Math.random() * 9, yaw = 0, turn = 0;
  const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), hung = new Vector3(), DOWN = new Vector3(0, 0, -1).set(0, -1, 0);
  const lay = (o: Object3D, from: Vector3, to: Vector3) => { o.position.copy(from); o.quaternion.setFromUnitVectors(DOWN, D.copy(to).sub(from).normalize()); };
  /** O joelho de dois ossos entre `from` e `to`, dobrado para o lado `bend` de z. */
  const knee = (from: Vector3, to: Vector3, one: number, two: number, bend: number, out: Vector3) => {
    D.copy(to).sub(from);
    const far = Math.min(one + two - 0.004, Math.max(0.05, D.length())), along = (one * one - two * two + far * far) / (2 * far), off = Math.sqrt(Math.max(0, one * one - along * along));
    D.normalize();
    out.set(0, 0, bend).addScaledVector(D, -D.z * bend).normalize().multiplyScalar(off).addScaledVector(D, along).add(from);
    return out;
  };

  const place = (dt: number) => {
    const move = MathUtils.smoothstep(speed, 0.08, 0.9), run = MathUtils.smoothstep(speed, 2.4, 4.6), beat = phase * Math.PI * 2, breath = Math.sin(clock * 2.6) * 0.008;
    body.position.set(0, STAND - at.low + at.air + breath + move * MathUtils.lerp(0.018 * Math.sin(beat * 2), 0.055 * Math.sin(beat + 0.6), run), 0);
    body.rotation.set(at.pitch + move * run * 0.10 * Math.cos(beat + 0.6), 0, at.roll);
    chest.position.z = 0.26;
    hips.position.z = -0.24;
    // Na corrida a coluna abre e fecha; é isso que faz galope, e não as pernas.
    const flex = move * run * 0.24 * Math.sin(beat + 2.2);
    hips.rotation.x = -flex - 0.35 * at.reach;
    chest.rotation.x = flex * 0.5;
    neck.rotation.set(-at.neck - 0.4 * at.pitch - 0.35 * run * move * 0.6, turn * 0.55, 0);
    head.rotation.set(-at.head + 0.5 * at.neck * 0.4 + 0.25 * run * move, turn * 0.45, 0);
    jaw.rotation.x = Math.max(0, at.jaw);
    tails.forEach((t, i) => t.rotation.set((i ? 0.10 : -0.62 + 0.50 * run * move + at.tail) - (i ? 0.12 * at.tail : 0), Math.sin(clock * 2.1 - i * 0.8) * (0.16 + 0.05 * i) * (1 - 0.6 * run), 0));
    for (const o of [body, chest, hips]) o.updateMatrix();
    const duty = MathUtils.lerp(0.62, 0.38, run), stride = Math.min(0.92, (0.95 + 0.27 * speed) * duty);
    for (const leg of legs) {
      const girdle = leg.hind ? hips : chest, k = (phase + MathUtils.lerp(leg.trot, leg.run, run)) % 1, down = k < duty, along = down ? 0.5 - k / duty : -0.5 + MathUtils.smootherstep((k - duty) / (1 - duty), 0, 1), lift = down ? 0 : Math.sin(((k - duty) / (1 - duty)) * Math.PI) * (0.11 + 0.12 * run);
      A.copy(leg.hip).applyMatrix4(girdle.matrix).applyMatrix4(body.matrix);
      C.copy(leg.rest).addScaledVector(way, along * stride * move);
      C.y = lift * move + at.air * (leg.hind ? 0.75 : 1.15);
      C.z += at.reach * (leg.hind ? -0.34 : 0.30);
      // Sem chão, a perna vai com o corpo: pendurada, meio dobrada.
      hung.set(leg.hip.x * 1.25, leg.hip.y - (leg.hind ? 0.60 : 0.58) + 0.05 * Math.sin(clock * 9 + leg.trot * 6), leg.hip.z + (leg.hind ? -0.16 : 0.18)).applyMatrix4(girdle.matrix).applyMatrix4(body.matrix);
      C.lerp(hung, at.limp);
      C.y = Math.max(0, C.y);
      if (dt > 0) leg.foot.lerp(C, 1 - Math.exp(-dt * 38)); else leg.foot.copy(C);
      C.copy(leg.foot);
      if (leg.hind) {
        // O jarrete fica no ar, atrás da pata: o joelho dobra para a frente e ele, para trás.
        hung.set(C.x, C.y + HOCK.up, C.z - HOCK.back);
        knee(A, hung, ...HIND, 1, B);
        lay(leg.bones[0]!, A, B); lay(leg.bones[1]!, B, hung); lay(leg.bones[2]!, hung, C);
      } else { knee(A, C, ...FORE, -1, B); lay(leg.bones[0]!, A, B); lay(leg.bones[1]!, B, C); }
      leg.paw.position.copy(C);
      leg.paw.rotation.set(down ? 0 : 0.7 * move * Math.sin(((k - duty) / (1 - duty)) * Math.PI), 0, 0);
    }
  };

  const wear = (coat: Coat) => eyes.forEach((o, i) => { o.visible = (i === 1) === (coat === 'glacial'); });
  wear('lobo');
  return {
    root, wear,
    reset(f) { Object.assign(was, { x: f.x, z: f.z }); yaw = f.heading; speed = turn = 0; Object.assign(at, { low: 0, pitch: 0, roll: 0, neck: 0.25, head: -0.2, jaw: 0, tail: 0, air: 0, reach: 0, limp: 0 }); root.rotation.set(0, yaw, 0); place(0); },
    update(f, dt, look) {
      if (dt <= 0) return;
      clock += dt;
      const { state, t } = f, dx = f.x - was.x, dz = f.z - was.z, moved = Math.min(0.5, Math.hypot(dx, dz)), v = moved / dt;
      Object.assign(was, { x: f.x, z: f.z });
      const grounded = state === 'anda' || state === 'nasce' || state === 'vigia' || state === 'retorna';
      speed += ((grounded ? v : 0) - speed) * (1 - Math.exp(-dt * 10));
      // Rodando, ele corre para onde vai, de cabeça virada para a presa; no bote, o corpo inteiro aponta para ela.
      const go = grounded && speed > 1.1 ? Math.atan2(dx, dz) : f.heading, near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
      yaw += near(go - yaw) * (1 - Math.exp(-dt * (state === 'golpe' ? 16 : 8)));
      turn += (MathUtils.clamp(near(Math.atan2(look.x - f.x, look.z - f.z) - yaw), -1.25, 1.25) - turn) * (1 - Math.exp(-dt * 9));
      if (moved > 1e-5) { const a = Math.atan2(dx, dz) - yaw; way.lerp(D.set(Math.sin(a), 0, Math.cos(a)), 1 - Math.exp(-dt * 12)).normalize(); }
      phase = (phase + (grounded ? moved : 0) / (0.95 + 0.27 * speed)) % 1;
      Object.assign(goal, { low: 0.05, pitch: 0, roll: 0, neck: 0.10, head: -0.05, jaw: 0.12, tail: 0, air: 0, reach: 0, limp: 0 });
      let quick = 9;
      if (state === 'nasce') Object.assign(goal, t < 0.75 ? { low: 0, neck: 0.95, head: 0.55, jaw: 0.42, tail: 0.25 } : {});
      else if (state === 'golpe') {
        quick = 24;
        if (t < 0.32) Object.assign(goal, { low: 0.27, pitch: 0.10, neck: -0.30, head: 0.12, jaw: 0.30, tail: 0.5 });
        else if (t < 0.5) Object.assign(goal, { low: -0.06, pitch: -0.30, neck: 0.10, head: 0.10, jaw: 0.85, tail: 0.6, air: 0.34, reach: 1 });
        else if (t < 0.64) Object.assign(goal, { low: 0.10, pitch: 0.16, neck: -0.20 + 0.25 * Math.sin(t * 60), head: 0, jaw: 0, reach: 0.25 });
        else quick = 11;
      } else if (state === 'ferido') { quick = 20; Object.assign(goal, { low: 0.16, roll: 0.22 * f.side, neck: -0.45, head: -0.25, jaw: 0.5, tail: -0.4 }); }
      else if (state === 'aparado') { quick = 14; Object.assign(goal, { low: 0.30, pitch: 0.12, roll: 0.08 * Math.sin(t * 7), neck: -0.62, head: -0.20, jaw: 0.25, tail: -0.5 }); }
      else if (state === 'ar') { quick = 12; Object.assign(goal, { low: 0.15, roll: 2.3 * f.side, neck: -0.25, head: -0.1, jaw: 0.6, tail: 0.5, limp: 1 }); }
      // Caído de lado, esperneando; no fim, junta as patas para levantar.
      else if (state === 'derrubado') { const up = f.down - t < 0.4; quick = up ? 12 : 14; Object.assign(goal, up ? { low: 0.2, roll: 0.3 * f.side, neck: -0.2, head: -0.1, jaw: 0.4, tail: -0.2 } : { low: STAND - 0.19, roll: 1.42 * f.side, neck: -0.1 + 0.12 * Math.sin(t * 13), head: -0.1, jaw: 0.5, tail: 0.3, limp: 1 }); }
      else if (state === 'morto') { quick = 10; Object.assign(goal, { low: STAND - 0.19, roll: 1.5 * f.side, neck: 0.1, head: -0.1, jaw: 0.3, tail: 0.6, limp: 1 }); }
      const ease = 1 - Math.exp(-dt * quick);
      for (const k of Object.keys(at) as (keyof typeof at)[]) at[k] += (goal[k] - at[k]) * ease;
      root.rotation.set(0, yaw, 0);
      place(dt);
    },
  };
}
