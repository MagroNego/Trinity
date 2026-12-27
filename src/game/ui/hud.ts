/** Painel da luta: vida, lua, poderes com a recarga, sequência de golpes, o chefe, o que ele acabou de juntar e o recado da hora. */
import { FOLK, type NeighborId } from '../folk';
import type { Door } from '../place';
import { ELEMENTS } from '../guardians';
import { type Journey, type Loot, LOOT } from '../journey';
import { DASH, type Fight, type GameEvent, HERO } from '../rules';
import { FLASK, MOVES } from '../skills';
import { el } from './dom';
import { BLOOD, type Cells, GOLD, ICE, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb } from './cells';
import { blade, flame, sign, spear } from './paint';
import { Plate, type Power, POWERS, QUICK_SEATS, ROW, SEATS } from './plate';
import { type Fighting, keyMark, PAD, PAD_QUICK, type Quick, type Settings } from './settings';
import { clock } from './trade';
import { LARDER, PANTRY } from '../pantry';
import type { Skin } from './skin';

/** Quanto tempo a sequência espera o próximo acerto. */
/** Como a tela chama cada encontro de magias, e cada grau do fervor. */
const UNIONS = { estouro: 'Estouro lunar', conjuncao: 'Conjunção', mare: 'Maré', serra: 'Serra', total: 'Eclipse total' } as const, FERVORS = ['', 'acesa', 'viva', 'em chamas'] as const;
/** Quanto tempo a bolsa e um despojo ficam à vista depois de ganhos. */
const PURSE = 4.5, FOUND = 3.6;
export interface Tally { time: number; hits: number; best: number; hurt: number; evades: number; parries: number; falls: number }
export const freshTally = (): Tally => ({ time: 0, hits: 0, best: 0, hurt: 0, evades: 0, parries: 0, falls: 0 });
/** Nota de uma partida: conta o dano que levou e quantas vezes caiu. */
export function rank({ hurt, falls }: Pick<Tally, 'hurt' | 'falls'>): 'S' | 'A' | 'B' | 'C' { const d = hurt + falls * 90; return d <= 30 ? 'S' : d <= 100 ? 'A' : d <= 220 ? 'B' : 'C'; }

const ENTER: Readonly<Record<Door['to'], string>> = { capela: 'entrar na igreja', casa: 'entrar na casa', mina: 'entrar na mina', cisterna: 'descer à cisterna', pomar: 'subir pela corda', fora: 'sair', vila: 'seguir para a Praça do Portal', refugio: 'seguir para o Refúgio', bosque: 'voltar ao Bosque' };
/** As skills da tecla de combinar, e a tecla de que cada uma é a outra metade. Na tela elas ficam em cima, menores. */
const SHIFTED: Readonly<Partial<Record<Power, Fighting>>> = { encalco: 'ataque', caca: 'colheita', preamar: 'chute', vazante: 'aparar' };
/** Quanto um número de crítico fica na tela. */
const WOUND = 0.9;
const ABOVE = { size: 3.2, up: 21 } as const;
/** O que dá para fazer numa terra aberta, fora conversar. */
const TOUCH: Readonly<Record<string, string>> = { arvore: 'colher o outono', seco: 'colher a chuva', degelo: 'colher o calor', moinho: 'examinar o moinho', raiz: 'examinar as raízes', roda: 'girar a roda', mirante: 'olhar a terra de cima', portao: 'abrir o portão', trancado: 'examinar o portão' };
export class Hud {
  readonly root = el('div', 'tela');
  /** Usa os nomes dos botões do controle. */
  pad = false;
  private readonly last = new Map<HTMLElement, string>();
  private readonly plate = new Plate();
  private readonly powers = POWERS.map((id: Power) => { const e = el('div', 'poder solta'); e.dataset.poder = id; return { e, id, ready: true, share: 1, /** O clarão de quando fica pronto, e o tranco de quando falta lua ou tempo. */ flash: 0, deny: 0 }; });
  /** As duas teclas rápidas da bolsa, e o que ainda faz efeito. */
  private readonly quicks = ([0, 1] as const).map((k) => ({ e: el('div', 'poder rapida solta'), key: `rapida${k + 1}` as Quick, sign: 'pocao' as 'pocao' | 'comida', /** Tem algo nela, mesmo que tenha acabado: a poção não some do painel. */ full: false, ready: true, share: 1 }));
  private readonly fed = el('div', 'efeitos solta');
  private readonly lady = el('div', 'dona solta', 'Valquíria do Inverno');
  private readonly chain = el('div', 'golpes solta', 'golpes');
  private readonly note = el('div', 'aviso solta');
  private readonly stats = el('div', 'quadro solta');
  private readonly empty = el('div', 'seca solta', 'sem frascos');
  private readonly purse = el('div', 'bolsa solta');
  private readonly finds = el('div', 'achados solta');
  private readonly way = el('div', 'rumo solta');
  /** O que a bolsa mostra, contando até o que ele tem de verdade, e há quanto tempo mudou. */
  private readonly sum = { coins: -1, sparks: -1, t: 9 };
  private combo = 0;
  /** O que cada barra mostra, e o rastro do que acabou de perder. */
  private readonly life = { now: 1, ghost: 1 };
  private readonly foe = { now: 1, ghost: 1 };
  private moon = 0;
  /** O número da sequência: o último, o tranco e o quanto ainda se vê. */
  private readonly tale = { n: 0, beat: 0, seen: 0 };
  private seen = 0;
  /** A cor de quem está na barra de cima. */
  private tone: Rgb = ICE;
  /** Pixels por `rem` e a tela, em pixels. */
  private readonly size = { u: 16, width: 0, height: 0 };
  private readonly big = { text: '', t: 0, alpha: 0, on: false };
  private readonly cry = { text: '', t: 9 };

