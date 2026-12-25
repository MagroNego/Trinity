import { type AnimationAction, type AnimationClip, AnimationMixer, type Interpolant, type Object3D, PropertyBinding, Quaternion, Vector3 } from 'three';
import { MAX_REACH, rotateWorld, solveTwoBone } from './two-bone-ik';

export interface LegBones { thigh: string; shin: string; foot: string; toe: string }

export interface WalkAnimatorOptions {
  /** Clipes em laço, sem deslocamento próprio (o personagem anda no lugar, de frente para +Z). */
  idle: AnimationClip;
  walk: AnimationClip;
  legs: readonly [LegBones, LegBones];
  /**
   * Ossos que antecipam a curva: a cabeça olha antes para onde vai, o tronco segue e se inclina para dentro.
   * Sem isto, o corpo gira inteiro de uma vez.
   */
  torso?: { spine: string; head: string };
}

/** Um clipe tocado só em parte do corpo, por cima da caminhada. */
export interface PoseOverlay {
  /** 0 não muda nada; 1, vale só o clipe. O jogo pode variar aos poucos, para o braço subir e descer. */
  weight: number;
}

interface Overlay extends PoseOverlay { time: number; duration: number; tracks: { bone: Object3D; curve: Interpolant }[] }

/** O que o clipe de caminhada revela sobre um pé. Fases de 0 a 1. */
export interface FootTiming { contactStart: number; contactEnd: number; speed: number }

interface Foot {
  bones: { thigh: Object3D; shin: Object3D; foot: Object3D; toe: Object3D };
  timing: FootTiming;
  /** Ponta do pé ao longo do clipe de caminhada, no espaço do personagem. */
  path: Vector3[];
  planted: boolean;
  /** Ponta do pé presa no chão, e para onde o corpo olhava quando ela pousou. */
  lock: Vector3;
  lockYaw: number;
  /** Diferença entre o pé corrigido e o da animação, no instante em que ele saiu do chão. */
  fromOffset: Vector3;
  fromYaw: number;
  swing: number;
  /** Correção aplicada neste quadro. */
  offset: Vector3;
  yaw: number;
}

const TAU = Math.PI * 2;
const wrap = (x: number) => x - Math.floor(x);
const wrapAngle = (x: number) => x - TAU * Math.round(x / TAU);
const approach = (from: number, to: number, step: number) => (from < to ? Math.min(to, from + step) : Math.max(to, from - step));
const smooth = (t: number) => t * t * (3 - 2 * t);
const inArc = (phase: number, start: number, end: number) => wrap(phase - start) < wrap(end - start);

/** Parado, o pé dá um passo de ajuste quando fica mais longe que isto da pose. */
const STEP_DISTANCE = 0.05, STEP_ANGLE = 0.38, STEP_TIME = 0.2, STEP_LIFT = 0.055;
/** Quanto o corpo pode girar sobre um pé plantado antes de ele pivotar na ponta. */
const MAX_TWIST = 0.6;
/** Ao girar, quanto tempo à frente o pé mira, e o ângulo máximo disso. */
const LEAD_TIME = 0.17, MAX_LEAD = 0.5;
/** Distância do centro do corpo aos pés, para somar o giro à passada. */
const TURN_RADIUS = 0.1;
/** Correção máxima: além disso a perna ficaria torta, e o pé desliza o que faltar. */
const MAX_OFFSET = 0.17;
/** Na curva, quanto tempo à frente a cabeça olha, o ângulo máximo disso e a parte que o tronco faz. */
const LOOK_TIME = 0.15, MAX_LOOK = 0.5, SPINE_SHARE = 0.4;
/** Inclinação para dentro da curva, em radianos por m/s² de aceleração lateral, e o máximo dela. */
const BANK = 0.035, MAX_BANK = 0.14;
/** Salto maior que isto em um quadro é teletransporte, não passo. */
const TELEPORT = 0.8;
/** Pontos amostrados do clipe de caminhada. */
const SAMPLES = 96;

const p = new Vector3(), q = new Vector3(), r = new Vector3(), UP = new Vector3(0, 1, 0), spin = new Quaternion();

