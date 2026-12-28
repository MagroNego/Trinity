/**
 * Golpes de duas mãos feitos por código. A biblioteca de animações só tem espada de uma mão; para foice e machado grande,
 * cada golpe é uma lista de poses: onde está a arma, os pés, o quadril e o tronco. Os braços e as pernas saem daí por
 * cinemática inversa, e o resultado vira um `AnimationClip` comum.
 */
import { AnimationClip, Matrix4, Object3D, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three';

type V3 = readonly [x: number, y: number, z: number];

/** Uma pose. Medidas em metros, com o personagem na origem olhando para +z; +x é a esquerda dele. Ângulos em radianos. */
export interface Stance {
  /** Quanto o quadril sai do lugar, e para onde ele gira (inclina, vira, tomba). */
  hips?: V3;
  turn?: V3;
  /** Giro do tronco e da cabeça, além do quadril. */
  bend?: V3;
  look?: V3;
  /** Onde pisa cada pé: x, altura, z, e para onde aponta. */
  left?: readonly [x: number, y: number, z: number, yaw: number];
  right?: readonly [x: number, y: number, z: number, yaw: number];
  /** Onde a mão direita segura a arma, para onde vai o cabo e para onde aponta o fio. */
  grip: V3;
  way: V3;
  edge: V3;
  /** Quanto abaixo da direita, no cabo, segura a mão esquerda. */
  low?: number;
  /** Mão esquerda fora do cabo, neste lugar. */
  free?: V3;
  /** Sentado, de 0 a 1. */
  seat?: number;
  /** Giro do corpo inteiro, com arma e pés, em volta do próprio eixo. Passa de uma volta: 6,28 é uma pirueta. */
  spin?: number;
}

/** Pose de partida: de lado, joelhos soltos. */
const STAND = {
  hips: [0, -0.05, 0], turn: [0, 0, 0], bend: [0, 0, 0], look: [0, 0, 0], left: [0.17, 0, 0.2, 0.15], right: [-0.18, 0, -0.17, -0.5], low: 0.5, spin: 0, seat: 0,
} as const satisfies Omit<Stance, 'grip' | 'way' | 'edge'>;

/** O nó, na mão direita, que carrega a arma. */
export const WEAPON = 'arma';
/** No osso da mão: o meio dos dedos fechados e a direção do cabo. A direita é o espelho da esquerda. */
const GRIP = { L: new Vector3(0.041, 0.114, 0.002), R: new Vector3(-0.041, 0.114, 0.002) };
const HANDLE = { L: new Vector3(0.187, 0.234, 0.954).normalize(), R: new Vector3(-0.187, 0.234, 0.954).normalize() };
const UP = new Vector3(0, 1, 0);

/** Põe a arma na mão direita. A origem dela é onde a mão segura, +y vai para a lâmina e +x é o lado do fio. */
export function arm(humanoid: Object3D, weapon: Object3D): Object3D {
  let node = humanoid.getObjectByName(WEAPON);
  if (!node) {
    node = Object.assign(new Object3D(), { name: WEAPON });
    node.position.copy(GRIP.R);
    node.quaternion.setFromUnitVectors(UP, HANDLE.R);
    humanoid.getObjectByName('DEF-handR')!.add(node);
  }
  node.add(weapon);
  return node;
}

/** A segunda arma, na mão esquerda: aponta para a frente quando a mão está fora do cabo. */
export function armLeft(humanoid: Object3D, weapon: Object3D): void {
  const node = new Object3D();
  node.position.copy(GRIP.L);
  node.quaternion.setFromUnitVectors(UP, HANDLE.L);
  humanoid.getObjectByName('DEF-handL')!.add(node.add(weapon));
}

const place = (o: Object3D, out = new Vector3()) => out.setFromMatrixPosition(o.matrixWorld);
const facing = (o: Object3D, out = new Quaternion()) => o.getWorldQuaternion(out);
/** Dá a um osso esta orientação no mundo, levando junto o que sai dele. */
function orient(o: Object3D, world: Quaternion): void {
  o.quaternion.copy(facing(o.parent!).invert().multiply(world));
  o.updateMatrixWorld(true);
}
const rotate = (o: Object3D, by: Quaternion) => orient(o, by.clone().multiply(facing(o)));
/** Primeiro vira, depois inclina e tomba. */
const euler = ([x, y, z]: V3, k = 1) => new Quaternion().setFromAxisAngle(UP, y * k).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x * k)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z * k));

