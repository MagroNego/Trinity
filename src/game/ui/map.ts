/**
 * O mapa: a mesma descrição de que o mundo é feito, vista de cima e desenhada em letras. Mostra tudo o que se conhece; onde ele já andou fica
 * aceso. Escolhido um destino, a tela do jogo aponta para lá.
 */
import type { GlyphAtlas } from '../../engine/atlas/glyph-atlas';
import type { Journey } from '../journey';
import { CHUNK, type Land, type Mark, type MarkKind } from '../../world/land';
import { Cells, GOLD, mix, MOONLIGHT, NIGHT, PALE, type Rgb, rgb, smooth, wild } from './cells';
import { el } from './dom';

/** Cada tipo de lugar tem um desenho, com o nome embaixo. Espaço é fundo, e fica escuro para o desenho saltar. */
const DRAW: Readonly<Record<MarkKind, readonly string[]>> = {
  vila: ['     _     _   ', '   _/ \\_  / \\_ ', '  /_____\\/____\\', '  |o _ o||o _ |', '  |_|n|_||_|n||'],
  torre: ['     +     ', '    _#_    ', '   |#o#|   ', '  _|###|_  ', '  |##o##|  ', ' _|#####|_ ', ' |#o###o#| ', '_|###n###|_'],
  masmorra: ['   _______   ', '  /#######\\  ', ' /##/---\\##\\ ', ' |#|     |#| ', ' |#| === |#| '],
  moinho: ['\\\\     //', '  \\\\_//  ', '  //_\\\\  ', '//|   |\\\\', '  | o |  ', ' /__n__\\ '],
  templo: ['  _______  ', ' /_______\\ ', '  || | ||  ', '  || | ||  ', ' _||_|_||_ '],
  lago: ['   ||||||   ', '   ||||||   ', ' ~~~||||~~~ ', '~~~~~~~~~~~~', '  ~~~~~~~~  '],
  dom: ['  *  ', '* + *', '  *  '],
  pouso: ['  (  ', ' (*) ', '====='],
  ronda: ['\\     /', ' \\   / ', '  \\ /  ', '   X   ', ' _/ \\_ '],
  ponte: ['#=#'], vau: ['o.o'], saida: ['-->'],
  arvore: ['\\_ | _/ /', '  \\|/__/ ', ' __|/    ', '   |     ', '  /|\\    '],
};
const TINT: Readonly<Record<MarkKind, Rgb>> = { vila: rgb('#ffcf8a'), torre: rgb('#ffb98f'), masmorra: rgb('#f0968a'), moinho: rgb('#ffe9a8'), templo: rgb('#dcd8ea'), lago: rgb('#a8f0e6'), pouso: rgb('#9cc0ff'), ponte: rgb('#d9ba90'), vau: rgb('#b8d8d4'), arvore: rgb('#ffffff'), saida: PALE, dom: rgb('#ffffff'), ronda: rgb('#ff9f7a') };
const WHAT: Readonly<Record<MarkKind, string>> = { vila: 'vila', torre: 'refúgio e torre', masmorra: 'masmorra', moinho: 'moinho', templo: 'ruína', lago: 'lago', pouso: 'fogueira', ponte: 'ponte', vau: 'vau', arvore: 'segredo', saida: 'saída', dom: 'segredo', ronda: 'caça' };
const WATER = rgb('#2f8c93'), FOAM = rgb('#b7f2e8'), ROAD = rgb('#d8b888'), LEAVES = ['#c98a45', '#b9573f', '#d9a650', '#9c7d42'].map(rgb), WOOD = rgb('#4a2f1e'), GRASS = rgb('#35371f'), WHEAT = rgb('#8a6c2c'), EAR = rgb('#f0cd74'), ROCK = rgb('#3d3b4c'), PEAK = rgb('#b9b5c8');

export interface MapHost { journey: Journey; /** O marco é conhecido? Os escondidos só depois de achados. */ known(m: Mark): boolean; close(): void; sound(name: 'passaItem' | 'confirma'): void; /** Os destinos mudaram. */ changed(): void; /** O que há para fazer agora, em uma frase. */ task(): string; /** Os dons da lanterna, um por linha. */ gifts(): string; /** Sentado numa fogueira, dá para ir até este lugar? */ reach(m: Mark): boolean; go(m: Mark): void }
interface Base { code: string[]; color: Rgb[]; tone: Rgb[]; body: Float32Array; chunk: Int32Array; cols: number; rows: number; land: string }

export class MapView {
  readonly root = el('div', 'tela mapa');
  private readonly cells: Cells;
  private readonly names = el('div', 'nomes');
  private readonly list = el('div', 'lugares');
  private readonly tip = el('div', 'legenda');
  private readonly task = el('div', 'tarefa');
  private readonly lamp = el('div', 'dons');
  private land: Land | null = null;
  private hero = { x: 0, z: 0 };
  private at = 0;
  private born = 0;
  /** Glifo e cor do chão de cada célula, calculados uma vez por terra. */
  private base: Base | null = null;