  constructor(private readonly settings: Settings) {
    this.root.id = 'hud';
    this.root.append(this.plate.cells.canvas, ...this.powers.map((p) => p.e), ...this.quicks.map((q) => q.e), this.fed, this.lady, this.chain, this.note, this.stats, this.empty, this.purse, this.finds, this.way);
  }

  /** Só mexe na página quando o texto muda. */
  private write(e: HTMLElement, html: string): void { if (this.last.get(e) !== html) { this.last.set(e, html); e.innerHTML = html; } }
  /** O tamanho de uma célula da folha, em fração da tela. */
  get cell(): readonly [number, number] { const { cols, rows } = this.plate.cells; return [1 / cols, 1 / rows]; }
  /** Como uma ação se marca na tela agora: a tecla, ou o botão do controle. */
  mark(a: Fighting): string { return this.pad ? PAD[a][1] : keyMark(this.settings.keys[a]); }
  markQuick(k: 0 | 1): string { const a = `rapida${k + 1}` as Quick; return this.pad ? PAD_QUICK[a] : keyMark(this.settings.keys[a]); }
  /** Uma linha curta no lugar dos recados, por pouco mais de um segundo. */
  tell(text: string, left = 1.3): void { this.told = { text, left }; }
  /** O rumo do lugar marcado no mapa: uma seta, o nome e quantos metros faltam. `angle` 0 aponta para a direita da tela. */
  toward(name: string | null, angle = 0, away = 0): void {
    this.way.classList.toggle('on', name !== null);
    if (name === null) return;
    this.write(this.way, `<b style="rotate:${Math.round((angle * 180) / Math.PI / 5) * 5}deg">&gt;</b>${name}<i>${Math.round(away)} m</i>`);
  }
  private told = { text: '', left: 0 };
  private shout(text: string): void { this.cry.text = text; this.cry.t = 0; }

