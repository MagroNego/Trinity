/**
 * O diário: por que ir a cada lugar, em páginas. Cada uma vem de alguém, abre quando a anterior dele fecha, e leva a uma terra, a um bicho ou a uma
 * peça nova. A Lua escreve o fio principal; os moradores do Refúgio, o resto. Só dados e contas, sem tela.
 */
import { type Clan, FOES } from './foes';
import type { NeighborId } from './folk';
import type { ItemId, Journey, Loot } from './journey';
import { held, learnt, type Raw, stash, teach } from './life';
import type { Good, HomeGood } from './pantry';
import type { FoeKind } from './place';

/** O que fecha uma página: derrubar, trazer um despojo ou algo que se colhe, colher um dom, chegar a um lugar, ou vencer a torre. */
export type Goal =
  | { readonly fell: Clan; readonly n: number; /** Só os de um lugar de caça. */ readonly at?: string }
  | { readonly bring: Loot | Raw; readonly n: number }
  | { readonly gift: string } | { readonly reach: string } | { readonly crown: true } | { /** Calar uma arena. */ readonly quiet: string } | { /** Uma cena que ele tem de ouvir. */ readonly learned: string };
export interface Page {
  readonly id: string;
  /** O que ele rabisca no canto. */
  readonly art: Loot | ItemId | Raw;
  readonly title: string;
  readonly by: NeighborId;
  /** Só para quem está começando: numa jornada que já andou, ela não abre. */
  readonly first?: true;
  /** Só abre se isto valer, além do resto. */
  readonly when?: (j: Journey) => boolean;
  /** As páginas que têm de estar fechadas antes. */
  readonly after?: readonly string[];
  /** Só pede a quem já chegou a este nível: um pouco antes do nível do lugar para onde manda. O fio principal nunca espera por nível. */
  readonly level?: number;
  /** As conversas por onde ela passa antes da que a fecha. */
  readonly via?: readonly string[];
  /** O que ele escreve ao abrir a página, e o que acrescenta quando ela fecha: é o caderno dele, na voz dele. */
  readonly tale: string;
  readonly close: string;
  /** O que fazer agora. */
  readonly task: string | ((j: Journey) => string);
  /** O mesmo em poucas palavras, para o canto da tela: cabe numa linha, e a conta vai atrás. */
  readonly short: string | ((j: Journey) => string);
  readonly goal: Goal;
  /** O marco do mapa para onde ela aponta. */
  readonly where: string | ((j: Journey) => string);
  readonly pay: { readonly coins?: number; readonly sparks?: number; readonly goods?: readonly (readonly [Good, number])[]; /** O que alguém passa a saber fazer. */ readonly opens?: readonly ItemId[]; /** O Ashband. */ readonly ring?: true; /** Receitas que ele passa a saber cozinhar em casa, e quanto isso ensina do ofício. */ readonly teaches?: readonly HomeGood[]; readonly craft?: number };
}
/** O que se guarda: o que está aberto, o que fechou, quantos caíram para cada página, e qual ele segue. */
export interface Diary { open: string[]; done: string[]; tally: Record<string, number>; follow: string | null }
export const freshDiary = (): Diary => ({ open: [], done: [], tally: {}, follow: null });

/** O que falta com cada herdeiro, depois da primeira conversa. */
const HEIR_TASKS: Readonly<Record<'simao' | 'lidia' | 'abel', (j: Journey) => string>> = {
  simao: (j) => (j.found.includes('prova-simao') ? 'Volte a falar com o Simão, ao lado da árvore sem folhas, e lute com ele.' : 'Fale com o Simão, ao lado da árvore sem folhas, e corte mais trigo do que ele.'),
  lidia: (j) => (j.found.includes('prova-lidia') ? 'Volte a falar com a Lídia, no lugar seco da vila, e lute com ela.' : 'Fale com a Lídia, no lugar seco da vila. Gire as três comportas em volta da vila antes de a primeira fechar.'),
  abel: (j) => (j.found.includes('prova-abel') ? 'Volte a falar com o Abel, onde a neve derrete, e lute com ele.' : 'Fale com o Abel, onde a neve derrete, e traga uma brasa do braseiro da curva. Quando o vento soprar, pare.'),
};
const HEIR_SHORT: Readonly<Record<'simao' | 'lidia' | 'abel', (j: Journey) => string>> = {
  simao: (j) => (j.found.includes('prova-simao') ? 'Lute com o Simão' : 'Corte mais trigo do que o Simão'),
  lidia: (j) => (j.found.includes('prova-lidia') ? 'Lute com a Lídia' : 'Gire as três comportas da vila'),
  abel: (j) => (j.found.includes('prova-abel') ? 'Lute com o Abel' : 'Leve uma brasa até o Abel'),
};
/** Quem já tinha colhido a força de uma terra antes de saber que havia alguém segurando: ele veio saber quem foi. */
const owed = (heir: 'simao' | 'lidia' | 'abel', after: string, art: Page['art'], title: string, tale: string, close: string, where: string, pay: Page['pay']): Page => ({
  id: `cobra-${heir}`, art, title, by: 'lua', after: [after], when: (j) => !j.heard.includes(`cena:${heir}:fim`) && !j.heard.includes(`cena:${heir}:chega`), tale, close, task: HEIR_TASKS[heir], short: (j) => (j.heard.includes(`cena:${heir}:cobra`) ? HEIR_SHORT[heir](j) : `Fale com ${heir === 'lidia' ? 'a mulher do lugar seco' : heir === 'simao' ? 'o homem ao lado da árvore' : 'o homem do degelo'}`), goal: { learned: `${heir}:fim` }, where, pay,
});

