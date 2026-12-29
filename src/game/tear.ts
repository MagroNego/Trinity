/**
 * A falha do Lázaro: metade dele é obscuro, e a imagem dele não fecha. Aqui se decide quanto e quando; quem tira as letras do lugar é a engine
 * (`src/engine/ascii/tear-pass.ts`). Falha pouco e aos trancos quando ele está inteiro, e cada vez mais conforme apanha: no golpe final, toma o corpo todo.
 * A chama no peito não está na lista: é a única coisa nele que não treme.
 */
import { Color, type Object3D } from 'three';
import type { Tear } from '../engine';
import { blowOf } from './foes';
import type { Foe } from './rules';

/** Quantas vezes por segundo a falha troca de desenho. */
const RATE = 15;
const DARK = ['obscuro', 'obscuro-fundo', 'obscuro-falha'], BODY = ['guarda-pele', 'guarda-pano', 'guarda-barra', 'guarda-malha', 'guarda-placa', 'guarda-friso', 'guarda-cabelo', 'guarda-cabo'];
const wild = (n: number): number => { const s = Math.sin(n * 91.7 + 4.3) * 24634.6345; return s - Math.floor(s); };
const clamp = (v: number): number => Math.min(1, Math.max(0, v));

export class Falter {
  readonly tear: Tear;
  /** O corpo trava por uns quadros e alcança depois: é este tempo que ficou para trás. */
  owed = 0;
  stuck = false;
  private t = 0;
  private wait = 0.6;
  private burst = 0;
  private force = 0;
  private jolted = 0;
  private count = 0;
  private flash = 0;

  /** `look` troca as cores e as letras da falha. */
  constructor(at: Object3D, tall: number, look: Partial<Tear> = {}) { this.tear = { at, tall, first: DARK, rest: BODY, amount: 0, spread: 0, smear: 0, reach: 0.3, beat: 0, warm: new Color('#ff2438'), cold: new Color('#46b4ff'), ...look }; }

  /** Um tranco: ele apanhou, sumiu, ou passou da metade da vida. */
  jolt(k: number): void { this.jolted = Math.max(this.jolted, k); }

  /** `flash` é quanto o corpo ainda está aceso de um golpe que levou. */
  update(f: Foe, dt: number, flash = 0): Tear {
    const { tear } = this, hurt = clamp(1 - f.life / f.most) / 0.75, blow = f.state === 'golpe' ? blowOf(f) : null;
    this.t += dt;
    if (flash > this.flash + 0.3) this.jolt(0.45);
    this.flash = flash;
    this.jolted *= Math.exp(-dt * 5.5);
    // As falhas vêm em rajadas curtas, e a espera entre elas encolhe conforme ele apanha.
    this.wait -= dt;
    this.burst -= dt;
    if (this.wait <= 0) {
      const n = ++this.count;
      this.burst = 0.12 + 0.2 * wild(n) + 0.12 * hurt;
      this.force = 0.34 + 0.24 * wild(n + 0.5) + 0.2 * hurt;
      this.wait = this.burst + (0.35 + 1.1 * wild(n + 0.25)) * (1 - 0.6 * hurt);
    }
    const doomed = blow?.shape === 'sentenca' && f.t < blow.from + 0.15 ? clamp(f.t / blow.from) : 0;
    const gust = this.burst > 0 ? this.force : 0, windup = blow && f.t < blow.from && blow.shape !== 'sentenca' ? 0.1 : 0;
    const birth = f.state === 'nasce' ? 0.9 * (1 - clamp(f.t / 0.9)) : 0;
    tear.amount = clamp(Math.max(0.17 + 0.09 * hurt + windup, gust, this.jolted, birth, doomed && 0.3 + 0.55 * doomed ** 2));
    tear.spread = clamp(Math.max(0.3 * hurt + (gust ? 0.15 : 0), 1.1 * this.jolted, birth, 0.2 + doomed * 0.9 - (doomed ? 0 : 0.2)));
    tear.smear = clamp(Math.max(gust * 0.5, this.jolted * 0.9, doomed ** 2 * 0.8, birth) - 0.12);
    tear.reach = 0.2 + 0.38 * Math.max(gust, this.jolted, birth, doomed);
    tear.beat = Math.floor(this.t * RATE);
    // Só trava andando: num golpe, quem luta precisa ver o corpo chegar.
    this.stuck = f.state === 'anda' && gust > 0 && wild(tear.beat * 0.37) < 0.5 && this.owed < 0.1;
    return tear;
  }

  /** Quanto o nome dele embaralha, e com que sorteio. */
  get noise(): { k: number; beat: number } { const { amount, beat } = this.tear; return { k: amount < 0.3 ? 0 : amount, beat }; }
}

/** A cor e a letra da falha de quem saiu do Instituto: o vermelho dos obscuros de um lado, o ouro do rito do outro, e no lugar do erro os números das cartas e estrelas. */
export const RITE: Partial<Tear> = { warm: new Color('#ff2440'), cold: new Color('#ffc247'), marks: 'XIV*+oVI=X*x' };
/** O que rasga sempre, e o que só rasga na falha forte. O ouro e as estrelas não estão aqui: a auréola fica limpa atrás dele. */
const FLESH = ['homunculo-noite', 'homunculo-manto', 'obscuro'], GILT = ['homunculo-carta', 'homunculo-tinta'];
/** A falha dos homúnculos: a mesma do Lázaro, mas quem manda no ritmo é o corpo (`Beast.glitch`), para as faixas saírem do lugar junto com a sombra e a auréola. */
export class Unravel {
  readonly tear: Tear;
  /** Começou agora: é a hora de soltar as letras em volta dele. */
  began = false;
  private t = 0;
  private jolted = 0;
  private flash = 0;
  private was = 0;
  constructor(at: Object3D, tall: number) { this.tear = { at, tall, first: FLESH, rest: GILT, amount: 0, spread: 0, smear: 0, reach: 0.3, beat: 0, warm: RITE.warm!, cold: RITE.cold!, marks: RITE.marks! }; }
  update(f: Foe, dt: number, flash: number, glitch: number): Tear {
    const { tear } = this;
    this.t += dt;
    if (flash > this.flash + 0.3) this.jolted = Math.max(this.jolted, 0.5);
    this.flash = flash;
    this.jolted *= Math.exp(-dt * 6);
    this.began = glitch > 0.3 && this.was <= 0.3 && f.state !== 'morto';
    this.was = glitch;
    // Num golpe a falha fica fraca: quem luta precisa ver o corpo chegar.
    const k = clamp(glitch) * (f.state === 'golpe' ? 0.35 : 1), burst = Math.max(k, this.jolted);
    tear.amount = clamp(0.05 + 0.52 * burst);
    tear.spread = clamp(0.8 * burst - 0.2);
    tear.smear = clamp(0.45 * burst - 0.1);
    tear.reach = 0.12 + 0.42 * burst;
    tear.beat = Math.floor(this.t * RATE);
    return tear;
  }
}

const MARKS = '#%?!10x=/';
/** Ninguém falhando. */
export const STEADY = { k: 0, beat: 0 };
/** Troca umas letras de `text` por letras de erro. Com `k` em 0 devolve o texto como é; os espaços ficam. */
export function garble(text: string, { k, beat }: { k: number; beat: number }): string {
  if (k <= 0) return text;
  return [...text].map((c, i) => (c === ' ' || wild(beat * 1.31 + i * 7.7) > k * 0.42 ? c : MARKS[Math.floor(wild(beat * 2.7 + i * 3.1) * MARKS.length)]!)).join('');
}
