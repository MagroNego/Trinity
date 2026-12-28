/**
 * O Pomar Suspenso: a última da família morreu segurando o outono, e a força dela puxou o chão para cima. Pedaços do pomar ficaram no ar, cada um na
 * sua altura. Andando, ninguém cai: a beira segura. Investindo para o vazio, cai de verdade e volta à última terra firme.
 */
import type { Camp, Point, Round } from './land';

const HALF = Math.SQRT1_2;
/** Medidas da tela: `u` para a direita, `v` para quem olha, em metros; `y` é a altura. */
export interface IsleDef { readonly id: string; readonly at: readonly [u: number, v: number]; readonly r: number; readonly y: number }
export interface SpanDef { readonly from: readonly [u: number, v: number]; readonly to: readonly [u: number, v: number]; readonly y0: number; readonly y1: number; readonly gap: number; /** Uma ponte de raiz, enrolada num nó: só se estende quando o nó se parte. */ readonly knot?: string }
/** Uma pedra que vai e volta entre dois pontos, e espera um pouco em cada um. */
export interface DriftDef { readonly from: readonly [u: number, v: number]; readonly to: readonly [u: number, v: number]; readonly y: number; readonly r: number; readonly period: number; readonly late: number; /** Só anda com alguém em cima, e volta para buscar quem ficou do outro lado. */ readonly waits?: true }

