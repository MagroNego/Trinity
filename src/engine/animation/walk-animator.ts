import { type AnimationAction, type AnimationClip, AnimationMixer, type Interpolant, type Object3D, PropertyBinding, Quaternion, Vector3 } from 'three';
import { MAX_REACH, rotateWorld, solveTwoBone } from './two-bone-ik';

export interface LegBones { thigh: string; shin: string; foot: string; toe: string }

export interface WalkAnimatorOptions {
  /** Clipes em laço, sem deslocamento próprio (o personagem anda no lugar, de frente para +Z). */
  idle: AnimationClip;
  walk: AnimationClip;
  /** Clipe de corrida, opcional. Entra aos poucos quando o corpo passa da velocidade de caminhada. */
  run?: AnimationClip;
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

/** Um clipe que assume o corpo inteiro por um momento: golpe, esquiva, queda. Quem cuida do tempo é o jogo. */
export interface BodyAction {
  /** 0 não muda nada; 1, vale só o clipe, e os pés deixam de ser presos ao chão. */
  weight: number;
  /** Segundos dentro do clipe. O jogo avança, segura ou acelera à vontade. */
  time: number;
  readonly duration: number;
}

interface Track { bone: Object3D; curve: Interpolant }
interface Action extends BodyAction { turns: Track[]; moves: Track[] }

interface Overlay extends PoseOverlay { time: number; duration: number; tracks: Track[] }

/** O que o clipe de caminhada revela sobre um pé. Fases de 0 a 1. */
export interface FootTiming { contactStart: number; contactEnd: number; speed: number; /** Quando o pé bate no chão, de calcanhar ou de ponta: um pouco antes de se apoiar inteiro. */ strike: number }

interface Foot {
  bones: { thigh: Object3D; shin: Object3D; foot: Object3D; toe: Object3D };
  timing: FootTiming;
  /** Quantos ciclos desde a última batida deste pé. */
  since: number;
  /** O apoio na corrida, já na fase da caminhada. */
  runTiming: FootTiming | null;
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
/** Até onde o pescoço e o tronco viram juntos sem o corpo ir atrás. */
const MAX_GAZE = 1.1;
/** A partir de que ângulo, contado de onde olha, ele anda de costas; e até onde o quadril vira para o caminho. */
const BACKWARD = 1.75, MOST_TWIST = 1.05;
const LOOK_TIME = 0.15, MAX_LOOK = 0.5, SPINE_SHARE = 0.4;
/** Inclinação para dentro da curva, em radianos por m/s² de aceleração lateral, e o máximo dela. */
const BANK = 0.035, MAX_BANK = 0.14;
/** Na corrida: altura em que o chão passa a segurar o pé, em metros, e a parte do alcance da perna em que ela resiste a esticar. */
const SOFT_FLOOR = 0.03, SOFT_REACH = 0.08;
/** Mola do peso: pressa, quanto ela amortece, radianos por unidade/s² e o máximo que o tronco pende. */
const SWAY_RATE = 9, SWAY_DAMP = 0.62, SWAY_PER_PULL = 0.013, MAX_SWAY = 0.27;
/** Salto maior que isto em um quadro é teletransporte, não passo. */
const TELEPORT = 0.8;
/** Pontos amostrados do clipe de caminhada. */
const SAMPLES = 96;
/** A que altura do chão, em metros, um pé já bateu nele. */
const TOUCH = 0.03;

const p = new Vector3(), q = new Vector3(), r = new Vector3(), step = new Vector3(), UP = new Vector3(0, 1, 0), spin = new Quaternion();

/**
 * Anima um bípede a partir do movimento real dele: o jogo só move e gira o objeto raiz, e a cada
 * quadro chama `update`. A passada acompanha a distância percorrida e o pé de apoio fica preso ao
 * chão, inclusive ao arrancar, parar e girar no lugar.
 * Supõe chão plano na altura da raiz e um corpo de tamanho humano, em metros. Um gigante é o mesmo corpo com a raiz
 * em escala, igual nos três eixos: a passada e o ajuste dos pés crescem junto.
 */
export class WalkAnimator {
  /** Velocidade, em unidades por segundo, em que o clipe de caminhada não desliza. */
  readonly naturalSpeed: number;
  /** O mesmo para o clipe de corrida; sem ele, igual a `naturalSpeed`. */
  readonly runSpeed: number;
  /** @internal Desligado só para medir a linha de base. */
  footLock = true;
  /** Fase da passada (0 a 1) e peso da caminhada (0 parado, 1 andando). */
  phase = 0;
  weight = 0;
  /** Quanto da passada é corrida, de 0 a 1. */
  running = 0;
  /** Quanto o tronco se joga para a frente em plena corrida, em radianos. A cabeça continua erguida. Precisa de `torso`. */
  lean = 0;
  /**
   * Quanto o tronco responde ao peso, de 0 a 1: joga-se para a frente ao arrancar, para trás ao frear e para dentro da curva,
   * e volta passando um pouco do ponto. Precisa de `torso`.
   */
  sway = 0;
  /** Para onde a cabeça e o tronco olham além de onde o corpo vai, em radianos: positivo é para a esquerda dele. Precisa de `torso`. */
  gaze = 0;
  /**
   * Quanto o pé de apoio fica preso no chão em plena corrida, de 0 a 1. Preso de todo, a perna arranca a cada passo;
   * com menos, o pé escorrega um pouco e o movimento flui. Andando, o pé está sempre preso.
   */
  grip = 1;
  /** Quanto a passada de corrida se estica: 1 é a do clipe; 1,8, um corpo que cobre quase o dobro do chão no mesmo passo. Combine com `grip` baixo, ou o pé escorrega. */
  stride = 1;

