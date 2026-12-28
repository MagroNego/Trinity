/**
 * O diário: por que ir a cada lugar, em páginas. Cada uma vem de alguém, abre quando a anterior dele fecha, e leva a uma terra, a um bicho ou a uma
 * peça nova. A Lua escreve o fio principal; os moradores do Refúgio, o resto. Só dados e contas, sem tela.
 */
import { type Clan, FOES } from './foes';
import type { NeighborId } from './folk';
import type { ItemId, Journey, Loot } from './journey';
import type { Good } from './pantry';
import type { FoeKind } from './place';

/** O que fecha uma página: derrubar, trazer, colher um dom, chegar a um lugar, ou vencer a torre. */
export type Goal =
  | { readonly fell: Clan; readonly n: number; /** Só os de um lugar de caça. */ readonly at?: string }
  | { readonly bring: Loot; readonly n: number }
  | { readonly gift: string } | { readonly reach: string } | { readonly crown: true } | { /** Calar uma arena. */ readonly quiet: string };
export interface Page {
  readonly id: string;
  /** O que ele rabisca no canto. */
  readonly art: Loot | ItemId;
  readonly title: string;
  readonly by: NeighborId;
  /** As páginas que têm de estar fechadas antes. */
  readonly after?: readonly string[];
  /** O que a pessoa diz ao pedir, e ao receber. */
  readonly ask: string;
  readonly thanks: string;
  /** O que ele escreve ao abrir a página, e o que acrescenta quando ela fecha: é o caderno dele, na voz dele. */
  readonly tale: string;
  readonly close: string;
  /** O que fazer agora. */
  readonly task: string | ((j: Journey) => string);
  readonly goal: Goal;
  /** O marco do mapa para onde ela aponta. */
  readonly where: string | ((j: Journey) => string);
  readonly pay: { readonly coins?: number; readonly sparks?: number; readonly goods?: readonly (readonly [Good, number])[]; /** O que alguém passa a saber fazer. */ readonly opens?: readonly ItemId[] };
}
/** O que se guarda: o que está aberto, o que fechou, quantos caíram para cada página, e qual ele segue. */
export interface Diary { open: string[]; done: string[]; tally: Record<string, number>; follow: string | null }
export const freshDiary = (): Diary => ({ open: [], done: [], tally: {}, follow: null });

