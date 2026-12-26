/**
 * O Pomar Suspenso: a última da família morreu segurando o outono, e a força dela puxou o chão para cima. Pedaços do pomar ficaram no ar, cada um na
 * sua altura. Andando, ninguém cai: a beira segura. Investindo para o vazio, cai de verdade e volta à última terra firme.
 */
import type { Camp, Point } from './land';

const HALF = Math.SQRT1_2;
/** Medidas da tela: `u` para a direita, `v` para quem olha, em metros; `y` é a altura. */
export interface IsleDef { readonly id: string; readonly at: readonly [u: number, v: number]; readonly r: number; readonly y: number }
export interface SpanDef { readonly from: readonly [u: number, v: number]; readonly to: readonly [u: number, v: number]; readonly y0: number; readonly y1: number; readonly gap: number }
/** Uma pedra que vai e volta entre dois pontos, e espera um pouco em cada um. */
export interface DriftDef { readonly from: readonly [u: number, v: number]; readonly to: readonly [u: number, v: number]; readonly y: number; readonly r: number; readonly period: number; readonly late: number }

export const ORCHARD = {
  origin: { x: 1600, z: -1100 },
  door: [0, 3], start: [0, 1.4], chest: [27.8, -20.6], lookout: [-9.6, -45.6], rope: [-14.8, -41.6],
  isles: [
    { id: 'chegada', at: [0, 0], r: 4.4, y: 0 }, { id: 'poda', at: [9.6, -10.6], r: 5.2, y: 0.5 }, { id: 'cerca', at: [0.4, -20.6], r: 4, y: 1 },
    { id: 'colheita', at: [-15.4, -26], r: 6.2, y: 1.4 }, { id: 'degrau', at: [16.4, -15.6], r: 1.7, y: 0.9 }, { id: 'sobra', at: [27, -19.8], r: 3.2, y: 1.3 }, { id: 'mirante', at: [-10, -42], r: 7, y: 2.2 },
  ],
  spans: [
    { from: [3, -2.6], to: [6.4, -7], y0: 0, y1: 0.5, gap: 0 }, { from: [6, -14], to: [3, -17.6], y0: 0.5, y1: 1, gap: 1.8 },
    { from: [-13.2, -31.4], to: [-11.4, -36], y0: 1.4, y1: 2.2, gap: 0 },
  ],
  drifts: [{ from: [-4.7, -21.4], to: [-8.2, -23.3], y: 1.15, r: 1.35, period: 7, late: 0 }, { from: [19.5, -16.8], to: [22.5, -18], y: 1.1, r: 1.15, period: 5.4, late: 2 }],
  trees: [[-2.6, -1.4, 1], [2.9, 0.6, 0.8], [12.4, -12.6, 1.1], [13.4, -8.4, 0.8], [-1.6, -21.8, 0.9], [-19, -27.6, 1.15], [-17.4, -22.4, 0.95], [-12, -28.6, 0.9], [25.2, -21.6, 0.8], [-14.4, -44.6, 1.1], [-5.4, -44.4, 1.2], [-12.6, -46.4, 0.9]],
  camps: [
    { id: 'pom-poda', at: [9.8, -10.8], wake: 5.4, foes: [['guerreiro', -1.6, -1], ['lanceiro', 1.6, -0.6], ['guerreiro', 0.4, 1.6]] },
    { id: 'pom-colheita', at: [-15.4, -26], wake: 6.4, foes: [['bruto', -1, 0], ['guerreiro', 2, 1], ['lanceiro', 0.6, -2.4], ['guerreiro', -2.6, 1.8]] },
    { id: 'pom-mirante', at: [-9.6, -41], wake: 6.6, foes: [['bruto', -2, -0.6], ['bruto', 2.2, 0.4], ['lanceiro', 0, -2.8], ['lanceiro', 0.4, 2.8]] },
  ],
} as const;

/** Quanto da beira ainda segura quem ia cair, em metros, e a margem em que não se pisa. */
const LEDGE = 0.6, RIM = 0.16;
/** Raio de uma ilha numa direção: a beira é mordida, e não um círculo. */
export const edgeOf = (isle: { readonly r: number; readonly at: readonly [number, number] }, a: number): number => isle.r * (1 + 0.05 * Math.sin(a * 3 + isle.at[0]) + 0.035 * Math.sin(a * 5 + isle.at[1]) + 0.02 * Math.sin(a * 9));