  /** O que aconteceu neste passo: alimenta a sequência e o placar. */
  react(events: readonly GameEvent[], tally: Tally): void {
    for (const e of events) {
      if (e.type === 'acerto') { tally.hits++; this.combo++; tally.best = Math.max(tally.best, this.combo); this.tale.n = this.combo; this.tale.beat = 1; if (e.crit || e.back) this.wound(e); }
      else if (e.type === 'ferido') tally.hurt += e.damage;
      else if (e.type === 'esquiva') { tally.evades++; this.shout('Esquiva exata'); }
      else if (e.type === 'aparou') { tally.parries++; this.shout('Aparou'); }
      else if (e.type === 'contra') this.shout('Contra ataque');
      // O relógio da rotação: quanto levou o grupo, e em quanto tempo ele está de pé outra vez.
      else if (e.type === 'limpou') this.tell(`grupo em ${e.time.toFixed(1).replace('.', ',')} s, volta em ${e.back} s`, 3.2);
      else if (e.type === 'bebeu') { if (!e.left) this.tell('acabaram os frascos: Firmina vende no Refúgio', 3.5); else if (e.left === FLASK.few) this.tell(`restam ${e.left} frascos`, 2.6); }
      else if (e.type === 'naoBebeu') { const p = this.powers.find((o) => o.id === 'frasco'); if (p) p.deny = 1; if (e.why === 'vazio') this.tell('sem frascos: Firmina vende no Refúgio', 2.4); else if (e.why === 'cheia') this.tell('a lua já está cheia'); }
      else if (e.type === 'gelou') this.shout('Passo preso');
      else if (e.type === 'interrompeu') this.shout('Interrompeu');
      else if (e.type === 'quebrou') this.shout('Guarda quebrada');
      else if (e.type === 'falta') { const p = this.powers.find((o) => o.id === e.move); if (p) p.deny = 1; }
      else if (e.type === 'joelhos') this.shout('Caiu');
      else if (e.type === 'uniao') this.shout(UNIONS[e.union]);
      else if (e.type === 'fervor') this.shout(`Lanterna ${FERVORS[e.level]}`);
      else if (e.type === 'coleta') {
        // Junta os iguais: três retalhos são uma linha só.
        const sum = new Map<Loot, number>();
        for (const d of e.drops) if (d.loot) sum.set(d.loot, (sum.get(d.loot) ?? 0) + d.count);
        for (const [loot, n] of sum) this.found(n > 1 ? `${n} ${LOOT[loot].many}` : LOOT[loot].name);
        this.found(`<i>+${e.drops.reduce((n, d) => n + d.coins, 0)} moedas   +${e.drops.reduce((n, d) => n + d.sparks, 0)} centelhas</i>`);
      }
    }
  }

  /** Os críticos e os golpes pelas costas, em número, em cima de quem levou. Os comuns não aparecem: seriam ruído. */
  private readonly wounds: { e: HTMLElement; target: object; x: number; y: number; z: number; sum: number; crit: boolean; t: number }[] = [];
  private wound({ target, x, y, z, damage, crit, back }: { target: object; x: number; y: number; z: number; damage: number; crit: boolean; back: boolean }): void {
    // Dois no mesmo alvo quase juntos somam: um número só, que cresce.
    let w = this.wounds.find((o) => o.target === target && o.t < 0.3);
    if (!w) { if (this.wounds.length > 7) this.wounds.shift()!.e.remove(); w = { e: el('div', 'ferida solta'), target, x, y, z, sum: 0, crit: false, t: 0 }; this.wounds.push(w); this.root.append(w.e); }
    w.sum += damage;
    w.crit ||= crit;
    w.t = 0;
    w.e.className = `ferida solta${w.crit ? ' critica' : ''}`;
    w.e.innerHTML = `${w.sum}<i>${w.crit ? (back ? 'crítico, costas' : 'crítico') : 'costas'}</i>`;
  }
  /** Leva os números para onde os golpes foram: sobem um pouco e somem. */
  drift(spot: (who: { x: number; z: number }, up: number) => readonly [x: number, y: number], dt: number): void {
    for (const w of this.wounds) {
      w.t += dt;
      const k = Math.min(1, w.t / WOUND), [x, y] = spot(w, w.y + 1.65 + 0.6 * (1 - (1 - k) ** 3)), pop = w.crit ? 1 + 0.5 * Math.max(0, 1 - w.t / 0.12) : 1;
      Object.assign(w.e.style, { transform: `translate(${x * innerWidth}px, ${y * innerHeight}px) translate(-50%, -50%) scale(${pop})`, opacity: String(1 - Math.max(0, k - 0.6) / 0.4) });
      if (k >= 1) w.e.remove();
    }
    for (let i = this.wounds.length - 1; i >= 0; i--) if (this.wounds[i]!.t >= WOUND) this.wounds.splice(i, 1);
  }

  /** Um despojo novo: uma linha embaixo da bolsa, que some sozinha. */
  private found(text: string): void { const e = el('div', '', text); this.finds.append(e); while (this.finds.children.length > 4) this.finds.firstChild!.remove(); setTimeout(() => e.remove(), FOUND * 1000); }

