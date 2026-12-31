/** Os menus: título, opções, controles, pausa e fim. Cada tela é uma lista de linhas; teclado, mouse e controle andam nela do mesmo jeito. */
import { version } from '../../../launcher/package.json';
import { dated, hours, saves, SLOTS } from '../saves';
import { HERO } from '../rules';
import type { Build } from '../../models/cast';
import { type Ash, ASH, KEYED, STEP } from '../ashes';
import { BACK, BASIC, CRIT, FLASK, GUARD, type Move, MOVES } from '../skills';
import { FOLK, type NeighborId } from '../folk';
import { type Graphics, PROFILES, type Quality } from '../graphics';
import type { Journey } from '../journey';
import type { RealmId } from '../realms';
import { FLOORS } from '../tower';
import { mix, MOONLIGHT, NIGHT, PALE, smooth } from './cells';
import { el } from './dom';
import type { Input, Step } from './input';
import { current, type Page } from '../diary';
import { entry, leaves, note, type Spread, spreads } from './notebook';
import { blade, dusk, frame, letters, LOOKS, moon, notebook, star, thread } from './paint';
import { type Action, DEFAULT_KEYS, type Fighting, keyMark, LANTERN, keyName, PAD, PAD_ARM, PAD_HOOD, PAD_QUICK, rebind, save, type Settings, ZOOM } from './settings';
import type { Skin } from './skin';
import type { Good } from '../pantry';
import { type Craft, craftOf, crafts, isAsh, spare, type Skill, assign, BODY, type ItemId, itemOf, LOOT, type Might, might, TOP_LEVEL, TOP_SKILL, toNext } from '../journey';
import { Icons } from './icons';
import { PANTRY } from '../pantry';
import { Altar } from './altar';
import { benchRows, kitchenRows, plantRows, sproutRows, type Tale, trade as craftLine, type Works } from './craft';
import { BRANCHES, type Branch, sprouts, type Talent, TALENTS } from '../life';
import { type Art, bagRows, cardOf, churchRows, coins, FIGURES, type Row, sellRows, shopRows, sparks, sums, towerRows, type Zone, askedRows, diaryRows } from './trade';

export type ScreenName = 'titulo' | 'novo' | 'carregar' | 'opcoes' | 'controles' | 'pausa' | 'combos' | 'derrota' | 'loja' | 'vender' | 'equipamento' | 'lanterna' | 'igreja' | 'torre' | 'diario' | 'skills' | 'cozinha' | 'bancada' | 'maestria' | 'plantio';
/** O que o menu pede ao jogo. */
export interface MenuHost {
  /** Troca a arma da mão. Falso se agora não dá. */
  rearm(): boolean;
  /** O nome do lugar em que uma jornada parou. */
  place(j: Journey): string;
  /** `fresh` é pelo começo do lugar; sem isto, na terra, é de onde ele parou. */
  start(id: RealmId, fresh?: boolean): void;
  /** Entra na jornada de um espaço, ou começa uma nova ali, por cima do que houver. */
  load(slot: number): void;
  begin(slot: number): void;
  resume(): void;
  retry(): void;
  /** Larga a partida e volta à tela de título. */
  leave(): void;
  /** As opções mudaram: imagem, câmera ou som. */
  apply(): void;
  /** Mostra um item grande, girando, no meio de `x`, `y`, de 0 a 1 na tela; `null` o guarda. */
  show(item: Art | null, x: number, y: number): void;
  /** Um som da interface. */
  sound(name: 'passaItem' | 'confirma' | 'volta1' | 'nega' | 'compra' | 'nivel' | 'quebra'): void;
  /** Qual tela está aberta. Serve para enquadrar o que aparece atrás. */
  look(screen: ScreenName): void;
  /** Está num lugar de descanso: não há luta para refazer. */
  resting(): boolean;
  /** O lugar e a altura da luta, numa linha só. */
  where(): string;
  /** O que o herói juntou, e o aviso de que mudou: guardar e recalcular é com o jogo. */
  journey: Journey;
  changed(): void;
  /** Toma uma poção ou comida agora. Devolve por que não deu, ou nulo. */
  use(id: Good): string | null;
  /** O nome da tecla rápida na tela. */
  mark(key: 0 | 1): string;
  /** O que está em foco atrás do menu, de 0 a 1 na tela: o herói, ou quem fala com ele. */
  hero(): readonly [x: number, y: number];
  /** Onde cada lugar do equipamento fica no corpo dele, de 0 a 1 na tela, na ordem de `BODY`. */
  body(): readonly (readonly [x: number, y: number])[];
  /** O modo de imagem que cabe na placa, pelo nome dela; nulo, se ela não diz quem é. */
  fits(): Quality | null;
  /** Uma folha do diário virou. */
  leaf(): void;
}