export const PAGES: readonly Page[] = [
  // Antes de tudo: como se luta. Quem já passou do começo nem a vê.
  {
    id: 'treino', art: 'retalho', title: 'O espantalho', by: 'lua', first: true,
    tale: 'Eu nunca lutei com ninguém. Tem um espantalho velho na beira da estrada, logo depois do lago. Vou treinar nele antes de encontrar os soldados.',
    close: 'A lanterna tinha razão: é o mesmo movimento de cortar trigo. Só que oito vezes seguidas, e sem parar no meio.',
    task: 'Vá até o espantalho, na beira da estrada, e siga as teclas que aparecem. Primeiro no seu tempo, depois de uma vez.',
    short: 'Treine no espantalho',
    goal: { learned: 'treino' }, where: 'treino', pay: { coins: 40, sparks: 80 },
  },
  // O fio principal: quem escreve é a Lua, e ele fecha sozinho.
  {
    id: 'sino', art: 'selo', title: 'O caminho do Refúgio', by: 'lua',
    tale: 'A lanterna diz que perto da torre tem um lugar chamado Refúgio, com gente que conhece estas terras. Fica no fim da estrada do oeste. Vou até lá primeiro.',
    close: 'Cheguei. Tocaram um sino por minha causa. Todo mundo aqui já carregou esta lanterna, e todo mundo desistiu dela.',
    task: 'Siga a estrada do oeste até o Refúgio. Aperte M para ver o mapa.',
    short: 'Chegue ao Refúgio',
    goal: { reach: 'refugio' }, where: 'refugio', pay: { coins: 60, sparks: 60 },
  },
  {
    id: 'outono', art: 'ambar', title: 'A força do outono', by: 'lua',
    tale: 'Uma família segurava o outono para a colheita não estragar. Dizem que todos morreram, e o outono travou: são vinte anos de folha caindo. A força deles está numa árvore, a única sem folhas. Os mineiros já procuraram por ela, cavando pela raiz.',
    close: 'Tinha um vivo. O Simão segurou o outono sozinho por vinte anos, só para terminar uma colheita. Agora ele está dormindo, e o moinho voltou a girar.',
    task: (j) => (j.heard.includes('cena:simao:chega') ? HEIR_TASKS.simao(j) : j.found.includes('arvore') ? 'Vá até a árvore sem folhas, ao sul e a oeste.' : 'Entre na Mina das Raízes, a leste, e olhe a raiz no fundo dela: ela aponta para a árvore.'),
    short: (j) => (j.heard.includes('cena:simao:chega') ? HEIR_SHORT.simao(j) : j.found.includes('arvore') ? 'Vá até a árvore sem folhas' : 'Ache a raiz na Mina das Raízes'),
    goal: { gift: 'bosque' }, where: (j) => (j.found.includes('arvore') ? 'arvore' : 'mina'), pay: { coins: 200, sparks: 300 },
  },
  {
    id: 'chuva', art: 'gota', title: 'A força da chuva', by: 'lua', after: ['outono'],
    tale: 'Na vila do sul, uma mulher segurou a chuva no céu por quarenta anos. Quando ela morreu, a água começou a cair toda de uma vez, e já são nove anos. A força dela está no único lugar da vila que não molha.',
    close: 'A Lídia largou a chuva que a mãe dela segurava, e parou de chover. As pessoas podem voltar para casa. A lanterna ficou quieta quando viu um poste de luz caído, e não quis dizer por quê.',
    task: (j) => (j.heard.includes('cena:lidia:chega') ? HEIR_TASKS.lidia(j) : 'Siga a estrada do sul até a Vila da Chuva e ache o único lugar que não molha.'),
    short: (j) => (j.heard.includes('cena:lidia:chega') ? HEIR_SHORT.lidia(j) : 'Ache o lugar seco na Vila da Chuva'),
    goal: { gift: 'chuva' }, where: 'vila', pay: { coins: 400, sparks: 700 },
  },
  {
    id: 'verdade', art: 'selo', title: 'O que ela quer', by: 'lua', after: ['chuva'], via: ['mirela:promessa', 'celeste:segredo'],
    tale: 'A lanterna prometeu uma coisa diferente para cada pessoa que a carregou. Para mim, disse que solta a minha mão no alto da torre. Mas ela nunca disse o que ganha com isso. Eu quero saber antes de subir.',
    close: 'Ela é o último pedaço da chama de um farol. A luz dele não deixava as pessoas virarem obscuros. Tentaram usar a chama para ter energia sem fim, e o farol explodiu. A gente vai acender ele de novo.',
    task: (j) => (j.heard.includes('cena:celeste:segredo') ? 'Sente numa fogueira e pergunte para a lanterna o que ela é.' : j.heard.includes('cena:mirela:promessa') ? 'Fale com a irmã Celeste, na igreja do Refúgio. Ela sabe o que a lanterna quer.' : 'Fale com a Mirela, no Refúgio, sobre o que a lanterna promete.'),
    short: (j) => (j.heard.includes('cena:celeste:segredo') ? 'Fale com a lanterna, na fogueira' : j.heard.includes('cena:mirela:promessa') ? 'Fale com a irmã Celeste' : 'Fale com a Mirela'),
    goal: { learned: 'lua:chama' }, where: (j) => (j.heard.includes('cena:celeste:segredo') ? 'pouso-oeste' : 'refugio'), pay: { sparks: 800 },
  },
  {
    id: 'calor', art: 'brasa', title: 'A força do calor', by: 'lua', after: ['chuva'],
    tale: 'No Passo da Nevasca, quem queria atravessar a serra pagava com um pouco do calor do corpo. Dizem que a família que cobrava morreu, e que o calor de todo mundo ficou preso lá em cima. Num ponto só, a neve derrete.',
    close: 'O Abel guardava o calor de todo mundo e morria de frio. Ele largou, e o calor voltou para os donos. A neve está derretendo no caminho. Agora só falta a torre.',
    task: (j) => (j.heard.includes('cena:abel:chega') ? HEIR_TASKS.abel(j) : 'Passe pelo Portão do Sul, depois da vila, e suba até o Passo da Nevasca. Ache o único ponto onde a neve derrete.'),
    short: (j) => (j.heard.includes('cena:abel:chega') ? HEIR_SHORT.abel(j) : 'Ache onde a neve derrete, no Passo'),
    goal: { gift: 'neve' }, where: 'passo', pay: { coins: 600, sparks: 1200 },
  },
  {
    id: 'babel', art: 'selo', title: 'Os dez andares', by: 'lua', after: ['calor'],
    tale: 'Com as três forças, a luz dela chega até o alto. São dez andares, e em cada um tem um guardião. Do outro lado do último fica a cidade dela, e o farol.',
    close: 'Venci os dez andares. No topo tem uma porta, e atrás dela está a cidade da Lua.',
    task: 'Fale com o Tobias, no Refúgio, e suba a Torre de Babel até o décimo andar.',
    short: 'Suba a Torre de Babel',
    goal: { crown: true }, where: 'refugio', pay: { coins: 2500 },
  },
  {
    id: 'farol', art: 'selo', title: 'O farol apagado', by: 'lua', after: ['babel'],
    tale: 'A cidade da Lua fica atrás da porta do topo da torre. O farol está lá, apagado há trinta anos. É só encostar a chama da lanterna nele, e o escuro acaba.',
    close: 'O cientista que apagou o farol ainda está vivo. Ele tem um pedaço da chama no peito. Me derrubou com um golpe só, me jogou para fora e fechou a passagem. Tem que existir outro caminho.',
    task: 'Fale com o Tobias, no Refúgio, e atravesse a passagem no topo da torre.',
    short: 'Atravesse a passagem do topo',
    goal: { learned: 'lua:selo' }, where: 'refugio', pay: { sparks: 6000 },
  },
  // Os moradores.
  // Quem jogou antes de eles aparecerem acha os três à espera.
  owed('simao', 'outono', 'ambar', 'O dono do outono', 'Tem um homem parado ao lado da árvore sem folhas, com duas foices na mão. Ele está lá desde que eu levei a força do outono. Acho que é comigo.', 'O Simão segurou o outono sozinho por vinte anos, para terminar uma colheita. Agora terminou.', 'arvore', { coins: 900, sparks: 1600 }),
  owed('lidia', 'chuva', 'gota', 'A filha da chuva', 'No lugar seco da vila tem uma mulher de braço erguido, segurando alguma coisa que não dá para ver. Parou de chover, e ela não foi embora.', 'A Lídia segurava a água que tinha ficado presa embaixo da vila. A mão dela abriu, e ela foi dormir.', 'seco', { coins: 1200, sparks: 2200 }),
  owed('abel', 'calor', 'brasa', 'Quem cobrava o pedágio', 'Onde a neve derretia tem um homem grande, enrolado em cobertor dos outros, tremendo. Ele olha para a minha lanterna como quem reconhece uma dívida.', 'O Abel escondia um resto do calor dos outros e continuava com frio. Largou, e sentou perto do fogo.', 'degelo', { coins: 1500, sparks: 2800 }),
  {
    id: 'clareira', art: 'retalho', title: 'Os soldados da clareira', by: 'tobias', after: ['sino'],
    tale: 'O Tobias já foi soldado. Os homens da clareira do lago serviram com ele: morreram há vinte anos e não param de levantar. A minha foice faz eles descansarem, pelo menos por uma noite.',
    close: 'Derrubei doze. O Tobias tocou o sino uma vez, baixinho.',
    task: 'Derrube doze soldados na Clareira dos Soldados, ao lado do lago.',
    short: 'Soldados da Clareira',
    goal: { fell: 'gente', n: 12, at: 'clareira' }, where: 'clareira', pay: { coins: 140, sparks: 150, goods: [['seiva', 3]] },
  },
  {
    id: 'galhada', art: 'galhada', title: 'O caldo da Firmina', by: 'firmina', after: ['sino'],
    tale: 'A Firmina quer moer ponta de chifre para fazer um caldo que dá força. Os cervos daqui têm chifres enormes, porque o outono não acaba e eles não caem.',
    close: 'O caldo ficou bom. Eu só não quero pensar no que tem dentro.',
    task: 'Traga oito pontas de galhada para a Firmina. Os cervos ficam no Pasto dos Cervos.',
    short: 'Pontas de galhada',
    goal: { bring: 'galhada', n: 8 }, where: 'pasto', pay: { coins: 180, sparks: 220, goods: [['caldo', 2], ['guisado', 1]] },
  },
  {
    id: 'brasa', art: 'brasa', title: 'Fogo que não apaga', by: 'mirela', after: ['galhada'],
    tale: 'Alguns cervos do pasto têm uma brasa na ponta do chifre, e ela nunca apaga. Com três, a Mirela faz um amuleto.',
    close: 'A Mirela segurou as brasas com a mão, sem luva. O amuleto já está à venda.',
    task: 'Traga três brasas para a Mirela. Só alguns cervos do Pasto dos Cervos têm uma.',
    short: 'Brasas do Pasto dos Cervos',
    goal: { bring: 'brasa', n: 3 }, where: 'pasto', pay: { coins: 200, sparks: 320, opens: ['galho'] },
  },
  {
    id: 'galope', art: 'presa', title: 'A pedra que corre', by: 'noa', level: 3, after: ['galhada'],
    tale: 'Noa está fazendo uma pedra para a foice que deixa o golpe mais pesado. Precisa de presas de lobo, porque lobo corre muito. Eu não entendi, mas Noa parece saber o que faz.',
    close: 'Encostei a pedra no ouvido, e parece um cavalo correndo.',
    task: 'Traga seis presas de lobo para Noa. Tem lobo no covil ao sul do Refúgio e no Pasto dos Cervos.',
    short: 'Presas de lobo',
    goal: { bring: 'presa', n: 6 }, where: 'pasto', pay: { coins: 160, sparks: 260, opens: ['galope'] },
  },
  {
    id: 'couro', art: 'couro', title: 'Um casaco de urso', by: 'bastiao', level: 5, after: ['clareira'],
    tale: 'O Bastião quer me fazer um casaco que aguente pancada. Precisa de couro de urso. Os ursos daqui não dormem há vinte anos, porque o inverno não chega.',
    close: 'O casaco está pronto. Tem musgo crescendo nele, e o Bastião disse que ajuda.',
    task: 'Traga quatro couros de urso para o Bastião. Os ursos ficam no Barranco dos Ursos, antes da mina.',
    short: 'Couros de urso',
    goal: { bring: 'couro', n: 4 }, where: 'barranca', pay: { coins: 260, sparks: 520, opens: ['musgo'] },
  },
  {
    id: 'sono', art: 'couro', title: 'Seis velas', by: 'celeste', level: 6, after: ['couro'],
    tale: 'A irmã Celeste tem pena dos ursos. Diz que eles não têm raiva, têm sono. Pediu descanso para seis, e vai acender uma vela para cada um.',
    close: 'Ela acendeu seis velas, e me deu uma sétima.',
    task: 'Derrube seis ursos no Barranco dos Ursos.',
    short: 'Ursos do Barranco',
    goal: { fell: 'urso', n: 6, at: 'barranca' }, where: 'barranca', pay: { sparks: 1000, goods: [['cinza', 2]] },
  },
  {
    id: 'carta', art: 'retalho', title: 'Uma carta para o leste', by: 'mirela', level: 10, after: ['chuva', 'brasa'],
    tale: 'A Mirela nasceu numa cidade a leste, Montferraz. Há trinta anos a estrada se apagou, ninguém mais entrou nem saiu, e a irmã dela, Zulmira, ficou lá dentro. Eu vou levar uma carta.',
    close: 'A Zulmira leu a carta na minha frente, duas vezes. A Mirela não me cobrou nada. Nunca vi isso acontecer.',
    task: (j) => (j.heard.includes('cena:zulmira:carta') ? 'Volte ao Refúgio e conte para a Mirela que a carta chegou.' : 'Leve a carta para a Zulmira, em Montferraz. A estrada para o leste sai da estrada do sul, antes da vila.'),
    short: (j) => (j.heard.includes('cena:zulmira:carta') ? 'Conte para a Mirela' : 'Leve a carta para a Zulmira'),
    goal: { learned: 'zulmira:carta' }, where: (j) => (j.heard.includes('cena:zulmira:carta') ? 'refugio' : 'cidade'), pay: { coins: 420, sparks: 900 },
  },
  {
    id: 'gota', art: 'gota', title: 'A chuva parada', by: 'mirela', level: 8, after: ['brasa'],
    tale: 'Perto da vila, a água da chuva para no pelo dos bichos e não cai mais. A Mirela quer quatro dessas gotas para fazer um anel.',
    close: 'As gotas não caem nem com o anel de cabeça para baixo.',
    task: 'Traga quatro gotas paradas para a Mirela. Os bichos da Várzea Alagada, a oeste da vila, têm no pelo.',
    short: 'Gotas da Várzea Alagada',
    goal: { bring: 'gota', n: 4 }, where: 'varzea', pay: { coins: 380, sparks: 900, opens: ['orvalho'] },
  },
  {
    id: 'coro', art: 'semente', title: 'Os druidas', by: 'celeste', level: 13, after: ['sono', 'chuva'],
    tale: 'Os druidas cantavam para as árvores dormirem no fim do outono. Como o outono não acabava, cantaram vinte anos sem parar, e as árvores enlouqueceram. Agora o outono acabou, e eles já não sabem parar.',
    close: 'Seis se calaram. A mata está mais quieta.',
    task: 'Derrube seis druidas na Mata dos Druidas, a oeste. Comece pelo que estiver cantando.',
    short: 'Druidas da mata',
    goal: { fell: 'druida', n: 6, at: 'coro' }, where: 'coro', pay: { coins: 420, sparks: 1500 },
  },
  {
    id: 'semente', art: 'semente', title: 'A semente que canta', by: 'noa', level: 14, after: ['coro'],
    tale: 'Cada druida canta com uma semente na boca. Noa quer três, para fazer uma pedra que canta também. Não sabe dizer para que serve.',
    close: 'Agora a música não sai da cabeça de Noa. Nem da minha.',
    task: 'Traga três sementes para Noa. Quem tem são os druidas da Mata dos Druidas.',
    short: 'Sementes de druida',
    goal: { bring: 'semente', n: 3 }, where: 'coro', pay: { coins: 480, sparks: 1300, opens: ['cantiga'] },
  },
  {
    id: 'cerne', art: 'casca', title: 'Madeira que anda', by: 'bastiao', level: 14, after: ['coro'],
    tale: 'As árvores da mata dos druidas estão andando. O Bastião diz que madeira que anda não quebra, só dobra, e quer oito cascas para fazer uma armadura.',
    close: 'Uma das cascas tentou fugir pela porta. O avô dele tinha razão.',
    task: 'Traga oito cascas para o Bastião. São das árvores que andam na Mata dos Druidas.',
    short: 'Cascas de árvore que anda',
    goal: { bring: 'casca', n: 8 }, where: 'coro', pay: { coins: 520, sparks: 1400, opens: ['cerne'] },
  },
  {
    id: 'veio', art: 'adamantita', title: 'O metal do fundo da mina', by: 'bastiao', level: 17, after: ['couro', 'chuva'],
    tale: 'Os mineiros venderam para o Bastião uma lasca que não é ferro. É adamantita, o metal mais duro que existe. Ela vem do fundo da mina, e a raiz que fechava a descida secou.',
    close: 'A parede quente do fundo da mina não é uma parede. É um bicho dormindo.',
    task: 'Traga três adamantitas para o Bastião. Elas estão no fundo da Mina das Raízes, depois da raiz seca.',
    short: 'Adamantitas do fundo da mina',
    goal: { bring: 'adamantita', n: 3 }, where: 'mina', pay: { coins: 700, sparks: 2200, opens: ['veio'] },
  },
  {
    id: 'dragao', art: 'adamantita', title: 'O dragão que acorda', by: 'noa', level: 18, after: ['veio'],
    tale: 'Noa encostou o ouvido na lasca e ouviu um coração. No fundo da mina dorme um dragão, e as picaretas estão acordando ele. Se sair de lá com raiva, o Refúgio acaba.',
    close: 'Ele acordou, e eu cheguei antes de ele sair. Agora está descansando.',
    task: 'Desça até o fundo da Mina das Raízes e vença o dragão. Quebre primeiro as pedras do corpo dele.',
    short: 'Vença o dragão da mina',
    goal: { fell: 'dragao', n: 1 }, where: 'mina', pay: { coins: 1200, sparks: 4000, opens: ['lasca'] },
  },
  {
    id: 'geada', art: 'geada', title: 'O casaco quente', by: 'bastiao', level: 14, after: ['couro', 'chuva'],
    tale: 'Os ursos do Passo são brancos, e o couro deles não congela. O Bastião quer duas lascas de geada para descobrir por quê.',
    close: 'O bicho esconde o calor dentro do pelo. O Bastião fez um manto igual.',
    task: 'Traga duas lascas de geada para o Bastião. Os bichos brancos do Passo têm no pelo.',
    short: 'Lascas de geada',
    goal: { bring: 'geada', n: 2 }, where: 'branco', pay: { coins: 520, sparks: 1100, opens: ['inverno'] },
  },
  {
    id: 'espantalho', art: 'botao', title: 'O espantalho', by: 'firmina', level: 4, after: ['sino'],
    tale: 'A Firmina fez um espantalho para a família do outono. A família morreu, e ele continuou trabalhando: anda e ataca quem chega perto do Templo Caído.',
    close: 'Eu disse a ele que o trabalho tinha acabado, e ele sentou. O botão era o olho dele.',
    task: 'Entre no Templo Caído, ao lado do lago, e vença o espantalho.',
    short: 'Vença o espantalho do templo',
    goal: { quiet: 'templo' }, where: 'templo', pay: { coins: 180, sparks: 260, goods: [['seiva', 3]] },
  },
  {
    id: 'covil', art: 'presa', title: 'Os cachorros do Refúgio', by: 'tobias', level: 3, after: ['clareira'],
    tale: 'Os lobos do sul eram os cachorros daqui. Fugiram, ficaram selvagens e agora atacam as ovelhas. O Tobias vai tocar o sino, para o caso de algum querer voltar.',
    close: 'Nenhum voltou. O Tobias tocou a noite inteira.',
    task: 'Derrube quinze lobos no Covil dos Lobos, ao sul do Refúgio.',
    short: 'Lobos do Covil',
    goal: { fell: 'lobo', n: 15, at: 'covil' }, where: 'covil', pay: { coins: 220, sparks: 360 },
  },
  {
    id: 'eira', art: 'placa', title: 'A colheita que ninguém buscou', by: 'mirela', level: 7, after: ['espantalho'],
    tale: 'Vinte anos atrás, a Mirela contratou vinte homens para uma colheita e nunca mandou a carroça buscar. Eles morreram esperando, e ainda estão lá, em fila.',
    close: 'Os sacos estavam todos lá, duzentos e doze. A Mirela me pagou o que devia a eles.',
    task: 'Derrube vinte homens no Campo da Colheita, entre o trigal e a mina.',
    short: 'Homens do Campo da Colheita',
    goal: { fell: 'gente', n: 20, at: 'eira' }, where: 'eira', pay: { coins: 420, sparks: 640 },
  },
  {
    id: 'lavadeira', art: 'sabao', title: 'A tia da Firmina', by: 'firmina', level: 9, after: ['espantalho', 'chuva'],
    tale: 'A tia da Firmina lavava a roupa da vila, no portão do sul. A Firmina foi embora sem esperar por ela, faz nove anos, e não tem coragem de ir ver como ela está.',
    close: 'Ela ainda lavava o mesmo lençol. A mancha já tinha saído fazia tempo.',
    task: 'Vença a Lavadeira, no Portão do Sul, depois da vila.',
    short: 'Vença a Lavadeira',
    goal: { quiet: 'portao-sul' }, where: 'portao-sul', pay: { coins: 640, sparks: 1200 },
  },
  {
    id: 'cobrador', art: 'alianca', title: 'O Cobrador', by: 'celeste', level: 14, after: ['lavadeira'],
    tale: 'Quando a irmã Celeste era criança, o pai dela pagou a passagem dos dois com o calor das mãos, e elas nunca mais esquentaram. Quem cobrava ainda está no lago gelado.',
    close: 'Ele guardava o calor de todo mundo em brasas. Soltei todas. A Celeste acordou com as mãos quentes.',
    task: 'Vença o Cobrador, no Lago do Pedágio, no Passo da Nevasca. Depois dele a escadaria fica livre.',
    short: 'Vença o Cobrador',
    goal: { quiet: 'lago-gelado' }, where: 'lago-gelado', pay: { coins: 1100, sparks: 2400 },
  },
  {
    id: 'toca', art: 'couro', title: 'Dez ursos brancos', by: 'bastiao', level: 18, after: ['geada'],
    tale: 'O Bastião precisa de mais couro branco. Pediu para eu olhar antes se tem filhote, e voltar sem nada se tiver.',
    close: 'Não tinha filhote. Olhei duas vezes.',
    task: 'Derrube dez ursos na Toca do Urso Branco, a oeste do Campo Branco.',
    short: 'Ursos da Toca',
    goal: { fell: 'urso', n: 10, at: 'toca' }, where: 'toca', pay: { coins: 1000, sparks: 3200 },
  },
  {
    id: 'vigilia', art: 'vigilia', title: 'Os trinta do cemitério', by: 'tobias', level: 22, after: ['covil', 'cobrador'],
    tale: 'O Tobias me contou a verdade. Eram trinta e um soldados de guarda num cemitério, esperando um sino tocar. Ele levou a única luz, esta lanterna, disse que ia buscar ajuda e nunca voltou. Os outros trinta continuam esperando.',
    close: 'Acabou. Eu disse a eles que já era de manhã. O Tobias tocou o sino pela última vez.',
    task: 'Derrube os trinta soldados no Cemitério da Vigília, a oeste da mata.',
    short: 'Soldados da Vigília',
    goal: { fell: 'gente', n: 30, at: 'vigilia' }, where: 'vigilia', pay: { coins: 1800, sparks: 6000 },
  },
  {
    id: 'coracao', art: 'casca', title: 'As árvores com pernas', by: 'bastiao', level: 24, after: ['cerne', 'vigilia'],
    tale: 'O avô do Bastião contava que fugiu de uma árvore com pernas e perdeu uma bota. Ninguém acreditou. O Bastião achou a bota na beira da mata, e agora quer saber se é verdade.',
    close: 'É verdade. As mais novas até correm.',
    task: 'Derrube dez árvores que andam no Coração da Mata, a oeste da Mata dos Druidas.',
    short: 'Árvores do Coração da Mata',
    goal: { fell: 'arvore', n: 10, at: 'coracao' }, where: 'coracao', pay: { coins: 2200, sparks: 9000 },
  },
  {
    id: 'escamas', art: 'escama', title: 'O povo do riacho', by: 'bastiao', level: 13, after: ['couro', 'gota'],
    tale: 'Os atlantes moravam num riacho, e alguém enterrou o riacho com eles dentro. O Bastião quer escamas, que não enferrujam. Pediu para eu conversar, se algum deles quiser.',
    close: 'Nenhum quis conversar.',
    task: 'Traga doze escamas para o Bastião. Os atlantes moram no fundo da Cisterna.',
    short: 'Escamas de atlante',
    goal: { bring: 'escama', n: 12 }, where: 'cisterna', pay: { coins: 520, sparks: 1500, opens: ['escamada'] },
  },
  {
    id: 'nascente', art: 'concha', title: 'O bicho do poço', by: 'firmina', level: 14, after: ['escamas'],
    tale: 'A água do Refúgio vem do fundo da Cisterna, e hoje veio um dente no balde. Tem um leviatã morando lá.',
    close: 'Dentro da água ele não se machuca. Tive que esvaziar a bacia primeiro.',
    task: 'Vença o leviatã, no fundo da Cisterna. Gire as duas comportas para esvaziar a bacia: na água, ele não se machuca.',
    short: 'Vença o leviatã da Cisterna',
    goal: { fell: 'leviata', n: 1 }, where: 'cisterna', pay: { coins: 1000, sparks: 3000 },
  },
  {
    id: 'medula', art: 'medula', title: 'O osso que flutua', by: 'mirela', level: 20, after: ['escamas', 'cerne'],
    tale: 'Osso de gigante flutua. A Mirela quer seis medulas para fazer o amuleto mais forte da loja. Os gigantes moram nos terraços do Pomar Suspenso.',
    close: 'Ela precisou sentar em cima da bigorna para o osso não levar tudo embora.',
    task: 'Traga seis medulas para a Mirela. Os gigantes vivem nos terraços do Pomar Suspenso, acima do mirante.',
    short: 'Medulas de gigante',
    goal: { bring: 'medula', n: 6 }, where: 'pomar', pay: { coins: 900, sparks: 3200, opens: ['caroco'] },
  },
  {
    id: 'pomareiro', art: 'tesoura', title: 'O gigante mais velho', by: 'celeste', level: 21, after: ['medula'],
    tale: 'O pai da irmã Celeste aprendeu a podar com um gigante, o Pomareiro. O pomar subiu para o céu com ele em cima, e ninguém avisou que o trabalho acabou.',
    close: 'Ele sentou embaixo de uma árvore e fechou os olhos. As maçãs são do tamanho da minha cabeça.',
    task: 'Vença o Pomareiro, no alto do Pomar Suspenso. Ataque quando a marreta dele prender no chão.',
    short: 'Vença o Pomareiro',
    goal: { fell: 'pomareiro', n: 1 }, where: 'pomar', pay: { coins: 1800, sparks: 5200 },
  },
  // Montferraz.
  {
    id: 'lampioes', art: 'ponta', title: 'Nove lampiões', by: 'quim', level: 30,
    tale: 'O Quim acende os lampiões da cidade. Os nove da estrada do oeste estão apagados há trinta anos, porque os obscuros não deixam ele chegar perto. Ninguém sabe o que eles são. Têm medo de luz.',
    close: 'O Quim acendeu os nove. Agora, de longe, dá para ver que tem alguém morando ali.',
    task: 'Derrube quinze obscuros na Estrada Apagada, ao norte da estrada, a oeste da cidade.',
    short: 'Obscuros da Estrada Apagada',
    goal: { fell: 'obscuro', n: 15, at: 'cerco' }, where: 'cerco', pay: { coins: 420, sparks: 950, goods: [['seiva', 4]] },
  },
  {
    id: 'caldeira', art: 'placa', title: 'A nona caldeira', by: 'dalva', level: 8,
    tale: 'A Dalva conserta as máquinas da cidade. Está construindo uma caldeira nova, escondida do Caetano, e não quis me dizer por quê. Precisa de ferro grosso.',
    close: 'A caldeira nova funciona com carvão. A dona Ofélia está cansada, e a cidade não sabe. A Dalva vai me chamar quando estiver pronta.',
    task: 'Traga cinco placas rachadas para a Dalva. Os brutos do Campo da Colheita, ao lado da mina, vestem armadura grossa.',
    short: 'Placas rachadas',
    goal: { bring: 'placa', n: 5 }, where: 'eira', pay: { coins: 520, sparks: 1200, goods: [['caldo', 2]] },
  },
  {
    id: 'horta', art: 'navalha', title: 'A horta da Benta', by: 'benta', level: 12,
    tale: 'A Benta tinha uma horta no brejo ao sul da cidade, onde a água sai morna do cano. Os javalis acharam o lugar, gostaram e cresceram demais. Ninguém mais tem coragem de ir lá.',
    close: 'Derrubei doze. Sobrou um pé de couve, e a Benta achou que já servia.',
    task: 'Derrube doze javalis no Brejo Morno, ao sul da cidade, depois da ponte de ferro.',
    short: 'Javalis do Brejo Morno',
    goal: { fell: 'javali', n: 12, at: 'brejo' }, where: 'brejo', pay: { coins: 460, sparks: 1300, goods: [['assado', 3]] },
  },
  {
    id: 'jantar', art: 'trufa', title: 'Um prato quente', by: 'benta', level: 14, after: ['horta'],
    tale: 'A dona Ofélia faz cinquenta e dois anos de caldeira, e ninguém vai dizer nada. A Benta quer mandar um jantar para ela, com trufa. Os javalis do brejo cavam o barro atrás delas.',
    close: 'O prato voltou limpo, com um bilhete. Quem ferve a água da cidade inteira janta frio todo dia.',
    task: 'Traga quatro trufas para a Benta. Os javalis do Brejo Morno desenterram, e os velhos acham mais.',
    short: 'Trufas do brejo',
    goal: { bring: 'trufa', n: 4 }, where: 'brejo', pay: { coins: 560, sparks: 1800, opens: ['colar'] },
  },
  {
    id: 'relogio', art: 'engrenagem', title: 'A hora certa', by: 'isaura', level: 15,
    tale: 'O relógio da torre atrasa, e a Isaura acerta ele toda semana, de madrugada, sem contar para ninguém. Precisa de engrenagens novas. As máquinas do Ferro-Velho estão cheias delas.',
    close: 'A cidade vai acordar na hora certa, e ninguém vai perceber. Só eu e a Isaura sabemos.',
    task: 'Traga dez engrenagens para a Isaura. As máquinas do Ferro-Velho, a leste da cidade, deixam cair.',
    short: 'Engrenagens do Ferro-Velho',
    goal: { bring: 'engrenagem', n: 10 }, where: 'ferro', pay: { coins: 480, sparks: 1700, opens: ['ponteiro'] },
  },
  {
    id: 'mulas', art: 'valvula', title: 'As mulas de ferro', by: 'dalva', level: 16, after: ['caldeira'],
    tale: 'O pai da Dalva fez doze mulas a vapor para trazer carvão. Quando o cerco fechou, elas ficaram do lado de fora, e ninguém desligou. Faz trinta anos que andam sozinhas.',
    close: 'Quando param, elas apitam baixinho. O pai da Dalva fez assim para a família saber que estava tudo bem.',
    task: 'Derrube quinze máquinas no Ferro-Velho, a leste da cidade. Elas viram devagar: ataque por trás.',
    short: 'Máquinas do Ferro-Velho',
    goal: { fell: 'maquina', n: 15, at: 'ferro' }, where: 'ferro', pay: { coins: 620, sparks: 2400, opens: ['pistao'] },
  },
  {
    id: 'nomes', art: 'insignia', title: 'O nome de cada um', by: 'zulmira', level: 30, after: ['lampioes'],
    tale: 'Em trinta anos, duzentas e seis pessoas tentaram sair de Montferraz. Ninguém sabe quem conseguiu. Mas toda mala tem uma etiqueta com nome, e os obscuros carregam o que pegam. A Zulmira quer dar a notícia às famílias.',
    close: 'Saiu na primeira página, só com os nomes. A mãe do Bento parou de pôr o prato dele na mesa.',
    task: 'Traga quatro etiquetas de mala para a Zulmira. Os obscuros do Bairro Velho, ao norte da Estrada Apagada, carregam algumas.',
    short: 'Etiquetas de mala',
    goal: { bring: 'insignia', n: 4 }, where: 'linha', pay: { coins: 760, sparks: 3400, opens: ['sinete'] },
  },
  {
    id: 'trabuco', art: 'casaca', title: 'Onze postes', by: 'caetano', level: 30, after: ['nomes'],
    tale: 'O Bairro Velho ficou do lado de fora na primeira noite. Agora os obscuros de lá estão apagando os postes do norte da cidade, um por noite. Faltam onze para o muro. O Caetano não mandou. Pediu.',
    close: 'Naquela noite nenhum poste se apagou. O Caetano disse obrigado, e parecia que doía.',
    task: 'Derrube vinte e quatro obscuros no Bairro Velho. O vulto some e aparece nas suas costas: vire-se e apare.',
    short: 'Obscuros do Bairro Velho',
    goal: { fell: 'obscuro', n: 24, at: 'linha' }, where: 'linha', pay: { coins: 900, sparks: 5200, opens: ['casaca'] },
  },
  {
    id: 'apagador', art: 'pavio', title: 'Quem apaga os postes', by: 'quim', level: 30, after: ['trabuco'],
    tale: 'Na noite em que tudo começou, o Quim viu quem apagou os postes: uma coisa alta, com uma vara e um sino na ponta. Ele correu, e nunca contou para ninguém. Aquilo ainda está na praça do Bairro Velho.',
    close: 'Tinha um pavio de cada poste que apagou. O Quim achou o da porta da mãe dele, e foi comigo até lá acender.',
    task: 'Vença o Apagador na Praça dos Quatro Postes. No escuro quase nada o fere: encoste a lanterna num poste apagado, e ele acende.',
    short: 'Vença o Apagador na praça velha',
    goal: { fell: 'obscuro', n: 1, at: 'praca' }, where: 'praca', pay: { coins: 1800, sparks: 9000, opens: ['mecha', 'negrume'] },
  },
  // Amparo.
  {
    id: 'fita', art: 'fitinha', title: 'A fita azul', by: 'quim', level: 15, after: ['caldeira'],
    tale: 'A Inês, mulher do Quim, foi mandada para o Amparo há dois anos. É para lá que a cidade manda quem está virando planta. Ele quer que ela tenha uma fita igual à do poste. O Quim acha que lá vivem bem: até vendem um bálsamo, que ele passa no dedo.',
    close: 'O bálsamo é feito com a folha deles. O nome da Inês estava riscado no fundo do pote do Quim. Ele demora no poste catorze toda noite, que é o da fita dela, e ela vê de lá.',
    task: (j) => (j.heard.includes('cena:ines:fita') ? 'Volte a Montferraz e conte para o Quim.' : 'Leve a fita para a Inês, no alto da beira do vale do Amparo. A trilha sai da estrada do sul, para o lado do poente.'),
    short: (j) => (j.heard.includes('cena:ines:fita') ? 'Conte para o Quim' : 'Leve a fita para a Inês'),
    goal: { learned: 'ines:fita' }, where: (j) => (j.heard.includes('cena:ines:fita') ? 'cidade' : 'amparo'), pay: { coins: 520, sparks: 2400, opens: ['fitinha'] },
  },
  {
    id: 'leitura', art: 'retalho', title: 'O jornal de março', by: 'dita', level: 15,
    tale: 'A Dita tem nove anos e lê jornal para o pai, que já virou árvore. Ela lê até o anúncio do bálsamo, porque é feito dele. O jornal é de dois anos atrás, e rasgou na parte boa.',
    close: 'A Zulmira recortou o anúncio de todos os jornais. A Dita achou uma pena. Ela começou pelo de março, que tem o cachorro pescador, e jura que o pai riu.',
    task: (j) => (j.heard.includes('cena:zulmira:jornais') ? 'Leve os jornais para a Dita, no Amparo.' : 'Peça jornais para a Zulmira, na praça de Montferraz.'),
    short: (j) => (j.heard.includes('cena:zulmira:jornais') ? 'Leve os jornais para a Dita' : 'Peça jornais para a Zulmira'),
    goal: { learned: 'zulmira:jornais' }, where: (j) => (j.heard.includes('cena:zulmira:jornais') ? 'amparo' : 'cidade'), pay: { coins: 180, sparks: 2200, goods: [['caldo', 3]] },
  },
  // O que o Amparo ensina a quem colhe. Vêm antes das lascas: ajuda-se primeiro, e acaba-se com a praga depois.
  {
    id: 'balsamo', art: 'salvia', title: 'Ninguém dentro', by: 'vera', level: 15, after: ['fita'],
    tale: 'A Vera viu a minha seiva de bétula e ficou parada, olhando para o frasco. Dá para fazer bálsamo com planta de verdade. Eles nunca fizeram, porque lá quem ainda anda não fecha a mão, e quem fecha a mão não anda.',
    close: 'Deu quatro potes, e a Vera deixou o fundo em branco. Ela me ensinou a fazer.',
    task: 'Traga dez sálvias para a Vera. Dá no Bosque, e se colhe com a foicinha.',
    short: 'Sálvias para o bálsamo',
    goal: { bring: 'salvia', n: 10 }, where: 'amoral', pay: { coins: 260, sparks: 2400, goods: [['balsamo', 2]], teaches: ['balsamo'], craft: 60 },
  },
  {
    id: 'licenca', art: 'salgueiro', title: 'Mais raso', by: 'anselmo', level: 15, after: ['balsamo'],
    tale: 'O Anselmo olhou os meus calos e disse que eu corto fundo demais. Ele tira casca há trinta anos sem matar. Aprendeu com a dona Aurora, quando ela ainda falava.',
    close: 'Dez varas, e os salgueiros estão todos vivos. Na primeira eu tremi. O Anselmo disse que a primeira dele foi muito pior.',
    task: 'Traga dez varas de salgueiro para o Anselmo. Dá na Vila da Chuva, e se colhe com o machado.',
    short: 'Varas de salgueiro',
    goal: { bring: 'salgueiro', n: 10 }, where: 'salgueiral', pay: { coins: 260, sparks: 2400, craft: 60 },
  },
  {
    id: 'canteiro', art: 'hortela', title: 'O canteiro da Dita', by: 'dita', level: 15, after: ['balsamo'],
    tale: 'A Dita quer plantar o que a Vera precisa. Pelas contas dela, se crescer bastante, ninguém mais precisa vender folha. Ela só não fez a conta direito.',
    close: 'Ela pôs os pés mais lentos do lado do pai, porque ele tem paciência. Me ensinou a riscar um pauzinho por dia.',
    task: 'Traga oito hortelãs da chuva para a Dita. Dá na Vila da Chuva, e se colhe com a foicinha.',
    short: 'Hortelãs para a Dita',
    goal: { bring: 'hortela', n: 8 }, where: 'salgueiral', pay: { coins: 180, sparks: 2200, craft: 60 },
  },
  {
    id: 'lascas', art: 'farpa', title: 'A mesma batida', by: 'vera', level: 30, after: ['fita', 'leitura', 'licenca', 'canteiro'],
    tale: 'A doença do Amparo começa com uma farpa de uma árvore só, derrubada há trinta anos. A lanterna dos lenhadores apagou, e o escuro entrou nela pelo corte. A Vera faz o bálsamo e não sabe por que ele funciona. Para descobrir, precisa de madeira viva dessa árvore.',
    close: 'As lascas batem todas juntas, e batem igual à dona Aurora. É uma árvore só, viva, dentro de vinte e seis pessoas. Cada vez que alguém vende um pedaço, ela se remenda, e a madeira cresce mais.',
    task: 'Traga seis lascas vivas para a Vera. Os machadeiros da Derrubada, a oeste do Amparo, são feitos dela.',
    short: 'Lascas vivas da Derrubada',
    goal: { bring: 'farpa', n: 6 }, where: 'derrubada', pay: { coins: 640, sparks: 3600, goods: [['seiva', 5]] },
  },
  {
    id: 'toco', art: 'machadada', title: 'A primeira machadada', by: 'anselmo', level: 30, after: ['lascas', 'licenca', 'canteiro'],
    tale: 'O Anselmo deu a primeira machadada naquela árvore, há trinta anos, e era ele que cuidava do óleo na noite em que a lanterna apagou. No Amparo é ele que segura a faca. O nome dele não está no caderno, e é por isso que ele ainda anda. O machado continua preso no toco.',
    close: 'O toco parou, e o bálsamo virou água. O Anselmo fechou o caderno. As árvores do Amparo deram flor, e ninguém tirou.',
    task: 'Termine o toco, no meio da Derrubada. Ele não sai do lugar, mas as raízes saem: não fique parado.',
    short: 'O toco da Derrubada',
    goal: { fell: 'toco', n: 1 }, where: 'derrubada', pay: { coins: 1200, sparks: 7000, opens: ['machadada'] },
  },
  {
    id: 'portao', art: 'selo', title: 'Sete cartas', by: 'vera', level: 30, after: ['toco'],
    tale: 'A madeira parou de crescer, e eles podem voltar para casa. Só que a ordem que mandou todo mundo embora ainda vale. Quem assina é o Caetano, e é ele quem compra os potes. A Vera escreveu sete cartas para ele. Nenhuma teve resposta.',
    close: 'O Caetano sabia do que era feito o bálsamo. Comprava para a mão da dona Ofélia, e ela não sabia. O pote novo é de planta. Desta vez ele não mandou papel: foi até lá.',
    task: (j) => (j.heard.includes('cena:caetano:cartas') ? 'Volte ao Amparo e dê a resposta para a Vera.' : 'Entregue as cartas da Vera ao Caetano, na porta da Casa das Caldeiras, em Montferraz.'),
    short: (j) => (j.heard.includes('cena:caetano:cartas') ? 'Dê a resposta para a Vera' : 'Leve as cartas ao Caetano'),
    goal: { learned: 'caetano:cartas' }, where: (j) => (j.heard.includes('cena:caetano:cartas') ? 'amparo' : 'cidade'), pay: { coins: 1500, sparks: 6500, goods: [['tonico', 3]] },
  },
  {
    id: 'registro', art: 'retalho', title: 'Onze páginas', by: 'anselmo', level: 30, after: ['portao'], via: ['zulmira:registro'],
    tale: 'Onze pessoas do Amparo não voltam. O caderno sabe quanto cada uma deu, e não diz quem nenhuma delas era. O Anselmo quer uma página para cada. Falta a da moça do rio, a Rosália Pinho, que chegou sem voz e só trazia um dedal.',
    close: 'A Rosália costurava com a luz do poste, fazia as fitas da cidade inteira e sabia a cor do casaco do Quim. São onze páginas. Na primeira folha o Anselmo escreveu o nome dele.',
    task: (j) => (j.heard.includes('cena:quim:janela') ? 'Volte ao Amparo e conte para o Anselmo quem era a Rosália.' : j.heard.includes('cena:zulmira:registro') ? 'Pergunte ao Quim, em Montferraz, se ele conheceu a Rosália Pinho.' : 'Mostre o dedal da Rosália Pinho para a Zulmira, na praça de Montferraz.'),
    short: (j) => (j.heard.includes('cena:quim:janela') ? 'Conte para o Anselmo' : j.heard.includes('cena:zulmira:registro') ? 'Pergunte ao Quim' : 'Pergunte à Zulmira'),
    goal: { learned: 'quim:janela' }, where: (j) => (j.heard.includes('cena:quim:janela') ? 'amparo' : 'cidade'), pay: { coins: 900, sparks: 5200, goods: [['balsamo', 3]] },
  },
  // ---- Crowford
  {
    id: 'bonecos', art: 'cartinha', title: 'As portas sem casa', by: 'vicente', level: 24,
    tale: 'Na estrada branca há uma rua só de portas. As casas caíram, e os bonecos de neve que as crianças fizeram para guardá-las cresceram e continuam de guarda. O Vicente quer as cartas que eles levam no peito, para devolver a quem desenhou.',
    close: 'O Vicente entregou as cartas. A da Lurdes era um cavalo. Aquela era a rua dele.',
    task: 'Traga seis cartas de criança para o Vicente. Os guarda-portas ficam nas Portas Velhas, a poente de Crowford. A porta só protege a frente deles: ataque por trás.',
    short: 'Cartas de criança',
    goal: { bring: 'cartinha', n: 6 }, where: 'portas', pay: { coins: 980, sparks: 5600, opens: ['louco'] },
  },
  {
    id: 'lente', art: 'cisco', title: 'Doze estrelas de cor', by: 'iolanda', level: 24,
    tale: 'A professora Iolanda confere, toda noite, se a cidade contou todas as estrelas. Ela diz que a lente da luneta está ruim, e quer uma nova.',
    close: 'A lente estava boa. A professora não enxerga há dois invernos, e contou isso para a cidade inteira, às nove da noite. Agora o Martim olha, e ela diz o nome.',
    task: (j) => (j.heard.includes('cena:ciro:lente') ? 'Leve a lente para a professora Iolanda, na praça de Crowford.' : 'Peça uma lente nova ao Ciro, na banca das cartas, na praça de Crowford.'),
    short: (j) => (j.heard.includes('cena:ciro:lente') ? 'Leve a lente para a Iolanda' : 'Peça a lente ao Ciro'),
    goal: { learned: 'ciro:lente' }, where: 'crowford', pay: { coins: 720, sparks: 4200, opens: ['luneta'] },
  },
  {
    id: 'fornos', art: 'carvao', title: 'Quarenta sobrinhos', by: 'brita', level: 26,
    tale: 'Os anões trancaram a montanha e queimam tudo o que passa. A Brita é tia deles, e diz que anão só escuta depois de cair.',
    close: 'A senha era "desculpa, tia". A montanha está abrindo aos poucos. O que desce pelos túneis vem da Casa Treze, e a Brita diz que alguém tem que parar aquilo.',
    task: 'Derrube quinze anões na Boca da Montanha, a nascente e ao sul de Crowford. Comece pelo que tem o fole.',
    short: 'Anões da montanha',
    goal: { fell: 'forja', n: 15, at: 'fornos' }, where: 'fornos', pay: { coins: 1200, sparks: 6400, opens: ['carvoeiro'] },
  },
  {
    id: 'fornada', art: 'carvao', title: 'Gosto de cadeira', by: 'odete', level: 26, after: ['fornos'],
    tale: 'Sem o carvão da montanha, a Odete está queimando as próprias cadeiras para assar o pão. O carvão dos anões não apaga.',
    close: 'O forno está aceso com seis pedras, e vai ficar aceso o inverno inteiro. Agora a Odete tem duas cadeiras.',
    task: 'Traga seis carvões acesos para a Odete. Os anões da Boca da Montanha levam no bolso.',
    short: 'Carvões acesos',
    goal: { bring: 'carvao', n: 6 }, where: 'fornos', pay: { coins: 860, sparks: 5200, goods: [['caldo', 5], ['tonico', 3]] },
  },
  {
    id: 'anel', art: 'carvao', title: 'O forno que não apaga', by: 'brita', level: 26, after: ['fornos'],
    tale: 'No forno mais velho da montanha tem um anel que ninguém consegue tirar: quem enfia a mão se queima. A chama da minha lanterna é fria. A Brita quer pôr uma perto da outra e ver o que acontece.',
    close: 'O fogo abaixou perto da lanterna, e eu tirei o anel. Tem um nome gravado por dentro: Ashband. A cinza do forno veio atrás dele, e agora faz o que a minha mão manda.',
    task: 'Traga doze carvões acesos para a Brita: a porta do forno velho só abre bem quente. Os anões da Boca da Montanha levam no bolso.',
    short: 'Carvões para o forno velho',
    goal: { bring: 'carvao', n: 12 }, where: 'fornos', pay: { sparks: 5200, ring: true },
  },
  {
    id: 'teo', art: 'cisco', title: 'O papel do Martim', by: 'martim', level: 30, after: ['lente'],
    tale: 'O irmão do Martim virou obscuro na estrada, e o Instituto tentou trazê-lo de volta. Voltou por um minuto. O que se levantou depois anda em volta da Casa Treze, com a carta dos Gêmeos no lugar do rosto.',
    close: 'Um deles parou antes de cair. Eu li o papel. Ele disse que o Martim demorou.',
    task: 'Derrube doze homúnculos na Casa Treze, ao sul de Crowford. Quando as estrelas caírem no chão, saia de cima dos fios.',
    short: 'Homúnculos da Casa Treze',
    goal: { fell: 'estrela', n: 12, at: 'treze' }, where: 'treze', pay: { coins: 1600, sparks: 8200, opens: ['minuto'] },
  },
  {
    id: 'treze', art: 'louco', title: 'Contar até treze', by: 'augusta', level: 30, after: ['teo'],
    tale: 'A primeira pessoa que a reitora tentou trazer de volta foi o Heitor, o marido dela. É o único que não rasgou. Está inteiro há trinta anos, na Casa Treze, e não sabe quem é.',
    close: 'O Heitor voltou por um minuto. A Augusta entrou, tirou o papel do bolso, e ele estava em branco. Ela perguntou se ele estava com frio. À noite, a cidade contou até treze.',
    task: 'Vença o Heitor, dentro da Casa Treze, ao sul de Crowford. Ele tira uma carta antes de cada golpe.',
    short: 'Termine o que ela começou',
    goal: { fell: 'serpentario', n: 1 }, where: 'treze', pay: { coins: 3200, sparks: 12000, opens: ['estrelado'] },
  },
];
export const pageOf = (id: string): Page | undefined => PAGES.find((p) => p.id === id);
/** A vez dela chegou, sem contar o nível. */
const due = (j: Journey, p: Page) => !j.diary.open.includes(p.id) && !j.diary.done.includes(p.id) && (p.after ?? []).every((a) => j.diary.done.includes(a));
const free = (j: Journey, p: Page) => due(j, p) && j.level >= (p.level ?? 1) && !(p.first && (j.level > 1 || j.diary.done.length > 0)) && (p.when?.(j) ?? true);
/** Só falta nível para alguém pedir isto? Devolve qual. */
export const early = (j: Journey, id: string): number | null => { const p = pageOf(id); return p?.level && j.level < p.level && due(j, p) ? p.level : null; };
/** Do fio principal, ou o pedido de alguém? */
export const isMain = (p: Page): boolean => p.by === 'lua';

