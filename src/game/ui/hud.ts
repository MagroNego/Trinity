/** Painel da luta: vida, lua, poderes com a recarga, sequência de golpes, o chefe, o que ele acabou de juntar e o recado da hora. */
import { CHARMS } from '../charms';
import { duelOf } from '../duelists';
import { COMBO, type Drill } from '../drill';
import type { Lessons } from '../lessons';
import { type Box, Room } from './room';
import { FOLK, type NeighborId } from '../folk';
import type { brief } from '../diary';
import type { Door } from '../place';
import { ELEMENTS } from '../guardians';
import { chestAt, type Journey, type Loot, LOOT } from '../journey';
import { FERVOR, type Fight, type GameEvent, HERO, FOES } from '../rules';
import { ASH, KEYED } from '../ashes';
import { FLASK, MOVES } from '../skills';
import { garble, STEADY } from '../tear';
import { el } from './dom';
import { type Cells, GOLD, ICE, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb } from './cells';
import { ARC, bossBar, coldBlade, emberBlade, foeBar } from './gauge';
import { type Emblem, Emblems } from './emblems';
import { Icons } from './icons';
import { flame } from './paint';
import { FINE, PANEL, Plate, type Power, POWERS, quickSeat, seat } from './plate';
import { Signs, stamp } from './signs';
import { type Action, type Fighting, keyMark, PAD, PAD_QUICK, type Quick, type Settings } from './settings';
import { clock } from './trade';
import { type Good, LARDER, PANTRY } from '../pantry';
import type { Skin } from './skin';

/** Como a tela chama cada encontro de magias, e cada grau do fervor. */
const UNIONS = { estouro: 'Estouro lunar', conjuncao: 'Conjunção', mare: 'Maré', serra: 'Serra', total: 'Eclipse total' } as const, FERVORS = ['', 'acesa', 'viva', 'em chamas'] as const;
/** Quanto tempo a bolsa e um despojo ficam à vista depois de ganhos. */
const PURSE = 4.5, FOUND = 3.6;
export interface Tally { time: number; hits: number; best: number; hurt: number; evades: number; parries: number; falls: number }
export const freshTally = (): Tally => ({ time: 0, hits: 0, best: 0, hurt: 0, evades: 0, parries: 0, falls: 0 });
/** Nota de uma partida: conta o dano que levou e quantas vezes caiu. */
export type Grade = 'S' | 'A' | 'B' | 'C';
/** `life` é a vida inteira dele: o que conta é que parte dela se perdeu, e não o número. */
export function rank({ hurt, falls }: Pick<Tally, 'hurt' | 'falls'>, life = 100): Grade { const d = (hurt * 100) / life + falls * 90; return d <= 30 ? 'S' : d <= 100 ? 'A' : d <= 220 ? 'B' : 'C'; }