interface Near { away: number; u: number; v: number; y: number; drift: number }
export class Isles {
  readonly id = 'pomar';
  readonly camps: readonly Camp[];
  readonly spans: readonly { readonly from: readonly [number, number]; readonly to: readonly [number, number]; readonly y0: number; readonly y1: number }[];
  /** Onde cada pedra está, e quanto andou no último passo. */
  readonly drifts = (ORCHARD.drifts as readonly DriftDef[]).map((d) => ({ ...d, u: d.from[0], v: d.from[1], du: 0, dv: 0 }));
  private time = 0;
  constructor() {
    this.camps = ORCHARD.camps.map((c) => ({ id: c.id, ...this.at(c.at[0], c.at[1]), wake: c.wake, foes: c.foes }));
    // Uma ponte partida são duas pontas.
    this.spans = (ORCHARD.spans as readonly SpanDef[]).flatMap((s): Isles['spans'][number][] => {
      if (!s.gap) return [s];
      const l = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]), cut = (k: number) => [s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k] as const, a = 0.5 - s.gap / 2 / l, b = 0.5 + s.gap / 2 / l, rise = (k: number) => s.y0 + (s.y1 - s.y0) * k;
      return [{ from: s.from, to: cut(a), y0: s.y0, y1: rise(a) }, { from: cut(b), to: s.to, y0: rise(b), y1: s.y1 }];
    });
  }
  at(u: number, v: number): Point { return { x: ORCHARD.origin.x + (u + v) * HALF, z: ORCHARD.origin.z + (v - u) * HALF }; }
  from({ x, z }: Point): { u: number; v: number } { const dx = x - ORCHARD.origin.x, dz = z - ORCHARD.origin.z; return { u: (dx - dz) * HALF, v: (dx + dz) * HALF }; }

  /** O tempo das pedras. São as regras que o andam: sem tela, elas também se mexem. */
  tick(dt: number): void {
    this.time += dt;
    for (const d of this.drifts) {
      // Um quarto do ciclo parada em cada ponta.
      const c = ((this.time + d.late) / d.period) % 1, way = c < 0.25 ? 0 : c < 0.5 ? (c - 0.25) * 4 : c < 0.75 ? 1 : 1 - (c - 0.75) * 4, k = way * way * (3 - 2 * way), u = d.from[0] + (d.to[0] - d.from[0]) * k, v = d.from[1] + (d.to[1] - d.from[1]) * k;
      d.du = u - d.u; d.dv = v - d.v; d.u = u; d.v = v;
    }
  }
  /** Quem está em cima de uma pedra vai com ela. */
  carry(x: number, z: number): Point {
    const n = this.nearest(this.from({ x, z })), d = this.drifts[n.drift];
    return d && n.away <= 0 ? { x: (d.du + d.dv) * HALF, z: (d.dv - d.du) * HALF } : { x: 0, z: 0 };
  }
  /** O chão mais perto. `away` é negativo em cima dele. */
  private nearest({ u, v }: { u: number; v: number }): Near {
    let best: Near = { away: Infinity, u, v, y: 0, drift: -1 };
    const disc = (cu: number, cv: number, r: number, y: number, drift: number) => { const d = Math.hypot(u - cu, v - cv), away = d - (r - RIM); if (away < best.away) { const k = d > 1e-6 ? (r - RIM) / d : 0; best = { away, u: cu + (u - cu) * k, v: cv + (v - cv) * k, y, drift }; } };
    this.drifts.forEach((d, i) => disc(d.u, d.v, d.r, d.y, i));
    for (const i of ORCHARD.isles) disc(i.at[0], i.at[1], edgeOf(i, Math.atan2(v - i.at[1], u - i.at[0])), i.y, -1);
    for (const s of this.spans) {
      const du = s.to[0] - s.from[0], dv = s.to[1] - s.from[1], l2 = du * du + dv * dv, t = Math.min(1, Math.max(0, ((u - s.from[0]) * du + (v - s.from[1]) * dv) / l2)), pu = s.from[0] + du * t, pv = s.from[1] + dv * t, d = Math.hypot(u - pu, v - pv), half = SPAN - RIM, away = d - half;
      if (away < best.away) { const k = d > 1e-6 ? half / d : 0; best = { away, u: pu + (u - pu) * k, v: pv + (v - pv) * k, y: s.y0 + (s.y1 - s.y0) * t, drift: -1 }; }
    }
    return best;
  }
  /** Aqui não há chão? */
  hollow(x: number, z: number): boolean { return this.nearest(this.from({ x, z })).away > 1e-3; }
  /** Terra que não anda: é para ela que se volta depois de cair. */
  firm(x: number, z: number): boolean { const n = this.nearest(this.from({ x, z })); return n.away <= -0.2 && n.drift < 0; }
  floor(x: number, z: number): number { return this.nearest(this.from({ x, z })).y; }

  stand(to: Point, r: number, leap = false): Point {
    let p = this.from(to);
    const hold = () => { const n = this.nearest(p); if (n.away > 0 && !leap && n.away < LEDGE) p = { u: n.u, v: n.v }; };
    hold();
    for (const [tu, tv, size] of ORCHARD.trees) { const need = 0.24 * size + r, d = Math.hypot(p.u - tu, p.v - tv); if (d < need && d > 1e-4) p = { u: tu + ((p.u - tu) / d) * need, v: tv + ((p.v - tv) / d) * need }; }
    hold();
    return this.at(p.u, p.v);
  }
}
/** Meia-largura de uma ponte. */
export const SPAN = 0.95;
export const pomar = new Isles();
