/** A voz da lanterna: uma frase de cada vez, escrita letra a letra, na cor do luar. */
import { el } from './dom';

/** Letras por segundo, e quanto a frase fica depois de pronta. */
const PACE = 34, STAY = 1.5, PER_LETTER = 0.038, GAP = 0.35;
export class Voice {
  readonly root = el('div', 'voz');
  private readonly line = el('div', 'fala solta');
  private queue: string[] = [];
  private now = '';
  private t = 0;
  private rest = 0;
  private shown = -1;
  /** Chamado a cada par de letras escritas: é a hora do som. */
  onLetter: () => void = () => {};
  constructor() { this.root.append(this.line); }
  get busy(): boolean { return !!this.now || this.queue.length > 0; }
  say(lines: readonly string[]): void { this.queue.push(...lines); }
  /** Cala: ao trocar de lugar, o que faltava dizer já não cabe. */
  hush(): void { this.queue = []; this.now = ''; this.shown = -1; this.line.classList.remove('on'); }
  update(dt: number): void {
    if (!this.now) {
      this.rest -= dt;
      if (this.rest > 0 || !this.queue.length) return;
      this.now = this.queue.shift()!;
      this.t = 0;
      this.shown = -1;
      this.line.classList.add('on');
    }
    this.t += dt;
    const n = Math.min(this.now.length, Math.floor(this.t * PACE));
    if (n !== this.shown) {
      if (n > this.shown && n < this.now.length && n % 3 === 0) this.onLetter();
      this.shown = n;
      // A frase inteira ocupa o lugar desde o começo: escrevendo, ela não anda na tela.
      this.line.replaceChildren(document.createTextNode(this.now.slice(0, n)), Object.assign(document.createElement('i'), { textContent: this.now.slice(n) }));
    }
    if (this.t > this.now.length / PACE + STAY + this.now.length * PER_LETTER) { this.now = ''; this.rest = GAP; this.line.classList.remove('on'); }
  }
}
