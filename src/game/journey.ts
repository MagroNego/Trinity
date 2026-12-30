/**
 * O que o herói junta e em que se torna: moedas, despojos, amuletos, anéis, armaduras, encaixes da foice, nível e poderes.
 * Só contas, sem tela e sem combate: quem luta lê `might`, e quem vende chama `buy`, `sell` e `wear`.
 */
import { bounty } from './deeds';
import { type Ash, ASH_NAMES, type AshSkill } from './ashes';
import { CRIT, FLASK, type Move, MOVE_NAMES } from './skills';
import { type Diary, freshDiary, locked, restoreDiary } from './diary';
import { CHARM_ITEMS, CHARMS, charmGift, type CharmItemId, charmOf, isCharm, TIERS } from './charms';
import { CRATE, freshLife, lasts, type Life, restoreLife } from './life';
import { type Boon, type Dish, type Good, GOODS, isGood, LARDER, PANTRY } from './pantry';
import type { FoeKind } from './place';
import type { Spell } from './rules';

// ------------------------------------------------------------------------------------------------------------ despojos

/** A raridade, do que se acha em todo canto ao que quase ninguém viu. */
export const RANKS = ['comum', 'incomum', 'rara', 'epica', 'lendaria'] as const;
export type Rank = (typeof RANKS)[number];
export const RANK_NAMES: Readonly<Record<Rank, string>> = { comum: 'Comum', incomum: 'Incomum', rara: 'Rara', epica: 'Épica', lendaria: 'Lendária' };

