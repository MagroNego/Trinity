/**
 * Os amuletos que não se compram: os que caem nos lugares de caça e os que se fazem na bancada de casa. Cada um nasce sem nível e pode subir a I, II
 * e III. Subir é sorte, e a falha quebra o amuleto. Só dados e contas, sem tela: quem guarda é `journey.ts`, e quem solta é a luta.
 */
import type { Gift } from './journey';

/** O que cai em cada lugar de caça: um por lugar, com o nome do que os bichos e os soldados dali levam. */
export type HuntCharm = 'medalha' | 'uivo' | 'guizo' | 'favo' | 'espiga' | 'boia' | 'diapasao' | 'bolha' | 'perola' | 'floco' | 'manometro' | 'canario' | 'luva' | 'cabinho' | 'lata' | 'macaneta' | 'fole' | 'rodela' | 'chave' | 'campainha' | 'cunha' | 'ampola';
/** O que se faz em casa: um por canto do mundo, com o que se colhe ali. */
export type HomeCharm = 'coruja' | 'goteira' | 'pinha' | 'caldeirinha' | 'estrela';
export type CharmId = HuntCharm | HomeCharm;
/** Sem nível, I, II e III. */
export type Tier = 0 | 1 | 2 | 3;
export type CharmItemId = CharmId | `${CharmId}-${1 | 2 | 3}`;

/** A chance de subir para I, II e III. São os números do Luan: nada no jogo mexe neles, nem a maestria. */
export const RISE: Readonly<Record<1 | 2 | 3, number>> = { 1: 0.5, 2: 0.2, 3: 0.05 };
export const TIERS = ['', 'I', 'II', 'III'] as const;
/**
 * Quanto cada nível vale, perto do melhor amuleto que uma loja vende a quem caça ali. Sem nível, fica atrás dele; com I, empata; com II, passa; com III
 * não há loja que chegue perto. A régua é a mesma de `tests/unit/gear.test.ts`: um ponto é um por cento a mais de dano, ou de tempo de pé.
 */
export const SHARE = [0.68, 1, 1.4, 2] as const;
export const WORTH = { power: 100, crit: 60, magic: 62, heavy: 26, guard: 115, life: 0.42, moon: 24, thirst: 1.6, riposte: 14 } as const satisfies Partial<Record<keyof Gift, number>>;
type Trait = keyof typeof WORTH;

