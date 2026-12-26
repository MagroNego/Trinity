/** Os menus: título, capítulos, opções, controles, pausa e fim. Cada tela é uma lista de linhas; teclado, mouse e controle andam nela do mesmo jeito. */
import { ARTS } from '../arts';
import { FOLK, type NeighborId } from '../folk';
import { type Graphics, PROFILES, type Quality } from '../graphics';
import type { Journey } from '../journey';
import { REALMS, type RealmId } from '../realms';
import { SPELLS } from '../rules';
import { FLOORS } from '../tower';
import { mix, MOONLIGHT, NIGHT, PALE, smooth } from './cells';
import { el } from './dom';
import { rank, type Tally } from './hud';
import type { Input, Step } from './input';
import { type Arch, blade, dusk, letters, LOOKS, moon, star, thread, wall } from './paint';
import { type Action, DEFAULT_KEYS, keyMark, keyName, PAD, rebind, save, type Settings, ZOOM } from './settings';
import type { Skin } from './skin';
import { itemOf, type ItemId } from '../journey';
import { bodyRows, churchRows, coins, type Desk, giftText, KIND_NAMES, type Row, sellRows, shopRows, sparks, sums, towerRows } from './trade';

export type ScreenName = 'titulo' | 'capitulos' | 'opcoes' | 'controles' | 'pausa' | 'combos' | 'derrota' | 'vitoria' | 'loja' | 'vender' | 'equipamento' | 'igreja' | 'torre';
/** O que o menu pede ao jogo. */
export interface MenuHost {
  start(id: RealmId): void;
  resume(): void;
  retry(): void;
  /** Larga a partida e volta à tela de título. */
  leave(): void;
  /** As opções mudaram: imagem, câmera ou som. */
  apply(): void;
  /** Mostra um item grande, girando, no meio de `x`, `y`, de 0 a 1 na tela; `null` o guarda. */
  show(item: ItemId | null, x: number, y: number): void;
  /** Um som da interface. */
  sound(name: 'passaItem' | 'confirma' | 'volta1' | 'nega' | 'compra' | 'nivel'): void;
  /** Qual tela está aberta; nos capítulos, qual carta. Serve para enquadrar o que aparece atrás. */
  look(screen: ScreenName, at: number): void;
  tally(): Tally;
  /** Está num lugar de descanso: não há luta para refazer. */
  resting(): boolean;
  /** O que se lê quando ele vence. */
  ending(): string;
  /** O lugar e a altura da luta, numa linha só. */
  where(): string;
  /** O que o herói juntou, e o aviso de que mudou: guardar e recalcular é com o jogo. */
  journey: Journey;
  changed(): void;
  /** O que está em foco atrás do menu, de 0 a 1 na tela: o herói, ou quem fala com ele. */
  hero(): readonly [x: number, y: number];
  /** Onde cada lugar do equipamento fica no corpo dele, de 0 a 1 na tela, na ordem de `BODY`. */
  body(): readonly (readonly [x: number, y: number])[];
}