export type Loot = 'retalho' | 'ponta' | 'placa' | 'presa' | 'galhada' | 'couro' | 'brasa' | 'gota' | 'geada' | 'casca' | 'semente' | 'escama' | 'medula' | 'adamantita' | 'pluma' | 'selo' | 'navalha' | 'trufa' | 'engrenagem' | 'valvula' | 'insignia' | 'fuligem' | 'pavio' | 'farpa' | 'miolo' | 'cartinha' | 'carvao' | 'cisco';
export const LOOT: Readonly<Record<Loot, { name: string; many: string; price: number; rank: Rank; about: string }>> = {
  retalho: { name: 'Retalho de estandarte', many: 'Retalhos de estandarte', price: 6, rank: 'comum', about: 'Pano da bandeira dos soldados. A Mirela aproveita o cobre da borda.' },
  ponta: { name: 'Ponta de lança', many: 'Pontas de lança', price: 9, rank: 'comum', about: 'Da lança de um soldado. O Bastião derrete.' },
  placa: { name: 'Placa rachada', many: 'Placas rachadas', price: 22, rank: 'incomum', about: 'Ferro de armadura. Os brutos vestem, e os breus engolem.' },
  presa: { name: 'Presa de lobo', many: 'Presas de lobo', price: 8, rank: 'comum', about: 'De qualquer lobo. Noa faz pedras de foice com ela.' },
  galhada: { name: 'Ponta de galhada', many: 'Pontas de galhada', price: 12, rank: 'comum', about: 'Chifre de cervo. Como o outono não acabava, ele nunca caía, e cresceu demais.' },
  couro: { name: 'Couro de urso', many: 'Couros de urso', price: 48, rank: 'incomum', about: 'Grosso e pesado. O Bastião faz casaco com ele.' },
  brasa: { name: 'Brasa mansa', many: 'Brasas mansas', price: 26, rank: 'incomum', about: 'Fogo do chifre dos cervos do Bosque. Não apaga nunca.' },
  gota: { name: 'Gota parada', many: 'Gotas paradas', price: 34, rank: 'incomum', about: 'Água da chuva da vila, que parou no pelo de um bicho e não cai mais.' },
  geada: { name: 'Lasca de geada', many: 'Lascas de geada', price: 40, rank: 'incomum', about: 'Gelo que se junta nos bichos da neve. Não derrete nem perto do fogo.' },
  casca: { name: 'Casca que anda', many: 'Cascas que andam', price: 24, rank: 'incomum', about: 'De uma árvore que anda. Se deixar no chão, ela foge.' },
  semente: { name: 'Semente cantada', many: 'Sementes cantadas', price: 60, rank: 'rara', about: 'O druida cantava com ela na boca. Ainda dá para ouvir a música.' },
  escama: { name: 'Escama de atlante', many: 'Escamas de atlante', price: 36, rank: 'incomum', about: 'Do povo que morava no riacho. Não enferruja.' },
  medula: { name: 'Medula de gigante', many: 'Medulas de gigante', price: 140, rank: 'rara', about: 'Osso de gigante. Flutua: segure firme.' },
  adamantita: { name: 'Lasca de adamantita', many: 'Lascas de adamantita', price: 260, rank: 'epica', about: 'O metal mais duro que existe. Vem do fundo da mina.' },
  pluma: { name: 'Pluma de prata', many: 'Plumas de prata', price: 160, rank: 'epica', about: 'Caiu das asas da Valquíria.' },
  navalha: { name: 'Dente de javali', many: 'Dentes de javali', price: 15, rank: 'comum', about: 'Curvo e afiado dos dois lados. Os caçadores chamam de navalha.' },
  trufa: { name: 'Trufa do brejo', many: 'Trufas do brejo', price: 52, rank: 'incomum', about: 'O javali cava para achar. A Benta compra qualquer quantidade.' },
  engrenagem: { name: 'Engrenagem', many: 'Engrenagens', price: 16, rank: 'incomum', about: 'De uma máquina do Ferro-Velho. Se soprar, ela ainda gira.' },
  valvula: { name: 'Válvula de latão', many: 'Válvulas de latão', price: 64, rank: 'rara', about: 'Segura o vapor. Sem ela, a máquina explode.' },
  insignia: { name: 'Etiqueta de mala', many: 'Etiquetas de mala', price: 84, rank: 'rara', about: 'De alguém que tentou sair de Montferraz. O nome está escrito atrás, e ainda dá para ler.' },
  fuligem: { name: 'Fuligem', many: 'Punhados de fuligem', price: 18, rank: 'incomum', about: 'O que sobra de um obscuro. Não suja a mão: a mão é que some um pouco onde ela encosta.' },
  pavio: { name: 'Pavio apagado', many: 'Pavios apagados', price: 240, rank: 'epica', about: 'O Apagador guardava um de cada poste. Se soprar, ele acende.' },
  cartinha: { name: 'Carta de criança', many: 'Cartas de criança', price: 42, rank: 'incomum', about: 'Estava no peito de um boneco de neve. O desenho é de quem ainda estava aprendendo a segurar o lápis.' },
  carvao: { name: 'Carvão aceso', many: 'Carvões acesos', price: 54, rank: 'incomum', about: 'Dos fornos da montanha. Continua aceso no bolso, e não queima o pano.' },
  cisco: { name: 'Cisco de estrela', many: 'Ciscos de estrela', price: 82, rank: 'rara', about: 'Cai de um homúnculo quando ele se desfaz. É frio e não apaga.' },
  farpa: { name: 'Lasca viva', many: 'Lascas vivas', price: 46, rank: 'incomum', about: 'Madeira da Derrubada, com um fio vermelho por dentro. É quente. Encoste no ouvido: ela bate.' },
  miolo: { name: 'Miolo do toco', many: 'Miolos do toco', price: 420, rank: 'epica', about: 'Bateu por trinta anos. Agora é só madeira.' },
  selo: { name: 'Selo da torre', many: 'Selos da torre', price: 70, rank: 'rara', about: 'Cada guardião da Torre de Babel tem um.' },
};
export const LOOTS = Object.keys(LOOT) as readonly Loot[];
/** O que cada um deixa: moedas, centelhas, a chance de um despojo e, às vezes, algo mais raro no lugar dele. */
export interface Spoil { readonly coins: number; readonly sparks: number; readonly loot: Loot; readonly chance: number; readonly rare?: readonly [loot: Loot, chance: number]; /** Quantos despojos de uma vez. */ readonly count?: number }
export const SPOILS: Readonly<Record<FoeKind, Spoil>> = {
  guerreiro: { coins: 4, sparks: 10, loot: 'retalho', chance: 0.45 },
  lanceiro: { coins: 5, sparks: 12, loot: 'ponta', chance: 0.45 },
  bruto: { coins: 14, sparks: 34, loot: 'placa', chance: 0.8 },
  lobo: { coins: 1, sparks: 9, loot: 'presa', chance: 0.4 },
  encharcado: { coins: 2, sparks: 12, loot: 'presa', chance: 0.45, rare: ['gota', 0.08] },
  glacial: { coins: 2, sparks: 14, loot: 'presa', chance: 0.55, rare: ['geada', 0.08] },
  cervo: { coins: 2, sparks: 17, loot: 'galhada', chance: 0.55, rare: ['brasa', 0.16] },
  'cervo-chuva': { coins: 3, sparks: 21, loot: 'galhada', chance: 0.6, rare: ['gota', 0.18] },
  'cervo-neve': { coins: 3, sparks: 25, loot: 'galhada', chance: 0.65, rare: ['geada', 0.2] },
  urso: { coins: 5, sparks: 52, loot: 'couro', chance: 0.8, rare: ['brasa', 0.12] },
  'urso-chuva': { coins: 6, sparks: 62, loot: 'couro', chance: 0.85, rare: ['gota', 0.25] },
  'urso-neve': { coins: 7, sparks: 74, loot: 'couro', chance: 0.9, rare: ['geada', 0.28] },
  'lobo-veio': { coins: 3, sparks: 24, loot: 'presa', chance: 0.55, rare: ['adamantita', 0.008] },
  'urso-veio': { coins: 10, sparks: 92, loot: 'couro', chance: 0.9, rare: ['adamantita', 0.07] },
  dragao: { coins: 420, sparks: 1500, loot: 'adamantita', chance: 1, count: 3 },
  druida: { coins: 9, sparks: 48, loot: 'semente', chance: 0.32 },
  atlante: { coins: 8, sparks: 34, loot: 'escama', chance: 0.38, rare: ['gota', 0.08] },
  mareante: { coins: 14, sparks: 70, loot: 'escama', chance: 0.55, rare: ['gota', 0.3] },
  gigante: { coins: 90, sparks: 300, loot: 'medula', chance: 0.6 },
  leviata: { coins: 380, sparks: 1150, loot: 'escama', chance: 1, count: 8 },
  pomareiro: { coins: 520, sparks: 1700, loot: 'medula', chance: 1, count: 6 },
  javali: { coins: 3, sparks: 30, loot: 'navalha', chance: 0.5, rare: ['trufa', 0.12] },
  'javali-velho': { coins: 8, sparks: 84, loot: 'navalha', chance: 1, count: 2, rare: ['trufa', 0.4] },
  mula: { coins: 9, sparks: 68, loot: 'engrenagem', chance: 0.9, count: 2, rare: ['valvula', 0.14] },
  guarda: { coins: 6, sparks: 26, loot: 'engrenagem', chance: 0.36, rare: ['valvula', 0.025] },
  alferes: { coins: 22, sparks: 74, loot: 'insignia', chance: 0.5 },
  mancha: { coins: 3, sparks: 13, loot: 'fuligem', chance: 0.4 },
  vulto: { coins: 6, sparks: 26, loot: 'fuligem', chance: 0.55, rare: ['insignia', 0.12] },
  estaca: { coins: 10, sparks: 44, loot: 'fuligem', chance: 0.8, count: 2, rare: ['insignia', 0.16] },
  breu: { coins: 18, sparks: 66, loot: 'placa', chance: 0.85, rare: ['insignia', 0.3] },
  apagador: { coins: 460, sparks: 1600, loot: 'pavio', chance: 1, count: 3, rare: ['insignia', 0.5] },
  lenhador: { coins: 8, sparks: 46, loot: 'farpa', chance: 0.42 },
  boneco: { coins: 0, sparks: 0, loot: 'retalho', chance: 0 },
  golem: { coins: 16, sparks: 96, loot: 'cartinha', chance: 0.6, rare: ['geada', 0.3] }, nevao: { coins: 4, sparks: 30, loot: 'cartinha', chance: 0.16 }, malho: { coins: 14, sparks: 52, loot: 'carvao', chance: 0.4, rare: ['placa', 0.3] }, foleiro: { coins: 12, sparks: 42, loot: 'carvao', chance: 0.32 },
  serpentario: { coins: 900, sparks: 4200, loot: 'cisco', chance: 1, count: 6 },
  gemeos: { coins: 6, sparks: 58, loot: 'cisco', chance: 0.26 }, escorpiao: { coins: 10, sparks: 94, loot: 'cisco', chance: 0.46, rare: ['fuligem', 0.4] }, sagitario: { coins: 6, sparks: 54, loot: 'cisco', chance: 0.26 },
  cientista: { coins: 0, sparks: 0, loot: 'selo', chance: 0 },
  // Um herdeiro não cai: o que ele deixa é a força da terra, e essa vai para a lanterna.
  'herdeiro-outono': { coins: 0, sparks: 0, loot: 'fuligem', chance: 0 }, 'herdeira-chuva': { coins: 0, sparks: 0, loot: 'fuligem', chance: 0 }, 'herdeiro-neve': { coins: 0, sparks: 0, loot: 'fuligem', chance: 0 },
  'mestre-lanca': { coins: 90, sparks: 240, loot: 'selo', chance: 1 }, 'mestre-facas': { coins: 130, sparks: 340, loot: 'selo', chance: 1 }, 'mestre-arco': { coins: 170, sparks: 440, loot: 'selo', chance: 1 },
  'mestre-mangual': { coins: 220, sparks: 560, loot: 'selo', chance: 1 }, 'mestre-montante': { coins: 300, sparks: 760, loot: 'selo', chance: 1, count: 2 },
  toco: { coins: 480, sparks: 2600, loot: 'miolo', chance: 1 },
  arvore: { coins: 6, sparks: 66, loot: 'casca', chance: 0.5 },
  andarilho: { coins: 16, sparks: 130, loot: 'casca', chance: 0.7, rare: ['semente', 0.1] },
  anciao: { coins: 44, sparks: 330, loot: 'casca', chance: 1, count: 2, rare: ['semente', 0.3] },
};

// ----------------------------------------------------------------------------------------------------- o que se compra

