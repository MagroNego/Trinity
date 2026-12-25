/** Painel da luta: vida, lua, poderes com a recarga, sequência de golpes, a valquíria e o recado da hora. */
import { BOSS, DASH, type Fight, type GameEvent, HERO, SPELLS } from '../rules';
import { el } from './dom';
import { LIFE, Plate, type Power, POWERS, SLOT, weak } from './plate';
import { type Action, keyMark, type Settings } from './settings';
import type { Skin } from './skin';

/** Quanto tempo a sequência espera o próximo acerto. */
const CHAIN = 2.2;
const PAD: Partial<Record<Action, string>> = { ataque: 'X', pesado: 'Y', investida: 'A', crescente: 'RB', constelacao: 'B', eclipse: 'LT', encanto: 'LB', lua: 'RT' };
export interface Tally { time: number; hits: number; best: number; hurt: number; evades: number; falls: number }
export const freshTally = (): Tally => ({ time: 0, hits: 0, best: 0, hurt: 0, evades: 0, falls: 0 });
/** Nota de uma partida: conta o dano que levou e quantas vezes caiu. */
export function rank({ hurt, falls }: Pick<Tally, 'hurt' | 'falls'>): 'S' | 'A' | 'B' | 'C' { const d = hurt + falls * 90; return d <= 30 ? 'S' : d <= 100 ? 'A' : d <= 220 ? 'B' : 'C'; }

export class Hud {
  readonly root = el('div', 'tela');
  /** Usa os nomes dos botões do controle. */
  pad = false;
  private readonly last = new Map<HTMLElement, string>();
  private readonly plate = new Plate();
  private readonly powers = POWERS.map((id: Power) => { const e = el('div', 'poder solta'); e.dataset.poder = id; return { e, id, ready: true, share: 1, /** O clarão de quando fica pronto. */ flash: 0, lit: false }; });
  private readonly lady = el('div', 'dona solta', 'Valquíria do Inverno');
  private readonly chain = el('div', 'golpes solta', 'golpes');
  private readonly note = el('div', 'aviso solta');
  private readonly stats = el('div', 'quadro solta');
  private combo = 0;
  private wait = 0;
  /** O que cada barra mostra, e o rastro do que acabou de perder. */
  private readonly life = { now: 1, ghost: 1 };
  private readonly foe = { now: 1, ghost: 1 };
  private moon = 0;
  /** O número da sequência: o último, o tranco e o quanto ainda se vê. */
  private readonly tale = { n: 0, beat: 0, seen: 0 };
  private seen = 0;
  private readonly big = { text: '', t: 0, alpha: 0, on: false };
  private readonly cry = { text: '', t: 9 };

  constructor(private readonly settings: Settings) {
    this.root.id = 'hud';
    this.root.append(this.plate.cells.canvas, ...this.powers.map((p) => p.e), this.lady, this.chain, this.note, this.stats);
  }

  /** Só mexe na página quando o texto muda. */
  private write(e: HTMLElement, html: string): void { if (this.last.get(e) !== html) { this.last.set(e, html); e.innerHTML = html; } }
  private shout(text: string): void { this.cry.text = text; this.cry.t = 0; }

  /** O que aconteceu neste passo: alimenta a sequência e o placar. */
  react(events: readonly GameEvent[], tally: Tally): void {
    for (const e of events) {
      if (e.type === 'acerto') { tally.hits++; this.combo++; this.wait = CHAIN; tally.best = Math.max(tally.best, this.combo); this.tale.n = this.combo; this.tale.beat = 1; }
      else if (e.type === 'ferido') { tally.hurt += e.damage; this.combo = 0; }
      else if (e.type === 'esquiva') { tally.evades++; this.shout('Esquiva exata'); }
      else if (e.type === 'joelhos') this.shout('Ela caiu');
    }
  }

