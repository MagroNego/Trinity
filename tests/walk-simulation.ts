/** Roda o percurso do demo com o modelo de verdade, sem GPU, e mede o que os pés fazem. */
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { routeAt, type RouteStep, Walker } from '../src/demo/walker';
import { WalkAnimator } from '../src/engine/animation/walk-animator';
import { HUMANOID_LEGS, HUMANOID_TORSO } from '../src/models/humanoid';

export async function loadHumanoid(): Promise<WalkAnimator> { return (await loadModel()).animator; }

/** O animador e a busca de clipes, para testar poses por cima da caminhada. */
export async function loadModel() {
  const b = readFileSync(new URL('../assets/models/humanoide.glb', import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
  const clip = (name: string) => gltf.animations.find((a) => a.name === name)!;
  return { clip, animator: new WalkAnimator(gltf.scene, { idle: clip('Idle_Loop'), walk: clip('Walk_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO }) };
}

export interface FrameSample { t: number; speed: number; toes: Vector3[]; ankles: Vector3[]; hips: Vector3[]; knees: Vector3[]; planted: boolean[]; weight: number; left: Vector3 }

export function simulate(animator: WalkAnimator, seconds: number, at: (t: number) => RouteStep = routeAt, fps = 60): FrameSample[] {
  const walker = new Walker(animator.naturalSpeed), { root } = animator;
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  animator.reset();
  const out: FrameSample[] = [];
  for (let f = 0; f < seconds * fps; f++) {
    const step = at(f / fps);
    walker.update(1 / fps, step.want, step.walk);
    root.position.set(walker.x, 0, walker.z);
    root.rotation.y = walker.heading;
    animator.update(1 / fps);
    root.updateMatrixWorld(true);
    const at_ = (k: 'toe' | 'foot' | 'thigh' | 'shin') => animator.feet.map((x) => new Vector3().setFromMatrixPosition(x.bones[k].matrixWorld));
    out.push({ t: f / fps, speed: walker.speed, toes: at_('toe'), ankles: at_('foot'), hips: at_('thigh'), knees: at_('shin'), planted: animator.feet.map((x) => x.planted), weight: animator.weight, left: new Vector3(1, 0, 0).transformDirection(root.matrixWorld) });
  }
  return out;
}

/** Escorregão, em cm por segundo, enquanto a ponta do pé está no chão nos dois quadros. */
export function slide(samples: FrameSample[], floor: number, fps = 60) {
  const speeds: number[] = [];
  for (let i = 1; i < samples.length; i++) for (const k of [0, 1]) {
    const a = samples[i - 1]!.toes[k]!, b = samples[i]!.toes[k]!;
    if (a.y > floor + 0.008 || b.y > floor + 0.008) continue;
    speeds.push(Math.hypot(b.x - a.x, b.z - a.z) * fps * 100);
  }
  speeds.sort((x, y) => x - y);
  return { mean: speeds.reduce((s, v) => s + v, 0) / speeds.length, p95: speeds[Math.floor(speeds.length * 0.95)]!, max: speeds[speeds.length - 1]!, n: speeds.length };
}
