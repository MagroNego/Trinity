/**
 * Uma terra aberta, só em números: riachos, estradas, pontes, marcos, árvores e pedras. É a única descrição que existe dela. As regras
 * perguntam onde se pisa, o cenário pergunta o que montar em volta do jogador, e o mapa pergunta o que mostrar: nunca discordam.
 *
 * Os dados são escritos nas medidas da tela, em metros: `u` para a direita e `v` para baixo, que é para quem olha. O resto do jogo usa x e z.
 */
import { CatmullRomCurve3, Vector3 } from 'three';
import { type Crag, hold, scatter, spans } from './crags';
import { Relief, type ReliefDef } from './relief';

/** Quem se enfrenta. Os números de cada um estão em `src/game/foes.ts`. */
export type FoeKind = 'serpentario' | 'golem' | 'nevao' | 'malho' | 'foleiro' | 'gemeos' | 'escorpiao' | 'sagitario' | 'boneco' | 'herdeiro-outono' | 'herdeira-chuva' | 'herdeiro-neve' | 'cientista' | 'mestre-lanca' | 'mestre-facas' | 'mestre-arco' | 'mestre-mangual' | 'mestre-montante' | 'guerreiro' | 'lanceiro' | 'bruto' | 'lobo' | 'encharcado' | 'glacial' | 'cervo' | 'cervo-chuva' | 'cervo-neve' | 'urso' | 'urso-chuva' | 'urso-neve' | 'druida' | 'atlante' | 'mareante' | 'gigante' | 'pomareiro' | 'arvore' | 'andarilho' | 'anciao' | 'lobo-veio' | 'urso-veio' | 'dragao' | 'leviata' | 'javali' | 'javali-velho' | 'mula' | 'guarda' | 'alferes' | 'mancha' | 'vulto' | 'estaca' | 'breu' | 'apagador' | 'lenhador' | 'toco';
export interface Point { readonly x: number; readonly z: number }
type Uv = readonly [u: number, v: number];
/** Do alto para a foz: lugar, meia largura e velocidade da água. */
export type StreamDef = { readonly id: string; readonly bed: readonly (readonly [u: number, v: number, half: number, speed: number])[] };
export type RoadDef = { readonly material: string; readonly points: readonly (readonly [u: number, v: number, half: number])[] };
export type MarkKind = 'vila' | 'torre' | 'masmorra' | 'moinho' | 'templo' | 'lago' | 'pouso' | 'ponte' | 'vau' | 'arvore' | 'saida' | 'dom' | 'ronda' | 'seara' | 'poste' | 'treino' | 'coleta' | 'lar';
export interface MarkDef { readonly id: string; readonly kind: MarkKind; readonly name: string; readonly at: Uv; /** Raio limpo em volta: nada nasce ali. */ readonly clear: number; /** Não aparece no mapa até ser achado. */ readonly secret?: boolean }
export interface BridgeDef { readonly id: string; readonly name: string; readonly at: Uv; readonly width: number; /** Quanto falta no meio, em metros. Zero é uma ponte inteira. */ readonly gap: number }
export interface FordDef { readonly id: string; readonly at: Uv; readonly half: number }
/** Um trecho em que o riacho é raso de margem a margem, e se anda por dentro dele: um ponto do leito e quanto se estende para cada lado, em metros. */
export interface ShallowDef { readonly at: Uv; readonly half: number }
/** Bloco que ninguém atravessa: uma casa, um morro. `turn` 0 fica de frente para quem olha. */
export interface BlockDef { readonly at: Uv; readonly half: Uv; readonly turn?: number }
export interface CampDef { readonly id: string; readonly at: Uv; readonly foes: readonly (readonly [kind: FoeKind, du: number, dv: number])[]; readonly wake?: number }
/** Um lugar de caça: grupos de pé, cada um no seu posto, que voltam `every` segundos depois de o último deles cair. `life`, `harm` e `gain` são a vida, o dano e o que rendem, perto do resto da terra; `level`, para quem ele foi medido. */
export interface RoundDef { readonly id: string; readonly level: readonly [from: number, to: number]; readonly every: number; readonly life: number; readonly harm: number; readonly gain: number; readonly packs: readonly { readonly at: Uv; readonly foes: CampDef['foes']; /** Só existe enquanto esta página do diário estiver por fazer. */ readonly quest?: string; /** O contrário: some enquanto este pedido está aberto, para a luta ser só com quem ele chama. */ readonly calm?: string }[] }
/** Raio em volta de um posto onde não nasce árvore nem pedra. */
const GLADE = 3.9;
export interface LandDef {
  readonly id: string;
  readonly origin: Point;
  readonly bounds: { readonly u0: number; readonly u1: number; readonly v0: number; readonly v1: number };
  readonly streams: readonly StreamDef[];
  readonly pond?: { readonly at: Uv; readonly radiusX: number; readonly radiusZ: number };
  readonly roads: readonly RoadDef[];
  readonly marks: readonly MarkDef[];
  /** Os postes da arena de quem os apaga: perto de um aceso ele se vê e se fere. */
  readonly lamps?: readonly (readonly [u: number, v: number])[];
  readonly bridges: readonly BridgeDef[];
  readonly fords: readonly FordDef[];
  readonly shallows?: readonly ShallowDef[];
  readonly blocks: readonly BlockDef[];
  /** Serras e paredões: contornos fechados em que ninguém entra. */
  readonly cliffs?: readonly (readonly Uv[])[];
  readonly camps: readonly CampDef[];
  readonly rounds?: readonly RoundDef[];
  /** Obstáculos redondos que não são árvore nem pedra sorteada: um poço, uma coluna. */
  readonly posts: readonly (readonly [u: number, v: number, r: number])[];
  /** Mata fechada: contornos em que ninguém entra, tomados de árvore. Dão ao mundo a forma que não é um retângulo. */
  readonly thickets?: readonly (readonly Uv[])[];
  /** Onde é neve: positivo dentro dela, em metros até a beira. */
  readonly snow?: (u: number, v: number) => number;
  /** Quanto se aguenta, se fere e se ganha em cada parte da terra, quando não é o de sempre. */
  readonly tier?: (u: number, v: number) => Tier | null;
  /** Quanto de mata há num ponto, de 0 (campo) a 1 (fechada). */
  readonly wood: (u: number, v: number) => number;
  /** Onde só cresce o que se pisa: nem árvore, nem moita, nem pedra. */
  readonly tame?: (u: number, v: number) => boolean;
  /** Morros, serras e bacias. Sem isto, a terra é plana. */
  readonly relief?: ReliefDef;
  /** Onde nada é sorteado. */
  readonly bare?: (u: number, v: number) => boolean;
}

