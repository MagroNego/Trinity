/**
 * A Cisterna Afogada: a família enterrou um riacho para a colheita nunca ter sede. A água tem duas alturas, e cada uma abre um caminho e fecha
 * outro: cheia, a balsa vira ponte e o tanque não deixa passar; vazia, desce-se ao fundo e a balsa encalha.
 *
 * No fundo há um ralo, e atrás dele a parte de quem já morava ali: a casa dos atlantes, e a nascente. Na bacia dela a água também tem duas alturas, e duas comportas que a mandam embora por
 * um instante.
 */
import { type BurrowDef, Delved, type HiddenPart } from './burrow';
import type { Point, Round, Tier } from './land';

/** O fundo do tanque, a água baixa e a água alta, em metros; o passeio é zero. */
export const PIT = -1, LOW = -0.78, HIGH = -0.13;
/** Segundos que a água leva de uma altura à outra. */
const FLOW = 3.4;
/** O fundo dos espelhos d'água de baixo. */
export const POOL = PIT - 0.28;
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
  /** O ralo, na parede do tanque: por onde se passa quando a água desce. */
  drain: [3, 17, 1, 3],
  /** A bacia da nascente, e as duas comportas dela, uma de cada lado. */
  basin: [-49, 36, 16, 14], sluices: [[-30, 33.4], [-53, 52.6]],
  /** Embaixo: arcas, colunas, luzes, espelhos d'água rasos, e as conchas onde eles moravam. */
  chests: { 'cis-ralo': [-4.5, 10.6], 'cis-viveiro': [-37, -6.6], 'cis-nascente': [-54.4, 33] },
  deepPillars: [[-23.5, 13.6], [-23.5, 21.6], [-14, 13.6], [-14, 21.6], [-39, 11.4], [-39, 20.4], [-52.6, 41], [-52.6, 47], [-29.4, 41], [-29.4, 47]],
  deepLamps: [[1.4, 16.5], [-18.6, 10.8], [-26.4, 24.6], [-11, 24.6], [-29.4, -9.2], [-12, -9.2], [-20, 2.6], [-43.4, 8.8], [-35, 23.2], [-39.4, 27], [-55.2, 30.8], [-41, 30.8], [-27.6, 30.8], [-55.2, 54.8], [-41, 54.6], [-27.6, 54.8]],
  pools: [[-21, 15, 5, 5], [-27, -6, 5, 5], [-18, -8, 5, 4]],
  shells: [[-28.4, -8.4, 1.5], [-20.4, -8.6, 1.8], [-12.2, -4, 1.4], [-28.6, 1.4, 1.2], [-43, 14.6, 1.3], [-26, 17.6, 1.1]],
} as const satisfies Record<string, unknown> & { ramps: readonly { at: Rect; axis: 'i' | 'j'; top: 'começo' | 'fim' }[] };

/** A parte de baixo, toda na altura do fundo do tanque: o ralo, as eclusas, o viveiro, a antessala e a nascente. */
const DEEP: readonly Rect[] = [CISTERN.drain, [-9, 17, 12, 3], [-27, 10, 18, 16], [-20, 4, 3, 6], [-30, -10, 20, 14], [-34, 15, 7, 3], [-44, 8, 10, 16], [-41, 24, 4, 6], [-56, 30, 30, 26]];
/** As duas salas atrás de parede falsa: uma no corredor do ralo, outra no fundo do viveiro. */
export const CISTERN_ZONES: Readonly<Record<'cis-ralo' | 'cis-viveiro', HiddenPart>> = {
  'cis-ralo': { rects: [[-5, 14, 2, 3], [-8, 9, 7, 5]], face: [-4, 17.3] },
  'cis-viveiro': { rects: [[-32, -6, 2, 2], [-40, -9, 8, 7]], face: [-29.7, -5] },
};
export type CisternZone = keyof typeof CISTERN_ZONES;
/** A bacia: segundos para esvaziar, quanto tempo ela fica vazia, e para encher de novo. Uma comporta usada emperra até girarem a outra. */
const DEEP_TIER: Tier = { life: 2.7, harm: 2, gain: 2.2, nerve: 2.5 };
export const BASIN = { drain: 1.5, dry: 9, fill: 2.6, low: PIT - 2.1, high: PIT - 0.16 } as const;