/** Quanto se tem e quanto falta. */
export function progress(j: Journey, { id, goal: g }: Page): readonly [have: number, need: number] {
  if ('fell' in g) return [Math.min(g.n, j.diary.tally[id] ?? 0), g.n];
  if ('bring' in g) return [Math.min(g.n, held(j, g.bring)), g.n];
  return ['gift' in g ? +j.gifts.includes(g.gift) : 'crown' in g ? +j.crowned : 'quiet' in g ? +j.found.includes(`arena:${g.quiet}`) : 'learned' in g ? +j.heard.includes(`cena:${g.learned}`) : j.diary.tally[id] ?? 0, 1];
}
export const ready = (j: Journey, p: Page): boolean => { const [have, need] = progress(j, p); return have >= need; };
export const openPages = (j: Journey): Page[] => PAGES.filter((p) => j.diary.open.includes(p.id));
/** O que fazer agora, por extenso. */
export const taskOf = (j: Journey, p: Page): string => (typeof p.task === 'string' ? p.task : p.task(j));
export const whereOf = (j: Journey, p: Page): string => (typeof p.where === 'string' ? p.where : p.where(j));
/** Onde mora quem pediu: é para lá que se volta com o que ele quer. */
const TOWNSFOLK: readonly NeighborId[] = ['zulmira', 'quim', 'dalva', 'caetano', 'isaura', 'benta'];
const VALEFOLK: readonly NeighborId[] = ['anselmo', 'vera', 'dita', 'horacio', 'ines'];
const CROWFOLK: readonly NeighborId[] = ['vicente', 'odete', 'ciro', 'iolanda', 'martim', 'augusta'];
export const homeOf = (who: NeighborId): 'cidade' | 'refugio' | 'amparo' | 'crowford' | 'pouso-boca' => (who === 'brita' ? 'pouso-boca' : CROWFOLK.includes(who) ? 'crowford' : TOWNSFOLK.includes(who) ? 'cidade' : VALEFOLK.includes(who) ? 'amparo' : 'refugio');
/** Como ele chama cada um: "o Quim", "a Mirela". Noa é só Noa. */
export const calls = (who: NeighborId): string => ({ mirela: 'a Mirela', bastiao: 'o Bastião', noa: 'Noa', firmina: 'a Firmina', celeste: 'a irmã Celeste', tobias: 'o Tobias', zulmira: 'a Zulmira', quim: 'o Quim', dalva: 'a Dalva', caetano: 'o Caetano', isaura: 'a Isaura', benta: 'a Benta', anselmo: 'o Anselmo', vera: 'a Vera', dita: 'a Dita', horacio: 'o Horácio', ines: 'a Inês', vicente: 'o Vicente', odete: 'a Odete', ciro: 'o Ciro', iolanda: 'a professora Iolanda', martim: 'o Martim', augusta: 'a reitora', brita: 'a Brita', lua: 'a lanterna' })[who];
/** Para onde o mapa aponta agora: com tudo na mão, para quem pediu. */
export const aimOf = (j: Journey, p: Page): string => (ready(j, p) && p.by !== 'lua' ? homeOf(p.by) : whereOf(j, p));
/** O que o canto da tela mostra da missão que ele segue: o nome, o que falta em poucas palavras, e a conta. */
export function brief(j: Journey): { readonly id: string; readonly title: string; readonly text: string; readonly count: readonly [have: number, need: number] | null; readonly done: boolean; readonly main: boolean } | null {
  const p = current(j);
  if (!p) return null;
  const count = progress(j, p), done = count[0] >= count[1] && p.by !== 'lua';
  return { id: p.id, title: p.title, text: done ? `Volte e fale com ${calls(p.by)}` : typeof p.short === 'string' ? p.short : p.short(j), count: count[1] > 1 && !done ? count : null, done, main: isMain(p) };
}
/**
 * A história até aqui, contada por ele: para quem passou depressa pelas conversas, ou ficou uma semana sem jogar. Cada parágrafo entra quando acontece.
 */
