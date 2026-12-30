/**
 * Onde se colhe, e a casa dele. Um lugar de coleta é uma volta: oito ou nove pés, árvores e pedras, perto o bastante para que, chegando ao último, o
 * primeiro já tenha voltado. O que nasce em cada ponto troca a cada volta. A casa fica entre o trigal do Moinho Parado e o riacho.
 *
 * Aqui é só onde ficam e o que dá em cada um. As contas estão em `src/game/life.ts`, e o desenho, em `src/game/realms/lar.ts`.
 */
import type { Biome, Node, Raw } from '../game/life';

type Uv = readonly [u: number, v: number];
export interface Spot extends Node { readonly at: Uv; readonly turn: number }
export interface Gather { readonly id: string; readonly name: string; readonly biome: Biome; readonly at: Uv; readonly nodes: readonly Spot[] }

/** Uma volta em torno do meio, nem redonda nem igual à do lado: `wide` e `deep` são os raios, `skew` a entorta. */
const gather = (id: string, name: string, biome: Biome, at: Uv, wide: number, deep: number, skew: number, grows: readonly (readonly Raw[])[]): Gather => ({
  id, name, biome, at,
  nodes: grows.map((g, i) => { const a = (i / grows.length) * Math.PI * 2 + 0.22 * Math.sin(i * 2.3 + skew * 5), k = 1 - 0.2 * ((i * 7 + Math.round(skew * 10)) % 3) / 2; return { id: `${id}:${i}`, grows: g, at: [at[0] + Math.cos(a) * wide * k, at[1] + Math.sin(a) * deep * k] as const, turn: a * 2.1 + skew }; }),
});
const [B, S, A, C, P] = [['betula'], ['salvia', 'amora'], ['amora', 'salvia'], ['castanha'], ['pederneira']] as const satisfies readonly (readonly Raw[])[];

