/**
 * A Cisterna Afogada: a família enterrou um riacho para a colheita nunca ter sede. A água tem duas alturas, e cada uma abre um caminho e fecha
 * outro: cheia, a balsa vira ponte e o tanque não deixa passar; vazia, desce-se ao fundo e a balsa encalha.
 */
import { Burrow, type BurrowDef } from './burrow';
import type { Point } from './land';

/** O fundo do tanque, a água baixa e a água alta, em metros; o passeio é zero. */
export const PIT = -1, LOW = -0.78, HIGH = -0.13;
/** Segundos que a água leva de uma altura à outra. */
const FLOW = 3.4;
type Rect = readonly [i: number, j: number, wide: number, deep: number];
const within = (i: number, j: number, [a, b, w, d]: Rect) => i >= a && i < a + w && j >= b && j < b + d;

export const CISTERN = {
  door: [33.2, 28], start: [31.8, 28], chest: [26, 2.2], wheels: [[-4.2, 28.6], [6, 3.4]], gate: [26, 21, 3, 1], gateInside: [27.5, 19.9], gateOutside: [27.5, 23.4],
  tank: [4, 14, 15, 15], canal: [18, 0, 4, 8], raft: [18, 3, 4, 2],
  /** As rampas: onde ficam, por que eixo descem e se é no começo ou no fim dele que tocam o passeio. */
  ramps: [{ at: [15, 21, 4, 3], axis: 'i', top: 'fim' }, { at: [9, 14, 3, 4], axis: 'j', top: 'começo' }],
  pillars: [[6.8, 18.6], [6.8, 24.6], [12.9, 20.4], [12.9, 26.2], [16.8, 17]],
  /** Quais lampiões são de fogo: os da entrada, das rodas e da arca. Os outros são frios. */
  warm: [0, 4, 6, 9],
  lamps: [[31.6, 24.8], [20.6, 15.2], [20.6, 24.9], [8, 30.6], [-5.2, 26.7], [14, 30.6], [5, 0.9], [16.6, 9.6], [28.8, 6.6], [23, 0.8], [27.5, 15]],
} as const satisfies Record<string, unknown> & { ramps: readonly { at: Rect; axis: 'i' | 'j'; top: 'começo' | 'fim' }[] };

const def: BurrowDef = {
  id: 'cisterna', origin: { x: 1600, z: -900 },
  rects: [[26, 24, 8, 8], [22, 26, 4, 3], [4, 14, 18, 18], [2, 29, 2, 3], [-6, 26, 8, 7], [9, 11, 3, 3], [4, 0, 14, 11], CISTERN.canal, [22, 0, 8, 8], [26, 8, 3, 16]],
  posts: [...CISTERN.pillars.map(([i, j]) => [i, j, 0.62] as const), [CISTERN.wheels[0][0], CISTERN.wheels[0][1] - 1.1, 0.7], [CISTERN.wheels[1][0], CISTERN.wheels[1][1] - 1.1, 0.7], [CISTERN.chest[0], CISTERN.chest[1] - 0.8, 0.6]],
  camps: [
    { id: 'cis-passeio', at: [20.4, 18.4], wake: 7.5, foes: [['guerreiro', 0, -1.6], ['lanceiro', 0, 1]] },
    { id: 'cis-roda', at: [-2, 30], wake: 6.5, foes: [['bruto', -1.4, 0.6], ['guerreiro', 1, -1.6], ['guerreiro', 1.4, 1.2]] },
    { id: 'cis-fundo', at: [10.4, 22.6], wake: 6.4, foes: [['guerreiro', -1.6, 0], ['guerreiro', 0.8, 1.8], ['lanceiro', -0.4, 3.4], ['guerreiro', 1.6, -1]] },
    { id: 'cis-sala', at: [11, 5], wake: 6.6, foes: [['bruto', 0, 0], ['lanceiro', 3.4, 1.6], ['lanceiro', -3.4, 2], ['guerreiro', 1.6, -2.4]] },
  ],
};

export class Cistern extends Burrow {
  /** Para onde a água vai: 1 é cheia, 0 é vazia. */
  want = 1;
  /** Onde ela está agora. */
  level = 1;
  /** O portão da volta só abre por dentro. */
  gate = false;

  /** O que há nesta célula, além de chão. */
  private wetAt(i: number, j: number): 'tanque' | 'balsa' | 'canal' | null { return within(i, j, CISTERN.tank) ? 'tanque' : within(i, j, CISTERN.raft) ? 'balsa' : within(i, j, CISTERN.canal) ? 'canal' : null; }
  get empty(): boolean { return this.level < 0.06; }
  get full(): boolean { return this.level > 0.97; }
  override open(i: number, j: number): boolean {
    if (!this.has(i, j)) return false;
    const wet = this.wetAt(i, j);
    if (wet) return wet === 'tanque' ? this.empty : wet === 'balsa' && this.full;
    return this.gate || !within(i, j, CISTERN.gate);
  }
  /** Gira uma roda. */
  turn(): void { this.want = this.want > 0.5 ? 0 : 1; }
  /** Volta ao que era quando ninguém tinha mexido em nada. */
  reset(gate: boolean): void { this.want = this.level = 1; this.gate = gate; }
  update(dt: number): boolean {
    if (this.level === this.want) return false;
    this.level += Math.sign(this.want - this.level) * Math.min(Math.abs(this.want - this.level), dt / FLOW);
    return true;
  }
  /** Altura da água agora. Freia nas duas pontas. */
  get surface(): number { const k = this.level * this.level * (3 - 2 * this.level); return LOW + (HIGH - LOW) * k; }

  private grid({ x, z }: Point): readonly [number, number] { return [x - this.def.origin.x, z - this.def.origin.z]; }
  /** Altura do chão num ponto da grade, com as rampas. */
  depth(i: number, j: number): number {
    for (const { at, axis, top } of CISTERN.ramps) if (within(i, j, at)) { const k = axis === 'i' ? (i - at[0]) / at[2] : (j - at[1]) / at[3]; return PIT * (top === 'fim' ? 1 - k : k); }
    const wet = this.wetAt(Math.floor(i), Math.floor(j));
    return wet === 'balsa' ? (this.full ? 0 : PIT) : wet ? PIT : 0;
  }
  override floor(x: number, z: number): number { const [i, j] = this.grid({ x, z }); return this.depth(i, j); }
  /** Negativo onde há água por cima do chão. */
  shore(x: number, z: number): number { const [i, j] = this.grid({ x, z }); return this.wetAt(Math.floor(i), Math.floor(j)) && !within(Math.floor(i), Math.floor(j), CISTERN.raft) ? this.depth(i, j) - this.surface : 1; }
  wading(x: number, z: number): boolean { return this.shore(x, z) < 0; }
  /** Enchendo ou vazando, a água corre para o ralo; parada, quase não anda. */
  flow(): { dx: number; dz: number } { const k = this.level === this.want ? 0.12 : 0.7; return { dx: -0.8 * k, dz: -0.6 * k }; }
}
export const cisterna = new Cistern(def);
// Os afogados só acordam com o tanque vazio.
for (const c of cisterna.camps) if (c.id === 'cis-fundo') c.ready = () => cisterna.empty;