export const ORCHARD = {
  origin: { x: 1600, z: -1100 },
  door: [0, 3], start: [0, 1.4], chest: [27.8, -20.6], lookout: [-9.6, -45.6], rope: [-14.8, -41.6],
  isles: [
    { id: 'chegada', at: [0, 0], r: 4.4, y: 0 }, { id: 'poda', at: [9.6, -10.6], r: 5.2, y: 0.5 }, { id: 'cerca', at: [0.4, -20.6], r: 4, y: 1 },
    { id: 'colheita', at: [-15.4, -26], r: 6.2, y: 1.4 }, { id: 'degrau', at: [16.4, -15.6], r: 1.7, y: 0.9 }, { id: 'sobra', at: [27, -19.8], r: 3.2, y: 1.3 }, { id: 'mirante', at: [-10, -42], r: 7, y: 2.2 },
    // Os terraços: onde os gigantes moram. No alto, a copa.
    { id: 'patamar', at: [5, -49], r: 4.2, y: 3.4 }, { id: 'terraco-1', at: [15.5, -57], r: 7.6, y: 4.4 }, { id: 'terraco-2', at: [1, -66], r: 8.2, y: 5.4 }, { id: 'terraco-3', at: [17, -76], r: 7.6, y: 6.4 }, { id: 'soleira', at: [-6, -83.4], r: 4.4, y: 7.2 },
    { id: 'altar', at: [-6, -112.6], r: 3.8, y: 8.2 }, { id: 'ninho', at: [-14.6, -69.6], r: 3.4, y: 5 }, { id: 'ermida', at: [34, -63], r: 3.6, y: 4.8 },
  ],
  spans: [
    { from: [3, -2.6], to: [6.4, -7], y0: 0, y1: 0.5, gap: 0 }, { from: [6, -14], to: [3, -17.6], y0: 0.5, y1: 1, gap: 1.8 },
    { from: [-13.2, -31.4], to: [-11.4, -36], y0: 1.4, y1: 2.2, gap: 0 },
    { from: [-3.9, -44.6], to: [1.7, -47.4], y0: 2.2, y1: 3.4, gap: 0 }, { from: [7.9, -51.2], to: [10, -52.8], y0: 3.4, y1: 4.4, gap: 0 }, { from: [9.6, -60.6], to: [7.4, -62], y0: 4.4, y1: 5.4, gap: 0 }, { from: [7.4, -70], to: [11.2, -72.4], y0: 5.4, y1: 6.4, gap: 0 },
    { from: [-6, -87.2], to: [-6, -90.2], y0: 7.2, y1: 7.8, gap: 0 }, { from: [-6, -107], to: [-6, -109.6], y0: 7.8, y1: 8.2, gap: 0 }, { from: [-6.4, -67.4], to: [-11.6, -69], y0: 5.4, y1: 5, gap: 0, knot: 'pom-raiz' },
  ],
  drifts: [{ from: [-4.56, -21.36], to: [-8.68, -23.49], y: 1.15, r: 1.35, period: 7, late: 0 }, { from: [18.93, -16.61], to: [23.18, -18.42], y: 1.1, r: 1.15, period: 5.4, late: 2 }, { from: [8.42, -78.69], to: [-0.5, -81.7], y: 6.8, r: 1.6, period: 9, late: 0 }, { from: [23.92, -58.58], to: [29.57, -61.5], y: 4.5, r: 1.35, period: 7, late: 0, waits: true }],
  trees: [[-2.6, -1.4, 1], [2.9, 0.6, 0.8], [12.4, -12.6, 1.1], [13.4, -8.4, 0.8], [-1.6, -21.8, 0.9], [-19, -27.6, 1.15], [-17.4, -22.4, 0.95], [-12, -28.6, 0.9], [25.2, -21.6, 0.8], [-14.4, -44.6, 1.1], [-5.4, -44.4, 1.2], [-12.6, -46.4, 0.9],
    [3, -51.2, 0.9], [19.6, -60.6, 1.2], [11.6, -60, 0.9], [20.6, -53.6, 0.8], [-3.4, -70.4, 1.25], [5.6, -70.8, 0.9], [-4.4, -61.6, 0.85], [21.4, -79.6, 1.2], [13, -80.4, 0.9], [22.4, -73.4, 0.85], [-9, -84.6, 0.9], [-3, -84.8, 0.8], [-8.2, -114, 1], [-16.2, -71.2, 1], [35.8, -64.6, 0.9]],
  /** Onde se bate para o nó de raiz ceder, e o que há em cada arca de cima. */
  knots: { 'pom-raiz': [-6, -67.3] },
  chests: { 'pom-raiz': [-14.6, -70.6], 'pom-pedra': [34.2, -64.2], 'pom-altar': [-6, -114] },
  /** Cestos de colheita, do tamanho de quem os carregava: lugar e raio. */
  baskets: [[11.4, -55.4, 0.95], [-3.6, -63.2, 1.05], [21.6, -70.6, 1.1], [12.4, -73, 0.8], [7.2, -48, 0.75]],
  /** A corda de quem já venceu lá em cima. */
  high: [-4, -112],
  /** A copa: dezenove lajes de seis lados, soltas no ar. `gap` é de meio a meio. */
  crown: { at: [-6, -99], y: 7.8, gap: 4.4 },
  camps: [
    { id: 'pom-poda', at: [9.8, -10.8], wake: 5.4, foes: [['guerreiro', -1.6, -1], ['lanceiro', 1.6, -0.6], ['guerreiro', 0.4, 1.6]] },
    { id: 'pom-colheita', at: [-15.4, -26], wake: 6.4, foes: [['gigante', -0.6, 0], ['guerreiro', 2.6, 1.4], ['lanceiro', 1.4, -2.8]] },
    { id: 'pom-mirante', at: [-9.6, -41], wake: 6.6, foes: [['gigante', -2.3, -0.4], ['gigante', 2.3, 0.6]] },
  ],
} as const;

/** Quanto da beira ainda segura quem ia cair, em metros, e a margem em que não se pisa. */
const LEDGE = 0.6, RIM = 0.16;
/** Encostada, a pedra se passa andando: a que distância da ponta ela já conta como encostada, quanto o passo alcança além dela, e a meia largura da passagem. */
const DOCK = { near: 0.05, step: 0.5, half: 0.75 } as const;
/** Raio de uma ilha numa direção: a beira é mordida, e não um círculo. */
export const edgeOf = (isle: { readonly r: number; readonly at: readonly [number, number] }, a: number): number => isle.r * (1 + 0.05 * Math.sin(a * 3 + isle.at[0]) + 0.035 * Math.sin(a * 5 + isle.at[1]) + 0.02 * Math.sin(a * 9));