export const GATHERS: readonly Gather[] = [
  // Bosque: o primeiro fica na saída do templo; o segundo, no caminho do Refúgio; o terceiro, entre a casa e a mina.
  gather('betulas', 'Bétulas da Estrada', 'bosque', [-6.6, 17.4], 7.4, 6, 0.1, [S, B, A, P, S, B, A, C]),
  gather('castanhal', 'Castanhal do Oeste', 'bosque', [-116, 22], 7.8, 6.2, 0.7, [C, A, B, S, C, P, A, B, S]),
  gather('amoral', 'Amoral da Mina', 'bosque', [46, 70], 7.4, 6.4, 0.4, [A, P, S, B, A, C, P, S]),
  // Vila da Chuva: a várzea antes da ponte, e o telheiro que caiu na beira da estrada.
  gather('salgueiral', 'Salgueiral da Chuva', 'vila', [97, 229], 7.8, 6, 0.3, [['salgueiro'], ['hortela', 'cogumelo'], ['ardosia'], ['cogumelo', 'hortela'], ['salgueiro'], ['hortela'], ['cogumelo', 'hortela'], ['ardosia']]),
  gather('telheiro', 'Telheiro Caído', 'vila', [151, 257], 7.6, 6, 0.8, [['ardosia'], ['cogumelo'], ['hortela', 'cogumelo'], ['salgueiro'], ['ardosia'], ['cogumelo', 'hortela'], ['salgueiro'], ['ardosia'], ['hortela']]),
  // Passo da Nevasca.
  gather('pinhal', 'Pinhal do Vento', 'passo', [-2, 388], 7.8, 6, 0.2, [['pinho'], ['mirtilo', 'liquen'], ['ferrofrio'], ['liquen', 'mirtilo'], ['pinho'], ['mirtilo'], ['ferrofrio'], ['liquen', 'mirtilo']]),
  gather('liquens', 'Pedras Brancas', 'passo', [-92, 359], 7.6, 6.2, 0.6, [['liquen'], ['ferrofrio'], ['mirtilo', 'liquen'], ['pinho'], ['ferrofrio'], ['liquen', 'mirtilo'], ['pinho'], ['mirtilo']]),
  // Montferraz: as duas pontas da avenida.
  gather('canos', 'Horta dos Canos', 'cidade', [172, 219], 7.4, 6, 0.5, [['lupulo'], ['cevada', 'lupulo'], ['platano'], ['cevada'], ['malaquita'], ['lupulo', 'cevada'], ['platano'], ['cevada'], ['malaquita']]),
  gather('escoria', 'Barranco do Cobre', 'cidade', [271, 217], 7.2, 6, 0.9, [['malaquita'], ['platano'], ['malaquita'], ['cevada', 'lupulo'], ['malaquita'], ['lupulo', 'cevada'], ['platano'], ['lupulo']]),
  // Crowford: o jardim que o Instituto esqueceu, e a encosta da montanha.
  gather('teixos', 'Jardim do Instituto', 'crowford', [178, 405.6], 7.4, 5.8, 0.3, [['teixo'], ['anis', 'azevinho'], ['quartzo'], ['azevinho', 'anis'], ['teixo'], ['anis'], ['azevinho', 'anis'], ['quartzo']]),
  gather('quartzos', 'Encosta das Estrelas', 'crowford', [241, 467], 7.4, 5.8, 0.7, [['quartzo'], ['anis', 'azevinho'], ['teixo'], ['quartzo'], ['azevinho', 'anis'], ['teixo'], ['quartzo'], ['anis']]),
];
export const SPOTS: readonly Spot[] = GATHERS.flatMap((g) => g.nodes);
const byId = new Map(SPOTS.map((s) => [s.id, s]));
export const spotOf = (id: string): Spot | undefined => byId.get(id);
export const gatherOf = (mark: string): Gather | undefined => GATHERS.find((g) => g.id === mark);
/** O raio limpo em volta do meio: dentro dele a mata não planta nada alto, para o que se colhe não se confundir com ela. */
export const CLEARING = 9.6;
/** O que barra o passo em cada ponto: um tronco e uma pedra ficam ali mesmo depois de colhidos. Pelas ervas e moitas se passa. */
const TRUNKS: ReadonlySet<Raw> = new Set<Raw>(['betula', 'castanha', 'salgueiro', 'pinho', 'platano', 'teixo']), ROCKS: ReadonlySet<Raw> = new Set<Raw>(['pederneira', 'ardosia', 'ferrofrio', 'malaquita', 'quartzo']);
export const SPOT_POSTS: readonly (readonly [u: number, v: number, r: number])[] = SPOTS.flatMap((s) => { const r = TRUNKS.has(s.grows[0]!) ? 0.36 : ROCKS.has(s.grows[0]!) ? 0.62 : 0; return r ? [[s.at[0], s.at[1], r] as const] : []; });

/** A casa: a fachada, o fogão, a bancada, a árvore de maestria, a fogueira e os doze canteiros. Os seis primeiros vêm com ela. */
export const HOME = {
  id: 'lar', /** A fogueira que o traz de volta. */ hearth: 'pouso-casa', name: 'Sua casa', at: [40.6, 135] as Uv, r: 9.6, haven: 12,
  house: [40, 133.2] as Uv, stove: [43.9, 132.8] as Uv, bench: [36.2, 133] as Uv, tree: [48, 134.4] as Uv, fire: [43.6, 137] as Uv,
  beds: [[37.6, 136.4], [35.2, 136.4], [32.8, 136.4], [37.6, 138.9], [35.2, 138.9], [32.8, 138.9], [30.4, 136.4], [30.4, 138.9], [47.4, 137], [49.8, 137], [47.4, 139.2], [49.8, 139.2]] as readonly Uv[],
} as const;
/** O que se usa no terreiro, pelo nome que o herói encontra ali. */
export const HOME_SPOTS: readonly (readonly [id: string, u: number, v: number])[] = [['lar:fogao', HOME.stove[0], HOME.stove[1] + 0.5], ['lar:bancada', HOME.bench[0], HOME.bench[1] + 0.5], ['lar:arvore', HOME.tree[0], HOME.tree[1] + 0.4], ...HOME.beds.map(([u, v], i) => [`lar:canteiro:${i}`, u, v] as const)];
const off = (u: number, v: number, [a, b]: Uv) => Math.hypot(u - a, v - b);
/** Chão de colher ou de casa: só nasce ali o que se pisa. */
export const kept = (u: number, v: number): boolean => off(u, v, HOME.at) < HOME.r + 1 || GATHERS.some((g) => off(u, v, g.at) < CLEARING);
