/** O que liga uma cena à outra: a cortina de lâminas, as tarjas, o cartão de capítulo e a entrada da valquíria. */
import type { REALMS } from '../realms';
import { el } from './dom';

const COLORS = ['#0c1230', '#e8324a', '#0c1230', '#eef3ff', '#0c1230', '#060915'];
const CLOSE = 620, OPEN = 700;
const wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

export class Cinema {
  private readonly curtain = el('div', 'cortina');
  private readonly bars = el('div', 'barras');
  private card: HTMLElement | null = null;
  /** Há uma troca em curso; outra não começa por cima. */
  busy = false;

  constructor(private readonly root: HTMLElement) {
    this.curtain.innerHTML = COLORS.map((c, i) => `<i style="--i:${i};--c:${c};--d:${i % 2 ? -1 : 1}"></i>`).join('');
    root.append(this.bars, this.curtain);
  }

  /** Fecha a cortina, chama `swap` com a tela coberta e abre. */
  async cross(swap: () => void): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const { classList } = this.curtain;
    classList.add('fecha');
    await wait(CLOSE);
    // Montar um lugar novo pode levar alguns décimos: acontece aqui, com a tela coberta e parada.
    swap();
    await wait(90);
    classList.replace('fecha', 'abre');
    this.busy = false;
    await wait(OPEN);
    if (!this.busy) classList.remove('abre');
  }

  /** Tarjas de cinema em cima e embaixo. */
  letterbox(on: boolean): void { this.bars.classList.toggle('on', on); }

  private show(card: HTMLElement, ms: number): void {
    this.card?.remove();
    this.card = card;
    this.root.append(card);
    setTimeout(() => { card.remove(); if (this.card === card) this.card = null; }, ms);
  }
  chapter({ numeral, name, line }: (typeof REALMS)[number]): void {
    this.show(el('div', 'capitulo', `<div class="cartaz numeral">${numeral}</div><div class="cartaz nome">${name}</div><div class="frase">${line}</div>`), 3900);
  }
  boss(): void { this.show(el('div', 'chefe', '<div class="cartaz nome">Valquíria do Inverno</div><div class="frase">ela não veio te levar. veio te impedir.</div>'), 2900); }
  /** Tira o cartão que estiver na tela. */
  clear(): void { this.card?.remove(); this.card = null; this.letterbox(false); }
}