const LIST_X = [0, 2.6, 0.9, 3.4, 1.6, 0.4];
/** Distância entre as linhas de uma lista de `n`, em `rem`. */
const pitch = (n: number) => (n > 5 ? 4.9 : 5.7), HUNG_PITCH = 4.1;
/** Telas em tabela; as da praça mostram também a bolsa e as contas do herói. */
const TRADE: ReadonlySet<ScreenName> = new Set(['loja', 'vender', 'equipamento', 'igreja', 'torre'] as const), TABLES: ReadonlySet<ScreenName> = new Set(['opcoes', 'controles', 'combos', ...TRADE] as const);
/** As que têm vitrine: o item da vez aparece grande entre a lista e quem está à direita. Onde fica o meio dele, em `rem`. */
const SHOWN: ReadonlySet<ScreenName> = new Set(['equipamento', 'loja'] as const), CASE = { x: 61, y: 22.4 } as const;
/** As que se abrem por cima do jogo parado, e fecham de volta para ele. */
const OVER: ReadonlySet<ScreenName> = new Set(['pausa', 'equipamento', 'loja', 'igreja', 'torre'] as const);
const QUALITIES: readonly Quality[] = ['leve', 'equilibrado', 'cinema'];
const LETTERS: readonly (readonly [name: string, scale: number, fine: boolean])[] = [['finas', 1, true], ['pequenas', 1, false], ['médias', 0.75, false], ['grandes', 0.6, false]];
const ACTIONS: readonly (readonly [Action, string, string])[] = [
  ['cima', 'Andar para cima', 'Alavanca esquerda'], ['baixo', 'Andar para baixo', 'Alavanca esquerda'], ['esquerda', 'Andar para a esquerda', 'Alavanca esquerda'], ['direita', 'Andar para a direita', 'Alavanca esquerda'],
  ...([['ataque', 'Ataque normal'], ['pesado', 'Ataque carregado'], ['investida', 'Investida'], ['aparar', 'Aparar'], ['crescente', 'Crescente'], ['constelacao', 'Constelação'], ['eclipse', 'Eclipse'], ['encanto', 'Lâmina acesa'], ['lua', 'Lua cheia']] as const).map(([a, name]) => [a, name, PAD[a][1]] as const),
  ['coletar', 'Colher com a lanterna', PAD.coletar[1]], ['equipamento', 'Equipamento', PAD.equipamento[1]], ['mapa', 'Mapa', PAD.mapa[1]], ['falar', 'Falar', PAD.falar[1]], ['camera', 'Câmera: segure e gire a roda do mouse', PAD.camera[1]], ['pausa', 'Pausa', 'Menu'],
];
const PRESS = { L: 'ataque', H: 'ataque', P: 'pesado', S: 'pesado', I: 'investida', A: 'aparar', Q: 'crescente', E: 'constelacao', F: 'eclipse', C: 'encanto', R: 'lua' } as const satisfies Record<string, Action>;
/** O que não é botão: para onde se anda, e dois de uma vez. */
const WAYS = { '^': 'para a frente', v: 'para trás', '+': 'com' } as const;
/** O que cada ordem de toques faz: as magias vão pela letra da tecla de fábrica; `L` é o golpe normal, `H` ele segurado, `P` o pesado, `S` ele segurado, `I` a investida, `A` aparar; `^` e `v` são andar para a mira e para longe dela, e `+`, junto. */
const COMBOS: readonly (readonly [keys: string, name: string, about: string])[] = [
  ['LLLLL', 'Ceifa', 'Corte, giro, revés, rasteira e salto. Magia e investida no meio não quebram a sequência.'],
  ['S', 'Ataque carregado', 'Segure e solte. Cheio, fere o dobro e racha o chão. Vale também para o moinho e o cometa.'],
  ['^P', 'Arrebentação', `Andando para o inimigo: uma crescente em pé, maior que você, que corre à frente. Segurada, vai mais longe e fere o dobro. Estoura a marca. Gasta ${ARTS.arrebenta.cost} de lua.`],
  ['vH', 'Redemoinho', `Andando para longe dele: gira e arrasta em volta quem estiver perto, enquanto você segurar. Solto, estoura. Gasta ${ARTS.redemoinho.cost} de lua.`],
  ['vP', 'Eco', `Andando para longe dele: você some para trás, e o vulto que ficou corta sozinho e marca. Gasta ${ARTS.eco.cost} de lua.`],
  ['L+P', 'Fio da Noite', `Os dois juntos: um instante parado, e cinco cortes em tudo o que está à frente. Gasta ${ARTS.noite.cost} de lua.`],
  ['vP^P', 'Eco e arrebentação', 'O vulto marca, e a crescente estoura todas as marcas da linha. Os comandos se emendam um no outro, na magia e na sequência.'],
  ['LP', 'Moinho', 'Duas voltas inteiras: pega todos em volta, duas vezes.'],
  ['LLP', 'Cometa', 'Cai do alto e racha o chão; a fenda corre em linha reta.'],
  ['P', 'Ceifa que sobe', 'Joga para cima quem não é pesado. Quem abriu a guarda sobe também, seja quem for.'],
  ['PLLP', 'Colheita no ar', 'Joga para cima, segura lá com cortes leves, e um pesado crava no chão e fere em volta.'],
  ['LLLP', 'Ceifa no meio', 'Três cortes e o inimigo sobe: a sequência continua no ar.'],
  ['LPP', 'Moinho e cometa', 'As duas voltas e, sem pousar, a queda. É o que mais fere de perto.'],
  ['AL', 'Contra-ataque', 'Apare na hora em que o inimigo acende e golpeie: um salto até ele e o corte mais forte da foice.'],
  ['IL', 'Rasgo', 'O golpe no meio da investida corta todos no caminho.'],
  ['IP', 'Arremesso', 'O pesado logo depois da investida: a foice vai, volta, e fere nas duas.'],
  ['QLLLLL', 'Estouro lunar', 'A crescente e a constelação marcam. O salto, o cometa, o contra-ataque ou o golpe cheio estouram a marca, ferem em volta e adiantam as magias.'],
  ['QE', 'Conjunção', 'A constelação em quem a crescente já marcou fere mais e salta para o inimigo ao lado.'],
  ['FQ', 'Maré', 'A crescente que entra no eclipse volta, no estouro, em várias, para todos os lados. Cabem três.'],
  ['FIP', 'Serra', 'A foice arremessada por dentro do eclipse deixa um corte girando nele: morde três vezes mais.'],
  ['FR', 'Eclipse total', 'A lua cheia chamada perto de um eclipse cai no meio dele, mais depressa, maior e mais forte.'],
  ['CLLLLL', 'Ceifa acesa', 'Com a lâmina acesa, cada finalização solta uma crescente de graça.'],
];
const ABOUT: Partial<Record<Action, string>> = {
  ataque: 'Cinco golpes em sequência, cada um com a sua janela curta. No meio da investida, vira um corte que pega todos no caminho. Andando para longe do inimigo, é o Redemoinho.',
  pesado: 'Segure: a lanterna enche a lâmina, e ao soltar o golpe fere até o dobro e racha o chão. Num toque curto, sai na hora e vira combo. Andando para o inimigo é a Arrebentação; para longe, o Eco; junto com o normal, o Fio da Noite.',
  investida: 'Três seguidas, depois recarrega. Sair na hora exata de um golpe deixa o mundo lento, devolve a investida e enche a lua.',
  aparar: 'Quem vai bater acende um instante antes: aparar ali desvia o golpe, abre a guarda dele e enche a lua. Vale para os golpes da valquíria, menos o salto. Errar deixa você parado.',
  crescente: `Uma lua fina que atravessa todos na linha. Marca quem fere. Gasta ${SPELLS.crescente.cost} de lua.`, constelacao: `Marca até seis inimigos e estoura todos juntos. Gasta ${SPELLS.constelacao.cost} de lua.`,
  eclipse: `Um sol negro que puxa todos para o meio e estoura. Gasta ${SPELLS.eclipse.cost} de lua.`, encanto: `A lanterna acende a foice por sete segundos: fere mais, alcança mais, a crescente sai em leque, e cada finalização solta uma. Gasta ${SPELLS.encanto.cost} de lua.`, lua: 'Derruba a lua inteira onde a luta está. Precisa da barra cheia.',
  coletar: 'O que os caídos deixam fica no chão, com o nome em cima. Perto deles, a lanterna puxa tudo de uma vez.',
  camera: 'Com ela apertada, a roda do mouse aproxima e afasta. A distância fica guardada; em Opções também dá para mexer.',
  falar: 'Conversa, entra por uma porta, senta para descansar, colhe um dom. O que dá para fazer aparece embaixo.',
  mapa: 'Tudo o que se conhece da terra. Escolha um lugar e a tela passa a apontar para ele.',
};
const REM = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
/** Um valor de 0 a 1 em letras, como as barras da cena. */
const gauge = (v: number) => { const n = Math.round(v * 20); return `<span class="cheia">${'8'.repeat(n)}</span><span class="vazia">${'.'.repeat(20 - n)}</span><em>${Math.round(v * 100)}%</em>`; };
/** Onde a lua fica em cada tipo de tela, em `rem`: centro e raio. */
const DISC = { lista: [-2, 64], tabela: [-4, 80] } as const;
/** Largura dos arcos, em fração da tela. */
const CLOSED = 0.056, OPENED = 0.15, GAP = 0.036;
/** Onde o arco aberto fica quando a carta `at` é a escolhida: o herói é posto no meio dele. */
export const archCenter = (at: number, n = REALMS.length): number => (1 - 2 * (CLOSED * (n - 1) + OPENED) - GAP * (n - 1)) / 2 + at * (2 * CLOSED + GAP) + OPENED;

