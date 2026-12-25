/** Painel da luta: vida, lua, poderes com a recarga, sequência de golpes, a valquíria e o recado da hora. */
import { BOSS, DASH, type Fight, type GameEvent, HERO, type Spell, SPELLS } from '../rules';
import { again, el } from './dom';
import { type Action, keyName, type Settings } from './settings';

/** Quanto tempo a sequência espera o próximo acerto. */
const CHAIN = 2.2;
const ICONS: Record<'investida' | Spell, string> = {
  investida: '<path d="M3 6l6 6-6 6M12 6l6 6-6 6"/>',
  crescente: '<path d="M8 3a9 9 0 1 1 0 18 11 11 0 0 0 0-18z"/>',
  constelacao: '<path d="M4 18l5-9 6 4 5-9"/><path d="M4 18h.01M9 9h.01M15 13h.01M20 4h.01" stroke-width="5"/>',
  lua: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9h.01M14 14h.01M15 8.5h.01" stroke-width="3.4"/>',
};
const PAD: Partial<Record<Action, string>> = { investida: 'A', crescente: 'RB', constelacao: 'Y', lua: 'RT' };
const POWERS = Object.keys(ICONS) as (keyof typeof ICONS)[];

export interface Tally { time: number; hits: number; best: number; hurt: number; evades: number; falls: number }
export const freshTally = (): Tally => ({ time: 0, hits: 0, best: 0, hurt: 0, evades: 0, falls: 0 });
/** Nota de uma partida: conta o dano que levou e quantas vezes caiu. */
export function rank({ hurt, falls }: Pick<Tally, 'hurt' | 'falls'>): 'S' | 'A' | 'B' | 'C' { const d = hurt + falls * 90; return d <= 30 ? 'S' : d <= 100 ? 'A' : d <= 220 ? 'B' : 'C'; }

export class Hud {
  readonly root = el('div');
  /** Usa os nomes dos botões do controle. */
  pad = false;
  private readonly last = new Map<HTMLElement, string>();
  private readonly life = this.gauge('sangue');
  private readonly moon = this.gauge('luar');
  private readonly lady = this.gauge('');
  private readonly ladyBox = el('div', 'dona', '<div class="cartaz">Valquíria <em>do Inverno</em></div>');
  private readonly left = el('div', 'vida');
  private readonly powers = POWERS.map((id) => { const e = el('div', 'poder', `<div class="losango"></div><svg viewBox="0 0 24 24">${ICONS[id]}</svg><kbd></kbd>`); e.dataset.poder = id; return { id, e, key: e.querySelector('kbd')!, ready: true }; });
  private readonly chain = el('div', 'golpes', '<b class="cartaz"></b><span class="cartaz">golpes</span>');
  private readonly count = this.chain.querySelector('b')!;
  private readonly note = el('div', 'aviso');
  private readonly stats = el('div', 'quadro');
  private combo = 0;
  private wait = 0;

  constructor(private readonly settings: Settings) {
    this.root.id = 'hud';
    this.root.className = 'tela';
    this.root.style.pointerEvents = 'none';
    const row = el('div', 'poderes');
    row.append(...this.powers.map((p) => p.e));
    this.left.append(row, this.life.box, this.moon.box);
    this.ladyBox.append(this.lady.box);
    this.root.append(this.left, this.ladyBox, this.chain, this.note, this.stats);
  }

  private gauge(kind: string) {
    const box = el('div', `medidor ${kind}`, '<s></s><u></u>'), [ghost, fill] = box.children as unknown as HTMLElement[];
    return { box, set: (share: number) => { const t = `scaleX(${Math.max(0, Math.min(1, share)).toFixed(3)})`; for (const e of [fill!, ghost!]) if (e.style.transform !== t) e.style.transform = t; } };
  }
  /** Só mexe na página quando o texto muda. */
  private write(e: HTMLElement, html: string): void { if (this.last.get(e) !== html) { this.last.set(e, html); e.innerHTML = html; } }
  private shout(text: string): void { const e = el('div', 'grito-curto cartaz', text); this.root.append(e); setTimeout(() => e.remove(), 950); }

  /** O que aconteceu neste passo: alimenta a sequência e o placar. */
  react(events: readonly GameEvent[], tally: Tally): void {
    for (const e of events) {
      if (e.type === 'acerto') { tally.hits++; this.combo++; this.wait = CHAIN; tally.best = Math.max(tally.best, this.combo); this.count.textContent = String(this.combo); again(this.count, 'bate'); }
      else if (e.type === 'ferido') { tally.hurt += e.damage; this.combo = 0; }
      else if (e.type === 'esquiva') { tally.evades++; this.shout('esquiva exata'); }
      else if (e.type === 'joelhos') this.shout('ela caiu');
    }
  }

  update(fight: Fight, dt: number, stats: string): void {
    const h = fight.hero, b = fight.boss;
    this.life.set(h.life / HERO.life);
    this.left.classList.toggle('pouca', h.life > 0 && h.life < HERO.life * 0.3);
    this.moon.set(h.moon / HERO.moon);
    for (const p of this.powers) {
      const rest = p.id === 'investida' ? h.dash : h.rest[p.id], whole = p.id === 'investida' ? DASH.rest : SPELLS[p.id].rest, poor = p.id !== 'investida' && h.moon < SPELLS[p.id].cost;
      const ready = rest <= 0 && !poor;
      // Falta tempo ou falta lua: o losango enche do que estiver mais longe.
      p.e.style.setProperty('--falta', Math.max(0, Math.min(1, rest / whole), poor && p.id !== 'investida' ? 1 - h.moon / SPELLS[p.id].cost : 0).toFixed(2));
      if (ready !== p.ready) { p.ready = ready; if (ready) again(p.e, 'estala'); else p.e.classList.remove('estala'); }
      p.e.classList.toggle('pronto', ready);
      this.write(p.key, this.pad ? PAD[p.id]! : keyName(this.settings.keys[p.id][0]!));
    }
    this.wait -= dt;
    if (this.wait <= 0) this.combo = 0;
    this.chain.classList.toggle('on', this.combo > 1);
    this.ladyBox.classList.toggle('on', !!b && b.state !== 'vencida' && b.state !== 'desce');
    if (b) this.lady.set(b.life / BOSS.life);
    const say = this.message(fight);
    this.note.classList.toggle('on', !!say);
    if (say) this.write(this.note, say);
    this.write(this.stats, stats);
  }

  private message(f: Fight): string {
    const key = (a: Action) => (this.pad ? ({ ataque: 'X', investida: 'A' } as Record<string, string>)[a] : keyName(this.settings.keys[a][0]!)), big = (s: string) => `<span class="cartaz">${s}</span>`;
    switch (f.stage) {
      case 'caminho': return !f.ambushed && f.since > 4 && f.since < 13 ? `${key('ataque')} ataca    ${key('investida')} investe\nataque durante a investida para rasgar` : '';
      case 'onda': return f.since < 2 ? big(`onda ${f.wave + 1} de ${f.place.waves.length}`) : '';
      case 'passagem': return f.since > 1 ? big('a passagem abriu') : '';
      default: return '';
    }
  }
}