export interface Tier { readonly life: number; readonly harm: number; readonly gain: number; /** Quantos a mais podem atacar ao mesmo tempo. */ readonly bold?: number; /** Sangue frio: aguentam menos cortes calados antes de revidar, e descansam menos entre um golpe e outro. 1 é o da arena da lua. */ readonly nerve?: number }

const HALF = Math.SQRT1_2;
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const hash = (a: number, b = 0, k = 0): number => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Ruído macio de 0 a 1. */
export function haze(x: number, y: number, k = 0): number {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
  return (hash(i, j, k) * (1 - s) + hash(i + 1, j, k) * s) * (1 - t) + (hash(i, j + 1, k) * (1 - s) + hash(i + 1, j + 1, k) * s) * t;
}

/** Um ponto de uma linha do chão: a distância ao meio dela menos a meia largura (`edge`), e o que a água precisa para saber para onde corre. */
export interface Near { edge: number; across: number; along: number; dx: number; dz: number; half: number; speed: number; id: number }
const FAR: Near = { edge: 99, across: 0, along: 0, dx: 1, dz: 0, half: 0, speed: 0, id: -1 };
const STEP = 0.4, CELL = 8, REACH = 10;
/** Muitas linhas do chão num índice: achar a mais perto custa o mesmo com um riacho ou com cem. */
class Lines {
  private readonly at: number[] = [];
  private readonly cells = new Map<number, number[]>();
  /** `reach` é até que distância da beira se sabe onde ela está, e `step`, de quanto em quanto a linha é partida. */
  constructor(lines: readonly (readonly (readonly [x: number, z: number, half: number, speed: number])[])[], reach = REACH, step = STEP) {
    lines.forEach((line, id) => {
      const curve = new CatmullRomCurve3(line.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal'), n = Math.max(2, Math.ceil(curve.getLength() / step));
      let along = 0, last: Vector3 | null = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, p = curve.getPoint(t), k = t * (line.length - 1), j = Math.min(line.length - 2, Math.floor(k)), a = line[j]!, b = line[j + 1]!, f = k - j, half = a[2] + (b[2] - a[2]) * f, speed = a[3] + (b[3] - a[3]) * f;
        if (last) along += Math.hypot(p.x - last.x, p.z - last.z) / speed;
        last = p;
        const at = this.at.length;
        this.at.push(p.x, p.z, half, speed, along, i < n ? 1 : 0, id);
        const r = reach + half;
        for (let cx = Math.floor((p.x - r) / CELL); cx <= Math.floor((p.x + r) / CELL); cx++) for (let cz = Math.floor((p.z - r) / CELL); cz <= Math.floor((p.z + r) / CELL); cz++) {
          const key = cx * 100003 + cz, list = this.cells.get(key);
          if (list) list.push(at); else this.cells.set(key, [at]);
        }
      }
    });
  }
  near(x: number, z: number): Near {
    const list = this.cells.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL));
    if (!list) return FAR;
    const { at } = this;
    let best = Infinity, from = -1, part = 0;
    for (const i of list) {
      if (!at[i + 5]) continue;
      const ax = at[i]!, az = at[i + 1]!, dx = at[i + 7]! - ax, dz = at[i + 8]! - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - ax - dx * t, z - az - dz * t) - (at[i + 2]! + (at[i + 9]! - at[i + 2]!) * t);
      if (d < best) { best = d; from = i; part = t; }
    }
    if (from < 0) return FAR;
    const mix = (k: number) => at[from + k]! + (at[from + 7 + k]! - at[from + k]!) * part, dx = at[from + 7]! - at[from]!, dz = at[from + 8]! - at[from + 1]!, l = Math.hypot(dx, dz) || 1, px = x - mix(0), pz = z - mix(1);
    return { edge: best, across: (px * dz - pz * dx) / l, along: mix(4), dx: dx / l, dz: dz / l, half: mix(2), speed: mix(3), id: at[from + 6]! };
  }
}

