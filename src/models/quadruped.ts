/**
 * O esqueleto de quem anda em quatro patas: peito e quadris que se dobram na corrida, e patas que pisam de verdade, porque o passo sai da distância
 * andada, e não do relógio. Cada bicho dá as medidas, as peças e as poses; a marcha é a mesma conta para todos.
 */
import { type BufferGeometry, BufferAttribute, BufferGeometry as Geometry, ConeGeometry, Group, MathUtils, type Object3D, Quaternion, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part } from './lamps';

/** Tubo por anéis ao longo de z: `[z, y, meia largura, meia altura]`. As pontas fecham. */
export function hull(rows: readonly (readonly [z: number, y: number, w: number, h: number])[], around = 12): BufferGeometry {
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
export const bare = (g: BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); return o; };
export const ball = (x: number, y: number, z: number, w: number, h: number, d: number) => bare(new SphereGeometry(1, 10, 7).scale(w, h, d).translate(x, y, z));
/** Tufo de pelo: um cone achatado que sai de `at` na direção `way`. */
export const tuft = (at: readonly [number, number, number], way: readonly [number, number, number], long: number, wide: number) => bare(new ConeGeometry(wide, long, 5).translate(0, long * 0.4, 0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...way).normalize())).translate(...at));
/** Osso com carne, de `y = 0` até `-long`. */
const limb = (long: number, top: number, low: number) => { const g = hull([[0.02, 0, top * 0.8, top * 0.8], [-long * 0.3, 0, top, top], [-long * 0.75, 0, (top + low) / 2, (top + low) / 2], [-long, 0, low, low]], 8); return g.rotateX(-Math.PI / 2); };


interface Leg { side: number; hind: boolean; hip: Vector3; bones: Object3D[]; paw: Object3D; /** Onde a pata descansa. */ rest: Vector3; trot: number; run: number; foot: Vector3 }
type Size = readonly [top: number, low: number];

/** O que a pose lê de quem luta. */
export interface Prey { state: string; t: number; x: number; z: number; heading: number; side: number; /** Quanto ele fica caído, se derrubado. */ down: number; /** Qual dos golpes dele está saindo. */ blow?: number; /** A árvore: tem quem cante por ela. */ bond?: number; /** Os cristais do corpo dele: quanto aguenta cada um. */ gems?: readonly number[]; /** Quem vive na água, fora dela. */ dry?: boolean }
/**
 * O que uma pose diz, tudo em relação ao corpo parado: quanto abaixa, inclina e tomba; pescoço, cabeça e boca; cauda; altura no ar; patas esticadas
 * no salto; pernas soltas; de pé nas de trás; pata da frente erguida, e para que lado ela varre; e casco cavando o chão.
 */
export const REST = { low: 0, pitch: 0, roll: 0, neck: 0.25, head: -0.2, jaw: 0, tail: 0, air: 0, reach: 0, limp: 0, rear: 0, paw: 0, sweep: 0, dig: 0, /** Quanto a cauda vai para um lado, e o corpo com ela. */ lash: 0, twist: 0, /** Numa serpe, quanto os braços saem do chão e viram asa aberta. */ wings: 0 };
export type Pose = typeof REST;
export interface Parts { root: Group; chest: Group; hips: Group; neck: Group; head: Group; jaw: Group; tails: readonly Group[] }
export interface Plan {
  /** Quantas vezes maior que o desenho ele é no mundo. */ readonly big?: number;
  /** Quanto a cauda serpenteia, em vezes a dos outros: a de um bicho grande é larga e lenta. */ readonly whip?: number;
  /** De que é feito o braço da frente, quando não é da pele do resto. */ readonly arms?: string;
  /** Altura do dorso, e o comprimento dos ossos: dois na frente; dois e o jarrete atrás. */
  readonly stand: number; readonly fore: readonly [number, number]; readonly hind: readonly [number, number]; readonly hock: { readonly up: number; readonly back: number };
  /** Onde as pernas saem do peito e dos quadris, e onde as patas descansam. */
  readonly shoulder: readonly [number, number, number]; readonly hip: readonly [number, number, number]; readonly rest: { readonly x: number; readonly fore: number; readonly hind: number; /** Se as de trás pisam noutra largura. */ readonly back?: number };
  /** Onde ficam o peito e os quadris, ao longo do corpo. */
  readonly chest: number; readonly hips: number;
  readonly foreLimb: readonly [Size, Size]; readonly hindLimb: readonly [Size, Size, Size]; readonly paw: () => BufferGeometry;
  readonly thigh: string; readonly shin: string; readonly foot: string;
  /** Metros por passada parado e quanto ela cresce com a velocidade; de que velocidade em diante ele corre. */
  readonly stride: readonly [number, number]; readonly gallop: readonly [number, number];
  /** A pose parada, de onde tudo começa. */
  readonly idle: Partial<Pose>;
  dress(parts: Parts): void;
  /** Para que lado o cotovelo da frente dobra, se não é só para trás: para fora, para cima e para a frente. E onde a mão vai quando o braço é asa e se abre. */
  readonly elbow?: readonly [number, number, number];
  readonly soar?: readonly [number, number, number];
  /** Um corpo esculpido, de uma pele só: as pernas daqui não se desenham, e o esqueleto, já na pose parada, é entregue a quem o veste. */
  flesh?(bones: Readonly<Record<string, Object3D>>, root: Group): void;
  /** Escreve em `goal` a pose deste instante, por cima da parada, e devolve com que pressa ele chega nela. */
  pose(f: Prey, goal: Pose, clock: number): number;
  /** O que mais mexe nele a cada quadro, além da pose. */
  live?(f: Prey, dt: number): void;
  /** Em que estados as patas andam no chão. */
  grounded(f: Prey): boolean;
}
export interface Beast { root: Group; /** Quanto a imagem dele está falhando agora, de 0 a 1. Só os homúnculos dizem. */ glitch?: number; update(f: Prey, dt: number, look: { x: number; z: number }): void; reset(f: Prey): void }