  update(fight: Fight, dt: number, stats: string, { coins, sparks, pantry, quick, taken }: Pick<Journey, 'coins' | 'sparks' | 'pantry' | 'quick' | 'taken'>): void {
    const { sum } = this;
    this.quicks.forEach((q, k) => {
      const id = quick[k] ?? null, n = id ? pantry[id] : 0, sip = id && PANTRY[id].heal ? fight.sip / LARDER.sip : 0;
      Object.assign(q, { sign: id ? PANTRY[id].dish : 'pocao', full: !!id, ready: n > 0 && sip <= 0, share: n > 0 ? 1 - sip : 0 });
      q.e.classList.toggle('pronto', q.ready);
      this.write(q.e, `${this.markQuick(k as 0 | 1)} ${id ? `<b${n ? '' : ' class="pouco"'}>x${n}</b>` : '<i>vazia</i>'}`);
    });
    this.write(this.fed, (['pocao', 'comida'] as const).flatMap((d) => { const t = taken[d]; return t ? [`<div>${PANTRY[t.id].name}<b>${clock(t.left)}</b></div>`] : []; }).join(''));
    if (sum.coins < 0) Object.assign(sum, { coins, sparks });
    sum.t = Math.round(sum.coins) === coins && Math.round(sum.sparks) === sparks ? sum.t + dt : 0;
    for (const [k, v] of [['coins', coins], ['sparks', sparks]] as const) sum[k] = Math.abs(v - sum[k]) < 0.6 ? v : sum[k] + (v - sum[k]) * (1 - Math.exp(-7 * dt));
    this.write(this.purse, `<span class="moedas">${Math.round(sum.coins)}</span><span class="centelhas">${Math.round(sum.sparks)}</span>`);
    this.purse.classList.toggle('on', sum.t < PURSE || fight.stage === 'refugio');
    const h = fight.hero, b = fight.boss, fade = 1 - Math.exp(-4 * dt);
    for (const [bar, v] of [[this.life, h.life / fight.might.life], [this.foe, b ? b.life / b.guard.life : 1]] as const) { bar.now = Math.max(0, v); bar.ghost = v > bar.ghost ? v : bar.ghost + (v - bar.ghost) * fade; }
    this.dry = !fight.flasks;
    this.empty.classList.toggle('on', this.dry);
    this.moon += (h.moon / HERO.moon - this.moon) * (1 - Math.exp(-12 * dt));
    if (h.moon >= HERO.moon && this.moon > 0.985) this.moon = 1;
    for (const p of this.powers) {
      const [rest, poor] = p.id === 'investida' ? [fight.dashes ? 0 : h.dash / DASH.rest, 0] : p.id === 'frasco' ? [h.flask / FLASK.rest, fight.flasks ? 0 : 1] : [h.moves[p.id] / MOVES[p.id].rest, MOVES[p.id].cost ? Math.max(0, 1 - h.moon / MOVES[p.id].cost) : 0];
      // Falta tempo ou falta lua: acende até o que estiver mais longe.
      const ready = rest <= 0 && poor <= 0;
      p.share = 1 - Math.min(1, Math.max(0, rest, poor));
      p.deny = Math.max(0, p.deny - dt / 0.3);
      if (ready && !p.ready) p.flash = 1;
      p.flash = Math.max(0, p.flash - dt / 0.4);
      p.ready = ready;
      p.e.classList.toggle('pronto', ready);
      const twin = SHIFTED[p.id];
      // A tecla de combinar, sozinha, também esquiva; e é ela que fica à mão.
      this.write(p.e, p.id === 'investida' ? `${this.pad ? this.mark('investida') : this.mark('combinar')} <b>${'·'.repeat(fight.dashes)}</b>` : p.id === 'frasco' ? `${this.mark('frasco')} <b${fight.flasks <= FLASK.few ? ' class="pouco"' : ''}>x${fight.flasks}</b>` : twin ? `${this.mark('combinar')} ${p.id === 'encalco' || p.id === 'vazante' ? this.mark(twin) : ''}` : this.mark(p.id as Fighting));
    }
    // Quem conta são as regras: um golpe levado ou três segundos sem acertar zeram.
    if (!fight.streak.n) this.combo = 0;
    this.write(this.chain, fight.fervor ? `golpes  ·  lanterna ${FERVORS[fight.fervor]}` : 'golpes');
    this.chain.classList.toggle('on', this.combo > 1);
    const { tale, big } = this, here = this.boss(fight), ease = (v: number, on: boolean, time: number) => Math.min(1, Math.max(0, v + (on ? dt : -dt) / time));
    tale.beat *= Math.exp(-9 * dt);
    tale.seen = ease(tale.seen, this.combo > 1, 0.3);
    this.seen = ease(this.seen, here, 0.6);
    this.lady.classList.toggle('on', here);
    if (b && this.last.get(this.lady) !== b.guard.name) {
      const { element } = b.guard, { color, core } = ELEMENTS[element];
      this.write(this.lady, b.guard.name);
      this.tone = element === 'gelo' ? ICE : mix(rgb(color), rgb(core), 0.35);
      this.lady.style.color = `rgb(${this.tone.map((v) => Math.round(v * 255)).join(' ')})`;
    }
    this.told.left -= dt;
    const say = this.told.left > 0 ? this.told.text : this.message(fight), title = this.headline(fight);
    this.note.classList.toggle('on', !!say);
    if (say) { this.write(this.note, say); this.note.classList.toggle('longo', say.split('\n').length > 2); }
    if (title && (title !== big.text || !big.on)) { big.text = title; big.t = 0; }
    big.on = !!title;
    big.t += dt;
    big.alpha = ease(big.alpha, big.on, 0.35);
    this.cry.t += dt;
    this.write(this.stats, stats);
  }
  private boss({ boss: b }: Fight): boolean { return !!b && b.state !== 'vencida' && b.state !== 'desce'; }

