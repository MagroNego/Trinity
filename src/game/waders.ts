/** Quem está dentro d'água: os anéis que solta ao andar, a corrente que bate nele e os respingos. Só faz contas; quem desenha é a engine. */
import type { Wader } from '../engine/scene/ripples';
import { Land } from '../world/land';

/** Até onde o corpo afunda no vau, em metros: a barra da capa molha, e o joelho não. */
export const SINK = 0.24;
/** Metros entre um anel e o seguinte de quem anda, e segundos entre os de quem está parado. */
const STRIDE = 0.24, REST = 0.85, STEP = 0.62;
/** O desenho da água corre a 80% da velocidade do leito: os anéis vão junto com ele. */
export const RUN = 0.8;

export interface Soaked { x: number; z: number; heading?: number }
interface Track { x: number; z: number; far: number; step: number; rest: number; seen: number; sink: number }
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

  /** Quanto este corpo está afundado, de 0 a `SINK`. */
  sink(who: Soaked): number { return this.tracks.get(who)?.sink ?? 0; }
  clear(): void { this.tracks.clear(); this.wet.length = 0; }

  update(dt: number, land: unknown, all: readonly Soaked[], out: Stir): void {
    this.turn++;
    this.wet.length = 0;
    if (!(land instanceof Land) || dt <= 0) { if (!(land instanceof Land)) this.clear(); return; }
    for (const who of all) {
      const deep = -land.shore(who.x, who.z), inside = deep > 0.02 && land.wading(who.x, who.z);
      let t = this.tracks.get(who);
      if (!t) { if (!inside) continue; this.tracks.set(who, (t = { x: who.x, z: who.z, far: 0, step: 0, rest: 0, seen: 0, sink: 0 })); }
      t.seen = this.turn;
      const dx = who.x - t.x, dz = who.z - t.z, gone = Math.hypot(dx, dz), vx = dx / dt, vz = dz / dt;
      t.x = who.x; t.z = who.z;
      // Entra e sai em rampa, seguindo a profundidade da margem.
      t.sink += ((inside ? SINK * Math.min(1, deep / 0.5) : 0) - t.sink) * (1 - Math.exp(-dt * 11));
      if (!inside) { if (t.sink < 0.004) this.tracks.delete(who); continue; }
      const s = land.streams.near(who.x, who.z), fx = s.dx * s.speed * RUN, fz = s.dz * s.speed * RUN, speed = Math.min(12, gone / dt);
      this.wet.push({ x: who.x, z: who.z, dx: fx - Math.max(-4, Math.min(4, vx)), dz: fz - Math.max(-4, Math.min(4, vz)) });
      if (speed > 0.25) {
        t.rest = 0;
        for (t.far += gone; t.far >= STRIDE; t.far -= STRIDE) out.ring(who.x, who.z, 0.62 + 0.1 * Math.min(6, speed), fx, fz);
        for (t.step += gone; t.step >= STEP; t.step -= STEP) out.splash(who.x, who.z, speed > 7 ? 2 : 1, who);
      } else if ((t.rest -= dt) <= 0) { t.rest = REST; out.ring(who.x, who.z, 0.5, fx, fz); }
    }
    for (const [who, t] of this.tracks) if (t.seen !== this.turn) this.tracks.delete(who);
  }
}
