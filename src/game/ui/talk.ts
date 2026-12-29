/**
 * A conversa na tela: quem fala, o que diz, letra a letra, e as respostas dele embaixo. A tecla de confirmar completa a frase e depois passa; a de voltar
 * corta a cena. A primeira tecla nunca responde sozinha: as respostas só aparecem com a fala inteira.
 */
import { FOLK } from '../folk';
import { type Beat, GUESTS, type Speaker, Talk } from '../talk';
import { garble, STEADY } from '../tear';
import { el } from './dom';
import type { Step } from './input';

/** Letras por segundo, e quanto cada pontuação segura a fala: é o fôlego de quem diz. */
const PACE = 46, REST: Readonly<Record<string, number>> = { ',': 0.1, '.': 0.24, '?': 0.24, '!': 0.2, ':': 0.16 };
/** Depois de aparecerem, as respostas esperam isto antes de aceitar a tecla: quem vinha passando falas não responde sem querer. */
const GUARD = 0.28;
export interface Option { readonly text: string; readonly go: () => void; /** Há coisa nova aqui. */ readonly fresh?: boolean }

export class TalkBox {
  readonly root = el('div', 'conversa');
  private readonly name = el('div', 'gotica quem');
  private readonly text = el('p', 'dito');
  private readonly list = el('div', 'respostas');
  private readonly tip = el('div', 'dica');
  private talk: Talk | null = null;
  private options: readonly Option[] | null = null;
  private done: (cut: boolean) => void = () => {};
  private line = '';
  /** Quando cada letra aparece, em segundos. */
  private times: number[] = [];
  private t = 0;
  private shown = -1;
  private asked = 0;
  private at = 0;
  private pad = false;
  /** Uma fala começou: devolve quanto dura a gravação dela, se houver, para a letra andar com a voz. */
  onLine: (voice: string | undefined) => number = () => 0;
  /** A cena acabou, ou foi cortada, com alguém ainda falando. */
  onHush: () => void = () => {};
  private recorded = false;
  /** A cada par de letras, para o som de quem não tem gravação; ao escolher e ao passar. */
  onLetter: (who: Speaker) => void = () => {};
  onPick: () => void = () => {};

  constructor() { this.root.append(this.name, this.text, this.list, this.tip); this.root.addEventListener('mousedown', (e) => { if (e.button === 0) this.click(e.target as HTMLElement); }); }
  get open(): boolean { return this.talk !== null || this.options !== null; }
  /** Quem está com a palavra: é para ele que a cena olha. */
  get speaker(): Speaker | null { return this.talk?.line?.who ?? null; }
  setPad(on: boolean): void { this.pad = on; this.hint(); }

  /** Começa uma cena. `done` vem quando a última fala passa, ou quando ela é cortada. */
  play(beats: readonly Beat[], mark: (name: string) => void, done: (cut: boolean) => void): void {
    this.options = null;
    this.done = done;
    this.talk = new Talk(beats, mark);
    this.root.classList.add('on');
    if (this.talk.over) this.finish(); else this.begin();
  }
  /** Fica à espera de uma escolha, com uma frase de alguém em cima. A última opção é a que a tecla de voltar escolhe. */
  offer(who: Speaker, text: string, options: readonly Option[], told = false): void {
    this.talk = null;
    this.options = options;
    this.root.classList.add('on');
    // Logo depois de uma cena, a última fala dela já está ali: não se diz de novo.
    if (!told) this.say(who, text);
    this.replies(options);
  }
  close(): void { if (this.recorded) this.onHush(); this.recorded = false; this.talk = null; this.options = null; this.root.classList.remove('on'); }

