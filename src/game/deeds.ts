/** As provas da terra: a conta de cada uma, sem desenho nenhum. Onde ficam e que forma têm está em `src/world/deeds.ts`. */
import { type Deed, deedOf, DEEDS, flight, type Poste, type Seara } from '../world/deeds';
import type { Land, Point } from '../world/land';
import type { Sweep } from './rules';

/** Quanto cada uma dá, para sempre: a seara, de vida; o poste, de lua. */
export const REWARD = { seara: 10, poste: 6 } as const;
/** Largura de um feixe; a que distância se pega a chama; e o fôlego que se tem até a próxima parada: segundos, mais os metros divididos por isto. */
export const REAP = { sheaf: 0.4 } as const, CHASE = { touch: 1.5, breath: 0.8, pace: 8.4, home: 1 } as const;
/** Longe assim, ele desistiu. */
const LEFT = 16;

export type DeedEvent =
  | { readonly type: 'comeca'; readonly deed: Deed } | { readonly type: 'ceifa'; readonly deed: Seara; readonly sheaf: number; readonly x: number; readonly z: number }
  | { readonly type: 'pega'; readonly deed: Poste; readonly at: Point; readonly next: Point } | { readonly type: 'fecha'; readonly deed: Deed; readonly time: number } | { readonly type: 'falha'; readonly deed: Deed };
/** Quantas provas de um tipo já foram feitas, das que há. */
export const tally = (found: readonly string[], kind: Deed['kind']): readonly [done: number, all: number] => { const all = DEEDS.filter((d) => d.kind === kind); return [all.filter((d) => found.includes(d.id)).length, all.length]; };
/** O que as provas já deram: vida e lua. */
export const bounty = (found: readonly string[]): { life: number; tank: number } => ({ life: tally(found, 'seara')[0] * REWARD.seara, tank: tally(found, 'poste')[0] * REWARD.poste });

/** O que o desenho delas lê: a prova que está correndo, e quais já foram feitas. Quem preenche é o jogo. */
export const TRIALS: { state: Deeds | null; done: (id: string) => boolean } = { state: null, done: () => false };

export class Deeds {
  /** A que está correndo: quanto tempo falta, o que já foi feito, e, na do poste, em que parada a chama está. */
  now: { readonly deed: Deed; left: number; spent: number; readonly cut: boolean[]; stop: number; readonly path: readonly Point[] } | null = null;
  private readonly paths = new Map<string, readonly Point[]>();
  constructor(private readonly land: Land) {}
  pathOf(d: Poste): readonly Point[] { let p = this.paths.get(d.id); if (!p) this.paths.set(d.id, (p = flight(this.land, d))); return p; }
  /** Onde está cada feixe, no mundo. */
  sheaves(d: Seara): Point[] { return d.sheaves.map(([u, v]) => this.land.at(d.at[0] + u, d.at[1] + v)); }
  /** Onde a chama está agora. */
  get flame(): Point | null { return this.now?.deed.kind === 'poste' ? (this.now.path[this.now.stop] ?? null) : null; }
  begin(id: string): DeedEvent[] {
    const deed = deedOf(id);
    if (!deed || this.now) return [];
    const path = deed.kind === 'poste' ? this.pathOf(deed) : [];
    this.now = { deed, left: deed.kind === 'seara' ? deed.time : this.breath(this.land.at(...deed.at), path[0]!), spent: 0, cut: deed.kind === 'seara' ? deed.sheaves.map(() => false) : [], stop: 0, path };
    return [{ type: 'comeca', deed }];
  }
  /** Deixa de lado a que está correndo, sem contar como falha. */
  drop(): void { this.now = null; }
  private breath(a: Point, b: Point): number { return CHASE.breath + Math.hypot(b.x - a.x, b.z - a.z) / CHASE.pace; }
  update(dt: number, hero: Point, sweeps: readonly Sweep[]): DeedEvent[] {
    const now = this.now;
    if (!now) return [];
    const { deed } = now, out: DeedEvent[] = [], over = (won: boolean) => { this.now = null; out.push(won ? { type: 'fecha', deed, time: now.spent } : { type: 'falha', deed }); return out; };
    now.left -= dt;
    now.spent += dt;
    if (deed.kind === 'seara') {
      const all = this.sheaves(deed), home = this.land.at(...deed.at);
      for (const s of sweeps) all.forEach((p, i) => {
        if (now.cut[i]) return;
        const x = p.x - s.x, z = p.z - s.z, far = Math.hypot(x, z) - REAP.sheaf, off = Math.atan2(x, z) - s.heading;
        if (far > s.reach || (far > 0.3 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > s.arc + 0.12)) return;
        now.cut[i] = true;
        out.push({ type: 'ceifa', deed, sheaf: i, x: p.x, z: p.z });
      });
      if (!now.cut.includes(false)) return over(true);
      return now.left <= 0 || Math.hypot(hero.x - home.x, hero.z - home.z) > LEFT ? over(false) : out;
    }
    const at = now.path[now.stop]!, last = now.stop === now.path.length - 1;
    if (Math.hypot(hero.x - at.x, hero.z - at.z) < (last ? CHASE.touch + 0.5 : CHASE.touch)) {
      if (last) return over(true);
      const next = now.path[++now.stop]!;
      now.left = this.breath(at, next) + (now.stop === now.path.length - 1 ? CHASE.home : 0);
      out.push({ type: 'pega', deed, at, next });
    }
    return now.left <= 0 ? over(false) : out;
  }
}