export function recap(j: Journey): string[] {
  const { done } = j.diary, has = (id: string) => done.includes(id), light = [has('outono') && 'a do outono', has('chuva') && 'a da chuva', has('calor') && 'a do calor'].filter((v): v is string => !!v);
  return [
    'Eu cortava trigo por diária. Uma noite achei uma lanterna acesa na estrada. Estava escuro, e eu peguei. No dia seguinte o trigo virou pó na minha foice, e a lanterna não saía mais da minha mão. Ela fala. O nome dela é Lua.',
    'Ela solta a minha mão no alto da Torre de Babel. Para a luz dela aguentar a escada, a gente precisa de três forças: outono, chuva e calor. Eram de famílias que cuidavam do tempo. Elas morreram, e cada lugar travou.',
    ...(has('sino') ? ['No Refúgio, ao pé da torre, mora quem já carregou a lanterna e desistiu. Para cada um ela prometeu uma coisa.'] : []),
    ...(light.length ? [`Já ${light.length > 1 ? 'temos' : 'temos uma'}: ${light.length > 1 ? `${light.slice(0, -1).join(', ')} e ${light.at(-1)}` : light[0]}. ${light.length < 3 ? 'Onde a gente passa, a terra volta a andar.' : `A terra voltou a andar${j.crowned ? '.' : ', e agora só falta a torre.'}`}`] : []),
    ...(has('verdade') ? ['A Lua é o último pedaço da chama de um farol, que fica numa cidade no topo da torre. A luz dele não deixava as pessoas virarem obscuros. Há trinta anos quiseram tirar dele uma energia sem fim, e o farol explodiu. A gente quer acender de novo.'] : []),
    ...(j.crowned && !has('farol') ? ['Eu venci os dez andares. A passagem para a cidade da Lua está aberta, no topo da torre.'] : []),
    ...(has('farol') ? ['Diante do farol estava o Lázaro, o cientista que apagou ele. Tem um pedaço da mesma chama no peito, e o mesmo poder que eu. Ele me derrubou com um golpe só e fechou a passagem do topo. A gente precisa achar outro caminho.'] : []),
  ];
}
/** A página que o mapa mostra: a que ele segue, ou a do fio principal. */
export const current = (j: Journey): Page | undefined => openPages(j).find((p) => p.id === j.diary.follow) ?? openPages(j)[0];
/** Quem ensinou a fazer uma peça, e se isso já aconteceu. O que ninguém pediu está sempre à venda. */
export const teacher = (id: ItemId): Page | undefined => PAGES.find((p) => p.pay.opens?.includes(id));
export const locked = (j: Journey, id: ItemId): boolean => { const p = teacher(id); return !!p && !j.diary.done.includes(p.id); };

