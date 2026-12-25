/** Os menus: título, capítulos, opções, controles, pausa e fim. Cada tela é uma lista de linhas; teclado, mouse e controle andam nela do mesmo jeito. */
import { type Graphics, PROFILES, type Quality } from '../graphics';
import { REALMS, type RealmId } from '../realms';
import { again, el } from './dom';
import { rank, type Tally } from './hud';
import type { Input, Step } from './input';
import { createLogo, type Logo } from './logo';
import { type Action, DEFAULT_KEYS, keyName, rebind, save, type Settings } from './settings';

export type ScreenName = 'titulo' | 'capitulos' | 'opcoes' | 'controles' | 'pausa' | 'derrota' | 'vitoria';
/** O que o menu pede ao jogo. */
export interface MenuHost {
  start(id: RealmId): void;
  resume(): void;
  retry(): void;
  /** Larga a partida e volta à tela de título. */
  leave(): void;
  /** As opções gráficas mudaram. */
  apply(): void;
  /** Qual tela está aberta; nos capítulos, qual carta. Serve para enquadrar o que aparece atrás. */
  look(screen: ScreenName, at: number): void;
  tally(): Tally;
}
interface Row { name: string; about: string; go?: () => void; turn?: (d: 1 | -1) => void; value?: () => string }

const LIST_X = [0, 2.6, 0.9, 3.4, 1.6], PITCH = 5.7;
const QUALITIES: readonly Quality[] = ['leve', 'equilibrado', 'cinema'];
const SCALES = [1, 0.75, 0.6];
const ACTIONS: readonly (readonly [Action, string, string])[] = [
  ['cima', 'Andar para cima', 'Alavanca esquerda'], ['baixo', 'Andar para baixo', 'Alavanca esquerda'], ['esquerda', 'Andar para a esquerda', 'Alavanca esquerda'], ['direita', 'Andar para a direita', 'Alavanca esquerda'],
  ['ataque', 'Golpe de foice', 'X'], ['investida', 'Investida', 'A ou B'], ['crescente', 'Crescente', 'RB ou LB'], ['constelacao', 'Constelação', 'Y'], ['lua', 'Lua cheia', 'RT'], ['pausa', 'Pausa', 'Menu'],
];
const ABOUT: Partial<Record<Action, string>> = {
  ataque: 'Três golpes em sequência, cada um com a sua janela curta. No meio da investida, vira um corte que pega todos no caminho.',
  investida: 'Três seguidas, depois recarrega. Sair na hora exata de um golpe deixa o mundo lento, devolve a investida e enche a lua.',
  crescente: 'Uma lua fina que atravessa todos na linha. Gasta 15 de lua.', constelacao: 'Marca até seis inimigos e estoura todos juntos. Gasta 35 de lua.', lua: 'Derruba a lua inteira onde a luta está. Precisa da barra cheia.',
};
/** Cor de cada carta e os sinais que caem nela enquanto está fechada. */
const LOOKS: Record<RealmId, readonly [back: string, ink: string, glyphs: string, share: number]> = {
  bosque: ['#6b3a17', 'rgb(255 178 92 / .5)', 'vY*^o,', 0.13], vila: ['#1c3560', 'rgb(140 178 255 / .45)', "/'/,", 0.2], passo: ['#4d6c98', 'rgb(236 246 255 / .6)', '*.+·o', 0.15], lua: ['#2a2358', 'rgb(182 170 255 / .5)', '8o@*.', 0.1],
};
const sky = (glyphs: string, share: number, seed: number) => {
  const at = (i: number) => { const s = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); };
  return Array.from({ length: 46 }, (_, y) => Array.from({ length: 110 }, (_, x) => { const r = at(y * 110 + x); return r < share ? glyphs[Math.floor((r / share) * glyphs.length)] : ' '; }).join('')).join('\n');
};

export class Menu {
  private readonly stack: ScreenName[] = [];
  private rows: Row[] = [];
  private nodes: HTMLElement[] = [];
  private at = 0;
  private screen: HTMLElement | null = null;
  private echo: HTMLElement | null = null;
  private about: HTMLElement | null = null;
  private logo: Logo | null = null;
  private born = 0;
  private drawn = 0;
  private pad = false;
  private readonly remembered = new Map<ScreenName, number>();

  constructor(private readonly root: HTMLElement, private readonly settings: Settings, private readonly input: Input, private readonly host: MenuHost) {
    input.onStep = (s) => this.step(s);
  }