export const PAGES: readonly Page[] = [
  // O fio principal: quem escreve é a Lua, e ele fecha sozinho.
  {
    id: 'sino', art: 'selo', title: 'O sino do Refúgio', by: 'lua', ask: 'Tem um sino a oeste. Toca quando alguém volta.', thanks: 'Tocou por você. Não se acostuma.',
    tale: 'Um sino, a oeste. A lanterna diz que ele toca quando alguém volta. Faz tempo que não volto para lugar nenhum, mas onde tem sino tem gente, e onde tem gente tem pão.', close: 'Tocou. A primeira coisa que me perguntaram foi se eu tinha comido. Fico por aqui.', task: 'Chegue ao Refúgio, no fim da estrada do oeste. Pelo mapa também dá.',
    goal: { reach: 'refugio' }, where: 'refugio', pay: { coins: 60, sparks: 60 },
  },
  {
    id: 'outono', art: 'ambar', title: 'A árvore pelada', by: 'lua', ask: 'Acha a árvore pelada.', thanks: 'Um.',
    tale: 'Uma família segurava o outono para a colheita não se perder. Morreu a última, e ele ficou. Ando há dias, e a mesma folha ainda não terminou de cair. Em algum lugar há uma árvore pelada.', close: 'Achei. A lanterna pesa mais, e as folhas, enfim, chegaram ao chão.', task: (j) => (j.found.includes('arvore') ? 'Vá até a árvore sem folhas, no sul da mata, e colha o outono.' : 'Ache a única árvore sem folhas do Bosque. Os mineiros chegaram perto: a mina fica a leste.'),
    goal: { gift: 'bosque' }, where: (j) => (j.found.includes('arvore') ? 'arvore' : 'mina'), pay: { coins: 200, sparks: 300 },
  },
  {
    id: 'chuva', art: 'gota', title: 'Quarenta anos de água', by: 'lua', after: ['outono'], ask: 'Agora a chuva.', thanks: 'Dois.',
    tale: 'Ela segurou a água do céu por quarenta anos. Está caindo tudo de uma vez, e este casaco não foi feito para isso. Dizem que há um canto da vila que não molha.', close: 'Parou. Fiquei ouvindo o silêncio até ele incomodar.', task: 'Siga a estrada do sul até a Vila da Chuva e ache o único lugar que não molha.',
    goal: { gift: 'chuva' }, where: 'vila', pay: { coins: 400, sparks: 700 },
  },
  {
    id: 'calor', art: 'brasa', title: 'O calor dos outros', by: 'lua', after: ['chuva'], ask: 'Agora sobe.', thanks: 'Três.',
    tale: 'Cobravam calor de quem passava, um pouco de cada um. Morto o último, foi tudo com ele. Há um ponto, lá em cima, onde a neve derrete.', close: 'Três. Eu só queria voltar a cortar trigo.', task: 'Siga a calçada da vila até o Portão do Sul e suba ao Passo: ache o único ponto onde a neve derrete.',
    goal: { gift: 'neve' }, where: 'passo', pay: { coins: 600, sparks: 1200 },
  },
  {
    id: 'babel', art: 'selo', title: 'Dez andares', by: 'lua', after: ['calor'], ask: 'Falta a parte difícil, e ela é para cima.', thanks: 'Chegou.',
    tale: 'O lugar de devolver fica no alto. São dez andares, e cada um que subo deixa a foice mais estranha. Perguntei se ainda dava para voltar a cortar trigo depois. Ela disse que a vista de lá é bonita.', close: 'Cheguei ao alto. Sobre isso escrevo outro dia.', task: 'Suba a Torre de Babel até o topo. Tobias guarda a porta, no Refúgio.',
    goal: { crown: true }, where: 'refugio', pay: { coins: 2500 },
  },
  // Os moradores.
  {
    id: 'clareira', art: 'retalho', title: 'Os que não caem', by: 'tobias', after: ['sino'], ask: 'Na clareira do lago tem soldado que levanta de novo. Deita uns doze por mim. Eu conhecia alguns.', thanks: 'Doze. Uma noite de sono já é alguma coisa.',
    tale: 'Tobias olhou para a foice antes de olhar para mim. Serviu com gente que hoje está na clareira do lago: caem, e a terra os põe de pé. Pediu que eu deitasse doze. Não disse o nome de nenhum.', close: 'Contei doze. Ele tocou o sino uma vez, baixinho, e entrou.', task: 'Derrube doze caídos na Clareira Insone, ao lado do lago.',
    goal: { fell: 'gente', n: 12, at: 'clareira' }, where: 'clareira', pay: { coins: 140, sparks: 150, goods: [['seiva', 3]] },
  },
  {
    id: 'galhada', art: 'galhada', title: 'O que devia ter caído', by: 'firmina', after: ['sino'], ask: 'No pasto do moinho velho, cervo não perde a galhada. Me traz oito pontas: moída, engrossa o caldo.', thanks: 'Essa aqui tem vinte outonos. Senta, que hoje tem guisado.',
    tale: 'Firmina quer oito pontas de galhada para o caldo. Cervo perde a galhada todo outono. Aqui o outono não acaba, e ela só cresce. Perguntei se fazia mal. Ela riu.', close: 'Comi. É bom. Continuo sem saber o que era.', task: 'Traga oito pontas de galhada a Firmina. Os cervos estão no Pasto das Galhadas.',
    goal: { bring: 'galhada', n: 8 }, where: 'pasto', pay: { coins: 180, sparks: 220, goods: [['caldo', 2], ['guisado', 1]] },
  },
  {
    id: 'brasa', art: 'brasa', title: 'Fogo que não queima', by: 'mirela', after: ['galhada'], ask: 'Firmina disse que tem brasa na ponta daquelas galhadas. Se não queima a mão, eu monto. Três bastam.', thanks: 'Olha isso. Morna, e só. Já sei como prender.',
    tale: 'Mirela ouviu de Firmina que há brasa na ponta daquelas galhadas. Se não queima a mão, ela monta. A minha queimou.', close: 'A mão dela não queimou. Ela diz que ourives não tem mais nada para queimar nos dedos.', task: 'Traga três brasas mansas a Mirela. Um cervo de brasa em cada seis deixa uma.',
    goal: { bring: 'brasa', n: 3 }, where: 'pasto', pay: { coins: 200, sparks: 320, opens: ['galho'] },
  },
  {
    id: 'galope', art: 'presa', title: 'O que ainda corre', by: 'noa', after: ['galhada'], ask: 'Pedra que zumbe lembra de correr. Preciso de seis presas de lobo, para afinar.', thanks: 'Escuta. Parece casco, não parece?',
    tale: 'Noa diz que cada pedra guarda um movimento, e que lhe falta uma que ainda esteja correndo. Quer presas de lobo, para afinar. Não pedi que explicasse.', close: 'Encostei no ouvido. Parece casco.', task: 'Traga seis presas de lobo a Noa. Há uma alcateia na Ponte Grande, e outras seguem os cervos no pasto.',
    goal: { bring: 'presa', n: 6 }, where: 'pasto', pay: { coins: 160, sparks: 260, opens: ['galope'] },
  },
  {
    id: 'couro', art: 'couro', title: 'Sem inverno para dormir', by: 'bastiao', after: ['clareira'], ask: 'Os ursos da barranca já deviam estar dormindo. Não estão. Traga quatro couros, e volte inteiro.', thanks: 'Pesa como porta. É assim que tem de ser.',
    tale: 'Urso dorme no inverno, e o inverno não vem. Estão acordados há vinte anos. Bastião quer quatro couros e disse para eu voltar inteiro, nessa ordem.', close: 'Voltei quase inteiro. Ele só olhou o couro.', task: 'Traga quatro couros de urso a Bastião. Eles rondam a Barranca do Musgo, antes da mina.',
    goal: { bring: 'couro', n: 4 }, where: 'barranca', pay: { coins: 260, sparks: 520, opens: ['musgo'] },
  },
  {
    id: 'sono', art: 'couro', title: 'Vinte anos acordados', by: 'celeste', after: ['couro'], ask: 'Eles não têm raiva. Têm sono. Dê descanso a seis, e eu acendo uma vela por cada um.', thanks: 'Seis velas. Agora dormem.',
    tale: 'Celeste diz que eles não têm raiva: têm sono. Pediu descanso para seis. É a primeira vez que alguém me pede isso com pena.', close: 'Seis velas acesas. Ela deixou uma sétima, apagada, do meu lado.', task: 'Derrube seis ursos na Barranca do Musgo.',
    goal: { fell: 'urso', n: 6, at: 'barranca' }, where: 'barranca', pay: { sparks: 1000, goods: [['cinza', 2]] },
  },
  {
    id: 'gota', art: 'gota', title: 'A chuva que parou no pelo', by: 'mirela', after: ['brasa'], ask: 'Na várzea da vila a água para no pelo dos bichos. Para no ar. Quero quatro gotas dessas.', thanks: 'Não escorre. Nem de cabeça para baixo. Que coisa linda.',
    tale: 'Na várzea da vila a chuva desiste no meio do pelo dos bichos, e fica. Mirela quer quatro gotas num anel. Levei um frasco. Não precisava: elas não escorrem.', close: 'Virei o anel de cabeça para baixo. Nada.', task: 'Traga quatro gotas paradas a Mirela. Os bichos da Várzea Afogada, a oeste da vila, as levam no pelo.',
    goal: { bring: 'gota', n: 4 }, where: 'varzea', pay: { coins: 380, sparks: 900, opens: ['orvalho'] },
  },
  {
    id: 'coro', art: 'semente', title: 'Os que não ouviram', by: 'celeste', after: ['sono', 'chuva'], ask: 'O outono acabou, e o coro da mata não ouviu. Segue cantando para as árvores dormirem, e elas andam. Cala seis deles, com jeito.', thanks: 'Escuta. Nada. Que silêncio bom.',
    tale: 'No fim do outono um coro cantava até a mata dormir, e só parava com a última folha no chão. Esperaram vinte anos por ela. Quando enfim caiu, já não sabiam parar, e as árvores, sem sono, aprenderam a andar.', close: 'Calei seis. Cantavam todos virados para a árvore pelada, como quem pede desculpa.', task: 'Cale seis druidas na Mata do Coro, em volta da árvore sem folhas.',
    goal: { fell: 'druida', n: 6, at: 'coro' }, where: 'coro', pay: { coins: 420, sparks: 1500 },
  },
  {
    id: 'semente', art: 'semente', title: 'Uma voz para guardar', by: 'noa', after: ['coro'], ask: 'Pedra guarda movimento. Semente guarda voz. Traz três das que o coro leva na boca, e não assobia perto delas.', thanks: 'Ela pegou o meu tom. Agora sou eu que não consigo parar.',
    tale: 'Cada um do coro leva uma semente na boca, para não perder o tom. Noa quer três. Guardei a primeira no bolso e passei a tarde com uma música que não conheço na cabeça.', close: 'Noa cantarola o dia inteiro. Firmina pediu silêncio; à noite já cantava junto.', task: 'Traga três sementes cantadas a Noa. Os druidas da Mata do Coro as levam na boca.',
    goal: { bring: 'semente', n: 3 }, where: 'coro', pay: { coins: 480, sparks: 1300, opens: ['cantiga'] },
  },
  {
    id: 'cerne', art: 'casca', title: 'Madeira que não para', by: 'bastiao', after: ['coro'], ask: 'Casca que anda não racha: dobra. Quero oito, para tirar o cerne. Amarre bem, ou chegam aqui antes de você.', thanks: 'Preguei na parede. De manhã estava na porta.',
    tale: 'Bastião quer oito cascas das que andam. Disse para amarrar. Amarrei. Mesmo assim, acordei com a mochila do outro lado da fogueira.', close: 'Ele pregou a primeira na parede. Na manhã seguinte estava na porta, como quem quer sair.', task: 'Traga oito cascas que andam a Bastião. São das árvores despertas da Mata do Coro.',
    goal: { bring: 'casca', n: 8 }, where: 'coro', pay: { coins: 520, sparks: 1400, opens: ['cerne'] },
  },
  {
    id: 'veio', art: 'adamantita', title: 'Três anos no lugar errado', by: 'bastiao', after: ['couro', 'chuva'], ask: 'Os mineiros me vendiam ferro. No último mês, isto. Não é ferro, e cega a minha lima. A raiz que tapava a descida já deve ter secado. Traz três.', thanks: 'Três. Vou precisar de outra bigorna.',
    tale: 'Bastião me mostrou uma lasca do tamanho de um dente. Os mineiros venderam como ferro. Cavaram três anos atrás do outono, seguindo a raiz, e passaram do lado disto sem saber o que era. Disseram que lá no fundo a parede era quente.', close: 'Ele quebrou duas limas e está feliz. A parede não era quente. Era alguém.', task: 'Desça pela raiz seca, no fim da Mina das Raízes, e traga três lascas de adamantita a Bastião.',
    goal: { bring: 'adamantita', n: 3 }, where: 'mina', pay: { coins: 700, sparks: 2200, opens: ['veio'] },
  },
  {
    id: 'dragao', art: 'adamantita', title: 'O que respirava', by: 'noa', after: ['veio'], ask: 'Encostei o ouvido na lasca de Bastião. Bate. Devagar, uma vez por minuto. Aquilo está em alguém, e alguém vai acordar com toda essa picareta.', thanks: 'Parou de bater. Fica com ela. Eu não consigo mais dormir perto.',
    tale: 'Noa diz que a lasca bate, uma vez por minuto. Pedra não tem pressa, mas também não tem coração. O veio que os mineiros seguiram por três anos é o dorso de um bicho dormindo.', close: 'Acordou. Pelas pedras se chega nele: quando caiu a última, era só um bicho velho e cansado. Não me orgulhei.', task: 'Ache o ninho, no fundo do veio, e derrube o Dragão de Adamantita. Primeiro as pedras do corpo dele.',
    goal: { fell: 'dragao', n: 1 }, where: 'mina', pay: { coins: 1200, sparks: 4000, opens: ['lasca'] },
  },
  {
    id: 'geada', art: 'geada', title: 'O couro que não congela', by: 'bastiao', after: ['couro', 'chuva'], ask: 'Lá em cima os ursos são brancos, e o couro deles não endurece. Duas lascas de geada, e eu descubro por quê.', thanks: 'Fica dentro do fio. Entendi. Você vai passar calor com isto.',
    tale: 'No Passo os ursos são brancos, e o couro deles não endurece. Bastião quer duas lascas de geada para entender por quê. Acho que é simples: de quem lhe tomam o calor, o bicho aprende a esconder.', close: 'Ele entendeu. Eu também, acho.', task: 'Traga duas lascas de geada a Bastião. São dos bichos brancos do Passo da Nevasca.',
    goal: { bring: 'geada', n: 2 }, where: 'branco', pay: { coins: 520, sparks: 1100, opens: ['inverno'] },
  },
  {
    id: 'espantalho', art: 'botao', title: 'Quem ainda vigia o trigo', by: 'firmina', after: ['sino'], ask: 'A família do trigo tinha um espantalho que eu mesma vesti. Contam que ele anda. Está no templo caído, de forcado na mão. Alguém tem que dizer a ele que acabou.', thanks: 'Eu cosi aquele olho. Fica com ele.',
    tale: 'Firmina vestiu um espantalho há vinte anos. A família que ele guardava morreu, e ninguém avisou. Está no templo caído, ao lado do lago, espantando o que chega perto.', close: 'Avisei. Ele demorou a cair, como quem procura as palavras.', task: 'Entre no Templo Caído, ao lado do Lago da Queda, e vença quem o guarda.',
    goal: { quiet: 'templo' }, where: 'templo', pay: { coins: 180, sparks: 260, goods: [['seiva', 3]] },
  },
  {
    id: 'covil', art: 'presa', title: 'Cachorros, um dia', by: 'tobias', after: ['clareira'], ask: 'Tem uma alcateia aqui embaixo, na estrada do sul. Uns eram nossos. Não vêm ao sino, e de noite levam ovelha. Quinze.', thanks: 'Quinze. Um deles tinha coleira, não tinha? Não responde.',
    tale: 'Os lobos do sul do Refúgio foram cachorros de alguém. Tobias pediu quinze sem olhar para mim, e tocou o sino mais uma vez, para o caso de algum ainda atender.', close: 'Um deles tinha coleira. Não contei.', task: 'Derrube quinze lobos no Covil da Alcateia, ao sul do Refúgio.',
    goal: { fell: 'lobo', n: 15, at: 'covil' }, where: 'covil', pay: { coins: 220, sparks: 360 },
  },
  {
    id: 'eira', art: 'placa', title: 'A colheita que ninguém buscou', by: 'mirela', after: ['espantalho'], ask: 'Entre o trigal e a mina ficou uma eira inteira, ensacada, e os ceifeiros em volta. Pagos adiantado. Derruba vinte: contrato é contrato, e o deles venceu.', thanks: 'Vinte. Dou o trabalho por entregue.',
    tale: 'Mirela pagou adiantado por uma colheita há vinte anos. Os homens ceifaram, bateram, ensacaram e ficaram esperando a carroça. Ela disse que o contrato venceu. Disse isso sem levantar os olhos do ouro.', close: 'Os sacos ainda estão lá. O trigo dentro virou pó, mas a costura é boa.', task: 'Derrube vinte caídos na Eira dos Caídos, entre o trigal e a mina.',
    goal: { fell: 'gente', n: 20, at: 'eira' }, where: 'eira', pay: { coins: 420, sparks: 640 },
  },
  {
    id: 'lavadeira', art: 'sabao', title: 'A mancha', by: 'firmina', after: ['espantalho', 'chuva'], ask: 'Quem lavava para a vila era a minha tia. O portão do sul é dela. Se a chuva parou e ela não parou de lavar, alguém precisa ir lá.', thanks: 'Era isso, então. Deixa que eu conto para o resto da família.',
    tale: 'A tia de Firmina lavava para a vila inteira, no portão do sul. Chove há nove anos e ela nunca deixou o tanque. Ainda está no mesmo lençol.', close: 'Parou de bater quando viu que o pano estava limpo. Estava limpo fazia tempo.', task: 'Vença a Lavadeira, no Portão do Sul, no fim da calçada da vila.',
    goal: { quiet: 'portao-sul' }, where: 'portao-sul', pay: { coins: 640, sparks: 1200 },
  },
  {
    id: 'cobrador', art: 'alianca', title: 'O último pedágio', by: 'celeste', after: ['lavadeira'], ask: 'Meu pai subiu para pagar o pedágio e desceu sem calor nas mãos. Nunca mais esquentaram. Quem cobrava ainda está no lago. Eu não peço vingança. Peço que ele pare.', thanks: 'Obrigada. Hoje a vela não apagou nenhuma vez.',
    tale: 'O pai de Celeste pagou o pedágio do Passo com o calor das mãos, para ela atravessar. Ela tinha quatro anos. Depois disso ele só lhe dava a mão de luva.', close: 'As brasas que ele guardava não eram dele. Soltei todas. Subiram.', task: 'Vença o Cobrador, no Lago do Pedágio, no Passo da Nevasca. Depois dele a escadaria se abre.',
    goal: { quiet: 'lago-gelado' }, where: 'lago-gelado', pay: { coins: 1100, sparks: 2400 },
  },
  {
    id: 'toca', art: 'couro', title: 'O de baixo é o maior', by: 'bastiao', after: ['geada'], ask: 'Naquela brancura tem um buraco onde os ursos dormem empilhados. O de baixo é sempre o maior. Dez, e eu tenho couro para o inverno que vem. Se vier.', thanks: 'Dez. Vou precisar de linha.',
    tale: 'Bastião quer dez ursos brancos. Diz que é pelo couro. Mas perguntou três vezes se havia filhote, e só pegou a bigorna depois que eu disse que não.', close: 'Não havia filhote. Contei de novo na saída, por ele.', task: 'Derrube dez ursos na Toca do Urso Branco, a oeste do Campo Branco.',
    goal: { fell: 'urso', n: 10, at: 'toca' }, where: 'toca', pay: { coins: 1000, sparks: 3200 },
  },
  {
    id: 'vigilia', art: 'vigilia', title: 'Os que não ouviram o sino', by: 'tobias', after: ['covil', 'cobrador'], ask: 'O nome deste lugar é por causa deles. Juraram vigiar até o sino tocar. Toquei. Toco até hoje. Estão nos túmulos, a oeste da mata. Trinta. Eu era o trinta e um.', thanks: 'Todos os trinta? Então posso parar de tocar. Vou tocar só mais hoje.',
    tale: 'O Refúgio se chama da Vigília por causa de trinta homens que juraram vigiar até o sino tocar. Tobias era um deles. Saiu para buscar ajuda e levou a única luz que eles tinham, que é a que eu carrego agora. Desde então ele toca o sino. De lá não dá para ouvir.', close: 'Naquela noite o sino tocou diferente. Ninguém perguntou.', task: 'Derrube trinta da Vigília nos Túmulos, a oeste da Mata do Coro.',
    goal: { fell: 'gente', n: 30, at: 'vigilia' }, where: 'vigilia', pay: { coins: 1800, sparks: 6000 },
  },
  {
    id: 'coracao', art: 'casca', title: 'A lenha que anda', by: 'bastiao', after: ['cerne', 'vigilia'], ask: 'Meu avô dizia que na mata fechada tem árvore de duas pernas, e que ele correu de uma até perder a bota. Nunca acreditei. Ontem achei a bota. Dez, se elas deixarem.', thanks: 'Então ele não era mentiroso. Vou pôr a bota na parede.',
    tale: 'O avô de Bastião fugiu de uma árvore que andava. Ninguém acreditou, nem ele. Cinquenta anos depois a bota apareceu na beira da mata, com raiz saindo pelo cano.', close: 'As mais velhas não correm. Também não erram.', task: 'Derrube dez árvores que andam no Coração da Mata, a oeste da Mata do Coro.',
    goal: { fell: 'arvore', n: 10, at: 'coracao' }, where: 'coracao', pay: { coins: 2200, sparks: 9000 },
  },
  {
    id: 'escamas', art: 'escama', title: 'Quem morava no riacho', by: 'bastiao', after: ['couro', 'gota'], ask: 'Tem gente de escama na cisterna. Escama não enferruja, e eu tenho uma ideia. Doze. Se eles pedirem para conversar, conversa.', thanks: 'Leve, não é? Experimenta molhar. Isso. Agora fica ouvindo.',
    tale: 'Bastião ouviu falar de gente com escama na cisterna. Perguntou se eram perigosos. Eu disse que tinham enterrado o riacho com eles dentro. Ele ficou calado, e depois disse doze.', close: 'Nenhum pediu para conversar. Eu também não puxei assunto.', task: 'Traga doze escamas de atlante a Bastião. Eles moram na Cisterna Afogada, e mais embaixo dela, atrás do ralo do tanque.',
    goal: { bring: 'escama', n: 12 }, where: 'cisterna', pay: { coins: 520, sparks: 1500, opens: ['escamada'] },
  },
  {
    id: 'nascente', art: 'concha', title: 'A sede da água', by: 'firmina', after: ['escamas'], ask: 'A água do poço anda com gosto de ferro, e hoje veio um dente no balde. Um dente, do tamanho da minha mão. Vai ver de onde ela vem.', thanks: 'Bebe. Viu? Só água. Guarda o dente, dá sorte.',
    tale: 'A água do Refúgio vem de baixo, e embaixo alguma coisa aprendeu a ter fome. Firmina achou um dente no balde. Lavou, secou e pôs na janela.', close: 'Sem água ele é só um bicho grande numa pedra. Demorei a entender isso.', task: 'Vença o leviatã na nascente, no fundo da Cisterna. A água o protege: as duas comportas a mandam embora.',
    goal: { fell: 'leviata', n: 1 }, where: 'cisterna', pay: { coins: 1000, sparks: 3000 },
  },
  {
    id: 'medula', art: 'medula', title: 'O que subiu com o chão', by: 'mirela', after: ['escamas', 'cerne'], ask: 'Osso de gigante não pesa. Já segurou um? Ele puxa para cima. Me traz seis medulas, e eu te mostro o que dá para fazer com isso.', thanks: 'Olha, solta. Viu? Foi parar no teto. Agora imagina no peito.',
    tale: 'Mirela quer medula de gigante. Eles moram nos terraços do pomar, acima do mirante. Plantaram aquilo antes de ele voar, e continuam colhendo.', close: 'Continuavam.', task: 'Traga seis medulas de gigante a Mirela. Eles vivem nos terraços do Pomar Suspenso, acima do mirante.',
    goal: { bring: 'medula', n: 6 }, where: 'pomar', pay: { coins: 900, sparks: 3200, opens: ['caroco'] },
  },
  {
    id: 'pomareiro', art: 'tesoura', title: 'O mais velho', by: 'celeste', after: ['medula'], ask: 'Meu pai trabalhou naquele pomar. Falava do mais velho deles, o Pomareiro, que ensinou todo mundo a podar. Acho que ninguém disse a ele que estava pronto. Vai lá. E me conta como estava a copa.', thanks: 'Tinha maçã? Que bom. Então estava tudo certo.',
    tale: 'O pai de Celeste trabalhou no pomar antes de ele subir. Falava de um gigante que sabia quando o serviço estava pronto: olhava, tirava o chapéu e ia para casa. Ela quer saber por que ele não foi.', close: 'Ele bateu até o chão acabar. Depois sentou. Acho que estava esperando alguém chegar para poder parar.', task: 'Vença o Pomareiro na copa do Pomar Suspenso. A casca dele não corta: faça a árvore dele ficar presa no chão.',
    goal: { fell: 'pomareiro', n: 1 }, where: 'pomar', pay: { coins: 1800, sparks: 5200 },
  },
];
export const pageOf = (id: string): Page | undefined => PAGES.find((p) => p.id === id);
const free = (j: Journey, p: Page) => !j.diary.open.includes(p.id) && !j.diary.done.includes(p.id) && (p.after ?? []).every((a) => j.diary.done.includes(a));

