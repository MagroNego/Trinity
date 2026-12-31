/** A voz da lanterna enquanto se anda: uma fala de cada vez no alto da tela, letra a letra, na cor do luar. Quando é ele quem responde, na cor da terra. Quem conversa por perto entra aqui também, com o nome na frente. */
import { FOLK, type NeighborId } from '../folk';
import { type Beat, HUSH, type Speaker } from '../talk';
import { el } from './dom';

/** Letras por segundo; quanto a frase fica depois de pronta, e mais quanto por letra; e a pausa entre duas falas, que é menor quando muda quem fala. */
const PACE = 34, STAY = 0.75, PER_LETTER = 0.022, GAP = 0.32, TURN = 0.12;
/** Com gravação: quanto a legenda fica depois da voz, e o mínimo para dar tempo de ler, com mais este tanto por letra. */
const AFTER = 0.4, READ = 0.9, READ_LETTER = 0.055;
type Line = Extract<Beat, { who: Speaker }>;

export class Voice {
  readonly root = el('div', 'voz');
  private readonly line = el('div', 'fala solta');
  private queue: Beat[] = [];
  private now: Line | null = null;
  private t = 0;
  private rest = 0;
  private shown = -1;
  /** Letras por segundo desta fala, e quanto ela dura inteira: com gravação, é a gravação que manda. */
  private pace = PACE;
  private stay = 0;
  /** Começou uma fala: devolve quantos segundos dura a gravação dela, se houver. */
  onLine: (line: Line) => number = () => 0;
  /** Chamado a cada par de letras escritas: é a hora do som, para quem não tem gravação. */
  onLetter: () => void = () => {};
  /** Ela foi calada no meio. */
  onHush: () => void = () => {};
  private recorded = false;
  /** O nome de quem fala, quando não é nem ela nem ele. */
  private name: HTMLElement[] = [];
  constructor() { this.root.append(this.line); }
  /** Há uma legenda na tela. */
  get speaking(): boolean { return !!this.now; }
  get busy(): boolean { return !!this.now || this.queue.length > 0; }
  say(beats: readonly Beat[]): void { this.queue.push(...beats.filter((b) => 'who' in b || 'hush' in b)); }
  /** Cala, e devolve o que faltava dizer, a partir da fala cortada. Se dela só faltava o fim, conta como dita. */
  hush(): readonly Beat[] {
    const cut = this.now && this.t < this.stay * 0.6 ? [this.now, ...this.queue] : [...this.queue];
    if (this.now && this.recorded) this.onHush();
    this.queue = [];
    this.now = null;
    this.shown = -1;
    this.rest = 0;
    this.line.classList.remove('on');
    return cut;
  }
  /** A tela foi tapada: a fala em curso volta para a fila, e recomeça quando ele voltar a ver a legenda. */
  wait(): void { if (!this.now) return; if (this.recorded) this.onHush(); this.queue.unshift(this.now); this.now = null; this.rest = 0.3; this.line.classList.remove('on'); }
  update(dt: number): void {
    if (!this.now) {
      this.rest -= dt;
      if (this.rest > 0 || !this.queue.length) return;
      const b = this.queue.shift()!;
      if (!('who' in b)) { this.rest = HUSH; return; }
      const spoken = this.onLine(b);
      this.now = b;
      this.t = 0;
      this.shown = -1;
      this.recorded = spoken > 0;
      this.pace = spoken > 0 ? Math.max(PACE * 0.55, b.text.length / (spoken * 0.86)) : PACE;
      this.stay = spoken > 0 ? Math.max(spoken + AFTER, READ + b.text.length * READ_LETTER) : b.text.length / this.pace + STAY + b.text.length * PER_LETTER;
      this.line.classList.toggle('dele', b.who === 'ele');
      const near = b.who !== 'ele' && b.who !== 'lua' && b.who in FOLK ? FOLK[b.who as NeighborId].name : '';
      this.line.classList.toggle('outro', !!near);
      this.name = near ? [Object.assign(document.createElement('b'), { textContent: near })] : [];
      this.line.classList.add('on');
    }
    this.t += dt;
    const { text } = this.now, n = Math.min(text.length, Math.floor(this.t * this.pace));
    if (n !== this.shown) {
      if (n > this.shown && n < text.length && n % 3 === 0 && !this.recorded) this.onLetter();
      this.shown = n;
      // A frase inteira ocupa o lugar desde o começo: escrevendo, ela não anda na tela.
      this.line.replaceChildren(...this.name, document.createTextNode(text.slice(0, n)), Object.assign(document.createElement('i'), { textContent: text.slice(n) }));
    }
    if (this.t <= this.stay) return;
    const next = this.queue[0], turns = next && 'who' in next && next.who !== this.now.who;
    this.now = null;
    this.rest = turns ? TURN : GAP;
    if (!turns) this.line.classList.remove('on');
  }
}
