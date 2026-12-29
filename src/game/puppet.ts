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
  /** Quanto cada golpe já tomou do corpo, antes de suavizar. */
  private readonly shares = new Map<BodyAction, number>();
  private readonly carried: PoseOverlay | null;
  /** Quanto da pose de carregar a arma vale: sem arma na mão, zero. */
  bearing = 1;
  private now: BodyAction | null = null;
  /** Quem entra e sai devagar, e em quantos segundos: sentar não é um golpe. */
  private readonly slow = new Map<BodyAction, number>();

  /** `animator` pronto, se quem criou o corpo já tem um. `from` é o osso de onde a pose de guarda manda: o ombro, ou o tronco inteiro de quem luta com as duas mãos. */
  constructor(model: Model, readonly root: Object3D, clips: readonly AnimationClip[], carry: AnimationClip | null, own?: { animator: WalkAnimator; carry: PoseOverlay }, from = 'DEF-shoulderR') {
    this.animator = own?.animator ?? new WalkAnimator(root, { idle: clipOf(model, 'Idle_Loop'), walk: clipOf(model, 'Walk_Loop'), run: clipOf(model, 'Jog_Fwd_Loop'), legs: HUMANOID_LEGS, torso: HUMANOID_TORSO });
    this.carried = own?.carry ?? (carry ? this.animator.addOverlay(carry, from) : null);
    for (const c of clips) { const a = this.animator.addAction(c); this.actions.set(c, a); this.shares.set(a, 0); }
  }

  /** O golpe deste quadro e em que segundo ele está; `null` solta o corpo. */
  show(clip: AnimationClip | null, time = 0, ease = 0): void {
    this.now = clip ? this.actions.get(clip)! : null;
    if (this.now && ease) this.slow.set(this.now, ease);
    if (this.now) this.now.time = Math.min(time, this.now.duration);
  }

  /** Mistura as poses. Quem chama move o corpo antes e atualiza `animator` depois. */
  blend(dt: number): void {
    let busy = 0;
    for (const [a, was] of this.shares) {
      const share = a === this.now ? Math.min(1, was + dt / (this.slow.get(a) ?? TAKE)) : Math.max(0, was - dt / Math.min(0.35, this.slow.get(a) ?? LEAVE));
      this.shares.set(a, share);
      // Entra e sai sem canto: a pose não arranca nem para de uma vez.
      a.weight = share * share * (3 - 2 * share);
      busy = Math.max(busy, a.weight);
    }
    if (this.carried) this.carried.weight = (1 - busy) * this.bearing;
  }

  reset(): void { this.now = null; for (const a of this.shares.keys()) this.shares.set(a, 0); this.animator.reset(); if (this.carried) this.carried.weight = this.bearing; }
}