/** Quanto se tem e quanto falta. */
export function progress(j: Journey, { id, goal: g }: Page): readonly [have: number, need: number] {
  if ('fell' in g) return [Math.min(g.n, j.diary.tally[id] ?? 0), g.n];
  if ('bring' in g) return [Math.min(g.n, j.bag[g.bring]), g.n];
  return ['gift' in g ? +j.gifts.includes(g.gift) : 'crown' in g ? +j.crowned : 'quiet' in g ? +j.found.includes(`arena:${g.quiet}`) : j.diary.tally[id] ?? 0, 1];
}
export const ready = (j: Journey, p: Page): boolean => { const [have, need] = progress(j, p); return have >= need; };
export const openPages = (j: Journey): Page[] => PAGES.filter((p) => j.diary.open.includes(p.id));
/** O que fazer agora, por extenso. */
export const taskOf = (j: Journey, p: Page): string => (typeof p.task === 'string' ? p.task : p.task(j));
export const whereOf = (j: Journey, p: Page): string => (typeof p.where === 'string' ? p.where : p.where(j));
/** A página que o mapa mostra: a que ele segue, ou a do fio principal. */
export const current = (j: Journey): Page | undefined => openPages(j).find((p) => p.id === j.diary.follow) ?? openPages(j)[0];
/** Quem ensinou a fazer uma peça, e se isso já aconteceu. O que ninguém pediu está sempre à venda. */
export const teacher = (id: ItemId): Page | undefined => PAGES.find((p) => p.pay.opens?.includes(id));
export const locked = (j: Journey, id: ItemId): boolean => { const p = teacher(id); return !!p && !j.diary.done.includes(p.id); };

/** Fecha uma página: entrega o que foi pedido e recebe o que foi prometido. */
export function closePage(j: Journey, id: string): Page | null {
  const p = pageOf(id), { diary: d } = j;
  if (!p || !d.open.includes(id) || !ready(j, p)) return null;
  if ('bring' in p.goal) j.bag[p.goal.bring] -= p.goal.n;
  const { coins = 0, sparks = 0, goods = [] } = p.pay;
  j.coins += coins;
  j.sparks += sparks;
  for (const [g, n] of goods) j.pantry[g] += n;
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
  for (const id of d.open) { const n = old.tally?.[id]; if (typeof n === 'number' && Number.isFinite(n) && n > 0) d.tally[id] = Math.min(999, Math.floor(n)); }
  if (typeof old.follow === 'string' && d.open.includes(old.follow)) d.follow = old.follow;
  return d;
}
