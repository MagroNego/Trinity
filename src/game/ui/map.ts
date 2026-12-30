/**
 * O mapa: a terra em miniatura, em pé na mesa, desenhada pela mesma engine do jogo. Aqui ficam a câmera dele, os nomes, a rota, os pontos que se põem com o
 * mouse e as ações de cada lugar. O que ele ainda não viu fica sob uma névoa que se mexe: dá para saber que há algo ali, e não o quê.
 */
import { deedAt } from '../../world/deeds';
import { gatherOf, HOME } from '../../world/gather';
import { charmGift, CHARMS } from '../charms';
import { RAW, unfit } from '../life';
import { toolName } from './craft';
import { giftText } from './trade';
import { REWARD } from '../deeds';
import type { Vector3 } from 'three';
import type { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import { CHUNK, haze, type Land, type Mark, type MarkKind } from '../../world/land';
import { fits, type Haunt, haunts, span } from '../bounty';
import { type Journey, LOOT, PINS, RANK_NAMES } from '../journey';
import type { MapStage } from '../mapstage';
import { TINY } from '../../models/diorama';
import { Cells, clamp, GOLD, mix, MOONLIGHT, NIGHT, PALE, rgb } from './cells';
import { el } from './dom';

const WHAT: Readonly<Record<MarkKind, string>> = { vila: 'vila', torre: 'lojas, igreja e torre', masmorra: 'masmorra', moinho: 'moinho', templo: 'ruína', lago: 'lago', pouso: 'fogueira', ponte: 'ponte', vau: 'vau', arvore: 'segredo', saida: 'escadaria', dom: 'segredo', ronda: 'lugar de caça', seara: 'seara', poste: 'poste perdido', treino: 'treino', coleta: 'lugar de coleta', lar: 'casa e roça' };
/** Quem diz o nome primeiro quando não cabem todos, e a partir de que aproximação cada tipo o diz. */
const LOUD: Readonly<Record<MarkKind, number>> = { torre: 0, vila: 0, masmorra: 0, saida: 0, moinho: 0, ronda: 0, arvore: 0, lago: 1.5, templo: 1.5, dom: 1.2, pouso: 1.9, seara: 1.4, poste: 1.4, treino: 1.6, coleta: 1.3, lar: 0, ponte: 9, vau: 9 };
/** A altura de cada desenho, em unidades da maquete: o nome fica embaixo dele, e o mouse acha o meio. */
const TALL: Readonly<Record<MarkKind, number>> = { torre: 1.5, vila: 0.7, masmorra: 0.7, moinho: 1.1, templo: 0.6, lago: 0.9, ronda: 1.1, arvore: 0.9, dom: 0.6, pouso: 0.2, saida: 0.6, seara: 0.3, poste: 0.6, treino: 0.5, coleta: 0.6, lar: 0.9, ponte: 0.1, vau: 0.1 };
/** Quanto se aproxima no máximo, em vezes o quadro inteiro da terra; e onde, na tela, fica o meio do mapa: a lista mora à esquerda. */
const NEAREST = 3.4, OPENS = 1.9, MIDDLE = { x: 0.61, y: 0.53, beside: 0.5 } as const;
const FLAME = rgb('#9cc0ff'), THREAD = rgb('#8a5f1c');
/** Quanto a base da peça de um lugar de caça desce abaixo do meio dela, em unidades da maquete: o nome vai embaixo da base. */
const BASE = 0.27;
/** Célula da névoa, em pixels de tela: a mesma do cenário. */
const MIST = { w: 10, h: 16 } as const;

interface Point { x: number; z: number }
/** Se dá para se teleportar até lá: sim, não e por quê, ou não é lugar disso. */
export type Passage = { ok: boolean; why: string } | null;
export interface MapHost {
  journey: Journey;
  /** O nível dele: é com ele que se compara o de cada lugar. */
  level(): number;
  /** O marco é conhecido? Os escondidos só depois de achados. */
  known(m: Mark): boolean;
  close(): void;
  sound(name: 'passaItem' | 'confirma' | 'nega'): void;
  /** Os destinos mudaram. */
  changed(): void;
  /** O que há para fazer agora, em uma frase; e os dons da lanterna, um por linha. */
  task(): string; /** O que pediram dali, com quanto falta. */ asked(m: Mark): string;
  gifts(): string;
  /** Esta fogueira já está acesa? */
  lit(m: Mark): boolean;
  passage(m: Mark): Passage;
  travel(m: Mark): void;
  /** A letra pode ser a menor? */
  sharp(): boolean;
  /** Fecha o mapa e sai andando sozinho pela rota. Devolve por que não dá, se não der. */
  walk(): string | null;
  /** O caminho a pé entre dois pontos. */
  path(from: Point, to: Point): Point[];
}

export class MapView {
  readonly root = el('div', 'tela mapa');
  private readonly cells: Cells;
  private readonly mist = document.createElement('canvas');
  private readonly names = el('div', 'nomes');
  private readonly flags = el('div', 'nomes');
  private readonly list = el('div', 'lugares');
  private readonly card = el('div', 'cartao');
  private readonly tip = el('div', 'legenda');
  private readonly title = el('h1', 'gotica', 'Mapa');
  private readonly task = el('div', 'tarefa');
  /** O que cai no lugar escolhido, à direita. Aberto, segue aberto de um lugar para outro. */
  private readonly loot = el('div', 'despojos');
  private looting = false;
  private land: Land | null = null;
  private hero = { x: 0, z: 0 };
  private at = 0;
  /** Onde a câmera está e para onde vai: o ponto da terra no meio, e a aproximação em vezes o quadro inteiro. */
  private readonly eye = { x: 0, z: 0, k: 1 };
  private readonly goal = { x: 0, z: 0, k: 1 };
  /** Aproximando com a roda, o que está sob o cursor não sai de baixo dele. */
  private anchor: { sx: number; sy: number; at: Point } | null = null;
  private drag: { id: number; x: number; y: number; far: number } | null = null;
  private width = 1;
  private height = 1;
  private ratio = 1;
  /** Os nomes na tela, com a largura já medida, e os pontos deles na maquete. */
  private labels: { m: Mark; e: HTMLElement; foot: Vector3; body: Vector3; wide: number; tall: number }[] = [];
  private said = '';

  constructor(atlas: Pick<GlyphAtlas, 'cellWidth' | 'cellHeight' | 'bitmaps'>, private readonly host: MapHost, private readonly stage: MapStage, private readonly parent: HTMLElement) {
    this.cells = new Cells(atlas, 'folha');
    this.mist.className = 'folha nevoa';
    this.root.append(this.mist, this.cells.canvas, el('div', 'margem'), this.names, this.flags, this.title, this.task, this.list, this.card, this.loot, this.tip);
    this.listen();
  }
  /** Fechado, ele nem está na página: quem pergunta que tela está aberta não o encontra. */
  get open(): boolean { return this.root.isConnected; }
  /** Primeiro para onde se pode ir num instante; depois o resto, dos grandes para os pequenos. */
  private get marks(): readonly Mark[] {
    const all = this.land?.marks.filter((m) => this.host.known(m) && m.id !== HOME.hearth) ?? [], order: MarkKind[] = ['pouso', 'torre', 'lar', 'vila', 'saida', 'masmorra', 'ronda', 'coleta', 'arvore', 'dom', 'moinho', 'templo', 'lago', 'seara', 'poste'], rank = (m: Mark) => (m.kind === 'pouso' && !this.host.lit(m) ? 40 : 0) + (m.kind === 'torre' ? -1 : order.indexOf(m.kind));
    return [...all].sort((a, b) => rank(a) - rank(b));
  }
  private get chosen(): Mark | undefined { return this.marks[this.at]; }
  private away(m: Point): number { return Math.hypot(m.x - this.hero.x, m.z - this.hero.z); }
  /** Pixels por unidade da maquete com a terra inteira à vista. */
  private get whole(): number { const b = this.land!.def.bounds; return Math.min((this.width * 0.7) / ((b.u1 - b.u0) * TINY), (this.height * 0.92) / ((b.v1 - b.v0) * TINY * 0.577 + 1.2)); }

  show(land: Land, hero: Point): void {
    this.land = land;
    this.hero = { x: hero.x, z: hero.z };
    this.stage.show((id) => { const m = land.marks.find((k) => k.id === id); return !!m && this.host.known(m); }, this.host.sharp());
    this.parent.append(this.root);
    this.frames = null;
    this.misted.key = '';
    for (const e of [this.title, this.task, this.list, this.card, this.tip, this.loot]) this.watch?.observe(e);
    Object.assign(this.goal, { x: hero.x, z: hero.z, k: OPENS });
    Object.assign(this.eye, { x: hero.x, z: hero.z, k: OPENS * 0.86 });
    this.bound(this.eye);
    this.anchor = this.drag = null;
    this.routes = '';
    const all = this.marks, { goal } = this.host.journey, marked = all.findIndex((m) => m.id === goal);
    this.at = marked >= 0 ? marked : Math.max(0, all.reduce((best, m, i) => (this.away(m) < this.away(all[best]!) ? i : best), 0));
    this.aim();
    this.label();
  }
  hide(): void { this.stage.hide(); this.root.remove(); }
  resize(width: number, height: number, ratio: number): void {
    Object.assign(this, { width, height, ratio });
    this.frames = null;
    this.misted.key = '';
    this.cells.resize(width, height, ratio);
    this.mist.width = Math.ceil(width / MIST.w);
    this.mist.height = Math.ceil(height / MIST.h);
    Object.assign(this.mist.style, { width: `${(this.mist.width * MIST.w) / ratio}px`, height: `${(this.mist.height * MIST.h) / ratio}px` });
    if (this.open) { this.aim(); this.label(); }
  }

  // ---------------------------------------------------------------------------------------------------------- a câmera
  /** Onde, na largura da tela, fica o meio do mapa: entre a lista e, se está aberto, o painel do que cai. Vai de um ao outro sem salto. */
  private middle: number = MIDDLE.x;
  private aim(): void { this.stage.aim(this.eye, this.whole * this.eye.k, this.middle, MIDDLE.y); }
  private under(sx: number, sy: number): Point { return this.stage.under(sx, sy); }
  /** O quadro não passeia no vazio: por mais que se arraste, a terra enche a tela, com uma folga nas beiras. */
  private bound(p: { x: number; z: number }, k = this.eye.k): void {
    const land = this.land!, b = land.def.bounds, q = land.from(p.x, p.z), one = this.whole * k * TINY, wide = this.width / one, tall = this.height / one / 0.577, keep = (v: number, low: number, high: number) => (low > high ? (low + high) / 2 : clamp(v, low, high));
    const u = keep(q.u, b.u0 + wide * (this.middle - 0.27), b.u1 - wide * ((this.looting ? 0.74 : 0.97) - this.middle)), v = keep(q.v, b.v0 + tall * (MIDDLE.y - 0.16), b.v1 - tall * (0.93 - MIDDLE.y)), at = land.at(u, v);
    p.x = at.x;
    p.z = at.z;
  }
  private zoom(notches: number, sx: number = this.middle, sy: number = MIDDLE.y): void {
    this.anchor = { sx, sy, at: this.under(sx, sy) };
    this.goal.k = clamp(this.goal.k * 1.22 ** notches, 1, NEAREST);
  }
  /** Uma vez por quadro, com o mapa aberto: leva a câmera e põe os nomes nos lugares deles. */
  frame(dt: number, time: number): void {
    if (!this.land) return;
    const { eye, goal } = this, k = 1 - Math.exp(-11 * dt);
    eye.k += (goal.k - eye.k) * k;
    this.middle += ((this.looting && this.chosen && haunts(this.chosen).length ? MIDDLE.beside : MIDDLE.x) - this.middle) * k;
    if (this.anchor) {
      this.aim();
      const now = this.under(this.anchor.sx, this.anchor.sy);
      eye.x += this.anchor.at.x - now.x;
      eye.z += this.anchor.at.z - now.z;
      this.bound(eye);
      Object.assign(goal, { x: eye.x, z: eye.z });
      if (Math.abs(goal.k - eye.k) < 0.002) { eye.k = goal.k; this.anchor = null; }
    } else { const to = { x: goal.x, z: goal.z }; this.bound(to); eye.x += (to.x - eye.x) * k; eye.z += (to.z - eye.z) * k; }
    this.aim();
    this.stage.update(time, (id) => { const m = this.land!.marks.find((o) => o.id === id); return !!m && this.host.lit(m); });
    this.stage.light(this.chosen?.id ?? null, 0.5 + 0.5 * Math.sin(time * 4));
    this.settle();
  }

  // ------------------------------------------------------------------------------------------------------------ o mouse
  private listen(): void {
    const at = (e: MouseEvent) => [e.clientX / innerWidth, e.clientY / innerHeight] as const, over = (e: Event) => !!(e.target as HTMLElement).closest('.lugares, .cartao, .despojos, .pino');
    // O botão direito, nos menus, volta. Aqui ele tira um ponto: o toque morre no mapa.
    this.root.addEventListener('mousedown', (e) => e.stopPropagation());
    this.root.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!over(e)) this.unpin(); });
    this.root.addEventListener('wheel', (e) => { if ((e.target as HTMLElement).closest('.lugares, .despojos')) return; e.preventDefault(); const n = -e.deltaY / (e.deltaMode === 1 ? 3 : 100); this.zoom(clamp(n, -2, 2), ...at(e)); }, { passive: false });
    this.root.addEventListener('pointerdown', (e) => { if (e.button !== 0 || over(e)) return; this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; this.root.setPointerCapture(e.pointerId); });
    this.root.addEventListener('pointermove', (e) => {
      const { drag } = this;
      if (drag) {
        drag.far += Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
        if (drag.far > 5) {
          const a = this.under(drag.x / innerWidth, drag.y / innerHeight), b = this.under(...at(e));
          this.anchor = null;
          for (const p of [this.eye, this.goal]) { p.x += a.x - b.x; p.z += a.z - b.z; this.bound(p); }
          this.aim();
          this.root.classList.add('leva');
        }
        Object.assign(drag, { x: e.clientX, y: e.clientY });
        return;
      }
      if (over(e)) return;
      const i = this.near(...at(e));
      this.root.classList.toggle('aponta', i >= 0);
      if (i >= 0 && i !== this.at) { this.at = i; this.label(); }
    });
    this.root.addEventListener('pointerup', (e) => {
      const { drag } = this;
      this.drag = null;
      this.root.classList.remove('leva');
      if (!drag || drag.far > 5) return;
      const i = this.near(...at(e));
      if (i >= 0) { this.at = i; this.host.sound('passaItem'); this.label(); } else this.pin(this.under(...at(e)));
    });
    this.root.addEventListener('dblclick', (e) => { if (!over(e) && this.near(...at(e)) >= 0) this.act(); });
  }
  /** O lugar sob um ponto da tela, ou -1. */
  private near(sx: number, sy: number): number {
    let best = -1, low = Infinity;
    const all = this.marks;
    for (const l of this.labels) {
      const [x, y] = this.stage.screen(l.body), k = this.whole * this.eye.k, reach = Math.max(18 * this.ratio, TALL[l.m.kind] * k * 0.55), d = Math.hypot((x - sx) * this.width, (y - sy) * this.height * 0.85);
      if (d < reach && d < low) { low = d; best = all.indexOf(l.m); }
    }
    return best;
  }

  // ----------------------------------------------------------------------------------------------- os pontos e as ações
  private pin(p: Point): void {
    const land = this.land!, { journey } = this.host, q = land.from(p.x, p.z), b = land.def.bounds;
    if (q.u < b.u0 + 4 || q.u > b.u1 - 4 || q.v < b.v0 + 4 || q.v > b.v1 - 4) return;
    if (journey.pins.length >= PINS) { this.host.sound('nega'); this.say(`cabem ${PINS} pontos`); return; }
    const to = land.stand(p, 0.5);
    journey.pins.push({ x: to.x, z: to.z });
    this.host.sound('confirma');
    this.changed();
  }
  private unpin(i = this.host.journey.pins.length - 1): void {
    const { journey } = this.host;
    if (i < 0) return;
    journey.pins.splice(i, 1);
    this.host.sound('passaItem');
    this.changed();
  }
  private changed(): void { this.host.changed(); this.label(); }
  private note = { text: '', t: 0 };
  private say(text: string): void { this.note = { text, t: performance.now() }; this.label(); setTimeout(() => { if (performance.now() - this.note.t > 2300 && this.note.text) { this.note.text = ''; this.label(); } }, 2400); }
  /** Marca ou desmarca o lugar escolhido como destino. */
  private follow(): void {
    const m = this.chosen, { journey } = this.host;
    if (!m) return;
    journey.goal = journey.goal === m.id ? null : m.id;
    this.host.sound('confirma');
    this.changed();
  }
  /** O que o lugar escolhido faz: teleporta, se dá; senão, vira o destino. */
  private act(): void {
    const m = this.chosen, pass = m ? this.host.passage(m) : null;
    if (m && pass?.ok) this.host.travel(m);
    else if (pass) { this.host.sound('nega'); this.say(pass.why); } else this.follow();
  }
  private walk(): void {
    const m = this.chosen, { journey } = this.host;
    // Sem nada marcado, vai para o lugar que está aceso.
    if (!journey.pins.length && !journey.goal && m) { journey.goal = m.id; this.host.changed(); }
    const why = this.host.walk();
    if (why) { this.host.sound('nega'); this.say(why); }
  }
  /** Uma tecla que não é das de menu. Diz se a usou. */
  raw(code: string): boolean {
    if (code === 'Space') this.follow();
    else if (code === 'KeyF') this.walk();
    else if (code === 'KeyV') this.reveal();
    else if (code === 'KeyX' || code === 'Delete') { this.host.journey.pins.length = 0; this.host.journey.goal = null; this.host.sound('passaItem'); this.changed(); }
    else if (code === 'Equal' || code === 'NumpadAdd' || code === 'PageUp') this.zoom(1.2);
    else if (code === 'Minus' || code === 'NumpadSubtract' || code === 'PageDown') this.zoom(-1.2);
    else return false;
    return true;
  }
  /** Um botão do controle, pelo número. */
  button(i: number): boolean { const code = ({ 2: 'KeyF', 3: 'KeyX', 4: 'KeyV', 6: 'Minus', 7: 'Equal' } as Record<number, string>)[i]; return !!code && this.raw(code); }
  /** Uma tecla de menu. As setas vão para o lugar mais perto naquele lado, e a câmera vai junto. */
  key(s: 'cima' | 'baixo' | 'esquerda' | 'direita' | 'confirma' | 'volta'): void {
    if (s === 'volta') { this.host.close(); return; }
    if (s === 'confirma') { this.act(); return; }
    const all = this.marks, me = all[this.at];
    if (!me) return;
    const [dx, dy] = { cima: [0, -1], baixo: [0, 1], esquerda: [-1, 0], direita: [1, 0] }[s] as [number, number], from = this.land!.from(me.x, me.z);
    let best = -1, low = Infinity;
    all.forEach((m, i) => {
      const p = this.land!.from(m.x, m.z), x = p.u - from.u, y = p.v - from.v, ahead = x * dx + y * dy, aside = Math.abs(x * dy) + Math.abs(y * dx);
      if (i === this.at || ahead < 2) return;
      const cost = ahead + aside * 2;
      if (cost < low) { low = cost; best = i; }
    });
    if (best >= 0) { this.host.sound('passaItem'); this.go(best); }
  }
  /** Escolhe um lugar e leva a câmera até ele. */
  private go(i: number): void { const m = this.marks[i]; if (!m) return; this.at = i; this.anchor = null; Object.assign(this.goal, { x: m.x, z: m.z }); this.label(); }

  // ---------------------------------------------------------------------------------------------------------- o que se lê
  private label(): void {
    if (!this.land || !this.cells.cols) return;
    const { host } = this, { journey } = host, all = this.marks, state = (m: Mark, i: number) => `${i === this.at ? ' on' : ''}${m.id === journey.goal ? ' alvo' : ''}`;
    // Os nomes: só se refazem quando a lista muda; escolher outro só troca a classe.
    if (this.labels.length !== all.length || this.labels.some((l, i) => l.m !== all[i])) {
      this.names.replaceChildren();
      this.labels = all.map((m) => { const e = el('div', '', m.name), h = m.kind === 'ronda' ? haunts(m)[0] : undefined; if (h) e.append(el('em', fits(this.host.level(), h.level), `nível ${span(h.level)}`)); e.className = `lugar ${m.kind}`; this.names.append(e); return { m, e, foot: this.stage.place(m.x, m.z), body: this.stage.place(m.x, m.z, TALL[m.kind] / 2), wide: 0, tall: 0 }; });
    }
    this.labels.forEach((l, i) => { l.e.className = `lugar ${l.m.kind}${state(l.m, i)}`; });
    for (const l of this.labels) { l.wide = l.e.offsetWidth; l.tall = l.e.offsetHeight; }
    const row = (m: Mark, i: number) => { const e = el('div', `ponto ${m.kind}${state(m, i)}`, `<b>${m.name}</b>${m.kind === 'ronda' ? this.grade(haunts(m)[0]!) : ''}<em>${Math.round(this.away(m))} m</em>`); e.onclick = () => { this.host.sound('passaItem'); this.go(i); }; e.ondblclick = () => this.act(); return e; };
    const fast = all.filter((m) => host.passage(m)?.ok || (m.kind === 'pouso' && host.lit(m)) || m.kind === 'torre'), rest = all.filter((m) => !fast.includes(m) && m.kind !== 'pouso'), dark = all.filter((m) => m.kind === 'pouso' && !host.lit(m));
    this.list.replaceChildren(el('h2', '', 'Teleporte'), ...fast.map((m) => row(m, all.indexOf(m))), el('p', 'falta', dark.length ? `${dark.length} ${dark.length > 1 ? 'fogueiras apagadas: passe perto delas' : 'fogueira apagada: passe perto dela'}` : 'todas as fogueiras acesas'), el('h2', '', 'Lugares'), ...rest.map((m) => row(m, all.indexOf(m))));
    this.task.textContent = host.task();
    this.flags.replaceChildren(...journey.pins.map((_, i) => { const e = el('div', 'pino', String(i + 1)); e.title = 'clique para tirar'; e.onpointerdown = (ev) => ev.stopPropagation(); e.onclick = () => this.unpin(i); e.oncontextmenu = (ev) => { ev.preventDefault(); this.unpin(i); }; return e; }));
    this.posts = journey.pins.map((p) => this.stage.place(p.x, p.z, 0.02));
    this.tell();
    this.tip.innerHTML = '<span><kbd>clique</kbd>põe um ponto</span><span><kbd>botão direito</kbd>tira</span><span><kbd>arraste</kbd>move</span><span><kbd>roda</kbd>aproxima</span><span><kbd>X</kbd>limpa</span><span><kbd>M</kbd>fecha</span>';
    this.trace();
    this.settle();
  }
  /** Num lugar de coleta: o que nasce ali, e se a ferramenta dele dá conta. */
  private grows(m: Mark): string {
    const g = gatherOf(m.id), { life } = this.host.journey;
    if (!g) return '';
    const all = [...new Set(g.nodes.flatMap((n) => n.grows))], less = all.map((r) => unfit(life, r)).filter((l) => l !== null), low = [...new Map(less.map((l) => [l.tool, l])).values()];
    return `<span class="tipo">${all.map((r) => RAW[r].name).join(', ')}</span>${low.length ? `<span class="porque">Falta: ${low.map((l) => toolName(l.tool, l.level).toLowerCase()).join(', ')}</span>` : ''}`;
  }
  private posts: Vector3[] = [];
  /** Para que nível um lugar foi medido, na cor de quem está cedo, na hora ou já passou dele. Não tranca nada: é aviso. */
  private grade({ level }: Haunt): string { return `<i class="${fits(this.host.level(), level)}">nv ${span(level)}</i>`; }
  /** Mostra ou esconde o que cai ali. */
  private reveal(): void { if (!this.chosen || !haunts(this.chosen).length) { this.host.sound('nega'); return; } this.looting = !this.looting; this.frames = null; this.host.sound('passaItem'); Object.assign(this.goal, { x: this.chosen.x, z: this.chosen.z }); this.anchor = null; this.tell(); this.settle(); }
  private spread(all: readonly Haunt[]): void {
    const open = this.looting && all.length > 0, pct = (k: number) => (k >= 1 ? 'sempre' : k >= 0.1 ? `${Math.round(k * 100)}%` : `${(k * 100).toFixed(1).replace('.', ',')}%`);
    this.loot.classList.toggle('on', open);
    if (!open) return;
    this.loot.innerHTML = `<h2>O que cai aqui</h2>${all.map((h) => `${all.length > 1 ? `<h3>${h.name}${this.grade(h)}</h3>` : ''}${h.drops.map((d) => `<div class="despojo ${LOOT[d.loot].rank}"><b>${LOOT[d.loot].name}${d.count > 1 ? ` x${d.count}` : ''}</b><em>${d.upto ? 'até ' : ''}${pct(d.chance)}</em><small>${RANK_NAMES[LOOT[d.loot].rank]}, vale ${LOOT[d.loot].price}. ${d.from.length > 3 ? `${d.from.length} inimigos diferentes` : d.from.join(', ')}</small></div>`).join('')}${h.charm ? `<div class="despojo amuleto"><b>${CHARMS[h.charm.id].name}</b><em>${pct(h.charm.chance)}</em><small>Amuleto: ${giftText(charmGift(h.charm.id, 0))}. Cai de qualquer um dali.</small></div>` : ''}`).join('')}<p>Moedas e centelhas caem de todos.</p>`;
  }
  /** O cartão do lugar escolhido, com o que dá para fazer ali. */
  private tell(): void {
    const m = this.chosen, all = m ? haunts(m) : [], { host } = this, { journey } = host, deed = m && deedAt(m.id), told = deed ? (journey.found.includes(deed.id) ? (deed.kind === 'seara' ? 'já ceifada' : 'aceso') : deed.kind === 'seara' ? `por ceifar: +${REWARD.seara} de vida, para sempre` : `apagado: +${REWARD.poste} de lua, para sempre`) : '', pass = m ? host.passage(m) : null, far = this.long > 0 ? `rota de ${Math.round(this.long)} m, ${Math.max(1, Math.round(this.long / 10))} s correndo` : '';
    const main = !m ? '' : pass ? `<button data-faz="age" class="${pass.ok ? 'forte' : 'morto'}"><kbd>Enter</kbd>Teleportar</button>` : '', gifts = host.gifts();
    const html = `${m ? `<span class="gotica nome">${m.name}</span><span class="tipo">${m.kind === 'pouso' ? (host.lit(m) ? 'fogueira acesa' : 'fogueira apagada') : m.id === 'cidade' ? 'cidade' : deed ? told : WHAT[m.kind]}</span>${this.grows(m)}` : ''}${all.length ? `<span class="caca">${all.length > 1 ? all.map((h) => `${h.name} ${this.grade(h)}`).join('<br>') : `Nível recomendado: ${this.grade(all[0]!)}`}</span><span class="tipo">${{ cedo: 'ainda é cedo para você', justo: 'está na sua medida', facil: 'já ficou fácil para você' }[fits(host.level(), all[0]!.level)]}${all.length > 1 ? ', no primeiro' : ''}</span>${all.length === 1 ? `<span class="tipo">Quem: ${all[0]!.foes.join(', ')}</span>` : ''}` : ''}${m && host.asked(m) ? `<span class="pedido">${host.asked(m)}</span>` : ''}${pass && !pass.ok ? `<span class="porque">${pass.why}</span>` : ''}${this.note.text && this.note.text !== pass?.why ? `<span class="porque">${this.note.text}</span>` : ''}
      <div class="acoes">${main}${m ? `<button data-faz="segue"><kbd>${pass?.ok ? 'Espaço' : pass ? 'Espaço' : 'Enter'}</kbd>${journey.goal === m.id ? 'Desmarcar' : 'Marcar caminho'}</button>` : ''}<button data-faz="anda"><kbd>F</kbd>Ir andando</button>${all.length ? `<button data-faz="cai"><kbd>V</kbd>${this.looting ? 'Esconder' : 'Ver'} o que cai aqui</button>` : ''}</div>${far ? `<span class="longe">${far}</span>` : ''}${gifts ? `<span class="dons">${gifts}</span>` : ''}`;
    this.spread(all);
    if (html === this.said) return;
    this.said = html;
    this.card.innerHTML = html;
    // A lista cede o lugar dele, e mantém à vista o que está escolhido.
    this.list.style.bottom = `${innerHeight - this.card.offsetTop + 10}px`;
    this.list.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    for (const b of this.card.querySelectorAll<HTMLElement>('button')) b.onclick = () => { if (b.dataset.faz === 'age') this.act(); else if (b.dataset.faz === 'segue') this.follow(); else if (b.dataset.faz === 'cai') this.reveal(); else this.walk(); };
  }

  // --------------------------------------------------------------------------------------------------------------- a rota
  private routes = '';
  private line: Vector3[] = [];
  private long = 0;
  private readonly legs = new Map<string, Point[]>();
  /** Refaz a rota, se algum ponto mudou: dele ao primeiro ponto, e de ponto em ponto; sem pontos, até o lugar marcado. */
  private trace(): void {
    const { journey } = this.host, land = this.land!, goal = land.marks.find((m) => m.id === journey.goal), stops: Point[] = [this.hero, ...(journey.pins.length ? journey.pins : goal ? [goal] : [])], key = stops.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ');
    if (key === this.routes) return;
    this.routes = key;
    const all: Point[] = [];
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1]!, b = stops[i]!, id = `${a.x.toFixed(1)},${a.z.toFixed(1)}>${b.x.toFixed(1)},${b.z.toFixed(1)}`;
      let leg = this.legs.get(id);
      if (!leg) this.legs.set(id, (leg = this.host.path(a, b)));
      all.push(...leg);
    }
    this.long = all.reduce((n, p, i) => (i ? n + Math.hypot(p.x - all[i - 1]!.x, p.z - all[i - 1]!.z) : 0), 0);
    this.line = all.map((p) => this.stage.place(p.x, p.z, 0.05));
    this.tell();
  }

  /** Os nomes e os pontos seguem a câmera. Nome em cima de nome não se lê: quem fala mais baixo se cala. */
  /**
   * As caixas de texto que já estão na tela. Perguntar o tamanho delas logo depois de mover os nomes obriga o navegador a remontar a página na hora: por quadro,
   * eram quinze milésimos de segundo. Agora só se pergunta quando uma delas muda.
   */
  private frames: [number, number, number, number][] | null = null;
  private placed = '';
  private readonly watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { this.frames = null; });
  private settle(): void {
    if (!this.labels.length) return;
    // A largura da janela também se lê uma vez só: entre um nome e outro, cada leitura remontaria a página.
    // O escolhido também: ele refaz a lista de lugares cada vez que se pergunta.
    const { eye, chosen } = this, { goal } = this.host.journey, W = innerWidth, H = innerHeight, now = `${eye.x.toFixed(3)} ${eye.z.toFixed(3)} ${eye.k.toFixed(4)} ${this.middle.toFixed(4)} ${chosen?.id} ${goal} ${this.posts.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).join(';')} ${this.looting} ${W}x${H}`;
    // Mapa parado: os nomes já estão no lugar.
    if (this.frames && now === this.placed) return;
    this.placed = now;
    this.frames ??= [this.title, this.task, this.list, this.card, this.tip, ...(this.looting ? [this.loot] : [])].map((e) => { const b = e.getBoundingClientRect(); return [b.left - 6, b.top - 6, b.right + 6, b.bottom + 6]; });
    // O título, a lista, o cartão e a legenda também ocupam lugar.
    const rank = new Map(this.labels.map((l) => [l, l.m === chosen ? -2 : l.m.id === goal ? -1 : LOUD[l.m.kind] * 10 + (l.m.kind === 'torre' || l.m.kind === 'vila' ? 0 : 1)] as const)), one = (this.whole * eye.k) / this.ratio;
    const boxes = [...this.frames], k = this.eye.k, order = [...this.labels].sort((a, b) => rank.get(a)! - rank.get(b)!);
    // E as peças: nome de um lugar não passa por cima do bicho de outro.
    for (const l of order) if (l.m.kind === 'ronda') { const [x, y] = this.stage.screen(l.foot), X = x * W, Y = y * H; boxes.push([X - 0.38 * one, Y - 0.95 * one, X + 0.38 * one, Y + 0.2 * one]); }
    for (const l of order) {
      const on = l.m === chosen, [x, y] = this.stage.screen(l.foot), w = l.wide, h = l.tall, left = x * W - w / 2, top = y * H + 5 + (l.m.kind === 'ronda' ? BASE * one : 0), mine: [number, number, number, number] = [left - 4, top - 2, left + w + 4, top + h + 2];
      const show = (on || l.m.id === goal || k >= LOUD[l.m.kind]) && x > -0.05 && x < 1.05 && y > -0.05 && y < 1.02 && !boxes.some((b) => mine[0] < b[2] && mine[2] > b[0] && mine[1] < b[3] && mine[3] > b[1]);
      const seen = show ? '1' : '0', at = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      if (l.e.style.opacity !== seen) l.e.style.opacity = seen;
      if (!show) continue;
      boxes.push(mine);
      if (l.e.style.transform !== at) l.e.style.transform = at;
    }
    [...this.flags.children].forEach((e, i) => { const p = this.posts[i]; if (!p) return; const [x, y] = this.stage.screen(p); (e as HTMLElement).style.transform = `translate(${Math.round(x * W)}px, ${Math.round(y * H)}px) translate(-50%, -100%)`; });
  }

  /** A névoa: um ponto por célula, ampliado pela placa. A borda dela é soprada, e não cortada nos quadrados do que se viu. */
  /** Onde a névoa foi pintada pela última vez, e quando: ela é lenta, e com a câmera parada bastam oito vezes por segundo. */
  private misted = { key: '', at: -1 };
  private fog(time: number): void {
    const { x, z, k } = this.eye, key = `${x.toFixed(3)} ${z.toFixed(3)} ${k.toFixed(4)} ${this.middle.toFixed(4)} ${this.width}x${this.height} ${this.host.journey.seen.length}`;
    if (key === this.misted.key && Math.abs(time - this.misted.at) < 0.125) return;
    this.misted = { key, at: time };
    const { mist, land } = this, { width, height } = mist, ctx = mist.getContext('2d')!, image = ctx.createImageData(width, height), { data } = image, seen = new Set<number>();
    for (const s of this.host.journey.seen) { if (!s.startsWith(`${land!.id}:`)) continue; const [i, j] = s.slice(land!.id.length + 1).split(',').map(Number) as [number, number]; seen.add((i + 500) * 1000 + j + 500); }
    // Em volta de um lugar de caça a névoa abre: a peça dele é para ser vista de longe.
    const clear = this.labels.filter((l) => l.m.kind === 'ronda').map((l) => l.m);
    // Da tela para a terra a conta é uma reta: três pontos bastam para saber todos.
    const flat = (sx: number, sy: number) => this.under(sx, sy), o = flat(0, 0), rx = flat(1, 0), dn = flat(0, 1), b = land!.def.bounds;
    for (let y = 0, d = 0; y < height; y++) for (let x = 0; x < width; x++, d += 4) {
      const sx = ((x + 0.5) * MIST.w) / this.width, sy = ((y + 0.5) * MIST.h) / this.height, X = o.x + (rx.x - o.x) * sx + (dn.x - o.x) * sy, Z = o.z + (rx.z - o.z) * sx + (dn.z - o.z) * sy, { u, v } = land!.from(X, Z);
      if (u < b.u0 || u > b.u1 || v < b.v0 || v > b.v1) continue;
      const wx = 9 * (haze(X * 0.09 + time * 0.06, Z * 0.09, 41) - 0.5), wz = 9 * (haze(X * 0.09, Z * 0.09 - time * 0.05, 42) - 0.5);
      if (seen.has((Math.floor((X + wx) / CHUNK) + 500) * 1000 + Math.floor((Z + wz) / CHUNK) + 500)) continue;
      let open = 1; for (const m of clear) open = Math.min(open, Math.hypot(X - m.x, Z - m.z) / 17);
      if (open < 0.62) continue;
      const thick = (open < 1 ? (open - 0.62) / 0.38 : 1) * 0.62 + 0.3 * (haze(u * 0.05 - time * 0.09, v * 0.08 + time * 0.03, 43) - 0.35);
      data[d] = 13; data[d + 1] = 17; data[d + 2] = 36; data[d + 3] = 255 * clamp(thick, open < 1 ? 0 : 0.4, 0.86);
    }
    ctx.putImageData(image, 0, 0);
  }

  /** O que se risca por cima da maquete, na cadência da interface. */
  paint(time: number, hero: { x: number; z: number; heading: number }): void {
    if (!this.land) return;
    const { cells, stage } = this, put = (p: Vector3) => { const [x, y] = stage.screen(p); return [x * this.width / cells.w, y * this.height / cells.h] as const; };
    this.fog(time);
    cells.clear();
    // A rota: um pontilhado que corre para o destino.
    let gone = 0, last: readonly [number, number] | null = null;
    for (const p of this.line) {
      const at = put(p);
      if (last) {
        // De célula em célula, para o fio não ter buraco por mais perto que se olhe.
        const dx = at[0] - last[0], dy = at[1] - last[1], n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
        for (let i = 0; i < n; i++) { const x = Math.floor(last[0] + (dx * i) / n), y = Math.floor(last[1] + (dy * i) / n), wave = (((gone++ - time * 26) % 16) + 16) % 16, on = wave < 4; cells.tone(x, y, on ? PALE : THREAD, on ? 0.95 : 0.82); cells.ink(x, y, on ? ' ' : '=', GOLD, 0.8); }
      }
      last = at;
    }
    // Fogueiras acesas chamam: um anel de luz que abre e se fecha.
    for (const l of this.labels) if (l.m.kind === 'pouso' && this.host.lit(l.m)) {
      const [x, y] = put(l.body), r = 1.6 + 1.1 * (0.5 + 0.5 * Math.sin(time * 2.4 + l.m.x));
      for (let j = -4; j <= 4; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i * 0.6, j); if (Math.abs(d - r) < 0.34) cells.tone(Math.floor(x) + i, Math.floor(y) + j, mix(NIGHT, FLAME, 0.85), 0.55); }
    }
    this.me(time, hero, put);
    cells.flush();
  }
  /** Ele: a chama do luar com um anel que abre, e uma seta para onde está virado. */
  private me(time: number, hero: { x: number; z: number; heading: number }, put: (p: Vector3) => readonly [number, number]): void {
    const { cells } = this, [hx, hy] = put(this.stage.place(hero.x, hero.z, 0.05)), ahead = put(this.stage.place(hero.x + Math.sin(hero.heading) * 6, hero.z + Math.cos(hero.heading) * 6, 0.05)), X = Math.floor(hx), Y = Math.floor(hy), ring = (time * 0.7) % 1;
    for (let y = -7; y <= 7; y++) for (let x = -11; x <= 11; x++) {
      const d = Math.hypot(x * 0.62, y);
      if (d < 2.4) { cells.tone(X + x, Y + y, mix(NIGHT, MOONLIGHT, 0.95 - 0.24 * d), 0.92); cells.ink(X + x, Y + y, ' ', PALE); } else if (Math.abs(d - 2 - 4.5 * ring) < 0.45) cells.tone(X + x, Y + y, mix(NIGHT, MOONLIGHT, 0.9), 0.75 * (1 - ring));
    }
    for (const [q, r, ch] of [[0, 0, '@'], [-1, 0, '('], [1, 0, ')'], [0, -1, '^']] as const) cells.ink(X + q, Y + r, ch, PALE);
    const dx = (ahead[0] - hx) * cells.w, dy = (ahead[1] - hy) * cells.h, l = Math.hypot(dx, dy) || 1;
    for (const s of [26, 36]) cells.ink(Math.round(hx + (dx / l) * s * this.ratio / cells.w), Math.round(hy + (dy / l) * s * this.ratio / cells.h), '*', PALE);
  }
}