/** Um contorno fechado, com a caixa em volta dele: longe dela nem se faz a conta. */
interface Outline { readonly points: readonly Uv[]; readonly u0: number; readonly u1: number; readonly v0: number; readonly v1: number }
const outline = (points: readonly Uv[]): Outline => { const u = points.map((p) => p[0]), v = points.map((p) => p[1]); return { points, u0: Math.min(...u), u1: Math.max(...u), v0: Math.min(...v), v1: Math.max(...v) }; };
/** Além disto a distância até um contorno não importa a ninguém. */
const HORIZON = 30;
/** Distância até o contorno mais perto, negativa dentro dele, e o ponto da beira. */
function nearest(all: readonly Outline[], u: number, v: number): { away: number; u: number; v: number } {
  let best = { away: Infinity, u, v };
  for (const { points, ...box } of all) {
    if (u < box.u0 - HORIZON || u > box.u1 + HORIZON || v < box.v0 - HORIZON || v > box.v1 + HORIZON) continue;
    let inside = false, low = Infinity, at: Uv = [u, v];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[j]!, [bx, by] = points[i]!;
      if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) inside = !inside;
      const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy))), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(u - px, v - py);
      if (d < low) { low = d; at = [px, py]; }
    }
    const away = inside ? -low : low;
    if (away < best.away) best = { away, u: at[0], v: at[1] };
  }
  return best;
}

export type PlantKind = 'arvore' | 'moita' | 'pedra' | 'capim' | 'flor' | 'seixo';
export interface Plant { readonly kind: PlantKind; readonly x: number; readonly z: number; readonly turn: number; readonly size: number; readonly seed: number; /** Raio que ninguém atravessa; zero para o que se pisa. */ readonly solid: number }
export interface Bridge extends Point { readonly id: string; readonly name: string; /** Direção de quem atravessa. */ readonly dx: number; readonly dz: number; readonly length: number; readonly width: number; readonly gap: number }
export interface Mark extends Point { readonly id: string; readonly kind: MarkKind; readonly name: string; readonly clear: number; readonly secret: boolean }
interface Block extends Point { readonly hx: number; readonly hz: number; readonly cos: number; readonly sin: number }
export interface Camp extends Point { /** Já pode acordar? Sem isto, sempre. */ ready?: () => boolean; readonly id: string; readonly wake: number; readonly foes: readonly (readonly [kind: FoeKind, dx: number, dz: number])[] }

export interface Pack extends Point { readonly id: string; /** Já pode haver alguém ali? Sem isto, sempre. */ readonly ready?: () => boolean; readonly foes: Camp['foes'] }
export interface Round { readonly id: string; readonly level: readonly [from: number, to: number]; readonly every: number; readonly life: number; readonly harm: number; readonly gain: number; readonly packs: readonly Pack[] }

/** Até onde o corpo afunda no vau, em metros: a barra da capa molha, e o joelho não. */
export const SINK = 0.24;
/** Altura da água dos riachos. */
const LEVEL = -0.1;
/** O desenho da água corre a 80% da velocidade do leito, e os anéis vão junto com ele. */
const RUN = 0.8;
/** Lado de um pedaço de terreno, em metros: é a unidade do que se monta, se desmonta e se descobre no mapa. */
export const CHUNK = 20;
/** Daqui para cima a ladeira não segura terra, e o que se vê é pedra. */
export const STONY = 1.75;
/** Altura de uma árvore adulta, para saber o que ela tapa. */
const TREE = 4.4;

export class Land {
  readonly id: string;
  readonly streams: Lines;
  readonly roads: Lines;
  readonly bridges: readonly Bridge[];
  readonly marks: readonly Mark[];
  readonly lamps: readonly Point[];
  readonly camps: readonly Camp[];
  readonly rounds: readonly Round[];
  private readonly blocks: readonly Block[];
  private readonly cliffs: readonly Outline[];
  private readonly thickets: readonly Outline[];
  private readonly posts: readonly (Point & { r: number })[];
  /** Todo raso, com nome ou sem: em que riacho, a que altura dele, e quanto se estende. */
  private readonly rasos: readonly { id: number; along: number; half: number }[];
  private readonly plants = new Map<string, readonly Plant[]>();
  readonly relief: Relief | null;
  /** Uma página do diário está por fazer? Quem guarda o diário é o jogo: sem ele, nenhuma está. */
  quests: (id: string) => boolean = () => false;
  readonly crags: readonly Crag[];