  /**
   * Golpe dado andando: quanto das pernas continua na passada enquanto uma ação toca, de 0 a 1, e para que lado ele anda, em radianos contados de onde
   * olha. O gesto fica com o tronco; o quadril vira para o caminho, e de costas a passada anda ao contrário. Precisa de `torso`.
   */
  loose = 0;
  drift = 0;

  /** @internal */
  readonly feet: readonly [Foot, Foot];
  private readonly mixer: AnimationMixer;
  private readonly idle: AnimationAction;
  private readonly walk: AnimationAction;
  private readonly run: AnimationAction | null;
  /** Quanto a corrida está adiantada em relação à caminhada, para o mesmo pé pisar junto nas duas. */
  private runShift = 0;
  private readonly animated: { bone: Object3D; rotation: Quaternion }[];
  private readonly legs = new Set<Object3D>();
  private readonly shifted: { bone: Object3D; position: Vector3 }[] = [];
  private readonly actions: Action[] = [];
  /** Tamanho da raiz no mundo. */
  private size = 1;
  private readonly torso: { spine: Object3D; head: Object3D } | null;
  private readonly overlays: Overlay[] = [];
  private readonly lastPosition = new Vector3();
  private lastYaw = 0;
  /** @internal Quanto faltou de perna, no pior quadro desde o início. */
  stretch = 0;
  /** Altura da ponta do pé quando ele está no chão. */
  private sole = 0;
  private spin = 0;
  /** Velocidade que a mola do peso já alcançou, e o quanto ela ainda acelera. */
  private readonly chased = new Vector3();
  private readonly pull = new Vector3();
  private pitch = 0;
  private roll = 0;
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
    this.run = options.run ? this.mixer.clipAction(options.run).play() : null;
    const makeFoot = (l: LegBones): Foot => ({
      bones: { thigh: bone(l.thigh), shin: bone(l.shin), foot: bone(l.foot), toe: bone(l.toe) },
      timing: { contactStart: 0, contactEnd: 0, speed: 0, strike: 0 }, since: 1, runTiming: null, path: [], planted: true,
      lock: new Vector3(), lockYaw: 0, fromOffset: new Vector3(), fromYaw: 0,
      swing: 1, offset: new Vector3(), yaw: 0,
    });
    this.feet = [makeFoot(options.legs[0]), makeFoot(options.legs[1])];
    this.animated = this.feet.flatMap((f) => [f.bones.thigh, f.bones.shin, f.bones.foot]).map((b) => ({ bone: b, rotation: b.quaternion.clone() }));
    for (const f of this.feet) f.bones.thigh.traverse((o) => void this.legs.add(o));
    this.torso = options.torso ? { spine: bone(options.torso.spine), head: bone(options.torso.head) } : null;
    if (this.torso) for (const b of Object.values(this.torso)) this.animated.push({ bone: b, rotation: b.quaternion.clone() });
    this.size = root.getWorldScale(p).y;
    const speed = (timing: (f: Foot) => FootTiming) => ((timing(this.feet[0]).speed + timing(this.feet[1]).speed) / 2) * this.size;
    for (const f of this.feet) f.timing = this.measureContact(f, this.walk, f.path);
    this.naturalSpeed = speed((f) => f.timing);
    this.runSpeed = this.naturalSpeed;
    if (this.run) {
      this.running = 1;
      const raw = this.feet.map((f) => this.measureContact(f, this.run!, [])), middle = (t: FootTiming) => t.contactStart + wrap(t.contactEnd - t.contactStart) / 2;
      this.running = 0;
      this.runShift = wrap(middle(raw[0]!) - middle(this.feet[0].timing));
      this.feet.forEach((f, i) => { const t = raw[i]!; f.runTiming = { speed: t.speed, contactStart: wrap(t.contactStart - this.runShift), contactEnd: wrap(t.contactEnd - this.runShift), strike: wrap(t.strike - this.runShift) }; });
      this.runSpeed = speed((f) => f.runTiming!);
    }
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