const def: BurrowDef = {
  id: 'cisterna', origin: { x: 1600, z: -900 },
  rects: [[26, 24, 8, 8], [22, 26, 4, 3], [4, 14, 18, 18], [2, 29, 2, 3], [-6, 26, 8, 7], [9, 11, 3, 3], [4, 0, 14, 11], CISTERN.canal, [22, 0, 8, 8], [26, 8, 3, 16], ...DEEP],
  posts: [...CISTERN.pillars.map(([i, j]) => [i, j, 0.62] as const), [CISTERN.wheels[0][0], CISTERN.wheels[0][1] - 1.1, 0.7], [CISTERN.wheels[1][0], CISTERN.wheels[1][1] - 1.1, 0.7], [CISTERN.chest[0], CISTERN.chest[1] - 0.8, 0.6],
    ...CISTERN.deepPillars.map(([i, j]) => [i, j, 0.62] as const), ...Object.values(CISTERN.chests).map(([i, j]) => [i, j - 0.8, 0.6] as const), ...CISTERN.sluices.map(([i, j]) => [i, j - 1.1, 0.7] as const), ...CISTERN.shells.map(([i, j, r]) => [i, j, r * 0.8] as const)],
  camps: [
    { id: 'cis-passeio', at: [20.4, 18.4], wake: 7.5, foes: [['atlante', 0, -1.6], ['atlante', 0, 1]] },
    { id: 'cis-roda', at: [-2, 30], wake: 6.5, foes: [['bruto', -1.4, 0.6], ['guerreiro', 1, -1.6], ['guerreiro', 1.4, 1.2]] },
    { id: 'cis-fundo', at: [10.4, 22.6], wake: 6.4, foes: [['atlante', -1.6, 0], ['atlante', 0.8, 1.8], ['mareante', -0.4, 3.4], ['atlante', 1.6, -1]] },
    { id: 'cis-sala', at: [11, 5], wake: 6.6, foes: [['bruto', 0, 0], ['atlante', 3.4, 1.6], ['mareante', -3.4, 2], ['atlante', 1.6, -2.4]] },
  ],
};

export class Cistern extends Delved<CisternZone> {
  /** Para onde a água vai: 1 é cheia, 0 é vazia. */
  want = 1;
  /** Onde ela está agora. */
  level = 1;
  /** O portão da volta só abre por dentro. */
  gate = false;
  /** Há quanto tempo a comporta foi girada; negativo, a bacia está cheia. E qual foi a última. */
  private spill = -1;
  private last = -1;
  readonly rounds: readonly Round[];
  constructor() {
    super(def, CISTERN_ZONES);
    const pack = (id: string, at: readonly [number, number], foes: Round['packs'][number]['foes']) => ({ id, ...this.at(...at), foes });
    this.rounds = [
      // A casa deles. Em cada grupo há quem segure a maré.
      { id: 'eclusas', level: [14, 18], every: 20, life: 2.1, harm: 1.3, gain: 0.9, packs: [
        pack('eclusas-0', [-18.5, 23], [['atlante', 0, 0], ['atlante', -2.4, 0.6], ['atlante', 2.4, 0.4], ['mareante', 0.2, -2.6], ['atlante', 0, 2.6]]),
        pack('eclusas-1', [-22, -2.4], [['atlante', -2, 0], ['atlante', 2, 0.4], ['mareante', -1.4, -3], ['mareante', 1.8, -3], ['atlante', 0, 2.4]]),
        pack('eclusas-2', [-39, 15.8], [['atlante', 0, 0], ['atlante', -2.2, 1.6], ['atlante', 2.2, 1.6], ['mareante', 0, -2.8], ['atlante', 0, 3.4]]),
      ] },
      // Ele nada em roda na bacia. Quem o deita tem cinco minutos antes de a nascente trazer outro.
      { id: 'nascente', level: [17, 20], every: 300, life: 1, harm: 1, gain: 1, packs: [pack('nascente-0', [-41, 43], [['leviata', 0, 0]])] },
    ];
  }

  /** O que há nesta célula, além de chão. */
  private wetAt(i: number, j: number): 'tanque' | 'balsa' | 'canal' | 'bacia' | null { return within(i, j, CISTERN.tank) ? 'tanque' : within(i, j, CISTERN.raft) ? 'balsa' : within(i, j, CISTERN.canal) ? 'canal' : within(i, j, CISTERN.basin) ? 'bacia' : null; }
  /** É da parte de baixo? Aqui conta também o que está atrás das paredes falsas. */
  deep(i: number, j: number): boolean { return i < 4 && !within(i, j, CISTERN.basin) && (DEEP.some((r) => within(i, j, r)) || !!this.zone(i, j)); }
  get empty(): boolean { return this.level < 0.06; }
  get full(): boolean { return this.level > 0.97; }
  /** Embaixo os números já são os de lá: o que endurece os grupos de cima não se soma. */
  tier(x: number, z: number): Tier | null { return this.below({ x, z }) ? DEEP_TIER : null; }
  /** Quem está aqui passou pelo ralo? */
  below({ x, z }: Point): boolean { return this.deep(Math.floor(x - this.def.origin.x), Math.floor(z - this.def.origin.z)); }
  /** Está na parte de baixo, contando a nascente? É o que só se vê de lá. */
  under({ x, z }: Point): boolean { const [i, j] = this.grid({ x, z }), a = Math.floor(i), b = Math.floor(j); return this.deep(a, b) || this.wetAt(a, b) === 'bacia'; }
  override open(i: number, j: number): boolean {
    if (!super.open(i, j)) return false;
    const wet = this.wetAt(i, j);
    if (wet) return wet === 'tanque' ? this.empty : wet === 'balsa' && this.full;
    if (within(i, j, CISTERN.drain)) return this.empty;
    return this.gate || !within(i, j, CISTERN.gate);
  }
  /** Gira uma roda. */
  turn(): void { this.want = this.want > 0.5 ? 0 : 1; }
  /** Volta ao que era quando ninguém tinha mexido em nada. */
  reset(gate: boolean, broken: readonly string[] = []): void { this.want = this.level = 1; this.gate = gate; this.spill = this.last = -1; this.recall(broken); }
  update(dt: number): boolean {
    if (this.level === this.want) return false;
    this.level += Math.sign(this.want - this.level) * Math.min(Math.abs(this.want - this.level), dt / FLOW);
    return true;
  }
  /** Altura da água agora. Freia nas duas pontas. */
  get surface(): number { const k = this.level * this.level * (3 - 2 * this.level); return LOW + (HIGH - LOW) * k; }

