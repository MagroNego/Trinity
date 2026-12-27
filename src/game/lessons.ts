/**
 * As primeiras lições, dadas pelo caminho: uma de cada vez, só quando serve, e some quando ele faz. Nada de parede de texto na entrada. O que ele já aprendeu fica na jornada, então
 * ninguém ouve a mesma duas vezes; quem não faz, em `PATIENCE` segundos de lição à vista, é deixado em paz.
 */
import type { Fight, GameEvent } from './rules';
import type { Action } from './ui/settings';

/** `(tecla)` vira a tecla que ele usa, no teclado ou no controle; `(andar)`, as quatro de andar. */
interface Lesson { readonly id: string; readonly text: string; /** Quando ela serve. */ readonly when: (f: Fight) => boolean; /** Quantas vezes fazer. */ readonly times?: number; readonly done: (e: GameEvent, f: Fight) => boolean }
const seen = (type: GameEvent['type']) => (e: GameEvent) => e.type === type, close = (f: Fight, d: number) => f.foes.some((o) => o.state !== 'morto' && Math.hypot(o.x - f.hero.x, o.z - f.hero.z) < d);
export const LESSONS: readonly Lesson[] = [
  { id: 'andar', text: '(andar) anda', when: (f) => !f.fighting, done: () => false },
  { id: 'ceifa', text: '(ataque) ceifa. Os cortes emendam sozinhos se você não parar', when: (f) => f.fighting, times: 4, done: seen('acerto') },
  { id: 'investida', text: '(investida) investida: atravessa o golpe sem apanhar', when: (f) => f.fighting && close(f, 4), done: seen('investida') },
  { id: 'aparar', text: 'quem vai bater acende. (aparar) nessa hora devolve o golpe', when: (f) => f.fighting && close(f, 3.6), done: seen('aparou') },
  { id: 'colheita', text: '(colheita) colheita: gira e corta em volta. As skills gastam a lua da chama', when: (f) => f.fighting && f.hero.moon >= 30, done: (e) => e.type === 'skill' && e.move === 'colheita' },
  { id: 'emenda', text: '(chute) no meio de qualquer golpe corta caminho para a próxima skill', when: (f) => f.fighting && close(f, 3), done: (e) => e.type === 'skill' && e.move === 'chute' },
  { id: 'segura', text: 'segure (combinar) e as mesmas teclas viram outras: (combinar) + (chute) ergue todos', when: (f) => f.fighting && f.hero.moon >= 30, done: (e) => e.type === 'skill' && ['preamar', 'encalco', 'vazante', 'caca'].includes(e.move) },
  { id: 'guarda', text: 'bata sem dar descanso: a guarda dele quebra, e aberto ele leva mais', when: (f) => f.fighting, done: seen('quebrou') },
  { id: 'frasco', text: '(frasco) bebe luar e enche a lua', when: (f) => f.fighting && f.hero.moon < 30 && f.flasks > 0, done: seen('bebeu') },
  { id: 'vida', text: '(rapida1) bebe a seiva e fecha as feridas', when: (f) => f.hero.life > 0 && f.hero.life < f.might.life * 0.5, done: seen('curou') },
  { id: 'colher', text: '(coletar) a lanterna puxa o que ficou no chão', when: (f) => !f.fighting && f.drops.length > 0, done: seen('coleta') },
  { id: 'correr', text: 'segure (combinar) andando e ele corre', when: (f) => !f.fighting && f.since > 3, done: seen('lumen') },
  { id: 'mapa', text: '(mapa) abre o mapa: marque um lugar, e ele vai sozinho', when: (f) => !f.fighting && !!f.place.land && f.since > 2, done: () => false },
];
/** Quanto tempo à vista cada lição tem, e a pausa entre uma e outra. */
export const PATIENCE = 14, REST = 1.6;
const KEY = 'licao:';

export class Lessons {
  private now: Lesson | null = null;
  private shown = 0;
  private count = 0;
  private rest = 1.5;
  private walked = 0;
  private was: { x: number; z: number } | null = null;
  /** `heard` é o caderno da jornada; quem já passou do começo não precisa de nenhuma. */
  constructor(private readonly heard: string[], level: number) { if (level >= 5) for (const l of LESSONS) this.learn(l.id); }
  private knows(id: string): boolean { return this.heard.includes(KEY + id); }
  /** Aprendida: por fazer, por já saber, ou por ter sido mostrada o bastante. */
  learn(id: string): void { if (!this.knows(id)) this.heard.push(KEY + id); if (this.now?.id === id) { this.now = null; this.shown = this.count = 0; this.rest = REST; } }
  update(f: Fight, dt: number): void {
    const { x, z } = f.hero;
    if (this.was && !this.knows('andar')) { this.walked += Math.min(0.5, Math.hypot(x - this.was.x, z - this.was.z)); if (this.walked > 3) this.learn('andar'); }
    this.was = { x, z };
    // Quem faz antes de ouvir também aprendeu.
    for (const e of f.events) for (const l of LESSONS) if (!this.knows(l.id) && l.done(e, f)) { if (l === this.now) { if (++this.count >= (l.times ?? 1)) this.learn(l.id); } else if (!l.times) this.learn(l.id); }
    if (f.stage === 'refugio' || f.hero.life <= 0) { this.now = null; return; }
    if (this.now && !this.now.when(f)) this.now = null;
    if (this.now) { this.shown += dt; if (this.shown > PATIENCE) this.learn(this.now.id); return; }
    this.rest -= dt;
    if (this.rest > 0) return;
    const next = LESSONS.find((l) => !this.knows(l.id) && l.when(f));
    if (next) { this.now = next; this.shown = this.count = 0; }
  }
  /** O que dizer agora, com as teclas dele. */
  text(key: (a: Action | 'andar') => string): string { return this.now ? this.now.text.replace(/\((\w+)\)/g, (_, a: string) => key(a as Action | 'andar')) : ''; }
}