export const skin = (g: BufferGeometry[], name: string) => part(g.length > 1 ? mergeGeometries(g) : g[0]!, name);
export const calmStates = new Set(['anda', 'nasce', 'vigia', 'avisa', 'retorna']);

export function quadruped(plan: Plan): Beast {
  const root = new Group(), body = new Group(), chest = new Group(), hips = new Group(), neck = new Group(), head = new Group(), jaw = new Group(), tails = [new Group(), new Group(), new Group()], { fore: FORE, hind: HIND, hock: HOCK, stand: STAND } = plan;
  const BIG = plan.big ?? 1;
  root.scale.setScalar(BIG);
  root.add(body); body.add(chest, hips); chest.add(neck); neck.add(head); head.add(jaw);

  plan.dress({ root, chest, hips, neck, head, jaw, tails });
  const legs: Leg[] = [[1, false, 0, 0], [-1, false, 0.5, 0.13], [1, true, 0.5, 0.52], [-1, true, 0, 0.64]].map(([side, hind, trot, run]) => {
    const s = side as number, back = hind as boolean, at = back ? plan.hip : plan.shoulder, hip = new Vector3(s * at[0], at[1], at[2]), paw = new Group(), sizes = back ? [[HIND[0], ...plan.hindLimb[0]], [HIND[1], ...plan.hindLimb[1]], [Math.hypot(HOCK.up, HOCK.back), ...plan.hindLimb[2]]] : [[FORE[0], ...plan.foreLimb[0]], [FORE[1], ...plan.foreLimb[1]]];
    const bones = sizes.map(([long, top, low], i) => { const b = new Group(); if (!plan.flesh) b.add(skin([limb(long!, top!, low!)], !back && plan.arms ? plan.arms : i ? plan.shin : plan.thigh)); root.add(b); return b; });
    if (!plan.flesh) paw.add(skin([plan.paw()], plan.foot));
    root.add(paw);
    return { side: s, hind: back, hip, bones, paw, rest: new Vector3(s * (back ? plan.rest.back ?? plan.rest.x : plan.rest.x), 0, back ? plan.rest.hind : plan.rest.fore), trot: trot as number, run: run as number, foot: new Vector3() };
  });

  // ------------------------------------------------------------------------------------------------------------ pose
  const idle: Pose = { ...REST, ...plan.idle }, at = { ...idle }, goal = { ...at }, was = { x: 0, z: 0 }, way = new Vector3(0, 0, 1);
  let phase = 0, speed = 0, clock = Math.random() * 9, yaw = 0, turn = 0;
  const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3(), hung = new Vector3(), elbow = new Vector3(), soar = new Vector3(), BACK = new Vector3(0, 0, -1), FRONT = new Vector3(0, 0, 1), DOWN = new Vector3(0, 0, -1).set(0, -1, 0);
  const lay = (o: Object3D, from: Vector3, to: Vector3) => { o.position.copy(from); o.quaternion.setFromUnitVectors(DOWN, D.copy(to).sub(from).normalize()); };
  /** O joelho de dois ossos entre `from` e `to`, dobrado para o lado `bend` de z. */
  const knee = (from: Vector3, to: Vector3, one: number, two: number, bend: Vector3, out: Vector3) => {
    D.copy(to).sub(from);
    const far = Math.min(one + two - 0.004, Math.max(0.05, D.length())), along = (one * one - two * two + far * far) / (2 * far), off = Math.sqrt(Math.max(0, one * one - along * along));
    D.normalize();
    out.copy(bend).addScaledVector(D, -D.dot(bend)).normalize().multiplyScalar(off).addScaledVector(D, along).add(from);
    return out;
  };

  const place = (dt: number) => {
    const move = MathUtils.smoothstep(speed, 0.08, 0.9), run = MathUtils.smoothstep(speed, ...plan.gallop), beat = phase * Math.PI * 2, breath = Math.sin(clock * 2.6) * 0.008;
    body.position.set(0, STAND - at.low + at.air + breath + move * MathUtils.lerp(0.018 * Math.sin(beat * 2), 0.055 * Math.sin(beat + 0.6), run), 0);
    // De pé, ele gira em volta dos quadris, que não saem do lugar.
    const up = 1.08 * at.rear;
    body.position.y -= plan.hips * Math.sin(up);
    body.position.z = plan.hips * (1 - Math.cos(up));
    body.rotation.set(at.pitch - up + move * run * 0.10 * Math.cos(beat + 0.6), at.twist, at.roll);
    chest.position.z = plan.chest;
    hips.position.z = plan.hips;
    // Na corrida a coluna abre e fecha; é isso que faz galope, e não as pernas.
    const flex = move * run * 0.24 * Math.sin(beat + 2.2);
    hips.rotation.x = -flex - 0.35 * at.reach;
    chest.rotation.x = flex * 0.5;
    neck.rotation.set(-at.neck - 0.4 * at.pitch + 0.45 * up - 0.35 * run * move * 0.6, turn * 0.55, 0);
    head.rotation.set(-at.head + 0.5 * at.neck * 0.4 + 0.4 * up + 0.25 * run * move, turn * 0.45, 0);
    jaw.rotation.x = Math.max(0, at.jaw);
    tails.forEach((t, i) => t.rotation.set((i ? 0.10 : -0.62 + 0.50 * run * move + at.tail) - (i ? 0.12 * at.tail : 0), Math.sin(clock * (plan.whip ? 1.1 : 2.1) - i * (plan.whip ? 1.25 : 0.8)) * (0.16 + 0.05 * i) * (1 - 0.6 * run) * (plan.whip ?? 1) + at.lash * (0.35 + 0.2 * i), 0));
    for (const o of [body, chest, hips]) o.updateMatrix();
    const duty = MathUtils.lerp(0.62, 0.38, run), stride = Math.min(plan.stride[0] * 0.97, (plan.stride[0] + plan.stride[1] * speed) * duty);
    for (const leg of legs) {
      const girdle = leg.hind ? hips : chest, k = (phase + MathUtils.lerp(leg.trot, leg.run, run)) % 1, down = k < duty, along = down ? 0.5 - k / duty : -0.5 + MathUtils.smootherstep((k - duty) / (1 - duty), 0, 1), lift = down ? 0 : Math.sin(((k - duty) / (1 - duty)) * Math.PI) * (0.11 + 0.12 * run);
      A.copy(leg.hip).applyMatrix4(girdle.matrix).applyMatrix4(body.matrix);
      C.copy(leg.rest).addScaledVector(way, along * stride * move);
      C.y = lift * move + at.air * (leg.hind ? 0.75 : 1.15);
      C.z += at.reach * (leg.hind ? -0.34 : 0.30);
      // A pata que bate, e o casco que cava: sempre a mesma, a da frente deste lado.
      if (!leg.hind && leg.side > 0) { C.y += at.paw * 0.95 * STAND + 0.16 * at.dig * Math.max(0, Math.sin(clock * 15)); C.z += at.paw * 0.42 + 0.22 * at.dig * Math.cos(clock * 15); C.x += at.sweep * 0.75; }
      // Sem chão, a perna vai com o corpo: pendurada, meio dobrada.
      hung.set(leg.hip.x * 1.25, leg.hip.y - (leg.hind ? 0.70 : 0.674) * STAND + 0.05 * Math.sin(clock * 9 + leg.trot * 6), leg.hip.z + (leg.hind ? -0.16 : 0.18)).applyMatrix4(girdle.matrix).applyMatrix4(body.matrix);
      C.lerp(hung, leg.hind ? at.limp : Math.max(at.limp, at.rear * (leg.side > 0 ? 1 - at.paw : 1)));
      if (!leg.hind && plan.soar && at.wings > 0.001) C.lerp(soar.set(plan.soar[0] * leg.side, plan.soar[1], plan.soar[2]).applyMatrix4(body.matrix), at.wings);
      C.y = Math.max(0, C.y);
      if (dt > 0) leg.foot.lerp(C, 1 - Math.exp(-dt * 38)); else leg.foot.copy(C);
      C.copy(leg.foot);
      if (leg.hind) {
        // O jarrete fica no ar, atrás da pata: o joelho dobra para a frente e ele, para trás.
        hung.set(C.x, C.y + HOCK.up, C.z - HOCK.back);
        knee(A, hung, ...HIND, FRONT, B);
        lay(leg.bones[0]!, A, B); lay(leg.bones[1]!, B, hung); lay(leg.bones[2]!, hung, C);
      } else { if (plan.elbow) elbow.set(plan.elbow[0] * leg.side, plan.elbow[1], plan.elbow[2]); knee(A, C, ...FORE, plan.elbow ? elbow : BACK, B); lay(leg.bones[0]!, A, B); lay(leg.bones[1]!, B, C); }
      leg.paw.position.copy(C);
      leg.paw.rotation.set(down ? 0 : 0.7 * move * Math.sin(((k - duty) / (1 - duty)) * Math.PI), 0, 0);
    }
  };

  if (plan.flesh) {
    place(0);
    root.updateMatrixWorld(true);
    const bones: Record<string, Object3D> = { chest, hips, neck, head, jaw, tail0: tails[0]!, tail1: tails[1]!, tail2: tails[2]! };
    for (const { side, hind, bones: b, paw } of legs) (hind ? ['thigh', 'shin', 'hock'] : ['upper', 'fore']).forEach((name, i) => { bones[`${name}${side}`] = b[i]!; bones[`${hind ? 'foot' : 'hand'}${side}`] = paw; });
    plan.flesh(bones, root);
  }
  return {
    root,
    reset(f) { Object.assign(was, { x: f.x, z: f.z }); yaw = f.heading; speed = turn = 0; Object.assign(at, idle); root.rotation.set(0, yaw, 0); place(0); },
    update(f, dt, look) {
      if (dt <= 0) return;
      clock += dt;
      const { state } = f, dx = f.x - was.x, dz = f.z - was.z, moved = Math.min(0.5, Math.hypot(dx, dz)) / BIG, v = moved / dt;
      Object.assign(was, { x: f.x, z: f.z });
      const grounded = plan.grounded(f);
      speed += ((grounded ? v : 0) - speed) * (1 - Math.exp(-dt * 10));
      // Rodando, ele corre para onde vai, de cabeça virada para a presa; no bote, o corpo inteiro aponta para ela.
      const go = grounded && speed > 1.1 ? Math.atan2(dx, dz) : f.heading, near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
      yaw += near(go - yaw) * (1 - Math.exp(-dt * (state === 'golpe' ? 16 : 8)));
      turn += (MathUtils.clamp(near(Math.atan2(look.x - f.x, look.z - f.z) - yaw), -1.25, 1.25) - turn) * (1 - Math.exp(-dt * 9));
      if (moved > 1e-5) { const a = Math.atan2(dx, dz) - yaw; way.lerp(D.set(Math.sin(a), 0, Math.cos(a)), 1 - Math.exp(-dt * 12)).normalize(); }
      phase = (phase + (grounded ? moved : 0) / (plan.stride[0] + plan.stride[1] * speed)) % 1;
      Object.assign(goal, idle);
      const quick = plan.pose(f, goal, clock);
      const ease = 1 - Math.exp(-dt * quick);
      for (const k of Object.keys(at) as (keyof typeof at)[]) at[k] += (goal[k] - at[k]) * ease;
      root.rotation.set(0, yaw, 0);
      plan.live?.(f, dt);
      place(dt);
    },
  };
}