const LIST_X = [0, 2.6, 0.9, 3.4, 1.6, 0.4];
/** Distância entre as linhas de uma lista de `n`, em `rem`. */
const pitch = (n: number) => (n > 5 ? 4.9 : 5.7), HUNG_PITCH = 4.1;
/** Telas em tabela; as da praça mostram também a bolsa e as contas do herói. */
const TRADE: ReadonlySet<ScreenName> = new Set(['loja', 'vender', 'equipamento', 'igreja', 'torre', 'skills', 'cozinha', 'bancada', 'maestria', 'plantio'] as const), TABLES: ReadonlySet<ScreenName> = new Set(['novo', 'carregar', 'opcoes', 'controles', 'combos', 'lanterna', 'diario', ...TRADE] as const);
/** As que têm vitrine: o item da vez aparece grande entre a lista e quem está à direita. Onde fica o meio dele, em `rem`. */
const SHOWN: ReadonlySet<ScreenName> = new Set(['equipamento', 'loja', 'cozinha', 'bancada', 'plantio'] as const), CASE = { x: 61, y: 22.4 } as const, BAG_CASE = { x: 65.4, y: 19.6 } as const;
/** As que se abrem por cima do jogo parado, e fecham de volta para ele. */
const OVER: ReadonlySet<ScreenName> = new Set(['pausa', 'equipamento', 'lanterna', 'diario', 'loja', 'igreja', 'torre', 'skills', 'cozinha', 'bancada', 'maestria', 'plantio'] as const);
/** As telas do terreiro de casa: embaixo do título fica o que acabou de acontecer, e no pé, o ofício. */
const CRAFT: ReadonlySet<ScreenName> = new Set(['cozinha', 'bancada', 'maestria', 'plantio'] as const);
const BODIES: readonly (readonly [Build, string])[] = [['nobre', 'casaco bordado'], ['esbelto', 'capa'], ['atual', 'encorpado']];
const QUALITIES: readonly Quality[] = ['fraco', 'leve', 'equilibrado', 'cinema', 'fluido'];
/** Como cada uma se chama na tela. */
const QUALITY = { fraco: 'PC fraco', leve: 'leve', equilibrado: 'equilibrado', cinema: 'cinema', fluido: '144 Hz', sua: 'sua' } as const;
const LETTERS: readonly (readonly [name: string, scale: number, fine: boolean, tiny: boolean])[] = [['finas', 1, true, false], ['pequenas', 1, false, false], ['médias', 0.75, true, false], ['em ponto grande', 0.5, true, true], ['grandes', 0.75, false, false], ['enormes', 0.6, false, false]];
const ACTIONS: readonly (readonly [Action, string, string])[] = [
  ['cima', 'Andar para cima', 'Alavanca esquerda'], ['baixo', 'Andar para baixo', 'Alavanca esquerda'], ['esquerda', 'Andar para a esquerda', 'Alavanca esquerda'], ['direita', 'Andar para a direita', 'Alavanca esquerda'],
  ...([['ataque', 'Ataque normal'], ['investida', 'Investida'], ['combinar', 'Correr; com outra tecla, combina'], ['aparar', 'Aparar e guardar'], ['colheita', 'Colheita'], ['condensacao', 'Condensação'], ['chute', 'Chute Ruptor'], ['marca', 'Marca da Caçada'], ['frasco', 'Beber um frasco de luar']] as const).map(([a, name]) => [a, name, PAD[a][1]] as const),
  ['rapida1', 'Primeira tecla rápida', PAD_QUICK.rapida1], ['rapida2', 'Segunda tecla rápida', PAD_QUICK.rapida2],
  ['coletar', 'Colher com a lanterna', PAD.coletar[1]], ['equipamento', 'Bolsa e equipamento', PAD.equipamento[1]], ['lanterna', 'Painel da lanterna', PAD.lanterna[1]], ['mapa', 'Mapa', PAD.mapa[1]], ['diario', 'Diário', 'pela pausa'], ['skills', 'Skills', 'pela pausa'], ['falar', 'Falar', PAD.falar[1]], ['arma', 'Trocar de arma, fora de luta', PAD_ARM], ['capuz', 'Pôr e tirar o capuz', PAD_HOOD], ['camera', 'Câmera: segure e gire a roda do mouse', PAD.camera[1]], ['pausa', 'Pausa', 'Menu'],
];
const PRESS = { L: 'ataque', s: 'combinar', I: 'investida', A: 'aparar', Q: 'colheita', E: 'condensacao', F: 'chute', R: 'marca', '1': 'frasco' } as const satisfies Record<string, Action>;
/** O que não é botão. */
const WAYS = { d: 'no meio', g: 'segurar', c: 'bater por trás' } as const;
const price = (m: Move): string => { const { cost, rest } = MOVES[m]; return [cost ? `Gasta ${cost} de lua` : '', rest ? `${cost ? 'v' : 'V'}olta em ${String(rest).replace('.', ',')} segundos` : ''].filter(Boolean).join(' e ') + '.'; };
/** As skills e as rotações, em teclas: as letras são as de fábrica, `L` é o ataque, `s` a tecla de combinar, `A` aparar. */
const COMBOS: readonly (readonly [keys: string, name: string, about: string])[] = [
  ['LLLLL', 'Ceifa', `Os cinco cortes da foice. Cada um que acerta devolve ${BASIC.moon} de lua: pouco, mas de graça. O grosso vem dos frascos.`],
  ['s+L', 'Encalço', `Corre até quem está sob a mira e corta. Enquanto corre, nada o interrompe. ${price('encalco')}`],
  ['F', 'Chute Ruptor', `Corta a volta de quase todo golpe e interrompe quem ia bater. Acertando, devolve ${MOVES.chute.moon} de lua e deixa a mão firme: por ${MOVES.chute.keen} segundos, ${Math.round(MOVES.chute.crit * 100)}% a mais de chance de crítico em tudo. ${price('chute')}`],
  ['s+F', 'Preamar', `O golpe sobe do chão e ergue quem não é pesado, por um segundo e meio. ${price('preamar')}`],
  ['s+A', 'Vazante', `Uma volta inteira da foice e outra rente ao chão, que derruba quem não é pesado por um segundo e meio. No chão, eles levam mais dano. ${price('vazante')}`],
  ['E', 'Condensação', `Encolhe e explode. Quem está no ar é esmagado no chão, com o dobro do dano. Do quinto inimigo em diante, fere metade. ${price('condensacao')}`],
  ['Q', 'Colheita', `Gira avançando, com cinco cortes. ${price('colheita')}`],
  ['QdA', 'Colheita Reversa', `Só de dentro da Colheita: volta girando e traz os inimigos junto. ${price('reversa')}`],
  ['s+Q', 'Caça às Bruxas', `Encolhe-se com a mão na lâmina, juntando luz por um segundo e meio, sem que nada o interrompa; e solta um corte deitado em tudo o que houver à frente. Apanhando, a vida desce igual. ${price('caca')}`],
  ['R', 'Marca da Caçada', `Um tiro que enfraquece por ${MOVES.marca.time} segundos: o alvo leva um quarto a mais de dano, e a postura dele quebra mais depressa. ${price('marca')}`],
  ['gs', 'Corrida Lúmen', 'Andando, segure: a luz da lanterna desce para as pernas e ele corre com o dobro da velocidade. Depois de acesa pode soltar: só acaba quando ele para, bate ou apanha. Não começa no meio de uma luta, mas atravessa uma.'],
  ['A', 'Aparar', 'Na hora em que o inimigo acende: desvia o golpe e abre a guarda dele. O corte seguinte é o contra-ataque.'],
  ['gA', 'Guarda', `O que vem da frente fere igual, mas não o interrompe. Cada golpe custa ${GUARD.cost} de lua. Dos lados e das costas, não vale.`],
  ['c', 'Pelas costas', `Quem apanha por trás leva ${Math.round((BACK.times - 1) * 100)}% a mais. Atravesse o golpe com a investida, ou quebre a guarda e dê a volta. O crítico fere ${String(CRIT.times).replace('.', ',')} vezes, com chance de ${Math.round(CRIT.chance * 100)}% sem item nenhum.`],
  ['1', 'Frasco de luar', `Devolve ${FLASK.moon} de lua na hora, no meio de qualquer golpe. A lanterna bebe sozinha no risco que se marca no painel dela. Firmina vende no Refúgio.`],
  ['s+LFs+FEQA', 'Volta curta', 'Chega, corta a guarda, ergue, esmaga e gira. As cinco têm a mesma recarga: quando a última acaba, a primeira já voltou. Vale em qualquer ordem, e a Vazante cabe em qualquer lugar dela.'],
  ['Rs+LFs+FEQAs+Q', 'Volta inteira', 'A Marca abre e a Caça fecha. Emenda na próxima sem esperar; quem acaba é a lua, e aí a lanterna bebe.'],
];
const ashPrice = (a: Ash): string => { const { cost, rest } = ASH[a]; return `Gasta ${cost} de lua e volta em ${String(rest).replace('.', ',')} segundos.`; };
/** O mesmo, para o Ashband. */
const ASH_COMBOS: readonly (readonly [keys: string, name: string, about: string])[] = [
  ['LLLLL', 'Toque de cinzas', `Golpes curtos de mão, que abrem a cinza em leque. Cada um que acerta devolve ${BASIC.moon} de lua. O anel gasta muito mais lua do que a foice: leve frascos.`],
  ['s+L', 'Punhado de Cinzas', `Joga um punhado onde está a mira. Bate uma vez e deixa a cinza no chão, até o Estalo. Quem pisa nela leva ${Math.round((ASH.punhado.weak - 1) * 100)}% a mais de dano por ${ASH.punhado.time} segundos. ${ashPrice('punhado')}`],
  ['F', 'Brasas ao Alto', `Só com cinza no chão. Ergue as brasas sobre ela: o Estalo sai inteiro, e por ${ASH.brasas.keen} segundos ele tem ${Math.round(ASH.brasas.crit * 100)}% a mais de chance de crítico. ${ashPrice('brasas')}`],
  ['s+F', 'Estalo', `Só com cinza no chão. Gira, estala os dedos e tudo explode. Sem as brasas no ar, sai com menos da metade da força. ${ashPrice('estalo')}`],
  ['s+A', 'Rajada de Cinzas', `Metralha para onde está a mira, atravessando todo mundo; a última é a mais forte. O que vem da frente não o interrompe e fere metade. ${ashPrice('rajada')}`],
  ['E', 'Roda de Cinzas', `Uma roda que puxa os leves, fere e devolve um pouco de vida. No fim ele estala os dedos e ela explode. Aperte de novo para estalar antes. ${ashPrice('roda')}`],
  ['Q', 'Flecha de Cinzas', `Recua sem ser acertado e atira. Segure a tecla para mirar; solte para atirar. Explode no primeiro que pega. O recuo corta quase todas as outras skills. ${ashPrice('flecha')}`],
  ['s+Q', 'Esfera de Cinzas', `Uma bolinha de cinzas o acompanha por ${ASH.esfera.time} segundos. A cada golpe forte de skill, ela atira mais ${ASH.esfera.hits} vezes no mesmo inimigo. ${ashPrice('esfera')}`],
  ['R', 'Salto em Brasa', `Salta em cima do inimigo, explode e volta para onde estava. No ar, nada o interrompe. ${ashPrice('salto')}`],
  ['I', 'Passo de cinzas', `Uma esquiva só, mais longa que as da foice. Volta em ${STEP.rest} segundos.`],
  ['A', 'Aparar', 'Na hora em que o inimigo acende: a cinza desvia o golpe e abre a guarda dele. É o mesmo aparo da foice, e segurado é a mesma guarda.'],
  ['s+LFs+F', 'O estalo inteiro', 'Cinza no chão, brasas no ar e o estalo. É o golpe mais forte do anel, e as três voltam juntas.'],
  ['s+QEs+LFs+FR', 'Volta inteira', 'A Esfera abre, porque atira junto com todas as outras. A Roda junta os inimigos, o Estalo explode, e o Salto cobre a espera. A Rajada e a Flecha entram quando alguém chega perto demais.'],
];
const ABOUT: Partial<Record<Action, string>> = {
  ataque: `Cinco cortes em sequência. Cada um que acerta devolve ${BASIC.moon} de lua. Com a tecla de combinar, é o Encalço.`,
  investida: 'Três seguidas; depois da terceira, uma espera de dois segundos. Sair na hora exata de um golpe deixa o mundo lento, devolve a investida e enche a lua.',
  combinar: 'Fora de luta, segure andando e ele corre, até você parar. Sozinha, ela não esquiva. Junto com outra, troca quatro teclas: o ataque vira Encalço, o aparo vira Vazante, o Chute vira Preamar e a Colheita vira Caça às Bruxas.',
  aparar: 'Um toque na hora em que o inimigo acende desvia o golpe e abre a guarda dele. Segurado, é a guarda: o que vem da frente não interrompe. No meio da Colheita, é o giro de volta. Com a tecla de combinar, é a Vazante.',
  colheita: `Gira avançando, com cinco cortes. ${price('colheita')} Com a tecla de combinar, é a Caça às Bruxas.`, condensacao: `Encolhe e explode; quem está no ar é esmagado. ${price('condensacao')}`,
  chute: `Corta a volta dos golpes, interrompe quem ia bater e, acertando, dá mais crítico por ${MOVES.chute.keen} segundos. ${price('chute')} Com a tecla de combinar, é a Preamar.`, marca: `Enfraquece um inimigo por ${MOVES.marca.time} segundos. ${price('marca')}`,
  frasco: `Devolve ${FLASK.moon} de lua na hora, no meio de qualquer golpe. A lanterna também bebe sozinha: veja o painel dela.`,
  lanterna: 'Liga e desliga os frascos automáticos, e marca com quanto de lua ela bebe.',
  coletar: 'O que os caídos deixam fica no chão, com o nome em cima. Perto deles, a lanterna puxa tudo de uma vez.',
  camera: 'Com ela apertada, a roda do mouse aproxima e afasta. A distância fica guardada; em Opções também dá para mexer.',
  falar: 'Conversa, entra por uma porta, senta para descansar, pega a força de um lugar. O que dá para fazer aparece embaixo.',
  arma: 'Troca entre a foice e o Ashband, depois que ele é seu. Só fora de luta. As teclas de skill são as mesmas; o que sai delas muda.',
  capuz: 'Só muda a aparência. Fica como você deixou na próxima vez que abrir o jogo.',
  skills: 'O que cada skill faz, com quantas velas ela está e quanto falta para o próximo nível. Só para olhar: subir é com a irmã Celeste.',
  diario: 'O que cada um pediu, onde fica e o que paga. Confirmar uma página marca o lugar dela no mapa.',
  mapa: 'Tudo o que se conhece da terra. Escolha um lugar e a tela passa a apontar para ele.',
};
const REM = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
/** Um valor de 0 a 1 em letras, como as barras da cena. */
const gauge = (v: number) => { const n = Math.round(v * 20); return `<span class="cheia">${'8'.repeat(n)}</span><span class="vazia">${'.'.repeat(20 - n)}</span><em>${Math.round(v * 100)}%</em>`; };
/** Onde a lua fica em cada tipo de tela, em `rem`: centro e raio. */
const DISC = { lista: [-2, 64], tabela: [-4, 80] } as const;

