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
  /** As primeiras ferramentas de coleta, e as mudas do que só dá em roça. */
  tools?: boolean;
  sprigs?: boolean;
}
export const FOLK: Readonly<Record<NeighborId, Neighbor>> = {
  mirela: { name: 'Mirela', trade: 'Ourives', ask: 'ver amuletos e anéis', sells: ['amuleto', 'anel'], says: ['Escolhe com calma. Só não aceito devolução.', 'Me traz retalho de bandeira. O cobre da borda ainda serve.', 'Anel não para um golpe, mas ajuda a aguentar.'] },
  bastiao: { name: 'Bastião', trade: 'Armeiro', ask: 'ver armaduras e ferramentas', sells: ['armadura'], tools: true, says: ['Armadura boa é a que deixa o braço livre.', 'Placa rachada eu derreto e faço de novo.', 'Se voltar amassado, eu conserto.'] },
  noa: { name: 'Noa', trade: 'Encaixes da foice', ask: 'ver encaixes da foice', sells: ['encaixe'], says: ['Cabem duas pedras no cabo. Só duas. Eu já tentei três.', 'Frasco agora é com a Firmina. O meu explodia.', 'Cada pedra faz um barulhinho diferente.', 'Os selos da torre brilham igual à lanterna.'] },
  firmina: { name: 'Firmina', trade: 'Boticária e cozinheira', ask: 'ver poções, comidas, frascos e mudas', sells: [], pantry: true, sprigs: true, says: ['Come antes de sair. Lá fora você não vai ter mão livre.', 'Uma comida e uma poção de cada vez.', 'Tem sopa. Sempre tem sopa.'] },
  celeste: { name: 'Irmã Celeste', trade: 'Igreja da Vigília', ask: 'subir de nível e escolher poderes', says: ['Traz as centelhas, e você sobe de nível.', 'Escolhe sem medo. Aqui dá para desfazer.', 'A porta não tem tranca. Volta sempre.'] },
  tobias: { name: 'Tobias', trade: 'Porteiro da Torre de Babel', ask: 'subir a Torre de Babel', says: ['São dez andares, e cada um tem um guardião.', 'Lá em cima ninguém fala a nossa língua.', 'Se cair, sobe de novo. Eu não conto para ninguém.'] },
  // Montferraz. Quem vende, vende o que só há ali.
  zulmira: { name: 'Zulmira', trade: 'Jornaleira', ask: '', says: [''] },
  quim: { name: 'Quim', trade: 'Acendedor de lampiões', ask: '', says: [''] },
  dalva: { name: 'Dalva', trade: 'Mecânica', ask: 'ver armaduras e encaixes', sells: ['armadura', 'encaixe'], says: ['Tudo aqui já foi outra coisa.', 'Se esquentar, é normal. Se apitar, corre.', 'Me traz peça do Ferro-Velho, que eu devolvo pronta.'] },
  caetano: { name: 'Caetano', trade: 'Casa das Caldeiras', ask: '', says: [''] },
  isaura: { name: 'Isaura', trade: 'Relojoeira', ask: 'ver anéis e amuletos', sells: ['amuleto', 'anel'], says: ['Pode olhar. Só não encosta no que estiver andando.', 'Peça pequena dá mais trabalho que peça grande.', 'Você chegou na hora certa. Eu sei porque a hora é minha.'] },
  benta: { name: 'Benta', trade: 'Café do Mercado', ask: 'ver comidas, poções e frascos', sells: [], pantry: true, says: ['Senta que já sai. Não tem cadeira, mas já sai.', 'Tudo cozido no vapor do cano. Gasto zero.', 'Leva dois. Um para agora e um para quando você se arrepender.'] },
  // Amparo. O que eles vendem vai no barco, e não numa banca.
  anselmo: { name: 'Anselmo', trade: 'Zelador do Amparo', ask: '', says: [''] },
  vera: { name: 'Vera', trade: 'Médica', ask: '', says: [''] },
  dita: { name: 'Dita', trade: 'Nove anos', ask: '', says: [''] },
  horacio: { name: 'Horácio', trade: 'Professor de dança', ask: '', says: [''] },
  ines: { name: 'Inês', trade: 'Vidreira', ask: '', says: [''] },
  // Crowford.
  vicente: { name: 'Vicente', trade: 'Carteiro e porteiro', ask: '', says: [''] },
  odete: { name: 'Odete', trade: 'Padeira', ask: 'ver comidas, poções e frascos', sells: [], pantry: true, says: ['Come a ponta primeiro.', 'Tudo o que é quente nesta cidade passou por este forno.', 'Leva um para o caminho. E outro para a volta.'] },
  ciro: { name: 'Ciro', trade: 'Gravador de cartas', ask: 'ver o que ele grava', sells: ['amuleto', 'anel', 'encaixe', 'armadura'], says: ['Pode olhar. Com o olho, por favor.', 'Cada peça demora uma noite. As boas, duas.', 'Se brilhar no escuro, é porque ficou certo.'] },
  iolanda: { name: 'Iolanda', trade: 'Professora de céu', ask: '', says: [''] },
  martim: { name: 'Martim', trade: 'Aluno do Instituto', ask: '', says: [''] },
  augusta: { name: 'Augusta', trade: 'Reitora do Instituto', ask: '', says: [''] },
  brita: { name: 'Brita', trade: 'Mestra de forno', ask: '', says: [''] },
  lua: { name: 'Passagem da lua', trade: '', ask: 'voltar à jornada', says: [''] },
};
