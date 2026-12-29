/**
 * O treino no espantalho: as oito skills que se emendam, uma depois da outra. Primeiro no tempo dele, uma tecla de cada vez; depois todas de uma vez, sem parar no meio. É só a conta:
 * quem desenha a tira de teclas é o painel (`src/game/ui/hud.ts`), e quem segura o espantalho em pé são as regras.
 */
import type { GameEvent } from './rules';
import type { Move } from './skills';
import type { Action } from './ui/settings';

export interface Beat { readonly move: Move; /** As teclas dela, na ordem em que se apertam: a de combinar vem antes, segurada. */ readonly keys: readonly Action[]; readonly name: string; /** `(tecla)` vira a tecla que ele usa. */ readonly tip: string }
/** A sequência: chegar, interromper, erguer, cravar, girar, voltar, derrubar e fechar com a lâmina cheia. */
export const COMBO: readonly Beat[] = [
  { move: 'encalco', keys: ['combinar', 'ataque'], name: 'Encalço', tip: 'corre até o alvo e já chega cortando' },
  { move: 'chute', keys: ['chute'], name: 'Chute', tip: 'interrompe quem ia bater, e emenda em tudo' },
  { move: 'preamar', keys: ['combinar', 'chute'], name: 'Preamar', tip: 'ergue do chão quem estiver na frente' },
  { move: 'condensacao', keys: ['condensacao'], name: 'Condensação', tip: 'crava no chão quem está no ar' },
  { move: 'colheita', keys: ['colheita'], name: 'Colheita', tip: 'gira avançando, com cinco cortes' },
  { move: 'reversa', keys: ['aparar'], name: 'Volta', tip: 'aperte (colheita) e, no meio do giro, (aparar): ele volta girando e puxa todos' },
  { move: 'vazante', keys: ['combinar', 'aparar'], name: 'Vazante', tip: 'rasteira que derruba' },
  { move: 'caca', keys: ['combinar', 'colheita'], name: 'Caça', tip: 'enche a lâmina e solta o golpe mais forte. É o que fecha' },
];
/** De que distância a aula começa, e até onde ela segue, porque o combo leva longe; quanto se pode demorar entre uma e outra, na segunda parte; e quanto a tira pronta fica à vista. */
export const DRILL = { near: 5.4, far: 11, gap: 2.2, shown: 6 } as const;

export type DrillEvent = { readonly type: 'certa'; readonly step: number } | { readonly type: 'errou'; readonly why: 'ordem' | 'tempo' } | { readonly type: 'sabe' } | { readonly type: 'fechou'; readonly time: number };

export class Drill {
  /** Qual é a próxima. */
  step = 0;
  /** `aprende`: uma de cada vez, sem pressa. `emenda`: todas seguidas. `feito`: conseguiu, e pode repetir. */
  mode: 'aprende' | 'emenda' | 'feito' = 'aprende';
  /** Perto do espantalho, com a tira à vista. */
  on = false;
  private since = 0;
  private spent = 0;
  private rest = 0;
  constructor(done: boolean) { if (done) this.mode = 'feito'; }
  /** Quanto ainda dá para esperar antes da próxima, de 0 a 1; na primeira parte não há pressa. */
  get left(): number { return this.mode === 'aprende' || !this.step ? 1 : Math.max(0, 1 - this.since / DRILL.gap); }
  /** `away` é a distância até o espantalho; sem ele, infinito. `fighting`: com inimigo de verdade por perto, não há aula. */
  update(dt: number, away: number, fighting: boolean, events: readonly GameEvent[]): DrillEvent[] {
    const out: DrillEvent[] = [];
    this.rest = Math.max(0, this.rest - dt);
    this.on = away < (this.on ? DRILL.far : DRILL.near) && !fighting;
    if (!this.on) { if (this.mode !== 'aprende') this.step = 0; return out; }
    this.since += dt;
    this.spent += dt;
    for (const e of events) {
      if (e.type !== 'skill') continue;
      const right = e.move === COMBO[this.step]!.move;
      if (!right) {
        // Aprendendo, a tecla errada não custa nada. Emendando, volta ao começo; e se a errada é a primeira, já é o começo.
        if (this.mode === 'aprende' || !this.step) continue;
        out.push({ type: 'errou', why: 'ordem' });
        this.step = e.move === COMBO[0]!.move ? 1 : 0;
        this.since = this.spent = 0;
        continue;
      }
      if (!this.step) this.spent = 0;
      this.since = 0;
      out.push({ type: 'certa', step: this.step++ });
      if (this.step < COMBO.length) continue;
      this.step = 0;
      if (this.mode === 'aprende') { this.mode = 'emenda'; out.push({ type: 'sabe' }); }
      else { this.mode = 'feito'; this.rest = DRILL.shown; out.push({ type: 'fechou', time: this.spent }); }
    }
    if (this.mode !== 'aprende' && this.step > 0 && this.since > DRILL.gap) { this.step = 0; out.push({ type: 'errou', why: 'tempo' }); }
    return out;
  }
  /** Acabou de fechar o combo: a tira fica inteira acesa por um instante. */
  get glowing(): boolean { return this.rest > 0 && !this.step; }
}