export interface Charm {
  readonly name: string; readonly about: string;
  /** O melhor amuleto de loja de quem anda por ali, na régua de cima. */
  readonly par: number;
  /** Como essa força se reparte. Soma um. */
  readonly bent: Partial<Record<Trait, number>>;
  /** O lugar de caça que o deixa, e a chance por inimigo caído. A chance foi medida: `docs/rpg.md` diz como. */
  readonly from?: { readonly round: string; readonly chance: number };
  /** Quanto pagam por um, sem nível. */
  readonly price: number;
}
export const CHARMS: Readonly<Record<CharmId, Charm>> = {
  medalha: { name: 'Medalha riscada', about: 'De um soldado que veio buscar o outono. O nome foi riscado com a ponta de uma faca.', par: 10, bent: { power: 0.8, life: 0.2 }, from: { round: 'clareira', chance: 0.012 }, price: 30 },
  uivo: { name: 'Osso que uiva', about: 'Um osso furado por dentro. Quando venta, ele chama a alcateia.', par: 16, bent: { power: 0.82, crit: 0.18 }, from: { round: 'covil', chance: 0.012 }, price: 45 },
  guizo: { name: 'Guizo de galhada', about: 'Um sininho preso na ponta do chifre. Cervo nenhum pediu por ele.', par: 18, bent: { power: 0.7, moon: 0.3 }, from: { round: 'pasto', chance: 0.012 }, price: 55 },
  favo: { name: 'Favo dormido', about: 'O urso guardou para o inverno. O inverno não veio.', par: 23, bent: { power: 0.6, life: 0.4 }, from: { round: 'barranca', chance: 0.012 }, price: 80 },
  espiga: { name: 'Espiga de ferro', about: 'Um soldado forjou no intervalo da guerra. Antes ele plantava.', par: 25, bent: { power: 0.78, heavy: 0.22 }, from: { round: 'eira', chance: 0.012 }, price: 90 },
  boia: { name: 'Boia de cortiça', about: 'Nove anos de chuva, e ela não afundou nenhuma vez.', par: 28, bent: { power: 0.66, moon: 0.2, life: 0.14 }, from: { round: 'varzea', chance: 0.012 }, price: 110 },
  diapasao: { name: 'Diapasão do coro', about: 'O coro se afinava por ele. Ainda está vibrando.', par: 34, bent: { power: 0.62, magic: 0.38 }, from: { round: 'coro', chance: 0.012 }, price: 140 },
  bolha: { name: 'Bolha do brejo', about: 'Subiu do lodo e endureceu no ar. Tem um besouro dentro, e ele mudou de lado desde ontem.', par: 34, bent: { power: 0.76, thirst: 0.24 }, from: { round: 'brejo', chance: 0.012 }, price: 140 },
  perola: { name: 'Pérola turva', about: 'Cresceu em volta de um grão de pressa. Os atlantes não usam como enfeite.', par: 34, bent: { power: 0.68, moon: 0.32 }, from: { round: 'eclusas', chance: 0.012 }, price: 150 },
  floco: { name: 'Floco teimoso', about: 'Caiu na mão de alguém e não derreteu. Continua não derretendo.', par: 38, bent: { power: 0.7, guard: 0.3 }, from: { round: 'branco', chance: 0.012 }, price: 170 },
  manometro: { name: 'Manômetro', about: 'Marca a pressão de uma mula que já explodiu.', par: 40, bent: { power: 0.72, heavy: 0.28 }, from: { round: 'ferro', chance: 0.012 }, price: 180 },
  canario: { name: 'Canário de latão', about: 'Os mineiros levavam um de verdade. Este só para de cantar quando falta ar.', par: 42, bent: { power: 0.74, crit: 0.14, life: 0.12 }, from: { round: 'veio', chance: 0.012 }, price: 200 },
  luva: { name: 'Luva sem par', about: 'De criança. Estava no fundo da toca, limpa e dobrada.', par: 45, bent: { power: 0.6, life: 0.4 }, from: { round: 'toca', chance: 0.012 }, price: 220 },
  cabinho: { name: 'Cabinho de maçã', about: 'Tem o tamanho de um galho. A maçã devia ter o tamanho de uma casa.', par: 48, bent: { power: 0.7, heavy: 0.18, thirst: 0.12 }, from: { round: 'terracos', chance: 0.012 }, price: 240 },
  lata: { name: 'Chapa do juramento', about: 'Trinta e um riscos, um para cada homem que jurou. O último está torto.', par: 51, bent: { power: 0.7, guard: 0.3 }, from: { round: 'vigilia', chance: 0.012 }, price: 260 },
  macaneta: { name: 'Maçaneta de porcelana', about: 'A porta foi embora com o vento. O boneco ficou segurando a maçaneta.', par: 51, bent: { power: 0.68, guard: 0.2, life: 0.12 }, from: { round: 'portas', chance: 0.012 }, price: 260 },
  fole: { name: 'Fole de bolso', about: 'Sopra um fogo do tamanho de um dedal. O anão jura que é ferramenta.', par: 56, bent: { power: 0.7, magic: 0.3 }, from: { round: 'fornos', chance: 0.012 }, price: 290 },
  rodela: { name: 'Rodela de tronco', about: 'Conte os anéis. Do meio para fora são vinte, e depois eles andam em círculo.', par: 55, bent: { power: 0.7, life: 0.2, thirst: 0.1 }, from: { round: 'coracao', chance: 0.012 }, price: 280 },
  chave: { name: 'Chave de casa', about: 'De alguém que saiu de Montferraz e trancou a porta antes. Ia voltar.', par: 59, bent: { power: 0.76, crit: 0.1, moon: 0.14 }, from: { round: 'cerco', chance: 0.012 }, price: 320 },
  campainha: { name: 'Campainha de porta', about: 'Do Bairro Velho. Ninguém atende. Às vezes ela toca sozinha.', par: 59, bent: { power: 0.72, magic: 0.28 }, from: { round: 'linha', chance: 0.012 }, price: 320 },
  cunha: { name: 'Cunha de lenhador', about: 'Rachou muita tora. Na última, foi ela que rachou.', par: 59, bent: { power: 0.78, heavy: 0.22 }, from: { round: 'derrubada', chance: 0.012 }, price: 320 },
  ampola: { name: 'Ampola do Instituto', about: 'Um pouco de estrela e um pouco de alguém. Na etiqueta está escrito: não abrir.', par: 62, bent: { power: 0.74, crit: 0.1, moon: 0.16 }, from: { round: 'treze', chance: 0.012 }, price: 340 },
  coruja: { name: 'Coruja de bétula', about: 'Você mesmo entalhou. Os olhos são de castanha, e um saiu maior que o outro.', par: 28, bent: { power: 0.72, crit: 0.14, life: 0.14 }, price: 90 },
  goteira: { name: 'Goteira de ardósia', about: 'Pinga sem parar e nunca esvazia. De noite, você se acostuma.', par: 38, bent: { power: 0.64, moon: 0.36 }, price: 150 },
  pinha: { name: 'Pinha acesa', about: 'Queima devagar, escama por escama. Dura um inverno inteiro.', par: 47, bent: { power: 0.7, guard: 0.18, thirst: 0.12 }, price: 210 },
  caldeirinha: { name: 'Caldeira de bolso', about: 'Cobre de Montferraz. Assobia às seis em ponto, e ninguém ensinou.', par: 52, bent: { power: 0.64, magic: 0.22, heavy: 0.14 }, price: 250 },
  estrela: { name: 'Estrela de anis', about: 'Oito pontas de quartzo. Cheira ao pão da Odete.', par: 62, bent: { power: 0.72, crit: 0.12, magic: 0.16 }, price: 330 },
};
export const CHARM_IDS = Object.keys(CHARMS) as readonly CharmId[];
export const HOME_CHARMS = ['coruja', 'goteira', 'pinha', 'caldeirinha', 'estrela'] as const satisfies readonly HomeCharm[];
export const charmId = (id: CharmId, tier: Tier): CharmItemId => (tier ? `${id}-${tier}` : id);
/** Todos, em todos os níveis: do mesmo amuleto, um atrás do outro. */
export const CHARM_ITEMS: readonly CharmItemId[] = CHARM_IDS.flatMap((id) => ([0, 1, 2, 3] as const).map((t) => charmId(id, t)));
const known = new Set<string>(CHARM_ITEMS);
export const isCharm = (id: unknown): id is CharmItemId => typeof id === 'string' && known.has(id);
/** Que amuleto é este, e em que nível está. */
export function charmOf(id: CharmItemId): { readonly id: CharmId; readonly tier: Tier } { const [base, tier] = id.split('-') as [CharmId, string?]; return { id: base, tier: Number(tier ?? 0) as Tier }; }

