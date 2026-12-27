/** A Torre de Babel, só em palavras: dez andares, do alicerce ao topo que ninguém terminou. Quem espera em cada um está em `guardians.ts`. */
import { FLOOR_LEVELS, type Guardian, TOWER_GUARDS } from './guardians';

export const FLOOR_IDS = ['andar1', 'andar2', 'andar3', 'andar4', 'andar5', 'andar6', 'andar7', 'andar8', 'andar9', 'andar10'] as const;
export type FloorId = (typeof FLOOR_IDS)[number];
export interface Floor { id: FloorId; numeral: string; name: string; line: string; guard: Guardian; /** Para que nível ele foi medido. */ level: number }
const WORDS: readonly (readonly [numeral: string, name: string, line: string])[] = [
  ['I', 'O Alicerce', 'Cada tijolo tem um nome. Nenhum é o seu.'],
  ['II', 'A Casa dos Teares', 'O fio vermelho começa aqui e não termina.'],
  ['III', 'A Fornalha', 'Foi neste fogo que a torre aprendeu a subir.'],
  ['IV', 'A Cisterna', 'A água lembra do céu que nunca viu.'],
  ['V', 'A Sala das Tábuas', 'Todas as línguas, antes de se perderem.'],
  ['VI', 'Os Jardins Suspensos', 'Raízes que nunca tocaram o chão.'],
  ['VII', 'O Carrilhão', 'Cada sino chama alguém que não vem.'],
  ['VIII', 'O Observatório', 'Daqui as estrelas parecem perto demais.'],
  ['IX', 'A Corte Rubi', 'Ela ainda espera que se ajoelhem.'],
  ['X', 'O Topo Inacabado', 'Falta uma pedra. Ela foi guardada para você.'],
];
export const FLOORS: readonly Floor[] = FLOOR_IDS.map((id, i) => { const [numeral, name, line] = WORDS[i]!; return { id, numeral, name, line, guard: TOWER_GUARDS[i]!, level: FLOOR_LEVELS[i]! }; });
/** O número do andar, a partir de 1; 0 se o lugar não é da torre. */
export const floorOf = (id: string): number => FLOOR_IDS.indexOf(id as FloorId) + 1;