const ENTER: Readonly<Record<Door['to'], string>> = { capela: 'entrar na igreja', casa: 'entrar na casa', mina: 'entrar na mina', cisterna: 'descer à cisterna', pomar: 'subir pela corda', fora: 'sair', lua: 'subir a escadaria', passo: 'descer ao Passo' };
/** As skills da tecla de combinar, e a tecla de que cada uma é a outra metade. Na tela elas ficam em cima, menores. */
const SHIFTED: Readonly<Partial<Record<Power, Fighting>>> = { encalco: 'ataque', caca: 'colheita', preamar: 'chute', vazante: 'aparar' };
/** Quanto um número de crítico fica na tela. */
const WOUND = 0.9;
/** A seta da tecla Shift, como está escrita nela. */
const UP = '<svg class="maiuscula" viewBox="0 0 16 16"><path d="M8 1.5L14.6 8.6H11V14.5H5V8.6H1.4z"/></svg>';
/** Quantos segundos sem luta nenhuma até a fila recuar, e quanto dela continua à vista. */
const QUIET = { after: 4, left: 0.42 } as const;
/** O que dá para fazer numa terra aberta, fora conversar. */
const TOUCH: Readonly<Record<string, string>> = { arvore: 'colher o outono', seco: 'colher a chuva', degelo: 'colher o calor', moinho: 'examinar o moinho', raiz: 'examinar as raízes', roda: 'girar a roda', mirante: 'olhar a terra de cima', portao: 'abrir o portão', trancado: 'examinar o portão' };
/** A cor do cristal de adamantita. */
const ADAMANT = rgb('#46dcbc'), /** A vida de quem tem a chama no peito, e a cor dela no instante em que a imagem falha. */ EMBER = rgb('#5aaeff'), RIFT = rgb('#ff2f45');
export class Hud {
  readonly root = el('div', 'tela');
  /** Usa os nomes dos botões do controle. */
  pad = false;
  private readonly last = new Map<HTMLElement, string>();
  private readonly plate = new Plate();
  /** O Ashband está na mão: a fila mostra as skills dele, cada uma na tecla que é dela. */
  private ringed = false;
  /** A folha miúda, de tudo o que é barra, chama e sinal, e dos avisos no meio da luta. */
  private readonly small = new Plate(FINE);
  private readonly sheet = this.small.cells;
  private signs = new Signs(this.small.atlas);
  private cold = coldBlade(this.small.atlas, 16);
  /** O sopro na chama quando ele gasta luar, e o clarão quando o luar volta. */
  private readonly breath = { last: 0, gust: 0, flare: 0 };
  private readonly icons = new Icons();
  /** Há quanto tempo nada acontece, e quanto a fila já recuou. */
  private readonly quiet = { t: 0, k: 0 };
  private readonly powers = POWERS.map((id: Power) => { const e = el('div', 'poder solta'); e.dataset.poder = id; return { e, id, ready: true, share: 1, /** Falta luar, e não tempo. */ poor: false, /** O clarão de quando sai e de quando volta, e o tranco de quando não dá. */ flash: 0, deny: 0 }; });
  /** As duas teclas rápidas da bolsa, e o que ainda faz efeito. */
  private readonly quicks = ([0, 1] as const).map((k) => ({ e: el('div', 'poder rapida solta'), key: `rapida${k + 1}` as Quick, /** O que está nela, mesmo que tenha acabado: a poção não some do painel. */ id: null as Good | null, ready: true, share: 1 }));
  private readonly fed = el('div', 'efeitos solta');
  private readonly lady = el('div', 'dona solta', 'Valquíria do Inverno');
  private readonly chain = el('div', 'golpes solta', 'golpes');
  private readonly note = el('div', 'aviso solta');
  private readonly stats = el('div', 'quadro solta');
  /** Os números da vida e do luar. */
  private readonly vita = el('div', 'vida solta');
  private readonly lunar = el('div', 'luar solta');
  /** A beira da tela que sangra quando resta pouca vida. */
  private readonly peril = el('div', 'perigo');
  /** O canto de cima, à direita, numa coluna só: a missão, a bolsa e os achados. Um empurra o outro, e nunca se cobrem. */
  private readonly corner = el('div', 'canto');
  private readonly quest = el('div', 'missao solta');
  /** O que a missão mostrava, e há quanto tempo mudou: quando muda, ela clareia. */
  private readonly errand = { key: '', t: 9 };
  private readonly purse = el('div', 'bolsa solta');
  private readonly finds = el('div', 'achados solta');
  private readonly way = el('div', 'rumo solta');
  /** A prova que está correndo: o nome, quanto falta fazer e quanto tempo resta. */
  private readonly test = el('div', 'prova solta');
  private readonly combo_ = el('div', 'treino solta');
  /** O que dá para fazer com uma prova da terra: nada, se já foi feita ou está correndo; nulo, se isto não é uma. */
  trial: (id: string) => string | { readonly note: string } | null = () => null;
  /** Em cima de quem tem alguma coisa para ele: a campanha, um pedido, ou a espera do que ele foi buscar. */
  private readonly badges = el('div', 'emblemas');
  private readonly emblems = new Emblems();
  /** A fogueira mais perto, na beira da tela, do lado em que ela está. */
  private readonly hearth = el('div', 'fogo');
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
    this.root.append(this.badges, this.peril, this.sheet.canvas, this.plate.cells.canvas, ...this.powers.map((p) => p.e), ...this.quicks.map((q) => q.e), this.vita, this.lunar, this.fed, this.lady, this.chain, this.note, this.stats, this.corner, this.way, this.hearth, this.test, this.combo_);
    this.corner.append(this.quest, this.purse, this.finds);
  }

  /** Só mexe na página quando o texto muda. */
  /** Quanto a imagem do vilão está falhando: o nome dele e a barra falham junto. */
  failing = STEADY;
  private write(e: HTMLElement, html: string): void { if (this.last.get(e) !== html) { this.last.set(e, html); e.innerHTML = html; } }
  /** O tamanho de uma célula da folha, em fração da tela. */
  get cell(): readonly [number, number] { const { cols, rows } = this.plate.cells; return [1 / cols, 1 / rows]; }
  /** Como uma ação se marca na tela agora: a tecla, ou o botão do controle. */
  mark(a: Fighting): string { return this.pad ? PAD[a][1] : keyMark(this.settings.keys[a]); }
  markQuick(k: 0 | 1): string { const a = `rapida${k + 1}` as Quick; return this.pad ? PAD_QUICK[a] : keyMark(this.settings.keys[a]); }
  /** Embaixo do sinal cabe pouco: do direcional basta a seta, e a combinação dispensa o sinal de mais. */
  private brief(key: string): string { return key.replace('Direcional ', '').replace(' + ', ' '); }
  /** Uma linha curta no lugar dos recados, por pouco mais de um segundo. */
  tell(text: string, left = 1.3): void { this.told = { text, left }; }
  /** O rumo do lugar marcado no mapa: uma seta, o nome e quantos metros faltam. `angle` 0 aponta para a direita da tela. */
  toward(name: string | null, angle = 0, away = 0): void {
    this.way.classList.toggle('on', name !== null);
    if (name === null) return;
    this.write(this.way, `<b style="rotate:${Math.round((angle * 180) / Math.PI / 5) * 5}deg">&gt;</b>${name}<i>${Math.round(away)} m</i>`);
  }
  /** Um ponto azul em cima de quem tem algo a dizer: aceso para um pedido, com um anel para quem espera uma entrega, apagado para o que ainda é cedo. `x` e `y` em fração da tela. */
  people(list: readonly { readonly id: string; readonly x: number; readonly y: number; readonly mark: Emblem; readonly level?: number; readonly near: boolean }[]): void {
    const { badges } = this;
    while (badges.childElementCount < list.length) badges.append(el('div', 'emblema'));
    [...badges.children].forEach((node, i) => {
      const e = node as HTMLElement, p = list[i];
      e.classList.toggle('on', !!p);
      if (!p) return;
      this.write(e, `<i class="${p.mark}"></i>${p.level && p.near ? `<span class="solta">nível ${p.level}</span>` : ''}`);
      e.style.transform = `translate(${(p.x * innerWidth).toFixed(1)}px, ${(p.y * innerHeight).toFixed(1)}px)`;
    });
  }
  /** Um ponto azul na beira da tela, do lado da chama que foge. Com ela à vista, some. */
  stray(at: { x: number; y: number } | null): void {
    const e = this.hearth, seen = at && at.x > 0.03 && at.x < 0.97 && at.y > 0.03 && at.y < 0.8;
    e.classList.toggle('on', !!at && !seen);
    if (!at || seen) return;
    // Do meio da tela na direção dela, até a primeira beira livre: em cima passa o rumo e a voz; embaixo, o painel; à direita, a missão e os achados.
    const dx = at.x - 0.5, dy = at.y - 0.5, k = Math.min(0.445 / Math.max(1e-6, Math.abs(dx)), (dy < 0 ? 0.28 : 0.2) / Math.max(1e-6, Math.abs(dy)));
    const x = 0.5 + dx * k, y = Math.max(x > 0.8 ? 0.42 : x < 0.2 ? 0.32 : 0, 0.5 + dy * k);
    e.style.left = `${(x * 100).toFixed(1)}%`;
    e.style.top = `${(y * 100).toFixed(1)}%`;
  }
  /** A prova da terra que está correndo. Sem nenhuma, some. */
  /** `text` no lugar da conta e do tempo, quando a prova não é contra o relógio. */
  prova(now: { readonly name: string; readonly count?: readonly [number, number]; readonly left?: number; readonly share: number; readonly text?: string; readonly hurry?: boolean } | null): void {
    const e = this.test;
    e.classList.toggle('on', !!now);
    if (!now) return;
    e.classList.toggle('pressa', now.hurry ?? (now.left ?? 9) < 3);
    e.style.setProperty('--resta', now.share.toFixed(3));
    this.write(e, `<b class="gotica">${now.name}</b><span>${now.text ?? `${now.count![0]} de ${now.count![1]}<i>${now.left!.toFixed(1).replace('.', ',')} s</i>`}</span>`);
  }
  /** A tira do treino: as oito skills na ordem, com as teclas dele. A próxima fica acesa, e o que ela faz vem escrito embaixo. */
  drill(d: Drill | null): void {
    const e = this.combo_, { keys } = this.settings;
    e.classList.toggle('on', !!d?.on);
    if (!d?.on) return;
    const name = (a: Action): string => (this.pad ? PAD[a as Fighting]?.[1] ?? '' : keyMark(keys[a])), all = d.glowing, now = COMBO[d.step]!;
    e.style.setProperty('--resta', d.left.toFixed(3));
    e.classList.toggle('pressa', d.mode !== 'aprende' && d.step > 0);
    const title = all ? 'Combo completo' : d.mode === 'aprende' ? 'Aprenda o combo' : d.mode === 'emenda' ? 'Agora de uma vez, sem parar' : 'O combo do espantalho';
    this.write(e, `<b class="gotica">${title}</b><ol>${COMBO.map((b, i) => `<li class="${all || i < d.step ? 'foi' : i === d.step ? 'vez' : ''}"><span>${b.keys.map((k) => `<kbd>${name(k)}</kbd>`).join('<u>+</u>')}</span><em>${b.name}</em></li>`).join('')}</ol><p>${all ? 'dá para repetir quando quiser' : now.tip.replace(/\((\w+)\)/g, (_, a: string) => name(a as Action))}</p>`);
  }
  /** A missão que ele segue. Sem nenhuma, o canto fica limpo. */
  mission(now: ReturnType<typeof brief>, dt: number): void {
    const { errand, quest } = this, key = now ? `${now.id} ${now.text} ${now.count?.[0] ?? ''}` : '';
    // A primeira vez que aparece não é novidade: ele acabou de abrir o jogo.
    errand.t = key === errand.key ? errand.t + dt : errand.key ? 0 : 9;
    errand.key = key;
    quest.classList.toggle('on', !!now);
    quest.classList.toggle('nova', errand.t < 1.4);
    quest.classList.toggle('pronta', !!now?.done);
    if (now) this.write(quest, `<img alt="" src="${this.emblems.of(now.main ? 'campanha' : now.done ? 'entrega' : 'pedido', 3)}"><b>${now.title}</b><span>${now.text}${now.count ? `<i>${now.count[0]}/${now.count[1]}</i>` : ''}</span>`);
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
      else if (e.type === 'encalhou') this.shout('Encalhado');
      else if (e.type === 'prendeu') this.shout('Preso');
      else if (e.type === 'gelou' || e.type === 'enraizou') this.shout('Passo preso');
      else if (e.type === 'cristal') { if (FOES[e.foe.kind].chief) this.shout(e.left ? 'Cristal partido' : 'Sem proteção'); }
      else if (e.type === 'murchou') this.shout('O canto parou');
      else if (e.type === 'interrompeu') this.shout('Interrompeu');
      else if (e.type === 'quebrou') this.shout('Guarda quebrada');
      else if (e.type === 'falta') { const p = this.powers.find((o) => o.id === e.move); if (p) p.deny = 1; }
      else if (e.type === 'cinza-falta') { const p = this.powers.find((o) => o.id !== 'investida' && o.id !== 'frasco' && KEYED[o.id] === e.ash); if (p) p.deny = 1; if (e.why === 'cinza') this.tell('falta cinza no chão: jogue o punhado antes', 1.6); }
      else if (e.type === 'joelhos') this.shout('Caiu');
      else if (e.type === 'uniao') this.shout(UNIONS[e.union]);
      else if (e.type === 'fervor') this.shout(`Lanterna ${FERVORS[e.level]}`);
      else if (e.type === 'coleta') {
        // Junta os iguais: três retalhos são uma linha só.
        const sum = new Map<Loot, number>();
        for (const d of e.drops) if (d.charm) this.found(`<b class="usa">${CHARMS[d.charm].name}</b>`);
        for (const d of e.drops) if (d.loot) sum.set(d.loot, (sum.get(d.loot) ?? 0) + d.count);
        for (const [loot, n] of sum) this.found(n > 1 ? `${n} ${LOOT[loot].many}` : LOOT[loot].name);
        if (e.drops.some((d) => d.coins || d.sparks)) this.found(`<i>+${e.drops.reduce((n, d) => n + d.coins, 0)} moedas   +${e.drops.reduce((n, d) => n + d.sparks, 0)} centelhas</i>`);
      }
    }
  }

  /** Os críticos e os golpes pelas costas, em número, em cima de quem levou. Os comuns não aparecem: seriam ruído. */
  private readonly wounds: { e: HTMLElement; target: object; x: number; y: number; z: number; sum: number; crit: boolean; t: number; w: number; h: number; /** Quanto ele já subiu para não cobrir ninguém. */ lift: number }[] = [];
  private readonly room = new Room();
  private wound({ target, x, y, z, damage, crit, back }: { target: object; x: number; y: number; z: number; damage: number; crit: boolean; back: boolean }): void {
    // Dois no mesmo alvo quase juntos somam: um número só, que cresce.
    let w = this.wounds.find((o) => o.target === target && o.t < 0.3);
    if (!w) { if (this.wounds.length > 7) this.wounds.shift()!.e.remove(); w = { e: el('div', 'ferida solta'), target, x, y, z, sum: 0, crit: false, t: 0, w: 0, h: 0, lift: 0 }; this.wounds.push(w); this.root.append(w.e); }
    w.sum += damage;
    w.crit ||= crit;
    w.t = 0;
    w.e.className = `ferida solta${w.crit ? ' critica' : ''}`;
    w.e.innerHTML = `${w.sum}<i>${w.crit ? (back ? 'crítico, costas' : 'crítico') : 'costas'}</i>`;
    w.w = 0; // mudou de tamanho: mede de novo
  }
  /** Leva os números para onde os golpes foram: sobem um pouco e somem. `names` são os textos que já estão na tela: nenhum número os cobre, nem outro número. */
  drift(spot: (who: { x: number; z: number }, up: number) => readonly [x: number, y: number], dt: number, names: readonly Box[] = []): void {
    this.room.clear(names);
    for (const w of this.wounds) {
      w.t += dt;
      const k = Math.min(1, w.t / WOUND), [x, y] = spot(w, w.y + 1.65 + 0.6 * (1 - (1 - k) ** 3)), pop = w.crit ? 1 + 0.5 * Math.max(0, 1 - w.t / 0.12) : 1;
      if (!w.w) { w.w = w.e.offsetWidth; w.h = w.e.offsetHeight; }
      // Quem já subiu não desce de volta quando o de baixo some: o número não dança.
      const base = y * innerHeight + w.h / 2, at = this.room.put({ x: x * innerWidth, y: base - w.lift, w: w.w, h: w.h });
      w.lift = base - at;
      Object.assign(w.e.style, { transform: `translate(${x * innerWidth}px, ${at - w.h / 2}px) translate(-50%, -50%) scale(${pop})`, opacity: String(1 - Math.max(0, k - 0.6) / 0.4) });
      if (k >= 1) w.e.remove();
    }
    for (let i = this.wounds.length - 1; i >= 0; i--) if (this.wounds[i]!.t >= WOUND) this.wounds.splice(i, 1);
  }

  /** Um despojo novo: uma linha embaixo da bolsa, que some sozinha. */
  /** Uma linha na coluna do que ele acabou de ganhar. */
  found(text: string): void { const e = el('div', '', text); this.finds.append(e); while (this.finds.children.length > 4) this.finds.firstChild!.remove(); setTimeout(() => e.remove(), FOUND * 1000); }

  update(fight: Fight, dt: number, stats: string, { coins, sparks, pantry, quick, taken }: Pick<Journey, 'coins' | 'sparks' | 'pantry' | 'quick' | 'taken'>): void {
    const { sum } = this;
    this.quicks.forEach((q, k) => {
      const id = quick[k] ?? null, n = id ? pantry[id] : 0, sip = id && PANTRY[id].heal ? fight.sip / LARDER.sip : 0;
      Object.assign(q, { id, ready: n > 0 && sip <= 0, share: n > 0 ? 1 - sip : 0 });
      q.e.classList.toggle('pronto', q.ready);
      this.write(q.e, `${sip > 0 && n ? `<em>${Math.ceil(fight.sip)}</em>` : ''}${id ? `<b${n ? '' : ' class="pouco"'}>x${n}</b>` : ''}<span class="tecla-de">${this.brief(this.markQuick(k as 0 | 1))}</span>`);
    });
    this.feast(taken);
    if (sum.coins < 0) Object.assign(sum, { coins, sparks });
    sum.t = Math.round(sum.coins) === coins && Math.round(sum.sparks) === sparks ? sum.t + dt : 0;
    for (const [k, v] of [['coins', coins], ['sparks', sparks]] as const) sum[k] = Math.abs(v - sum[k]) < 0.6 ? v : sum[k] + (v - sum[k]) * (1 - Math.exp(-7 * dt));
    this.write(this.purse, `<span class="moedas">${Math.round(sum.coins)}</span><span class="centelhas">${Math.round(sum.sparks)}</span>`);
    this.purse.classList.toggle('on', sum.t < PURSE || fight.stage === 'refugio');
    const h = fight.hero, b = fight.boss, { lord } = fight, fade = 1 - Math.exp(-4 * dt);
    for (const [bar, v] of [[this.life, h.life / fight.might.life], [this.foe, b ? b.life / b.guard.life : lord ? lord.life / lord.most : this.seen > 0 ? 0 : 1]] as const) { bar.now = Math.max(0, v); bar.ghost = v > bar.ghost ? v : bar.ghost + (v - bar.ghost) * fade; }
    this.dry = !fight.flasks;
    // Gastou de uma vez, a chama se deita; voltou de uma vez, ela clareia. O que pinga aos poucos não conta.
    const { breath } = this, jump = h.moon - breath.last;
    breath.last = h.moon;
    breath.gust = jump < -5 ? 1 : Math.max(0, breath.gust - dt / 0.45);
    breath.flare = jump > 9 ? 1 : Math.max(0, breath.flare - dt / 0.7);
    this.moon += (h.moon / fight.might.tank - this.moon) * (1 - Math.exp(-12 * dt));
    if (h.moon >= fight.might.tank && this.moon > 0.985) this.moon = 1;
    this.ringed = fight.weapon === 'anel';
    for (const p of this.powers) {
      // Quantos segundos faltam, de quantos, e quanto falta de luar. Com o anel, cada tecla mostra a skill dele.
      const ash = this.ringed && p.id !== 'investida' && p.id !== 'frasco' ? KEYED[p.id] : null, { ashes } = fight;
      const [left, whole, poor] = p.id === 'investida' ? [fight.dashes ? 0 : h.dash, fight.stride.rest, 0] : p.id === 'frasco' ? [h.flask, fight.sips, fight.flasks ? 0 : 1] : ash ? [ash === 'roda' && ashes.wheel ? 0 : ashes.rests[ash], ASH[ash].rest, ash === 'roda' && ashes.wheel ? 0 : Math.max(0, 1 - h.moon / ASH[ash].cost, (ash === 'brasas' || ash === 'estalo') && !ashes.field ? 1 : 0)] : [h.moves[p.id], MOVES[p.id].rest, MOVES[p.id].cost ? Math.max(0, 1 - h.moon / MOVES[p.id].cost) : 0], rest = left / whole;
      // Falta tempo ou falta lua: acende até o que estiver mais longe.
      const ready = rest <= 0 && poor <= 0, share = 1 - Math.min(1, Math.max(0, rest, poor));
      p.deny = Math.max(0, p.deny - dt / 0.3);
      if ((ready && !p.ready) || (p.ready && !ready && rest > 0.5)) p.flash = 1;
      p.flash = Math.max(0, p.flash - dt / 0.4);
      Object.assign(p, { ready, share, poor: poor > 0 && rest <= 0 });
      p.e.classList.toggle('pronto', ready);
      const twin = SHIFTED[p.id], shift = this.pad ? `${this.mark('combinar')} ` : UP;
      const key = twin ? shift + this.mark(twin) : this.mark(p.id as Fighting);
      const count = p.id === 'investida' ? `<b class="vezes">${'·'.repeat(fight.dashes)}</b>` : p.id === 'chute' && h.keen > 0 ? `<b class="vezes">${'·'.repeat(Math.ceil(h.keen / 2))}</b>` : ash === 'esfera' && ashes.orb > 0 ? `<b class="vezes">${'·'.repeat(Math.ceil(ashes.orb / 3))}</b>` : p.id === 'frasco' ? `<b${fight.flasks <= FLASK.few ? ' class="pouco"' : ''}>x${fight.flasks}</b>` : '';
      this.write(p.e, `${rest > 0 && left > 0.35 ? `<em>${Math.ceil(left)}</em>` : ''}${count}<span class="tecla-de">${this.brief(key)}</span>`);
    }
    const most = fight.might.life, low = h.life > 0 && h.life / most < 0.3;
    this.write(this.vita, `<b>${Math.ceil(Math.max(0, h.life))}</b><i>/ ${most}</i>`);
    this.vita.classList.toggle('pouco', low);
    this.peril.classList.toggle('on', low);
    this.write(this.lunar, this.dry ? '<em>sem frascos</em>' : String(Math.round(h.moon)));
    // Em paz a fila recua; na primeira coisa que acontece ela volta inteira.
    const busy = fight.fighting || !!b || low || h.moon < HERO.moon * 0.6 || this.powers.some((p) => !p.ready && p.id !== 'frasco') || (!!h.act && h.act.kind !== 'descanso' && h.act.kind !== 'coleta'), { quiet } = this;
    quiet.t = busy ? 0 : quiet.t + dt;
    quiet.k = Math.min(1, Math.max(0, quiet.k + (quiet.t > QUIET.after ? dt / 0.8 : -dt / 0.15)));
    this.root.style.setProperty('--fila', String(Math.round((1 - (1 - QUIET.left) * quiet.k) * 50) / 50));
    // Quem conta são as regras: um golpe levado ou três segundos sem acertar zeram.
    if (!fight.streak.n) this.combo = 0;
    this.streak = Math.min(1, fight.streak.left / FERVOR.left);
    this.write(this.chain, fight.fervor ? `golpes  ·  lanterna ${FERVORS[fight.fervor]}` : 'golpes');
    this.chain.classList.toggle('on', this.combo > 1);
    const { tale, big } = this, here = this.boss(fight) || !!lord, ease = (v: number, on: boolean, time: number) => Math.min(1, Math.max(0, v + (on ? dt : -dt) / time));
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
    // Quem é chefe sem ter arena: o nome, a cor do cristal, e quantos ainda o seguram.
    if (lord) this.gems = lord.gems.map((v) => v > 0);
    if (lord) {
      const plain = FOES[lord.kind].name, name = garble(plain, this.failing), flame = lord.kind === 'cientista';
      if (this.last.get(this.lady) !== name) { this.write(this.lady, name); this.tone = name !== plain ? RIFT : flame ? EMBER : ADAMANT; this.lady.style.color = name !== plain ? '#ff5a68' : flame ? '#a9dcff' : '#a9f0dd'; }
    }
    if (b) this.gems = [];
    this.told.left -= dt;
    const say = this.told.left > 0 ? this.told.text : this.message(fight) || this.lesson(), title = this.headline(fight);
    this.note.classList.toggle('on', !!say);
    if (say) { this.write(this.note, say); this.note.classList.toggle('longo', say.split('\n').length > 2); }
    if (title && (title !== big.text || !big.on)) { big.text = title; big.t = 0; }
    big.on = !!title;
    big.t += dt;
    big.alpha = ease(big.alpha, big.on, 0.35);
    this.cry.t += dt;
    this.write(this.stats, stats);
  }
  /** O que ele comeu e bebeu: o desenho, e quanto ainda vale. */
  private feast(taken: Journey['taken']): void {
    const on = (['pocao', 'comida'] as const).flatMap((d) => (taken[d] ? [taken[d]!] : [])), key = on.map((o) => o.id).join();
    if (this.fed.dataset['tem'] !== key) { this.fed.dataset['tem'] = key; const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); this.fed.replaceChildren(...on.map((o) => { const e = el('div', '', '<b></b>'); e.prepend(this.icons.of(o.id, 3.5, rem, devicePixelRatio || 1)); return e; })); }
    on.forEach((o, i) => this.write(this.fed.children[i]!.lastElementChild as HTMLElement, clock(o.left)));
  }
  private boss({ boss: b }: Fight): boolean { return !!b && b.state !== 'vencida' && b.state !== 'desce'; }

  resize(skin: Skin): void {
    this.plate.resize(skin);
    const { w, h, cols, rows } = this.plate.cells, { u } = skin, r = devicePixelRatio || 1;
    Object.assign(this.size, { u, width: skin.width, height: skin.height });
    this.small.resize(skin);
    this.signs = new Signs(this.small.atlas);
    this.cold = coldBlade(this.small.atlas, u);
    delete this.fed.dataset['tem'];
    const { row, flame: f, blade } = PANEL, put = (e: HTMLElement, x: number, up: number) => Object.assign(e.style, { left: `${(x * u) / r}px`, top: `${(skin.height - up * u) / r}px` });
    this.powers.forEach((p) => put(p.e, seat(p.id), row.up));
    this.quicks.forEach((q, k) => put(q.e, quickSeat(k as 0 | 1), row.up));
    // No vão do arco, entre a lâmina e a fila.
    put(this.vita, blade.x + ARC.from + ARC.long * 0.4, row.up + 1.95);
    put(this.lunar, f.x, f.foot - 0.1);
    Object.assign(this.chain.style, { left: `${((cols - 30) * w) / r}px`, top: `${((Math.round(rows * 0.36) + 5.8) * h) / r}px`, width: `${(23 * w) / r}px` });
  }
  /** A parte em células: a chama do luar, a luz da vida que sai dela, os sinais e a lança da valquíria. Anda no passo da interface, e não no da cena. */
  paint(time: number, over: (c: Cells) => void = () => {}): void { for (const step of this.steps(time, over)) step(); }
  /**
   * A mesma pintura em quatro partes, na ordem. Numa tela rápida cada uma vai num quadro: inteira, ela custa mais do que sobra de um, e um quadro em cada
   * cinco chegava atrasado. O que se vê só muda na última parte, quando a folha vai à tela.
   */
  steps(time: number, over: (c: Cells) => void = () => {}): readonly (() => void)[] {
    const { plate, life, foe, tale, big, cry, sheet: m, signs, quiet } = this, { cells: c } = plate, { cols, rows } = c, { u, width, height } = this.size, { flame: f, guard, blade, row } = PANEL, tuning = this.tuning;
    return [
      () => {
        c.clear();
        if (tale.seen > 0) plate.words(String(tale.n), cols - 9, Math.round(rows * 0.36), 1, tale.beat, tale.seen);
        if (big.alpha > 0) plate.words(big.text, cols / 2, Math.round(rows * 0.17), 0.5, 0, big.alpha, big.t / 0.5);
        plate.spread();
        over(c);
        c.flush();
      },
      () => {
        m.clear();
        if (tuning) { flame(m, 8 * u, height - 3.2 * u, 13.6 * u, 3.3 * u, this.moon, time); this.ruler(m, u, height, this.moon, time); return; }
        flame(m, f.x * u, height - f.foot * u, f.tall * u, f.wide * u, this.moon, time, this.breath);
        this.notch(m, u, height, this.moon, time);
      },
      () => {
        if (tuning) return;
        const low = life.now < 0.3 && life.now > 0 ? 0.5 + 0.5 * Math.sin(time * 8) : 0;
        emberBlade(m, this.cold, blade.x * u, height - blade.up * u, u, life.now, life.ghost, low, time);
        stamp(m, signs.guard(guard.wide * u, guard.tall * u), guard.x * u, height - guard.up * u, { night: 0 });
      },
      () => {
        const dim = 1 - (1 - QUIET.left) * quiet.k;
        if (!tuning) {
          for (const p of this.powers) stamp(m, p.id === 'frasco' ? signs.thing('luar', row.side * u) : this.ringed ? signs.ash(p.id === 'investida' ? 'esquiva' : KEYED[p.id], row.side * u) : signs.power(p.id, row.side * u), (seat(p.id) + 0.35 * p.deny * Math.sin(time * 60)) * u, height - row.up * u, { share: p.share, poor: p.poor, flash: p.flash, alpha: dim });
          this.quicks.forEach((q, k) => { if (q.id) stamp(m, signs.thing(q.id, row.side * u), quickSeat(k as 0 | 1) * u, height - row.up * u, { share: q.ready ? 1 : q.share * 0.98, alpha: dim }); });
          if (tale.seen > 0) this.fuse(m, u, tale.seen);
        }
        this.guards(m, time);
        // O aviso do meio da luta é miúdo e fica acima dela: diz o que houve sem tapar quem luta.
        if (cry.t < 1) { this.small.words(cry.text, m.cols / 2, Math.round(m.rows * 0.235), 0.5, Math.exp(-cry.t * 6), Math.min(1, (1 - cry.t) * 4), cry.t / 0.18); this.small.spread(); }
        // Abre do meio para as pontas.
        if (this.seen > 0) bossBar(m, width / 2, 6.3 * u, 64 * u * (1 - (1 - this.seen) ** 3), 1.9 * u, foe.now, foe.ghost, this.tone, time);
        // Os cristais dele, embaixo da barra: aceso é o que ainda falta partir.
        if (this.seen > 0.5) this.gems.forEach((on, i) => { const x = Math.round((width / 2 + (i - (this.gems.length - 1) / 2) * 2.9 * u) / m.w), y = Math.round((8.5 * u) / m.h), pulse = on ? 0.5 + 0.5 * Math.sin(time * 2.4 + i) : 0; for (const [dx, dy, ch] of [[0, -1, '^'], [-1, 0, '<'], [0, 0, on ? '8' : '.'], [1, 0, '>'], [0, 1, 'v']] as const) { m.tone(x + dx, y + dy, on ? mix(NIGHT, ADAMANT, 0.4 + 0.2 * pulse) : NIGHT, 0.85); m.ink(x + dx, y + dy, ch, on ? mix(ADAMANT, PALE, 0.35 * pulse) : mix(NIGHT, PALE, 0.3), this.seen); } });
        m.flush();
      },
    ];
  }
  /** O pavio da sequência: quanto ainda se pode esperar até o próximo acerto. */
  private streak = 0;
  private fuse(c: Cells, u: number, alpha: number): void {
    const { cells } = this.plate, x1 = Math.round(((cells.cols - 9) * cells.w) / c.w), y = Math.round(((Math.round(cells.rows * 0.36) + 8.7) * cells.h) / c.h), n = Math.round((8.4 * u) / c.w), left = Math.round(n * this.streak);
    for (let i = 0; i < n; i++) { const on = i >= n - left; c.tone(x1 - n + i, y, on ? mix(NIGHT, MOONLIGHT, 0.4) : NIGHT, 0.8 * alpha); c.ink(x1 - n + i, y, on ? '=' : '.', on ? (i === n - left ? PALE : MOONLIGHT) : MOONLIGHT, (on ? 1 : 0.35) * alpha); }
  }

  /** O painel da lanterna está aberto: a chama fica embaixo dele, com a régua inteira; o número está no próprio painel. */
  tuning = false;
  private ruler(c: Cells, u: number, height: number, moon: number, time: number): void {
    const { on, at } = this.settings.lantern;
    if (!on) return;
    const y = Math.round((height - 3.2 * u - 13.6 * u * (0.24 + 0.76 * at)) / c.h), color = moon < at ? mix(GOLD, PALE, 0.5 + 0.5 * Math.sin(time * 9)) : GOLD, put = (x: number, ch: string) => { c.tone(x, y, NIGHT, 0.75); c.ink(x, y, ch, color); };
    for (const [from, to] of [[3 * u, 5.1 * u], [10.9 * u, 12.4 * u]] as const) for (let x = Math.round(from / c.w); x < to / c.w; x++) put(x, '-');
  }
  /** Em jogo, onde a lanterna bebe são dois entalhes de ouro, um de cada lado da chama. Pulsam quando a lua passa deles; sem frasco não servem, e somem. */
  private notch(c: Cells, u: number, height: number, moon: number, time: number): void {
    const { on, at } = this.settings.lantern, { flame: f } = PANEL;
    if (!on || this.dry) return;
    const y = Math.round((height - (f.foot + f.tall * (0.24 + 0.76 * at)) * u) / c.h), color = moon < at ? mix(GOLD, PALE, 0.5 + 0.5 * Math.sin(time * 9)) : mix(NIGHT, GOLD, 0.8);
    for (const side of [-1, 1]) for (const [k, ch] of [side < 0 ? '>' : '<', '=', '-'].entries()) { const x = Math.round((f.x + side * 0.72 * f.wide) * u / c.w) + side * k; c.tone(x, y, NIGHT, 0.72 - 0.16 * k); c.ink(x, y, ch, color, 1 - 0.2 * k); }
  }
  private dry = false;
  private gems: boolean[] = [];
  /** Quem está na briga: onde está a cabeça dele, quanto resta de vida, quanto da postura já se foi, se a guarda está aberta e se está marcado. */
  foes: readonly { id: number; x: number; y: number; life: number; k: number; open: boolean; hunt: boolean; big: boolean }[] = [];
  /** O rastro do que cada um acabou de perder. */
  private readonly lost = new Map<number, number>();
  private guards(c: Cells, time: number): void {
    for (const id of this.lost.keys()) if (!this.foes.some((f) => f.id === id)) this.lost.delete(id);
    for (const f of this.foes) {
      const ghost = Math.max(f.life, (this.lost.get(f.id) ?? f.life) - 0.018);
      this.lost.set(f.id, ghost);
      foeBar(c, { ...f, ghost, posture: f.k }, time);
    }
  }
  /** A arca da casa já foi aberta? */
  emptied: (place: string) => boolean = () => false;
  /** Alguém tem o que contar? */
  news: (who: NeighborId) => boolean = () => false;
  /** As lições do começo, se há quem as dê. */
  lessons: Lessons | null = null;
  private lesson(): string {
    if (this.combo_.classList.contains('on')) return '';
    const { keys } = this.settings;
    return this.lessons?.text((a) => `<b class="golpe">${a === 'andar' ? (this.pad ? 'alavanca' : [keys.cima, keys.esquerda, keys.baixo, keys.direita].map((k) => keyMark(k)).join(' ')) : this.pad ? (a in PAD_QUICK ? PAD_QUICK[a as Quick] : PAD[a as Fighting]?.[1] ?? '') : keyMark(keys[a])}</b>`) ?? '';
  }
  private message(f: Fight): string {
    const key = (a: Fighting) => `<b class="golpe">${this.pad ? PAD[a][1] : keyMark(this.settings.keys[a])}</b>`;
    // Numa prova, quem fala é o relógio dela.
    if (this.test.classList.contains('on') || this.combo_.classList.contains('on')) return '';
    if (f.hero.act?.kind === 'descanso') return f.hero.act.t > 1 && f.hero.act.t < 5 ? 'ande para levantar' : '';
    if (f.place.ring) return f.since < 6 ? `suba até a porta acesa\n${key('falar')} pular a subida` : '';
    if (f.door && !f.near) return f.door.after && !f.won.has(f.door.after) ? 'o gelo tapa os degraus\nquem o segura está no lago' : `${key('falar')} ${ENTER[f.door.to]}`;
    if (f.leaving) return `${key('falar')} voltar ao Refúgio`;
    if (f.near === 'arca' || f.near?.startsWith('bau')) return this.emptied(chestAt(f.near, f.place.id)) ? 'a arca está vazia' : `${key('falar')} abrir a arca`;
    if (f.near?.startsWith('comporta')) return `${key('falar')} girar a comporta`;
    const trial = f.near ? this.trial(f.near) : null;
    if (trial !== null) return typeof trial === 'string' ? trial && `${key('falar')} ${trial}` : trial.note;
    if (f.near && TOUCH[f.near]) return f.hero.act?.kind === 'coleta' || (f.near === 'arvore' && f.place.freed?.()) || (f.near === 'seco' && f.place.freed?.('chuva')) || (f.near === 'degelo' && f.place.freed?.('neve')) ? '' : `${key('falar')} ${TOUCH[f.near]}`;
    if (f.seat && !(f.stage === 'refugio' && f.near)) return `${key('falar')} sentar e descansar`;
    if (f.stage === 'refugio') { const p = f.near ? FOLK[f.near as NeighborId] : null; return p ? `<span class="gotica quem">${p.name}</span>\n${key('falar')} conversar${this.news(f.near as NeighborId) ? '<span class="novo">*</span>' : ''}` : f.since > 3 && f.since < 11 && f.place.havens && f.place.folk?.some((p) => p.id in FOLK && Math.hypot(p.x - f.hero.x, p.z - f.hero.z) < 50) ? 'chegue perto de alguém para falar' : ''; }
    // O que fica para trás ao passar se perde: vale avisar.
    if (((f.stage === 'passagem' && !f.place.land) || f.stage === 'vencido') && f.drops.length && f.since > 1.5) return `ainda há espólios no chão\n${key('coletar')} colher com a lanterna`;
    return '';
  }
  /** O placar de uma vitória está na tela? O letreiro ocupa o mesmo lugar, e espera por ele. */
  scoring: () => boolean = () => false;
  private headline(f: Fight): string {
    if (this.scoring()) return '';
    return f.stage === 'onda' && f.since < 2 && f.place.waves[f.wave]!.some((k) => duelOf(k)) ? '' : f.stage === 'onda' && f.since < 2 ? `Onda ${f.wave + 1} de ${f.place.waves.length}` : f.stage === 'vencido' && f.since > 1.2 && f.place.field ? 'A arena se cala' : f.stage === 'passagem' && f.passage === 'nova' && f.since > 1 && (!f.place.land || f.since < 7) ? (f.place.climb ? 'A escada abriu' : 'A passagem abriu') : '';
  }
}
