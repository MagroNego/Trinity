/** O que liga uma cena à outra: a cortina, as tarjas, o cartão de lugar, a entrada de um chefe e o placar de quem o venceu. */
import { clamp, GOLD, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb, smooth } from './cells';
import { garble } from '../tear';
import { el } from './dom';
import { cape, curtain, letterbox, letters, type Look, shade } from './paint';
import type { Grade } from './hud';
import type { Skin } from './skin';

const CLOSE = 640, HOLD = 90, OPEN = 760, CARD = 4000, BOSS = 3000, SCORE = 6800;
/** A cor da nota: do alto à base da letra. */
const METAL: Readonly<Record<Grade, readonly [Rgb, Rgb]>> = { S: [rgb('#fff3cf'), GOLD], A: [PALE, MOONLIGHT], B: [rgb('#c9d4ff'), rgb('#6f86d6')], C: [rgb('#a9b2cc'), rgb('#5a6384')] };
const wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

export class Cinema {
  /** Há uma troca em curso; outra não começa por cima. */
  busy = false;
  private sheet: { look: Look; from: number; opened: number } | null = null;
  private bars = false;
  private tall = 0;
  private card: { node: HTMLElement; name: string; from: number; boss: boolean; grade?: Grade } | null = null;

  constructor(private readonly skin: Skin) {}

  /** Fecha a cortina com o céu de `look`, chama `swap` com a tela coberta e abre. */
  async cross(look: Look, swap: () => void): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const sheet = (this.sheet = { look, from: performance.now(), opened: 0 });
    await wait(CLOSE);
    // Montar um lugar novo pode levar alguns décimos: acontece aqui, com a tela coberta e parada.
    swap();
    await wait(HOLD);
    sheet.opened = performance.now();
    this.busy = false;
    await wait(OPEN);
    if (this.sheet === sheet) this.sheet = null;
  }
  /** Tarjas de cinema em cima e embaixo. */
  letterbox(on: boolean): void { this.bars = on; }
  /** Com as tarjas na tela, o painel sai. */
  get wide(): boolean { return this.bars; }
  /** Há um cartão com nome de lugar ou de chefe na tela? */
  get titled(): boolean { return this.card !== null; }
  /** O placar está na tela? */
  get scoring(): boolean { return !!this.card?.grade; }
  /** O nome do chefe está entrando? O painel espera: o cartão ocupa o lugar dele. */
  get named(): boolean { return !!this.card?.boss && performance.now() - this.card.from < 2950; }

  private show(node: HTMLElement, name: string, boss: boolean, ms: number): void {
    this.card?.node.remove();
    const card = (this.card = { node, name, from: performance.now(), boss });
    this.skin.root.append(node);
    setTimeout(() => { node.remove(); if (this.card === card) this.card = null; }, ms);
  }
  chapter({ over, name, line }: { over: string; name: string; line: string }): void { this.show(el('div', 'capitulo solta', `<div class="gotica numeral">${over || '&nbsp;'}</div><div class="frase">${line}</div>`), name, false, CARD); }
  /** `rough`: o nome entra embaralhado e se acerta. */
  boss({ name, line }: { name: string; line: string }, rough = false): void { this.show(el('div', 'chefe', `<div class="gotica nome">${name}</div><div class="frase">${line}</div>`), rough ? name : '', true, BOSS); }
  /** O placar de uma luta vencida. Fica uns segundos no alto, com o jogo correndo embaixo: não é menu, e nada espera por ele. */
  score({ name, grade, rows }: { name: string; grade: Grade; rows: readonly (readonly [what: string, much: string | number])[] }): void {
    this.show(el('div', 'proeza solta', `<i class="grau"></i><div><b class="gotica">${name}</b><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`), '', false, SCORE);
    this.card!.grade = grade;
  }
  /** Tira só o cartão: quem começa a falar não fala por cima dele. */
  hush(): void { this.card?.node.remove(); this.card = null; }
  /** Tira o cartão e as tarjas. */
  clear(): void { this.card?.node.remove(); this.card = null; this.bars = false; this.tall = 0; }

  paint(now: number, dt: number): void {
    const { skin, card } = this, { fine, veil, u, height } = skin;
    this.tall += ((this.bars ? 1 : 0) - this.tall) * (1 - Math.exp(-7 * dt));
    if (this.tall > 0.02) letterbox(veil, 7.4 * u, this.tall);
    if (card) {
      const t = (now - card.from) / 1000;
      if (card.boss && card.name) card.node.firstElementChild!.textContent = garble(card.name, { k: Math.max(1.9 * (1 - t / 0.8), t > 2.3 ? 2 * (t - 2.3) : 0), beat: Math.floor(t * 15) });
      if (card.grade) {
        // A nota é gravada em células, como o título do jogo, no lugar que a página guarda para ela.
        const b = skin.box(card.node.querySelector('.grau')!), whole = skin.box(card.node), e = skin.text(card.grade, 13), k = smooth(0, 0.35, t) * (1 - smooth(6.1, 6.7, t)), [from, to] = METAL[card.grade];
        shade(veil, whole.x + whole.width / 2, whole.y + whole.height / 2, whole.width * 0.62, whole.height * 1.25, mix(NIGHT, skin.look.dark, 0.4), 0.94 * k);
        letters(fine, e, b.x + (b.width - e.cols * fine.w) / 2, b.y + (b.height - e.rows * fine.h) / 2, t - 0.1, from, to, 0, k);
      }
      else if (card.boss) cape(fine, height * 0.64, 19 * u, clamp(t / 0.55), smooth(2.3, 2.95, t), skin.time);
      else {
        const e = skin.text(card.name, 12), k = smooth(0, 0.5, t) * (1 - smooth(3.4, 3.95, t)), x = 7 * u, y = height - 39.2 * u, w = e.cols * fine.w, h = e.rows * fine.h;
        // Um pouco de noite atrás das letras, só em tom.
        shade(veil, x + w * 0.42, y + h * 0.6, w * 0.85, h * 1.5, mix(NIGHT, skin.look.dark, 0.5), 0.88 * k);
        letters(fine, e, x, y, t - 0.15, PALE, skin.look.accent, 0, k);
      }
    }
    if (this.sheet) { const s = this.sheet; curtain(skin.top, s.look, s.opened ? 1 + clamp((now - s.opened) / OPEN) : clamp((now - s.from) / CLOSE), skin.time); }
  }
}
