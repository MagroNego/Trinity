/**
 * O que cada herdeiro pede antes de lutar: ceifar mais do que o Simão, abrir as três comportas da Lídia antes de a primeira fechar, e levar uma brasa pelo vento até o Abel.
 * Aqui é só a conta, sem desenho. Os lugares estão em `src/world/heirs.ts`, e o que se vê, em `src/game/realms/palco.ts`.
 */
import type { Land, Point } from '../world/land';
import { EMBERS, GATES, HARVEST, type HeirId, STANDS } from '../world/heirs';
import type { Foe, Sweep } from './rules';

export const TASK = {
  /** Largura de um feixe; a que distância o Simão corta, e quanto o gesto dele leva até a lâmina passar; e até onde se pode sair do campo. */
  harvest: { sheaf: 0.4, reach: 1.5, swing: 0.2, left: 17 },
  /** Quanto uma comporta fica aberta. */
  gates: { open: 8.6 },
  /**
   * A brasa. `whole` é o fôlego dela; por segundo ela perde `still` parada na mão em concha, `walk` andando e `run` correndo. O vento sopra por `gust` segundos a cada `every`, e avisa `warn` antes:
   * nele, quem anda perde `blown` por segundo, e quem para não perde quase nada. `touch` é a que distância um braseiro pega.
   */
  ember: { whole: 5.5, still: 0.25, walk: 0.9, run: 1.7, every: 3.5, warn: 0.8, gust: 1.3, blown: 8, touch: 1.5 },
} as const;

export type TaskEvent =
  | { readonly type: 'comeca'; readonly id: HeirId } | { readonly type: 'corta'; readonly mine: boolean; readonly x: number; readonly z: number }
  | { readonly type: 'abre'; readonly gate: number; readonly x: number; readonly z: number } | { readonly type: 'acende'; readonly at: number; readonly x: number; readonly z: number }
  | { readonly type: 'vento'; readonly how: 'avisa' | 'sopra' } | { readonly type: 'apaga' } | { readonly type: 'fecha'; readonly id: HeirId } | { readonly type: 'falha'; readonly id: HeirId };

interface Running {
  readonly id: HeirId;
  /** Quanto resta: segundos nas comportas, fôlego na brasa. */
  left: number;
  whole: number;
  /** De quem é cada feixe: 0 em pé, 1 do herói, 2 do Simão. */
  readonly cut: (0 | 1 | 2)[];
  /** Quais comportas estão abertas. */
  readonly open: boolean[];
  /** Até que braseiro a brasa já chegou, e se ele a leva na mão. Sem ela, é voltar e pegar de novo. */
  stop: number;
  held: boolean;
  /** O relógio do vento, e em que ponto dele se está. */
  wind: number;
  blow: 'calmo' | 'avisa' | 'sopra';
}
/** O que o desenho lê. Quem preenche é o jogo. */
export const TASKS: { state: Tasks | null; done: (id: HeirId) => boolean } = { state: null, done: () => false };