/** Fecha uma página: entrega o que foi pedido e recebe o que foi prometido. */
export function closePage(j: Journey, id: string): Page | null {
  const p = pageOf(id), { diary: d } = j;
  if (!p || !d.open.includes(id) || !ready(j, p)) return null;
  if ('bring' in p.goal) stash(j, p.goal.bring, -p.goal.n);
  const { coins = 0, sparks = 0, goods = [], ring, teaches = [], craft = 0 } = p.pay;
  // O anel já vem na mão: é para usar.
  if (ring) { j.ring = true; j.weapon = 'anel'; }
  j.coins += coins;
  j.sparks += sparks;
  for (const [g, n] of goods) j.pantry[g] += n;
  for (const g of teaches) teach(j, g);
  if (craft) learnt(j.life, craft);
  d.open = d.open.filter((o) => o !== id);
  d.done.push(id);
  delete d.tally[id];
  if (d.follow === id) d.follow = null;
  return p;
}
/** Vira as páginas da Lua: fecha as cumpridas e abre as seguintes. Devolve o que mudou, na ordem. */
export function turnPages(j: Journey): { page: Page; how: 'abre' | 'fecha' }[] {
  const out: { page: Page; how: 'abre' | 'fecha' }[] = [];
  for (let moved = true; moved;) {
    moved = false;
    for (const page of PAGES) {
      if (page.by !== 'lua') continue;
      if (free(j, page)) { j.diary.open.push(page.id); out.push({ page, how: 'abre' }); moved = true; }
      if (j.diary.open.includes(page.id) && closePage(j, page.id)) { out.push({ page, how: 'fecha' }); moved = true; }
    }
  }
  return out;
}
/** Esta página já pode ser pedida, e ainda não foi? */
export const untold = (j: Journey, id: string): boolean => { const p = pageOf(id); return !!p && free(j, p); };
/** Abre uma página, se já é a hora dela. */
export function openPage(j: Journey, id: string): boolean { if (!untold(j, id)) return false; j.diary.open.push(id); return true; }
/** Fala com alguém: o que ele tem a pedir entra no diário. Devolve as páginas novas. */
export function meet(j: Journey, who: NeighborId): Page[] {
  const fresh = PAGES.filter((p) => p.by === who && who !== 'lua' && free(j, p));
  for (const p of fresh) j.diary.open.push(p.id);
  return fresh;
}
/** Alguém caiu: devolve as páginas em que isso contou. `round` é o lugar de caça dele, se era de um. */
export function felled(j: Journey, kind: FoeKind, round?: string): Page[] {
  return openPages(j).filter((p) => {
    const { goal: g, id } = p, was = j.diary.tally[id] ?? 0;
    if (!('fell' in g) || g.fell !== FOES[kind].clan || (g.at && g.at !== round) || was >= g.n) return false;
    j.diary.tally[id] = was + 1;
    return true;
  });
}
/** Chegou a um lugar. */
export function reached(j: Journey, place: string): void { for (const p of openPages(j)) if ('reach' in p.goal && p.goal.reach === place) j.diary.tally[p.id] = 1; }