/** Leva a ponta do membro a `target`, com o cotovelo ou o joelho para o lado de `pole`. */
function reach(upper: Object3D, lower: Object3D, tip: Object3D, target: Vector3, pole: Vector3): void {
  const from = place(upper), long = from.distanceTo(place(lower)), short = place(lower).distanceTo(place(tip));
  const way = target.clone().sub(from), far = Math.min(way.length(), (long + short) * 0.995);
  way.normalize();
  const along = (far * far + long * long - short * short) / (2 * far), out = Math.sqrt(Math.max(0, long * long - along * along));
  const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(), joint = from.clone().addScaledVector(way, along).addScaledVector(side, out);
  rotate(upper, new Quaternion().setFromUnitVectors(place(lower).sub(from).normalize(), joint.clone().sub(from).normalize()));
  const end = from.clone().addScaledVector(way, far);
  rotate(lower, new Quaternion().setFromUnitVectors(place(tip).sub(place(lower)).normalize(), end.sub(place(lower)).normalize()));
}

/** Curva que passa por todos os valores, suave também com tempos desiguais. */
function curve(times: readonly number[], values: readonly (readonly number[])[], t: number): number[] {
  const last = times.length - 1;
  if (last === 0 || t <= times[0]!) return [...values[0]!];
  if (t >= times[last]!) return [...values[last]!];
  let i = 0;
  while (t > times[i + 1]!) i++;
  const span = times[i + 1]! - times[i]!, k = (t - times[i]!) / span;
  /** Inclinação em cada ponto; parada nas pontas, e onde o valor não muda para um dos lados. */
  const slope = (j: number, c: number) => {
    if (j <= 0 || j >= last) return 0;
    const before = (values[j]![c]! - values[j - 1]![c]!) / (times[j]! - times[j - 1]!), after = (values[j + 1]![c]! - values[j]![c]!) / (times[j + 1]! - times[j]!);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  return values[i]!.map((a, c) => {
    const b = values[i + 1]![c]!, m = slope(i, c) * span, n = slope(i + 1, c) * span;
    return a + k * m + k * k * (3 * (b - a) - 2 * m - n) + k * k * k * (2 * (a - b) + m + n);
  });
}

/** Direções não passam pelo centro: giram, no tempo, de uma para a outra. */
function heading(times: readonly number[], frames: readonly Quaternion[], t: number): Quaternion {
  const last = times.length - 1;
  if (last === 0 || t <= times[0]!) return frames[0]!.clone();
  if (t >= times[last]!) return frames[last]!.clone();
  let i = 0;
  while (t > times[i + 1]!) i++;
  const pick = (j: number) => frames[Math.min(last, Math.max(0, j))]!, k = (t - times[i]!) / (times[i + 1]! - times[i]!);
  // Entre os arcos dos vizinhos: assim o golpe não freia em cada pose.
  const near = (a: Quaternion, b: Quaternion) => (a.dot(b) < 0 ? new Quaternion(-b.x, -b.y, -b.z, -b.w) : b.clone());
  const a = pick(i).clone(), b = near(a, pick(i + 1)), before = near(a, pick(i - 1)), after = near(b, pick(i + 2));
  const mix = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * k + (2 * p - 5 * q + 4 * r - s) * k * k + (3 * q - p - 3 * r + s) * k * k * k);
  return new Quaternion(mix(before.x, a.x, b.x, after.x), mix(before.y, a.y, b.y, after.y), mix(before.z, a.z, b.z, after.z), mix(before.w, a.w, b.w, after.w)).normalize();
}