  private begin(): void {
    const { line, replies } = this.talk!;
    if (line) this.say(line.who, line.text, line.voice);
    this.replies(replies?.map((r) => ({ text: r.text, go: () => {} })) ?? []);
  }
  /** Quanto a imagem do vilão está falhando: o nome dele embaralha junto. A fala, nunca. */
  failing = STEADY;
  private who: Speaker = 'ele';
  private say(who: Speaker, text: string, voice?: string): void {
    this.who = who;
    this.name.textContent = who === 'ele' ? '' : who === 'lua' ? 'Lua' : who in GUESTS ? GUESTS[who as keyof typeof GUESTS] : FOLK[who as keyof typeof FOLK].name;
    this.root.dataset['quem'] = who === 'ele' ? 'ele' : who === 'lua' ? 'lua' : 'gente';
    this.line = text;
    let at = 0;
    this.times = [...text].map((c, i) => { const now = at; at += 1 / PACE + (text[i + 1] === ' ' ? REST[c] ?? 0 : 0); return now; });
    if (this.recorded) this.onHush();
    const spoken = this.onLine(voice);
    this.recorded = spoken > 0;
    // Com voz gravada, a letra acaba um pouco antes dela: quem lê chega junto com quem ouve.
    if (spoken > 0) { const k = (spoken * 0.86) / Math.max(0.1, at); this.times = this.times.map((v) => v * k); }
    this.t = -(this.talk?.pause ?? 0);
    this.shown = -1;
    this.draw();
  }
  private replies(options: readonly Option[]): void {
    this.at = 0;
    this.asked = 0;
    this.list.classList.remove('on');
    this.list.replaceChildren(...options.map((o, i) => { const b = el('button', '', `<span>${o.text}</span>${o.fresh ? '<i>*</i>' : ''}`); b.dataset['n'] = String(i); b.addEventListener('mouseenter', () => { if (this.at !== i) { this.at = i; this.mark(); } }); return b; }));
    this.mark();
    this.hint();
  }
  private mark(): void { [...this.list.children].forEach((b, i) => b.classList.toggle('aqui', i === this.at)); }
  private hint(): void {
    const key = (k: string, what: string) => `<kbd>${k}</kbd>${what}`, many = this.list.childElementCount > 0;
    this.tip.innerHTML = [...(many ? [key('↑ ↓', 'escolhe')] : []), key(this.pad ? 'A' : 'Enter', many ? 'responde' : 'continua'), key(this.pad ? 'B' : 'Esc', this.options ? 'vai embora' : 'corta')].join('     ');
  }
  private get whole(): boolean { return this.shown >= this.line.length; }
  /** Já se pode responder? Numa cena, só com a pergunta inteira; no balcão, na hora: quem veio comprar não espera a frase. */
  private get ready(): boolean { return this.whole || this.options !== null; }
  private draw(): void { const n = Math.max(0, this.shown); this.text.replaceChildren(document.createTextNode(this.line.slice(0, n)), Object.assign(document.createElement('i'), { textContent: this.line.slice(n) })); }
  private click(target: HTMLElement): void { const n = target.closest<HTMLElement>('button')?.dataset['n']; if (n !== undefined && this.ready) { this.at = Number(n); this.pick(); } else if (!this.list.childElementCount || !this.whole) this.step('sim'); }

  step(s: Step): void {
    const many = this.list.childElementCount;
    if (s === 'volta') { if (this.options) this.options.at(-1)!.go(); else if (this.talk && !this.talk.replies?.some((r) => r.then.some((b) => 'mark' in b))) { this.talk.skip(); if (this.talk.over) this.finish(true); else this.begin(); } return; }
    if (many && this.ready && (s === 'cima' || s === 'baixo')) { this.at = (this.at + (s === 'cima' ? many - 1 : 1)) % many; this.mark(); this.onPick(); return; }
    if (s !== 'sim') return;
    if (!this.ready) { this.t = 1e3; this.shown = this.line.length; this.draw(); return; }
    if (many) { if (this.asked > GUARD) this.pick(); return; }
    this.talk?.next();
    this.onPick();
    if (this.talk?.over) this.finish(); else this.begin();
  }
  private pick(): void {
    this.onPick();
    if (this.options) { this.options[this.at]!.go(); return; }
    this.talk!.choose(this.at);
    this.begin();
  }
  private finish(cut = false): void { const { done } = this; this.talk = null; done(cut); }

  update(dt: number): void {
    if (this.who === 'lazaro' && this.talk) this.name.textContent = garble('Lázaro', this.failing);
    if (!this.open) return;
    this.t += dt;
    if (!this.whole) {
      let n = Math.max(0, this.shown);
      while (n < this.line.length && this.times[n]! <= this.t) n++;
      if (n !== this.shown) { if (n < this.line.length && Math.floor(n / 3) !== Math.floor(Math.max(0, this.shown) / 3) && !this.recorded) this.onLetter(this.talk?.line?.who ?? 'lua'); this.shown = n; this.draw(); }
    }
    if (this.ready && this.list.childElementCount) { this.asked += dt; this.list.classList.add('on'); }
    this.root.classList.toggle('pronta', this.ready);
  }
}