  /**
   * Prepara um clipe de corpo inteiro: um golpe, uma esquiva. Nada toca sozinho: a cada quadro, antes de `update`, o jogo
   * diz em que segundo do clipe está e quanto ele vale. Usa as rotações e o deslocamento do quadril. Vale por cima
   * dos `addOverlay`; duas ações ao mesmo tempo se misturam na ordem em que foram criadas.
   */
  addAction(clip: AnimationClip): BodyAction {
    const action: Action = { weight: 0, time: 0, duration: clip.duration, turns: [], moves: [] };
    for (const track of clip.tracks) {
      const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name), bone = this.root.getObjectByName(nodeName);
      if (!bone || (propertyName !== 'quaternion' && propertyName !== 'position')) continue;
      const curve = (track as unknown as { createInterpolant(): Interpolant }).createInterpolant();
      if (propertyName === 'position') {
        // Só o quadril anda; os outros ossos ficam na distância que têm.
        if (track.values.every((v, i) => Math.abs(v - track.values[i % 3]!) < 1e-5)) continue;
        action.moves.push({ bone, curve });
        if (!this.shifted.some((e) => e.bone === bone)) this.shifted.push({ bone, position: bone.position.clone() });
        continue;
      }
      action.turns.push({ bone, curve });
      if (!this.animated.some((e) => e.bone === bone)) this.animated.push({ bone, rotation: bone.quaternion.clone() });
    }
    if (!action.turns.length) throw new Error(`WalkAnimator: o clipe "${clip.name}" não gira nenhum osso deste modelo`);
    this.actions.push(action);
    return action;
  }