export class Menu {
  private readonly stack: ScreenName[] = [];
  private rows: Row[] = [];
  private nodes: HTMLElement[] = [];
  private at = 0;
  private screen: HTMLElement | null = null;
  private about: HTMLElement | null = null;
  private card: HTMLElement | null = null;
  private born = 0;
  private chosen = 0;
  /** A lua e a parede entram, saem e mudam de tamanho sem recomeçar a cada tela. */
  private readonly disc = { x: DISC.lista[0] as number, r: DISC.lista[1] as number, k: 0 };
  private wallK = 0;
  /** A noite da pausa: quanto já entrou, e quanto se abre em volta do herói. */
  private readonly night = { k: 0, open: 1 };
  private readonly opened = REALMS.map(() => 0);
  private live = false;
  private pad = false;
  private readonly remembered = new Map<ScreenName, number>();
  /** Com quem ele fala, e quantas vezes já falou com cada um. */
  private who: NeighborId = 'mirela';
  private readonly visits = new Map<NeighborId, number>();

  constructor(private readonly root: HTMLElement, private readonly settings: Settings, private readonly input: Input, private readonly host: MenuHost) {
    input.onStep = (s) => this.step(s);
  }

  /** Aberto por cima da luta: não há lua nenhuma, só a noite. */
  private get hung(): boolean { return OVER.has(this.stack[0]!); }
  get now(): ScreenName | null { return this.stack.at(-1) ?? null; }
  open(name: ScreenName): void { this.stack.length = 0; this.remembered.clear(); this.push(name); }
  /** Abre a conversa com alguém da praça: a loja, a igreja ou a escada da torre. */
  talk(id: NeighborId): void { this.who = id; this.visits.set(id, (this.visits.get(id) ?? -1) + 1); this.open(FOLK[id].sells ? 'loja' : id === 'celeste' ? 'igreja' : 'torre'); }
  close(): void { this.stack.length = 0; this.leaveScreen(); this.rows = []; this.nodes = []; }
  setPad(on: boolean): void { this.pad = on; const tip = this.screen?.querySelector<HTMLElement>('.dica'); if (tip) tip.innerHTML = this.tips(); }
  /** O lugar da carta aberta terminou de ser montado: a janela pode abrir. */
  ready(): void { this.live = true; }