/** Quanto uma laje avisa antes de cair, quanto fica fora, e quanto leva para voltar, em segundos. */
export const SLAB = { crack: 0.85, gone: 9, rise: 1.2, most: 7 } as const;
export interface Slab { readonly u: number; readonly v: number; /** A de quem chega nunca cai. */ readonly keep: boolean; state: 'inteira' | 'racha' | 'fora' | 'volta'; t: number }
/** Quantos golpes o nó aguenta, e de que distância eles pegam. */
const KNOT = { blows: 3, reach: 2.4 } as const;
/** Meia largura de uma laje, do meio ao lado. Um fio a mais: entre duas inteiras não há fresta. */
const SIDE = ORCHARD.crown.gap / 2 + 0.01;
/** O ponto de uma laje mais perto de (u, v), que é relativo ao meio dela. */
function inHex(u: number, v: number): readonly [number, number] {
  for (let pass = 0; pass < 3; pass++) for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), out = u * c + v * s - SIDE; if (out > 0) { u -= c * out; v -= s * out; } }
  return [u, v];
}
interface Near { away: number; u: number; v: number; y: number; drift: number; slab: number }
export class Isles {
  readonly id = 'pomar';
  readonly camps: readonly Camp[];
  readonly rounds: readonly Round[];
  readonly spans: readonly { readonly from: readonly [number, number]; readonly to: readonly [number, number]; readonly y0: number; readonly y1: number; readonly knot?: string }[];
  /** As lajes da copa. */
  readonly slabs: readonly Slab[];
  /** Os nós que já cederam. */
  readonly broken = new Set<string>();
  private readonly blows = new Map<string, number>();
  /** Quem está em cima de cada pedra que espera, há quanto tempo ninguém está, e onde ele foi visto. */
  private rider = -1;
  private seen: { u: number; v: number } | null = null;
  /** Onde cada pedra está, e quanto andou no último passo. */
  readonly drifts = (ORCHARD.drifts as readonly DriftDef[]).map((d) => ({ ...d, u: d.from[0], v: d.from[1], du: 0, dv: 0, k: 0, idle: 0, goal: 0, wait: 0, fresh: true }));
  /** De cada ponta de cada pedra, para que lado fica a ilha. */
  private readonly docks: readonly (readonly { readonly at: readonly [number, number]; readonly to: readonly [number, number] }[])[];
  private time = 0;
  constructor() {
    this.camps = ORCHARD.camps.map((c) => ({ id: c.id, ...this.at(c.at[0], c.at[1]), wake: c.wake, foes: c.foes }));
    const pack = (id: string, at: readonly [number, number], foes: Round['packs'][number]['foes']) => ({ id, ...this.at(...at), foes });
    this.rounds = [
      // Um terraço por vez, de baixo para cima, e cada um com mais gigante que o outro.
      { id: 'terracos', level: [21, 25], every: 28, life: 1.2, harm: 1.2, gain: 0.85, packs: [
        pack('terracos-0', [15.5, -57.4], [['gigante', 0, 0], ['lanceiro', -2.6, 1.6], ['lanceiro', 2.6, 1.6]]),
        pack('terracos-1', [0.6, -66], [['gigante', -2.4, 0], ['gigante', 2.4, 0.6], ['lanceiro', -0.4, 3], ['guerreiro', 0, -3]]),
        pack('terracos-2', [17, -76], [['gigante', -2.6, 0.4], ['gigante', 2.6, 0.4], ['bruto', 0, -2.8], ['lanceiro', 0, 3]]),
      ] },
      { id: 'copa', level: [23, 27], every: 300, life: 1, harm: 1, gain: 1, packs: [pack('copa-0', [-6, -100], [['pomareiro', 0, 0]])] },
    ];
    const { at: mid, gap } = ORCHARD.crown, slabs: Slab[] = [];
    for (let r = -2; r <= 2; r++) for (let q = Math.max(-2, -2 - r); q <= Math.min(2, 2 - r); q++) slabs.push({ u: mid[0] + gap * (q + r / 2), v: mid[1] + gap * Math.sin(Math.PI / 3) * r, keep: r === 2 && q === -1, state: 'inteira', t: 0 });
    this.slabs = slabs;
    // Uma ponte partida são duas pontas.
    this.spans = (ORCHARD.spans as readonly SpanDef[]).flatMap((s): Isles['spans'][number][] => {
      if (!s.gap) return [s];
      const l = Math.hypot(s.to[0] - s.from[0], s.to[1] - s.from[1]), cut = (k: number) => [s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k] as const, a = 0.5 - s.gap / 2 / l, b = 0.5 + s.gap / 2 / l, rise = (k: number) => s.y0 + (s.y1 - s.y0) * k;
      return [{ from: s.from, to: cut(a), y0: s.y0, y1: rise(a) }, { from: cut(b), to: s.to, y0: rise(b), y1: s.y1 }];
    });
    this.docks = this.drifts.map((d) => this.moor(d));
  }
  /** O chão parado mais perto de cada ponta: é para lá que se sai da pedra. */
  private moor(d: DriftDef): { at: readonly [number, number]; to: readonly [number, number] }[] {
    return [d.from, d.to].map((at) => {
      let best = { away: Infinity, u: 1, v: 0 };
      for (let k = 0; k < 72; k++) { const u = Math.cos((k * Math.PI) / 36), v = Math.sin((k * Math.PI) / 36), { away } = this.nearest({ u: at[0] + u * d.r, v: at[1] + v * d.r }, false); if (away < best.away) best = { away, u, v }; }
      return { at, to: [at[0] + best.u * (d.r + DOCK.step), at[1] + best.v * (d.r + DOCK.step)] as const };
    });
  }
  at(u: number, v: number): Point { return { x: ORCHARD.origin.x + (u + v) * HALF, z: ORCHARD.origin.z + (v - u) * HALF }; }
  from({ x, z }: Point): { u: number; v: number } { const dx = x - ORCHARD.origin.x, dz = z - ORCHARD.origin.z; return { u: (dx - dz) * HALF, v: (dx + dz) * HALF }; }