  resize(skin: Skin): void {
    this.plate.resize(skin);
    const { w, h, cols, rows } = this.plate.cells, { u } = skin, r = devicePixelRatio || 1;
    Object.assign(this.size, { u, width: skin.width, height: skin.height });
    this.powers.forEach((p) => Object.assign(p.e.style, { left: `${(ROW.x + SEATS[p.id].at * ROW.step - 1) * u / r}px`, top: `${(skin.height - (SEATS[p.id].above ? ABOVE.up + 1.5 : ROW.up - ROW.size - 0.7) * u) / r}px`, width: `${((ROW.size + 2) * u) / r}px` }));
    this.quicks.forEach((q, k) => { const { at, above } = QUICK_SEATS[k]!; Object.assign(q.e.style, { left: `${(ROW.x + at * ROW.step - 1) * u / r}px`, top: `${(skin.height - (above ? ABOVE.up + 1.5 : ROW.up - ROW.size - 0.7) * u) / r}px`, width: `${((ROW.size + 2) * u) / r}px` }); });
    Object.assign(this.chain.style, { left: `${((cols - 30) * w) / r}px`, top: `${((Math.round(rows * 0.36) + 5.8) * h) / r}px`, width: `${(23 * w) / r}px` });
  }
  /** A parte em células: a chama do luar, a luz da vida que sai dela, os sinais e a lança da valquíria. Anda no passo da interface, e não no da cena. */
  paint(time: number, over: (c: Cells) => void = () => {}): void {
    const { plate, life, foe, moon, tale, big, cry } = this, { cells: c } = plate, { cols, rows } = c, { u, width, height } = this.size;
    c.clear();
    if (tale.seen > 0) plate.words(String(tale.n), cols - 9, Math.round(rows * 0.36), 1, tale.beat, tale.seen);
    if (big.alpha > 0) plate.words(big.text, cols / 2, Math.round(rows * 0.17), 0.5, 0, big.alpha, big.t / 0.5);
    if (cry.t < 1) plate.words(cry.text, cols / 2, Math.round(rows * 0.26), 0.5, Math.exp(-cry.t * 6), Math.min(1, (1 - cry.t) * 4), cry.t / 0.18);
    plate.spread();
    const low = life.now < 0.3 && life.now > 0, throb = low ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
    flame(c, 8 * u, height - 3.2 * u, 13.6 * u, 3.3 * u, moon, time);
    blade(c, 13 * u, height - 5.6 * u, 34 * u, 2.7 * u, 1, mix(PALE, BLOOD, low ? 0.6 + 0.4 * throb : 0), low ? BLOOD : MOONLIGHT, time, 1, (s) => (s < life.now ? 'cheia' : s < life.ghost ? 'perdida' : 'vazia'));
    this.line(c, u, height, moon, time);
    if (!this.tuning) for (const p of this.powers) { const { at, above } = SEATS[p.id], side = above ? ABOVE.size : ROW.size, shake = p.deny ? 0.35 * p.deny * Math.sin(time * 60) : 0; sign(c, plate.icon(p.id, side * u), (ROW.x + at * ROW.step + (ROW.size - side) / 2 + shake) * u, height - (above ? ABOVE.up : ROW.up) * u, p.ready ? 1 : p.share * 0.98, Math.max(p.flash, 0.6 * p.deny)); }
    if (!this.tuning) this.quicks.forEach((q, k) => { const { at, above } = QUICK_SEATS[k]!, side = above ? ABOVE.size : ROW.size * 0.86; if (q.full) sign(c, plate.icon(q.sign, side * u), (ROW.x + at * ROW.step + (ROW.size - side) / 2) * u, height - (above ? ABOVE.up : ROW.up) * u, q.ready ? 1 : q.share * 0.98, 0); });
    this.guards(c);
    if (this.seen > 0.5) spear(c, width / 2, 5.4 * u, 62 * u, foe.now, foe.ghost, this.tone, time);
    over(c);
    c.flush();
  }

