/** Um corpo animado que obedece às regras: anda conforme se desloca e mostra um golpe por vez, no tempo que o jogo mandar. */
import type { AnimationClip, Object3D } from 'three';
import { type BodyAction, type PoseOverlay, WalkAnimator } from '../engine';
import { HUMANOID_LEGS, HUMANOID_TORSO } from '../models/humanoid';
import { clipOf, type Model } from '../models/cast';

/** Quanto um golpe leva para tomar o corpo, e para largar. */
const TAKE = 0.055, LEAVE = 0.16;

export class Puppet {
  readonly animator: WalkAnimator;
  private readonly actions = new Map<AnimationClip, BodyAction>();
  private readonly carried: PoseOverlay | null;
  private now: BodyAction | null = null;

  /** `animator` pronto, se quem criou o corpo já tem um. */
  constructor(model: Model, readonly root: Object3D, clips: readonly AnimationClip[], carry: AnimationClip | null, own?: { animator: WalkAnimator; carry: PoseOverlay }) {
    this.animator = own?.animator ?? new WalkAnimator(root, { idle: clipOf(model, 'Idle_Loop'), walk: clipOf(model, 'Walk_Loop'), run: clipOf(model, 'Jog_Fwd_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO });
    this.carried = own?.carry ?? (carry ? this.animator.addOverlay(carry, 'DEF-shoulderR') : null);
    for (const c of clips) this.actions.set(c, this.animator.addAction(c));
  }

  /** O golpe deste quadro e em que segundo ele está; `null` solta o corpo. */
  show(clip: AnimationClip | null, time = 0): void {
    this.now = clip ? this.actions.get(clip)! : null;
    if (this.now) this.now.time = Math.min(time, this.now.duration);
  }

  /** Mistura as poses. Quem chama move o corpo antes e atualiza `animator` depois. */
  blend(dt: number): void {
    let busy = 0;
    for (const a of this.actions.values()) {
      a.weight = a === this.now ? Math.min(1, a.weight + dt / TAKE) : Math.max(0, a.weight - dt / LEAVE);
      busy = Math.max(busy, a.weight);
    }
    if (this.carried) this.carried.weight = 1 - busy;
  }

  reset(): void { this.now = null; this.animator.reset(); if (this.carried) this.carried.weight = 1; }
}