  /** Volta à pose parada, com os pés onde o corpo está agora. Use depois de teletransportar. */
  reset(): void {
    this.root.updateWorldMatrix(true, false);
    this.weight = 0;
    this.spin = 0;
    this.moving = false;
    this.running = 0;
    this.chased.set(0, 0, 0);
    this.pull.set(0, 0, 0);
    this.pitch = this.roll = 0;
    for (const o of this.overlays) o.time = 0;
    for (const a of this.actions) a.weight = a.time = 0;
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

  /**
   * O chão andou e levou o corpo: uma balsa, um elevador. Chame antes de `update`, com quanto ele andou. Sem isto, quem vai parado em cima dela
   * pareceria andar no lugar, e os pés ficariam presos onde a balsa estava.
   */
  ride(dx: number, dz: number): void {
    if (!dx && !dz) return;
    this.lastPosition.x += dx;
    this.lastPosition.z += dz;
    for (const f of this.feet) { f.lock.x += dx; f.lock.z += dz; }
  }

  /** Chame uma vez por quadro, depois de mover o objeto raiz. `dt` em segundos. */
  update(dt: number): void {
    this.root.updateWorldMatrix(true, false);
    p.setFromMatrixPosition(this.root.matrixWorld);
    const travelled = Math.hypot(p.x - this.lastPosition.x, p.z - this.lastPosition.z);
    this.size = this.root.getWorldScale(q).y;
    if (!this.started || travelled > TELEPORT * Math.max(1, this.size)) { this.reset(); return; }
    if (dt <= 0) return;
    const yaw = this.yaw();
    for (const o of this.overlays) o.time = (o.time + dt) % o.duration;
    const speed = travelled / dt, turned = wrapAngle(yaw - this.lastYaw);
    this.spin += (turned / dt - this.spin) * Math.min(1, dt * 12);
    step.subVectors(p, this.lastPosition).divideScalar(dt);
    this.lastPosition.copy(p);
    this.lastYaw = yaw;

    if (this.sway > 0) this.chaseSpeed(yaw, step, dt);
    const ratio = speed / this.naturalSpeed;
    if (this.run) this.running = approach(this.running, smooth(Math.min(1, Math.max(0, (speed / this.naturalSpeed - 1.15) / (this.runSpeed / this.naturalSpeed * 0.85 - 1.15)))), dt * 6);
    const wasMoving = this.moving;
    this.moving = ratio > (wasMoving ? 0.06 : 0.12);
    if (this.moving && !wasMoving && this.weight < 0.05) this.phase = this.matchPhase();
    // Devagar, a passada encurta (peso) e também desacelera: os dois juntos dão a velocidade.
    this.weight = approach(this.weight, this.moving ? Math.min(1, Math.sqrt(ratio)) : 0, dt * 5);
    // Na curva os pés também precisam vencer o giro, então a cadência sobe.
    const path = travelled + Math.abs(turned) * TURN_RADIUS * this.size;
    const strides = [this.naturalSpeed * this.walk.getClip().duration, this.runSpeed * (this.run ?? this.walk).getClip().duration * this.stride] as const;
    const advance = this.weight > 0.02 ? path / Math.max(0.35, this.weight) / (strides[0] + (strides[1] - strides[0]) * this.running) : 0;
    const before = this.phase;
    // Andando de costas para onde olha, a mesma passada, ao contrário.
    const way = wrapAngle(this.drift), back = this.loose > 0.05 && Math.abs(way) > BACKWARD;
    this.phase = wrap(this.phase + (back ? -advance : advance));
    this.pose(this.idle.time + dt, this.weight);
    this.act();
    // Num golpe ou numa esquiva quem manda nos pés é o clipe; quando ele acaba, eles seguem de onde ficaram.
    const busy = Math.min(1, this.actions.reduce((sum, a) => sum + a.weight, 0));
    const share = busy * this.loose, twist = Math.min(MOST_TWIST, Math.max(-MOST_TWIST, back ? wrapAngle(way - Math.PI) : way)) * share;
    if (this.torso?.spine.parent && Math.abs(twist) > 1e-3) { rotateWorld(this.torso.spine.parent, spin.setFromAxisAngle(UP, twist)); rotateWorld(this.torso.spine, spin.setFromAxisAngle(UP, -twist)); }
    this.announce(back ? this.phase : before, advance, busy - share);
    if (busy < 1) this.turnTorso(speed, 1 - busy);
    if (busy > 0) this.freeFeet(yaw);
    else if (this.footLock) this.plantFeet(dt, advance, yaw);
  }

  /** Uma mola persegue a velocidade do corpo; o quanto ela ainda precisa acelerar é o quanto o tronco pende. Contínua, mesmo se a velocidade salta. */
  private chaseSpeed(yaw: number, velocity: Vector3, dt: number): void {
    for (let left = dt; left > 1e-6;) {
      const h = Math.min(left, 1 / 120);
      left -= h;
      this.pull.x += (SWAY_RATE * SWAY_RATE * (velocity.x - this.chased.x) - 2 * SWAY_DAMP * SWAY_RATE * this.pull.x) * h;
      this.pull.z += (SWAY_RATE * SWAY_RATE * (velocity.z - this.chased.z) - 2 * SWAY_DAMP * SWAY_RATE * this.pull.z) * h;
      this.chased.addScaledVector(this.pull, h);
    }
    const limit = (v: number) => MAX_SWAY * Math.tanh((v * SWAY_PER_PULL) / (MAX_SWAY * this.size)), c = Math.cos(yaw), n = Math.sin(yaw);
    this.pitch = limit(this.pull.x * n + this.pull.z * c) * this.sway;
    this.roll = limit(this.pull.x * c - this.pull.z * n) * this.sway;
  }

  /** Aplica as ações por cima da passada. */
  private act(): void {
    let any = false;
    for (const a of this.actions) if (a.weight > 0) {
      const k = Math.min(1, a.weight), t = Math.min(a.duration, Math.max(0, a.time));
      const low = k * (1 - this.loose);
      for (const { bone, curve } of a.turns) bone.quaternion.slerp(spin.fromArray(curve.evaluate(t)), this.legs.has(bone) ? low : k);
      for (const { bone, curve } of a.moves) bone.position.lerp(r.fromArray(curve.evaluate(t)), low);
      any = true;
    }
    if (any) this.root.updateMatrixWorld(true);
  }

  private freeFeet(yaw: number): void {
    for (const f of this.feet) {
      f.planted = true;
      f.lock.setFromMatrixPosition(f.bones.toe.matrixWorld);
      f.lockYaw = yaw;
      f.offset.set(0, 0, 0);
      f.yaw = 0;
    }
  }

  /** Chamado na hora em que um pé bate no chão andando, com o corpo solto de golpes: 0 é o primeiro pé, 1 o segundo. */
  onStep: ((foot: 0 | 1) => void) | null = null;
  /** Avisa das batidas entre a passada de antes, `from`, e a de agora. */
  private announce(from: number, advance: number, busy: number): void {
    this.feet.forEach((f, i) => {
      f.since += advance;
      // A hora da batida muda um pouco enquanto a caminhada vira corrida: sem a folga, o mesmo pé bateria duas vezes.
      if (!this.moving || advance <= 0 || f.since < 0.5 || wrap(this.contactOf(f).strike - from) > advance) return;
      f.since = 0;
      if (busy < 0.5) this.onStep?.(i as 0 | 1);
    });
  }
  /** Quando o pé está no chão, entre a caminhada e a corrida. */
  private contactOf(f: Foot): { contactStart: number; contactEnd: number; strike: number } {
    if (!f.runTiming || this.running <= 0) return f.timing;
    const mix = (a: number, b: number) => wrap(a + (wrap(b - a + 0.5) - 0.5) * this.running);
    return { contactStart: mix(f.timing.contactStart, f.runTiming.contactStart), contactEnd: mix(f.timing.contactEnd, f.runTiming.contactEnd), strike: mix(f.timing.strike, f.runTiming.strike) };
  }

  /** `share` é a parte do corpo que ainda é da passada, e não de um golpe. */
  private turnTorso(speed: number, share: number): void {
    if (!this.torso) return;
    const lean = (this.lean * this.running * this.weight + this.pitch) * share, roll = this.roll * share;
    if (Math.abs(roll) > 1e-3) {
      const ahead = q.set(0, 0, 1).transformDirection(this.root.matrixWorld);
      rotateWorld(this.torso.spine, spin.setFromAxisAngle(ahead, -roll));
      rotateWorld(this.torso.head, spin.setFromAxisAngle(ahead, roll * 0.6));
    }
    if (Math.abs(lean) > 1e-3) {
      const side = q.set(1, 0, 0).transformDirection(this.root.matrixWorld);
      rotateWorld(this.torso.spine, spin.setFromAxisAngle(side, lean));
      rotateWorld(this.torso.head, spin.setFromAxisAngle(side, -lean * 0.75));
    }
    if (Math.abs(this.spin) < 1e-3 && Math.abs(this.gaze) < 1e-3) return;
    const look = (Math.min(MAX_LOOK, Math.max(-MAX_LOOK, this.spin * LOOK_TIME)) + Math.min(MAX_GAZE, Math.max(-MAX_GAZE, this.gaze))) * share, bank = Math.min(MAX_BANK, Math.max(-MAX_BANK, this.spin * speed * BANK)) * share * (1 - this.sway);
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
    for (const { bone, position } of this.shifted) bone.position.copy(position);
    this.idle.time = idleTime % this.idle.getClip().duration;
    this.walk.time = this.phase * this.walk.getClip().duration;
    this.idle.setEffectiveWeight(1 - weight);
    this.walk.setEffectiveWeight(weight * (1 - this.running));
    if (this.run) {
      this.run.time = wrap(this.phase + this.runShift) * this.run.getClip().duration;
      this.run.setEffectiveWeight(weight * this.running);
    }
    this.mixer.update(0);
    for (const entry of this.animated) entry.rotation.copy(entry.bone.quaternion);
    for (const entry of this.shifted) entry.position.copy(entry.bone.position);
    for (const o of this.overlays) if (o.weight > 0) {
      for (const { bone, curve } of o.tracks) bone.quaternion.slerp(spin.fromArray(curve.evaluate(o.time)), Math.min(1, o.weight));
    }
    this.root.updateMatrixWorld(true);
  }

  /** Percorre o clipe e acha quando a ponta do pé está no chão e a que velocidade ela recua. */
  private measureContact(foot: Foot, gait: AnimationAction, points: Vector3[]): FootTiming {
    const N = SAMPLES, heels: number[] = [];
    this.root.updateWorldMatrix(true, false);
    for (let i = 0; i < N; i++) {
      this.phase = i / N;
      this.pose(0, 1);
      points.push(this.root.worldToLocal(new Vector3().setFromMatrixPosition(foot.bones.toe.matrixWorld)));
      heels.push(this.root.worldToLocal(new Vector3().setFromMatrixPosition(foot.bones.foot.matrixWorld)).y);
    }
    this.phase = 0;
    const floor = Math.min(...points.map((v) => v.y));
    if (gait === this.walk) this.sole = floor;
    const step = gait.getClip().duration / N;
    const speedAt = (i: number) => (points[i]!.z - points[(i + 1) % N]!.z) / step;
    const down = points.map((v, i) => v.y < floor + 0.02 && speedAt(i) > 0);
    let start = 0, length = 0;
    for (let i = 0; i < N; i++) {
      if (!down[i] || down[(i + N - 1) % N]) continue;
      let n = 0;
      while (n < N && down[(i + n) % N]) n++;
      if (n > length) { start = i; length = n; }
    }
    if (!length) throw new Error(`WalkAnimator: nenhum apoio de pé no clipe "${gait.getClip().name}"`);
    const speeds = Array.from({ length }, (_, k) => speedAt((start + k) % N)).sort((x, y) => x - y);
    // Da hora em que o pé está inteiro no chão, volta até a em que a primeira parte dele chegou lá.
    const low = Math.min(...heels), near = (i: number) => Math.min(heels[i]! - low, points[i]!.y - floor) < TOUCH;
    let strike = start;
    for (let i = 1; i < N / 4 && near((start + N - i) % N); i++) strike = (start + N - i) % N;
    return { strike: strike / N, contactStart: start / N, contactEnd: wrap((start + length) / N), speed: speeds[length >> 1]! };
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
    const { size } = this;
    for (const f of this.feet) {
      const timing = this.contactOf(f);
      p.setFromMatrixPosition(f.bones.toe.matrixWorld); // onde a animação quer a ponta do pé
      if (f.planted) {
        f.offset.set(f.lock.x - p.x, 0, f.lock.z - p.z);
        const twist = wrapAngle(f.lockYaw - yaw), distance = f.offset.length();
        f.yaw = Math.min(MAX_TWIST, Math.max(-MAX_TWIST, twist));
        f.offset.clampLength(0, MAX_OFFSET * size);
        f.lock.copy(p).add(f.offset);
        // Correndo, o pé entra e sai do chão depressa: a quina do `max` viraria um tranco no joelho.
        const under = this.root.localToWorld(q.set(0, this.sole, 0)).y - p.y, round = SOFT_FLOOR * size * this.running;
        f.offset.y = Math.max(0, (under + Math.hypot(under, round)) / 2);
        f.lockYaw = yaw + f.yaw;
        const hold = 1 - (1 - this.grip) * this.running;
        f.offset.x *= hold;
        f.offset.z *= hold;
        const other = f === this.feet[0] ? this.feet[1] : this.feet[0];
        const walkSwing = this.moving && !inArc(this.phase, timing.contactStart, timing.contactEnd);
        const adjust = !this.moving && other.planted && (distance > STEP_DISTANCE * size || Math.abs(twist) > STEP_ANGLE);
        if (walkSwing || adjust) this.release(f);
      } else {
        const { contactStart, contactEnd } = timing;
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
        f.offset.y = STEP_LIFT * size * (1 - this.weight) * Math.sin(Math.PI * f.swing);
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
    // Na corrida a perna já chega esticada no clipe; ali quem resolve é o alcance macio, e o calcanhar fica com o que sobra.
    after.lerp(before, this.running).normalize();
    rotateWorld(f.bones.foot, spin.setFromUnitVectors(before, after));
    ankle.copy(toe).addScaledVector(after, length);
  }

  /**
   * Perto da perna reta, um centímetro a mais no alvo vira muitos graus de joelho. Na corrida o alvo se aproxima desse limite
   * sem nunca chegar: o pé fica um pouco aquém e o joelho não estala.
   */
  private soften(f: Foot, ankle: Vector3): void {
    if (this.running <= 0) return;
    const hip = r.setFromMatrixPosition(f.bones.thigh.matrixWorld).clone(), shin = q.setFromMatrixPosition(f.bones.shin.matrixWorld).clone(), foot = r.setFromMatrixPosition(f.bones.foot.matrixWorld);
    const reach = hip.distanceTo(shin) + shin.distanceTo(foot), soft = reach * SOFT_REACH, from = reach - soft, far = ankle.distanceTo(hip);
    if (far <= from) return;
    const near = from + soft * (1 - Math.exp(-(far - from) / soft));
    ankle.sub(hip).multiplyScalar(1 + (near / far - 1) * this.running).add(hip);
  }

  private correct(f: Foot): void {
    const { thigh, shin, foot, toe } = f.bones;
    if (Math.abs(f.yaw) > 1e-4) rotateWorld(foot, spin.setFromAxisAngle(UP, f.yaw));
    // Girar o pé moveu a ponta: o tornozelo compensa para a ponta cair no lugar certo.
    q.setFromMatrixPosition(toe.matrixWorld);
    const side = new Vector3(1, 0, 0).transformDirection(this.root.matrixWorld);
    const target = new Vector3().setFromMatrixPosition(foot.matrixWorld).add(p).add(f.offset).sub(q);
    this.raiseHeel(f, target);
    this.soften(f, target);
    this.stretch = Math.max(this.stretch, solveTwoBone(thigh, shin, foot, target, side));
  }
}