  /** A parte em células de cada tela. */
  paint(skin: Skin, now: number, dt: number): void {
    const { veil, fine, u, height, time } = skin, { disc, now: name } = this, look = name === 'derrota' ? LOOKS.queda : skin.look, cards = name === 'capitulos', table = !!name && TABLES.has(name), near = 1 - Math.exp(-9 * dt);
    const [x, r] = table ? DISC.tabela : DISC.lista, t = (now - this.born) / 1000, s = (now - this.chosen) / 1000;
    disc.k += ((name && !cards && !this.hung ? 1 : 0) - disc.k) * near;
    this.wallK += ((cards ? 1 : 0) - this.wallK) * (1 - Math.exp(-12 * dt));
    if (disc.k < 0.05) Object.assign(disc, { x, r }); else { disc.x += (x - disc.x) * near; disc.r += (r - disc.r) * near; }
    if (disc.k > 0.02) moon(veil, look, disc.x * u, height / 2, disc.r * u, smooth(0, 1, disc.k), time);
    if (this.wallK > 0.02) this.paintWall(skin, near);
    this.paintNight(skin, name === 'pausa' || (!!name && TRADE.has(name)), dt);
    if (!name || !this.screen) return;
    if (cards) return;
    const node = this.nodes[this.at];
    if (table) {
      if (name === 'equipamento') {
        // Do corpo dele a cada lugar da lista vai um fio de estrelas; o da vez acende.
        const spots = this.host.body(), { width } = skin;
        this.nodes.slice(0, spots.length).forEach((n, i) => {
          const b = skin.box(n), on = i === this.at, [x, y] = spots[i]!, to = [x * width, y * height] as const, empty = n.classList.contains('apagada');
          // Sai do item, que está na vitrine; de um lugar vazio, sai da própria linha.
          if (on) thread(fine, empty || n.querySelector('.usa') === null ? [b.x + b.width + 1.4 * u, b.y + b.height / 2] : [(CASE.x + 12) * u, CASE.y * u], to, mix(NIGHT, look.accent, 0.9), s / 0.22);
          star(fine, ...to, on ? 1.2 : empty ? 0.4 : 0.7, on ? PALE : look.accent, time + i);
        });
      }
      if (node) { const b = skin.box(node), y = b.y + b.height / 2; star(fine, b.x - 1.9 * u, y, 1.1, look.accent, time); blade(fine, b.x - 0.4 * u, b.y + b.height - 0.12 * u, b.width * 0.94, 0.2 * u, s / 0.16, PALE, look.accent, time); }
      return;
    }
    if (name === 'pausa') {
      if (node) { const b = skin.box(node.querySelector('b')!); blade(fine, b.x - 0.6 * u, b.y + b.height - 0.1 * u, b.width + 4 * u, 0.3 * u, (s - 0.02) / 0.15, PALE, MOONLIGHT, time); }
      return;
    }
    if (name === 'titulo') letters(fine, skin.text('Trinity', 19), 5.6 * u, 2.4 * u, t, PALE, look.accent, Math.max(0, t - 0.85));
    else letters(fine, skin.text(name === 'vitoria' ? this.host.ending() : 'Você caiu', name === 'vitoria' ? 10.2 : 12.4), 6 * u, 6 * u, t, PALE, name === 'vitoria' ? MOONLIGHT : look.accent);
    // A constelação liga uma escolha à outra; a estrela da vez acende, e a lâmina passa por baixo do nome.
    const box = this.screen.querySelector('.lista')!.getBoundingClientRect(), ratio = devicePixelRatio || 1, at = (i: number) => [(box.x * ratio) + (LIST_X[i % LIST_X.length]! - 1.6) * u, (box.y * ratio) + (i * PITCH + 2.6) * u] as const, n = this.rows.length, PITCH = pitch(n);
    const nodes = [[1.2 * u, box.y * ratio - 5 * u] as const, ...this.rows.map((_, i) => at(i)), [2.4 * u, box.y * ratio + (n * PITCH + 4) * u] as const];
    for (let i = 1; i < nodes.length; i++) thread(fine, nodes[i - 1]!, nodes[i]!, mix(NIGHT, look.accent, 0.75), t * 5 - i * 0.7);
    for (let i = 0; i < n; i++) if (t > 0.12 + i * 0.09) star(fine, ...at(i), i === this.at ? 1.15 : 0.5, look.accent, time);
    if (node) { const b = skin.box(node.querySelector('b')!); blade(fine, b.x - 0.6 * u, b.y + b.height + 0.25 * u, b.width + 7 * u, 1.05 * u, (s - 0.03) / 0.15, PALE, look.accent, time); }
  }
  /** Por trás da pausa: a noite fecha a cena e deixa uma clareira em volta do herói. Nas telas de dentro, ela aperta. */
  /** Numa conversa só o lado da lista escurece: quem fala com ele continua na luz da praça. */
  private beside = false;
  private paintNight({ veil, u, width, height }: Skin, here: boolean, dt: number): void {
    const { night } = this, [x, y] = this.host.hero();
    if (this.hung) this.beside = this.stack[0] !== 'pausa' || this.now === 'equipamento';
    night.k += ((this.hung ? 1 : 0) - night.k) * (1 - Math.exp(-(this.hung ? 11 : 16) * dt));
    if (night.k < 0.02) { night.k = 0; return; }
    night.open += ((here ? 1 : 0.35) - night.open) * (1 - Math.exp(-9 * dt));
    dusk(veil, x * width, y * height, 21 * u, night.open, night.k, this.beside, this.card?.classList.contains('on') ? [CASE.x * u, CASE.y * u, 15 * u] : null);
  }
  private paintWall(skin: Skin, near: number): void {
    const { width, height, u } = skin, floor = height - 14 * u, arches: Arch[] = [], cards = this.now === 'capitulos';
    REALMS.forEach((_, i) => { this.opened[i]! += ((cards && i === this.at ? 1 : 0) - this.opened[i]!) * near; });
    const halves = this.opened.map((o) => (CLOSED + (OPENED - CLOSED) * o) * width);
    let x = (width - halves.reduce((a, h) => a + 2 * h, 0) - GAP * width * (REALMS.length - 1)) / 2;
    REALMS.forEach((r, i) => {
      const half = halves[i]!, o = this.opened[i]!, apex = (17.5 - 5.5 * o) * u, node = cards ? this.nodes[i] : null;
      // A janela só abre quando o lugar dela já está montado atrás.
      arches.push({ x: x + half, half, spring: apex + 1.414 * half, look: LOOKS[r.id], open: i === this.at && this.live ? smooth(0.5, 1, o) : 0 });
      if (node) { const k = devicePixelRatio || 1; node.style.left = `${x / k}px`; node.style.width = `${(2 * half) / k}px`; node.style.setProperty('--topo', `${(apex - 4 * u) / k}px`); node.style.setProperty('--chao', `${floor / k}px`); }
      x += 2 * half + GAP * width;
    });
    wall(skin.veil, arches, floor, this.wallK, skin.time);
  }