/** A mão segura o cabo em `at`, com o cabo na direção `way`; as costas dela seguem o antebraço. Medidas no mundo. */
function hold(bone: (name: string) => Object3D, side: 'L' | 'R', at: Vector3, way: Vector3, pole: Vector3): void {
  const clavicle = bone(`DEF-shoulder${side}`), upper = bone(`DEF-upper_arm${side}`), lower = bone(`DEF-forearm${side}`), hand = bone(`DEF-hand${side}`);
  // O ombro acompanha um pouco: sem isso o braço parece preso num boneco.
  const base = place(clavicle), now = place(upper).sub(base).normalize(), to = at.clone().sub(base).normalize();
  rotate(clavicle, new Quaternion().slerp(new Quaternion().setFromUnitVectors(now, to), 0.2));
  for (let i = 0; i < 4; i++) {
    rotate(hand, new Quaternion().setFromUnitVectors(HANDLE[side].clone().applyQuaternion(facing(hand)), way));
    const flat = (v: Vector3) => v.addScaledVector(way, -v.dot(way)).normalize(), along = flat(place(hand).sub(place(lower))), palm = flat(UP.clone().applyQuaternion(facing(hand)));
    rotate(hand, new Quaternion().setFromAxisAngle(way, Math.atan2(way.dot(palm.clone().cross(along)), palm.dot(along))));
    const keep = facing(hand);
    reach(upper, lower, hand, at.clone().sub(GRIP[side].clone().applyQuaternion(keep)), pole);
    orient(hand, keep);
  }
}

/** Giro da arma com o cabo na direção `way` e o fio para o lado de `edge`. */
function aimOf(way: Vector3, edge: Vector3): Quaternion {
  const y = way.clone().normalize(), z = edge.clone().addScaledVector(y, -edge.dot(y)).normalize().cross(y).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z), y, z));
}

/** Aproxima `value` de `target` como uma mola que não passa do ponto. Dá o mesmo em qualquer passo de tempo. */
export function chase(value: Vector3, speed: Vector3, target: Vector3, pull: number, dt: number): void {
  const fade = Math.exp(-pull * dt), off = value.clone().sub(target), push = speed.clone().addScaledVector(off, pull).multiplyScalar(dt);
  value.copy(target).addScaledVector(off.add(push), fade);
  speed.addScaledVector(push, -pull).multiplyScalar(fade);
}

/** Arma comprida levada numa mão só, baixa e atrás do corpo, com peso: atrasa no passo e abre nas curvas. */
export interface Tow {
  /** Chame depois de animar o corpo. `share` vai de 0 (o braço fica como a animação o deixou) a 1 (a arma vai arrastada). */
  update(dt: number, share: number): void;
}
export interface TowOptions {
  /** Onde fica a mão, a partir do ombro, e para onde vai o cabo. No espaço do personagem. */
  hand: V3;
  way: V3;
}

