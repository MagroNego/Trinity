/**
 * As conversas que ele ouve de passagem: quem está por perto fala um com o outro, e ele segue andando. Só regras, sem tela. Os textos estão em
 * `stories/roda.ts`. Cada uma sai uma vez por jornada; a que foi cortada volta depois, do começo. A Lua e a briga passam sempre na frente.
 */
import type { Journey } from './journey';
import type { Round } from './stories/roda';
import type { Beat } from './talk';

/** A que distância de quem fala uma conversa começa, e a que distância se perde; quanto sossego antes, e quanto silêncio entre duas. Em metros e segundos. */
export const EARSHOT = { start: 7.5, lose: 17, calm: 1.4, gap: 12 } as const;
interface At { readonly x: number; readonly z: number }
export interface Around { /** Onde ele está. */ readonly at: At; /** Quem está nesta terra, e onde. */ readonly folk: readonly (At & { readonly id: string })[]; readonly fighting: boolean; /** A Lua fala, há uma porta, um cartão, uma cena. */ readonly busy: boolean }

const PREFIX = 'roda:';
/** Quem mora ali e abre a boca nesta conversa. A Lua vai na mão dele, e não conta. */
export const voices = (r: Round): string[] => [...new Set(r.beats.flatMap((b) => ('who' in b && b.who !== 'lua' && b.who !== 'ele' ? [b.who] : [])))];

export class Overheard {
  private now: Round | null = null;
  private calm = 0;
  private quiet: number = EARSHOT.gap;
  /** As que ele deixou pela metade: vão para o fim da fila. */
  private readonly cut = new Set<string>();
  constructor(private readonly journey: Journey, private readonly rounds: readonly Round[], private readonly voice: { speak(beats: readonly Beat[]): void; hush(): unknown; silent(): boolean }) {}
  /** Há uma conversa no ar? */
  get on(): boolean { return this.now !== null; }
  /** Cala no meio: ele foi falar com alguém, ou mudou de lugar. */
  clear(): void { if (!this.now) return; this.voice.hush(); this.cut.add(this.now.id); this.now = null; this.quiet = 0; }

  update(dt: number, m: Around): void {
    const spots = (r: Round) => voices(r).map((id) => m.folk.find((f) => f.id === id)), away = (f: At) => Math.hypot(f.x - m.at.x, f.z - m.at.z);
    if (this.now) {
      if (this.voice.silent()) { this.journey.heard.push(PREFIX + this.now.id); this.now = null; this.quiet = 0; }
      else if (m.fighting || !spots(this.now).some((f) => f && away(f) < EARSHOT.lose)) this.clear();
      return;
    }
    this.quiet += dt;
    this.calm = m.fighting || m.busy ? 0 : this.calm + dt;
    if (this.calm < EARSHOT.calm || this.quiet < EARSHOT.gap || !this.voice.silent()) return;
    const fit = this.rounds.filter((r) => !this.journey.heard.includes(PREFIX + r.id) && r.when(this.journey) && ((all) => all.every(Boolean) && all.some((f) => away(f!) < EARSHOT.start))(spots(r)));
    const next = fit.find((r) => !this.cut.has(r.id)) ?? fit[0];
    if (!next) return;
    this.cut.delete(next.id);
    this.now = next;
    this.voice.speak(next.beats);
  }
}
