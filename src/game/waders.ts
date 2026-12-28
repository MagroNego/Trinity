/** Quem está dentro d'água: os anéis que solta ao andar, a corrente que bate nele e os respingos. E a altura do chão de quem desce. Só faz contas; quem desenha é a engine. */
import type { Wader } from '../engine/scene/ripples';
import type { Ground } from './place';

/** Metros entre um anel e o seguinte de quem anda, e segundos entre os de quem está parado. */
const STRIDE = 0.24, REST = 0.85, STEP = 0.62;

export interface Soaked { x: number; z: number; heading?: number }
interface Track { x: number; z: number; far: number; step: number; rest: number; seen: number; y: number }
export interface Stir {
  ring(x: number, z: number, force: number, vx: number, vz: number): void;
  /** `force` 1 é um passo; 2, uma investida que cai na água. */
  splash(x: number, z: number, force: number, who: Soaked): void;
}

export class Waders {
  private readonly tracks = new Map<Soaked, Track>();
  private turn = 0;
  /** Quem está na água agora, com a corrente vista por ele. */
  readonly wet: Wader[] = [];

  /** Altura do pé deste corpo: zero no plano, negativa em quem afunda ou desce. */
  height(who: Soaked): number { return (this.land?.rise?.(who.x, who.z) ?? 0) + (this.tracks.get(who)?.y ?? 0); }
  clear(): void { this.tracks.clear(); this.wet.length = 0; }
  /** O chão de agora. No morro a altura é a exata, sempre; o que se amacia é só entrar e sair da água, ou descer um degrau. */
  private land: Ground | undefined;

  /** `dry` diz quem não toca a água agora, porque está no ar, nascendo ou caído: a altura do chão dele vale do mesmo jeito. */
  update(dt: number, land: Ground | undefined, all: readonly Soaked[], out: Stir, dry: (who: Soaked) => boolean = () => false): void {
    this.turn++;
    this.wet.length = 0;
    this.land = land;
    if (!land?.floor) { this.clear(); return; }
    if (dt <= 0) return;
    for (const who of all) {
      const goal = land.floor(who.x, who.z) - (land.rise?.(who.x, who.z) ?? 0), inside = !dry(who) && !!land.wading?.(who.x, who.z);
      let t = this.tracks.get(who);
      if (!t) { if (goal === 0 && !inside) continue; this.tracks.set(who, (t = { x: who.x, z: who.z, far: 0, step: 0, rest: 0, seen: 0, y: goal })); }
      t.seen = this.turn;
      const dx = who.x - t.x, dz = who.z - t.z, gone = Math.hypot(dx, dz), vx = dx / dt, vz = dz / dt;
      t.x = who.x; t.z = who.z;
      // Entra e sai em rampa. Quem apareceu longe já aparece na altura certa.
      t.y = gone > 1.5 ? goal : t.y + (goal - t.y) * (1 - Math.exp(-dt * 13));
      if (!inside) { if (goal === 0 && Math.abs(t.y) < 0.004) this.tracks.delete(who); continue; }
      const f = land.flow?.(who.x, who.z) ?? { dx: 0, dz: 0 }, speed = Math.min(12, gone / dt);
      this.wet.push({ x: who.x, z: who.z, dx: f.dx - Math.max(-4, Math.min(4, vx)), dz: f.dz - Math.max(-4, Math.min(4, vz)) });
      if (speed > 0.25) {
        t.rest = 0;
        for (t.far += gone; t.far >= STRIDE; t.far -= STRIDE) out.ring(who.x, who.z, 0.62 + 0.1 * Math.min(6, speed), f.dx, f.dz);
        for (t.step += gone; t.step >= STEP; t.step -= STEP) out.splash(who.x, who.z, speed > 7 ? 2 : 1, who);
      } else if ((t.rest -= dt) <= 0) { t.rest = REST; out.ring(who.x, who.z, 0.5, f.dx, f.dz); }
    }
    for (const [who, t] of this.tracks) if (t.seen !== this.turn) this.tracks.delete(who);
  }
}