  get now(): ScreenName | null { return this.stack.at(-1) ?? null; }
  open(name: ScreenName): void { this.stack.length = 0; this.remembered.clear(); this.push(name); }
  close(): void { this.stack.length = 0; this.leaveScreen(); this.rows = []; this.nodes = []; }
  setPad(on: boolean): void { this.pad = on; const tip = this.screen?.querySelector<HTMLElement>('.dica'); if (tip) tip.innerHTML = this.tips(); }
  /** O lugar da carta aberta terminou de ser montado: a janela pode abrir. */
  ready(): void { this.nodes[this.at]?.classList.add('pronta'); }
  /** Uma vez por quadro: só o nome do jogo tem desenho próprio, e 20 vezes por segundo bastam. */
  update(now: number): void { if (this.logo && now - this.drawn > 50) { this.drawn = now; this.born ||= now; this.logo.draw((now - this.born) / 1000); } }

  private push(name: ScreenName): void { if (this.now) this.remembered.set(this.now, this.at); this.stack.push(name); this.draw(); }
  private back(): void {
    if (this.now === 'pausa') return this.host.resume();
    if (this.stack.length < 2) return;
    this.stack.pop();
    this.draw();
  }
  private leaveScreen(): void { const old = this.screen; this.screen = this.echo = this.about = this.logo = null; if (old) { old.classList.add('sai'); setTimeout(() => old.remove(), 260); } }

  // -------------------------------------------------------------------------------------------------------- as linhas
  private list(name: ScreenName): Row[] {
    const { host, settings } = this, reached = REALMS.find((r) => r.id === settings.reached), options: Row[] = [{ name: 'Opções', about: 'imagem, efeitos e tamanho das letras', go: () => this.push('opcoes') }, { name: 'Controles', about: 'teclado, mouse e controle', go: () => this.push('controles') }];
    switch (name) {
      case 'titulo': return [
        ...(reached && reached !== REALMS[0] ? [{ name: 'Continuar', about: `capítulo ${reached.numeral}, ${reached.name}`, go: () => host.start(reached.id) }] : []),
        { name: 'Nova jornada', about: 'do bosque até a lua', go: () => host.start('bosque') },
        { name: 'Capítulos', about: 'quatro lugares, quatro céus', go: () => this.push('capitulos') }, ...options];
      case 'pausa': return [{ name: 'Voltar', about: 'a luta continua de onde parou', go: () => host.resume() }, { name: 'Refazer', about: 'volta à entrada da arena, com vida cheia', go: () => host.retry() }, ...options, { name: 'Sair', about: 'volta ao título; o capítulo fica guardado', go: () => host.leave() }];
      case 'derrota': return [{ name: 'Levantar', about: 'volta à entrada da arena, na mesma onda', go: () => host.retry() }, { name: 'Sair', about: 'volta ao título; o capítulo fica guardado', go: () => host.leave() }];
      case 'vitoria': return [{ name: 'Enfrentar de novo', about: 'a valquíria, outra vez', go: () => host.retry() }, { name: 'Capítulos', about: 'escolher outro lugar', go: () => this.push('capitulos') }, { name: 'Sair', about: 'volta ao título', go: () => host.leave() }];
      case 'capitulos': return REALMS.map((r) => ({ name: r.name, about: r.line, go: () => host.start(r.id) }));
      case 'opcoes': return this.options();
      case 'controles': return [
        ...ACTIONS.map(([a, label, pad]): Row => ({ name: label, about: `${ABOUT[a] ?? ''}${ABOUT[a] ? '\n' : ''}No controle: ${pad}.`, value: () => settings.keys[a].map((k) => `<span class="tecla">${keyName(k)}</span>`).join(''), go: () => { void this.listen(a); } })),
        { name: 'Restaurar o padrão', about: 'Volta todas as teclas ao que eram.', value: () => '', go: () => { for (const [a] of ACTIONS) settings.keys[a] = [...DEFAULT_KEYS[a]]; save(settings); this.refresh(); } }];
    }
  }