  /** O tempo das pedras. São as regras que o andam: sem tela, elas também se mexem. */
  tick(dt: number): void {
    this.time += dt;
    for (const d of this.drifts) {
      // Um quarto do ciclo parada em cada ponta.
      const c = ((this.time + d.late) / d.period) % 1, way = d.waits ? this.ferry(d, dt) : c < 0.25 ? 0 : c < 0.5 ? (c - 0.25) * 4 : c < 0.75 ? 1 : 1 - (c - 0.75) * 4, k = way * way * (3 - 2 * way), u = d.from[0] + (d.to[0] - d.from[0]) * k, v = d.from[1] + (d.to[1] - d.from[1]) * k;
      d.du = u - d.u; d.dv = v - d.v; d.u = u; d.v = v;
    }
    for (const s of this.slabs) {
      if (s.state === 'inteira') continue;
      s.t += dt;
      if (s.state === 'racha' && s.t >= SLAB.crack) { s.state = 'fora'; s.t = 0; this.gone.push(this.at(s.u, s.v)); }
      else if (s.state === 'fora' && s.t >= SLAB.gone) { s.state = 'volta'; s.t = 0; }
      else if (s.state === 'volta' && s.t >= SLAB.rise) { s.state = 'inteira'; s.t = 0; }
    }
  }
  private gone: Point[] = [];
  /** As lajes que caíram desde a última pergunta. */
  drops(): readonly Point[] { if (!this.gone.length) return this.gone; const all = this.gone; this.gone = []; return all; }
  /** A pedra que espera: leva quem sobe para o outro lado; vazia, vai para a ponta em que ele está. */
  private ferry(d: Isles['drifts'][number], dt: number): number {
    const on = this.drifts[this.rider] === d;
    d.idle = on ? 0 : d.idle + dt;
    // Uma viagem por vez: quem chegou e hesitou não é levado de volta. Desceu, ela está pronta outra vez.
    if (d.idle > 0.2) { d.fresh = true; d.wait = 0; }
    if (on && d.fresh && d.goal === d.k && (d.wait += dt) > 0.7) { d.goal = 1 - d.k; d.wait = 0; d.fresh = false; }
    if (d.idle > 1.6 && this.seen) d.goal = Math.hypot(this.seen.u - d.from[0], this.seen.v - d.from[1]) <= Math.hypot(this.seen.u - d.to[0], this.seen.v - d.to[1]) ? 0 : 1;
    d.k = d.goal > d.k ? Math.min(d.goal, d.k + (dt * 4) / d.period) : Math.max(d.goal, d.k - (dt * 4) / d.period);
    return d.k;
  }
  /** Volta ao começo: as lajes no lugar, e os nós que a jornada lembra. */
  reset(broken: readonly string[] = []): void {
    for (const s of this.slabs) { s.state = 'inteira'; s.t = 0; }
    for (const d of this.drifts) { d.k = d.goal = d.idle = d.wait = 0; d.fresh = true; }
    this.gone = []; this.rider = -1; this.seen = null; this.blows.clear(); this.broken.clear();
    for (const z of broken) if (z in ORCHARD.knots) this.broken.add(z);
  }
  /** Um golpe dado em `at`, olhando para `heading`: o nó de raiz racha, e na terceira vez cede. */
  knock(at: Point, heading: number): { zone: string; at: Point; fell: boolean } | null {
    for (const [zone, spot] of Object.entries(ORCHARD.knots)) {
      if (this.broken.has(zone)) continue;
      const knot = this.at(spot[0], spot[1]), dx = knot.x - at.x, dz = knot.z - at.z, away = Math.hypot(dx, dz);
      if (away > KNOT.reach || (away > 0.9 && (dx * Math.sin(heading) + dz * Math.cos(heading)) / away < 0.35)) continue;
      const n = (this.blows.get(zone) ?? 0) + 1, fell = n >= KNOT.blows;
      this.blows.set(zone, n);
      if (fell) this.broken.add(zone);
      return { zone, at: knot, fell };
    }
    return null;
  }
  /** Um golpe na copa: as `n` lajes mais perto dali racham, menos a de quem bateu. Devolve onde. */
  crack(at: Point, by: Point, n: number): readonly Point[] {
    const p = this.from(at), b = this.from(by), under = (s: Slab, q: { u: number; v: number }) => { const [u, v] = inHex(q.u - s.u, q.v - s.v); return Math.hypot(q.u - s.u - u, q.v - s.v - v) < 1e-6; }, room = SLAB.most - this.slabs.filter((s) => s.state !== 'inteira').length;
    const all = this.slabs.filter((s) => s.state === 'inteira' && !s.keep && !under(s, b) && Math.hypot(s.u - p.u, s.v - p.v) < 4.6).sort((x, y) => Math.hypot(x.u - p.u, x.v - p.v) - Math.hypot(y.u - p.u, y.v - p.v)).slice(0, Math.max(0, Math.min(n, room)));
    for (const s of all) { s.state = 'racha'; s.t = 0; }
    return all.map((s) => this.at(s.u, s.v));
  }
  /** O chão que não vai embora mais perto dali: é para lá que se volta, e onde pousa quem salta. */
  steady(to: Point): Point {
    if (this.firm(to.x, to.z)) return { x: to.x, z: to.z };
    const p = this.from(to);
    let best: { u: number; v: number; d: number } | null = null;
    for (const s of this.slabs) { if (s.state !== 'inteira') continue; const [u, v] = inHex(p.u - s.u, p.v - s.v), d = Math.hypot(p.u - s.u - u, p.v - s.v - v), k = 0.75; if (!best || d < best.d) best = { u: s.u + u * k, v: s.v + v * k, d }; }
    if (best && best.d < 14) return this.at(best.u, best.v);
    const n = this.nearest(p);
    return this.at(n.u, n.v);
  }
  /** Quem está em cima de uma pedra vai com ela. */
  carry(x: number, z: number): Point {
    const here = this.from({ x, z }), n = this.nearest(here), d = this.drifts[n.drift];
    this.seen = here;
    this.rider = d && n.away <= 0 ? n.drift : -1;
    return d && n.away <= 0 ? { x: (d.du + d.dv) * HALF, z: (d.dv - d.du) * HALF } : { x: 0, z: 0 };
  }
  /** O chão mais perto. `away` é negativo em cima dele. */
  private nearest({ u, v }: { u: number; v: number }, moving = true): Near {
    let best: Near = { away: Infinity, u, v, y: 0, drift: -1, slab: -1 };
    const disc = (cu: number, cv: number, r: number, y: number, drift: number) => { const d = Math.hypot(u - cu, v - cv), away = d - (r - RIM); if (away < best.away) { const k = d > 1e-6 ? (r - RIM) / d : 0; best = { away, u: cu + (u - cu) * k, v: cv + (v - cv) * k, y, drift, slab: -1 }; } };
    if (moving) this.drifts.forEach((d, i) => {
      disc(d.u, d.v, d.r, d.y, i);
      for (const { at, to } of this.docks[i]!) {
        if (Math.hypot(d.u - at[0], d.v - at[1]) > DOCK.near) continue;
        const du = to[0] - d.u, dv = to[1] - d.v, t = Math.min(1, Math.max(0, ((u - d.u) * du + (v - d.v) * dv) / (du * du + dv * dv))), pu = d.u + du * t, pv = d.v + dv * t, l = Math.hypot(u - pu, v - pv), away = l - DOCK.half;
        if (away < best.away) { const k = l > 1e-6 ? DOCK.half / l : 0; best = { away, u: pu + (u - pu) * k, v: pv + (v - pv) * k, y: d.y, drift: i, slab: -1 }; }
      }
    });
    for (const i of ORCHARD.isles) disc(i.at[0], i.at[1], edgeOf(i, Math.atan2(v - i.at[1], u - i.at[0])), i.y, -1);
    for (const s of this.spans) {
      if (s.knot && !this.broken.has(s.knot)) continue;
      const du = s.to[0] - s.from[0], dv = s.to[1] - s.from[1], l2 = du * du + dv * dv, t = Math.min(1, Math.max(0, ((u - s.from[0]) * du + (v - s.from[1]) * dv) / l2)), pu = s.from[0] + du * t, pv = s.from[1] + dv * t, d = Math.hypot(u - pu, v - pv), half = SPAN - RIM, away = d - half;
      if (away < best.away) { const k = d > 1e-6 ? half / d : 0; best = { away, u: pu + (u - pu) * k, v: pv + (v - pv) * k, y: s.y0 + (s.y1 - s.y0) * t, drift: -1, slab: -1 }; }
    }
    const { at: mid, y } = ORCHARD.crown;
    if (Math.hypot(u - mid[0], v - mid[1]) < 18) this.slabs.forEach((s, i) => {
      if (s.state === 'fora' || s.state === 'volta') return;
      const [hu, hv] = inHex(u - s.u, v - s.v), out = Math.hypot(u - s.u - hu, v - s.v - hv), away = out > 1e-6 ? out : -0.3;
      if (away < best.away || (away <= 0 && best.away > -0.3)) best = { away, u: s.u + hu, v: s.v + hv, y, drift: -1, slab: i };
    });
    return best;
  }
  /** Aqui não há chão? */
  hollow(x: number, z: number): boolean { return this.nearest(this.from({ x, z })).away > 1e-3; }
  /** Terra que não anda: é para ela que se volta depois de cair. */
  firm(x: number, z: number): boolean { const n = this.nearest(this.from({ x, z })); return n.away <= -0.2 && n.drift < 0 && (n.slab < 0 || this.slabs[n.slab]!.state === 'inteira'); }
  floor(x: number, z: number): number { return this.nearest(this.from({ x, z })).y; }

  stand(to: Point, r: number, leap = false): Point {
    let p = this.from(to);
    const hold = () => { const n = this.nearest(p); if (n.away > 0 && !leap && n.away < LEDGE) p = { u: n.u, v: n.v }; };
    hold();
    for (const [tu, tv, size] of ORCHARD.trees) { const need = 0.24 * size + r, d = Math.hypot(p.u - tu, p.v - tv); if (d < need && d > 1e-4) p = { u: tu + ((p.u - tu) / d) * need, v: tv + ((p.v - tv) / d) * need }; }
    for (const [tu, tv, size] of ORCHARD.baskets) { const need = size + r, d = Math.hypot(p.u - tu, p.v - tv); if (d < need && d > 1e-4) p = { u: tu + ((p.u - tu) / d) * need, v: tv + ((p.v - tv) / d) * need }; }
    hold();
    return this.at(p.u, p.v);
  }
}
/** Meia-largura de uma ponte. */
export const SPAN = 0.95;
export const pomar = new Isles();