  private push(name: ScreenName): void { if (this.now) this.remembered.set(this.now, this.at); this.stack.push(name); this.draw(); }
  private back(): void {
    if (this.stack.length < 2) return this.hung ? this.host.resume() : undefined;
    this.stack.pop();
    this.draw();
  }
  private leaveScreen(): void {
    this.card = null;
    this.host.show(null, 0, 0); const old = this.screen; this.screen = this.about = null; if (old) { old.classList.add('sai'); setTimeout(() => old.remove(), 170); } }

  // -------------------------------------------------------------------------------------------------------- as linhas
  private list(name: ScreenName): Row[] {
    const { host, settings } = this, reached = REALMS.find((r) => r.id === settings.reached), desk: Desk = { journey: host.journey, done: () => { host.changed(); this.mark('feito'); this.refresh(); }, deny: () => this.mark('nega') }, haven = (about: string): Row => ({ name: 'Refúgio', about, go: () => host.start('refugio') }), options: Row[] = [{ name: 'Opções', about: 'imagem, efeitos e tamanho das letras', go: () => this.push('opcoes') }, { name: 'Controles', about: 'teclado, mouse e controle', go: () => this.push('controles') }];
    switch (name) {
      case 'titulo': return [
        ...(reached && reached !== REALMS[0] ? [{ name: 'Continuar', about: `capítulo ${reached.numeral}, ${reached.name}`, go: () => host.start(reached.id) }] : []),
        { name: 'Nova jornada', about: 'do bosque até a lua', go: () => host.start('bosque') },
        haven('as lojas, a igreja e a Torre de Babel'), { name: 'Capítulos', about: 'quatro lugares, quatro céus', go: () => this.push('capitulos') }, ...options];
      case 'pausa': return [{ name: 'Voltar', about: host.resting() ? 'de volta à praça' : 'a luta continua de onde parou', go: () => host.resume() }, { name: 'Combos', about: 'as sequências da foice', go: () => this.push('combos') }, { name: 'Equipamento', about: 'amuletos, anéis, armadura e encaixes', go: () => this.push('equipamento') }, ...(host.resting() ? [] : [{ name: 'Refazer', about: 'volta à entrada da arena, com vida cheia', go: () => host.retry() }, haven('larga esta luta e volta à praça; o que você juntou vai junto')]), ...options, { name: 'Sair', about: 'volta ao título; o capítulo fica guardado', go: () => host.leave() }];
      case 'derrota': return [{ name: 'Levantar', about: 'volta à entrada da arena, na mesma onda', go: () => host.retry() }, haven('gastar o que juntou e voltar mais forte'), { name: 'Sair', about: 'volta ao título; o capítulo fica guardado', go: () => host.leave() }];
      case 'vitoria': return [haven(this.host.journey.crowned ? 'gastar o que ganhou; todos os andares continuam abertos' : 'gastar o que ganhou; a escada da torre espera'), { name: 'Enfrentar de novo', about: 'o mesmo inimigo, outra vez', go: () => host.retry() }, { name: 'Capítulos', about: 'escolher outro lugar', go: () => this.push('capitulos') }, { name: 'Sair', about: 'volta ao título', go: () => host.leave() }];
      case 'capitulos': return REALMS.map((r) => ({ name: r.name, about: r.line, go: () => host.start(r.id) }));
      case 'combos': return COMBOS.map(([keys, name, about]) => ({ name, about, value: () => [...keys].map((k) => { if (k in WAYS) return `<em class="segura">${WAYS[k as keyof typeof WAYS]}</em>`; const a = PRESS[k as keyof typeof PRESS]; return `${k === 'S' || k === 'H' ? '<em class="segura">segurar</em>' : ''}<span class="golpe${a === 'pesado' ? ' forte' : ''}">${this.pad ? ACTIONS.find(([id]) => id === a)![2] : keyMark(settings.keys[a])}</span>`; }).join('') }));
      case 'loja': return shopRows(desk, this.who, () => this.push('vender'));
      case 'vender': return sellRows(desk);
      case 'equipamento': return bodyRows(desk);
      case 'igreja': return churchRows(desk);
      case 'torre': return towerRows(desk, (n) => host.start(FLOORS[n - 1]!.id));
      case 'opcoes': return this.options();
      case 'controles': return [
        ...ACTIONS.flatMap(([a, label, pad]): Row[] => [...(a === 'ataque' ? [{ name: 'Mirar', about: 'Golpes, carga e magias vão para onde o cursor aponta. Quem ataca pelo teclado mira para onde anda.\nNo controle: Alavanca direita.', value: () => '<span class="tecla">Mouse</span>' }] : []), ({ name: label, about: `${ABOUT[a] ?? ''}${ABOUT[a] ? '\n' : ''}No controle: ${pad}.`, value: () => settings.keys[a].map((k) => `<span class="tecla">${keyName(k)}</span>`).join(''), go: () => { void this.listen(a); } })]),
        { name: 'Restaurar o padrão', about: 'Volta todas as teclas ao que eram.', value: () => '', go: () => { for (const [a] of ACTIONS) settings.keys[a] = [...DEFAULT_KEYS[a]]; save(settings); this.refresh(); } }];
    }
  }