/** A bolsa: o lado de um espaço, em `rem`; onde fica o meio do herói; e em que coluna e altura fica cada lugar do corpo dele, na ordem de `BODY`. */
export const BAG = { side: 3.42, hero: 96.6 } as const;
const PINNED: readonly (readonly [right: boolean, y: number, name: string])[] = [[true, 12, 'Pescoço'], [true, 21.4, 'Peito'], [true, 44, 'Anel da lanterna'], [false, 30, 'Anel da foice'], [false, 16, 'Lâmina'], [false, 44, 'Cabo']];
const ZONES: Readonly<Record<Exclude<Zone, 'corpo'>, string>> = { despensa: 'Poções e comidas', guardado: 'Guardado', despojo: 'Despojos', ferramenta: 'Ferramentas', coleta: 'O que se colhe', amuleto: 'Cada um e os três níveis dele: I, II e III' };
/** As abas da bolsa, e o que há em cada uma. O corpo dele fica à vista em todas. */
const TABS: readonly (readonly [name: string, zones: readonly Exclude<Zone, 'corpo'>[]])[] = [['Bolsa', ['despensa', 'guardado', 'despojo']], ['Ferramentas e coleta', ['ferramenta', 'coleta']], ['Amuletos', ['amuleto']]];
/** Onde fica cada galho da árvore de maestria, em `rem`, da esquerda para a direita; e a que altura fica cada botão, do pé para a ponta. */
const LIMBS: Readonly<Record<Branch, readonly [x: number, lean: number]>> = { coleta: [2, -1.4], terra: [16.4, -0.5], cozinha: [30.8, 0.5], bancada: [45.2, 1.4] }, RUNGS = [23.6, 12.4, 1.2] as const, TRUNK = [29.4, 34.2] as const;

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
  /** A noite da pausa: quanto já entrou, e quanto se abre em volta do herói. */
  private readonly night = { k: 0, open: 1 };
  private pad = false;
  private readonly remembered = new Map<ScreenName, number>();
  private readonly icons = new Icons();
  /** Na bolsa, o primeiro espaço da parte seguinte ou da anterior. */
  private leap(d: 1 | -1): void {
    const zones = [...new Set(this.rows.map((r) => r.zone))], to = zones[(zones.indexOf(this.rows[this.at]!.zone) + d + zones.length) % zones.length]!, first = this.rows.findIndex((r) => r.zone === to && !r.off?.());
    this.select(first >= 0 ? first : this.rows.findIndex((r) => r.zone === to));
  }
  /** Põe a poção escolhida numa das teclas rápidas, ou a solta dela. */
  private assign(key: 0 | 1): boolean {
    const row = this.rows[this.at], id = row?.zone === 'despensa' ? (row.item!() as Good) : null, { journey } = this.host;
    if (!id) return false;
    assign(journey, key, journey.quick[key] === id ? null : id);
    this.host.changed();
    this.mark('feito');
    this.refresh();
    return true;
  }
  /** Uma tecla antes de virar passo: na igreja, Q apaga uma vela e E acende; na bolsa, Q e E passam de uma parte à outra, e as teclas rápidas ficam com a poção escolhida, ou a soltam. */
  raw(code: string): boolean {
    if ((this.now === 'igreja' || this.now === 'maestria') && (code === 'KeyQ' || code === 'KeyE')) { this.rows[this.at]?.turn?.(code === 'KeyE' ? 1 : -1); return true; }
    if (this.now !== 'equipamento') return false;
    if (code === 'KeyQ' || code === 'KeyE') { this.leap(code === 'KeyE' ? 1 : -1); return true; }
    const { keys } = this.settings;
    return keys.rapida1.includes(code) ? this.assign(0) : keys.rapida2.includes(code) ? this.assign(1) : false;
  }
  /** No controle, os botões de cima passam de parte, e X e Y são as duas teclas. */
  button(i: number): boolean {
    if ((this.now === 'igreja' || this.now === 'maestria') && (i === 4 || i === 5)) { this.rows[this.at]?.turn?.(i === 5 ? 1 : -1); return true; }
    if (this.now !== 'equipamento') return false;
    if (i === 4 || i === 5) { this.leap(i === 5 ? 1 : -1); return true; }
    return i === 2 ? this.assign(0) : i === 3 ? this.assign(1) : false;
  }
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
  /** O que pedem já foi dito na conversa: aqui é só o balcão. */
  talk(id: NeighborId): void { this.who = id; this.fresh = null; this.visits.set(id, (this.visits.get(id) ?? -1) + 1); this.open(FOLK[id].sells ? 'loja' : id === 'celeste' ? 'igreja' : 'torre'); }
  /** O que a pessoa acabou de pedir, se é a primeira vez que se ouve. */
  private fresh: string | null = null;
  close(): void { this.stack.length = 0; this.leaveScreen(); this.rows = []; this.nodes = []; }
  setPad(on: boolean): void { this.pad = on; const tip = this.screen?.querySelector<HTMLElement>('.dica'); if (tip) tip.innerHTML = this.tips(); }

  /** A parte em células de cada tela. */
  paint(skin: Skin, now: number, dt: number): void {
    const { veil, fine, u, height, time } = skin, { disc, now: name } = this, look = name === 'derrota' ? LOOKS.queda : skin.look, table = !!name && TABLES.has(name), near = 1 - Math.exp(-9 * dt);
    const [x, r] = table ? DISC.tabela : DISC.lista, t = (now - this.born) / 1000, s = (now - this.chosen) / 1000;
    disc.k += ((name && !this.hung ? 1 : 0) - disc.k) * near;
    if (disc.k < 0.05) Object.assign(disc, { x, r }); else { disc.x += (x - disc.x) * near; disc.r += (r - disc.r) * near; }
    if (disc.k > 0.02) moon(veil, look, disc.x * u, height / 2, disc.r * u, smooth(0, 1, disc.k), time);
    this.paintNight(skin, name === 'pausa' || (!!name && TRADE.has(name)), dt);
    if (!name || !this.screen) return;
    const node = this.nodes[this.at];
    if (name === 'igreja' || name === 'skills') { const { journey: j } = this.host; this.altar.paint(skin, { share: j.level < TOP_LEVEL ? Math.min(1, j.sparks / toNext(j.level)) : 1, free: spare(j), list: crafts(j), level: (s) => craftOf(j, s), chosen: this.rows[this.at]?.power ?? null }, now); }
    if (name === 'maestria') { this.paintTree(skin, t, time); return; }
    if (name === 'diario') { const { flip, way } = this.open2, k = Math.min(1, (now - flip) / 420); notebook(fine, skin.width / 2, u, Math.min(1, t / 0.22), k < 1 ? (way > 0 ? k : 1 - k) : -1); return; }
    if (table) {
      if (name === 'equipamento') {
        // De cada lugar do corpo dele sai um fio de estrelas até o espaço que o mostra; o da vez acende.
        const spots = this.host.body(), { width } = skin, from = this.rows.findIndex((r) => r.zone === 'corpo'), item = this.rows[this.at]?.item?.(), kin = item && !(item in PANTRY) && !(item in LOOT) && item !== 'luar' ? itemOf(item as ItemId).kind : null;
        spots.forEach(([x, y], i) => {
          const n = this.nodes[from + i]!, b = skin.box(n), on = from + i === this.at, empty = n.classList.contains('apagada'), right = PINNED[i]![0], to = [x * width, y * height] as const;
          // Escolhido algo guardado, os lugares onde ele cabe também se acendem.
          const fits = !on && kin === BODY[i]!.kind;
          thread(fine, [right ? b.x - 0.5 * u : b.x + b.width + 0.5 * u, b.y + b.height / 2], to, mix(NIGHT, look.accent, on ? 0.95 : fits ? 0.6 : 0.26), on ? s / 0.22 : t * 3 - i * 0.2);
          star(fine, ...to, on ? 1.2 : empty ? 0.4 : 0.7, on ? PALE : look.accent, time + i);
          if (fits) frame(fine, b, look.accent, time, 0.5);
        });
        if (node) frame(fine, skin.box(node), PALE, time, 1, s / 0.14);
        return;
      }
      // Na igreja, só a estrela: o nome já fica em ouro, e as velas e o fio de luz não querem nada passando por cima.
      if (node && (name === 'igreja' || name === 'skills') && !node.classList.contains('linha')) { const b = skin.box(node); star(fine, b.x - 1.7 * u, b.y + (node.classList.contains('dote') ? 2.45 : 3.2) * u, 1.1, look.accent, time); return; }
      if (node) { const b = skin.box(node), y = b.y + b.height / 2; star(fine, b.x - 1.9 * u, y, 1.1, look.accent, time); blade(fine, b.x - 0.4 * u, b.y + b.height - 0.12 * u, b.width * 0.94, 0.2 * u, s / 0.16, PALE, look.accent, time); }
      return;
    }
    if (name === 'pausa') {
      if (node) { const b = skin.box(node.querySelector('b')!); blade(fine, b.x - 0.6 * u, b.y + b.height - 0.1 * u, b.width + 4 * u, 0.3 * u, (s - 0.02) / 0.15, PALE, MOONLIGHT, time); }
      return;
    }
    if (name === 'titulo') letters(fine, skin.text('Trinity', 19), 5.6 * u, 2.4 * u, t, PALE, look.accent, Math.max(0, t - 0.85));
    else letters(fine, skin.text('Você caiu', 12.4), 6 * u, 6 * u, t, PALE, look.accent);
    // A constelação liga uma escolha à outra; a estrela da vez acende, e a lâmina passa por baixo do nome.
    const box = this.screen.querySelector('.lista')!.getBoundingClientRect(), ratio = devicePixelRatio || 1, at = (i: number) => [(box.x * ratio) + (LIST_X[i % LIST_X.length]! - 1.6) * u, (box.y * ratio) + (i * PITCH + 2.6) * u] as const, n = this.rows.length, PITCH = pitch(n);
    const nodes = [[1.2 * u, box.y * ratio - 5 * u] as const, ...this.rows.map((_, i) => at(i)), [2.4 * u, box.y * ratio + (n * PITCH + 4) * u] as const];
    for (let i = 1; i < nodes.length; i++) thread(fine, nodes[i - 1]!, nodes[i]!, mix(NIGHT, look.accent, 0.75), t * 5 - i * 0.7);
    for (let i = 0; i < n; i++) if (t > 0.12 + i * 0.09) star(fine, ...at(i), i === this.at ? 1.15 : 0.5, look.accent, time);
    if (node) { const b = skin.box(node.querySelector('b')!); blade(fine, b.x - 0.6 * u, b.y + b.height + 0.25 * u, b.width + 7 * u, 1.05 * u, (s - 0.03) / 0.15, PALE, look.accent, time); }
  }
  /** A árvore de maestria, em estrelas: o pé, os quatro galhos, e um botão por coisa que se aprende. Aberto, o galho até ele acende. */
  private paintTree(skin: Skin, t: number, time: number): void {
    const { fine, look } = skin, mid = (e: Element) => { const b = skin.box(e); return [b.x + b.width / 2, b.y + b.height / 2] as const; }, foot = mid(this.screen!.querySelector('.tronco')!), { learned } = this.host.journey.life;
    const at = new Map(this.nodes.map((n, i) => [(this.rows[i] as Row & { talent: Talent }).talent, mid(n.querySelector('.flor')!)] as const));
    let i = 0;
    for (const [id, spot] of at) {
      const { after } = TALENTS[id], n = learned[id], from = after ? at.get(after)! : foot, here = (this.rows[this.at] as Row & { talent?: Talent }).talent === id;
      thread(fine, from, spot, mix(NIGHT, n ? PALE : look.accent, n ? 0.85 : 0.3), t * 4 - i * 0.12);
      star(fine, ...spot, here ? 1.5 : n ? 0.8 + 0.22 * n : 0.45, n ? PALE : look.accent, time + i++);
    }
    star(fine, ...foot, 1.3, look.accent, time);
  }
  /** Por trás da pausa: a noite fecha a cena e deixa uma clareira em volta do herói. Nas telas de dentro, ela aperta. */
  /** Numa conversa só o lado da lista escurece: quem fala com ele continua na luz da praça. */
  private beside = false;
  private paintNight({ veil, u, width, height }: Skin, here: boolean, dt: number): void {
    const { night } = this, [x, y] = this.host.hero();
    if (this.hung) this.beside = this.now !== 'diario' && (this.stack[0] !== 'pausa' || this.now === 'equipamento');
    // O painel da lanterna fica por cima do jogo: a chama e o risco têm de continuar à vista.
    night.k += ((this.hung && this.now !== 'lanterna' ? 1 : 0) - night.k) * (1 - Math.exp(-(this.hung ? 11 : 16) * dt));
    if (night.k < 0.02) { night.k = 0; return; }
    night.open += ((here ? 1 : 0.35) - night.open) * (1 - Math.exp(-9 * dt));
    dusk(veil, x * width, y * height, 21 * u, night.open, night.k, this.beside, this.card?.classList.contains('on') ? [this.stand.x * u, this.stand.y * u, (this.now === 'equipamento' ? 12 : 15) * u] : null);
  }
  private push(name: ScreenName): void { if (this.now) this.remembered.set(this.now, this.at); this.stack.push(name); this.draw(); }
  /** Troca a arma da mão, e com ela as velas que a tela mostra. */
  private rearm(): void {
    if (!this.host.rearm()) { this.mark('nega'); return; }
    const { at } = this;
    this.draw();
    this.select(Math.min(at, this.rows.length - 1));
    this.mark('feito');
  }
  private back(): void {
    if (this.stack.length < 2) return this.hung ? this.host.resume() : undefined;
    this.stack.pop();
    this.draw();
  }
  /** Com que tecla sai cada skill, como está escrito nela. */
  private keyOf(s: Craft): string {
    if (isAsh(s)) return this.keyOf(s === 'toque' ? 'foice' : (Object.keys(KEYED) as (keyof typeof KEYED)[]).find((m) => KEYED[m] === s)!);
    const one = (a: Fighting) => { const codes = this.settings.keys[a]; return this.pad ? PAD[a][1] : keyName(codes.find((c) => c === 'Mouse0' || c === 'Mouse2') ?? codes[0]!); }, both = (a: Fighting) => `${one('combinar')} + ${one(a)}`;
    const all: Partial<Record<Skill, string>> = { foice: one('ataque'), aparo: one('aparar'), encalco: both('ataque'), chute: one('chute'), preamar: both('chute'), condensacao: one('condensacao'), colheita: one('colheita'), caca: both('colheita'), marca: one('marca'), vazante: both('aparar') };
    return all[s] ?? '';
  }
  private leaveScreen(): void {
    this.card = null;
    this.host.show(null, 0, 0); const old = this.screen; this.screen = this.about = null; if (old) { old.classList.add('sai'); setTimeout(() => old.remove(), 170); } }

  // -------------------------------------------------------------------------------------------------------- as linhas
  private list(name: ScreenName): Row[] {
    const { host, settings } = this, desk: Works = { told: (tale, again) => { this.tale = tale; host.sound(tale.how === 'mau' ? 'quebra' : 'nivel'); if (again) { const at = this.at; this.draw(); this.select(Math.min(at, this.rows.length - 1)); } else this.refresh(); }, sure: (key) => { if (this.doubt === key) { this.doubt = ''; return true; } this.doubt = key; this.mark('nega'); this.refresh(); return false; }, asked: (key) => this.doubt === key, journey: host.journey, done: (quiet) => { if (quiet) host.sound('passaItem'); else { host.changed(); this.mark('feito'); } this.refresh(); }, deny: () => this.mark('nega') }, haven = (about: string): Row => ({ name: 'Refúgio', about, go: () => host.start('refugio') }), options: Row[] = [{ name: 'Opções', about: 'imagem, efeitos e tamanho das letras', go: () => this.push('opcoes') }, { name: 'Controles', about: 'teclado, mouse e controle', go: () => this.push('controles') }];
    const asked = name === 'loja' || name === 'igreja' || name === 'torre' ? askedRows(desk, this.who, () => { this.host.sound('nivel'); const q = this.screen?.querySelector('.onde q'); if (q) q.textContent = 'Era isso mesmo.'; }) : [];
    switch (name) {
      case 'titulo': return [
        // Quem já andou volta de onde parou; quem nunca andou, começa.
        ...(saves.peek(saves.now) ? [{ name: 'Continuar', about: () => this.told(host.journey), go: () => host.load(saves.now) }] : []),
        { name: 'Novo jogo', about: 'uma jornada nova, num dos três espaços', go: () => this.push('novo') },
        ...(SLOTS.some((_, i) => saves.peek(i)) ? [{ name: 'Carregar', about: 'escolher entre as jornadas guardadas', go: () => this.push('carregar') }] : []),
        ...options];
      case 'novo': case 'carregar': return SLOTS.map((mark, i): Row => {
        const j = saves.peek(i), fresh = name === 'novo';
        return {
          name: j ? `${mark} · Nível ${j.level}` : `${mark} · Vazio`, value: () => (this.sure === i ? '<b class="cuidado">apagar?</b>' : j ? hours(j.time) : ''), off: () => !fresh && !j,
          about: () => (this.sure === i ? 'Confirme de novo para apagar esta jornada e começar outra no lugar dela.' : j ? `${this.told(j)}${i === saves.now ? '. É a que está em uso.' : '.'}` : fresh ? 'Começa aqui uma jornada nova.' : 'Ninguém começou nada aqui.'),
          go: () => { if (!fresh) { if (j) host.load(i); else this.mark('nega'); } else if (j && this.sure !== i) { this.sure = i; this.mark('nega'); this.refresh(); } else host.begin(i); },
        };
      });
      case 'pausa': return [{ name: 'Voltar', about: host.resting() ? 'de volta à praça' : 'a luta continua de onde parou', go: () => host.resume() }, { name: 'Skills', about: 'o que cada uma faz, com que força está, e as rotações', go: () => this.push('skills') }, { name: 'Diário', about: 'o que há para fazer, e por quê', go: () => this.push('diario') }, { name: 'Equipamento', about: 'amuletos, anéis, armadura e encaixes', go: () => this.push('equipamento') }, { name: 'Lanterna', about: 'quando ela bebe os frascos sozinha', go: () => this.push('lanterna') }, ...(host.resting() ? [] : [{ name: 'Refazer', about: 'volta à entrada da arena, com vida cheia', go: () => host.retry() }, haven('larga esta luta e volta à praça; o que você juntou vai junto')]), ...options, { name: 'Sair', about: 'volta ao título; a jornada fica guardada', go: () => host.leave() }];
      case 'derrota': return [{ name: 'Levantar', about: 'volta à entrada da arena, na mesma onda', go: () => host.retry() }, haven('gastar o que juntou e voltar mais forte'), { name: 'Sair', about: 'volta ao título; a jornada fica guardada', go: () => host.leave() }];
      case 'combos': return (host.journey.weapon === 'anel' ? ASH_COMBOS : COMBOS).map(([keys, name, about]) => ({ name, about, value: () => [...keys].map((k) => { if (k === '+') return '<span class="junta">+</span>'; if (k in WAYS) return `<em class="segura">${WAYS[k as keyof typeof WAYS]}</em>`; const a = PRESS[k as keyof typeof PRESS]; return `<span class="golpe${a === 'combinar' ? ' forte' : ''}">${this.pad ? ACTIONS.find(([id]) => id === a)![2] : keyMark(settings.keys[a])}</span>`; }).join('') }));
      case 'loja': return [...asked, ...shopRows(desk, this.who, () => this.push('vender'))];
      case 'vender': return sellRows(desk);
      case 'equipamento': return bagRows(desk, (id) => host.use(id), (k) => (this.pad ? 'XY'[k]! : host.mark(k)));
      case 'lanterna': return this.lantern();
      case 'igreja': return [...asked, ...churchRows(desk, undefined, () => this.rearm())];
      case 'skills': return churchRows(desk, { key: (k) => this.keyOf(k), more: () => this.push('combos') }, () => this.rearm());
      case 'torre': return [...asked, ...towerRows(desk, (n) => host.start(FLOORS[n - 1]?.id ?? 'farol'))];
      case 'diario': return diaryRows(desk);
      case 'cozinha': return kitchenRows(desk);
      case 'bancada': return benchRows(desk);
      case 'maestria': return sproutRows(desk);
      case 'plantio': return plantRows(desk, this.plot, () => host.resume());
      case 'opcoes': return this.options();
      case 'controles': return [
        ...ACTIONS.flatMap(([a, label, pad]): Row[] => [...(a === 'ataque' ? [{ name: 'Mirar', about: 'Golpes e skills vão para onde o cursor aponta. Quem ataca pelo teclado mira para onde anda.\nNo controle: Alavanca direita.', value: () => '<span class="tecla">Mouse</span>' }] : []), ({ name: label, about: `${ABOUT[a] ?? ''}${ABOUT[a] ? '\n' : ''}No controle: ${pad}${pad.endsWith('.') ? '' : '.'}`, value: () => settings.keys[a].map((k) => `<span class="tecla">${keyName(k)}</span>`).join(''), go: () => { void this.listen(a); } })]),
        { name: 'Restaurar o padrão', about: 'Volta todas as teclas ao que eram.', value: () => '', go: () => { for (const [a] of ACTIONS) settings.keys[a] = [...DEFAULT_KEYS[a]]; save(settings); this.refresh(); } }];
    }
  }

  /** O canteiro em que ele está mexendo; o que acabou de acontecer no trabalho; e o que ele já pediu uma vez e não tem volta. */
  plot = 0;
  private tale: Tale | null = null;
  private doubt = '';
  /** O que a lanterna faz sozinha. O risco anda na chama enquanto se ajusta. */
  private lantern(): Row[] {
    const { settings, host } = this, { lantern } = settings, done = () => { save(settings); this.refresh(); }, flip = () => { lantern.on = !lantern.on; done(); };
    const move = (d: 1 | -1) => { const v = Math.round((lantern.at + d * LANTERN.step) * 100) / 100; if (v < LANTERN.least || v > LANTERN.most) return this.mark('nega'); lantern.at = v; done(); }, wasted = Math.round(HERO.moon - FLASK.moon);
    return [
      { name: 'Beber sozinha', about: 'Em luta, ela bebe um frasco quando a lua cai abaixo do risco. Desligada, só com a tecla.', value: () => `<i>&lt; </i>${lantern.on ? 'sim' : 'não'}<i> &gt;</i>`, turn: flip, go: flip },
      { name: 'Quando a lua cair a', about: `É o risco na chama. Cada frasco devolve ${FLASK.moon}: acima de ${wasted}%, parte dele se perde.`, off: () => !lantern.on, value: () => gauge(lantern.at), turn: move },
      { name: 'Frascos', about: `Com a rotação sem parar, vão uns vinte por minuto de luta.\nFirmina vende no Refúgio, a ${FLASK.price} moedas cada.`, value: () => String(host.journey.flasks) },
    ];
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
    const letter = () => Math.max(0, LETTERS.findIndex(([, scale, fine, tiny]) => scale === settings.graphics.scale && fine === settings.graphics.fine && tiny === settings.graphics.tiny)), size = (d: 1 | -1) => { const [, scale, fine, tiny] = LETTERS[(letter() + d + LETTERS.length) % LETTERS.length]!; Object.assign(settings.graphics, { scale, fine, tiny }); mine(); };
    const loud = (name: string, key: 'efeitos' | 'musica' | 'ambiente' | 'voz', about: string): Row => ({
      name, about, value: () => gauge(settings.sound[key]),
      turn: (d) => { const v = Math.round(Math.min(1, Math.max(0, settings.sound[key] + d * 0.1)) * 10) / 10; if (v !== settings.sound[key]) { settings.sound[key] = v; done(); } },
    });
    const another = (d: 1 | -1) => { settings.wears = BODIES[(BODIES.findIndex(([b]) => b === settings.wears) + d + BODIES.length) % BODIES.length]![0]; save(settings); location.reload(); };
    return [
      loud('Efeitos', 'efeitos', 'Golpes, skills, passos e tudo o que acontece na luta.'), loud('Música', 'musica', 'Cada lugar tem a sua, e ela aperta quando a luta começa.'), loud('Ambiente', 'ambiente', 'A chuva, o vento, a água e o fogo de cada lugar.'), loud('Voz da Lua', 'voz', 'Ela fala em inglês, com a legenda em português. No zero, fica só a legenda.'),
      { name: 'Qualidade', about: `PC fraco e Leve são para placa integrada ou antiga: menos pontos na tela, o mesmo desenho. Equilibrado é quase o Cinema com pouco mais da metade do trabalho. 144 Hz é o Cinema para tela rápida, sem o rastro de movimento.\nMexer em qualquer linha abaixo faz a sua própria.${host.fits() ? `\nPela placa deste computador, cabe: ${QUALITY[host.fits()!]}.` : ''}`, value: () => arrows(QUALITY[settings.quality]), turn: quality, go: () => quality(1) },
      { name: 'Tamanho das letras', about: 'Letras maiores desenham menos caracteres por quadro: a imagem fica mais simples, e o jogo, mais leve.', value: () => arrows(LETTERS[letter()]![0]), turn: size, go: () => size(1) },
      flip('Letra econômica', 'A mesma letra, escolhida com menos contas: o traço fino perde um pouco, e a placa trabalha bem menos.', () => settings.graphics.lean, (on) => { settings.graphics.lean = on; mine(); }),
      flip('Revezamento', 'Para tela de 120 Hz ou mais, ou para placa fraca. O mundo e a luz se revezam entre os quadros, e água e folhas andam na metade da taxa. Personagens, golpes e câmera seguem em toda ela, e a imagem é a mesma.', () => settings.graphics.pace > 100, (on) => { settings.graphics.pace = on ? 144 : 0; mine(); }),
      flip('Quadros gerados', 'Entre dois quadros de verdade, o jogo cria mais um deslizando o que já desenhou: até o dobro de quadros, com pouco trabalho a mais. O comando demora um tico mais a responder. Vale a pena em tela de 120 Hz ou mais; a 60 Hz, deixe desligado.', () => settings.between, (on) => { settings.between = on; done(); }),
      flip('Contador de FPS', 'Quantos quadros por segundo chegam à tela, no canto de cima.', () => settings.fps, (on) => { settings.fps = on; done(); }),
      flip('Detalhe ao longe', 'Com a câmera afastada, a letra encolhe junto, e a cena não perde a forma. A placa trabalha mais.', () => settings.graphics.keen, (on) => { settings.graphics.keen = on; mine(); }),
      slide('Letras misturadas', 'mix', 'Ao longe, quatro células viram uma letra só, maior. Perto do herói a grade continua fina.'),
      slide('Brilho', 'glow', 'A luz que magia, fogo e gelo derramam nas células em volta.'),
      slide('Reflexos', 'reflections', 'Poças, gelo e pedra polida devolvem a cena, célula por célula.'),
      slide('Foco raso', 'focus', 'O que está longe do herói perde a letra e vira só tom.'),
      slide('Rastro de movimento', 'motion', 'O que corre deixa a cor escorrer para trás.'),
      slide('Feixes de luz', 'shafts', 'A luz do céu e das tochas desenhada na névoa.'),
      slide('Tremor da câmera', 'shake', 'O quanto a tela sente uma pancada.'),
      { name: 'Corpo do herói', about: 'Casaco bordado, com capuz; a capa de antes; ou o corpo mais baixo e encorpado. Trocar recarrega o jogo.', value: () => arrows(BODIES.find(([b]) => b === settings.wears)![1]), turn: another, go: () => another(1) },
      { name: 'Distância da câmera', about: 'Mais perto se vê o personagem; mais longe, a luta inteira. No jogo, segure a tecla da câmera e gire a roda do mouse.', value: () => arrows(`${Math.round(settings.zoom * 100)}%`), turn: (d) => { settings.zoom = Math.min(ZOOM.near, Math.max(ZOOM.far, Math.round((settings.zoom + d * 0.05) * 20) / 20)); done(); }, go: () => { settings.zoom = 1; done(); } },
      flip('Sombras', 'Sombra só em tom, sem letra.', () => settings.graphics.shadows, (on) => { settings.graphics.shadows = on; mine(); }),
      flip('Tempo de quadro', 'Mostra no canto quanto cada quadro leva, no processador e na placa, e o peso de cada etapa do desenho.', () => settings.stats, (on) => { settings.stats = on; done(); }),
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
    const key = (k: string, what: string) => `<kbd>${k}</kbd>${what}`, craft = CRAFT.has(this.now!), ok1 = this.now === 'diario' ? 'marca no mapa' : this.now === 'cozinha' ? 'cozinha' : this.now === 'bancada' ? 'faz' : this.now === 'plantio' ? 'planta ou arranca' : 'confirma', turns = this.now === 'opcoes' || this.now === 'lanterna' || (this.now === 'loja' && !!FOLK[this.who].pantry) || this.now === 'cozinha' || this.now === 'plantio', reads = this.now === 'combos', ok = this.pad ? 'A' : 'Enter', no = this.pad ? 'B' : 'Esc';
    if (this.now === 'igreja') return [key('↑ ↓ ← →', 'escolhe'), key(ok, 'acende'), key(this.pad ? 'LB' : 'Q', 'apaga e devolve a vela'), `<button class="volta">${key(no, 'volta')}</button>`].join('     ');
    if (this.now === 'maestria') return [key('↑ ↓ ← →', 'escolhe'), key(ok, 'abre um broto'), key(this.pad ? 'LB' : 'Q', 'fecha e devolve o broto'), `<button class="volta">${key(no, 'volta')}</button>`].join('     ');
    if (this.now === 'skills') return [key('↑ ↓ ← →', 'escolhe'), `<button class="volta">${key(no, 'volta')}</button>`].join('     ');
    if (this.now === 'equipamento') return [key('↑ ↓ ← →', 'escolhe'), key(this.pad ? 'LB</kbd> <kbd>RB' : 'Q</kbd> <kbd>E', 'troca de parte'), `<button class="volta">${key(no, 'volta')}</button>`].join('     ');
    return [key('↑ ↓', 'escolhe'), ...(this.now === 'diario' ? [key('← →', 'vira a folha')] : []), ...(turns ? [key('← →', craft ? 'quantos' : 'ajusta')] : []), ...(turns && !craft || reads ? [] : [key(ok, this.now === 'controles' ? 'troca a tecla' : ok1)]), ...(this.stack.length > 1 || this.hung ? [`<button class="volta">${key(no, 'volta')}</button>`] : [])].join('     ');
  }

  private draw(): void {
    const same = this.screen?.classList.contains(this.now!);
    this.leaveScreen();
    this.doubt = '';
    if (!same) this.tale = null;
    const name = this.now!, s = el('div', `tela ${name}`);
    this.rows = this.list(name);
    this.at = Math.min(this.remembered.get(name) ?? (name === 'torre' ? (this.fresh ? 0 : this.rows.length - this.host.journey.floor) : 0), this.rows.length - 1);
    this.screen = s;
    this.born = performance.now();
    const head = { novo: 'Novo jogo', carregar: 'Carregar', opcoes: 'Opções', controles: 'Controles', combos: 'Golpes', pausa: 'Pausa', vender: 'Vender', equipamento: 'Bolsa', lanterna: 'Lanterna', loja: FOLK[this.who].name, igreja: FOLK.celeste.name, skills: 'Skills', cozinha: 'Fogão', bancada: 'Bancada', maestria: 'Árvore de maestria', plantio: 'Canteiro', torre: 'Torre de Babel' }[name as string];
    if (head) s.append(el('h1', 'gotica', head));
    if (name === 'pausa') s.append(el('p', 'onde', this.host.where()));
    if (TRADE.has(name)) { s.classList.add('troca'); if (CRAFT.has(name)) s.append(el('p', 'onde obra')); else if (this.stack.length === 1 && name !== 'equipamento' && name !== 'skills') { const { trade, says } = FOLK[this.who]; s.append(el('p', 'onde', `${trade}<q>${this.fresh ?? says[this.visits.get(this.who)! % says.length]}</q>`)); } s.append(el('div', 'bolsa'), el('div', 'soma')); }
    if (name === 'equipamento') this.drawBag(s); else if (name === 'igreja' || name === 'skills') { s.classList.add('igreja'); this.drawAltar(s); } else if (name === 'diario') this.drawDiary(s); else if (name === 'maestria') this.drawTree(s); else if (TABLES.has(name)) this.drawTable(s); else this.drawList(s, name);
    if (SHOWN.has(name)) { s.classList.add('vitrine'); s.append((this.card = el('div', 'ficha'))); }
    s.append((this.about = el('p', 'sobre')));
    const tips = el('div', 'dica', this.tips());
    tips.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.volta')) this.back(); });
    s.append(tips);
    this.root.append(s);
    this.refresh();
    this.nodes.forEach((n, i) => {
      n.addEventListener('pointermove', () => this.select(i));
      n.addEventListener('click', (e) => { this.select(i); const r = this.rows[i]!; if (r.power) { const vela = (e.target as HTMLElement).closest<HTMLElement>('.vela'); if (vela) r.turn!(vela.classList.contains('acesa') ? -1 : 1); else r.go?.(); } else if (r.turn && (e.target as HTMLElement).closest('.valor')) { const b = n.querySelector('.valor')!.getBoundingClientRect(); r.turn(e.clientX > b.left + b.width / 2 ? 1 : -1); } else r.go?.(); });
    });
    const at = this.at;
    this.at = -1;
    Object.assign(this.shelf, { room: 99, top: 0 });
    this.select(at);
    this.fit();
  }

  /** O caderno: o papel e a capa são desenhados em `paint.ts`; aqui fica o que está escrito. A folha vira quando a escolha passa para outro par de páginas. */
  private readonly open2 = { at: -1, spreads: [] as Spread[], pages: [] as Page[], turning: 0, /** Quando a folha começou a virar, e para que lado. */ flip: -1e6, way: 1 as 1 | -1 };
  private drawDiary(s: HTMLElement): void {
    const { open2: o } = this, { journey: j } = this.host;
    Object.assign(o, { at: -1, flip: -1e6, spreads: spreads(j), pages: leaves(j) });
    const left = el('div', 'pagina esquerda', '<h2></h2>'), right = el('div', 'pagina direita');
    this.nodes = o.pages.map((p) => { const b = el('button', 'nota'); b.dataset.pagina = p.id; if (j.diary.done.includes(p.id)) b.classList.add('fechada'); return b; });
    left.append(...this.nodes, el('div', 'folio'));
    s.append(left, right);
  }
  private readonly sketches = new Icons();
  /** Escreve a página da vez. */
  private jot(): void {
    const { open2: o, screen } = this, { journey: j } = this.host, page = o.pages[this.at], right = screen?.querySelector('.direita');
    if (!screen || !right || !page) return;
    const k = o.spreads.findIndex((d) => this.at >= d.from && this.at < d.to), here = o.spreads[k]!;
    if (k !== o.at) {
      if (o.at >= 0) { this.host.leaf(); Object.assign(o, { flip: performance.now(), way: k > o.at ? 1 : -1 }); screen.classList.add('virando'); clearTimeout(o.turning); o.turning = window.setTimeout(() => screen.classList.remove('virando'), 380); }
      o.at = k;
      screen.querySelector('.esquerda h2')!.textContent = here.head;
      screen.querySelector('.folio')!.textContent = o.spreads.length > 1 ? `${k + 1} de ${o.spreads.length}` : '';
      this.nodes.forEach((n, i) => n.classList.toggle('fora', i < here.from || i >= here.to));
    }
    const html = note(j, page);
    if (right.getAttribute('data-html') !== html) {
      right.setAttribute('data-html', html);
      right.innerHTML = html;
      right.append(Object.assign(this.sketches.of(page.art, 7.4, REM(), devicePixelRatio || 1), { className: 'rabisco' }));
    }
  }

  /** A igreja: o que alguém pediu, o nível com o fio de luz, e os dez poderes em duas colunas, com as velas de cada um. O fogo está em `altar.ts`. */
  private readonly altar = new Altar();
  private drawAltar(s: HTMLElement): void {
    const box = el('nav', 'altar'), powers = el('div', 'dotes');
    this.nodes = this.rows.map((r) => {
      if (r.power) return el('button', 'dote', `<span class="sinal"></span><b class="gotica">${r.name}</b><span class="velas">${'<i class="vela"></i>'.repeat(TOP_SKILL)}</span>`);
      if (r.mid) return el('button', 'degrau', `<span class="gotica numero"></span><b class="gotica">${r.name}</b><span class="valor"></span><span class="linha-de-luz"></span>`);
      return el('button', 'linha', `<span class="gotica">${r.name}</span><span class="valor"></span>`);
    });
    this.nodes.forEach((n) => (n.classList.contains('dote') ? powers : box).append(n));
    box.append(el('p', 'pontos'), powers);
    s.append(box);
    this.altar.hang(s);
  }

  private drawList(s: HTMLElement, name: ScreenName): void {
    const box = el('nav', 'lista');
    this.nodes = this.rows.map((r, i) => { const b = el('button', 'item', `<b class="gotica">${r.name}</b>`); b.style.cssText = `--i:${i};left:${name === 'pausa' ? 0 : LIST_X[i % LIST_X.length]}rem;top:${i * (name === 'pausa' ? HUNG_PITCH : pitch(this.rows.length))}rem`; return b; });
    box.append(...this.nodes);
    if (name === 'titulo') s.append(el('p', 'lema', `a foice, a lua e o inverno · versão ${version}`));
    else if (name !== 'pausa') s.classList.add('fim');
    s.append(box);
  }
  private drawTable(s: HTMLElement): void {
    const box = el('nav', 'tabela');
    this.nodes = this.rows.map((r, i) => { const b = el('button', 'linha', `<span class="gotica">${r.name}</span>${r.mid ? '<span class="meio"></span>' : ''}<span class="valor"></span>`); b.style.setProperty('--i', String(i)); return b; });
    const roll = el('div', 'rolo');
    roll.append(...this.nodes);
    box.append(roll);
    // A roda anda pela lista, linha a linha.
    box.addEventListener('wheel', (e) => { const n = this.rows.length, i = this.at + Math.sign(e.deltaY); if (i >= 0 && i < n) this.select(i); }, { passive: true });
    s.append(box);
  }
  /** Quantas linhas cabem de cada vez, e qual é a primeira à vista. A explicação embaixo é sagrada: a lista rola em vez de passar por cima dela. */
  private readonly shelf = { room: 99, top: 0 };
  /** Mede quanto espaço há entre o alto da lista e a explicação mais comprida que ela tem. */
  fit(): void {
    const box = this.screen?.querySelector<HTMLElement>('.tabela'), { about } = this, first = this.nodes[0];
    if (!box || !about || !first || this.now === 'lanterna' || this.now === 'diario') return;
    const was = about.textContent, line = first.offsetHeight;
    let top = Infinity;
    for (const r of this.rows) { about.textContent = typeof r.about === 'string' ? r.about : r.about(); top = Math.min(top, about.offsetTop); }
    about.textContent = was;
    const n = this.rows.length, free = top - box.offsetTop - 1.1 * REM(), all = Math.floor(free / line);
    // Rolando, uma linha a menos: é onde fica o aviso de que há mais.
    this.shelf.room = all >= n ? n : Math.max(3, Math.floor((free - 1.2 * REM()) / line));
    box.style.height = `${this.shelf.room * line}px`;
    this.reveal();
  }
  /** Rola o bastante para a linha escolhida ficar à vista, com a vizinha dela. */
  private reveal(): void {
    const box = this.screen?.querySelector<HTMLElement>('.tabela'), { shelf } = this, n = this.rows.length, line = this.nodes[0]?.offsetHeight ?? 0;
    if (!box || shelf.room >= n) shelf.top = 0;
    else shelf.top = Math.max(0, Math.min(n - shelf.room, Math.max(this.at - shelf.room + 2, Math.min(shelf.top, this.at - 1))));
    if (!box) return;
    this.nodes.forEach((e, i) => e.classList.toggle('longe', i < shelf.top || i >= shelf.top + shelf.room));
    box.classList.toggle('acima', shelf.top > 0);
    box.classList.toggle('abaixo', shelf.top + shelf.room < n);
    (box.firstElementChild as HTMLElement).style.transform = shelf.top ? `translateY(${-shelf.top * line}px)` : '';
  }
  /** A bolsa: três grades de espaços à esquerda, o que está escolhido no meio, e ele à direita, com o que veste em volta. */
  private drawBag(s: HTMLElement): void {
    const shelves = el('nav', 'guarda');
    this.nodes = this.rows.map((r) => { const b = el('button', 'vao', '<span class="conta"></span><span class="marca"></span>'); b.setAttribute('aria-label', r.name); return b; });
    const tabs = el('nav', 'abas');
    this.sheets = TABS.map(([name, zones]) => {
      const sheet = el('div', 'aba fora'), b = el('button', '', name);
      for (const zone of zones) {
        const grid = el('div', zone === 'amuleto' ? 'vaos quatro' : 'vaos');
        this.rows.forEach((r, i) => { if (r.zone === zone) grid.append(this.nodes[i]!); });
        sheet.append(el('p', 'parte', ZONES[zone]), grid);
      }
      b.addEventListener('click', () => { const to = this.rows.findIndex((r) => r.zone === zones[0] && !r.off?.()); this.select(to >= 0 ? to : this.rows.findIndex((r) => r.zone === zones[0])); });
      tabs.append(b);
      shelves.append(sheet);
      return { sheet, b, zones };
    });
    this.sheet = -1;
    const from = this.rows.findIndex((r) => r.zone === 'corpo'), body = el('div', 'corpo');
    PINNED.forEach(([right, y, name], i) => { const pin = el('div', right ? 'lugar direita' : 'lugar'); pin.style.top = `${y}rem`; pin.append(this.nodes[from + i]!, el('span', '', name)); body.append(pin); });
    s.append(tabs, shelves, body);
  }
  /** As abas da bolsa: só a da vez está à vista, e é a de quem está escolhido. */
  private sheets: { sheet: HTMLElement; b: HTMLElement; zones: readonly Zone[] }[] = [];
  private sheet = -1;
  private turnSheet(): void {
    const zone = this.rows[this.at]?.zone, to = zone === 'corpo' ? Math.max(0, this.sheet) : this.sheets.findIndex((t) => t.zones.includes(zone!));
    if (to < 0 || to === this.sheet) return;
    this.sheet = to;
    this.sheets.forEach((t, i) => { t.sheet.classList.toggle('fora', i !== to); t.b.classList.toggle('on', i === to); });
    this.stock();
  }
  /** A árvore: cada botão no galho dele, com quantos já se abriram. Os fios e as estrelas são de `paintTree`. */
  private drawTree(s: HTMLElement): void {
    const box = el('nav', 'ramos');
    this.nodes = (this.rows as (Row & { talent: Talent })[]).map((r) => {
      const { branch, top, after } = TALENTS[r.talent], rung = !after ? 0 : !TALENTS[after].after ? 1 : 2, [x, lean] = LIMBS[branch], b = el('button', 'broto', `<span class="flor"></span><b class="gotica">${r.name}</b><span class="botoes">${'<i></i>'.repeat(top)}</span>`);
      b.style.left = `${x + lean * rung}rem`;
      b.style.top = `${RUNGS[rung]}rem`;
      return b;
    });
    const trunk = el('span', 'tronco');
    Object.assign(trunk.style, { left: `${TRUNK[0]}rem`, top: `${TRUNK[1]}rem` });
    box.append(trunk, ...(Object.keys(BRANCHES) as Branch[]).map((b) => { const n = el('span', 'galho', BRANCHES[b]); n.style.left = `${LIMBS[b][0]}rem`; return n; }), ...this.nodes, el('p', 'pontos'));
    s.append(box);
  }
  /** O que mudou na bolsa desde a última vez: o desenho de cada espaço, a conta, a marca da tecla e os números dele. */
  private stock(): void {
    const rem = REM(), ratio = devicePixelRatio || 1;
    const { zones } = this.sheets[Math.max(0, this.sheet)]!;
    this.rows.forEach((r, i) => {
      // O que está noutra aba só se desenha quando ela abre: são mais de cem amuletos.
      if (r.zone !== 'corpo' && !zones.includes(r.zone!)) return;
      const n = this.nodes[i]!, id = r.item?.() ?? null, old = n.querySelector('canvas'), want = id ? this.icons.of(id, BAG.side - 0.3, rem, ratio) : null, count = r.count?.() ?? 0, tag = r.badge?.() ?? '';
      if (old !== want) { old?.remove(); if (want) n.prepend(want); }
      const conta = n.querySelector('.conta')!, marca = n.querySelector('.marca')!, text = count > 1 ? String(count) : '';
      if (conta.textContent !== text) conta.textContent = text;
      if (marca.innerHTML !== tag) marca.innerHTML = tag;
      n.classList.toggle('apagada', !!r.off?.());
    });
  }
  /** O espaço que ele já pediu uma vez para apagar. Sair da linha desdiz. */
  private sure = -1;
  /** Uma jornada em uma linha: onde parou, o que juntou, e quando. */
  private told(j: Journey): string { return [this.host.place(j), `${j.gifts.length} de 3 dons`, ...(j.when ? [`guardada em ${dated(j.when)}`] : [])].join(' · '); }
  private refresh(): void {
    const write = (e: Element | null | undefined, html: string | undefined) => { if (e && html !== undefined && e.innerHTML !== html) e.innerHTML = html; }, { journey: j } = this.host;
    this.rows.forEach((r, i) => { const n = this.nodes[i]; write(n?.querySelector('.valor'), r.value?.()); write(n?.querySelector('.meio'), r.mid?.()); n?.classList.toggle('apagada', !!r.off?.()); });
    write(this.screen?.querySelector('.bolsa'), coins(j.coins) + sparks(j.sparks));
    if (this.now === 'igreja' || this.now === 'skills') {
      const free = spare(j);
      write(this.screen?.querySelector('.numero'), String(j.level));
      write(this.screen?.querySelector('.pontos'), free ? `<b class="gotica">${free}</b> ${free > 1 ? 'velas para acender' : 'vela para acender'}${this.now === 'skills' ? ', na igreja do Refúgio' : ''}` : 'Cada nível dá uma vela para acender.');
      this.screen?.querySelector('.pontos')?.classList.toggle('tem', free > 0);
      this.rows.forEach((r, i) => { if (r.power) this.nodes[i]!.querySelectorAll('.vela').forEach((v, k) => v.classList.toggle('acesa', k < craftOf(j, r.power!))); });
    }
    if (this.now === 'diario') { const { pages } = this.open2, now = current(j); this.nodes.forEach((n, i) => { write(n, entry(j, pages[i]!)); n.classList.toggle('seguindo', pages[i] === now); }); this.jot(); return; }
    if (this.now === 'maestria') {
      const free = sprouts(j.life);
      write(this.screen?.querySelector('.pontos'), free ? `<b class="gotica">${free}</b> ${free > 1 ? 'brotos para abrir' : 'broto para abrir'}` : 'Cada nível do ofício dá um broto.');
      this.screen?.querySelector('.pontos')?.classList.toggle('tem', free > 0);
      (this.rows as (Row & { talent: Talent })[]).forEach((r, i) => this.nodes[i]!.querySelectorAll('.botoes i').forEach((v, k) => v.classList.toggle('aberto', k < j.life.learned[r.talent])));
    }
    if (this.now && CRAFT.has(this.now)) {
      const line = this.screen?.querySelector('.obra');
      write(line, this.tale?.text ?? { cozinha: 'O que se cozinha em casa é mais forte do que o que se compra.', bancada: 'Ferramenta sobe de nível e não quebra. Amuleto pode quebrar.', maestria: 'O ofício melhora com o que você colhe, planta, cozinha e faz.', plantio: 'O que se planta cresce com o tempo de jogo, com você perto ou longe.' }[this.now as string]!);
      line?.classList.toggle('bom', this.tale?.how === 'bom');
      line?.classList.toggle('mau', this.tale?.how === 'mau');
      write(this.screen?.querySelector('.soma'), `<span>${craftLine(j.life)}</span>`);
    } else if (this.now === 'equipamento') this.stock(); else write(this.screen?.querySelector('.soma'), sums(j));
    this.tell();
  }
  /** Onde fica a vitrine desta tela. */
  private get stand(): { x: number; y: number } { return this.now === 'equipamento' ? BAG_CASE : CASE; }
  /** O que a linha escolhida é. */
  private tell(): void {
    const row = this.rows[this.at];
    if (!this.about || !row) return;
    if (this.now === 'diario') return this.jot();
    const text = typeof row.about === 'string' ? row.about : row.about(), shown = SHOWN.has(this.now!) && row.item ? row.item() : undefined;
    this.about.textContent = shown === undefined ? text : '';
    const stand = this.stand;
    this.host.show(shown ?? null, (stand.x * REM()) / innerWidth, (stand.y * REM()) / innerHeight);
    if (!this.card) return;
    this.card.classList.toggle('on', shown !== undefined);
    if (shown === undefined) return;
    // A primeira linha é a história do item; a segunda, o que fazer com ele.
    const [tale, ...rest] = text.split('\n'), it = shown ? cardOf(shown) : null;
    if (this.now === 'equipamento') {
      const act = row.act?.() ?? '', key = (k: string, what: string) => `<span><kbd>${k}</kbd>${what}</span>`, quick = row.zone === 'despensa' ? key(`${this.pad ? 'X' : this.host.mark(0)}</kbd> <kbd>${this.pad ? 'Y' : this.host.mark(1)}`, 'tecla rápida') : '';
      const card = `<span class="tipo">${it?.type ?? (row.zone === 'corpo' ? 'Lugar livre' : '')}</span><span class="gotica nome">${it?.name ?? row.name}</span>${it ? `<span class="efeito">${it.effect}</span>` : ''}<span class="conto">${tale}</span>${rest.length ? `<span class="resto">${rest.join('\n')}</span>` : ''}<span class="atos">${act ? key(this.pad ? 'A' : 'Enter', act) : ''}${act || (row.count?.() ?? 0) ? quick : ''}</span>`;
      if (this.card.innerHTML !== card) this.card.innerHTML = card;
      this.count(row.trial?.() ?? null);
      return;
    }
    const html = `<span class="tipo">${it?.type ?? row.name}</span><span class="gotica nome">${it?.name ?? 'Vazio'}</span>${it ? `<span class="efeito">${it.effect}</span>` : ''}<span class="conto">${tale}</span><span class="resto">${rest.join('\n')}</span>${row.others ? `<span class="outros">${row.others()}</span>` : ''}`;
    if (this.card.innerHTML !== html) { this.card.innerHTML = html; }
  }
  /** Os números dele, e para onde vão se ele confirmar: em ouro o que sobe, em vermelho o que desce. */
  private count(next: Might | null): void {
    const box = this.screen?.querySelector('.soma'), now = might(this.host.journey);
    if (!box) return;
    const html = `<span><i>nível</i><b>${this.host.journey.level}</b></span>${FIGURES.map(({ name, of, show }) => { const a = of(now), b = next ? of(next) : a, moves = Math.abs(a - b) > 1e-6; return `<span${moves ? ` class="${b > a ? 'sobe' : 'desce'}"` : ''}><i>${name}</i><b>${show(moves ? b : a)}</b>${moves ? `<em>agora ${show(a)}</em>` : ''}</span>`; }).join('')}`;
    if (box.innerHTML !== html) box.innerHTML = html;
  }
  /** Um clarão na linha escolhida, ou um tranco quando não dá. */
  private mark(how: 'feito' | 'nega'): void { this.host.sound(how === 'nega' ? 'nega' : this.now === 'igreja' || this.now === 'maestria' ? 'nivel' : this.now === 'loja' || this.now === 'vender' ? 'compra' : 'confirma'); const n = this.nodes[this.at]; if (!n) return; n.classList.remove('feito', 'nega'); void n.offsetWidth; n.classList.add(how); }

  private select(i: number): void {
    if (i === this.at) return;
    this.sure = -1;
    if (this.doubt) { this.doubt = ''; this.refresh(); }
    if (this.at >= 0) this.host.sound('passaItem');
    this.nodes[this.at]?.classList.remove('on');
    this.at = i;
    const node = this.nodes[i]!;
    node.classList.add('on');
    this.chosen = performance.now();
    if (this.now === 'equipamento') this.turnSheet();
    this.tell();
    this.reveal();
    this.host.look(this.now!);
  }

  /** O espaço mais perto naquela direção: anda pelas grades e passa delas para o corpo. */
  private reach(way: 'cima' | 'baixo' | 'esquerda' | 'direita'): void {
    const mid = (n: HTMLElement) => { const b = n.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] as const; }, [x, y] = mid(this.nodes[this.at]!), flat = way === 'esquerda' || way === 'direita', sign = way === 'direita' || way === 'baixo' ? 1 : -1;
    let best = -1, least = Infinity;
    this.nodes.forEach((n, i) => {
      // O que está noutra aba não tem lugar na tela.
      if (!n.offsetParent) return;
      const [a, b] = mid(n), along = (flat ? a - x : b - y) * sign, off = Math.abs(flat ? b - y : a - x);
      if (i === this.at || along < 4) return;
      const cost = along + off * 2.6;
      if (cost < least) { least = cost; best = i; }
    });
    if (best >= 0) this.select(best);
  }
  private step(s: Step): void {
    if (!this.now) return;
    if ((this.now === 'equipamento' || this.now === 'igreja' || this.now === 'skills' || this.now === 'maestria') && /^(cima|baixo|esquerda|direita)$/.test(s)) return this.reach(s as 'cima');
    const row = this.rows[this.at]!, n = this.rows.length, move = (d: number) => this.select((this.at + d + n) % n);
    if (s === 'cima' || s === 'baixo') move(s === 'cima' ? -1 : 1);
    else if (this.now === 'diario' && (s === 'esquerda' || s === 'direita')) { const { spreads: all, at } = this.open2, to = all[at + (s === 'direita' ? 1 : -1)]; if (to) this.select(to.from); }
    else if (s === 'esquerda' || s === 'direita') { const d = s === 'esquerda' ? -1 : 1; row.turn?.(d); }
    else if (s === 'sim') row.go?.();
    else if (s === 'volta' || (s === 'pausa' && this.hung && this.stack.length === 1)) this.back();
  }
}
