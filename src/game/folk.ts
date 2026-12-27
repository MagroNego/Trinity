/** Quem se encontra no refúgio, só em palavras: nome, ofício, o que vende e o que diz. */
import type { FolkId } from '../models/folk';
import type { Kind } from './journey';

/** Todos com quem se fala; `lua` é a passagem de pedra, que leva de volta à jornada. */
export type NeighborId = FolkId | 'lua';
export interface Neighbor {
  name: string;
  trade: string;
  /** O que aparece na tela quando ele chega perto, depois da tecla. */
  ask: string;
  /** Uma frase por visita, em roda. */
  says: readonly string[];
  /** O que tem para vender. Sem nada, o que se faz ali é outra coisa. */
  sells?: readonly Kind[];
  /** Também vende frascos de luar, poções e comidas. */
  pantry?: boolean;
}
export const FOLK: Readonly<Record<NeighborId, Neighbor>> = {
  mirela: { name: 'Mirela', trade: 'Ourives', ask: 'ver amuletos e anéis', sells: ['amuleto', 'anel'], says: ['O ouro lembra de quem o usou. Escolha com calma.', 'Traga retalho dos estandartes: o cobre da borda ainda presta.', 'Anel não para lâmina. Mas tira a pressa dela.'] },
  bastiao: { name: 'Bastião', trade: 'Armeiro', ask: 'ver armaduras', sells: ['armadura'], says: ['Leve o que deixa o braço livre. O resto é peso.', 'Placa rachada eu derreto. Placa inteira eu respeito.', 'Se voltar inteiro, a culpa é minha.'] },
  noa: { name: 'Noa', trade: 'Encaixes da foice', ask: 'ver encaixes da foice', sells: ['encaixe'], says: ['Cabem duas pedras no cabo. Só duas. Eu já tentei três.', 'Frasco agora é com a Firmina. Eu punha sal demais.', 'Escuta: cada uma zumbe num tom.', 'Os selos da torre têm um brilho que não é daqui.'] },
  firmina: { name: 'Firmina', trade: 'Boticária e cozinheira', ask: 'ver poções, comidas e frascos', sells: [], pantry: true, says: ['Come antes de sair. Depois você não vai ter mão livre.', 'Uma comida e uma poção. Mais que isso, o corpo devolve.', 'O caldeirão não apaga desde antes de eu chegar. Não perguntei.'] },
  celeste: { name: 'Irmã Celeste', trade: 'Igreja da Vigília', ask: 'subir de nível e escolher poderes', says: ['As centelhas que você traz já foram alguém. Use bem.', 'O que se aprende aqui também se desaprende. Escolha sem medo.', 'O sino toca quando alguém volta. Tocou por você.'] },
  tobias: { name: 'Tobias', trade: 'Porteiro da Torre de Babel', ask: 'subir a Torre de Babel', says: ['Dez andares. Em cada um, alguém que não quer descer.', 'Lá em cima ninguém fala a mesma língua. A foice todos entendem.', 'Subiu, caiu, sobe de novo. A escada não conta.'] },
  lua: { name: 'Passagem da lua', trade: '', ask: 'voltar à jornada', says: [''] },
};
