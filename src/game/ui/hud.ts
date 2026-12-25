/** Painel da luta: vida, lua, poderes com a recarga, sequência de golpes, a valquíria e o recado da hora. */
import { BOSS, DASH, type Fight, type GameEvent, HERO, SPELLS } from '../rules';
import { again, el } from './dom';
import { type Action, keyMark, type Settings } from './settings';

/** Quanto tempo a sequência espera o próximo acerto. */
const CHAIN = 2.2;
const PAD: Partial<Record<Action, string>> = { ataque: 'X', pesado: 'Y', investida: 'A', crescente: 'RB', constelacao: 'B', eclipse: 'LT', encanto: 'LB', lua: 'RT' };
/** Estrela de quatro pontas em (x, y). */
const spark = (x: number, y: number, r: number) => { const q = r * 0.24; return `<path d="M${x} ${y - r}L${x + q} ${y - q}L${x + r} ${y}L${x + q} ${y + q}L${x} ${y + r}L${x - q} ${y + q}L${x - r} ${y}L${x - q} ${y - q}z"/>`; };
/** Os poderes em traço limpo, num quadro de 48 x 48. A classe `fio` é linha; o resto é cheio. */
const ICONS = {
  investida: `<path d="M12 33C19 32 27 26 32 17C28 28 21 34 12 33z"/><path class="fio" d="M12 26C17 25 21 22 24 17M19 37C27 35 33 30 36 23"/>${spark(34.5, 14, 5.5)}`,
  crescente: '<path d="M22 10A14.5 14.5 0 0 1 22 38A19 19 0 0 0 22 10z"/><path class="fio" d="M16.5 14.5A17 17 0 0 1 16.5 33.5M11.5 18.5A14 14 0 0 1 11.5 29.5"/>',
  constelacao: `<path class="fio" d="M11 30L19 18L28 26L37 14M28 26L32 36"/>${spark(11, 30, 4)}${spark(19, 18, 4.6)}${spark(28, 26, 3.6)}${spark(37, 14, 5.4)}${spark(32, 36, 3.4)}`,
  // O disco fica vazio: quem brilha é a beira, mais grossa de um lado.
  eclipse: '<path fill-rule="evenodd" d="M24 11.5a12.5 12.5 0 1 0 .01 0zM22.8 14.2a10 10 0 1 1-.01 0z"/><path class="fio" d="M9 20A15.6 15.6 0 0 1 17 10.2M39 28A15.6 15.6 0 0 1 31 37.8"/>',
  // A lâmina da foice com a chama da lanterna em cima.
  encanto: '<path d="M10 23C18 14.5 30 14.5 38.5 22.5C29.5 19.6 20 20.6 10 23z"/><path class="fio" d="M35.5 22L25 40"/><path d="M20.5 36.5c-3.3 0-5.3-2.3-5.3-5c0-2.8 2.5-4.2 4.2-7.2c3.4 2.7 6.2 4.7 6.2 7.7c0 2.7-2 4.5-5.1 4.5z"/>',
  // Lua cheia com três mares vazados: com raios em volta ela virava um sol.
  lua: `<path fill-rule="evenodd" d="M24 12.5a11.5 11.5 0 1 0 .01 0zM20 17.4a2.9 2.9 0 1 1-.01 0zM28.6 23.6a3.7 3.7 0 1 1-.01 0zM20.4 28.2a1.9 1.9 0 1 1-.01 0z"/><path class="fio" d="M8.6 28.5A16 16 0 0 0 19.5 39.4M39.4 19.5A16 16 0 0 0 28.5 8.6"/>${spark(37.6, 36.6, 3.2)}`,
} as const;
type Power = keyof typeof ICONS;
const POWERS = Object.keys(ICONS) as Power[];
/** Volta inteira do anel de recarga, de raio 20,5. */
const RING = 2 * Math.PI * 20.5;
/** Medalhão: aro fino por fora com quatro pontas, e o anel da recarga por dentro. */
const MEDAL = `<circle class="fundo" cx="24" cy="24" r="22.6"/><path class="pontas" d="M24 -1.2l1.5 2.6l-1.5 2.6l-1.5-2.6zM24 44l1.5 2.6l-1.5 2.6l-1.5-2.6zM-1.2 24l2.6-1.5l2.6 1.5l-2.6 1.5zM44 24l2.6-1.5l2.6 1.5l-2.6 1.5z"/><circle class="trilho" cx="24" cy="24" r="20.5"/><circle class="anel" cx="24" cy="24" r="20.5" stroke-dasharray="${RING}"/>`;
/** A lanterna ao lado das barras: a chama é a reserva de luar. */
const LANTERN = '<svg class="lanterna" viewBox="0 0 48 72"><circle class="fio" cx="24" cy="6" r="3.6"/><path d="M24 9.5c1.5 4.5 6 6 11 10.5l1.5 3h-25l1.5-3c5-4.5 9.5-6 11-10.5z"/><path class="chama" d="M24 51c-5.3 0-8.5-3.6-8.5-8.2c0-5.3 5-7.5 7.3-14.3c5 4.5 9.7 8.3 9.7 14.3c0 4.6-3.2 8.2-8.5 8.2z"/><path class="fio" d="M13.5 23l-2 31M34.5 23l2 31"/><path d="M9.5 54h29l1.5 3.5l-4 2.5h-6l-6 7l-6-7h-6l-4-2.5z"/></svg>';