  constructor(readonly def: LandDef) {
    this.id = def.id;
    this.cliffs = (def.cliffs ?? []).map(outline);
    this.thickets = (def.thickets ?? []).map(outline);
    const flat = <T extends readonly (readonly [number, number, ...number[]])[]>(points: T) => points.map(([u, v, half = 1, speed = 1]) => { const p = this.at(u, v); return [p.x, p.z, half, speed] as const; });
    this.streams = new Lines(def.streams.map((s) => flat(s.bed)));
    this.roads = new Lines(def.roads.map((r) => flat(r.points)));
    this.marks = def.marks.map(({ at, secret = false, ...m }) => ({ ...m, secret, ...this.at(...at) }));
    this.camps = def.camps.map((c) => { const p = this.at(...c.at); return { id: c.id, ...p, wake: c.wake ?? 6, foes: c.foes.map(([kind, du, dv]) => { const q = this.at(c.at[0] + du, c.at[1] + dv); return [kind, q.x - p.x, q.z - p.z] as const; }) }; });
    this.rounds = (def.rounds ?? []).map(({ packs, ...r }) => ({ ...r, packs: packs.map(({ at, foes, quest, calm }, i) => { const p = this.at(...at); return { id: `${r.id}-${i}`, ...p, ...((quest || calm) && { ready: () => (quest ? this.quests(quest) : !this.quests(calm!)) }), foes: foes.map(([kind, du, dv]) => { const q = this.at(at[0] + du, at[1] + dv); return [kind, q.x - p.x, q.z - p.z] as const; }) }; }) }));
    this.lamps = (def.lamps ?? []).map(([u, v]) => this.at(u, v));
    this.posts = def.posts.map(([u, v, r]) => ({ ...this.at(u, v), r }));
    this.blocks = def.blocks.map(({ at, half, turn = 0 }) => ({ ...this.at(...at), hx: half[0], hz: half[1], cos: Math.cos(turn + Math.PI / 4), sin: Math.sin(turn + Math.PI / 4) }));
    this.rasos = [...def.fords, ...(def.shallows ?? [])].map(({ at, half }) => { const p = this.at(...at), s = this.streams.near(p.x, p.z); return { id: s.id, along: s.along, half }; });
    // A ponte se acerta sozinha: atravessada na água, com o comprimento do riacho ali.
    this.bridges = def.bridges.map(({ at, ...b }) => { const p = this.at(...at), s = this.streams.near(p.x, p.z); return { ...b, x: p.x - s.dz * s.across, z: p.z + s.dx * s.across, dx: s.dz, dz: -s.dx, length: 2 * s.half + 1.7 }; });
    // O que se constrói pede chão plano: cada casa, cada grupo e cada lugar com nome fica num patamar, por cima do que a terra já pede.
    const { relief } = def, level = relief && [
      ...def.blocks.map(({ at, half }) => ({ at, r: Math.hypot(...half) + 0.5, blend: 5 })), ...(def.rounds ?? []).flatMap((r) => r.packs.map(({ at }) => ({ at, r: 4.6, blend: 11 }))), ...def.camps.map(({ at }) => ({ at, r: 3.6, blend: 10 })),
      ...def.marks.filter((m) => m.clear > 0).map(({ at, clear }) => ({ at, r: clear + 0.6, blend: 10 })), ...relief.pads,
    ];
    // De longe basta saber por alto onde passa a água: o vale abre devagar, e a margem certa só importa perto dela.
    const valley = relief && new Lines(def.streams.map((s) => flat(s.bed)), 30, 2.5), bank = (x: number, z: number) => { const far = valley!.near(x, z).edge; return far > 6 ? Math.min(far, Math.max(6, this.pondEdge(x, z))) : this.shore(x, z); };
    // Os morros de pedra ficam à vista das estradas, e longe de tudo o que se construiu, da água e uns dos outros.
    const ways = relief && new Lines(def.roads.map((r) => flat(r.points)), 27, 2), { bounds: b } = def, crags: Crag[] = !relief || !level ? [] : scatter(b, hash, (c) => {
      const { long, wide } = c, mid = c.v - long / 2, reach = Math.hypot(wide, long / 2), at = this.at(c.u, c.v + 2), seen = ways!.near(at.x, at.z).edge;
      if (seen < 1.6 || seen > 24 || c.u < b.u0 + 14 || c.u > b.u1 - 14 || c.v > b.v1 - 14 || c.v - long < b.v0 + 14) return false;
      if ([...level, ...relief.bowls.map(([u, v, r]) => ({ at: [u, v] as Uv, r }))].some((p) => Math.hypot(p.at[0] - c.u, p.at[1] - mid) < p.r + reach + 1.5)) return false;
      for (let u = c.u - wide - 3; u <= c.u + wide + 3; u += 1.5) for (let v = c.v - long - 3; v <= c.v + 5; v += 1.5) { const p = this.at(u, v); if (this.roads.near(p.x, p.z).edge < 1.4 || bank(p.x, p.z) < 13 || def.bare?.(u, v) || this.thicket(u, v).away < 2 || this.posts.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.6)) return false; }
      return true;
    });
    this.crags = crags;
    if (level) for (const c of crags) level.push({ at: [c.u, c.v - c.long / 2], r: Math.hypot(c.wide, c.long / 2) + 1, blend: 9, firm: true });
    this.relief = relief && level ? new Relief({ ...relief, pads: level }, { shore: bank, mass: (u, v) => { const e = this.thicket(u, v); return { deep: -e.away, facing: Number.isFinite(e.away) ? (e.v - v) / (Math.abs(e.away) || 1) : 0 }; }, road: (x, z) => this.roads.near(x, z).edge, from: (x, z) => this.from(x, z), at: (u, v) => this.at(u, v), haze }, CHUNK, crags) : null;
  }

  /** Altura do chão seco num ponto do mundo. */
  rise(x: number, z: number): number { return this.relief?.at(x, z) ?? 0; }
  /** Quanto o chão sobe por metro ali, para o lado mais íngreme. */
  steep(x: number, z: number): number { if (!this.relief) return 0; const s = this.relief.slope(x, z); return Math.hypot(s.x, s.z); }
  slope(x: number, z: number): { x: number; z: number } { return this.relief?.slope(x, z) ?? { x: 0, z: 0 }; }
  at(u: number, v: number): Point { const { x, z } = this.def.origin; return { x: x + (u + v) * HALF, z: z + (v - u) * HALF }; }
  from(x: number, z: number): { u: number; v: number } { const dx = x - this.def.origin.x, dz = z - this.def.origin.z; return { u: (dx - dz) * HALF, v: (dx + dz) * HALF }; }
  inside(x: number, z: number, margin = 0): boolean { const { u, v } = this.from(x, z), b = this.def.bounds; return u > b.u0 + margin && u < b.u1 - margin && v > b.v0 + margin && v < b.v1 - margin; }

  /** Distância até a margem mais perto; negativa dentro d'água. A margem serpenteia de leve, e o lago se junta ao riacho sem quina. */
  shore(x: number, z: number): number {
    const river = this.streams.near(x, z).edge + 0.05 * Math.sin(x * 3.1 + z * 1.7) + 0.035 * Math.sin(x * 5.3 - z * 6.1), { pond } = this.def;
    if (!pond) return river;
    const still = this.pondEdge(x, z);
    if (still > 6) return river;
    const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (still - river)) / 0.35));
    return still + (river - still) * h - 0.35 * h * (1 - h);
  }
  /** O mesmo, só para o lago. */
  pondEdge(x: number, z: number): number {
    const { pond } = this.def;
    if (!pond) return 99;
    const c = this.at(...pond.at), a = (x - c.x) / pond.radiusX, b = (z - c.z) / pond.radiusZ, t = Math.atan2(b, a);
    return (Math.hypot(a, b) / (1 + 0.09 * Math.sin(t * 3 + 0.6) + 0.05 * Math.sin(t * 5 + 2)) - 1) * Math.min(pond.radiusX, pond.radiusZ);
  }

  /** Distância até a rocha mais perto, negativa dentro dela, e o ponto da beira. */
  rock(u: number, v: number): { away: number; u: number; v: number } { return nearest(this.cliffs, u, v); }
  /** O mesmo, até a mata fechada. */
  thicket(u: number, v: number): { away: number; u: number; v: number } { return nearest(this.thickets, u, v); }
  /** Quanto já é neve num ponto do mundo: positivo dentro dela, em metros até a beira. */
  snow(x: number, z: number): number { if (!this.def.snow) return -99; const { u, v } = this.from(x, z); return this.def.snow(u, v); }
  tier(x: number, z: number): Tier | null { const { u, v } = this.from(x, z); return this.def.tier?.(u, v) ?? null; }

  // -------------------------------------------------------------------------------------------------------------- onde se pisa

  /** Numa ponte: quanto falta para a beira dela, para os lados e no comprido. */
  private onBridge(x: number, z: number): { b: Bridge; along: number; across: number } | null {
    for (const b of this.bridges) {
      const px = x - b.x, pz = z - b.z;
      if (Math.abs(px) + Math.abs(pz) > b.length) continue;
      const along = px * b.dx + pz * b.dz, across = px * b.dz - pz * b.dx;
      if (Math.abs(along) < b.length / 2 && Math.abs(across) < b.width / 2 + 0.25) return { b, along, across };
    }
    return null;
  }
  /** Num raso a água bate na canela: dá para passar, mais devagar. */
  wading(x: number, z: number): boolean { return this.shore(x, z) <= 0 && this.fording(x, z); }
  /** Metros que faltam para o fim do raso, seguindo o riacho: positivo dentro dele, contando as duas margens. `way` é para que lado da corrente ele acaba. */
  private within(x: number, z: number): { left: number; way: number; dx: number; dz: number } {
    const s = this.streams.near(x, z), out = { left: -99, way: 1, dx: s.dx, dz: s.dz };
    for (const r of this.rasos) {
      if (r.id !== s.id) continue;
      const far = (s.along - r.along) * s.speed, left = r.half - Math.abs(far);
      if (left > out.left) { out.left = left; out.way = Math.sign(far) || 1; }
    }
    return out;
  }
  private fording(x: number, z: number): boolean { return this.within(x, z).left > 0; }
  /** Quão raso é o riacho num ponto, de 0 (fundo) a 1. É o que a água mostra; o pé vai até onde isto passa de zero. */
  shallow(x: number, z: number): number { return smooth(-1.5, 0.7, this.within(x, z).left + 0.8 * (haze(x * 0.7, z * 0.7, 21) - 0.5)); }
  /** Do que é o chão ali, para quem pisa: tábua de ponte, calçada, terra batida da estrada ou folha caída. */
  underfoot(x: number, z: number): 'madeira' | 'pedra' | 'relva' | 'folha' | 'neve' {
    if (this.onBridge(x, z)) return 'madeira';
    const road = this.roads.near(x, z);
    return road.edge < 0 && /^(calcada|praca)/.test(this.def.roads[road.id]?.material ?? '') ? 'pedra' : this.snow(x, z) > 0 ? 'neve' : road.edge < 0 ? 'relva' : 'folha';
  }
  /** Altura do pé: a do chão, e no vau se afunda aos poucos. */
  floor(x: number, z: number): number { return this.wading(x, z) ? -SINK * Math.min(1, -this.shore(x, z) / 0.5) : this.rise(x, z); }
  /** Para onde a água vai ali, em metros por segundo. */
  flow(x: number, z: number): { dx: number; dz: number } { const s = this.streams.near(x, z); return { dx: s.dx * s.speed * RUN, dz: s.dz * s.speed * RUN }; }
  readonly surface = LEVEL;
  /** Os morros de pedra que tocam o pedaço deste ponto, ou nada: quase sempre nada, e perguntar custa uma conta só. */
  private readonly rocky = new Map<number, readonly Crag[] | null>();
  private cragsAt(x: number, z: number): readonly Crag[] | null {
    if (!this.crags.length) return null;
    const i = Math.floor(x / CHUNK), j = Math.floor(z / CHUNK), key = i * 100003 + j;
    let all = this.rocky.get(key);
    if (all === undefined) { const m = this.from((i + 0.5) * CHUNK, (j + 0.5) * CHUNK), near = this.crags.filter((c) => spans(c, m.u, m.v, CHUNK * 0.72 + 1.5)); this.rocky.set(key, (all = near.length ? near : null)); }
    return all;
  }
  /** Há um penhasco entre os dois? Então nenhum alcança o outro. */
  parted(a: Point, b: Point): boolean {
    if (!this.crags.length) return false;
    const p = this.from(a.x, a.z), q = this.from(b.x, b.z), far = Math.hypot(q.u - p.u, q.v - p.v), n = Math.min(40, Math.ceil(far / 0.5)), near = this.crags.filter((c) => spans(c, (p.u + q.u) / 2, (p.v + q.v) / 2, far / 2));
    for (let i = 1; i < n && near.length; i++) { const u = p.u + ((q.u - p.u) * i) / n, v = p.v + ((q.v - p.v) * i) / n; if (near.some((c) => hold(c, u, v, 0))) return true; }
    return false;
  }
  /** O ponto permitido mais perto de `to` para um corpo de raio `r`. `leap` é a investida: passa por cima do vão de uma ponte quebrada. */
  stand(to: Point, r: number, leap = false): Point {
    let { x, z } = to;
    const { bounds: b } = this.def, edge = this.from(x, z), u = Math.min(b.u1 - r, Math.max(b.u0 + r, edge.u)), v = Math.min(b.v1 - r, Math.max(b.v0 + r, edge.v));
    if (u !== edge.u || v !== edge.v) ({ x, z } = this.at(u, v));
    const need = 0.3, wet = this.shore(x, z);
    if (wet < need) {
      const on = this.onBridge(x, z);
      if (on) {
        // Entre os corrimões; e, com o vão aberto, até a última tábua.
        const side = Math.max(0, on.b.width / 2 - r * 0.6), across = Math.min(side, Math.max(-side, on.across)), lip = on.b.gap / 2 + 0.12;
        let along = on.along;
        // Quem parou no ar escorrega para o lado mais perto, em vez de saltar para lá.
        if (on.b.gap && !leap && Math.abs(along) < lip) along += Math.sign(along || 1) * Math.min(0.14, lip - Math.abs(along));
        x = on.b.x + on.b.dx * along + on.b.dz * across;
        z = on.b.z + on.b.dz * along - on.b.dx * across;
        return { x, z };
      }
      // A faixa vale já na margem: se só valesse dentro d'água, a beira o empurraria de volta antes de ele se molhar.
      const raso = this.within(x, z);
      // Quem desce o riacho por dentro do raso para onde ele afunda, em vez de ser jogado para a margem.
      if (raso.left <= 0 && raso.left > -0.9 && wet < -0.35) { const back = raso.way * (raso.left - 0.06); x += raso.dx * back; z += raso.dz * back; }
      else if (raso.left <= 0) {
        const e = 0.05, gx = this.shore(x + e, z) - this.shore(x - e, z), gz = this.shore(x, z + e) - this.shore(x, z - e), l = Math.hypot(gx, gz) || 1;
        x += (gx / l) * (need - wet);
        z += (gz / l) * (need - wet);
      }
    }
    for (const wall of [this.cliffs, this.thickets]) {
      if (!wall.length) continue;
      const p = this.from(x, z), c = nearest(wall, p.u, p.v);
      if (c.away < r) {
        const du = (p.u - c.u) * Math.sign(c.away || 1), dv = (p.v - c.v) * Math.sign(c.away || 1), l = Math.hypot(du, dv);
        // Em cima da linha não há para que lado empurrar: para quem olha.
        ({ x, z } = l > 1e-4 ? this.at(c.u + (du / l) * r, c.v + (dv / l) * r) : this.at(c.u, c.v + r));
      }
    }
    const rocks = this.cragsAt(x, z);
    if (rocks) { const p = this.from(x, z); for (const c of rocks) { const q = hold(c, p.u, p.v, r); if (q) { ({ x, z } = this.at(q.u, q.v)); break; } } }
    for (const c of this.blocks) {
      const px = x - c.x, pz = z - c.z, a = px * c.cos - pz * c.sin, d = px * c.sin + pz * c.cos, ox = c.hx + r - Math.abs(a), oz = c.hz + r - Math.abs(d);
      if (ox <= 0 || oz <= 0) continue;
      const na = ox < oz ? a + Math.sign(a || 1) * ox : a, nd = ox < oz ? d : d + Math.sign(d || 1) * oz;
      x = c.x + na * c.cos + nd * c.sin;
      z = c.z - na * c.sin + nd * c.cos;
    }
    const push = (px: number, pz: number, need: number) => { const d = Math.hypot(x - px, z - pz); if (d < need && d > 1e-4) { x = px + ((x - px) / d) * need; z = pz + ((z - pz) / d) * need; } };
    for (const p of this.posts) push(p.x, p.z, p.r + r);
    const i = Math.floor(x / CHUNK), j = Math.floor(z / CHUNK), fx = x / CHUNK - i, fz = z / CHUNK - j;
    for (let a = fx < 0.1 ? -1 : 0; a <= (fx > 0.9 ? 1 : 0); a++) for (let c = fz < 0.1 ? -1 : 0; c <= (fz > 0.9 ? 1 : 0); c++) for (const p of this.flora(i + a, j + c)) if (p.solid) push(p.x, p.z, p.solid + r);
    return { x, z };
  }

  // ---------------------------------------------------------------------------------------------------------------- o que nasce

  /** Cabe aqui algo de altura `h`, sem cair na água, na estrada, num marco nem numa construção? */
  private room(x: number, z: number, h: number, margin: number): boolean {
    const { u, v } = this.from(x, z);
    if (this.def.bare?.(u, v) || (this.def.cliffs && this.rock(u, v).away < margin + 0.6)) return false;
    if (h > 0.3 && this.def.tame?.(u, v)) return false;
    if (this.shore(x, z) < margin * 0.6 || this.roads.near(x, z).edge < margin) return false;
    for (const m of this.marks) if (Math.hypot(x - m.x, z - m.z) < m.clear + margin) return false;
    // Num posto de caça o mato fica, e o que atrapalha a luta não.
    if (h > 0.3) for (const r of this.rounds) for (const p of r.packs) if (Math.hypot(x - p.x, z - p.z) < GLADE + margin) return false;
    for (const b of this.bridges) if (Math.hypot(x - b.x, z - b.z) < b.length / 2 + margin + 0.6) return false;
    for (const f of this.def.fords) { const p = this.at(...f.at); if (Math.hypot(x - p.x, z - p.z) < 3 + margin) return false; }
    // Na beira de um raso só fica o que se pisa: a entrada é larga e se vê de longe.
    if (h > 0.3 && this.def.shallows && this.shore(x, z) < 1.7 + margin && this.fording(x, z)) return false;
    for (const c of this.blocks) { const px = x - c.x, pz = z - c.z; if (Math.abs(px * c.cos - pz * c.sin) < c.hx + margin && Math.abs(px * c.sin + pz * c.cos) < c.hz + margin) return false; }
    for (const p of this.posts) if (Math.hypot(x - p.x, z - p.z) < p.r + margin) return false;
    // Uma copa não pode tapar a estrada que passa atrás dela.
    if (h > 1.5) for (let k = 1; k <= h * 1.35; k += 0.9) if (this.roads.near(x - k * HALF, z - k * HALF).edge < 0.2) return false;
    // E no alto de um morro ela aparece mais em cima na tela: tapa mais longe, e o que não pode sumir é também o lugar com nome.
    if (h > 1.5 && this.relief) {
      const foot = this.rise(x, z), named = this.marks.filter((m) => m.clear > 0 && Math.abs(m.x - x) + Math.abs(m.z - z) < 32);
      for (let k = 1; k <= (h + 9) * 1.35; k += 1.2) {
        const px = x - k * HALF, pz = z - k * HALF;
        if (!(this.roads.near(px, pz).edge < 0.2) && !named.some((m) => Math.hypot(px - m.x, pz - m.z) < m.clear * 0.8)) continue;
        const up = foot - this.rise(px, pz);
        if (up > 0.4 && k <= (h + up) * 1.35) return false;
      }
    }
    return true;
  }
  /** Quanto um ponto já está dentro da mata fechada, ou além da beira da terra: negativo onde se anda. */
  shut(x: number, z: number): number { const { u, v } = this.from(x, z), b = this.def.bounds; return Math.max(b.u0 - u, u - b.u1, b.v0 - v, v - b.v1, this.thickets.length ? -nearest(this.thickets, u, v).away : -99); }
  /** Tudo o que nasce num pedaço. A mesma conta dá sempre a mesma mata. */
  flora(i: number, j: number): readonly Plant[] {
    const known = this.plants.get(`${i},${j}`);
    if (known) return known;
    for (const job = this.sowing(i, j); ; ) { const step = job.next(); if (step.done) return step.value; }
  }
  /** Já se sabe o que nasce neste pedaço? */
  sown(i: number, j: number): boolean { return this.plants.has(`${i},${j}`); }
  /** O mesmo, com uma pausa a cada fila: quem monta o terreno andando não pode parar o quadro para plantar uma mata. */
  *sowing(i: number, j: number): Generator<void, readonly Plant[]> {
    const key = `${i},${j}`, known = this.plants.get(key);
    if (known) return known;
    const out: Plant[] = [], x0 = i * CHUNK, z0 = j * CHUNK, mid = this.from(x0 + CHUNK / 2, z0 + CHUNK / 2), { bounds: b } = this.def;
    if (mid.u > b.u0 - CHUNK * 1.8 && mid.u < b.u1 + CHUNK * 1.8 && mid.v > b.v0 - CHUNK * 1.8 && mid.v < b.v1 + CHUNK * 1.8) {
      // Uma chance por quadrado de uma grade, deslocada ao acaso: espalha sem amontoar.
      const { def } = this, from = (x: number, z: number) => this.from(x, z);
      function* sow(side: number, salt: number, put: (x: number, z: number, luck: (k: number) => number, wood: number) => void): Generator<void, void> {
        const n = Math.round(CHUNK / side), s = CHUNK / n;
        for (let a = 0; a < n; a++) {
          for (let c = 0; c < n; c++) {
            const ga = i * n + a, gc = j * n + c, luck = (k: number) => hash(ga, gc, salt + k), x = (ga + 0.15 + 0.7 * luck(1)) * s, z = (gc + 0.15 + 0.7 * luck(2)) * s, p = from(x, z);
            put(x, z, luck, Math.min(1, Math.max(0, def.wood(p.u, p.v))));
          }
          yield;
        }
      }
      const base = { turn: 0, size: 1, seed: 0, solid: 0 };
      yield* sow(3.4, 10, (x, z, q, wood) => { const shut = this.shut(x, z) > 0.4; if (q(3) < (shut ? 0.94 : 0.06 + 0.86 * wood) && this.room(x, z, TREE, 1.25) && this.steep(x, z) < 0.75) { const size = 0.86 + 0.42 * q(4); out.push({ ...base, kind: 'arvore', x, z, turn: q(5) * 6.28, size, seed: Math.floor(q(6) * 997), solid: 0.24 * size }); } });
      const clear = (x: number, z: number, d: number) => out.every((p) => p.kind !== 'arvore' || Math.hypot(p.x - x, p.z - z) > d);
      yield* sow(4, 40, (x, z, q, wood) => { if (q(3) > 0.3 + 0.34 * wood || !this.room(x, z, 0.6, 0.55) || this.steep(x, z) > 1.1 || !clear(x, z, 0.9)) return; const rock = q(7) < 0.36, size = rock ? 0.36 + 0.34 * q(4) : 0.42 + 0.16 * q(4); out.push({ ...base, kind: rock ? 'pedra' : 'moita', x, z, turn: q(5) * 6.28, size, seed: Math.floor(q(6) * 997), solid: rock ? size * 0.95 : 0 }); });
      yield* sow(2.5, 70, (x, z, q) => { if (q(3) > 0.46 || !this.room(x, z, 0.2, 0.15) || this.steep(x, z) > 1) return; const k = q(7); out.push({ ...base, kind: k < 0.16 ? 'flor' : k < 0.3 ? 'seixo' : 'capim', x, z, turn: q(5) * 6.28, size: 0.26 + 0.14 * q(4), seed: Math.floor(q(6) * 997) }); });
    }
    this.plants.set(key, out);
    return out;
  }

  mark(id: string): Mark { const m = this.marks.find((k) => k.id === id); if (!m) throw new Error(`A terra "${this.id}" não tem o marco "${id}"`); return m; }
}