export type Kind = 'amuleto' | 'anel' | 'armadura' | 'encaixe';
/** Quantos de cada tipo se usam ao mesmo tempo. */
export const SLOTS: Readonly<Record<Kind, number>> = { amuleto: 1, anel: 2, armadura: 1, encaixe: 2 };
/** O que um item muda. Frações somam: 0,1 é 10%. */
export interface Gift {
  /** Dano de tudo. */ power?: number;
  /** Quanto do dano recebido não chega. */ guard?: number;
  life?: number;
  /** Lua ganha por acerto e por inimigo caído. */ moon?: number;
  /** Vida que volta a cada inimigo caído. */ thirst?: number;
  /** Dano do contra-ataque. */ riposte?: number;
  /** Dano das skills. */ magic?: number;
  /** Investidas emendadas a mais. */ links?: number;
  /** Quanto as skills batem a mais na postura. */ heavy?: number;
  /** Chance de golpe crítico a mais. */ crit?: number;
}
export interface Item extends Gift { id: string; kind: Kind; name: string; about: string; price: number; /** Despojos que o artesão pede, além das moedas. */ needs?: Partial<Record<Loot, number>>; /** Não se vende: só se acha numa arca. */ found?: true; /** Quem faz e vende mora em Montferraz, ou em Crowford, e não no Refúgio. */ city?: true | 'crowford' }
export const ITEMS = [
  { id: 'dente', kind: 'amuleto', name: 'Dente de corvo', about: 'Um colar simples. Deixa os golpes mais fortes.', price: 220, power: 0.1 },
  { id: 'ambar', kind: 'amuleto', name: 'Âmbar do outono', about: 'Tem uma folha presa dentro.', price: 1000, needs: { retalho: 14 }, power: 0.22 },
  { id: 'galho', kind: 'amuleto', name: 'Galho em brasa', about: 'Chifre de cervo com o fogo ainda aceso na ponta.', price: 2100, needs: { galhada: 14, brasa: 4 }, power: 0.3, crit: 0.04 },
  { id: 'estilhaco', kind: 'amuleto', name: 'Estilhaço do trono', about: 'Um pedaço do gelo da arena da Valquíria.', price: 3900, needs: { pluma: 2, ponta: 20 }, power: 0.38, magic: 0.1 },
  { id: 'lasca', kind: 'amuleto', name: 'Lasca que respira', about: 'Um pedaço do dragão. Bate junto com o seu coração.', price: 6800, needs: { adamantita: 4, semente: 3 }, power: 0.44, crit: 0.05 },
  { id: 'botao', kind: 'amuleto', name: 'Olho de botão', about: 'Era o olho do espantalho. Foi a Firmina que costurou.', price: 900, found: true, power: 0.2, crit: 0.06 },
  { id: 'caroco', kind: 'amuleto', name: 'Caroço do pomar', about: 'Semente de uma maçã gigante. Deixa a foice mais leve de erguer.', price: 8200, needs: { medula: 10, brasa: 3 }, power: 0.5, heavy: 0.2 },
  { id: 'cobre', kind: 'anel', name: 'Anel de cobre', about: 'Esquenta antes de um golpe chegar.', price: 190, guard: 0.07 },
  { id: 'sal', kind: 'anel', name: 'Anel de sal', about: 'Você perde menos vida a cada golpe.', price: 900, needs: { ponta: 12 }, guard: 0.12 },
  { id: 'argola', kind: 'anel', name: 'Argola do ralo', about: 'Fechava um cano no fundo da Cisterna.', price: 2000, found: true, guard: 0.13, moon: 0.3 },
  { id: 'orvalho', kind: 'anel', name: 'Anel de orvalho', about: 'Uma gota de chuva que nunca cai, presa num anel.', price: 2300, needs: { gota: 6 }, guard: 0.14, moon: 0.2 },
  { id: 'vigilia', kind: 'anel', name: 'Anel da vigília', about: 'Feito para quem fica de guarda a noite inteira.', price: 3400, needs: { placa: 12, selo: 2 }, guard: 0.18, life: 15 },
  { id: 'capataz', kind: 'anel', name: 'Anel do capataz', about: 'Era do chefe dos mineiros. Por dentro está escrito: não contem a ninguém.', price: 3000, found: true, guard: 0.15, power: 0.08 },
  { id: 'alianca', kind: 'anel', name: 'Aliança do Cobrador', about: 'Feita com as alianças de quem pagou para passar. Está sempre quente.', price: 3600, found: true, guard: 0.2, power: 0.1 },
  { id: 'enxerto', kind: 'anel', name: 'Anel de enxerto', about: 'Um galho vivo do pomar, em volta do dedo.', price: 4300, found: true, guard: 0.21, life: 20 },
  { id: 'viagem', kind: 'armadura', name: 'Couro de viagem', about: 'Leve, não atrapalha o braço.', price: 320, life: 25 },
  { id: 'lamelar', kind: 'armadura', name: 'Lamelar azulado', about: 'Placas pequenas, costuradas uma a uma.', price: 1400, needs: { placa: 10 }, life: 50, guard: 0.06 },
  { id: 'musgo', kind: 'armadura', name: 'Pele de urso', about: 'Couro de urso, com o musgo ainda vivo.', price: 2600, needs: { couro: 8, placa: 6 }, life: 70, guard: 0.08 },
  { id: 'noturna', kind: 'armadura', name: 'Couraça noturna', about: 'Placa inteira, pintada de preto.', price: 4800, needs: { placa: 24, selo: 5 }, life: 85, guard: 0.12 },
  { id: 'cerne', kind: 'armadura', name: 'Cota de cerne', about: 'Feita de árvore que anda. De manhã ela nunca está onde você deixou.', price: 5400, needs: { casca: 14, couro: 4 }, life: 100, guard: 0.13 },
  { id: 'escamada', kind: 'armadura', name: 'Cota de escamas', about: 'Feita com escama de atlante. Está sempre um pouco molhada.', price: 5800, needs: { escama: 18, gota: 4 }, life: 108, guard: 0.12, moon: 0.15 },
  { id: 'inverno', kind: 'armadura', name: 'Manto do inverno', about: 'Pelo de urso branco. Por dentro é quente.', price: 6200, needs: { couro: 14, geada: 4 }, life: 115, guard: 0.1 },
  { id: 'veio', kind: 'armadura', name: 'Couraça do veio', about: 'Feita de adamantita, a armadura mais dura que existe.', price: 9400, needs: { adamantita: 6, placa: 14 }, life: 130, guard: 0.16 },
  { id: 'eco', kind: 'encaixe', name: 'Eco', about: 'O contra-ataque acerta duas vezes.', price: 780, needs: { ponta: 8 }, riposte: 0.5 },
  { id: 'sede', kind: 'encaixe', name: 'Sede', about: 'Cada caído devolve um pouco de vida.', price: 840, needs: { presa: 12 }, thirst: 4 },
  { id: 'mare', kind: 'encaixe', name: 'Maré', about: 'A lua enche mais depressa a cada golpe.', price: 980, needs: { retalho: 12, ponta: 6 }, moon: 0.4 },
  { id: 'vendaval', kind: 'encaixe', name: 'Vendaval', about: 'Mais uma investida antes do descanso.', price: 1700, needs: { placa: 8 }, links: 1 },
  { id: 'bigorna', kind: 'encaixe', name: 'Bigorna', about: 'A guarda dos inimigos quebra mais rápido.', price: 1500, needs: { placa: 10 }, heavy: 0.3 },
  { id: 'zenite', kind: 'encaixe', name: 'Zênite', about: 'As skills queimam mais forte.', price: 2400, needs: { selo: 4 }, magic: 0.3 },
  { id: 'galope', kind: 'encaixe', name: 'Galope', about: 'O golpe fica pesado como o de quem vem correndo.', price: 1900, needs: { galhada: 12, presa: 8 }, power: 0.08, heavy: 0.2 },
  { id: 'cantiga', kind: 'encaixe', name: 'Cantiga', about: 'Ela canta sozinha. Cada inimigo que cai devolve vida e lua.', price: 3000, needs: { semente: 5 }, thirst: 5, moon: 0.25 },
  { id: 'picareta', kind: 'encaixe', name: 'Ponta de picareta', about: 'De um mineiro que passou três anos batendo no mesmo lugar.', price: 3000, found: true, heavy: 0.35, crit: 0.06 },
  { id: 'sabao', kind: 'encaixe', name: 'Sabão de cinza', about: 'Da Lavadeira. Tira qualquer mancha.', price: 2400, found: true, thirst: 6, magic: 0.12 },
  { id: 'concha', kind: 'encaixe', name: 'Concha muda', about: 'Do leviatã da Cisterna. Encoste no ouvido, e não se ouve nada.', price: 2800, found: true, magic: 0.2, moon: 0.2 },
  { id: 'tesoura', kind: 'encaixe', name: 'Tesoura de poda', about: 'Do Pomareiro, o gigante que ensinou todo mundo a podar.', price: 3200, found: true, power: 0.1, crit: 0.08 },
  { id: 'pressagio', kind: 'encaixe', name: 'Presságio', about: 'Um corvo avisa a hora certa de bater.', price: 2000, needs: { presa: 18, ponta: 10 }, crit: 0.15 },
  // As peças de Montferraz. Nenhuma é melhor em tudo que uma do Refúgio: cada uma puxa para outro lado, e `tests/unit/gear.test.ts` cobra isso.
  { id: 'ponteiro', kind: 'amuleto', city: true, name: 'Ponteiro parado', about: 'Do relógio antigo da torre. Marca sempre a mesma hora.', price: 2700, needs: { engrenagem: 10, valvula: 1 }, power: 0.3, riposte: 0.4 },
  { id: 'colar', kind: 'amuleto', city: true, name: 'Colar de navalhas', about: 'Oito dentes de javali num cordão. Faz barulho quando você corre.', price: 3400, needs: { navalha: 18, trufa: 2 }, power: 0.34, thirst: 3 },
  { id: 'mola', kind: 'anel', city: true, name: 'Anel de mola', about: 'Aperta o dedo na hora do golpe, e empurra junto.', price: 2150, needs: { engrenagem: 8 }, guard: 0.13, heavy: 0.15 },
  { id: 'sinete', kind: 'anel', city: true, name: 'Anel de etiqueta', about: 'O cobre da etiqueta de uma mala. Tem um nome por dentro.', price: 3200, needs: { insignia: 3, fuligem: 12 }, guard: 0.17, power: 0.06 },
  { id: 'avental', kind: 'armadura', city: true, name: 'Avental de caldeireiro', about: 'Couro de javali com placas de cobre. Aguenta fogo e pancada.', price: 3500, needs: { navalha: 12, engrenagem: 6 }, life: 76, guard: 0.1 },
  { id: 'casaca', kind: 'armadura', city: true, name: 'Casaca de gala', about: 'Estava dobrada numa mala que nunca chegou. A Dalva pôs placa por baixo.', price: 5200, needs: { insignia: 5, placa: 14 }, life: 94, guard: 0.11, crit: 0.05 },
  { id: 'mecha', kind: 'anel', city: true, name: 'Anel de pavio', about: 'O pavio de um poste, trançado. Na mão de quem leva a lanterna, acende sozinho.', price: 4300, needs: { pavio: 2, fuligem: 14 }, guard: 0.21, moon: 0.12 },
  { id: 'negrume', kind: 'encaixe', city: true, name: 'Negrume', about: 'Um pedaço de escuro preso no vidro. Às vezes a foice corta antes de você decidir.', price: 3900, needs: { fuligem: 24, pavio: 1 }, power: 0.09, crit: 0.1 },
  { id: 'pistao', kind: 'encaixe', city: true, name: 'Pistão', about: 'Empurra a lâmina no fim do golpe.', price: 2700, needs: { engrenagem: 12, valvula: 1 }, magic: 0.18, heavy: 0.2 },
  { id: 'apito', kind: 'encaixe', city: true, name: 'Apito de vapor', about: 'Apita quando a foice acha o ponto fraco. A lua escuta.', price: 2900, needs: { valvula: 2, navalha: 8 }, moon: 0.25, crit: 0.09 },
  // As do Amparo: duas, e nenhuma se compra antes de alguém ensinar.
  { id: 'fitinha', kind: 'anel', city: true, name: 'Fita azul', about: 'Um pedaço da fita da Inês, com laço. O laço está torto, e está ótimo.', price: 3300, needs: { farpa: 8 }, guard: 0.175, thirst: 2 },
  { id: 'machadada', kind: 'encaixe', city: true, name: 'Última machadada', about: 'O fio do machado do Anselmo. Só servia para terminar uma coisa.', price: 3600, needs: { farpa: 14, placa: 6 }, power: 0.12, heavy: 0.18 },
  // Os do Ciro, em Crowford. Pedem o que só há na neve de lá, e são os mais fortes de cada tipo.
  { id: 'louco', kind: 'amuleto', city: 'crowford', name: 'A carta do Louco', about: 'A que você tirou no portão. O Ciro passou verniz e pôs um cisco de estrela atrás.', price: 9600, needs: { cartinha: 10, cisco: 10 }, power: 0.54, crit: 0.08 },
  { id: 'carvoeiro', kind: 'anel', city: 'crowford', name: 'Anel de carvão', about: 'Um carvão da montanha preso em ferro. Esquenta o dedo e não queima.', price: 5600, needs: { carvao: 14 }, guard: 0.215, power: 0.06 },
  { id: 'minuto', kind: 'anel', city: 'crowford', name: 'Anel do minuto', about: 'Tem uma frase gravada por dentro. O Ciro não conta de quem é.', price: 7400, needs: { cisco: 14, cartinha: 4 }, guard: 0.24, crit: 0.08, moon: 0.15 },
  { id: 'luneta', kind: 'encaixe', city: 'crowford', name: 'Lente da Iolanda', about: 'A quarta lente. Está boa, como as outras três.', price: 5200, needs: { cartinha: 8, carvao: 4 }, crit: 0.18, power: 0.08 },
  { id: 'estrelado', kind: 'armadura', city: 'crowford', name: 'Casaco de professor', about: 'Pano grosso, com um cisco de estrela em cada botão. Dizem que quem veste não se perde.', price: 11200, needs: { cisco: 16, carvao: 10 }, life: 134, guard: 0.13, magic: 0.15 },
] as const satisfies readonly Item[];
/** O que tem lugar certo: loja ou arca. Os outros amuletos caem na caça ou saem da bancada, e estão em `charms.ts`. */
export type GearId = (typeof ITEMS)[number]['id'];
export type ItemId = GearId | CharmItemId;
const asItem = (id: CharmItemId): Item => { const c = charmOf(id), { name, about, price } = CHARMS[c.id]; return { id, kind: 'amuleto', name: c.tier ? `${name} ${TIERS[c.tier]}` : name, about, price, found: true, ...charmGift(c.id, c.tier) }; };
const EVERY: ReadonlyMap<ItemId, Item> = new Map<ItemId, Item>([...ITEMS.map((i) => [i.id, i] as const), ...CHARM_ITEMS.map((id) => [id, asItem(id)] as const)]);
/** Tudo o que se veste, na ordem em que as listas mostram. */
export const WEARABLE: readonly ItemId[] = [...EVERY.keys()];
export const itemOf = (id: ItemId): Item => EVERY.get(id)!;

