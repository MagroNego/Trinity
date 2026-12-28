/**
 * A hora de a Lua falar. O jogo só diz que algo aconteceu (`ask`); quem decide se é agora, daqui a pouco ou nunca mais é este arquivo, pelas mesmas regras de
 * quem anda ao lado de alguém: não se conversa no meio da briga, não se comenta um lugar depois de passar por ele, não se emenda um assunto no outro, e quem
 * foi interrompido retoma. Só regras, sem tela.
 */
import type { Journey } from './journey';
import { IDLE, type Kind, MOON_SAYS, type MoonLine } from './moon';
import { type Beat, script } from './talk';

/**
 * Para cada tipo: `calm`, segundos de sossego antes de começar; `gap`, o silêncio depois da última fala; `keep`, quanto o assunto espera antes de perder a
 * graça; `far`, a que distância de onde nasceu ele deixa de valer. A ordem é a de quem passa na frente.
 */
export const TIMING: Readonly<Record<Kind, { readonly calm: number; readonly gap: number; readonly keep: number; readonly far: number }>> = {
  luta: { calm: 0, gap: 2.5, keep: 3, far: Infinity },
  historia: { calm: 1.6, gap: 1.2, keep: Infinity, far: Infinity },
  lugar: { calm: 2.2, gap: 8, keep: 16, far: 24 },
  toa: { calm: 26, gap: 95, keep: 0, far: Infinity },
};
const ORDER: readonly Kind[] = ['luta', 'historia', 'lugar'];
/** O que ela diz ao retomar o que a briga cortou. Uma de cada, e depois retoma calada. */
export const RESUME_LINES = [script('Lua: Onde é que eu estava? | Where was I.'), script('Lua: Como eu ia dizendo. | As I was saying.'), script('Lua: Acabou? Então, continuando. | [patient] Are you done? Right.')];

export interface Moment { /** Há briga? */ readonly fighting: boolean; /** Algo que pede a atenção dele: um texto na tela, uma queda, uma porta. */ readonly busy: boolean; readonly at: { readonly x: number; readonly z: number }; /** Está andando? À toa só se conversa andando. */ readonly walking: boolean }
interface Wish { readonly id: MoonLine; readonly kind: Kind; readonly beats: readonly Beat[]; readonly at: { x: number; z: number } | null; age: number; /** Já foi começada, e a briga a cortou. */ cut: boolean }

export class Lantern {
  private wishes: Wish[] = [];
  private now: Wish | null = null;
  private calm = 0;
  private quiet = 60;
  private resumed = 0;
  /** `speak` começa a dizer; `hush` cala e devolve o que faltava dizer; `silent` diz se ela já acabou. */
  constructor(private readonly journey: Journey, private readonly voice: { speak(beats: readonly Beat[]): void; hush(): readonly Beat[]; silent(): boolean }) {}
  /** Tem alguma coisa para dizer, ou está dizendo? */
  get busy(): boolean { return this.now !== null || this.wishes.length > 0; }
  /** Aconteceu algo que ela comenta. `again` vale mesmo que já tenha sido dito. Falso, se não há o que dizer. */
  ask(id: MoonLine, again = false, at: { x: number; z: number } | null = null): boolean {
    if ((!again && this.journey.heard.includes(id)) || this.now?.id === id || this.wishes.some((w) => w.id === id)) return false;
    const { kind, beats } = MOON_SAYS[id];
    this.wishes.push({ id, kind, beats, at: at && { x: at.x, z: at.z }, age: 0, cut: false });
    return true;
  }
  /** Esquece o que ia dizer: ao trocar de lugar, quase nada ainda cabe. A história espera. */
  clear(): void { if (this.now) this.stop(); this.wishes = this.wishes.filter((w) => w.kind === 'historia'); }

  update(dt: number, m: Moment): void {
    this.calm = m.fighting ? 0 : this.calm + dt;
    if (this.now) {
      if (this.voice.silent()) { this.now = null; this.quiet = 0; }
      // A briga corta qualquer conversa; o aviso de quem está vendo o perigo, não.
      else if (m.fighting && this.now.kind !== 'luta') this.stop();
      else return;
    }
    this.quiet += dt;
    for (const w of this.wishes) w.age += dt;
    this.wishes = this.wishes.filter((w) => { const t = TIMING[w.kind]; return w.age <= t.keep && (!w.at || Math.hypot(w.at.x - m.at.x, w.at.z - m.at.z) <= t.far); });
    if (m.busy) return;
    for (const kind of ORDER) { const w = this.wishes.find((o) => o.kind === kind); if (w && this.fits(kind)) { this.start(w); return; } if (w && kind !== 'luta') return; }
    if (!this.wishes.length && m.walking && this.fits('toa')) { const id = IDLE.find((o) => !this.journey.heard.includes(o) && ((MOON_SAYS[o] as { when?: (j: Journey) => boolean }).when?.(this.journey) ?? true)); if (id) this.start({ id, kind: 'toa', beats: MOON_SAYS[id].beats, at: null, age: 0, cut: false }); }
  }
  private fits(kind: Kind): boolean { return this.calm >= TIMING[kind].calm && this.quiet >= TIMING[kind].gap; }
  private start(w: Wish): void {
    this.wishes = this.wishes.filter((o) => o !== w);
    this.now = w;
    if (!this.journey.heard.includes(w.id)) this.journey.heard.push(w.id);
    this.voice.speak(w.cut && this.resumed < RESUME_LINES.length ? [...RESUME_LINES[this.resumed++]!, ...w.beats] : w.beats);
  }
  private stop(): void {
    const w = this.now!, left = this.voice.hush();
    this.now = null;
    this.quiet = 0;
    // Só a história volta: o resto era do momento. Se faltava só o fim de uma frase, fica dito.
    if (w.kind === 'historia' && left.length) this.wishes.unshift({ ...w, beats: left, age: 0, cut: true });
  }
}