  private options(): Row[] {
    const { settings, host } = this, done = () => { save(settings); host.apply(); this.refresh(); }, mine = () => { settings.quality = 'sua'; done(); };
    const arrows = (text: string) => `<i>◂</i><span>${text}</span><i>▸</i>`;
    const slide = (name: string, key: 'glow' | 'reflections' | 'focus' | 'motion' | 'shafts' | 'mix' | 'shake', about: string): Row => ({
      name, about, value: () => { const v = Math.min(1, settings.graphics[key]); return `<span class="trilho"><u style="transform:scaleX(${v})"></u></span><em>${Math.round(v * 100)}%</em>`; },
      turn: (d) => { const v = Math.round(Math.min(1, Math.max(0, settings.graphics[key] + d * 0.1)) * 10) / 10; if (v !== settings.graphics[key]) { settings.graphics[key] = v; mine(); } },
    });
    const flip = (name: string, about: string, get: () => boolean, set: (on: boolean) => void): Row => { const turn = () => set(!get()); return { name, about, value: () => arrows(get() ? 'sim' : 'não'), turn, go: turn }; };
    const quality = (d: 1 | -1) => {
      const i = settings.quality === 'sua' ? (d > 0 ? -1 : QUALITIES.length) : QUALITIES.indexOf(settings.quality), q = QUALITIES[(i + d + QUALITIES.length) % QUALITIES.length]!;
      settings.quality = q; settings.graphics = { ...(PROFILES[q] as Graphics) }; done();
    };
    const size = (d: 1 | -1) => { const i = SCALES.indexOf(settings.graphics.scale); settings.graphics.scale = SCALES[(Math.max(0, i) + d + SCALES.length) % SCALES.length]!; mine(); };
    return [
      { name: 'Qualidade', about: 'Leve tira os efeitos de lente e de luz. Cinema liga todos.\nMexer em qualquer linha abaixo faz a sua própria.', value: () => arrows(settings.quality), turn: quality, go: () => quality(1) },
      { name: 'Tamanho das letras', about: 'Letras maiores desenham menos caracteres por quadro: a imagem fica mais simples, e o jogo, mais leve.', value: () => arrows(['pequenas', 'médias', 'grandes'][SCALES.indexOf(settings.graphics.scale)] ?? 'pequenas'), turn: size, go: () => size(1) },
      slide('Letras misturadas', 'mix', 'Ao longe, quatro células viram uma letra só, maior. Perto do herói a grade continua fina.'),
      slide('Brilho', 'glow', 'A luz que magia, fogo e gelo derramam nas células em volta.'),
      slide('Reflexos', 'reflections', 'Poças, gelo e pedra polida devolvem a cena, célula por célula.'),
      slide('Foco raso', 'focus', 'O que está longe do herói perde a letra e vira só tom.'),
      slide('Rastro de movimento', 'motion', 'O que corre deixa a cor escorrer para trás.'),
      slide('Feixes de luz', 'shafts', 'A luz do céu e das tochas desenhada na névoa.'),
      slide('Tremor da câmera', 'shake', 'O quanto a tela sente uma pancada.'),
      flip('Sombras', 'Sombra só em tom, sem letra.', () => settings.graphics.shadows, (on) => { settings.graphics.shadows = on; mine(); }),
      flip('Tempo de quadro', 'Mostra no canto quanto cada quadro leva: metade, 95% e 99% deles.', () => settings.stats, (on) => { settings.stats = on; done(); }),
    ];
  }

  private async listen(a: Action): Promise<void> {
    const node = this.nodes[this.at]!;
    node.classList.add('ouvindo');
    node.querySelector('.valor')!.textContent = 'aperte uma tecla';
    const code = await this.input.next();
    node.classList.remove('ouvindo');
    if (code) { rebind(this.settings.keys, a, code); save(this.settings); }
    this.refresh();
  }

  // -------------------------------------------------------------------------------------------------------- o desenho
  private tips(): string {
    const key = (k: string, what: string) => `<kbd>${k}</kbd>${what}`, turns = this.now === 'opcoes', ok = this.pad ? 'A' : 'Enter', no = this.pad ? 'B' : 'Esc';
    return [key(this.now === 'capitulos' ? '← →' : '↑ ↓', 'escolhe'), turns ? key('← →', 'ajusta') : key(ok, this.now === 'controles' ? 'troca a tecla' : 'confirma'), ...(this.stack.length > 1 || this.now === 'pausa' ? [key(no, 'volta')] : [])].join('     ');
  }

  private draw(): void {
    this.leaveScreen();
    const name = this.now!, s = el('div', `tela ${name}`);
    this.rows = this.list(name);
    this.at = Math.min(this.remembered.get(name) ?? 0, this.rows.length - 1);
    this.screen = s;
    if (name === 'capitulos') this.drawCards(s);
    else {
      const table = name === 'opcoes' || name === 'controles';
      s.append(el('div', `lamina ${table ? 'larga' : ''}`), el('div', 'fio'), el('div', 'fio'), (this.echo = el('div', 'eco cartaz')));
      if (table) this.drawTable(s, name === 'opcoes' ? 'Opções' : 'Controles'); else this.drawList(s, name);
    }
    s.append(el('div', 'dica', this.tips()));
    this.root.append(s);
    this.nodes.forEach((n, i) => {
      n.addEventListener('pointermove', () => this.select(i));
      n.addEventListener('click', (e) => { this.select(i); const r = this.rows[i]!; if (r.turn && !(e.target as HTMLElement).closest('.cartaz')) { const b = n.getBoundingClientRect(); r.turn(e.clientX > b.left + b.width * 0.72 ? 1 : -1); } else r.go?.(); });
    });
    const at = this.at;
    this.at = -1;
    this.select(at);
  }

