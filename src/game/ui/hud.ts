/** Painel da luta: vida, lua, poderes com a recarga, sequência de golpes, a valquíria e o recado da hora. */
import { BOSS, DASH, type Fight, type GameEvent, HERO, SPELLS } from '../rules';
import { BLOOD, ICE, mix, MOONLIGHT, NIGHT, PALE } from './cells';
import { again, el } from './dom';
import { blade, phase, shade, sign, SIGNS, spear } from './paint';
import { type Action, keyName, type Settings } from './settings';
import type { Skin } from './skin';

/** Quanto tempo a sequência espera o próximo acerto. */
const CHAIN = 2.2;
const PAD: Partial<Record<Action, string>> = { investida: 'A', crescente: 'RB', constelacao: 'Y', lua: 'RT' };
const POWERS = Object.keys(SIGNS) as (keyof typeof SIGNS)[];

export interface Tally { time: number; hits: number; best: number; hurt: number; evades: number; falls: number }
export const freshTally = (): Tally => ({ time: 0, hits: 0, best: 0, hurt: 0, evades: 0, falls: 0 });
/** Nota de uma partida: conta o dano que levou e quantas vezes caiu. */
export function rank({ hurt, falls }: Pick<Tally, 'hurt' | 'falls'>): 'S' | 'A' | 'B' | 'C' { const d = hurt + falls * 90; return d <= 30 ? 'S' : d <= 100 ? 'A' : d <= 220 ? 'B' : 'C'; }

export class Hud {
  readonly root = el('div', 'tela');
  /** Usa os nomes dos botões do controle. */
  pad = false;
  private readonly last = new Map<HTMLElement, string>();
  private readonly powers = POWERS.map((id, i) => { const e = el('div', 'poder solta'); e.dataset.poder = id; e.style.left = `${14.2 + i * 6.4}rem`; return { id, e, ready: true, share: 1, flash: 0 }; });
  private readonly lady = el('div', 'dona gotica solta', 'Valquíria <em>do Inverno</em>');
  private readonly chain = el('div', 'golpes solta', '<b class="gotica"></b><span>golpes</span>');
  private readonly count = this.chain.querySelector('b')!;
  private readonly note = el('div', 'aviso solta');
  private readonly stats = el('div', 'quadro solta');
  private combo = 0;
  private wait = 0;
  /** O que cada barra mostra, e o rastro do que acabou de perder. */
  private readonly life = { now: 1, ghost: 1 };
  private readonly foe = { now: 1, ghost: 1 };
  private moon = 0;

  constructor(private readonly settings: Settings) {
    this.root.id = 'hud';
    this.root.append(...this.powers.map((p) => p.e), this.lady, this.chain, this.note, this.stats);
  }

  /** Só mexe na página quando o texto muda. */
  private write(e: HTMLElement, html: string): void { if (this.last.get(e) !== html) { this.last.set(e, html); e.innerHTML = html; } }
  private shout(text: string): void { const e = el('div', 'grito-curto gotica solta', text); this.root.append(e); setTimeout(() => e.remove(), 1000); }

  /** O que aconteceu neste passo: alimenta a sequência e o placar. */
  react(events: readonly GameEvent[], tally: Tally): void {
    for (const e of events) {
      if (e.type === 'acerto') { tally.hits++; this.combo++; this.wait = CHAIN; tally.best = Math.max(tally.best, this.combo); this.count.textContent = String(this.combo); again(this.count, 'bate'); }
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
      // Falta tempo ou falta lua: o sinal acende até o que estiver mais longe.
      p.share = 1 - Math.min(1, Math.max(0, rest, poor));
      const ready = rest <= 0 && poor <= 0;
      if (ready && !p.ready) p.flash = 1;
      p.ready = ready;
      p.flash = Math.max(0, p.flash - dt / 0.35);
      p.e.classList.toggle('pronto', ready);
      this.write(p.e, this.pad ? PAD[p.id]! : keyName(this.settings.keys[p.id][0]!));
    }
    this.wait -= dt;
    if (this.wait <= 0) this.combo = 0;
    this.chain.classList.toggle('on', this.combo > 1);
    this.lady.classList.toggle('on', this.boss(fight));
    const say = this.message(fight);
    this.note.classList.toggle('on', !!say);
    if (say) this.write(this.note, say);
    this.write(this.stats, stats);
  }
  private boss({ boss: b }: Fight): boolean { return !!b && b.state !== 'vencida' && b.state !== 'desce'; }

  /** A parte em células: a lua, a lâmina da vida, os sinais dos poderes e a lança de gelo dela. */
  paint(skin: Skin, fight: Fight): void {
    const { fine, veil, u, width, height, time } = skin, { life, foe } = this, weak = life.now < 0.3 && life.now > 0, throb = weak ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
    shade(veil, 21 * u, height - 7 * u, 40 * u, 19 * u, NIGHT, 0.86);
    blade(fine, 13 * u, height - 5.6 * u, 34 * u, 2.7 * u, 1, mix(PALE, BLOOD, weak ? 0.6 + 0.4 * throb : 0), weak ? BLOOD : MOONLIGHT, time, 1, (s) => (s < life.now ? 'cheia' : s < life.ghost ? 'perdida' : 'vazia'));
    phase(fine, 8.6 * u, height - 8.4 * u, 5 * u, this.moon, time);
    for (const [i, p] of this.powers.entries()) sign(fine, p.id, (17.2 + i * 6.4) * u, height - 15.4 * u, p.ready ? 1 : p.share * 0.98, p.flash);
    if (this.boss(fight)) shade(veil, width / 2, 4.6 * u, 44 * u, 7.5 * u, NIGHT, 0.7);
    if (this.boss(fight)) spear(fine, width / 2, 5.4 * u, 62 * u, foe.now, foe.ghost, ICE, time);
  }

  private message(f: Fight): string {
    const key = (a: Action) => (this.pad ? ({ ataque: 'X', investida: 'A' } as Record<string, string>)[a] : keyName(this.settings.keys[a][0]!)), big = (s: string) => `<span class="gotica">${s}</span>`;
    switch (f.stage) {
      case 'caminho': return !f.ambushed && f.since > 4 && f.since < 13 ? `${key('ataque')} ataca    ${key('investida')} investe\nataque durante a investida para rasgar` : '';
      case 'onda': return f.since < 2 ? big(`Onda ${f.wave + 1} de ${f.place.waves.length}`) : '';
      case 'passagem': return f.since > 1 ? big('A passagem abriu') : '';
      default: return '';
    }
  }
}