export function tow(humanoid: Object3D, { hand, way }: TowOptions): Tow {
  const bones = ['DEF-shoulderR', 'DEF-upper_armR', 'DEF-forearmR', 'DEF-handR', WEAPON].map((n) => { const b = humanoid.getObjectByName(n); if (!b) throw new Error(`O humanoide não tem "${n}"`); return b; });
  const find = (name: string) => bones.find((b) => b.name === name)!, before = bones.map(() => new Quaternion());
  const rest = new Vector3(...hand), dir = new Vector3(...way).normalize(), grip = new Vector3(), gripSpeed = new Vector3(), tail = new Vector3(), tailSpeed = new Vector3();
  let idle = true;
  return {
    update(dt, share) {
      if (share <= 0) { idle = true; return; }
      humanoid.updateWorldMatrix(true, false);
      const turn = facing(humanoid), wish = humanoid.worldToLocal(place(find('DEF-upper_armR'))).add(rest), line = dir.clone().applyQuaternion(turn);
      if (idle) { grip.copy(wish); tail.copy(line); gripSpeed.set(0, 0, 0); tailSpeed.set(0, 0, 0); idle = false; }
      // A mão segue o ombro no espaço do corpo; a ponta fica para trás no mundo, e por isso abre quando ele vira.
      chase(grip, gripSpeed, wish, 11, dt);
      // A ponta também sente o sobe e desce da mão: vai um pouco para o lado contrário.
      chase(tail, tailSpeed, line.addScaledVector(gripSpeed.clone().applyQuaternion(turn), -0.25), 13, dt);
      const off = tail.angleTo(line);
      if (off > MAX_SWING) tail.lerp(line, 1 - MAX_SWING / off);
      const along = tail.clone().normalize();
      bones.forEach((b, i) => before[i]!.copy(b.quaternion));
      hold(find, 'R', humanoid.localToWorld(grip.clone()), along, new Vector3(-0.5, -0.2, -0.85).applyQuaternion(turn));
      orient(find(WEAPON), aimOf(along, along.clone().cross(UP)));
      if (share < 1) { bones.forEach((b, i) => b.quaternion.slerpQuaternions(before[i]!, b.quaternion.clone(), share)); bones[0]!.updateMatrixWorld(true); }
    },
  };
}
/** Quanto a ponta pode abrir numa curva, em radianos. */
const MAX_SWING = 0.75;

const SIDES = ['L', 'R'] as const;
const BODY = ['DEF-hips', 'DEF-spine001', 'DEF-spine002', 'DEF-spine003', 'DEF-neck', 'DEF-head', ...SIDES.flatMap((s) => ['DEF-shoulder', 'DEF-upper_arm', 'DEF-forearm', 'DEF-hand', 'DEF-thigh', 'DEF-shin', 'DEF-foot', 'DEF-toe'].map((n) => n + s)), WEAPON];

/**
 * Monta clipes para um humanoide. `idle` é o clipe parado, de onde sai a pose de partida; `fist`, um em que a mão esquerda
 * segura algo: os dedos dela, e o espelho deles, fecham as duas mãos. Chame antes de `engine.add` e com a raiz na origem.
 */