  private options(): Row[] {
    const { settings, host } = this, done = () => { save(settings); host.apply(); this.refresh(); }, mine = () => { settings.quality = 'sua'; done(); };
    const arrows = (text: string) => `<i>&lt; </i>${text}<i> &gt;</i>`;
    const slide = (name: string, key: 'glow' | 'reflections' | 'focus' | 'motion' | 'shafts' | 'mix' | 'shake', about: string): Row => ({
      name, about, value: () => { const v = Math.min(1, settings.graphics[key]); return gauge(v); },
      turn: (d) => { const v = Math.round(Math.min(1, Math.max(0, settings.graphics[key] + d * 0.1)) * 10) / 10; if (v !== settings.graphics[key]) { settings.graphics[key] = v; mine(); } },
    });
    const flip = (name: string, about: string, get: () => boolean, set: (on: boolean) => void): Row => { const turn = () => set(!get()); return { name, about, value: () => arrows(get() ? 'sim' : 'não'), turn, go: turn }; };
    const quality = (d: 1 | -1) => {
      const i = settings.quality === 'sua' ? (d > 0 ? -1 : QUALITIES.length) : QUALITIES.indexOf(settings.quality), q = QUALITIES[(i + d + QUALITIES.length) % QUALITIES.length]!;
      settings.quality = q; settings.graphics = { ...(PROFILES[q] as Graphics) }; done();
    };
    const letter = () => Math.max(0, LETTERS.findIndex(([, scale, fine]) => scale === settings.graphics.scale && fine === settings.graphics.fine)), size = (d: 1 | -1) => { const [, scale, fine] = LETTERS[(letter() + d + LETTERS.length) % LETTERS.length]!; Object.assign(settings.graphics, { scale, fine }); mine(); };
    const loud = (name: string, key: 'efeitos' | 'musica' | 'ambiente', about: string): Row => ({
      name, about, value: () => gauge(settings.sound[key]),
      turn: (d) => { const v = Math.round(Math.min(1, Math.max(0, settings.sound[key] + d * 0.1)) * 10) / 10; if (v !== settings.sound[key]) { settings.sound[key] = v; done(); } },
    });
    return [
      loud('Efeitos', 'efeitos', 'Golpes, magias, passos e tudo o que acontece na luta.'), loud('Música', 'musica', 'Cada lugar tem a sua, e ela aperta quando a luta começa.'), loud('Ambiente', 'ambiente', 'A chuva, o vento, a água e o fogo de cada lugar.'),
      { name: 'Qualidade', about: 'Leve tira os efeitos de lente e de luz. Cinema liga todos.\nMexer em qualquer linha abaixo faz a sua própria.', value: () => arrows(settings.quality), turn: quality, go: () => quality(1) },
      { name: 'Tamanho das letras', about: 'Letras maiores desenham menos caracteres por quadro: a imagem fica mais simples, e o jogo, mais leve.', value: () => arrows(LETTERS[letter()]![0]), turn: size, go: () => size(1) },
      slide('Letras misturadas', 'mix', 'Ao longe, quatro células viram uma letra só, maior. Perto do herói a grade continua fina.'),
      slide('Brilho', 'glow', 'A luz que magia, fogo e gelo derramam nas células em volta.'),
      slide('Reflexos', 'reflections', 'Poças, gelo e pedra polida devolvem a cena, célula por célula.'),
      slide('Foco raso', 'focus', 'O que está longe do herói perde a letra e vira só tom.'),
      slide('Rastro de movimento', 'motion', 'O que corre deixa a cor escorrer para trás.'),
      slide('Feixes de luz', 'shafts', 'A luz do céu e das tochas desenhada na névoa.'),
      slide('Tremor da câmera', 'shake', 'O quanto a tela sente uma pancada.'),
      { name: 'Corpo do herói', about: 'Alto e fino, ou o mais baixo e encorpado de antes. Trocar recarrega o jogo.', value: () => arrows(settings.figure === 'esbelto' ? 'alto e fino' : 'encorpado'), turn: () => { settings.figure = settings.figure === 'esbelto' ? 'atual' : 'esbelto'; save(settings); location.reload(); }, go: () => { settings.figure = settings.figure === 'esbelto' ? 'atual' : 'esbelto'; save(settings); location.reload(); } },
      { name: 'Distância da câmera', about: 'Mais perto se vê o personagem; mais longe, a luta inteira. No jogo, segure a tecla da câmera e gire a roda do mouse.', value: () => arrows(`${Math.round(settings.zoom * 100)}%`), turn: (d) => { settings.zoom = Math.min(ZOOM.near, Math.max(ZOOM.far, Math.round((settings.zoom + d * 0.05) * 20) / 20)); done(); }, go: () => { settings.zoom = 1; done(); } },
      flip('Sombras', 'Sombra só em tom, sem letra.', () => settings.graphics.shadows, (on) => { settings.graphics.shadows = on; mine(); }),
      flip('Tempo de quadro', 'Mostra no canto quanto cada quadro leva: metade, 95% e 99% deles.', () => settings.stats, (on) => { settings.stats = on; done(); }),
      flip('Letra miúda', 'Mata, piso e parede de pedra em letras pequenas: aparece a forma deles, e a placa trabalha mais. Trocar recarrega o jogo.', () => settings.graphics.dense, (on) => { settings.graphics.dense = on; mine(); location.reload(); }),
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
    const key = (k: string, what: string) => `<kbd>${k}</kbd>${what}`, turns = this.now === 'opcoes' || this.now === 'igreja' || this.now === 'equipamento', reads = this.now === 'combos', ok = this.pad ? 'A' : 'Enter', no = this.pad ? 'B' : 'Esc';
    return [key(this.now === 'capitulos' ? '← →' : '↑ ↓', 'escolhe'), ...(turns ? [key('← →', 'ajusta')] : reads ? [] : [key(ok, this.now === 'controles' ? 'troca a tecla' : 'confirma')]), ...(this.stack.length > 1 || this.hung ? [`<button class="volta">${key(no, 'volta')}</button>`] : [])].join('     ');
  }

  private draw(): void {
    this.leaveScreen();
    const name = this.now!, s = el('div', `tela ${name}`);
    this.rows = this.list(name);
    this.at = Math.min(this.remembered.get(name) ?? (name === 'torre' ? FLOORS.length - this.host.journey.floor : 0), this.rows.length - 1);
    this.screen = s;
    this.born = performance.now();
    const head = { opcoes: 'Opções', controles: 'Controles', combos: 'Combos', pausa: 'Pausa', capitulos: 'Capítulos', vender: 'Vender', equipamento: 'Equipamento', loja: FOLK[this.who].name, igreja: FOLK.celeste.name, torre: 'Torre de Babel' }[name as string];
    if (head) s.append(el('h1', 'gotica', head));
    if (name === 'pausa') s.append(el('p', 'onde', this.host.where()));
    if (TRADE.has(name)) { s.classList.add('troca'); if (this.stack.length === 1 && name !== 'equipamento') { const { trade, says } = FOLK[this.who]; s.append(el('p', 'onde', `${trade}<q>${says[this.visits.get(this.who)! % says.length]}</q>`)); } s.append(el('div', 'bolsa'), el('div', 'soma')); }
    if (name === 'capitulos') this.drawCards(s);
    else {
      if (TABLES.has(name)) this.drawTable(s); else this.drawList(s, name);
      if (SHOWN.has(name)) { s.classList.add('vitrine'); s.append((this.card = el('div', 'ficha'))); }
      s.append((this.about = el('p', 'sobre')));
    }
    const tips = el('div', 'dica', this.tips());
    tips.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.volta')) this.back(); });
    s.append(tips);
    this.root.append(s);
    this.refresh();
    this.nodes.forEach((n, i) => {
      n.addEventListener('pointermove', () => this.select(i));
      n.addEventListener('click', (e) => { this.select(i); const r = this.rows[i]!; if (r.turn && (e.target as HTMLElement).closest('.valor')) { const b = n.querySelector('.valor')!.getBoundingClientRect(); r.turn(e.clientX > b.left + b.width / 2 ? 1 : -1); } else r.go?.(); });
    });
    const at = this.at;
    this.at = -1;
    this.select(at);
  }

  private drawList(s: HTMLElement, name: ScreenName): void {
    const box = el('nav', 'lista');
    this.nodes = this.rows.map((r, i) => { const b = el('button', 'item', `<b class="gotica">${r.name}</b>`); b.style.cssText = `--i:${i};left:${name === 'pausa' ? 0 : LIST_X[i % LIST_X.length]}rem;top:${i * (name === 'pausa' ? HUNG_PITCH : pitch(this.rows.length))}rem`; return b; });
    box.append(...this.nodes);
    if (name === 'titulo') s.append(el('p', 'lema', 'a foice, a lua e o inverno'));
    else if (name !== 'pausa') s.classList.add('fim');
    if (name === 'vitoria') {
      const t = this.host.tally(), time = `${Math.floor(t.time / 60)}:${String(Math.floor(t.time % 60)).padStart(2, '0')}`;
      s.append(el('div', 'placar', `<span class="gotica nota">${rank(t)}</span>${[['tempo', time], ['sequência', t.best], ['esquivas', t.evades], ['aparos', t.parries], ['dano', Math.round(t.hurt)], ['quedas', t.falls]].map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}`));
    }
    s.append(box);
  }
  private drawTable(s: HTMLElement): void {
    const box = el('nav', 'tabela');
    this.nodes = this.rows.map((r, i) => { const b = el('button', 'linha', `<span class="gotica">${r.name}</span>${r.mid ? '<span class="meio"></span>' : ''}<span class="valor"></span>`); b.style.setProperty('--i', String(i)); return b; });
    box.append(...this.nodes);
    s.append(box);
  }
  private drawCards(s: HTMLElement): void {
    this.nodes = REALMS.map((r) => { const b = el('button', 'carta', `<span class="gotica numeral">${r.numeral}</span><span class="gotica nome">${r.name}</span><span class="frase">${r.line}</span>`); b.style.setProperty('--lugar', `rgb(${LOOKS[r.id].accent.map((v) => Math.round(v * 255)).join(' ')})`); return b; });
    s.append(...this.nodes);
  }

  private refresh(): void {
    const write = (e: Element | null | undefined, html: string | undefined) => { if (e && html !== undefined && e.innerHTML !== html) e.innerHTML = html; }, { journey: j } = this.host;
    this.rows.forEach((r, i) => { const n = this.nodes[i]; write(n?.querySelector('.valor'), r.value?.()); write(n?.querySelector('.meio'), r.mid?.()); n?.classList.toggle('apagada', !!r.off?.()); });
    write(this.screen?.querySelector('.bolsa'), coins(j.coins) + sparks(j.sparks));
    write(this.screen?.querySelector('.soma'), sums(j));
    this.tell();
  }
  /** O que a linha escolhida é. */
  private tell(): void {
    const row = this.rows[this.at];
    if (!this.about || !row) return;
    const text = typeof row.about === 'string' ? row.about : row.about(), shown = SHOWN.has(this.now!) && row.item ? row.item() : undefined;
    this.about.textContent = shown === undefined ? text : '';
    this.host.show(shown ?? null, (CASE.x * REM()) / innerWidth, (CASE.y * REM()) / innerHeight);
    if (!this.card) return;
    this.card.classList.toggle('on', shown !== undefined);
    if (shown === undefined) return;
    // A primeira linha é a história do item; a segunda, o que fazer com ele.
    const [tale, ...rest] = text.split('\n'), it = shown ? itemOf(shown) : null;
    const html = `<span class="tipo">${it ? KIND_NAMES[it.kind] : row.name}</span><span class="gotica nome">${it?.name ?? 'Vazio'}</span>${it ? `<span class="efeito">${giftText(it)}</span>` : ''}<span class="conto">${tale}</span><span class="resto">${rest.join('\n')}</span>${row.others ? `<span class="outros">${row.others()}</span>` : ''}`;
    if (this.card.innerHTML !== html) { this.card.innerHTML = html; }
  }
  /** Um clarão na linha escolhida, ou um tranco quando não dá. */
  private mark(how: 'feito' | 'nega'): void { this.host.sound(how === 'nega' ? 'nega' : this.now === 'igreja' ? 'nivel' : this.now === 'loja' || this.now === 'vender' ? 'compra' : 'confirma'); const n = this.nodes[this.at]; if (!n) return; n.classList.remove('feito', 'nega'); void n.offsetWidth; n.classList.add(how); }

  private select(i: number): void {
    if (i === this.at) return;
    if (this.at >= 0) this.host.sound('passaItem');
    this.nodes[this.at]?.classList.remove('on');
    this.at = i;
    const node = this.nodes[i]!;
    node.classList.add('on');
    this.live = false;
    this.chosen = performance.now();
    this.tell();
    this.host.look(this.now!, i);
  }

  private step(s: Step): void {
    if (!this.now) return;
    const row = this.rows[this.at]!, n = this.rows.length, across = this.now === 'capitulos', move = (d: number) => this.select((this.at + d + n) % n);
    if (s === 'cima' || s === 'baixo') { if (!across) move(s === 'cima' ? -1 : 1); }
    else if (s === 'esquerda' || s === 'direita') { const d = s === 'esquerda' ? -1 : 1; if (across) move(d); else row.turn?.(d); }
    else if (s === 'sim') row.go?.();
    else if (s === 'volta' || (s === 'pausa' && this.hung && this.stack.length === 1)) this.back();
  }
}