/** Uma barra: letras iguais em cima de um tom, entre dois fios finos. Acesa até o que resta, vermelha no que acabou de sair. */
class Bar {
  readonly root: HTMLElement;
  private readonly lit: HTMLElement;
  private readonly lost: HTMLElement;
  private shown = '';
  constructor(kind: string, letter: string, count: number) {
    const row = letter.repeat(count).replace(/</g, '&lt;');
    this.root = el('div', `barra ${kind}`, `<i>${row}</i><s>${row}</s><b>${row}</b>`);
    [this.lost, this.lit] = [this.root.querySelector('s')!, this.root.querySelector('b')!];
  }
  set(now: number, ghost = now): void {
    const cut = (v: number) => `inset(0 ${(100 - Math.min(1, Math.max(0, v)) * 100).toFixed(1)}% 0 0)`, next = cut(now) + cut(ghost);
    if (next === this.shown) return;
    this.shown = next;
    this.lit.style.clipPath = cut(now);
    this.lost.style.clipPath = cut(ghost);
  }
}

export interface Tally { time: number; hits: number; best: number; hurt: number; evades: number; falls: number }
export const freshTally = (): Tally => ({ time: 0, hits: 0, best: 0, hurt: 0, evades: 0, falls: 0 });
/** Nota de uma partida: conta o dano que levou e quantas vezes caiu. */
export function rank({ hurt, falls }: Pick<Tally, 'hurt' | 'falls'>): 'S' | 'A' | 'B' | 'C' { const d = hurt + falls * 90; return d <= 30 ? 'S' : d <= 100 ? 'A' : d <= 220 ? 'B' : 'C'; }

export class Hud {
  readonly root = el('div', 'tela');
  /** Usa os nomes dos botões do controle. */
  pad = false;
  private readonly last = new Map<HTMLElement, string>();
  private readonly powers = POWERS.map((id) => { const e = el('div', 'poder', `<svg viewBox="0 0 48 48">${MEDAL}<g class="sinal">${ICONS[id]}</g></svg><span class="solta"></span>`); e.dataset.poder = id; return { e, id, key: e.querySelector('span')!, ring: e.querySelector<SVGElement>('.anel')!, ready: true, share: -1 }; });
  private readonly lifeBar = new Bar('vida', '/', 40);
  private readonly moonBar = new Bar('lua', '/', 40);
  private readonly foeBar = new Bar('inimiga', '/', 84);
  private readonly lady = el('div', 'dona', '<div class="gotica solta">Valquíria <em>do Inverno</em></div>');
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
  private glow = '';
  private readonly flame: SVGElement;

  constructor(private readonly settings: Settings) {
    this.root.id = 'hud';
    const own = el('div', 'minha', LANTERN), set = el('div', 'poderes'), bars = el('div', 'barras');
    bars.append(this.lifeBar.root, this.moonBar.root);
    own.append(bars);
    this.flame = own.querySelector<SVGElement>('.lanterna')!;
    set.append(...this.powers.map((p) => p.e));
    this.lady.append(this.foeBar.root);
    this.root.append(own, set, this.lady, this.chain, this.note, this.stats);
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
    this.lifeBar.set(this.life.now, this.life.ghost);
    this.lifeBar.root.classList.toggle('fraca', this.life.now < 0.3);
    this.moonBar.set(this.moon);
    const glow = (Math.round(this.moon * 25) / 25).toFixed(2);
    if (glow !== this.glow) { this.glow = glow; this.flame.style.setProperty('--chama', glow); }
    this.flame.classList.toggle('cheia', h.moon >= HERO.moon);
    this.foeBar.set(this.foe.now, this.foe.ghost);
    for (const p of this.powers) {
      const [rest, poor] = p.id === 'investida' ? [h.dash / DASH.rest, 0] : [h.rest[p.id] / SPELLS[p.id].rest, Math.max(0, 1 - h.moon / SPELLS[p.id].cost)];
      const lit = p.id === 'encanto' && h.lit > 0;
      // Falta tempo ou falta lua: o anel fecha até o que estiver mais longe.
      const ready = rest <= 0 && poor <= 0, share = Math.round((lit ? h.lit / SPELLS.encanto.time : 1 - Math.min(1, Math.max(0, rest, poor))) * 100) / 100;
      if (share !== p.share) { p.share = share; p.ring.style.strokeDashoffset = String(RING * (1 - share)); }
      if (ready && !p.ready) again(p.e, 'acende');
      p.ready = ready;
      p.e.classList.toggle('pronto', ready);
      // Enquanto a lâmina está acesa, o anel conta quanto ainda dura.
      p.e.classList.toggle('vivo', lit);
      this.write(p.key, this.pad ? PAD[p.id]! : keyMark(this.settings.keys[p.id]));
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

  private message(f: Fight): string {
    const key = (a: Action) => (this.pad ? PAD[a] : keyMark(this.settings.keys[a])), big = (s: string) => `<span class="gotica">${s}</span>`;
    switch (f.stage) {
      case 'caminho': return !f.ambushed && f.since > 4 && f.since < 13 ? `${key('ataque')} golpe     ${key('pesado')} segure e solte: carregado     ${key('investida')} investida\no mouse mira; a lista de combos está na pausa` : '';
      case 'onda': return f.since < 2 ? big(`Onda ${f.wave + 1} de ${f.place.waves.length}`) : '';
      case 'passagem': return f.since > 1 ? big('A passagem abriu') : '';
      default: return '';
    }
  }
}
