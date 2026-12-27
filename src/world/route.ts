/** Por onde se vai a pé de um ponto a outro de uma terra aberta: pelas estradas quando compensa, pelas pontes inteiras e pelos vaus. */
import type { Land } from './land';

interface Point { x: number; z: number }
/** Lado da malha da busca, em metros: menor que isso custa caro; maior, e uma ponte cai entre dois nós. */
const STEP = 1.25;
/** Raio de quem anda, e quanto o chão pode empurrá-lo sem que o lugar conte como ocupado. */
const BODY = 0.42, GIVE = 0.16;
/** Quanto custa um metro fora da estrada, e com água na canela, para um na estrada. */
const WILD = 1.7, WET = 2.6;
const NEAR: readonly (readonly [i: number, j: number, far: number])[] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

/** Fila de menor custo. */
class Heap {
  private readonly keys: number[] = [];
  private readonly ids: number[] = [];
  get size(): number { return this.ids.length; }
  push(key: number, id: number): void {
    const { keys, ids } = this;
    let i = ids.length;
    keys.push(key); ids.push(id);
    while (i > 0) { const p = (i - 1) >> 1; if (keys[p]! <= key) break; keys[i] = keys[p]!; ids[i] = ids[p]!; i = p; }
    keys[i] = key; ids[i] = id;
  }
  pop(): number {
    const { keys, ids } = this, top = ids[0]!, key = keys.pop()!, id = ids.pop()!, n = ids.length;
    if (!n) return top;
    let i = 0;
    for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && keys[c + 1]! < keys[c]!) c++; if (keys[c]! >= key) break; keys[i] = keys[c]!; ids[i] = ids[c]!; i = c; }
    keys[i] = key; ids[i] = id;
    return top;
  }
}

export class Router {
  private readonly wide: number;
  private readonly tall: number;
  /** Custo de cada nó, ou -1 onde não se pisa; `NaN` ainda não foi visto. O chão não muda, então só se pergunta uma vez. */
  private readonly toll: Float32Array;

  constructor(private readonly land: Land) {
    const b = land.def.bounds;
    this.wide = Math.floor((b.u1 - b.u0) / STEP) + 1;
    this.tall = Math.floor((b.v1 - b.v0) / STEP) + 1;
    this.toll = new Float32Array(this.wide * this.tall).fill(NaN);
  }
  private point(id: number): Point { const b = this.land.def.bounds; return this.land.at(b.u0 + (id % this.wide) * STEP, b.v0 + Math.floor(id / this.wide) * STEP); }
  private price(id: number): number {
    let c = this.toll[id]!;
    if (Number.isNaN(c)) {
      const { land } = this, p = this.point(id), to = land.stand(p, BODY);
      c = Math.hypot(to.x - p.x, to.z - p.z) > GIVE ? -1 : land.wading(p.x, p.z) ? WET : land.roads.near(p.x, p.z).edge < 0.35 ? 1 : WILD;
      this.toll[id] = c;
    }
    return c;
  }
  /** O nó livre mais perto de um ponto, procurando em anéis. */
  private snap(at: Point): number {
    const b = this.land.def.bounds, p = this.land.from(at.x, at.z), i0 = Math.round((p.u - b.u0) / STEP), j0 = Math.round((p.v - b.v0) / STEP);
    for (let r = 0; r < 14; r++) {
      let best = -1, low = Infinity;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const x = i0 + i, y = j0 + j;
        if (x < 0 || y < 0 || x >= this.wide || y >= this.tall) continue;
        const id = y * this.wide + x, far = Math.hypot(i, j);
        if (far < low && this.price(id) > 0) { low = far; best = id; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  /** O caminho de `from` a `to`, com as duas pontas; vazio, se não há por onde. */
  find(from: Point, to: Point): Point[] {
    const { wide, tall } = this, start = this.snap(from), goal = this.snap(to);
    if (start < 0 || goal < 0) return [];
    const cost = new Float32Array(wide * tall).fill(Infinity), back = new Int32Array(wide * tall).fill(-1), open = new Heap(), gx = goal % wide, gy = Math.floor(goal / wide);
    const left = (id: number) => { const dx = Math.abs((id % wide) - gx), dy = Math.abs(Math.floor(id / wide) - gy); return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy); };
    cost[start] = 0;
    open.push(left(start), start);
    const done = new Uint8Array(wide * tall);
    while (open.size) {
      const id = open.pop();
      if (id === goal) break;
      if (done[id]) continue;
      done[id] = 1;
      const x = id % wide, y = Math.floor(id / wide), here = this.price(id);
      for (const [i, j, far] of NEAR) {
        const a = x + i, b = y + j;
        if (a < 0 || b < 0 || a >= wide || b >= tall) continue;
        const next = b * wide + a, toll = this.price(next);
        // Na diagonal, os dois lados têm de estar livres: senão ele raspa numa quina.
        if (toll < 0 || done[next] || (i && j && (this.price(y * wide + a) < 0 || this.price(b * wide + x) < 0))) continue;
        const total = cost[id]! + far * (here + toll) * 0.5;
        if (total < cost[next]!) { cost[next] = total; back[next] = id; open.push(total + left(next), next); }
      }
    }
    if (goal !== start && back[goal] === -1) return [];
    const ids: number[] = [];
    for (let id = goal; id !== -1; id = back[id]!) ids.push(id);
    const line = ids.reverse().map((id) => this.point(id));
    // O destino é o ponto pedido, se der para pisar nele; e a média de cada três tira os degraus da malha.
    const end = this.land.stand(to, BODY);
    if (Math.hypot(end.x - to.x, end.z - to.z) < STEP) line.push({ x: end.x, z: end.z });
    return line.map((p, i) => (i && i < line.length - 1 ? { x: (line[i - 1]!.x + 2 * p.x + line[i + 1]!.x) / 4, z: (line[i - 1]!.z + 2 * p.z + line[i + 1]!.z) / 4 } : p));
  }
}

/** Um caminho sendo andado: onde ele está nele, para onde olhar e quanto falta. */
export class Trip {
  private i = 0;
  private readonly rest: number[];
  constructor(readonly path: readonly Point[]) {
    this.rest = path.map(() => 0);
    for (let k = path.length - 2; k >= 0; k--) this.rest[k] = this.rest[k + 1]! + Math.hypot(path[k + 1]!.x - path[k]!.x, path[k + 1]!.z - path[k]!.z);
  }
  /** Acha o trecho mais perto dele, daqui para a frente, e devolve a que distância do caminho ele está. */
  follow(at: Point): number {
    let best = Infinity;
    for (let k = Math.max(0, this.i - 6), stop = Math.min(this.path.length, this.i + 26); k < stop; k++) { const d = Math.hypot(this.path[k]!.x - at.x, this.path[k]!.z - at.z); if (d < best) { best = d; this.i = k; } }
    return best;
  }
  /** Em que ponto do caminho ele está. */
  get step(): number { return this.i; }
  get left(): number { return this.rest[this.i] ?? 0; }
  /** O ponto do caminho `far` metros adiante. */
  ahead(far: number): Point {
    const want = this.left - far;
    let k = this.i;
    while (k < this.path.length - 1 && this.rest[k]! > want) k++;
    return this.path[k]!;
  }
}