  constructor(atlas: Pick<GlyphAtlas, 'cellWidth' | 'cellHeight' | 'bitmaps'>, private readonly host: MapHost, private readonly parent: HTMLElement) {
    this.cells = new Cells(atlas, 'folha');
    this.root.append(this.cells.canvas, this.names, el('h1', 'gotica', 'Mapa'), this.task, this.list, this.lamp, this.tip);
  }
  /** Fechado, ele nem está na página: quem pergunta que tela está aberta não o encontra. */
  get open(): boolean { return this.root.isConnected; }
  /** Os lugares conhecidos, os grandes primeiro e os pousos no fim. */
  private get marks(): readonly Mark[] { const all = this.land?.marks.filter((m) => this.host.known(m)) ?? [], order = ['vila', 'torre', 'saida', 'masmorra', 'ronda', 'arvore', 'dom', 'moinho', 'templo', 'lago']; return [...all].sort((a, b) => (order.indexOf(a.kind) + 12) % 12 - (order.indexOf(b.kind) + 12) % 12); }
  private away(m: Mark): number { return Math.hypot(m.x - this.hero.x, m.z - this.hero.z); }

  show(land: Land, hero: { x: number; z: number }): void {
    this.land = land;
    this.hero = { x: hero.x, z: hero.z };
    this.parent.append(this.root);
    this.born = performance.now();
    const { goal } = this.host.journey, all = this.marks, chosen = all.findIndex((m) => m.id === goal);
    this.at = chosen >= 0 ? chosen : all.reduce((best, m, i) => (this.away(m) < this.away(all[best]!) ? i : best), 0);
    this.label();
  }
  hide(): void { this.root.remove(); }
  resize(width: number, height: number, ratio: number): void { this.cells.resize(width, height, ratio); this.base = null; if (this.open) this.label(); }

  /** Da terra para a folha: o mapa ocupa a altura toda, um pouco à direita, porque a lista mora à esquerda. */
  private get frame() {
    const { cols, rows, w, h } = this.cells, b = this.land!.def.bounds, wide = b.u1 - b.u0, tall = b.v1 - b.v0, px = Math.min((cols * w * 0.66) / wide, (rows * h * 0.95) / tall);
    return { px, x0: cols * w * 0.62 - (wide * px) / 2, y0: (rows * h - tall * px) / 2, u: b.u0, v: b.v0 };
  }
  private spot(x: number, z: number): readonly [number, number] { const f = this.frame, p = this.land!.from(x, z), { w, h } = this.cells; return [(f.x0 + (p.u - f.u) * f.px) / w, (f.y0 + (p.v - f.v) * f.px) / h]; }

  /** O chão visto de cima. Cada tipo de chão é um tom, com um sinal repetido de longe em longe, como nos mapas antigos: assim se lê a forma, e não o chiado. */
  private survey(): Base {
    const { cells, land } = this, { cols, rows, w, h } = cells;
    if (this.base && this.base.land === land!.id && this.base.cols === cols && this.base.rows === rows) return this.base;
    const f = this.frame, n = cols * rows, code: string[] = Array(n).fill(' '), color: Rgb[] = Array(n).fill(NIGHT), tone: Rgb[] = Array(n).fill(NIGHT), body = new Float32Array(n), chunk = new Int32Array(n).fill(-1), b = land!.def.bounds, half = (0.5 * h) / f.px;
    for (let y = 0, k = 0; y < rows; y++) for (let x = 0; x < cols; x++, k++) {
      const u = f.u + ((x + 0.5) * w - f.x0) / f.px, v = f.v + ((y + 0.5) * h - f.y0) / f.px, inside = Math.min(u - b.u0, b.u1 - u, v - b.v0, b.v1 - v);
      // A borda é rasgada, e não cortada a régua.
      if (inside < 1 + 5 * wild(Math.floor(x / 3), Math.floor(y / 2), 11)) continue;
      const p = land!.at(u, v), wood = land!.def.wood(u, v), wet = land!.shore(p.x, p.z), road = land!.roads.near(p.x, p.z).edge, set = (t: Rgb, a: number, ch = ' ', c: Rgb = PALE) => { tone[k] = t; body[k] = a; code[k] = ch; color[k] = c; };
      chunk[k] = (Math.floor(p.x / CHUNK) + 500) * 1000 + Math.floor(p.z / CHUNK) + 500;
      // Os sinais ficam numa malha em quincôncio, com um tremor pequeno.
      const row = y % 3 === 0, tree = row && (x + ((y / 3) % 2) * 3 + Math.floor(2 * wild(x >> 2, y))) % 6 === 0;
      if (land!.rock(u, v).away < 0 || land!.def.blocks.some((c) => c.half[0] > 3 && Math.abs(u - c.at[0]) < c.half[0] && Math.abs(v - c.at[1]) < c.half[1])) set(ROCK, 0.95, y % 2 === 0 && (x + y) % 5 === 0 ? 'A' : ' ', PEAK);
      else if (wet < half * 0.9) set(WATER, 0.95, (x + 3 * y) % 7 === 0 ? '~' : ' ', FOAM);
      else if (road < half * 0.9) set(mix(GRASS, ROAD, 0.34), 0.95, (x + y) % 2 === 0 ? '.' : ' ', ROAD);
      else if (wood > 0.24) set(mix(GRASS, WOOD, Math.min(1, 0.55 + wood)), 0.92, tree ? '&' : ' ', LEAVES[Math.floor(wild(x, y, 3) * 4)]!);
      else if (wood < -0.1 && v > 96) set(WHEAT, 0.85, y % 2 === 0 && x % 3 === 0 ? 'i' : ' ', EAR);
      else set(GRASS, 0.88, tree && wild(x, y, 8) < 0.4 ? ',' : ' ', rgb('#8f9160'));
    }
    return (this.base = { code, color, tone, body, chunk, cols, rows, land: land!.id });
  }