  /** O painel da lanterna está aberto: a régua aparece inteira, com o número. Em jogo, só uma marca colada na chama. */
  tuning = false;
  /** Onde a lanterna bebe. Pulsa quando a lua passa da marca; sem frasco ela não serve para nada, e some: quem fala então é o aviso embaixo da chama. */
  private line(c: Cells, u: number, height: number, moon: number, time: number): void {
    const { on, at } = this.settings.lantern;
    if (!on || (this.dry && !this.tuning)) return;
    const y = Math.round((height - 3.2 * u - 13.6 * u * (0.24 + 0.76 * at)) / c.h), low = moon < at, color = low ? mix(GOLD, PALE, 0.5 + 0.5 * Math.sin(time * 9)) : GOLD, put = (x: number, ch: string) => { c.tone(x, y, NIGHT, 0.75); c.ink(x, y, ch, color); };
    if (!this.tuning) { const x = Math.round((8 * u + 2.9 * u) / c.w); put(x, '<'); put(x + 1, '-'); return; }
    for (const [from, to] of [[3 * u, 5.1 * u], [10.9 * u, 12.4 * u]] as const) for (let x = Math.round(from / c.w); x < to / c.w; x++) put(x, '-');
    const text = String(Math.round(at * 100)), x0 = Math.round((3 * u) / c.w) - text.length - 1;
    [...text].forEach((ch, i) => put(x0 + i, ch));
  }
  private dry = false;
  /** Quem está na briga: onde está a cabeça dele, quanto resta de vida, quanto da postura já se foi, se a guarda está aberta e se está marcado. */
  foes: readonly { id: number; x: number; y: number; life: number; k: number; open: boolean; hunt: boolean; big: boolean }[] = [];
  /** O rastro do que cada um acabou de perder. */
  private readonly lost = new Map<number, number>();
  /** Em cima de cada um, duas linhas: a vida, que esvazia da direita para a esquerda, e embaixo a postura, que enche em ouro e pisca inteira quando a guarda abre. */
  private guards(c: Cells): void {
    for (const id of this.lost.keys()) if (!this.foes.some((f) => f.id === id)) this.lost.delete(id);
    for (const f of this.foes) {
      const wide = f.big ? 15 : 11, x0 = Math.round(f.x * c.cols - wide / 2), y = Math.round(f.y * c.rows), full = Math.round(f.k * wide), left = Math.max(1, Math.ceil(f.life * wide)), was = this.lost.get(f.id) ?? f.life, ghost = Math.max(f.life, was - 0.018);
      this.lost.set(f.id, ghost);
      for (let i = 0; i < wide; i++) {
        const alive = i < left, fell = !alive && i < Math.ceil(ghost * wide), on = f.open || i < full;
        c.tone(x0 + i, y - 1, NIGHT, 0.8);
        c.ink(x0 + i, y - 1, alive ? '8' : fell ? '=' : '.', alive ? mix(BLOOD, PALE, f.hunt ? 0.45 : 0.12) : fell ? PALE : BLOOD, alive || fell ? 1 : 0.4);
        c.tone(x0 + i, y, NIGHT, 0.8);
        c.ink(x0 + i, y, on ? '=' : '.', f.open ? PALE : on ? GOLD : MOONLIGHT, on ? 1 : 0.4);
      }
      if (f.hunt) for (const x of [x0 - 1, x0 + wide]) { c.tone(x, y - 1, NIGHT, 0.8); c.ink(x, y - 1, x < x0 ? '<' : '>', PALE); }
    }
  }
  /** A arca da casa já foi aberta? */
  emptied: (place: string) => boolean = () => false;
  private message(f: Fight): string {
    const key = (a: Fighting) => `<b class="golpe">${this.pad ? PAD[a][1] : keyMark(this.settings.keys[a])}</b>`;
    if (f.hero.act?.kind === 'descanso') return f.hero.act.t > 1 && f.hero.act.t < 5 ? 'ande para levantar' : '';
    if (f.place.ring) return f.since < 6 ? `suba até a porta acesa\n${key('falar')} pular a subida` : '';
    if (f.door && !f.near) return `${key('falar')} ${ENTER[f.door.to]}`;
    if (f.near === 'arca' || f.near === 'bau') return this.emptied(f.place.id) ? 'a arca está vazia' : `${key('falar')} abrir a arca`;
    if (f.near && TOUCH[f.near]) return f.hero.act?.kind === 'coleta' || (f.near === 'arvore' && f.place.freed?.()) || (f.near === 'seco' && f.place.freed?.('chuva')) || (f.near === 'degelo' && f.place.freed?.('neve')) ? '' : `${key('falar')} ${TOUCH[f.near]}`;
    if (f.seat && !(f.stage === 'refugio' && f.near)) return `${key('falar')} sentar e descansar`;
    if (f.stage === 'refugio') { const p = f.near ? FOLK[f.near as NeighborId] : null; return p ? `<span class="gotica quem">${p.name}</span>\n${key('falar')} ${p.ask}` : f.since > 3 && f.since < 11 && f.place.id === 'refugio' ? 'chegue perto de alguém para falar\na passagem da lua leva de volta à jornada' : ''; }
    // O que fica para trás ao passar se perde: vale avisar.
    if (((f.stage === 'passagem' && !f.place.land) || f.stage === 'vencido') && f.drops.length && f.since > 1.5) return `ainda há espólios no chão\n${key('coletar')} colher com a lanterna`;
    if (f.stage === 'caminho' && !f.ambushed && !f.woken.size && f.since >= 13 && f.since < 23) return `segure ${key('combinar')} e quatro teclas mudam:\n${key('ataque')} encalço     ${key('aparar')} vazante     ${key('chute')} preamar     ${key('colheita')} caça às bruxas\nbata sem parar para quebrar a guarda deles; as rotações estão na pausa, em Skills`;
    // Só no começo: numa terra aberta ele volta a este estado depois de cada briga.
    return f.stage === 'caminho' && !f.ambushed && !f.woken.size && f.since > 4 && f.since < 13 ? `${key('ataque')} ceifa     ${key('colheita')} ${key('condensacao')} ${key('chute')} ${key('marca')} skills     ${key('combinar')} investida; segurando, corre     ${key('aparar')} aparar; segurado, guarda\nquem vai bater acende: é a hora de aparar, e o golpe seguinte é o contra-ataque\n${f.place.land ? `${key('mapa')} mapa     ` : ''}${key('lanterna')} lanterna: com quanto de lua ela bebe     as skills estão na pausa` : '';
  }
  private headline(f: Fight): string {
    return f.stage === 'onda' && f.since < 2 ? `Onda ${f.wave + 1} de ${f.place.waves.length}` : f.stage === 'vencido' && f.since > 1.2 ? 'Andar vencido' : f.stage === 'passagem' && f.passage === 'nova' && f.since > 1 && (!f.place.land || f.since < 7) ? (f.place.climb ? 'A escada abriu' : 'A passagem abriu') : '';
  }
}