  private drawList(s: HTMLElement, name: ScreenName): void {
    const box = el('nav', 'lista'), points = this.rows.map((_, i) => [LIST_X[i % LIST_X.length]!, i * PITCH + 2.3] as const);
    // As linhas da constelação ligam uma opção à outra.
    box.innerHTML = `<svg width="1rem" height="1rem" viewBox="0 0 1 1"><defs><path id="estrela" d="M0-.62 .13-.13 .62 0 .13 .13 0 .62-.13 .13-.62 0-.13-.13z"/></defs><path d="M-5 -7 L${points.map((p) => p.join(' ')).join(' L')} L-3.5 ${points.length * PITCH + 6}"/>${points.map(([x, y]) => `<use href="#estrela" x="${x}" y="${y}"/>`).join('')}</svg>`;
    this.nodes = this.rows.map((r, i) => { const b = el('button', 'item', `<b class="cartaz">${r.name}</b><small>${r.about}</small>`); b.style.cssText = `--i:${i};left:${points[i]![0] + 1.3}rem;top:${i * PITCH}rem`; return b; });
    box.append(...this.nodes);
    if (name === 'titulo') {
      const logo = el('div', 'logo');
      this.logo = createLogo('TRINITY', 'Anton');
      this.born = 0;
      logo.append(this.logo.canvas, el('p', '', 'a foice, a lua e o inverno'));
      s.append(logo);
    } else if (name === 'pausa') s.append(el('div', 'cabeca cartaz', 'Pausa'));
    else {
      const won = name === 'vitoria', t = this.host.tally();
      s.classList.add('fim', won ? 'venceu' : 'perdeu');
      s.append(el('div', 'grito cartaz', won ? 'A lua venceu<small>o inverno acabou. por enquanto.</small>' : 'Você caiu<small>a lua espera quem levanta.</small>'));
      if (won) s.append(el('div', 'placar', `<span class="cartaz nota">${rank(t)}</span>${[['tempo', `${Math.floor(t.time / 60)}:${String(Math.floor(t.time % 60)).padStart(2, '0')}`], ['maior sequência', t.best], ['esquivas exatas', t.evades], ['dano sofrido', Math.round(t.hurt)], ['quedas', t.falls]].map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}`));
    }
    s.append(box);
  }

  private drawTable(s: HTMLElement, title: string): void {
    const box = el('nav', 'tabela');
    this.nodes = this.rows.map((r, i) => { const b = el('button', 'linha', `<span class="cartaz">${r.name}</span><span class="valor"></span>`); b.style.setProperty('--i', String(i)); return b; });
    box.append(...this.nodes);
    s.append(el('div', 'cabeca cartaz', title), box, (this.about = el('div', 'explica')));
    this.refresh();
  }

  private drawCards(s: HTMLElement): void {
    const box = el('nav', 'cartas');
    this.nodes = REALMS.map((r, i) => {
      const [a, b, glyphs, share] = LOOKS[r.id], c = el('button', 'carta', `<pre></pre><span class="cartaz numeral">${r.numeral}</span><span class="sobre"><span class="cartaz" style="color:var(--claro)">${r.name}</span><span>${r.line}</span></span>`);
      c.style.cssText = `--a:${a};--b:${b}`;
      c.querySelector('pre')!.textContent = sky(glyphs, share, i + 1);
      return c;
    });
    box.append(el('div', 'borda'), ...this.nodes, el('div', 'borda'));
    s.append(box, el('div', 'faixa alto'), el('div', 'faixa baixo'), el('div', 'cabeca cartaz', 'Capítulos'));
  }

  private refresh(): void { this.rows.forEach((r, i) => { const v = this.nodes[i]?.querySelector('.valor'); if (v && r.value) { const html = r.value(); if (v.innerHTML !== html) v.innerHTML = html; } }); }

  private select(i: number): void {
    if (i === this.at) return;
    this.nodes[this.at]?.classList.remove('on', 'pronta');
    this.at = i;
    const row = this.rows[i]!, node = this.nodes[i]!;
    node.classList.add('on');
    node.classList.remove('pronta');
    if (this.echo) { this.echo.textContent = row.name; again(this.echo, 'cartaz'); this.echo.style.animation = 'none'; void this.echo.offsetWidth; this.echo.style.animation = ''; }
    if (this.about) this.about.innerHTML = `<span class="cartaz">${row.name}</span><p>${row.about}</p>`;
    this.host.look(this.now!, i);
  }

  private step(s: Step): void {
    if (!this.now) return;
    const row = this.rows[this.at]!, n = this.rows.length, across = this.now === 'capitulos', move = (d: number) => this.select((this.at + d + n) % n);
    if (s === 'cima' || s === 'baixo') { if (!across) move(s === 'cima' ? -1 : 1); }
    else if (s === 'esquerda' || s === 'direita') { const d = s === 'esquerda' ? -1 : 1; if (across) move(d); else row.turn?.(d); }
    else if (s === 'sim') row.go?.();
    else if (s === 'volta' || (s === 'pausa' && this.now === 'pausa')) this.back();
  }
}
