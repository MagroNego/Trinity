/**
 * O relevo de uma terra aberta. A água fica sempre na cota zero, e a terra sobe a partir das margens: os riachos são o fundo dos vales, e as matas fechadas viram
 * serra. Onde há casa, arena, grupo ou fogueira o chão é um patamar.
 *
 * A altura é calculada numa grade de um metro, um pedaço por vez, e entre os pontos dela vale o triângulo que se desenha: o pé, a sombra, o efeito e o chão
 * nunca discordam.
 */
import { type Crag, lift } from './crags';

type Uv = readonly [u: number, v: number];
/** Um patamar: até `r` metros do meio é plano, e em mais `blend` volta ao morro. Sem `y`, fica na altura que o morro teria no meio dele. */
export interface PadDef { readonly at: Uv; readonly r: number; readonly blend: number; readonly y?: number; /** Nem o vale o inclina: a rampa de um morro de pedra parte de chão certo. */ readonly firm?: boolean }
export interface ReliefDef {
  /** Altura dos morros e a distância entre um e outro, em metros. */
  readonly hill: number; readonly wide: number;
  /** Quanto a serra sobe no meio da mata fechada, e em quantos metros para dentro dela chega lá. */
  readonly peak: number; readonly climb: number;
  readonly pads: readonly PadDef[];
  /** Bacias: lugar, raio e quanto afunda no meio. */
  readonly bowls: readonly (readonly [u: number, v: number, r: number, deep: number])[];
}
interface Field {
  /** Da margem mais perto, em metros; e quanto se está para dentro da mata fechada. */
  shore(x: number, z: number): number;
  /** `facing`: para que lado fica a beira mais perto, de -1 (para o fundo da tela) a 1 (para quem olha). */
  mass(u: number, v: number): { deep: number; facing: number };
  /** Até a beira da estrada mais perto, em metros. */
  road(x: number, z: number): number;
  from(x: number, z: number): { u: number; v: number }; at(u: number, v: number): { x: number; z: number };
  haze(x: number, y: number, k: number): number;
}
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Quanto a serra sobe por metro, no pé. A câmera desce 0,7 m por metro de chão. */
const STEEP = 0.5;
/** E quanto pode subir por metro a partir do chão aberto que há atrás dela, somada ao morro. */
const SIGHT = 0.27;
/** A rampa mais comprida em volta de um patamar, em metros. */
const LONGEST = 27;
/** Altura de um degrau do morro, em metros, e que parte da subida é barranco. Mais alto que isto, taparia quem está ao pé dele. */
const LEDGE = 1.7, BREAK = 0.36;
/** A água tem margem plana até aqui, e daqui em diante o chão começa a subir, até não a sentir mais. */
const BANK = 0.9, VALLEY = 23;