  /** Os nomes, cada um embaixo do desenho dele, a lista com as distâncias e a legenda. */
  private label(): void {
    if (!this.land || !this.cells.cols) return;
    const r = devicePixelRatio || 1, { w, h } = this.cells, { goal } = this.host.journey, all = this.marks, pick = (e: HTMLElement, i: number) => { e.onclick = () => { this.at = i; this.choose(); }; e.onpointerenter = () => { if (this.at !== i) { this.at = i; this.label(); } }; return e; };
    const state = (m: Mark, i: number) => `${i === this.at ? ' on' : ''}${m.id === goal ? ' alvo' : ''}`;
    this.names.replaceChildren(...all.map((m, i) => {
      const [x, y] = this.spot(m.x, m.z), e = el('div', `lugar ${m.kind}${state(m, i)}`, m.name);
      e.style.transform = `translate(${(x * w) / r}px, ${((y + DRAW[m.kind].length / 2 + 0.4) * h) / r}px) translate(-50%, 0)`;
      return pick(e, i);
    }));
    // Nome em cima de nome não se lê: quem chega depois sobe para cima do próprio desenho.
    const boxes: DOMRect[] = [];
    [...this.names.children].forEach((c, i) => {
      const e = c as HTMLElement, m = all[i]!;
      if (m.kind === 'pouso' && i !== this.at) return;
      let b = e.getBoundingClientRect();
      if (boxes.some((o) => b.left < o.right && b.right > o.left && b.top < o.bottom && b.bottom > o.top)) { const [x, y] = this.spot(m.x, m.z); e.style.transform = `translate(${(x * w) / r}px, ${((y - DRAW[m.kind].length / 2 - 0.4) * h) / r}px) translate(-50%, -100%)`; b = e.getBoundingClientRect(); }
      boxes.push(b);
    });
    this.list.replaceChildren(...all.map((m, i) => { const e = el('div', `ponto ${m.kind}${state(m, i)}${this.host.reach(m) ? ' acesa' : ''}`); e.innerHTML = `<b>${m.name}</b><i>${this.host.reach(m) ? 'fogueira acesa: dá para ir' : WHAT[m.kind]}</i><em>${Math.round(this.away(m))} m</em>`; return pick(e, i); }));
    this.task.textContent = this.host.task();
    this.lamp.textContent = this.host.gifts();
    const here = all[this.at];
    this.tip.textContent = `[Enter] ${here && this.host.reach(here) ? 'ir até esta fogueira' : here?.id === goal ? 'deixar de seguir' : 'marcar o caminho'}\n[setas] outro lugar\n[M] fechar`;
  }
  private choose(): void {
    const m = this.marks[this.at], { journey } = this.host;
    if (!m) return;
    if (this.host.reach(m)) { this.host.go(m); return; }
    journey.goal = journey.goal === m.id ? null : m.id;
    this.host.sound('confirma');
    this.host.changed();
    this.label();
  }
  /** Uma tecla, com o mapa aberto. As setas vão para o lugar mais perto naquele lado do desenho. */
  key(s: 'cima' | 'baixo' | 'esquerda' | 'direita' | 'confirma' | 'volta'): void {
    if (s === 'volta') { this.host.close(); return; }
    if (s === 'confirma') { this.choose(); return; }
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
    if (best < 0) return;
    this.at = best;
    this.host.sound('passaItem');
    this.label();
  }

