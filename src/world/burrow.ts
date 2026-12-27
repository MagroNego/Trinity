/** Uma masmorra cavada, só em números: salas e corredores numa grade de um metro. Serve às regras, a quem monta as paredes e ao mapa. */
import type { Camp, FoeKind, Point } from './land';

export interface BurrowDef {
  readonly id: string;
  /** O canto da grade no mundo. */
  readonly origin: Point;
  /** Salas e corredores: canto, largura e fundo, em células. Onde dois se encostam, há passagem. */
  readonly rects: readonly (readonly [i: number, j: number, wide: number, deep: number])[];
  /** O que se contorna: lugar e raio, na grade. */
  readonly posts: readonly (readonly [i: number, j: number, r: number])[];
  readonly camps: readonly { readonly id: string; readonly at: readonly [i: number, j: number]; readonly wake?: number; readonly foes: readonly (readonly [kind: FoeKind, di: number, dj: number])[] }[];
}
const key = (i: number, j: number) => i * 4096 + j;

export class Burrow {
  readonly id: string;
  readonly camps: readonly Camp[];
  private readonly cells = new Set<number>();
  constructor(readonly def: BurrowDef) {
    this.id = def.id;
    for (const [i, j, w, d] of def.rects) for (let a = i; a < i + w; a++) for (let b = j; b < j + d; b++) this.cells.add(key(a + 1000, b + 1000));
    this.camps = def.camps.map((c) => ({ id: c.id, ...this.at(...c.at), wake: c.wake ?? 7, foes: c.foes }));
  }
  at(i: number, j: number): Point { return { x: this.def.origin.x + i, z: this.def.origin.z + j }; }
  /** Foi cavado aqui? */
  has(i: number, j: number): boolean { return this.cells.has(key(i + 1000, j + 1000)); }
  /** E dá para pisar agora? Numa masmorra em que nada se mexe, é a mesma pergunta. */
  open(i: number, j: number): boolean { return this.has(i, j); }
  /** Altura do chão. */
  floor(_x: number, _z: number): number { return 0; }
  /** Todas as células de chão. */
  *digs(): Generator<readonly [i: number, j: number]> { for (const k of this.cells) yield [Math.floor(k / 4096) - 1000, (k % 4096) - 1000]; }

  /** O ponto permitido mais perto de `to` para um corpo de raio `r`. */
  stand(to: Point, r: number): Point {
    let x = to.x - this.def.origin.x, z = to.z - this.def.origin.z;
    // Cada célula de pedra em volta empurra o corpo para fora dela, pelo lado mais curto; e de novo depois dos obstáculos, que podem tê-lo empurrado para a parede.
    const rock = () => {
      for (let pass = 0; pass < 2; pass++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) {
        if (this.open(i, j)) continue;
        const px = Math.min(i + 1, Math.max(i, x)), pz = Math.min(j + 1, Math.max(j, z)), d = Math.hypot(x - px, z - pz);
        if (d >= r) continue;
        if (d > 1e-6) { x = px + ((x - px) / d) * r; z = pz + ((z - pz) / d) * r; continue; }
        const out = [[i - r, this.open(i - 1, j)], [i + 1 + r, this.open(i + 1, j)], [j - r, this.open(i, j - 1)], [j + 1 + r, this.open(i, j + 1)]] as const, away = [x - out[0][0], out[1][0] - x, z - out[2][0], out[3][0] - z];
        let best = -1;
        away.forEach((v, k) => { if (out[k]![1] && (best < 0 || v < away[best]!)) best = k; });
        if (best >= 0) { if (best < 2) x = out[best]![0]; else z = out[best]![0]; }
      }
    };
    rock();
    for (const p of this.def.posts) { const d = Math.hypot(x - p[0], z - p[1]), need = p[2] + r; if (d < need && d > 1e-4) { x = p[0] + ((x - p[0]) / d) * need; z = p[1] + ((z - p[1]) / d) * need; } }
    rock();
    return { x: x + this.def.origin.x, z: z + this.def.origin.z };
  }
}

/** Uma parte que só se abre depois. Com `face`, é uma sala atrás de parede falsa: `face` é o pé da parede que cede. */
export interface HiddenPart { readonly rects: BurrowDef['rects']; readonly face?: readonly [i: number, j: number] }
/** Quantos golpes a parede falsa aguenta, e de que distância eles pegam. */
export const FALSE_WALL = { blows: 3, reach: 2.6 } as const;
/** Uma masmorra com partes escondidas: elas já estão cavadas, e quem não as abriu esbarra em pedra. */
export class Delved<Z extends string = string> extends Burrow {
  /** As paredes que já cederam. */
  readonly broken = new Set<string>();
  private readonly blows = new Map<string, number>();
  private readonly parts = new Map<number, Z>();
  constructor(def: BurrowDef, readonly hidden: Readonly<Record<Z, HiddenPart>>) {
    super({ ...def, rects: [...def.rects, ...(Object.values(hidden) as HiddenPart[]).flatMap((z) => z.rects)] });
    for (const [name, { rects }] of Object.entries(hidden) as [Z, HiddenPart][]) for (const [i, j, w, d] of rects) for (let a = i; a < i + w; a++) for (let b = j; b < j + d; b++) this.parts.set(key(a + 1000, b + 1000), name);
  }
  /** De que parte escondida é esta célula; `null` é a que todo mundo conhece. */
  zone(i: number, j: number): Z | null { return this.parts.get(key(i + 1000, j + 1000)) ?? null; }
  /** Esta parte já se abriu? */
  known(zone: Z | null): boolean { return !zone || this.broken.has(zone); }
  override open(i: number, j: number): boolean { return this.has(i, j) && this.known(this.zone(i, j)); }
  /** Volta às paredes que a jornada lembra. */
  recall(broken: readonly string[]): void { this.broken.clear(); this.blows.clear(); for (const z of broken) if (z in this.hidden) this.broken.add(z); }
  /** Um golpe dado em `at`, olhando para `heading`: se há uma parede falsa ali, ela racha, e na terceira vez cede. */
  knock(at: Point, heading: number): { zone: Z; at: Point; fell: boolean } | null {
    for (const [name, { face }] of Object.entries(this.hidden) as [Z, HiddenPart][]) {
      if (!face || this.broken.has(name)) continue;
      const wall = this.at(...face), dx = wall.x - at.x, dz = wall.z - at.z, away = Math.hypot(dx, dz);
      if (away > FALSE_WALL.reach || (away > 0.9 && (dx * Math.sin(heading) + dz * Math.cos(heading)) / away < 0.35)) continue;
      const n = (this.blows.get(name) ?? 0) + 1;
      this.blows.set(name, n);
      if (n >= FALSE_WALL.blows) this.broken.add(name);
      return { zone: name, at: wall, fell: n >= FALSE_WALL.blows };
    }
    return null;
  }
}