// ------------------------------------------------------------------------------------------------------ nível e poderes

export const TOP_LEVEL = 30;
/** Cada poder vai até aqui. O primeiro nível já vem com ele. */
export const TOP_SKILL = 5;
/** O que mais se aprende na igreja, além das magias. */
export type Skill = Spell | 'foice' | 'aparo' | Exclude<Move, 'reversa'>;
export const SKILLS = ['foice', 'aparo', 'encalco', 'chute', 'preamar', 'condensacao', 'colheita', 'caca', 'marca', 'vazante'] as const satisfies readonly Skill[];
/** As magias de antes das nove skills. Não se aprendem mais: quem gastou pontos nelas os tem de volta. */
const OLD_SKILLS = ['crescente', 'constelacao', 'eclipse', 'encanto', 'lua'] as const satisfies readonly Skill[];
const ALL_SKILLS: readonly Skill[] = [...SKILLS, ...OLD_SKILLS];
/** Quanto cada nível acima do primeiro acrescenta. */
export const PER_LEVEL = { life: 6, power: 0.05 } as const;
/**
 * O que cada ponto da igreja dá. A régua é uma só: um ponto rende uns 3% na luta, em qualquer lugar em que se ponha. Por isso a skill que mais fere sobe menos por
 * ponto e a que menos fere sobe mais, e as que não vivem de dano recebem outra coisa. `tests/unit/church.test.ts` cobra isso.
 */