  update(fight: Fight, dt: number, stats: string): void {
    const h = fight.hero, b = fight.boss, fade = 1 - Math.exp(-4 * dt);
    for (const [bar, v] of [[this.life, h.life / HERO.life], [this.foe, b ? b.life / BOSS.life : 1]] as const) { bar.now = Math.max(0, v); bar.ghost = v > bar.ghost ? v : bar.ghost + (v - bar.ghost) * fade; }
    this.moon += (h.moon / HERO.moon - this.moon) * (1 - Math.exp(-12 * dt));
    if (h.moon >= HERO.moon && this.moon > 0.985) this.moon = 1;
    for (const p of this.powers) {
      const [rest, poor] = p.id === 'investida' ? [h.dash / DASH.rest, 0] : [h.rest[p.id] / SPELLS[p.id].rest, Math.max(0, 1 - h.moon / SPELLS[p.id].cost)];
      // Falta tempo ou falta lua: acende até o que estiver mais longe. Enquanto a lâmina está acesa, o sinal conta quanto ainda dura.
      const ready = rest <= 0 && poor <= 0;
      p.lit = p.id === 'encanto' && h.lit > 0;
      p.share = p.lit ? h.lit / SPELLS.encanto.time : 1 - Math.min(1, Math.max(0, rest, poor));
      if (ready && !p.ready) p.flash = 1;
      p.flash = Math.max(0, p.flash - dt / 0.4);
      p.ready = ready;
      p.e.classList.toggle('pronto', ready || p.lit);
      this.write(p.e, this.pad ? PAD[p.id]! : keyMark(this.settings.keys[p.id]));
    }
    this.wait -= dt;
    if (this.wait <= 0) this.combo = 0;
    this.chain.classList.toggle('on', this.combo > 1);
    const { tale, big } = this, here = this.boss(fight), ease = (v: number, on: boolean, time: number) => Math.min(1, Math.max(0, v + (on ? dt : -dt) / time));
    tale.beat *= Math.exp(-9 * dt);
    tale.seen = ease(tale.seen, this.combo > 1, 0.3);
    this.seen = ease(this.seen, here, 0.6);
    this.lady.classList.toggle('on', here);
    const say = this.message(fight), title = this.headline(fight);
    this.note.classList.toggle('on', !!say);
    if (say) this.write(this.note, say);
    if (title && (title !== big.text || !big.on)) { big.text = title; big.t = 0; }
    big.on = !!title;
    big.t += dt;
    big.alpha = ease(big.alpha, big.on, 0.35);
    this.cry.t += dt;
    this.write(this.stats, stats);
  }
  private boss({ boss: b }: Fight): boolean { return !!b && b.state !== 'vencida' && b.state !== 'desce'; }

  /** Onde cada coisa fica na grade, contando de baixo. */
  private place(): { cols: number; rows: number; powers: number; base: number; lady: number } {
    const { cols, rows } = this.plate.cells;
    return { cols, rows, powers: cols - 5 - SLOT * POWERS.length, base: rows - 15, lady: Math.min(124, cols - 40) };
  }
  resize(skin: Skin): void {
    this.plate.resize(skin);
    const { w, h } = this.plate.cells, r = devicePixelRatio || 1, at = this.place(), put = (e: HTMLElement, x: number, y: number, wide: number) => Object.assign(e.style, { left: `${(x * w) / r}px`, top: `${(y * h) / r}px`, width: `${(wide * w) / r}px` });
    this.powers.forEach((p, i) => put(p.e, at.powers + i * SLOT, at.base + 10.4, SLOT));
    put(this.chain, at.cols - 30, Math.round(at.rows * 0.36) + 5.8, 23);
    put(this.lady, 0, 3, at.cols);
  }
  /** A parte em células. Anda no passo da interface, e não no da cena. */
  paint(time: number): void {
    const { plate, life, foe, moon, tale, big, cry } = this, at = this.place(), low = life.now < 0.3;
    plate.cells.clear();
    plate.lantern(7, at.base - 1, moon, time);
    plate.vitals(22, at.base + 4, 72, life.now, life.ghost, moon, low ? weak(0.5 + 0.5 * Math.sin(time * 8)) : LIFE);
    this.powers.forEach((p, i) => plate.sign(p.id, at.powers + i * SLOT, at.base + 2, p.share, p.ready, p.lit ? 0.5 : p.flash));
    if (this.seen > 0) plate.lady(Math.round((at.cols - at.lady) / 2), 7, at.lady, foe.now, foe.ghost);
    if (tale.seen > 0) plate.words(String(tale.n), at.cols - 9, Math.round(at.rows * 0.36), 1, tale.beat, tale.seen);
    if (big.alpha > 0) plate.words(big.text, at.cols / 2, Math.round(at.rows * 0.72), 0.5, 0, big.alpha, big.t / 0.5);
    if (cry.t < 1) plate.words(cry.text, at.cols / 2, Math.round(at.rows * 0.26), 0.5, Math.exp(-cry.t * 6), Math.min(1, (1 - cry.t) * 4), cry.t / 0.18);
    plate.spread();
    plate.cells.flush();
  }

  private message(f: Fight): string {
    const key = (a: Action) => `<b class="golpe">${this.pad ? PAD[a] : keyMark(this.settings.keys[a])}</b>`;
    return f.stage === 'caminho' && !f.ambushed && f.since > 4 && f.since < 13 ? `${key('ataque')} golpe     ${key('pesado')} segure e solte: carregado     ${key('investida')} investida\no mouse mira; a lista de combos está na pausa` : '';
  }
  private headline(f: Fight): string {
    return f.stage === 'onda' && f.since < 2 ? `Onda ${f.wave + 1} de ${f.place.waves.length}` : f.stage === 'passagem' && f.since > 1 ? 'A passagem abriu' : '';
  }
}