/** O que cada coisa mede: o dano de meio em meio por cento, a vida de um em um. */
const GRAIN: Readonly<Record<Trait, number>> = { power: 0.005, crit: 0.005, magic: 0.01, heavy: 0.01, guard: 0.005, life: 1, moon: 0.01, thirst: 1, riposte: 0.01 };
/** O que ele dá naquele nível. */
export function charmGift(id: CharmId, tier: Tier): Gift {
  const { par, bent } = CHARMS[id], all = par * SHARE[tier];
  return Object.fromEntries((Object.keys(bent) as Trait[]).map((k) => { const n = Math.max(1, Math.round((all * bent[k]!) / WORTH[k] / GRAIN[k])) * GRAIN[k]; return [k, Number(n.toFixed(3))]; })) as Gift;
}
/** O que cai num lugar de caça, se cai alguma coisa. */
export const charmAt = (round: string): HuntCharm | null => (CHARM_IDS.find((id) => CHARMS[id].from?.round === round) as HuntCharm | undefined) ?? null;
/** Tenta subir um nível. `dice` é um número de 0 a 1. Nulo: quebrou. */
export const rise = (id: CharmItemId, dice: number): CharmItemId | null => { const { id: base, tier } = charmOf(id); return tier < 3 && dice < RISE[(tier + 1) as 1 | 2 | 3] ? charmId(base, (tier + 1) as Tier) : null; };