export const PER_SKILL = {
  /** Dano e descanso das magias de antes das nove skills. */
  spell: 0.22, rest: 0.07,
  /** Ceifa: o fio, que vale para tudo o que a foice faz. */
  blade: 0.035,
  /** Dano de cada skill. A colheita e a volta dela sobem juntas. O chute e a marca não sobem por aqui. */
  move: { encalco: 0.3, chute: 0, preamar: 0.22, condensacao: 0.13, colheita: 0.08, reversa: 0.08, caca: 0.14, marca: 0, vazante: 0.22 } as Readonly<Record<Move, number>>,
  /** Aparar: segundos a mais na janela, contra-ataque, e a lua que a guarda deixa de custar. */
  window: 0.02, riposte: 0.18, guard: 0.75,
  /** Encalço: a lua que volta quando ele acerta. Chute: chance de crítico a mais enquanto a mão está firme. Preamar: o que quem está no ar leva a mais. */
  refund: 2, keen: 0.07, air: 0.05,
  /** Marca: quanto mais ela enfraquece, e quanto dura a mais. Vazante: segundos a mais no chão. Caça: quanto mais depressa ela enche. */
  weak: 0.08, long: 0.1, fall: 0.15, brisk: 0.1,
  /** Do quarto nível em diante a colheita de volta devolve vida. */
  leech: 0.04, leechFrom: 3,
} as const;
/** O que a igreja ensina a quem tem o Ashband: o toque, que é o ataque dele e vale para tudo o que ele faz, e as oito skills. O aparo é o mesmo das duas armas. */
export const ASH_SKILLS: readonly AshSkill[] = ['toque', ...ASH_NAMES];
/** A mesma régua da foice: um ponto rende uns 3% na luta. As brasas sobem o crítico delas; a esfera, o que ela atira; as outras, o dano. */
export const PER_ASH: Readonly<Record<AshSkill, number>> = { toque: 0.035, punhado: 0.28, brasas: 0.45, estalo: 0.09, rajada: 0.28, roda: 0.17, flecha: 0.32, esfera: 0.28, salto: 0.25 };
/** Centelhas para sair do nível `level`. */
export const toNext = (level: number): number => Math.round(92 * level ** 1.66);

export interface Journey {
  coins: number;
  /** Centelhas: a moeda da igreja. */
  sparks: number;
  level: number;
  skills: Record<Skill, number>;
  /** Os pontos do Ashband. São os mesmos do nível, repartidos à parte: trocar de arma não custa nada. */
  ash: Record<AshSkill, number>;
  /** Ele já tem o anel, e qual das duas armas está na mão. */
  ring: boolean;
  weapon: 'foice' | 'anel';
  bag: Record<Loot, number>;
  owned: ItemId[];
  worn: ItemId[];
  /** Quantos tem de cada amuleto que cai ou que se faz: destes, pode haver mais de um. Quem tem um, tem o nome dele em `owned`. */
  charms: Partial<Record<CharmItemId, number>>;
  /** O ofício: o que colheu, as ferramentas, a roça e a maestria. As regras estão em `life.ts`. */
  life: Life;
  /** Frascos de luar que leva com ele. */
  flasks: number;
  /** Poções e comidas que leva, o que está nas duas teclas rápidas, e o que ainda faz efeito: uma de cada tipo, com os segundos que restam. */
  pantry: Record<Good, number>;
  quick: [Good | null, Good | null];
  taken: Record<Dish, { id: Good; left: number } | null>;
  /** O andar mais alto da torre que já se abriu, a partir de 1. */
  floor: number;
  /** O topo da torre já caiu. */
  crowned: boolean;
  /** Arcas que ele já abriu: cada uma rende uma vez só. */
  chests: string[];
  /** Os dons que a lanterna já carrega, pela terra de onde vieram. */
  gifts: string[];
  /** O que a Lua já disse. */
  heard: string[];
  /** Por onde já andou, em pedaços de terreno (`terra:i,j`), e os marcos escondidos que achou. */
  seen: string[];
  found: string[];
  /** Os pontos que ele pôs no mapa do Bosque, na ordem em que vai passar por eles. */
  pins: { x: number; z: number }[];
  /** O marco que o mapa aponta. */
  goal: string | null;
  /** Quanto tempo já se jogou, em segundos, e quando foi guardada pela última vez. É dele que sai a hora do mundo (`hours.ts`). */
  time: number;
  when: number;
  /** As páginas abertas e fechadas. As regras estão em `diary.ts`. */
  diary: Diary;
  /** Onde parou, numa terra aberta. */
  spot: { id: string; x: number; z: number; heading: number } | null;
}
const each = <K extends string, V>(keys: readonly K[], v: V) => Object.fromEntries(keys.map((k) => [k, v])) as Record<K, V>;
export const freshJourney = (): Journey => ({ time: 0, when: 0, coins: 0, sparks: 0, level: 1, skills: each(ALL_SKILLS, 1), ash: each(ASH_SKILLS, 1), ring: false, weapon: 'foice', bag: each(LOOTS, 0), owned: [], worn: [], charms: {}, life: freshLife(), flasks: FLASK.start, pantry: { ...each(GOODS, 0), seiva: 3 }, quick: ['seiva', null], taken: { pocao: null, comida: null }, floor: 1, crowned: false, chests: [], gifts: [], heard: [], seen: [], found: [], pins: [], goal: null, diary: freshDiary(), spot: null });
/** O que cada dom dá a quem o carrega, além de fazer os caídos renderem mais. */
export const GIFTS: Readonly<Record<string, { readonly name: string; readonly about: string; readonly life?: number; readonly moon?: number; readonly power?: number }>> = {
  bosque: { name: 'Outono', about: 'vida +20', life: 20 }, chuva: { name: 'Chuva', about: 'a lua enche 20% mais depressa', moon: 0.2 }, neve: { name: 'Calor', about: 'golpes 10% mais fortes', power: 0.1 },
};
const fromGifts = (j: Journey, k: 'life' | 'moon' | 'power'): number => j.gifts.reduce((n, g) => n + (GIFTS[g]?.[k] ?? 0), 0);
/** Quanto um dom a mais na lanterna rende, em moedas e centelhas: a colheita não se perde. */
export const GIFT_GAIN = 0.2;
export const gainOf = (j: Journey): number => 1 + GIFT_GAIN * j.gifts.length;
/** O que há numa arca, e se ela ainda está cheia. */
export interface Chest { readonly coins: number; readonly sparks: number; readonly loot?: readonly (readonly [Loot, number])[]; /** Uma peça que só existe ali. */ readonly item?: ItemId }
export const CHESTS: Readonly<Record<string, Chest>> = {
  'mina-parede': { coins: 620, sparks: 900, item: 'capataz' }, 'mina-veio': { coins: 900, sparks: 1800, loot: [['adamantita', 1]], item: 'picareta' }, 'mina-ninho': { coins: 1500, sparks: 3000, loot: [['adamantita', 3]] },
  'cis-ralo': { coins: 560, sparks: 800, item: 'argola' }, 'cis-viveiro': { coins: 840, sparks: 1500, loot: [['escama', 6]], item: 'concha' }, 'cis-nascente': { coins: 1300, sparks: 2600, loot: [['escama', 10], ['gota', 4]] },
  'pom-raiz': { coins: 680, sparks: 1200, item: 'tesoura' }, 'pom-pedra': { coins: 960, sparks: 1900, loot: [['medula', 3]], item: 'enxerto' }, 'pom-altar': { coins: 1700, sparks: 3600, loot: [['medula', 6], ['brasa', 2]] },
  casa: { coins: 90, sparks: 12 }, mina: { coins: 360, sparks: 300 }, cisterna: { coins: 480, sparks: 450 }, pomar: { coins: 540, sparks: 550 } };