/** Lê o que foi guardado, sem confiar nele. Numa jornada de antes do diário, o que já foi feito conta como feito, sem prêmio nem aviso. */
export function restoreDiary(j: Journey, old: Partial<Diary> | undefined): Diary {
  const d = freshDiary(), known = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && !!pageOf(x)))] : []);
  if (!old || typeof old !== 'object') {
    const { gifts, crowned, level, owned } = j, was = (id: string, yes: boolean) => { if (yes) d.done.push(id); };
    was('sino', gifts.length > 0 || crowned || level > 1 || owned.length > 0);
    was('outono', gifts.includes('bosque')); was('chuva', gifts.includes('chuva') && gifts.includes('bosque')); was('calor', ['bosque', 'chuva', 'neve'].every((g) => gifts.includes(g)));
    was('babel', d.done.includes('calor') && crowned);
    return d;
  }
  d.done = known(old.done);
  d.open = known(old.open).filter((id) => !d.done.includes(id));
  // Quem já ia atrás do toco antes de o Amparo ensinar o que sabe passou do ponto: conta como aprendido, sem prêmio.
  if ([...d.done, ...d.open].includes('toco')) for (const id of ['balsamo', 'licenca', 'canteiro']) if (!d.done.includes(id)) { d.open = d.open.filter((o) => o !== id); d.done.push(id); for (const g of pageOf(id)!.pay.teaches ?? []) teach(j, g); }
  for (const id of d.open) { const n = old.tally?.[id]; if (typeof n === 'number' && Number.isFinite(n) && n > 0) d.tally[id] = Math.min(999, Math.floor(n)); }
  if (typeof old.follow === 'string' && d.open.includes(old.follow)) d.follow = old.follow;
  return d;
}
