/**
 * A água sente quem passa. `drop` solta um anel, que abre, perde força e é levado pela corrente; uma fila deles vira o rastro de quem anda.
 * `bodies` diz quem está parado ou andando dentro dela: a corrente bate, faz espuma do lado de onde vem e abre em V do outro.
 */
import { Vector4 } from 'three';

export const MAX_RIPPLES = 24, MAX_BODIES = 6;
/** Segundos que um anel dura. */
export const RIPPLE_LIFE = 2.1;
/** Quem está na água: onde, e a velocidade da água em relação a ele, em metros por segundo. */
export interface Wader { x: number; z: number; dx: number; dz: number }
interface Ripple { x: number; z: number; vx: number; vz: number; born: number; force: number }

export class Ripples {
  private readonly rings: Ripple[] = [];
  /** @internal */
  readonly uniforms = {
    uRipples: { value: Array.from({ length: MAX_RIPPLES }, () => new Vector4()) }, uRippleCount: { value: 0 },
    uBodies: { value: Array.from({ length: MAX_BODIES }, () => new Vector4()) }, uBodyCount: { value: 0 },
  };
  get count(): number { return this.uniforms.uRippleCount.value; }

  /** `time` é o `weather.time` do momento; `vx` e `vz`, a velocidade da água ali. Cheio, o mais velho dá lugar. */
  drop(time: number, x: number, z: number, force = 1, vx = 0, vz = 0): void {
    if (this.rings.length === MAX_RIPPLES) this.rings.shift();
    this.rings.push({ x, z, vx, vz, born: time, force });
  }
  bodies(all: readonly Wader[]): void {
    const { uBodies, uBodyCount } = this.uniforms;
    uBodyCount.value = Math.min(MAX_BODIES, all.length);
    for (let i = 0; i < uBodyCount.value; i++) { const b = all[i]!; uBodies.value[i]!.set(b.x, b.z, b.dx, b.dz); }
  }
  clear(): void { this.rings.length = 0; this.uniforms.uRippleCount.value = this.uniforms.uBodyCount.value = 0; }

  /** @internal Só depende da hora: a mesma hora dá a mesma água. */
  update(time: number): void {
    for (let i = this.rings.length - 1; i >= 0; i--) { const age = time - this.rings[i]!.born; if (age > RIPPLE_LIFE || age < 0) this.rings.splice(i, 1); }
    const { uRipples, uRippleCount } = this.uniforms;
    uRippleCount.value = this.rings.length;
    this.rings.forEach((r, i) => { const age = time - r.born; uRipples.value[i]!.set(r.x + r.vx * age, r.z + r.vz * age, age, r.force); });
  }
}