  paint(time: number, hero: { x: number; z: number; heading: number }): void {
    if (!this.land) return;
    const { cells, land } = this, { cols, rows } = cells, base = this.survey(), { journey } = this.host, age = (performance.now() - this.born) / 1000;
    const seen = new Set(journey.seen.filter((s) => s.startsWith(`${land.id}:`)).map((s) => { const [i, j] = s.slice(land.id.length + 1).split(',').map(Number) as [number, number]; return (i + 500) * 1000 + j + 500; }));
    cells.clear();
    const [hx, hy] = this.spot(hero.x, hero.z), breath = 0.5 + 0.5 * Math.sin(time * 3.2);
    for (let y = 0, k = 0; y < rows; y++) for (let x = 0; x < cols; x++, k++) {
      if (base.chunk[k]! < 0) { cells.tone(x, y, NIGHT, 0.95); continue; }
      // Abre a partir dele, como tinta que se espalha. O que ele ainda não viu fica mais apagado, mas se lê.
      const show = smooth(0, 1, age * 3.2 - Math.hypot((x - hx) * 0.62, y - hy) / 55), lit = seen.has(base.chunk[k]!) ? 0 : 0.42;
      cells.tone(x, y, mix(NIGHT, base.tone[k]!, base.body[k]! * show * (1 - lit)), 0.97);
      if (base.code[k] !== ' ' && show > 0.3) cells.ink(x, y, base.code[k]!, mix(base.color[k]!, NIGHT, lit * 0.9), show);
    }
    for (const b of land.bridges) for (let s = -1; s <= 1; s += 0.1) { if (b.gap && Math.abs(s) < 0.34) continue; const [x, y] = this.spot(b.x + b.dx * s * b.length, b.z + b.dz * s * b.length); for (const side of [0, 1]) cells.ink(Math.floor(x) + side, Math.floor(y), '#', TINT.ponte); }
    const goal = land.marks.find((m) => m.id === journey.goal);
    if (goal) {
      const [gx, gy] = this.spot(goal.x, goal.z), n = Math.round(Math.hypot((gx - hx) * 0.62, gy - hy) / 1.3);
      for (let i = 1; i < n; i++) { const f = i / n, on = ((i - time * 6) % 6 + 6) % 6 < 2; if (on || i % 2) cells.ink(Math.floor(hx + (gx - hx) * f), Math.floor(hy + (gy - hy) * f), on ? '*' : '.', on ? PALE : GOLD); }
    }
    this.marks.forEach((m, i) => {
      const art = DRAW[m.kind], [x, y] = this.spot(m.x, m.z), on = i === this.at, c = on ? mix(PALE, GOLD, 0.4 * breath) : TINT[m.kind], wide = art[0]!.length, left = Math.round(x - wide / 2), top = Math.round(y - art.length / 2);
      // Um halo escuro em volta: o desenho se destaca do chão, seja qual for.
      for (let r = -1; r <= art.length; r++) for (let q = -2; q < wide + 2; q++) { const far = Math.hypot((q - (wide - 1) / 2) / (wide / 2 + 1.5), (r - (art.length - 1) / 2) / (art.length / 2 + 0.8)); if (far < 1.05) { cells.tone(left + q, top + r, on ? mix(NIGHT, MOONLIGHT, 0.2 + 0.12 * breath) : NIGHT, 0.96); cells.ink(left + q, top + r, ' ', c); } }
      art.forEach((line, r) => [...line].forEach((ch, q) => { if (ch !== ' ') cells.ink(left + q, top + r, ch, c); }));
    });
    // Ele: a chama do luar, um anel que abre, e para onde está virado.
    const f = land.from(land.def.origin.x + Math.sin(hero.heading), land.def.origin.z + Math.cos(hero.heading)), X = Math.floor(hx), Y = Math.floor(hy), ring = (time * 0.7) % 1;
    for (let y = -7; y <= 7; y++) for (let x = -11; x <= 11; x++) {
      const d = Math.hypot(x * 0.62, y);
      if (d < 2.6) cells.tone(X + x, Y + y, mix(NIGHT, MOONLIGHT, 0.9 - 0.24 * d), 0.97);
      else if (Math.abs(d - 2 - 4.5 * ring) < 0.45) cells.tone(X + x, Y + y, mix(NIGHT, MOONLIGHT, 0.75 * (1 - ring)), 0.95);
      if (d < 2.6) cells.ink(X + x, Y + y, ' ', PALE);
    }
    for (const [q, r, ch] of [[0, 0, '@'], [-1, 0, '('], [1, 0, ')'], [0, -1, '^']] as const) cells.ink(X + q, Y + r, ch, PALE);
    for (const s of [2.6, 3.6]) cells.ink(Math.round(X + f.u * s * 1.6), Math.round(Y + f.v * s), '*', PALE);
    cells.flush();
  }
}