export class Tasks {
  now: Running | null = null;
  readonly wheat: readonly Point[];
  readonly gates: readonly Point[];
  readonly embers: readonly Point[];
  constructor(land: Land) {
    const [au, av] = STANDS[0]!.at;
    this.wheat = HARVEST.map(([u, v]) => land.at(au + u, av + v));
    this.gates = GATES.map((g) => land.at(...g.at));
    this.embers = EMBERS.map((e) => land.at(...e));
  }
  begin(id: HeirId): TaskEvent[] {
    if (this.now) return [];
    this.now = { id, left: id === 'lidia' ? TASK.gates.open : TASK.ember.whole, whole: id === 'lidia' ? TASK.gates.open : TASK.ember.whole, cut: this.wheat.map(() => 0), open: this.gates.map(() => false), stop: 0, held: false, wind: 0, blow: 'calmo' };
    return [{ type: 'comeca', id }];
  }
  /** Larga a que está correndo, sem contar como falha. */
  drop(): void { this.now = null; }
  /** O placar da colheita. */
  get score(): readonly [mine: number, his: number] { const { cut } = this.now ?? { cut: [] }; return [cut.filter((c) => c === 1).length, cut.filter((c) => c === 2).length]; }
  /** Gira a comporta `i`. */
  turn(i: number): TaskEvent[] {
    const now = this.now;
    if (now?.id !== 'lidia' || now.open[i] !== false) return [];
    // O relógio é o da primeira: é ela que fecha antes.
    if (!now.open.includes(true)) now.left = now.whole;
    now.open[i] = true;
    const { x, z } = this.gates[i]!, out: TaskEvent[] = [{ type: 'abre', gate: i, x, z }];
    if (!now.open.includes(false)) { this.now = null; out.push({ type: 'fecha', id: 'lidia' }); }
    return out;
  }
  /** `pace` é a que velocidade ele vai, em metros por segundo, e `hurt`, se acabou de apanhar. */
  update(dt: number, hero: Point, { sweeps, rival, pace, running, hurt }: { sweeps: readonly Sweep[]; rival: Foe | null; pace: number; running: boolean; hurt: boolean }): TaskEvent[] {
    const now = this.now;
    if (!now) return [];
    if (now.id === 'simao') return this.reap(now, dt, hero, sweeps, rival);
    if (now.id === 'lidia') {
      if (!now.open.includes(true)) return [];
      now.left -= dt;
      if (now.left > 0) return [];
      now.open.fill(false);
      now.left = now.whole;
      return [{ type: 'falha', id: 'lidia' }];
    }
    return this.carry(now, dt, hero, pace, running, hurt);
  }
  private reap(now: Running, dt: number, hero: Point, sweeps: readonly Sweep[], rival: Foe | null): TaskEvent[] {
    const out: TaskEvent[] = [], T = TASK.harvest, half = this.wheat.length / 2, take = (i: number, mine: boolean) => { now.cut[i] = mine ? 1 : 2; out.push({ type: 'corta', mine, x: this.wheat[i]!.x, z: this.wheat[i]!.z }); };
    for (const s of sweeps) this.wheat.forEach((p, i) => {
      if (now.cut[i]) return;
      const x = p.x - s.x, z = p.z - s.z, far = Math.hypot(x, z) - T.sheaf, off = Math.atan2(x, z) - s.heading;
      if (far > s.reach || (far > 0.3 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > s.arc + 0.12)) return;
      take(i, true);
    });
    if (rival) {
      // Ele vai sempre ao feixe em pé mais perto, e no meio do gesto a lâmina passa.
      const { mime = 0 } = rival;
      if (mime > 0 && mime - dt <= T.swing && mime > T.swing) this.wheat.forEach((p, i) => { if (!now.cut[i] && Math.hypot(p.x - rival.x, p.z - rival.z) < T.reach) take(i, false); });
      const next = this.wheat.map((p, i) => ({ p, i, d: Math.hypot(p.x - rival.x, p.z - rival.z) })).filter((o) => !now.cut[o.i]).sort((a, b) => a.d - b.d)[0];
      // Passada a lâmina, ele já sai para o seguinte.
      if (mime <= T.swing) rival.chore = next?.p ?? null;
    }
    const [mine, his] = this.score, over = (won: boolean) => { if (rival) rival.chore = null; this.now = null; out.push({ type: won ? 'fecha' : 'falha', id: 'simao' }); return out; };
    if (mine > half || (!now.cut.includes(0) && mine > his)) return over(true);
    const home = this.wheat[Math.floor(half)]!;
    return his >= half || !now.cut.includes(0) || Math.hypot(hero.x - home.x, hero.z - home.z) > T.left ? over(false) : out;
  }
  private carry(now: Running, dt: number, hero: Point, pace: number, running: boolean, hurt: boolean): TaskEvent[] {
    const T = TASK.ember, out: TaskEvent[] = [], close = (i: number) => { const p = this.embers[i]!; return Math.hypot(p.x - hero.x, p.z - hero.z) < T.touch; };
    now.wind = (now.wind + dt) % T.every;
    const was = now.blow;
    now.blow = now.wind > T.every - T.gust ? 'sopra' : now.wind > T.every - T.gust - T.warn ? 'avisa' : 'calmo';
    if (now.blow !== was && now.blow !== 'calmo' && now.held) out.push({ type: 'vento', how: now.blow });
    if (!now.held) {
      if (close(now.stop)) { now.held = true; now.left = now.whole; now.wind = 0; const { x, z } = this.embers[now.stop]!; out.push({ type: 'acende', at: now.stop, x, z }); }
      return out;
    }
    const still = pace < 0.6;
    now.left -= dt * (now.blow === 'sopra' ? (still ? T.still : T.blown) : still ? T.still : running ? T.run : T.walk);
    if (hurt) now.left = 0;
    if (now.stop + 1 < this.embers.length && close(now.stop + 1)) {
      const { x, z } = this.embers[++now.stop]!;
      now.left = now.whole;
      out.push({ type: 'acende', at: now.stop, x, z });
      if (now.stop === this.embers.length - 1) { this.now = null; out.push({ type: 'fecha', id: 'abel' }); return out; }
    }
    if (now.left <= 0) { now.held = false; now.left = now.whole; out.push({ type: 'apaga' }); }
    return out;
  }
}