/**
 * Anima um bípede a partir do movimento real dele: o jogo só move e gira o objeto raiz, e a cada
 * quadro chama `update`. A passada acompanha a distância percorrida e o pé de apoio fica preso ao
 * chão, inclusive ao arrancar, parar e girar no lugar.
 * Supõe chão plano na altura da raiz, raiz sem escala e um corpo de tamanho humano, em metros.
 */
export class WalkAnimator {
  /** Velocidade, em unidades por segundo, em que o clipe de caminhada não desliza. */
  readonly naturalSpeed: number;
  /** @internal Desligado só para medir a linha de base. */
  footLock = true;
  /** Fase da passada (0 a 1) e peso da caminhada (0 parado, 1 andando). */
  phase = 0;
  weight = 0;

  /** @internal */
  readonly feet: readonly [Foot, Foot];
  private readonly mixer: AnimationMixer;
  private readonly idle: AnimationAction;
  private readonly walk: AnimationAction;
  private readonly animated: { bone: Object3D; rotation: Quaternion }[];
  private readonly torso: { spine: Object3D; head: Object3D } | null;
  private readonly overlays: Overlay[] = [];
  private readonly lastPosition = new Vector3();
  private lastYaw = 0;
  /** @internal Quanto faltou de perna, no pior quadro desde o início. */
  stretch = 0;
  /** Altura da ponta do pé quando ele está no chão. */
  private sole = 0;
  private spin = 0;
  private started = false;
  private moving = false;

  constructor(readonly root: Object3D, options: WalkAnimatorOptions) {
    const bone = (name: string) => {
      // O GLTFLoader tira pontos e espaços dos nomes.
      const found = root.getObjectByName(name);
      if (!found) throw new Error(`WalkAnimator: osso "${name}" não existe no modelo`);
      return found;
    };
    this.mixer = new AnimationMixer(root);
    this.idle = this.mixer.clipAction(options.idle).play();
    this.walk = this.mixer.clipAction(options.walk).play();
    const makeFoot = (l: LegBones): Foot => ({
      bones: { thigh: bone(l.thigh), shin: bone(l.shin), foot: bone(l.foot), toe: bone(l.toe) },
      timing: { contactStart: 0, contactEnd: 0, speed: 0 }, path: [], planted: true,
      lock: new Vector3(), lockYaw: 0, fromOffset: new Vector3(), fromYaw: 0,
      swing: 1, offset: new Vector3(), yaw: 0,
    });
    this.feet = [makeFoot(options.legs[0]), makeFoot(options.legs[1])];
    this.animated = this.feet.flatMap((f) => [f.bones.thigh, f.bones.shin, f.bones.foot]).map((b) => ({ bone: b, rotation: b.quaternion.clone() }));
    this.torso = options.torso ? { spine: bone(options.torso.spine), head: bone(options.torso.head) } : null;
    if (this.torso) for (const b of Object.values(this.torso)) this.animated.push({ bone: b, rotation: b.quaternion.clone() });
    for (const f of this.feet) f.timing = this.measureContact(f);
    this.naturalSpeed = (this.feet[0].timing.speed + this.feet[1].timing.speed) / 2;
    this.pose(0, 0);
  }