export function choreographer(humanoid: Object3D, idle: AnimationClip, fist: AnimationClip) {
  const bone = (name: string) => { const b = humanoid.getObjectByName(name); if (!b) throw new Error(`O humanoide não tem "${name}"`); return b; };
  if (!humanoid.getObjectByName(WEAPON)) arm(humanoid, new Object3D());
  const all: Object3D[] = [];
  humanoid.traverse((o) => { if (o !== humanoid && (/^DEF-/.test(o.name) || o.name === WEAPON)) all.push(o); });
  const first = (clip: AnimationClip, name: string, kind: string) => clip.tracks.find((t) => t.name === `${name}.${kind}`)?.values as ArrayLike<number> | undefined;
  /** Pernas mais compridas que as de sempre: a perna alcança mais, e as mãos trabalham mais alto. */
  const { reach: leg = 1, rise = 0 } = (humanoid.userData['legs'] ?? {}) as { reach?: number; rise?: number }, span = 0.79 * leg;
  /** Os dedos fechados, dos dois lados. */
  const fingers: [Object3D, Quaternion][] = [];
  bone('DEF-handL').traverse((o) => {
    if (o.name === 'DEF-handL') return;
    const q = first(fist, o.name, 'quaternion');
    if (!q) return;
    fingers.push([o, new Quaternion(q[0], q[1], q[2], q[3])], [bone(`${o.name.slice(0, -1)}R`), new Quaternion(q[0], -q[1]!, -q[2]!, q[3])]);
  });
  const start = () => {
    for (const o of all) {
      const q = first(idle, o.name, 'quaternion'), p = first(idle, o.name, 'position');
      if (q) o.quaternion.set(q[0]!, q[1]!, q[2]!, q[3]!);
      if (p) o.position.set(p[0]!, p[1]!, p[2]!);
    }
    for (const [o, q] of fingers) o.quaternion.copy(q);
    humanoid.updateMatrixWorld(true);
  };

  function pose(s: Required<Omit<Stance, 'free' | 'way' | 'edge'>> & { free: V3; hold: number; aim: Quaternion }): void {
    start();
    const feet = SIDES.map((side) => ({ side, sole: place(bone(`DEF-foot${side}`)), turn: facing(bone(`DEF-foot${side}`)) }));
    const hips = bone('DEF-hips'), ground = Math.min(...feet.map((f) => f.sole.y));
    // Sentado, o quadril fica na altura do assento, e não na das pernas; as mãos descem com ele.
    const lift = rise * (1 - s.seat), to = place(hips).add(new Vector3(...s.hips));
    to.y -= rise * s.seat;
    to.x = s.hips[0];
    to.z = s.hips[2] - 0.05;
    hips.position.copy(hips.parent!.worldToLocal(to));
    hips.updateMatrixWorld(true);
    rotate(hips, euler(s.turn));
    for (const name of ['DEF-spine001', 'DEF-spine002', 'DEF-spine003']) rotate(bone(name), euler(s.bend, 1 / 3));
    // A cabeça não vai com o tronco: continua olhando para a frente, mais o que a pose pedir.
    const head = bone('DEF-head');
    rotate(head, euler([-(s.turn[0] + s.bend[0]) * 0.7, -(s.turn[1] + s.bend[1]) * 0.85, 0]));
    rotate(head, euler(s.look));
    for (const f of feet) {
      const [x, y, z, yaw] = f.side === 'L' ? s.left : s.right, thigh = bone(`DEF-thigh${f.side}`), shin = bone(`DEF-shin${f.side}`), foot = bone(`DEF-foot${f.side}`), way = f.side === 'L' ? 1 : -1;
      // O pé do clipe parado já aponta um pouco para fora.
      const flat = new Vector3(0, 1, 0).applyQuaternion(f.turn), was = Math.atan2(flat.x, flat.z);
      const spot = new Vector3(x, ground + y, z), room = span - Math.max(0, place(thigh).distanceTo(spot) - span);
      if (room < span) spot.y += (span - room) * 0.7; // longe demais: o calcanhar sobe
      reach(thigh, shin, foot, spot, new Vector3(Math.sin(yaw) + way * 0.12, 0.05, Math.cos(yaw)));
      const lift = Math.min(0.9, (spot.y - ground) * 3.2);
      orient(foot, new Quaternion().setFromAxisAngle(UP, yaw - was).multiply(f.turn).premultiply(new Quaternion().setFromAxisAngle(new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), lift)));
    }
    const rest = euler(s.turn).multiply(euler(s.bend)), out = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(rest);
    const way = UP.clone().applyQuaternion(s.aim);
    hold(bone, 'R', new Vector3(...s.grip).add(new Vector3(0, lift, 0)), way, out(-0.8, -0.55, -0.35));
    orient(bone(WEAPON), s.aim);
    // A direita pode não ter chegado: a esquerda procura o cabo onde ele ficou de verdade, na altura mais perto da pedida.
    const at = place(bone(WEAPON)), shoulder = place(bone('DEF-upper_armL')), armLong = 0.6;
    let low = s.low;
    for (let d = 0; d <= 0.6; d += 0.02) {
      const pick = [s.low - d, s.low + d].find((l) => l >= 0.16 && l <= 0.95 && at.clone().addScaledVector(way, -l).distanceTo(shoulder) < armLong);
      if (pick !== undefined) { low = pick; break; }
    }
    const grip = at.addScaledVector(way, -low);
    // Fora do cabo, o braço vai para o lugar pedido, com a mão relaxada na direção dele.
    if (s.hold < 1) {
      const free = new Vector3(...s.free).add(new Vector3(0, lift, 0)), calm = out(0.25, -0.2, 1).normalize();
      hold(bone, 'L', free.lerp(grip, s.hold), calm.lerp(way, s.hold).normalize(), out(0.8, -0.6, -0.4));
    } else hold(bone, 'L', grip, way, out(0.8, -0.6, -0.4));
    if (s.spin) {
      // Tudo sai do quadril: girar só ele em volta do eixo leva a pose inteira.
      const by = new Quaternion().setFromAxisAngle(UP, s.spin), to = place(hips).applyQuaternion(by), way = by.multiply(facing(hips));
      hips.position.copy(hips.parent!.worldToLocal(to));
      orient(hips, way);
    }
  }

  /** Um clipe a partir de poses e do segundo de cada uma. Com uma pose só, o clipe é parado. */
  return function clip(name: string, keys: readonly (readonly [seconds: number, pose: Stance])[], fps = 60): AnimationClip {
    const times = keys.map(([t]) => t), end = Math.max(times.at(-1)!, 0.1), saved = all.map((o) => [o, o.position.clone(), o.quaternion.clone()] as const);
    const read = <K extends keyof typeof STAND>(k: K) => keys.map(([, p]) => (typeof (p[k] ?? STAND[k]) === 'number' ? [(p[k] ?? STAND[k]) as number] : [...((p[k] ?? STAND[k]) as readonly number[])]));
    const channels = { hips: read('hips'), turn: read('turn'), bend: read('bend'), look: read('look'), left: read('left'), right: read('right'), low: read('low'), spin: read('spin'), seat: read('seat'), grip: keys.map(([, p]) => [...p.grip]), hold: keys.map(([, p]) => [p.free ? 0 : 1]), free: keys.map(([, p], i) => [...(p.free ?? keys.slice(i).find(([, q]) => q.free)?.[1].free ?? keys.find(([, q]) => q.free)?.[1].free ?? [0.3, 1, 0.1])]) };
    const aims = keys.map(([, p]) => {
      return aimOf(new Vector3(...p.way), new Vector3(...p.edge));
    });
    const frames = keys.length === 1 ? 1 : Math.round(end * fps), stamps: number[] = [], turns = new Map(BODY.map((n) => [n, [] as number[]])), hips: number[] = [];
    for (let i = 0; i <= frames; i++) {
      const t = (i / frames) * end, at = Object.fromEntries(Object.entries(channels).map(([k, v]) => [k, curve(times, v, t)])) as Record<keyof typeof channels, number[]>;
      pose({ ...at, low: at.low[0]!, spin: at.spin[0]!, seat: at.seat[0]!, hold: at.hold[0]!, aim: heading(times, aims, t) } as unknown as Parameters<typeof pose>[0]);
      stamps.push(t);
      for (const n of BODY) {
        const list = turns.get(n)!, q = bone(n).quaternion, k = list.length;
        // O mesmo giro tem dois sinais: fica o que está perto do quadro anterior.
        const flip = k && list[k - 4]! * q.x + list[k - 3]! * q.y + list[k - 2]! * q.z + list[k - 1]! * q.w < 0 ? -1 : 1;
        list.push(q.x * flip, q.y * flip, q.z * flip, q.w * flip);
      }
      hips.push(...bone('DEF-hips').position.toArray());
    }
    for (const [o, p, q] of saved) { o.position.copy(p); o.quaternion.copy(q); }
    humanoid.updateMatrixWorld(true);
    const still = (o: Object3D, q: Quaternion) => new QuaternionKeyframeTrack(`${o.name}.quaternion`, [0, end], [...q.toArray(), ...q.toArray()]);
    return new AnimationClip(name, end, [
      new VectorKeyframeTrack('DEF-hips.position', stamps, hips), ...BODY.map((n) => new QuaternionKeyframeTrack(`${n}.quaternion`, stamps, turns.get(n)!)), ...fingers.map(([o, q]) => still(o, q)),
    ]);
  };
}