  // ------------------------------------------------------------------------------------------------------------ a nascente
  /** A bacia está sem água: quem mora nela não tem onde se esconder. */
  get dry(): boolean { return this.spill >= BASIN.drain && this.spill < BASIN.drain + BASIN.dry; }
  /** Quanto falta para a água voltar. */
  get left(): number { return this.dry ? BASIN.drain + BASIN.dry - this.spill : 0; }
  /** Altura da água na bacia, de 0 a 1. */
  get pool(): number { const { drain, dry, fill } = BASIN, t = this.spill; return t < 0 ? 1 : t < drain ? 1 - t / drain : t < drain + dry ? 0 : Math.min(1, (t - drain - dry) / fill); }
  /** Quanto cada comporta já girou, para quem a desenha. */
  turned(k: number): number { return this.last === k && this.spill >= 0 ? 1 - this.pool : 0; }
  /** Gira uma comporta. Falso, se a água ainda não voltou, ou se foi ela a última. */
  sluice(k: number): 'gira' | 'cheia' | 'presa' { if (this.spill >= 0) return 'cheia'; if (this.last === k) return 'presa'; this.last = k; this.spill = 0; return 'gira'; }
  /** O tempo da bacia. São as regras que o andam: sem tela, ela também enche. */
  tick(dt: number): void { if (this.spill < 0) return; this.spill += dt; if (this.spill >= BASIN.drain + BASIN.dry + BASIN.fill) this.spill = -1; }
  /** Onde quem vive na bacia fica, de frente para `to`: rente à beira, por dentro; ou, sem água, com o peito na pedra. */
  berth(to: Point): Point {
    const [bi, bj, w, d] = CISTERN.basin, inset = this.dry ? -1.5 : 1.15, i = to.x - this.def.origin.x, j = to.z - this.def.origin.z, a = Math.min(bi + w - inset, Math.max(bi + inset, i)), b = Math.min(bj + d - inset, Math.max(bj + inset, j)), out = [a - bi - inset, bi + w - inset - a, b - bj - inset, bj + d - inset - b], k = out.indexOf(Math.min(...out));
    // Sempre numa das quatro beiras: a mais perto de quem ele olha.
    return this.at(k === 0 ? bi + inset : k === 1 ? bi + w - inset : a, k === 2 ? bj + inset : k === 3 ? bj + d - inset : b);
  }

  private grid({ x, z }: Point): readonly [number, number] { return [x - this.def.origin.x, z - this.def.origin.z]; }
  /** Altura do chão num ponto da grade, com as rampas. */
  depth(i: number, j: number): number {
    for (const { at, axis, top } of CISTERN.ramps) if (within(i, j, at)) { const k = axis === 'i' ? (i - at[0]) / at[2] : (j - at[1]) / at[3]; return PIT * (top === 'fim' ? 1 - k : k); }
    const a = Math.floor(i), b = Math.floor(j), wet = this.wetAt(a, b);
    if (wet === 'bacia') return PIT;
    if (this.deep(a, b)) return CISTERN.pools.some((r) => within(a, b, r)) ? POOL : PIT;
    return wet === 'balsa' ? (this.full ? 0 : PIT) : wet ? PIT : 0;
  }
  override floor(x: number, z: number): number { const [i, j] = this.grid({ x, z }); return this.depth(i, j); }
  /** Negativo onde há água por cima do chão. */
  shore(x: number, z: number): number { const [i, j] = this.grid({ x, z }); const a = Math.floor(i), b = Math.floor(j), wet = this.wetAt(a, b); return wet === 'bacia' ? -1 : wet && wet !== 'balsa' ? this.depth(i, j) - this.surface : this.deep(a, b) && this.depth(i, j) === POOL ? -0.2 : 1; }
  wading(x: number, z: number): boolean { return this.shore(x, z) < 0; }
  /** Enchendo ou vazando, a água corre para o ralo; parada, quase não anda. */
  flow(): { dx: number; dz: number } { const k = this.level === this.want ? 0.12 : 0.7; return { dx: -0.8 * k, dz: -0.6 * k }; }
}
export const cisterna = new Cistern();
// Os afogados só acordam com o tanque vazio.
for (const c of cisterna.camps) if (c.id === 'cis-fundo') c.ready = () => cisterna.empty;