  /**
   * Toca `clip` só no osso `part` e nos que saem dele: o braço que segura uma tocha, por exemplo,
   * enquanto o resto anda. Usa apenas as rotações do clipe.
   */
  addOverlay(clip: AnimationClip, part: string, weight = 1): PoseOverlay {
    const top = this.root.getObjectByName(part);
    if (!top) throw new Error(`WalkAnimator: osso "${part}" não existe no modelo`);
    const bones = new Set<Object3D>();
    top.traverse((o) => void bones.add(o));
    const overlay: Overlay = { weight, time: 0, duration: clip.duration, tracks: [] };
    for (const track of clip.tracks) {
      const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name), bone = this.root.getObjectByName(nodeName);
      if (propertyName !== 'quaternion' || !bone || !bones.has(bone)) continue;
      overlay.tracks.push({ bone, curve: (track as unknown as { createInterpolant(): Interpolant }).createInterpolant() });
      if (!this.animated.some((e) => e.bone === bone)) this.animated.push({ bone, rotation: bone.quaternion.clone() });
    }
    if (!overlay.tracks.length) throw new Error(`WalkAnimator: o clipe "${clip.name}" não gira nada em "${part}"`);
    this.overlays.push(overlay);
    return overlay;
  }

  /** Volta à pose parada, com os pés onde o corpo está agora. Use depois de teletransportar. */
  reset(): void {
    this.root.updateWorldMatrix(true, false);
    this.weight = 0;
    this.spin = 0;
    this.moving = false;
    for (const o of this.overlays) o.time = 0;
    this.pose(0, 0);
    this.lastPosition.setFromMatrixPosition(this.root.matrixWorld);
    this.lastYaw = this.yaw();
    for (const f of this.feet) {
      f.planted = true;
      f.lock.setFromMatrixPosition(f.bones.toe.matrixWorld);
      f.lockYaw = this.lastYaw;
      f.offset.set(0, 0, 0);
      f.yaw = 0;
    }
    this.started = true;
  }

  /** Chame uma vez por quadro, depois de mover o objeto raiz. `dt` em segundos. */
  update(dt: number): void {
    this.root.updateWorldMatrix(true, false);
    p.setFromMatrixPosition(this.root.matrixWorld);
    const travelled = Math.hypot(p.x - this.lastPosition.x, p.z - this.lastPosition.z);
    if (!this.started || travelled > TELEPORT) { this.reset(); return; }
    if (dt <= 0) return;
    const yaw = this.yaw();
    for (const o of this.overlays) o.time = (o.time + dt) % o.duration;
    const speed = travelled / dt, turned = wrapAngle(yaw - this.lastYaw);
    this.spin += (turned / dt - this.spin) * Math.min(1, dt * 12);
    this.lastPosition.copy(p);
    this.lastYaw = yaw;

    const ratio = speed / this.naturalSpeed;
    const wasMoving = this.moving;
    this.moving = ratio > (wasMoving ? 0.06 : 0.12);
    if (this.moving && !wasMoving && this.weight < 0.05) this.phase = this.matchPhase();
    // Devagar, a passada encurta (peso) e também desacelera: os dois juntos dão a velocidade.
    this.weight = approach(this.weight, this.moving ? Math.min(1, Math.sqrt(ratio)) : 0, dt * 5);
    // Na curva os pés também precisam vencer o giro, então a cadência sobe.
    const path = travelled + Math.abs(turned) * TURN_RADIUS;
    const advance = this.weight > 0.02 ? path / this.naturalSpeed / Math.max(0.35, this.weight) / this.walk.getClip().duration : 0;
    this.phase = wrap(this.phase + advance);
    this.pose(this.idle.time + dt, this.weight);
    this.turnTorso(speed);
    if (this.footLock) this.plantFeet(dt, advance, yaw);
  }

  private turnTorso(speed: number): void {
    if (!this.torso || Math.abs(this.spin) < 1e-3) return;
    const look = Math.min(MAX_LOOK, Math.max(-MAX_LOOK, this.spin * LOOK_TIME)), bank = Math.min(MAX_BANK, Math.max(-MAX_BANK, this.spin * speed * BANK));
    rotateWorld(this.torso.spine, spin.setFromAxisAngle(UP, look * SPINE_SHARE));
    rotateWorld(this.torso.spine, spin.setFromAxisAngle(q.set(0, 0, 1).transformDirection(this.root.matrixWorld), -bank));
    rotateWorld(this.torso.head, spin.setFromAxisAngle(UP, look * (1 - SPINE_SHARE)));
  }

  private yaw(): number {
    q.set(0, 0, 1).transformDirection(this.root.matrixWorld);
    return Math.atan2(q.x, q.z);
  }

  /** Avalia os clipes. Antes, desfaz a correção dos pés: o mixer só regrava o que mudou. */
  private pose(idleTime: number, weight: number): void {
    for (const { bone, rotation } of this.animated) bone.quaternion.copy(rotation);
    this.idle.time = idleTime % this.idle.getClip().duration;
    this.walk.time = this.phase * this.walk.getClip().duration;
    this.idle.setEffectiveWeight(1 - weight);
    this.walk.setEffectiveWeight(weight);
    this.mixer.update(0);
    for (const entry of this.animated) entry.rotation.copy(entry.bone.quaternion);
    for (const o of this.overlays) if (o.weight > 0) {
      for (const { bone, curve } of o.tracks) bone.quaternion.slerp(spin.fromArray(curve.evaluate(o.time)), Math.min(1, o.weight));
    }
    this.root.updateMatrixWorld(true);
  }

  /** Percorre o clipe e acha quando a ponta do pé está no chão e a que velocidade ela recua. */
  private measureContact(foot: Foot): FootTiming {
    const N = SAMPLES, points = foot.path;
    this.root.updateWorldMatrix(true, false);
    for (let i = 0; i < N; i++) {
      this.phase = i / N;
      this.pose(0, 1);
      points.push(this.root.worldToLocal(new Vector3().setFromMatrixPosition(foot.bones.toe.matrixWorld)));
    }
    this.phase = 0;
    const floor = Math.min(...points.map((v) => v.y));
    this.sole = floor;
    const step = this.walk.getClip().duration / N;
    const speedAt = (i: number) => (points[i]!.z - points[(i + 1) % N]!.z) / step;
    const down = points.map((v, i) => v.y < floor + 0.02 && speedAt(i) > 0);
    let start = 0, length = 0;
    for (let i = 0; i < N; i++) {
      if (!down[i] || down[(i + N - 1) % N]) continue;
      let n = 0;
      while (n < N && down[(i + n) % N]) n++;
      if (n > length) { start = i; length = n; }
    }
    if (!length) throw new Error('WalkAnimator: nenhum apoio de pé no clipe de caminhada');
    const speeds = Array.from({ length }, (_, k) => speedAt((start + k) % N)).sort((x, y) => x - y);
    return { contactStart: start / N, contactEnd: wrap((start + length) / N), speed: speeds[length >> 1]! };
  }

  /** Arranca na fase da passada em que os pés do clipe mais se parecem com os pés de agora. */
  private matchPhase(): number {
    let best = 0, lowest = Infinity;
    const now = this.feet.map((f) => this.root.worldToLocal(new Vector3().setFromMatrixPosition(f.bones.toe.matrixWorld)));
    for (let i = 0; i < SAMPLES; i++) {
      let cost = 0;
      this.feet.forEach((f, k) => {
        const contact = inArc(i / SAMPLES, f.timing.contactStart, f.timing.contactEnd);
        // O pé de apoio manda: ele não pode se mexer, o outro ainda vai se ajeitar no ar.
        cost += (now[k]!.z - f.path[i]!.z) ** 2 * (f.planted ? 3 : 1) + (contact === f.planted ? 0 : 0.02);
      });
      if (cost < lowest) { lowest = cost; best = i / SAMPLES; }
    }
    return best;
  }

  private plantFeet(dt: number, advance: number, yaw: number): void {
    for (const f of this.feet) {
      p.setFromMatrixPosition(f.bones.toe.matrixWorld); // onde a animação quer a ponta do pé
      if (f.planted) {
        f.offset.set(f.lock.x - p.x, 0, f.lock.z - p.z);
        const twist = wrapAngle(f.lockYaw - yaw), distance = f.offset.length();
        f.yaw = Math.min(MAX_TWIST, Math.max(-MAX_TWIST, twist));
        f.offset.clampLength(0, MAX_OFFSET);
        f.lock.copy(p).add(f.offset);
        f.offset.y = Math.max(0, this.root.localToWorld(q.set(0, this.sole, 0)).y - p.y);
        f.lockYaw = yaw + f.yaw;
        const other = f === this.feet[0] ? this.feet[1] : this.feet[0];
        const walkSwing = this.moving && !inArc(this.phase, f.timing.contactStart, f.timing.contactEnd);
        const adjust = !this.moving && other.planted && (distance > STEP_DISTANCE || Math.abs(twist) > STEP_ANGLE);
        if (walkSwing || adjust) this.release(f);
      } else {
        const { contactStart, contactEnd } = f.timing;
        const contact = inArc(this.phase, contactStart, contactEnd);
        // Andando, a correção some junto com o passo; parado, em um tempo fixo.
        const progress = !this.moving || contact ? dt / STEP_TIME : (1 - f.swing) * advance / (advance + wrap(contactStart - this.phase));
        f.swing = Math.min(1, f.swing + progress);
        const landed = f.swing > 0.999 && (contact || !this.moving);
        const rest = 1 - smooth(f.swing);
        // Girando, o pé pousa adiantado: assim o corpo passa por cima dele em vez de arrastá-lo.
        const lead = Math.min(MAX_LEAD, Math.max(-MAX_LEAD, this.spin * LEAD_TIME)) * (1 - rest);
        q.setFromMatrixPosition(this.root.matrixWorld).sub(p).negate().setY(0);
        f.offset.copy(q).applyAxisAngle(UP, lead).sub(q).addScaledVector(f.fromOffset, rest);
        // Andando, a própria animação levanta o pé; quanto mais parado, mais este arco assume.
        f.offset.y = STEP_LIFT * (1 - this.weight) * Math.sin(Math.PI * f.swing);
        f.yaw = f.fromYaw * rest + lead;
        if (landed) {
          f.planted = true;
          f.lock.copy(p).add(f.offset);
          f.lockYaw = yaw + f.yaw;
        }
      }
      this.correct(f);
    }
  }

  private release(f: Foot): void {
    f.planted = false;
    f.swing = 0;
    f.fromOffset.copy(f.offset).setY(0);
    f.fromYaw = f.yaw;
  }

  /**
   * Perna curta demais para o pé de apoio lá atrás: em vez de arrastar a ponta, o calcanhar sobe.
   * O tornozelo gira em torno da ponta do pé até caber no alcance da perna.
   */
  private raiseHeel(f: Foot, ankle: Vector3): void {
    const hip = new Vector3().setFromMatrixPosition(f.bones.thigh.matrixWorld);
    const reach = hip.distanceTo(q.setFromMatrixPosition(f.bones.shin.matrixWorld)) + q.distanceTo(r.setFromMatrixPosition(f.bones.foot.matrixWorld));
    if (hip.distanceTo(ankle) <= reach * MAX_REACH) return;
    const toe = q.copy(p).add(f.offset), length = toe.distanceTo(ankle), up = hip.sub(toe), far = up.length();
    const cosine = (far * far + length * length - (reach * MAX_REACH) ** 2) / (2 * far * length);
    if (cosine > 1) return; // nem com o pé na vertical alcança
    const before = new Vector3().subVectors(ankle, toe).normalize();
    up.normalize();
    const side = before.clone().addScaledVector(up, -before.dot(up)).normalize();
    const after = up.multiplyScalar(cosine).addScaledVector(side, Math.sqrt(1 - cosine * cosine));
    rotateWorld(f.bones.foot, spin.setFromUnitVectors(before, after));
    ankle.copy(toe).addScaledVector(after, length);
  }

  private correct(f: Foot): void {
    const { thigh, shin, foot, toe } = f.bones;
    if (Math.abs(f.yaw) > 1e-4) rotateWorld(foot, spin.setFromAxisAngle(UP, f.yaw));
    // Girar o pé moveu a ponta: o tornozelo compensa para a ponta cair no lugar certo.
    q.setFromMatrixPosition(toe.matrixWorld);
    const side = new Vector3(1, 0, 0).transformDirection(this.root.matrixWorld);
    const target = new Vector3().setFromMatrixPosition(foot.matrixWorld).add(p).add(f.offset).sub(q);
    this.raiseHeel(f, target);
    this.stretch = Math.max(this.stretch, solveTwoBone(thigh, shin, foot, target, side));
  }
}
