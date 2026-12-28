/**
 * As tomadas de cinema da abertura e do fim: a câmera num ponto da terra, andando devagar, com ele no quadro ou não, e uma voz contando por cima. Tudo é o
 * próprio jogo: nenhuma imagem pronta. O que se diz está em `stories/lua.ts`; aqui, onde a câmera fica e o que ele faz enquanto isso.
 */
import type { Shot } from './stories/lua';
import { el } from './ui/dom';
import type { Step } from './ui/input';
import type { Voice } from './ui/voice';

/** Uma tomada. Os lugares são em metros da terra: leste e sul, como em `world/bosque.ts`. */
export interface Take {
  /** O meio do quadro, a altura dele e quantos pontos vale um metro. */
  readonly at: readonly [u: number, v: number]; readonly up: number; readonly zoom: number;
  /** Quanto a câmera anda por segundo, e quanto se aproxima. */
  readonly drift: readonly [u: number, v: number]; readonly near?: number;
  /** Ele, se aparece: onde está, para onde olha e o que faz. */
  readonly man?: { readonly at: readonly [number, number]; readonly to: readonly [number, number]; readonly does: 'ceifa' | 'anda' | 'fica' | 'senta' };
  /** A lanterna: na mão dele, ainda não, ou no chão, à espera, em `lamp`. */
  readonly lamp: 'mao' | 'nada' | readonly [u: number, v: number];
  /** Quanta luz do dia sobra. */
  readonly day?: number;
}
export const TAKES: Readonly<Record<Shot['at'], Take>> = {
  trigal: { at: [39.4, 121], up: 1, zoom: 132, drift: [-0.1, 0], near: 0.006, man: { at: [38.6, 122.7], to: [38.2, 118], does: 'ceifa' }, lamp: 'nada' },
  bosque: { at: [19, 0], up: 2.2, zoom: 70, drift: [0.2, 0.1], lamp: 'nada' },
  vila: { at: [98.6, 266], up: 2.4, zoom: 62, drift: [0.24, 0], lamp: 'nada' },
  passo: { at: [109, 394], up: 1.8, zoom: 84, drift: [-0.2, 0], lamp: 'nada' },
  torre: { at: [-172, 26], up: 5.4, zoom: 52, drift: [0, 0], near: 0.012, lamp: 'nada' },
  volta: { at: [43.4, 104.6], up: 1.8, zoom: 86, drift: [0.12, 0.08], man: { at: [38.4, 97], to: [52, 112], does: 'anda' }, lamp: 'nada', day: 0.6 },
  estrada: { at: [50, 108.4], up: 0.9, zoom: 122, drift: [0, 0], near: 0.008, man: { at: [44.6, 103.6], to: [51.4, 111.3], does: 'anda' }, lamp: [51.4, 111.3], day: 0.12 },
  seca: { at: [14.6, 119.4], up: 0.9, zoom: 165, drift: [0.06, 0], near: 0.006, man: { at: [14, 120.6], to: [13.6, 116], does: 'ceifa' }, lamp: 'mao' },
  lanterna: { at: [31.4, 122.9], up: 1.05, zoom: 330, drift: [0, 0], near: 0.01, man: { at: [31.4, 122.9], to: [36, 128], does: 'fica' }, lamp: 'mao', day: 0.55 },
  refugio: { at: [-162.6, 29], up: 1.2, zoom: 104, drift: [0.14, 0], man: { at: [-163.4, 30.4], to: [-161, 35], does: 'senta' }, lamp: 'mao' },
};

/** Escurecer entre duas tomadas, em segundos; e a pausa antes da primeira fala e depois da última. */
const DIP = 0.55, LEAD = 0.7, TAIL = 0.6;
/** O que a fita pede ao jogo: mostrar uma tomada, `t` segundos depois de ela começar, com `line` falas já começadas. */
export interface Stage { shoot(take: Take, t: number, line: number, dt: number): void }

export class Film {
  readonly root = el('div', 'fita');
  private readonly dark = el('div', 'breu');
  private readonly tip = el('div', 'dica');
  private shots: readonly Shot[] = [];
  private at = 0;
  private t = 0;
  /** Falas começadas nesta tomada. */
  private line = 0;
  private spoke = false;
  /** Quanto de tela preta: 1 é tudo. */
  private shade = 1;
  /** Desde quando esta tomada está acabando. */
  private leaving = false;
  private done: (() => void) | null = null;
  constructor(private readonly stage: Stage, private readonly voice: Voice) { this.root.append(this.dark, voice.root, this.tip); voice.root.classList.add('narra'); }
  get on(): boolean { return this.done !== null; }
  play(shots: readonly Shot[], done: () => void, pad = false): void {
    this.voice.hush();
    Object.assign(this, { shots, at: 0, t: 0, line: 0, spoke: false, shade: 1, leaving: false, done });
    this.tip.innerHTML = `<kbd>${pad ? 'A' : 'Enter'}</kbd>adianta     <kbd>${pad ? 'B' : 'Esc'}</kbd>pula`;
    this.root.classList.add('on');
  }
  /** A voz começou outra fala: quem está em cena pode esperar por ela. */
  spoken(): void { this.line++; }
  step(s: Step): void { if (s === 'volta' || s === 'pausa') this.end(); else if (s === 'sim' && this.spoke) { this.voice.hush(); this.leaving = true; } }
  private end(): void {
    const { done } = this;
    this.voice.hush();
    this.done = null;
    done?.();
    // O breu só sai com a cortina já fechada: senão a última tomada piscaria.
    this.dark.style.opacity = '1';
    setTimeout(() => { if (!this.on) this.root.classList.remove('on'); }, 700);
  }
  update(dt: number): void {
    const shot = this.shots[this.at];
    if (!this.on) return;
    if (!shot) { this.end(); return; }
    this.stage.shoot(TAKES[shot.at], this.t, this.line, dt);
    this.t += dt;
    if (!this.spoke && this.t > LEAD) { this.spoke = true; this.voice.say(shot.beats); }
    this.voice.update(dt);
    if (this.spoke && !this.voice.busy) this.leaving = true;
    this.shade = Math.min(1, Math.max(0, this.shade + (this.leaving ? dt : -dt) / (this.leaving ? DIP + TAIL : DIP)));
    this.dark.style.opacity = String(Math.max(0, this.leaving ? (this.shade * (DIP + TAIL) - TAIL) / DIP : this.shade));
    if (this.leaving && this.shade >= 1) { this.at++; Object.assign(this, { t: 0, line: 0, spoke: false, leaving: false }); }
  }
}
