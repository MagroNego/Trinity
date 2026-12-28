/**
 * As conversas do Amparo, o vilarejo de quem está virando árvore: a segunda parte da história de Montferraz. O enredo e o que cada um esconde estão em
 * `docs/historia.md`. Duas coisas andam juntas em toda cena daqui: ninguém reclama, e ninguém está bem.
 */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import { type Scene, script } from '../talk';

type When = (j: Journey) => boolean;
const closed = (...pages: string[]): When => (j) => pages.every((p) => j.diary.done.includes(p)), open = (page: string): When => (j) => j.diary.open.includes(page), knows = (scene: string): When => (j) => j.heard.includes(`cena:${scene}`), both = (...all: When[]): When => (j) => all.every((w) => w(j));
const tale = (id: string, who: NeighborId, when: When | null, text: string): Scene => ({ id, who, ...(when && { when }), beats: script(text) });
const asked = (page: string, who: NeighborId, ask: string, give: string): Scene[] => [{ id: `${page}:pede`, who, opens: page, beats: script(ask) }, { id: `${page}:recebe`, who, closes: page, beats: script(give) }];

export const AMPARO_SCENES: readonly Scene[] = [
  // ------------------------------------------------------------------------------------------------------------- na cidade: a fita do Quim
  ...asked('fita', 'quim', `
    Quim: Sabe as fitas dos postes? Eu troco todas. Esta azul, do décimo quarto, é minha.
    Ele: Por quem ela é?
    Quim: Pela Inês, a minha mulher. Ela fazia o vidro dos lampiões. Faz dois anos que foi para o Amparo.
    Quim: Eu troquei a fita, porque a outra desbotou. Queria que ela tivesse uma igual. Você leva?
    ? O que é o Amparo?
      Quim: Um vilarejo a oeste daqui, no fundo de um vale. É para onde mandam quem fica doente.
      Ele: Doente de quê?
      ...
      Quim: A pessoa vira árvore. Devagar. Leva anos.
    ? Você foi visitar?
      Quim: Não deixam. Têm medo de que pegue.
      Quim: Levam de noite, de barco. Eu acendi o cais, para ela enxergar o degrau.
    > E se ela não puder mais falar?
      Quim: Aí amarra num galho. Com laço, que ela gosta.
    > Eu levo. Quer mandar um recado?
      Quim: Diz que eu continuo acendendo os trinta.
    Quim: A trilha sai da estrada do sul, para o lado do poente. É só descer.`, `
    Ele: Entreguei. Ela está com a fita no pulso.
    ...
    Quim: Ela falou com você?
    Ele: Falou. De lá de cima dá para ver a cidade. Toda noite ela conta os postes, até você terminar.
    Quim: Toda noite?
    Ele: Toda noite. Ela disse que você demora no catorze.
    ...
    Quim: É o da fita. Eu sempre paro um pouco nele.
    > Ela disse que não dói.
      Quim: Ela sempre mentiu mal. Mas obrigado por contar do jeito dela.
    > Ela disse que o vidro do nove está sujo.
      Quim: Está mesmo! Como é que ela viu?
    Quim: Hoje eu vou começar mais cedo. Assim ela dorme antes.`),
  // ------------------------------------------------------------------------------------------------------------------------------ Anselmo
  tale('anselmo', 'anselmo', null, `
    Anselmo: Boa sombra. Pode entrar. Deixa eu ver as suas mãos.
    Ele: As minhas mãos?
    Anselmo: Estão limpas. Então você não veio para ficar.
    Anselmo: Eu sou o Anselmo. Recebo quem chega no barco. Chegar sozinho é a pior parte.
    ? O que acontece com as pessoas daqui?
      Anselmo: Viram árvore. Começa com um lugar duro na mão. Depois vem uma folha no meio do cabelo.
      Anselmo: No fim o pé gruda no chão, e a pessoa para de falar. Leva uns anos.
    ? E essas botas nos galhos, e as cadeiras?
      Anselmo: Quem cria raiz não precisa mais de bota. A gente pendura, para lembrar quem é quem.
      Anselmo: Aquela do meio é a dona Aurora. Foi a primeira. Calçava trinta e quatro.
      Anselmo: As cadeiras são para as visitas. Da cidade não vem ninguém, então a gente se visita.
      Anselmo: À tardinha, cada um senta debaixo de alguém e conta como foi o dia.
    > Isso não tem cura?
      Anselmo: A doutora Vera acha que tem. Ela está na barraca. O resto de nós escolheu um lugar bonito.
    > Vocês não têm medo?
      Anselmo: No começo. Depois cansa. Medo dá muito trabalho.
    Anselmo: Todo mundo que chega pergunta a mesma coisa. Eu respondo logo: não dói.`),
  ...asked('toco', 'anselmo', `
    Ele: A Vera disse que você conhece o toco.
    ...
    Anselmo: Conheço. A primeira machadada foi minha.
    Anselmo: Eu tinha vinte anos. A cidade precisava de lenha, e aquela era a maior árvore da mata.
    Anselmo: Levamos nove dias. Na última noite, a lanterna apagou. Quem cuidava do óleo era eu.
    Anselmo: No escuro, alguma coisa entrou pelo corte. O meu machado ficou preso. Eu puxei, e ele puxou de volta.
    Ele: E o que você fez?
    Anselmo: Larguei e corri. Os outros ficaram.
    ? Por que você nunca contou?
      Anselmo: Eu recebo todo mundo que desce daquele barco. Como é que eu ia dizer que fui eu?
    > Você não tinha como saber.
      Anselmo: Não. Mas o óleo era comigo, e toda noite chega a hora de dormir.
    > Eu vou terminar o serviço.
      Anselmo: Cuidado com o chão. Ele não sai do lugar, mas as raízes saem.
    Anselmo: Fica a oeste, no meio da Derrubada. Se der, me traz o machado.`, `
    Ele: Acabou. Este machado é seu.
    ...
    Anselmo: Está leve. Eu lembrava dele muito mais pesado.
    Anselmo: Hoje eu levantei da cama, e o pé veio junto. Trinta anos arrancando esse pé do chão, toda manhã.
    Ele: E os outros?
    Anselmo: A Vera está correndo de uma casa para a outra. Eu nunca tinha visto aquela mulher rir.
    > E os que já viraram árvore?
      ...
      Anselmo: Esses não voltam. Mas olha para cima. Trinta anos, e é a primeira vez que a dona Aurora dá flor.
    > O que você vai fazer com o machado?
      Anselmo: Pendurar. Naquele galho, do lado das botas.
    Anselmo: Fala com a Vera. Falta uma coisa que machado não resolve. Falta a cidade.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Vera
  tale('vera', 'vera', null, `
    Vera: Se você é da cidade, pode voltar. Se não é, segura esta bacia.
    Ele: Eu não sou da cidade.
    Vera: Então segura.
    ...
    Vera: Obrigada. Eu sou a Vera, e sou médica. Não estou doente. Vim porque quis.
    ? Você não tem medo de pegar?
      Vera: Não pega. Eu durmo, como e trabalho aqui há dois anos, e nunca ninguém pegou de ninguém.
      Vera: Escrevi isso para a cidade. Onze cartas. Não responderam nenhuma.
    ? O que faz a pessoa virar árvore?
      Vera: Uma farpa. Quando o cerco fechou, faltou lenha, e uma turma saiu para derrubar a maior árvore desta mata.
      Vera: A lanterna deles apagou, e o escuro entrou na árvore pelo corte. Metade das portas da cidade foi feita com ela.
      Vera: A farpa entra na mão, e o escuro cresce por dentro, feito madeira.
      Vera: Quem escapa de um obscuro traz a mesma farpa. É por isso que ninguém consegue fugir de lá.
    > Dá para curar?
      Vera: Farpa nova eu tiro com pinça. Farpa velha já é metade da pessoa.
    > O Anselmo me disse que não dói.
      ...
      Vera: O Anselmo é um homem bom.
    Vera: Volta quando puder. Aqui quase ninguém consegue segurar uma bacia.`),
  ...asked('lascas', 'vera', `
    Vera: Preciso de madeira viva daquela árvore. Daqui eu não posso tirar, porque aqui ela está dentro de alguém.
    Vera: A oeste fica a Derrubada, onde ela caiu. Tem gente cortando lá até hoje. Só que não é gente.
    Ele: São os lenhadores?
    Vera: É o escuro, no lugar deles. Ele só sabe fazer o que se fazia ali quando a luz apagou.
    Vera: Traz seis lascas para mim. Você vai reconhecer: elas são quentes.
    > O que você vai fazer com elas?
      Vera: Escutar. Madeira viva bate. Bem devagar, mas bate.
    > Você quer que eu vá sozinho?
      Vera: Eu iria. Mas se eu sair daqui, não tem mais ninguém que feche a mão.`, `
    Ele: Seis lascas. São quentes mesmo.
    Vera: Põe todas na mesa. Agora fica quieto e escuta.
    ...
    Ele: Estão batendo. Todas juntas.
    Vera: Agora encosta a mão no tronco da dona Aurora.
    ...
    Ele: É a mesma batida.
    Vera: Eu achei que tinha quarenta e um doentes. Não tenho. Tenho uma árvore só, viva, dentro de quarenta e uma pessoas.
    > Então, se ela morrer...
      Vera: A farpa para de crescer. Em todo mundo, no mesmo dia.
    > O que ainda está vivo nela?
      Vera: O toco. Só pode ser o toco.
    Vera: O problema é que nada morre aqui fora. Eu não sei terminar uma coisa dessas.
    Lua: Ele sabe. É o trabalho dele. | [quietly proud] He does. It's his job.
    Vera: Então fala com o Anselmo. Ele conhece aquele toco, e muda de assunto toda vez que eu pergunto.`),
  ...asked('portao', 'vera', `
    Vera: A madeira está soltando! Tirei uma lasca do joelho do Horácio, e ele saiu dançando.
    Ele: Então eles podem voltar para casa.
    Vera: Que casa? A ordem que mandou todo mundo para cá ainda vale. Quem assina é o Caetano Ferraz.
    Vera: Leva isto para ele. São as minhas onze cartas. Eu guardei uma cópia de cada uma.
    > E se ele disser que não?
      Vera: Aí vou eu. E ele não vai gostar.
    > Você nunca quis desistir?
      Vera: Toda semana. Aí alguém batia na barraca com a mão aberta, porque não fechava mais.
    Vera: Põe na mão dele, e não sai de lá sem resposta.`, `
    Ele: Ele disse sim. Para as onze.
    Vera: Por escrito?
    Ele: Não. Está vindo a pé.
    ...
    Vera: Passei dois anos escolhendo o que eu ia dizer para esse homem.
    Vera: Agora não me lembro de nada.
    > Diz que ele demorou.
      Vera: Isso ele já sabe.
    > Diz "boa sombra".
      Vera: Não é má ideia. Ele que descubra a resposta sozinho.
    Vera: Toma. Eu ia dar isto para a primeira pessoa que saísse daqui andando. Mas quem abriu o portão foi você.`),
  tale('vera:folha', 'vera', closed('portao'), `
    Vera: Vou te mostrar uma coisa, e você não conta para o Anselmo.
    ...
    Ele: Isso é uma folha.
    Vera: Era. Nasceu no meu braço há oito meses. Caiu na quinta-feira.
    Ele: Você estava doente e não disse nada?
    Vera: Quem ia segurar a bacia?
    > Você também mentiu que não doía.
      Vera: Aqui todo mundo mente isso. É a nossa única regra.
    > Vai voltar para a cidade agora?
      Vera: Não. Metade das portas de lá ainda tem farpa. Alguém vai precisar de uma pinça e de uma cadeira.
    Vera: Agora lava a mão, que chegou gente.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Dita
  tale('dita', 'dita', null, `
    Dita: Espera. Eu estou na parte do tempo.
    ...
    Dita: "Amanhã, sol, com papel à tarde." Pronto. Agora pode falar.
    Ele: Para quem você está lendo?
    Dita: Para o meu pai. É esta árvore aqui. Ele gosta de jornal.
    ? Ele responde?
      Dita: Com vento, responde. Sem vento, ele está pensando.
    ? Quantos anos você tem?
      Dita: Nove. E um metro e trinta e dois. Ontem era um e trinta e um.
      Dita: Eu cresço todo dia. O Anselmo faz um risco no poste, para eu ver.
    > Você também está virando árvore?
      Dita: Estou. Olha a minha folha! É a primeira. O Horácio disse que combina comigo.
    > Esse jornal é velho.
      Dita: É de dois anos atrás. Eu já sei de cor. Mas ele não reclama.
    Dita: Eu já escolhi o meu lugar. É aqui do lado. De manhã, quem vai fazer sombra sou eu.`),
  ...asked('leitura', 'dita', `
    Dita: Você vai na cidade? Lá tem jornal novo.
    Dita: O meu rasgou bem na parte boa. Eu invento o que falta, mas acho que ele percebe.
    Dita: Pede para a mulher que faz? O nome dela está escrito aqui embaixo: Zulmira.
    > Peço. Quer alguma notícia especial?
      Dita: De bicho. Ele gosta de bicho.
    > E você, gosta de quê?
      Dita: Eu gostava quando ele lia para mim. Agora é a minha vez.`, `
    Ele: Trouxe o ano inteiro. No de março tem um cachorro que aprendeu a pescar.
    Dita: De verdade?
    Dita: Pai! Chegou jornal! Chegou muito jornal!
    ...
    Dita: Senta aí, tem cadeira. A gente começa por março.
    > Ler um com ela.
      Ele: Está escrito aqui: cachorro do cais aprende a pescar, e não divide com o dono.
      ...
      Dita: Ele riu! Você viu? Balançou tudo!
    > Eu não posso ficar.
      Dita: Quem tem pé nunca pode. Tudo bem.
    Dita: Obrigada. Agora eu tenho o que ler até chegar a minha vez.`),
  tale('dita:flor', 'dita', closed('toco'), `
    Dita: A minha folha caiu.
    Ele: Isso é bom.
    Dita: É. A Vera até chorou, e disse que era alergia.
    ...
    Dita: O meu pai não vai voltar, vai?
    > Não.
      Dita: Eu sabia. Eu medi hoje. Ele não diminuiu nada.
    > Eu não sei.
      Dita: Sabe, sim. Tudo bem. Eu medi hoje, e ele não diminuiu nada.
    Dita: Mas olha lá em cima. Ele deu flor! Ele nunca tinha dado flor.
    ...
    Dita: Eu vou morar com a Vera. Falei que sim, se a minha janela for virada para cá.
    Dita: Agora eu vou crescer devagar, igual a todo mundo. Que chato.`),
  // ------------------------------------------------------------------------------------------------------------------------------- Horácio
  tale('horacio', 'horacio', null, `
    Horácio: Não me faça rir, por favor. Eu estou treinando.
    Ele: Treinando o quê?
    Horácio: Ficar parado. Dei aula de dança por quarenta anos, e agora preciso aprender isto.
    Horácio: Horácio Lemos. Eu apertaria a sua mão, mas o braço está na posição certa.
    ? Que círculo é esse no chão?
      Horácio: Giz. É o lugar de hoje. Ontem foi ali, e na semana passada foi perto da sopa.
    ? Por que o senhor não escolhe um?
      Horácio: Porque é para sempre! Aqui bate sol. Ali bate vento. Lá só se vê a roupa do Anselmo no varal.
    > O senhor ainda dança?
      Horácio: Com o pé esquerdo. O direito já se decidiu sem mim.
    > Eu não vou atrapalhar.
      Horácio: Não atrapalha. Plateia ajuda muito.
    Horácio: Boa sombra, meu amigo. Aqui a gente responde: "e boa companhia".`),
  tale('horacio:medo', 'horacio', knows('ines:noite'), `
    Horácio: Mudei de novo. Este tem cheiro de sopa e uma pedra bonita.
    Ele: O senhor já mudou quantas vezes?
    Horácio: Trinta e oito.
    ...
    Horácio: Quando eu escolher um, acabou. Então eu desenho o círculo, elogio a vista, e no outro dia digo que faltava vento.
    > Isso funciona?
      Horácio: Até hoje, funcionou.
    > Todo mundo aqui já percebeu.
      Horácio: Claro que percebeu. É por isso que me emprestam o giz.
    Horácio: O Anselmo diz que cansa ter medo. Eu tenho muito fôlego. Sou dançarino.`),
  tale('horacio:danca', 'horacio', closed('toco'), `
    Horácio: Olhe! Os dois pés! Um, dois, três, e vira!
    ...
    Horácio: Pisei no Anselmo. Ele agradeceu.
    Ele: E o seu lugar?
    Horácio: Trinta e nove lugares, e eu não escolhi nenhum. Foi a melhor indecisão da minha vida.
    > O senhor vai voltar a dar aula?
      Horácio: Começo amanhã, aqui mesmo. Todo mundo desaprendeu a andar. É turma de iniciante.
    > O senhor dança bem.
      Horácio: Danço mal. Dois anos parado estragam qualquer um. Mas danço muito.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Inês
  tale('ines', 'ines', null, `
    Inês: Boa sombra! Desculpa não levantar. Faz um ano que eu não levanto.
    Ele: Boa sombra.
    Inês: Eu sou a Inês. Vim aqui para cima por causa da vista. De noite dá para ver os postes de Montferraz.
    Inês: Só não fala muito alto. Tem um passarinho fazendo ninho em mim. Eu deixei.
    ? O que você fazia na cidade?
      Inês: Vidro de lampião. Todos aqueles lá são meus. O meu marido acende, e eu olho. É um bom casamento.
    ? Dói?
      Inês: Não dói nada.
    > A vista é bonita mesmo.
      Inês: Eu demorei três dias para escolher. O pessoal lá embaixo achou exagero.
    > Eu passo aqui de novo.
      Inês: Eu vou estar aqui. Pode confiar.`),
  tale('ines:fita', 'ines', open('fita'), `
    Ele: O Quim mandou uma coisa para você.
    ...
    Inês: É azul.
    Ele: Igual à do poste. Ele trocou, porque a outra desbotou.
    Inês: Amarra em mim? Os meus dedos não fecham mais.
    ...
    Inês: Com laço. Isso. Ficou torto. Está ótimo.
    Ele: Ele mandou dizer que continua acendendo os trinta.
    Inês: Eu sei. Eu conto todos, toda noite. No catorze ele sempre demora.
    > Quer mandar um recado?
      Inês: Diz que... Diz que o vidro do nove está sujo.
    > Ele sente a sua falta.
      Inês: Eu sei. Eu vejo daqui.
    Inês: Obrigada. Agora vai, que está quase na hora de ele começar.`),
  tale('ines:noite', 'ines', both(closed('fita'), (j) => !closed('toco')(j)), `
    Inês: Você voltou! Que bom. A noite é a parte mais comprida.
    Ele: Posso perguntar de novo? Dói?
    ...
    Inês: Dói. De noite dói muito.
    Ele: O Anselmo disse que não.
    Inês: A gente combinou. Quando a Dita chegou, ela perguntou para todo mundo, um por um. E todo mundo disse que não.
    > Ela acreditou?
      Inês: Ela tem nove anos, mas não é boba. Ela finge que acredita, para a gente não ficar triste.
    > Por que vocês aceitam isso?
      Inês: Eu não aceito. Eu briguei com isso um ano inteiro, todo dia, e doía do mesmo jeito.
      Inês: Aí eu pensei: ainda tenho um pouco de tempo. Vou gastar com uma vista.
    Inês: Olha. Ele acendeu o primeiro. Fica aqui e conta comigo?
    ...
    Ele: Catorze.
    Inês: Espera. Ele demora neste.`),
  tale('ines:dedo', 'ines', closed('toco'), `
    Inês: Vem ver! Eu mexi este dedo! Faz um ano que este dedo não mexe!
    Ele: E dói?
    Inês: Dói! Mas agora dói igual a pé dormente. É dor de quem vai levantar.
    ...
    Inês: A Vera disse que leva uns meses. Primeiro a mão, depois o joelho.
    > O que você vai fazer primeiro?
      Inês: Limpar o vidro do nove.
    > E o passarinho?
      Inês: Eu espero ele terminar com o ninho. Ele chegou antes.`),
  tale('ines:quim', 'ines', closed('portao'), `
    Inês: O Quim veio.
    ...
    Inês: Veio a pé, com a vara na mão. Chegou aqui, ficou parado e não disse nada.
    Inês: Aí ele acendeu um lampião do meu lado. Disse que agora são trinta e um.
    > E o que você disse para ele?
      Inês: Que o vidro estava torto. Não é meu, dá para ver.
    > Ele vai te levar para casa?
      Inês: Quando o pé soltar. A gente vai devagar. São trinta postes no caminho, e ele vai querer parar no catorze.`),
  // ------------------------------------------------------------------------------------------------------- na cidade: quem sabia e ficou quieto
  tale('zulmira:jornais', 'zulmira', open('leitura'), `
    Ele: Eu preciso de jornal. Velho ou novo, tanto faz. É para uma menina do Amparo.
    Zulmira: Eu tenho uma leitora no Amparo?
    Ele: Ela lê para o pai dela. O pai já virou árvore.
    ...
    Zulmira: Como ela se chama?
    Ele: Dita.
    Zulmira: O pai é o Jonas. Comprava jornal de mim todo dia, e deixava a menina pagar.
    Zulmira: Eu vi o barco sair naquela noite. Vi, e não publiquei.
    > Por que não?
      Zulmira: Porque eu ia ter que escrever o nome de todo mundo que sabia. O meu também.
    > Ainda dá tempo.
      Zulmira: Eu digo isso para mim toda semana.
    Zulmira: Leva estes. É o ano inteiro. No de março tem um cachorro que aprendeu a pescar.`),
  tale('caetano:cartas', 'caetano', open('portao'), `
    Ele: Isto é da doutora Vera. São onze cartas.
    Caetano: Eu sei quantas são. Eu li todas.
    ...
    Ele: E não respondeu nenhuma.
    Caetano: Quando chegou a primeira, eu já tinha mandado dezenove pessoas embora. Ela dizia que não pegava.
    Caetano: Se ela estivesse certa, eu tinha feito aquilo por nada. Então eu guardei a carta na gaveta.
    Caetano: E assinei a vigésima.
    > Uma delas tem nove anos.
      Caetano: Benedita Vieira. Eu assinei de noite, com a luz baixa. Achei que assim eu esqueceria a letra.
    > Quantas foram, no total?
      Caetano: Quarenta e uma. Aurora Leme. Olavo e Nair Couto. Jonas Vieira. Eu sei todas de cor.
    Ele: A árvore morreu. Ninguém mais vai virar nada. Eles podem voltar.
    ...
    Caetano: Eu não vou mandar uma carta com essa notícia.
    Ele: Por que não?
    Caetano: Porque foi com papel que eu fiz isso. Desta vez eu vou até lá.
    Caetano: Diga à doutora que a resposta é sim. Para as onze.`),
  tale('zulmira:nomes', 'zulmira', closed('portao'), `
    Zulmira: Leu o jornal de hoje? São quarenta e um nomes, e nenhuma manchete.
    Zulmira: Embaixo eu pus outra lista: quem viu o barco sair e ficou quieto. O meu nome é o primeiro.
    > Como a cidade ficou?
      Zulmira: Muito calada. Aí o Quim começou a desamarrar as fitas, uma por uma, e foi todo mundo ajudar.
    > Você demorou.
      Zulmira: Demorei. Também está escrito lá.
    Zulmira: As de quem não volta, ele deixou. Agora todo mundo sabe de quem é.`),
];

type Chat = readonly { readonly when?: When; readonly beats: ReturnType<typeof script> }[];
const chat = (text: string, when?: When): Chat[number] => ({ ...(when && { when }), beats: script(text) }), before = (page: string): When => (j) => !closed(page)(j);
export const AMPARO_CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = {
  anselmo: [
    chat(`Anselmo: Boa sombra.`),
    chat(`
      Anselmo: Hoje não veio barco. É um dia bom.
      Anselmo: Quando vem, eu levo uma cadeira e uma sopa. A pessoa come primeiro, e pergunta depois.`, before('toco')),
    chat(`
      Anselmo: Aqueles dois encostados são o seu Olavo e a dona Nair. Chegaram brigados.
      Anselmo: Ela disse que ia escolher um lugar bem longe dele. Mediu, mediu, e parou ali.`),
    chat(`
      Anselmo: Ninguém aqui corta madeira. A gente cozinha com turfa e com o que o rio traz.
      Anselmo: Dá para entender por quê.`),
    chat(`Anselmo: Hoje eu andei até o rio e voltei, só porque dava.`, closed('toco')),
  ],
  vera: [
    chat(`Vera: Se você só veio conversar, conversa segurando isto.`),
    chat(`
      Vera: A sopa é fina de propósito. Tem gente aqui que não abre mais a boca direito.
      Vera: Todos dizem que preferem assim.`, before('toco')),
    chat(`Vera: Ontem eu dormi seis horas. Acordei assustada, achando que tinha acontecido alguma coisa.`, closed('toco')),
  ],
  dita: [
    chat(`
      Dita: De manhã o meu pai faz sombra do outro lado, e não pega em mim. De tarde ele acerta.
      Dita: Eu mudo a cadeira. É mais fácil do que mudar ele.`),
    chat(`Dita: Um metro e trinta e três! Risca aí, risca aí!`, before('toco')),
    chat(`
      Dita: Todo mundo fala que não dói.
      ...
      Dita: Eu falo também.`, before('toco')),
    chat(`Dita: Estou lendo o de junho. Tem uma galinha que mora no coreto.`, closed('leitura')),
    chat(`Dita: Um metro e trinta e três de novo. Faz uma semana. A Vera disse que é assim mesmo.`, closed('toco')),
  ],
  horacio: [
    chat(`Horácio: Shh. Estou parado há onze minutos. É o meu recorde.`, before('toco')),
    chat(`
      Horácio: O segredo de ficar parado é igual ao de dançar: não pensar no pé.
      Horácio: Eu penso muito no pé.`, before('toco')),
    chat(`Horácio: Um, dois, três, e vira. O Anselmo leva jeito. Não conte a ele.`, closed('toco')),
  ],
  ines: [
    chat(`Inês: O passarinho trouxe um pedaço de serpentina para o ninho. Deve ser a Semana do Papel.`, before('toco')),
    chat(`
      Inês: Quando venta do leste, dá para sentir o cheiro do vapor.
      Inês: Eu reclamava tanto daquele cheiro.`, before('toco')),
    chat(`Inês: Dois dedos! E o de ontem não conta, porque foi cãibra.`, closed('toco')),
    chat(`Inês: O Quim vem toda noite, depois do trigésimo. Ele traz bolinho, e a gente reclama do vidro.`, closed('portao')),
  ],
};