/** Quem guarda uma arca: com ele de pé, ela não se abre. */
export const KEEPERS: Readonly<Record<string, FoeKind>> = { 'mina-ninho': 'dragao', 'cis-nascente': 'leviata', 'pom-altar': 'pomareiro' };
/** Que arca é esta: a do lugar, ou uma das escondidas nele. */
export const chestAt = (near: string, place: string): string => (near.startsWith('bau:') ? near.slice(4) : place);
/** O que cada arena da terra entrega a quem a cala, uma vez só. */
export const PRIZES: Readonly<Record<string, Chest>> = {
  templo: { coins: 300, sparks: 600, item: 'botao' }, 'portao-sul': { coins: 700, sparks: 1600, item: 'sabao' }, 'lago-gelado': { coins: 1200, sparks: 3200, item: 'alianca' },
};
/** Uma arena vencida fica na jornada, e o prêmio dela entra na bolsa. Falso, se já era dele. */
export function silence(j: Journey, field: string): boolean {
  const inside = PRIZES[field], key = `arena:${field}`;
  if (!inside || j.found.includes(key)) return false;
  j.found.push(key);
  j.coins += inside.coins;
  j.sparks += inside.sparks;
  if (inside.item && !j.owned.includes(inside.item)) j.owned.push(inside.item);
  return true;
}
/**
 * Até a 0.19.0, vencer o chefe de uma masmorra tocava a cena da Berta, a guerreira da escadaria, e ela liberava antes da hora a verdade sobre a
 * Lua. Quem não tem nada que venha daquela luta volta a não ter ouvido nenhuma das duas, e as ouve no lugar certo.
 */
function unhear(j: Journey): void {
  const early = ['cena:lua:berta', 'cena:lua:berta-antes'], truth = 'cena:lua:chama';
  if (!early.some((id) => j.heard.includes(id)) || j.bag.pluma > 0 || j.floor > 1 || j.crowned || j.owned.some((id) => itemOf(id).needs?.pluma)) return;
  const earned = j.diary.done.includes('verdade') || j.gifts.includes('neve') || (j.gifts.length > 1 && j.heard.includes('cena:celeste:segredo'));
  j.heard = j.heard.filter((id) => !early.includes(id) && (earned || id !== truth));
}
/** As arenas que ele já calou. */
export const silenced = (j: Journey): string[] => j.found.filter((f) => f.startsWith('arena:')).map((f) => f.slice(6));
export function openChest(j: Journey, id: string): boolean {
  const inside = CHESTS[id];
  if (!inside || j.chests.includes(id)) return false;
  j.chests.push(id);
  j.coins += inside.coins;
  j.sparks += inside.sparks;
  for (const [l, n] of inside.loot ?? []) j.bag[l] += n;
  if (inside.item && !j.owned.includes(inside.item)) j.owned.push(inside.item);
  return true;
}

/** Pontos de poder ainda não gastos: um por nível acima do primeiro. */
export const freePoints = (j: Journey): number => j.level - 1 - SKILLS.reduce((n, s) => n + j.skills[s] - 1, 0);
export function levelUp(j: Journey): boolean {
  const cost = toNext(j.level);
  if (j.level >= TOP_LEVEL || j.sparks < cost) return false;
  j.sparks -= cost;
  j.level++;
  return true;
}
/** Sobe ou desce um poder. Descer devolve o ponto: na igreja se escolhe de novo quando quiser. */
export function tune(j: Journey, s: Skill, by: 1 | -1): boolean {
  const to = j.skills[s] + by;
  if (to < 1 || to > TOP_SKILL || (by > 0 && freePoints(j) < 1)) return false;
  j.skills[s] = to;
  return true;
}

/** Tudo o que se aprende na igreja, das duas armas; o que a arma da mão usa; com que nível ele está nisso; e os pontos que ainda faltam gastar nela. */
export type Craft = Skill | AshSkill;
export const isAsh = (s: Craft): s is AshSkill => (ASH_SKILLS as readonly string[]).includes(s);
export const crafts = (j: Journey): readonly Craft[] => (j.weapon === 'anel' ? ASH_SKILLS : SKILLS);
export const craftOf = (j: Journey, s: Craft): number => (isAsh(s) ? j.ash[s] : j.skills[s]);
export const spare = (j: Journey): number => (j.weapon === 'anel' ? freeAsh(j) : freePoints(j));
export const freeAsh = (j: Journey): number => j.level - 1 - ASH_SKILLS.reduce((n, s) => n + j.ash[s] - 1, 0);
export function tuneAsh(j: Journey, s: AshSkill, by: 1 | -1): boolean {
  const to = j.ash[s] + by;
  if (to < 1 || to > TOP_SKILL || (by > 0 && freeAsh(j) < 1)) return false;
  j.ash[s] = to;
  return true;
}

// -------------------------------------------------------------------------------------------------------------- a loja