export class Relief {
  private readonly nodes = new Map<number, Float32Array>();
  private readonly pads: readonly { u: number; v: number; r: number; blend: number; y: number; firm: boolean }[];
  constructor(private readonly def: ReliefDef, private readonly field: Field, private readonly side: number, readonly crags: readonly Crag[] = []) {
    // Quanto maior o desnível entre o patamar e o morro em volta, mais comprida a rampa: ela nunca passa de meio metro por metro.
    this.pads = def.pads.map(({ at: [u, v], r, blend, y, firm = false }) => { const at = (y ?? this.hill(u, v)) * (firm ? this.valley(u, v) : 1), drop = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * 0.785, d = r + blend * 0.5, pu = u + Math.cos(a) * d, pv = v + Math.sin(a) * d; return Math.abs(this.hill(pu, pv) * (firm ? this.valley(pu, pv) : 1) - at); })); return { u, v, r, blend: Math.max(blend, Math.min(LONGEST, drop * 3.1)), y: at, firm }; });
  }
  /** O morro, sem patamar, margem nem serra. */
  private hill(u: number, v: number): number {
    const { hill, wide, bowls } = this.def, { haze } = this.field;
    let h = hill * smooth(0.3, 0.86, haze(u / wide, v / wide, 71)) + 0.26 * hill * haze(u / (wide * 0.36), v / (wide * 0.36), 72);
    for (const [bu, bv, r, deep] of bowls) { const d = Math.hypot(u - bu, v - bv); if (d < r) h -= (deep + h * 0.6) * smooth(r, r * 0.3, d); }
    return h;
  }
  /**
   * A serra, dentro da mata fechada. Ela nasce como parede de rocha, mas só onde fica atrás de quem anda, ou ao lado; e os picos vêm lá dentro. Se há chão
   * aberto para trás, ela sobe devagar a partir dele: a câmera desce 0,7 m por metro, e o que passasse dessa linha taparia quem está lá.
   */
  private range(u: number, v: number): number {
    const { peak, climb } = this.def, { haze } = this.field, { deep, facing } = this.field.mass(u, v);
    if (deep <= 0) return 0;
    const h = peak * Math.tanh((STEEP * deep * smooth(0, 5, deep)) / peak) + 0.36 * peak * haze(u / 15, v / 15, 73) * smooth(climb * 0.45, climb * 1.2, deep)
      + smooth(-0.2, 0.35, facing) * smooth(0.4, 2.3, deep) * (1.6 + 5.6 * smooth(0.25, 0.75, haze(u / 19, v / 19, 75)));
    for (let k = deep; k * SIGHT < h; ) { const d = this.field.mass(u, v - k).deep; if (d < 0.05) return k * SIGHT; k += Math.max(1, d); }
    return h;
  }
  /** O morro em degraus: chão quase plano e, entre um e outro, o barranco. A estrada passa por eles em rampa. */
  private ledges(h: number, x: number, z: number, u: number, v: number): number {
    const some = smooth(0.34, 0.52, this.field.haze(u / 41, v / 41, 74)) * smooth(1.4, 6, this.field.road(x, z));
    if (!some) return h;
    const k = h / LEDGE, low = Math.floor(k);
    return h + ((low + smooth(0.5 - BREAK, 0.5 + BREAK, k - low)) * LEDGE - h) * some * 0.92;
  }
  /** Quanto do morro sobra ali, da margem ao alto do vale. */
  private valley(u: number, v: number): number { const { x, z } = this.field.at(u, v); return smooth(BANK, VALLEY, this.field.shore(x, z)); }
  private node(x: number, z: number, pads: Relief['pads']): number {
    const { u, v } = this.field.from(x, z), bank = this.field.shore(x, z);
    let h = this.hill(u, v);
    const level = (firm: boolean) => { for (const p of pads) { if (p.firm !== firm) continue; const d = Math.hypot(u - p.u, v - p.v); if (d < p.r + p.blend) h += (p.y - h) * smooth(p.r + p.blend, p.r, d) * (firm ? smooth(BANK, 6, bank) : 1); } };
    level(false);
    // Abaixo da cota da água não há margem que segurar: a bacia fica onde está.
    h *= smooth(BANK, h < 0 ? 6 : VALLEY, bank);
    level(true);
    let up = 0;
    for (const c of this.crags) up = Math.max(up, lift(c, u, v));
    return this.ledges(h, x, z, u, v) + this.range(u, v) * smooth(BANK, VALLEY, bank) + up;
  }
  /** A altura num ponto solto, sem guardar nada: para quem só quer a forma da terra de longe, como a maquete do mapa. */
  rough(x: number, z: number): number {
    const WIDE = 3, i = Math.floor(x / WIDE), j = Math.floor(z / WIDE), p = x / WIDE - i, q = z / WIDE - j;
    const at = (a: number, b: number) => { const key = a * 100003 + b; let h = this.far.get(key); if (h === undefined) this.far.set(key, (h = this.node(a * WIDE, b * WIDE, this.pads))); return h; };
    return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
  }
  private readonly far = new Map<number, number>();
  private chunk(i: number, j: number): Float32Array {
    const known = this.nodes.get(i * 100003 + j);
    if (known) return known;
    const job = this.warm(i, j);
    for (;;) { const step = job.next(); if (step.done) return this.nodes.get(i * 100003 + j)!; }
  }
  /** Calcula os pontos de um pedaço, contando a beira de lá (`side + 1` por lado), com uma pausa a cada fila: quem anda não sente. */
  *warm(i: number, j: number): Generator<void, void> {
    const key = i * 100003 + j;
    if (this.nodes.has(key)) return;
    const { side } = this, n = side + 1, out = new Float32Array(n * n), c = this.field.from((i + 0.5) * side, (j + 0.5) * side), pads = this.pads.filter((p) => Math.hypot(p.u - c.u, p.v - c.v) < p.r + p.blend + side * 0.75);
    for (let b = 0; b < n; b++) { for (let a = 0; a < n; a++) out[b * n + a] = this.node(i * side + a, j * side + b, pads); yield; }
    this.nodes.set(key, out);
  }
  /** Altura do chão num ponto do mundo. A diagonal de cada quadrado é a mesma de `slab`, em `terra.ts`. */
  at(x: number, z: number): number {
    const { side } = this, i = Math.floor(x / side), j = Math.floor(z / side), g = this.chunk(i, j), n = side + 1, fx = x - i * side, fz = z - j * side, a = Math.min(side - 1, Math.floor(fx)), b = Math.min(side - 1, Math.floor(fz)), p = fx - a, q = fz - b, k = b * n + a;
    const h00 = g[k]!, h11 = g[k + n + 1]!;
    return q >= p ? h00 + (g[k + n]! - h00) * q + (h11 - g[k + n]!) * p : h00 + (g[k + 1]! - h00) * p + (h11 - g[k + 1]!) * q;
  }
  /** Para onde o chão aponta ali: a subida por metro em x e em z. */
  slope(x: number, z: number): { x: number; z: number } { const e = 0.9; return { x: (this.at(x + e, z) - this.at(x - e, z)) / (2 * e), z: (this.at(x, z + e) - this.at(x, z - e)) / (2 * e) }; }
  /** Este pedaço é todo plano, na cota zero? */
  plain(i: number, j: number): boolean { return this.chunk(i, j).every((h) => Math.abs(h) < 0.004); }
}