/** O que falta para comprar; vazio, pode. */
export function lacks(j: Journey, id: ItemId): { coins: number; loot: Partial<Record<Loot, number>> } | null {
  const { price, needs = {} } = itemOf(id), loot: Partial<Record<Loot, number>> = {};
  for (const k of LOOTS) { const miss = (needs[k] ?? 0) - j.bag[k]; if (miss > 0) loot[k] = miss; }
  const coins = Math.max(0, price - j.coins);
  return coins || Object.keys(loot).length ? { coins, loot } : null;
}
export function buy(j: Journey, id: ItemId): boolean {
  if (j.owned.includes(id) || isCharm(id) || locked(j, id) || lacks(j, id)) return false;
  const { price, needs = {}, kind } = itemOf(id);
  j.coins -= price;
  for (const k of LOOTS) j.bag[k] -= needs[k] ?? 0;
  j.owned.push(id);
  // Com lugar sobrando, já sai vestido.
  if (wornOf(j, kind).length < SLOTS[kind]) j.worn.push(id);
  return true;
}
/** Compra `n` frascos de luar, ou nenhum se faltar moeda ou lugar. */
export function buyFlasks(j: Journey, n: number): boolean {
  const price = n * FLASK.price;
  if (j.coins < price || j.flasks + n > FLASK.most) return false;
  j.coins -= price;
  j.flasks += n;
  return true;
}
/** Compra uma poção ou comida. A primeira de um tipo já vai para uma tecla rápida, se houver uma livre. */
export function buyGood(j: Journey, id: Good, n = 1): boolean {
  const price = n * PANTRY[id].price;
  if (PANTRY[id].home || j.coins < price || j.pantry[id] + n > LARDER.most) return false;
  j.coins -= price;
  j.pantry[id] += n;
  const free = j.quick.indexOf(null);
  if (free >= 0 && !j.quick.includes(id)) j.quick[free] = id;
  return true;
}
/** Gasta uma e começa a contar o efeito dela, no lugar da que houver do mesmo tipo. Curar é com a luta: aqui só se desconta. */
export function consume(j: Journey, id: Good): boolean {
  if (j.pantry[id] < 1) return false;
  const { dish, time } = PANTRY[id];
  j.pantry[id]--;
  if (time) j.taken[dish] = { id, left: lasts(j.life, id) };
  return true;
}
/** Passa o tempo do que faz efeito. Diz o que acabou agora. */
export function digest(j: Journey, dt: number): Good[] {
  const over: Good[] = [];
  for (const dish of ['pocao', 'comida'] as const) { const t = j.taken[dish]; if (t && (t.left -= dt) <= 0) { over.push(t.id); j.taken[dish] = null; } }
  return over;
}
/** Põe uma poção ou comida numa tecla rápida. Se já está na outra, as duas trocam. */
export function assign(j: Journey, key: 0 | 1, id: Good | null): void { const other = key ? 0 : 1; if (id && j.quick[other] === id) j.quick[other] = j.quick[key]; j.quick[key] = id; }
/** Os efeitos que valem agora. */
export const boons = (j: Journey): Boon[] => (['pocao', 'comida'] as const).flatMap((d) => { const t = j.taken[d], b = t && PANTRY[t.id].boon; return b ? [b] : []; });

/** Vende até `n` de um despojo e devolve as moedas ganhas. */
export function sell(j: Journey, loot: Loot, n = 1): number {
  const k = Math.min(Math.max(0, Math.floor(n)), j.bag[loot]), won = k * LOOT[loot].price;
  j.bag[loot] -= k;
  j.coins += won;
  return won;
}
export const wornOf = (j: Journey, kind: Kind): ItemId[] => j.worn.filter((id) => itemOf(id).kind === kind);
/** Veste ou tira. Sem lugar, sai o que está há mais tempo. */
export function wear(j: Journey, id: ItemId): void {
  if (!j.owned.includes(id)) return;
  if (j.worn.includes(id)) { j.worn = j.worn.filter((w) => w !== id); return; }
  const { kind } = itemOf(id), same = wornOf(j, kind);
  if (same.length >= SLOTS[kind]) j.worn = j.worn.filter((w) => w !== same[0]);
  j.worn.push(id);
}

// ------------------------------------------------------------------------------------------------------- o que isso dá

/** O que o combate usa. Tudo já multiplicado: 1 é não mudar nada. */
export interface Might {
  life: number;
  /** Quanta lua cabe nele. */
  tank: number;
  power: number;
  /** Quanto rende o que os caídos deixam. */
  gain: number;
  /** Fração do dano que chega. */
  taken: number;
  moon: number;
  thirst: number;
  riposte: number;
  magic: number;
  heavy: number;
  /** Chance de golpe crítico, de 0 a 1. */
  crit: number;
  blade: number;
  links: number;
  /** Segundos somados à janela de aparar. */
  window: number;
  /** Nada prende o passo dele. */
  warm: boolean;
  /** Dano e descanso de cada magia. */
  spell: Readonly<Record<Spell, number>>;
  rest: Readonly<Record<Spell, number>>;
  /** Dano de cada uma das nove skills, e a fração a menos da recarga dela. */
  move: Readonly<Record<Move, number>>;
  quick: Readonly<Record<Move, number>>;
  /** Fração do dano da colheita reversa que volta como vida, e quanto a marca da caçada dura a mais. */
  leech: number;
  long: number;
  /** O que a igreja ensina às que não vivem de dano: crítico a mais depois do chute, lua que volta no encalço, quanto a marca enfraquece a mais, dano a mais em quem está no ar, segundos a mais no chão, e lua a menos por golpe na guarda. */
  keen: number;
  refund: number;
  weak: number;
  air: number;
  fall: number;
  guard: number;
  /** Quanto mais depressa a caça enche. */
  brisk: number;
  /** O que a igreja acrescenta a cada skill do Ashband, e a parte das recargas que a comida tira. */
  ash: Readonly<Record<Ash, number>>;
  /** O que o toque dá a tudo o que o anel faz. */
  touch: number;
  haste: number;
}
export const SPELL_NAMES = ['crescente', 'constelacao', 'eclipse', 'encanto', 'lua'] as const satisfies readonly Spell[];
/** Nem com tudo vestido alguém fica quase imune. */
export const LEAST_TAKEN = 0.5;
/** Nem com tudo junto uma recarga cai mais que isto. */
export const MOST_QUICK = 0.4;
export function might(j: Journey): Might {
  const now = boons(j), sum = (k: keyof Gift) => j.worn.reduce((n, id) => n + (itemOf(id)[k] ?? 0), 0) + now.reduce((n, b) => n + (b[k] ?? 0), 0), haste = now.reduce((n, b) => n + (b.quick ?? 0), 0), up = (s: Skill) => j.skills[s] - 1, own = (m: Move) => up(m === 'reversa' ? 'colheita' : m);
  return {
    life: 100 + (j.level - 1) * PER_LEVEL.life + sum('life') + fromGifts(j, 'life') + bounty(j.found).life, tank: 100 + bounty(j.found).tank,
    power: (1 + (j.level - 1) * PER_LEVEL.power) * (1 + sum('power') + fromGifts(j, 'power')),
    gain: gainOf(j), taken: Math.max(LEAST_TAKEN, 1 - sum('guard')),
    moon: 1 + sum('moon') + fromGifts(j, 'moon'), thirst: sum('thirst'), magic: 1 + sum('magic'), heavy: 1 + sum('heavy'), crit: CRIT.chance + sum('crit'), links: sum('links'),
    riposte: 1 + sum('riposte') + up('aparo') * PER_SKILL.riposte, blade: 1 + up('foice') * PER_SKILL.blade, window: up('aparo') * PER_SKILL.window,
    spell: Object.fromEntries(SPELL_NAMES.map((s) => [s, 1 + up(s) * PER_SKILL.spell])) as Record<Spell, number>,
    rest: Object.fromEntries(SPELL_NAMES.map((s) => [s, 1 - up(s) * PER_SKILL.rest])) as Record<Spell, number>,
    move: Object.fromEntries(MOVE_NAMES.map((m) => [m, 1 + own(m) * PER_SKILL.move[m]])) as Record<Move, number>,
    quick: Object.fromEntries(MOVE_NAMES.map((m) => [m, Math.min(MOST_QUICK, haste)])) as Record<Move, number>,
    ash: Object.fromEntries(ASH_NAMES.map((a) => [a, 1 + (j.ash[a] - 1) * PER_ASH[a]])) as Record<Ash, number>, touch: 1 + (j.ash.toque - 1) * PER_ASH.toque, haste: Math.min(MOST_QUICK, haste),
    warm: now.some((b) => b.warm), leech: up('colheita') >= PER_SKILL.leechFrom ? PER_SKILL.leech : 0, long: up('marca') * PER_SKILL.long,
    keen: up('chute') * PER_SKILL.keen, refund: up('encalco') * PER_SKILL.refund, weak: up('marca') * PER_SKILL.weak, air: up('preamar') * PER_SKILL.air, fall: up('vazante') * PER_SKILL.fall, brisk: up('caca') * PER_SKILL.brisk, guard: up('aparo') * PER_SKILL.guard,
  };
}

/** Os lugares do corpo, na ordem em que se leem: de que tipo é cada um, e qual dos dois, quando há dois. */
export const BODY: readonly { kind: Kind; slot: number }[] = [{ kind: 'amuleto', slot: 0 }, { kind: 'armadura', slot: 0 }, { kind: 'anel', slot: 0 }, { kind: 'anel', slot: 1 }, { kind: 'encaixe', slot: 0 }, { kind: 'encaixe', slot: 1 }];
/** O que cabe num lugar: nada, ou o que é dele e não está no outro lugar do mesmo tipo. */
export function choices(j: Journey, kind: Kind, slot: number): (ItemId | null)[] {
  const worn = wornOf(j, kind);
  return [null, ...WEARABLE.filter((id) => j.owned.includes(id) && itemOf(id).kind === kind && !worn.some((w, k) => w === id && k !== slot))];
}
/** Põe um item num lugar, ou o esvazia. Vazio o primeiro de dois, o segundo passa para ele. */
export function equip(j: Journey, kind: Kind, slot: number, id: ItemId | null): void {
  const worn = wornOf(j, kind);
  if (id !== null && !choices(j, kind, slot).includes(id)) return;
  if (id === null) worn.splice(slot, 1); else worn[Math.min(slot, worn.length)] = id;
  j.worn = [...j.worn.filter((w) => itemOf(w).kind !== kind), ...worn];
}

// --------------------------------------------------------------------------------------------------------------- guardar

/** Quantos pontos cabem no mapa. */
export const PINS = 12;
/** Junta o que foi guardado com uma jornada nova, campo a campo: um valor estragado não derruba o jogo nem dá o que não se ganhou. */
export function restoreJourney(text: string | null): Journey {
  const j = freshJourney();
  try {
    const old = JSON.parse(text ?? '{}') as Partial<Journey>, whole = (v: unknown, low: number, high: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, Math.floor(v))) : or);
    j.coins = whole(old.coins, 0, 1e7, 0);
    j.sparks = whole(old.sparks, 0, 1e7, 0);
    j.time = whole(old.time, 0, 1e9, 0);
    j.when = whole(old.when, 0, 9e15, 0);
    j.life = restoreLife(j, old.life);
    for (const id of CHARM_ITEMS) { const n = whole(old.charms?.[id], 0, CRATE, 0); if (n) j.charms[id] = n; }
    j.flasks = whole(old.flasks, 0, FLASK.most, FLASK.start);
    for (const g of GOODS) j.pantry[g] = whole(old.pantry?.[g], 0, LARDER.most, old.pantry ? 0 : j.pantry[g]);
    if (Array.isArray(old.quick)) j.quick = [0, 1].map((k) => (isGood(old.quick![k]) ? old.quick![k] : null)) as Journey['quick'];
    if (j.quick[0] === j.quick[1]) j.quick[1] = null;
    for (const dish of ['pocao', 'comida'] as const) { const t = old.taken?.[dish]; if (t && isGood(t.id) && PANTRY[t.id].dish === dish && PANTRY[t.id].time) j.taken[dish] = { id: t.id, left: Math.min(lasts(j.life, t.id), Math.max(0, Number(t.left) || 0)) }; }
    j.level = whole(old.level, 1, TOP_LEVEL, 1);
    j.floor = whole(old.floor, 1, 10, 1);
    j.crowned = old.crowned === true;
    const words = (v: unknown, most: number): string[] => (Array.isArray(v) ? [...new Set(v.filter((c): c is string => typeof c === 'string' && c.length < 40))].slice(0, most) : []);
    j.chests = words(old.chests, 64);
    j.gifts = words(old.gifts, 3);
    j.heard = words(old.heard, 1200);
    j.seen = words(old.seen, 4000);
    j.found = words(old.found, 200);
    j.goal = typeof old.goal === 'string' ? old.goal : null;
    if (Array.isArray(old.pins)) j.pins = old.pins.filter((p) => p && [p.x, p.z].every((n) => typeof n === 'number' && Number.isFinite(n))).slice(0, PINS).map(({ x, z }) => ({ x, z }));
    const { spot } = old;
    if (spot && typeof spot.id === 'string' && [spot.x, spot.z, spot.heading].every((n) => typeof n === 'number' && Number.isFinite(n))) j.spot = { id: spot.id, x: spot.x, z: spot.z, heading: spot.heading };
    for (const k of LOOTS) j.bag[k] = whole(old.bag?.[k], 0, 1e5, 0);
    for (const s of SKILLS) j.skills[s] = whole(old.skills?.[s], 1, TOP_SKILL, 1);
    if (freePoints(j) < 0) j.skills = each(ALL_SKILLS, 1);
    for (const s of ASH_SKILLS) j.ash[s] = whole(old.ash?.[s], 1, TOP_SKILL, 1);
    if (freeAsh(j) < 0) j.ash = each(ASH_SKILLS, 1);
    j.ring = old.ring === true;
    j.weapon = j.ring && old.weapon === 'anel' ? 'anel' : 'foice';
    const known = (v: unknown): ItemId[] => (Array.isArray(v) ? WEARABLE.filter((id) => v.includes(id)) : []);
    // De um amuleto que cai ou que se faz, quem sabe é a conta dele: ter o nome na lista não basta.
    j.owned = [...known(old.owned).filter((id) => !isCharm(id)), ...CHARM_ITEMS.filter((id) => j.charms[id])];
    for (const id of known(old.worn)) if (j.owned.includes(id) && wornOf(j, itemOf(id).kind).length < SLOTS[itemOf(id).kind]) j.worn.push(id);
    j.diary = restoreDiary(j, old.diary);
    unhear(j);
  } catch { return freshJourney(); }
  return j;
}
