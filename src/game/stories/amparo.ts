/**
 * As conversas do Amparo, o vilarejo de quem está virando planta: a segunda parte da história de Montferraz. O enredo e o que cada um esconde estão em
 * `docs/historia.md`. O fato de onde sai tudo: eles vendem o que nasce no próprio corpo, e no corpo de quem já virou árvore, para comprar farinha. Ninguém
 * daqui pede pena. Falam disso como de um serviço, e é por isso que dói em quem ouve.
 */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import { type Scene, script } from '../talk';
import { told } from './lua';

type When = (j: Journey) => boolean;
const closed = (...pages: string[]): When => (j) => pages.every((p) => j.diary.done.includes(p)), before = (page: string): When => (j) => !closed(page)(j), open = (page: string): When => (j) => j.diary.open.includes(page), knows = (scene: string): When => (j) => j.heard.includes(`cena:${scene}`), both = (...all: When[]): When => (j) => all.every((w) => w(j));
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
      Quim: Um vilarejo a oeste daqui, no fundo de um vale. É para onde mandam quem está virando planta.
      Ele: Virando planta?
      ...
      Quim: Começa com uma folha no cabelo. No fim a pessoa cria raiz, e não sai mais do lugar. Leva anos.
    ? Você foi visitar?
      Quim: Não deixam. Têm medo de que pegue.
      Quim: Levam de noite, de barco. Eu acendi o cais, para ela enxergar o degrau.
    > E como eles vivem lá?
      Quim: Bem, eu acho. Têm até negócio.
    > Eu levo.
      Quim: Obrigado. Eu fico mais tranquilo.
    Quim: Este bálsamo vem de lá, sabia? Eu passo quando queimo o dedo. Fecha em uma noite.
    Quim: Diz para ela que eu continuo acendendo os trinta. A trilha sai da estrada do sul, para o lado do poente.`, `
    Ele: Entreguei. Ela está com a fita no pulso.
    ...
    Quim: Ela falou de mim?
    Ele: De lá de cima dá para ver a cidade. Toda noite ela conta os postes, até você terminar.
    Quim: Toda noite?
    Ele: Ela disse que você demora no catorze.
    ...
    Quim: É o da fita. Eu sempre paro um pouco nele.
    Ele: Quim, vira o pote do bálsamo.
    ...
    Quim: Tem um nome riscado no fundo. Inês. Foi ela que fez este?
    Ele: É feito com a folha dela. Eles vendem o que nasce neles, para poder comer.
    ...
    Quim: Eu passei no dedo hoje de manhã.
    > Você não tinha como saber.
      Quim: Eu falei na praça, na frente de todo mundo, que estava barato.
    > Ela perguntou se funciona.
      Quim: Funciona. Diz isso para ela. Não. Um dia eu mesmo digo.
    Ele: Ela também disse que o vidro do nove está sujo.
    Quim: Está mesmo. Hoje eu levo um pano.`),
  // ------------------------------------------------------------------------------------------------------------------------------ Anselmo
  tale('anselmo:caderno', 'anselmo', before('toco'), `
    Anselmo: Inteiro?
    Ele: Como?
    Anselmo: Aqui a gente se cumprimenta assim. Quem está bem responde: "hoje, sim".
    Anselmo: Eu sou o Anselmo. Recebo quem chega no barco, e cuido do caderno.
    Ele: O que tem no caderno?
    Anselmo: O que cada um vendeu. Folha, casca, seiva. A doutora Vera faz bálsamo com isso.
    Ele: Folha de quem?
    Anselmo: Nossa. É o que nasce na gente. O barco leva os potes e deixa farinha, e é disso que se vive aqui.
    Anselmo: No primeiro inverno, um pote valia um saco de farinha. Hoje o saco custa sete potes.
    ? O que acontece com as pessoas daqui?
      Anselmo: Viram planta. Começa com um lugar duro na mão. Depois nasce uma folha no meio do cabelo.
      Anselmo: No fim o pé gruda no chão, e a pessoa para de falar. Aquelas árvores ali já terminaram.
    ? E essas botas nos galhos, e as cadeiras?
      Anselmo: A bota é para ninguém esquecer que ali é gente.
      Anselmo: A cadeira é para quem vai tirar folha. A pessoa senta, conta como foi o dia e pede licença. Só depois tira.
    > Vocês não podiam vender outra coisa?
      Anselmo: O quê? Aqui tem pedra, sopa e quinze pessoas que mal fecham a mão.
    > Por que vocês não vão embora?
      Anselmo: A cidade não deixa entrar, e em volta é escuro. E metade de nós já não tem pé para ir.
    Anselmo: Hoje ainda falta um pote. Se ouvir alguém cantando, é o seu Horácio. Ele canta quando é a vez dele.`),
  tale('anselmo:sono', 'anselmo', both(closed('balsamo'), before('toco')), `
    Anselmo: Fala baixo. Ela dormiu.
    ...
    Ele: Em cima da mesa?
    Anselmo: Com a colher na mão. Faz dois anos que a gente é vizinho, e é a primeira vez que a luz dela apaga antes da minha.
    Ele: E a panela?
    Anselmo: Eu mexo. Ela deixou escrito de quanto em quanto tempo.
    ? Vocês são amigos?
      Anselmo: Eu guardo o pão dela, e ela finge que sobrou. Deve ser isso.
    ? Como era antes de ela chegar?
      Anselmo: Eu fervia folha e torcia para dar certo. Ela desceu do barco, provou, e jogou tudo no rio.
      Anselmo: Depois perguntou onde podia dormir. Eu dei a minha cama. Ela ainda não devolveu.
    > Ela confia em você.
      ...
      Anselmo: Confia. É por isso que eu durmo mal.
    > Então deixa ela dormir.
      Anselmo: Vou deixar. Amanhã quem leva a bronca sou eu.
    Vera: Eu não estou dormindo.
    Anselmo: Não, senhora.
    ...
    Anselmo: Dormiu de novo.`),
  ...asked('toco', 'anselmo', `
    Ele: A Vera disse que você conhece o toco.
    ...
    Anselmo: Conheço. A primeira machadada foi minha.
    Anselmo: Eu tinha vinte anos. A cidade precisava de lenha, e aquela era a maior árvore da mata.
    Anselmo: Na última noite, a lanterna apagou. Quem cuidava do óleo era eu.
    Anselmo: No escuro, alguma coisa entrou pelo corte. O meu machado ficou preso. Eu larguei e corri. Os outros ficaram.
    Ele: Isso faz trinta anos. E você ainda anda.
    Anselmo: Porque ninguém me corta. Quem segura a faca sou eu. Procura o meu nome no caderno. Não tem.
    ? Por que você nunca contou?
      Anselmo: Eu recebo todo mundo que desce daquele barco. Como é que eu ia dizer que fui eu?
    ? Quem foi a primeira pessoa que você cortou?
      Anselmo: A dona Aurora, a árvore do meio. Era o primeiro inverno, e não tinha farinha. Foi ela que mandou.
      Anselmo: Ela disse: "eu não vou usar tanta folha". E ainda riu.
    > Você não tinha como saber o que ia acontecer.
      Anselmo: Da árvore, não. Do caderno, eu sabia.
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
      Anselmo: Esses não voltam. Mas olha para cima. A dona Aurora deu flor, e ninguém vai tirar.
    > O que você vai fazer com a faca?
      Anselmo: Cortar pão.
    Anselmo: Eu fechei o caderno. Agora fala com a Vera. O bálsamo virou água, e a cidade ainda não sabe por quê.`),
  tale('anselmo:conta', 'anselmo', closed('toco'), `
    Anselmo: Contei tudo para a doutora. A machadada, o óleo, e o caderno sem o meu nome.
    Vera: E eu disse que ia ficar uma semana sem falar com ele.
    Anselmo: Durou até o jantar.
    Vera: Faltava sal, e só ele sabe onde fica.
    ? E os outros, já sabem?
      Anselmo: Contei na hora da sopa. Ninguém se levantou. O seu Horácio perguntou se eu ia querer mais.
      Vera: A dona Lia não perguntou nada. Ela perdeu dois irmãos ali. Isso não se resolve com sopa.
    ? Por que só agora?
      Anselmo: Porque o meu pé soltou. Se eu quisesse correr de novo, agora eu podia. Eu queria ver se eu ficava.
    > E ficou tudo bem?
      Anselmo: Não. Mas me deixaram lavar os pratos.
    > Você também ficou brava, Vera?
      Vera: Fiquei. Mas faz dois anos que eu ponho essa gente numa panela. Não sou eu que vou jogar pedra.
    Vera: Ele agora busca a água de todo mundo. Trinta anos de água.
    Anselmo: Já fui duas vezes hoje.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Vera
  tale('vera:bacia', 'vera', before('toco'), `
    Vera: Se você é da cidade, pode voltar. Se não é, segura esta bacia.
    Ele: Eu não sou da cidade.
    Vera: Então segura.
    ...
    Ele: Isto é seiva?
    Vera: É do seu Olavo. Ele virou árvore em março. Segura firme, que hoje só saiu isso.
    Vera: Obrigada. Eu sou a Vera, e sou médica. Vim para curar esta gente. Há dois anos eu faço remédio com ela.
    Vera: O bálsamo fecha queimadura em uma noite. Só não funciona em quem é daqui.
    ? O que faz a pessoa virar planta?
      Vera: Uma farpa. Quando o cerco fechou, faltou lenha, e uma turma saiu para derrubar a maior árvore desta mata.
      Vera: A lanterna deles apagou, e o escuro entrou na árvore pelo corte. Metade das portas da cidade foi feita com ela.
      Vera: A farpa entra na mão, e o escuro cresce por dentro, feito madeira. Quem escapa de um obscuro traz a mesma farpa.
    ? Você não tem medo de pegar?
      Vera: Não pega. Eu escrevi isso para a cidade. Foram sete cartas, e não responderam nenhuma.
      Vera: Mas nunca se esqueceram de mandar buscar os potes.
    > Dá para curar?
      Vera: Farpa nova eu tiro com pinça. Farpa velha já é metade da pessoa.
    > Você podia parar de fazer isso.
      Vera: Eu parei uma vez. No sexto dia sem farinha, a Dita veio me perguntar se a folha dela servia.
      Vera: Ela tem nove anos. Eu acendi o fogo de novo.
    Vera: Volta quando puder. Aqui quase ninguém consegue segurar uma bacia.`),
  tale('vera:conta', 'vera', both(knows('anselmo:caderno'), before('toco')), `
    Anselmo: Hoje dá dois potes, doutora.
    Vera: Hoje dá um. Eu medi a perna do Horácio.
    Anselmo: E eu medi o saco de farinha.
    ...
    Ele: Eu posso voltar depois.
    Vera: Pode ficar. A gente briga baixo.
    Anselmo: O barco vem amanhã. Com um pote só, falta sopa na quinta.
    Vera: Então na quinta eu não janto.
    Anselmo: A senhora já não jantou na terça.
    Vera: Quem te contou?
    Anselmo: Eu lavo os pratos.
    ? Vocês discutem isso sempre?
      Vera: Todo dia, antes do almoço. Depois do almoço alguém já sentou na cadeira.
    ? E quem costuma ganhar?
      Anselmo: A farinha.
    > Na próxima vez eu trago comida.
      Anselmo: Traz para quinze. Se vier menos, ninguém aceita ser o primeiro.
    > Eu acho que é um pote só.
      Vera: Está vendo? E ele nem é daqui.
    Vera: Um e meio. E a casca de hoje sai da árvore da beira do rio, e não do Horácio.
    Anselmo: Um e meio. Então eu vou avisar que hoje ele pode cantar por gosto.`),
  ...asked('lascas', 'vera', `
    Vera: Faz dois anos que eu uso esse bálsamo, e eu não sei por que ele funciona. Isso não me deixa dormir.
    Vera: Preciso de um pedaço do miolo daquela árvore. Aqui eu não posso tirar, porque aqui o miolo é alguém.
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
    Vera: Eu achei que tinha vinte e seis doentes. É uma árvore só, viva, dentro de vinte e seis pessoas.
    Vera: Quando a gente corta, ela se remenda. É isso que fecha a queimadura. E é isso que faz a madeira crescer neles.
    ...
    Vera: O que sobrou vivo dela é o toco. Se ele morrer, a farpa para em todo mundo. E o bálsamo vira água.
    > E do que vocês vão viver?
      Vera: De outra coisa. Vivos, eles aprendem.
    > Eles vão querer arriscar?
      Vera: Eu perguntei ontem, na hora da sopa. Todo mundo que ainda tem mão levantou a mão.
    Vera: O problema é que nada morre aqui fora. Eu não sei terminar uma coisa dessas.
    Lua: Ele sabe. É o trabalho dele. | [quietly proud] He does. It's his job.
    Vera: Então fala com o Anselmo. Ele conhece aquele toco, e muda de assunto toda vez que eu pergunto.`),
  ...asked('portao', 'vera', `
    Vera: A madeira está soltando! Tirei uma lasca do joelho do Horácio, e ele saiu dançando.
    Ele: Então eles podem voltar para casa.
    Vera: Que casa? A ordem que mandou todo mundo para cá ainda vale. Quem assina é o Caetano Ferraz.
    Vera: E é ele quem compra os potes. Leva isto. São as minhas sete cartas. Eu guardei uma cópia de cada uma.
    Vera: Leva também este pote. É de bétula e de erva. Não tem ninguém dentro.
    ? E funciona?
      Vera: Demora três noites, em vez de uma. Mas fecha.
    > E se ele disser que não?
      Vera: Aí vou eu. E ele não vai gostar.
    > Você nunca quis desistir?
      Vera: Toda semana. Aí alguém batia na barraca com a mão aberta, porque não fechava mais.
    Vera: Põe na mão dele, e não sai de lá sem resposta.`, `
    Ele: Ele disse sim. Para as sete.
    Vera: Por escrito?
    Ele: Não. Está vindo a pé. E quer encomendar potes. Destes, de planta.
    ...
    Vera: Vai custar um saco de farinha cada um. É o preço do primeiro inverno.
    Vera: Passei dois anos escolhendo o que eu ia dizer para esse homem. Agora não me lembro de nada.
    > Diz que ele demorou.
      Vera: Isso ele já sabe.
    > Pergunta se ele está inteiro.
      Vera: Não é má ideia. Ele que descubra a resposta sozinho.
    Vera: Toma. Eu ia dar isto para a primeira pessoa que saísse daqui andando. Mas quem abriu o portão foi você.`),
  tale('vera:folha', 'vera', closed('portao'), `
    Vera: Vou te mostrar uma coisa, e você não conta para o Anselmo.
    ...
    Ele: Isso é uma folha.
    Vera: Nasceu no meu braço há oito meses. Esta caiu na quinta-feira. As outras eu pus no pote.
    Ele: Você estava doente e não disse nada?
    Vera: Quem ia segurar a bacia?
    > Você riscou o seu nome no fundo?
      Vera: Risquei. Um deles foi para o hospital onde eu trabalhava.
    > Vai voltar para a cidade agora?
      Vera: Não sei. Eu passei dois anos pensando em amanhã. Nunca sobrou tempo para depois.
    Vera: Agora lava a mão. Tem bétula no fogo, e chegou gente.`),
  tale('vera:cadeira', 'vera', both(closed('registro'), knows('vera:folha')), `
    Anselmo: Senta, doutora.
    Vera: Nessa cadeira eu não sento. Ela é de quem vai tirar folha.
    Anselmo: Eu sei para que ela serve. Fui eu que fiz.
    ...
    Anselmo: Eu viro todo pote antes de pôr no barco. Em abril apareceu um com o seu nome.
    Vera: E você não disse nada?
    Anselmo: Estava esperando a senhora dizer.
    ...
    Vera: Segura esta bacia. Desta vez é para mim.
    ? O que você tem na mão?
      Vera: A última farpa, e dois dedos que não voltaram. Dá para mexer uma panela. Costurar gente, não dá mais.
    ? E a Dita?
      Vera: Achei a mala dela pronta, atrás da porta. Dois jornais e o pauzinho de medir. Ela não me perguntou nada.
    > O hospital não te chamou de volta?
      Vera: Chamou. Querem que eu mande lá. É a oitava carta, e a primeira que vem de lá para cá.
      Vera: Respondi hoje cedo. Escrevi "não", e embaixo escrevi uma página de condições.
    > O que você quer fazer agora?
      Vera: Dormir. Depois disso, ficar. O hospital me chamou para mandar lá, e eu respondi que não.
    Vera: Eles que venham. Dois aprendizes por ano, e quem tiver farpa. De dia, pelo portão, com alguém da família do lado.
    Anselmo: E quem segura a bacia?
    Vera: Os aprendizes. Eu ensino sentada.
    Anselmo: Dá licença?
    ...
    Vera: À vontade.
    ...
    Anselmo: Pronto. Era a última.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Dita
  tale('dita:pano', 'dita', before('toco'), `
    Dita: Espera. Eu estou na parte do anúncio.
    ...
    Dita: "Bálsamo do Amparo. Fecha queimadura em uma noite. Peça na praça." Pronto. Agora pode falar.
    Ele: Para quem você está lendo?
    Dita: Para o meu pai. É esta árvore aqui. Ele gosta do anúncio, porque o anúncio é dele.
    Dita: Ele já deu dezoito potes. Eu risco o nome no fundo de cada um, porque a minha letra é boa. Eu sou a Dita.
    ? Ele responde quando você lê?
      Dita: Com vento, responde. Sem vento, ele está pensando.
    ? Quantos anos você tem?
      Dita: Nove. E um metro e trinta e dois. Ontem era um e trinta e um.
    > Você também está virando planta?
      Dita: Estou. Olha a minha folha! Eu já ofereci, e ninguém quis.
    > Esse jornal é velho.
      Dita: É de dois anos atrás. Eu já sei de cor. Mas ele não reclama.
    Dita: Está vendo o pano no poste? Quando eu passar dele, já posso vender folha. É a regra do Anselmo.
    Dita: Eu cresço todo dia, e nunca passo. Eu acho que ele sobe o pano de noite.`),
  tale('dita:giz', 'dita', both(knows('horacio:par'), before('toco')), `
    Dita: Posso te contar um segredo? É sobre o seu Horácio.
    Ele: Ele sabe que você vai contar?
    Dita: Não. Por isso é segredo.
    Dita: De noite, quando ele dorme, eu apago o giz e faço o círculo um dedo maior.
    Ele: Para quê?
    Dita: Para ele achar que melhorou. De manhã ele estica o pé, diz "ora, vejam só" e fica contente.
    ? E se ele descobrir?
      Dita: Vou dizer que foi o vento. Vento apaga, mas não desenha. Eu ainda estou pensando nessa parte.
    ? Ele alcança o risco?
      Dita: Ontem, não. Eu fiquei com medo de ter errado a mão.
    > Ele ia gostar de saber.
      Dita: Não ia. Ele ia ter que me agradecer, e aí ninguém dança.
    > Eu não conto.
      Dita: Nem para o Anselmo! Ele não gosta que mexam nas medidas dos outros.`),
  ...asked('leitura', 'dita', `
    Dita: Você vai na cidade? Lá tem jornal novo.
    Dita: O meu rasgou bem na parte boa. Só o anúncio ficou inteiro. Eu invento o que falta, mas acho que o meu pai percebe.
    Dita: Pede para a mulher que faz? O nome dela está escrito aqui embaixo: Zulmira.
    > Peço. Quer alguma notícia especial?
      Dita: De bicho. Ele gosta de bicho.
    > E você, gosta de quê?
      Dita: Eu gostava quando ele lia para mim. Agora é a minha vez.`, `
    Ele: Trouxe o ano inteiro. No de março tem um cachorro que aprendeu a pescar.
    Dita: De verdade?
    Dita: Pai! Chegou jornal! Chegou muito jornal!
    ...
    Dita: Tem um buraco em todos, no mesmo lugar.
    Ele: Era o anúncio do bálsamo. A Zulmira recortou.
    Dita: Que pena. Era a parte do meu pai.
    ...
    Dita: Senta aí, tem cadeira. A gente começa por março.
    > Ler um com ela.
      Ele: Está escrito aqui: cachorro do cais aprende a pescar, e não divide com o dono.
      ...
      Dita: Ele riu! Você viu? Balançou tudo!
    > Eu não posso ficar.
      Dita: Quem tem pé nunca pode. Tudo bem.
    Dita: Obrigada. Se eu ler devagar, dá até o inverno.`),
  tale('dita:flor', 'dita', closed('toco'), `
    Dita: A minha folha caiu.
    Ele: Isso é bom.
    Dita: É. A Vera até chorou, e disse que era alergia.
    Dita: E eu passei do pano! Faz três dias que ninguém sobe ele.
    ...
    Dita: O meu pai não vai voltar, vai?
    > Não.
      Dita: Eu sabia. Eu medi hoje. Ele não diminuiu nada.
    > Eu não sei.
      Dita: Sabe, sim. Tudo bem. Eu medi hoje, e ele não diminuiu nada.
    Dita: Mas olha lá em cima. Ele deu flor! O Anselmo olhou, olhou, e guardou a faca.
    ...
    Dita: Eu vou morar com a Vera. Falei que sim, se a minha janela for virada para cá.`),
  tale('dita:valsa', 'dita', both(knows('dita:flor'), knows('horacio:danca')), `
    Dita: Hoje a aula é aqui, do lado do meu pai. Fui eu que pedi.
    Horácio: E eu vim. São trinta passos da minha sala até esta árvore. Contei todos.
    Dita: Eu não caibo mais em cima do pé dele.
    Horácio: Agora ela pisa no chão. E em mim.
    Horácio: A propósito, senhorita. Toda noite alguém aumentava o meu círculo um dedo. Havia giz na sua manga.
    Dita: E o senhor não disse nada?
    Horácio: Eu acordava melhor todo dia. Quem é que ia reclamar?
    ...
    Horácio: O seu pai foi meu aluno. Três quintas-feiras. Queria aprender antes de você andar, para te ensinar.
    Dita: E ele aprendeu?
    Horácio: Até o dois. Você andou primeiro, e ele largou a aula para correr atrás.
    ...
    Dita: Então o três é meu.
    > Dançar com os dois.
      Horácio: Cavalheiro à esquerda. Não, à outra esquerda.
      Dita: Balançou! Ele está contando com a gente!
    > Eu conto. Um, dois.
      Dita: Três!
      ...
      Dita: Balançou! Você viu? Bem no três!
    Horácio: De novo, desde o começo. E queixo para cima, que hoje temos plateia.`),
  tale('dita:janela', 'dita', knows('vera:cadeira'), `
    Dita: Vem ver a minha janela! Dá bem no meu pai.
    Ele: E a porta é de vime.
    Dita: De madeira ninguém quis.
    Dita: A Vera dormiu dez horas. Eu medi antes e depois. Ela não cresceu nada.
    Ele: Gente grande não cresce.
    Dita: Eu sei. Mas ela acordou mais comprida. Acho que antes ela andava dobrada.
    > Você desfez a mala?
      Dita: Desfiz. Só deixei os jornais dentro, porque eu ainda não tenho prateleira.
    > O que você vai aprender com ela?
      Dita: A segurar a bacia. Ela disse que eu preciso de mais quatro centímetros. Eu disse que chego lá em março.
    Dita: De manhã eu abro a janela, e ela diz "inteiro?" para o meu pai. Ela nunca dizia. Ficava com vergonha dele.`),
  // ------------------------------------------------------------------------------------------------------------------------------- Horácio
  tale('horacio:vez', 'horacio', before('toco'), `
    Horácio: Um momento, por favor. Estou no refrão.
    ...
    Horácio: Pronto. Horácio Lemos, professor de dança por quarenta anos. Inteiro?
    Ele: Por que o senhor estava cantando?
    Horácio: Para o Anselmo. Ele fica nervoso quando tira a casca. Com música, a mão dele treme menos.
    ? Quanto ele tirou hoje?
      Horácio: Um palmo, da perna direita. Deu dois potes. Ela sempre foi a minha melhor perna.
    ? Que círculo é esse no chão?
      Horácio: É a minha sala de aula. No verão, ela ia até a sopa. A cada mês eu desenho uma menor.
    > O senhor ainda dança?
      Horácio: Com o pé esquerdo. O direito já não pergunta a minha opinião.
    > Eu não vou atrapalhar.
      Horácio: Não atrapalha. Plateia ajuda muito.
    Horácio: Se me der licença, eu tenho uma valsa para terminar enquanto ainda tenho joelho.`),
  tale('horacio:par', 'horacio', both(knows('dita:pano'), before('toco')), `
    Horácio: Chegou em boa hora. A minha aluna está em cima do meu pé.
    Dita: Do esquerdo. É o que ainda sabe dançar.
    Horácio: Um, dois, três. Um, dois, três. Queixo para cima, senhorita.
    Dita: Por que não tem quatro?
    Horácio: Porque quatro é marcha. E marcha é para quem tem pressa.
    ? Faz tempo que ela tem aula?
      Dita: Desde que o círculo dele ia até a sopa.
    ? O senhor aguenta o peso dela?
      Horácio: Pesa menos do que a minha primeira aluna. E pisa muito melhor.
    > Posso tentar?
      Horácio: Com essas botas? O senhor me custaria dois potes.
    > Eu fico só olhando.
      Dita: Então conta alto. A gente erra quando ninguém está vendo.
    ...
    Dita: O senhor ficou branco.
    Horácio: É elegância.
    Dita: Amanhã eu venho antes da sua vez.
    Horácio: Venha. Antes da minha vez eu danço muito melhor.`),
  tale('horacio:troca', 'horacio', both(knows('ines:noite'), before('toco')), `
    Horácio: Não repare. Hoje a aula é parada.
    Ele: O Anselmo me mostrou o caderno. O seu nome está em quase toda página.
    ...
    Horácio: Eu troco de vez com os outros. Um tosse, outro tem medo da faca, outra tem neto. Eu só tenho perna.
    Ele: Quem vende mais cria raiz mais depressa.
    Horácio: Eu sei. Todo mundo sabe. A gente só não diz, porque amanhã tem que ter sopa.
    > Então para.
      Horácio: E quem vai no meu lugar? Pode apontar. Eu espero.
      ...
      Horácio: Pois é. Eu também nunca consegui.
    > Eles sabem que o senhor faz isso por eles?
      Horácio: Sabem. É por isso que me deixam cantar tão mal.
    Horácio: Em todo baile sobra alguém no banco. O meu serviço sempre foi tirar essa pessoa para dançar.`),
  tale('horacio:danca', 'horacio', closed('toco'), `
    Horácio: Olhe! Os dois pés! Um, dois, três, e vira!
    ...
    Horácio: Pisei no Anselmo. Ele agradeceu.
    Ele: E o círculo?
    Horácio: Agora é só onde a turma começa. Depois, cada um vai para onde quiser.
    > O senhor vai voltar a dar aula?
      Horácio: Começo amanhã, aqui mesmo. Todo mundo desaprendeu a andar. É turma de iniciante.
    > O senhor dança bem.
      Horácio: Danço mal. Falta um palmo de perna. Mas danço muito.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Inês
  tale('ines:vista', 'ines', before('toco'), `
    Inês: Inteiro? Desculpa não levantar. Faz um ano que eu não levanto.
    Ele: Hoje, sim.
    Inês: Eu sou a Inês. Eu fazia o vidro dos lampiões de Montferraz. Daqui de cima, de noite, dá para ver todos.
    Inês: Só não fala muito alto. Tem um passarinho fazendo ninho em mim. O galho dele eu não vendo.
    ? O que aconteceu com os seus pés?
      Inês: Criaram raiz. Eu subi para ver a vista e, quando quis descer, eles não quiseram.
    ? Por que esse braço não tem folha?
      Inês: Porque é dele que eu vendo. Uma parte vira bálsamo, e o bálsamo vira farinha.
      Inês: O outro braço eu guardo para o inverno.
    > A vista é bonita mesmo.
      Inês: É. E ninguém nunca me pediu para vender.
    > Eu passo aqui de novo.
      Inês: Eu vou estar aqui. Pode confiar.`),
  tale('ines:fita', 'ines', open('fita'), `
    Ele: O Quim mandou uma coisa para você.
    ...
    Inês: É azul.
    Ele: Igual à do poste. E ele continua acendendo os trinta.
    Inês: Eu sei. Eu conto todos, toda noite. No catorze ele sempre demora.
    Inês: Amarra em mim? Os meus dedos não fecham mais.
    ...
    Inês: Com laço. Isso. Ficou torto. Está ótimo.
    Ele: Ele usa o bálsamo daqui. Passa no dedo, quando se queima.
    ...
    Inês: O Quim? E funciona?
    Ele: Ele disse que fecha em uma noite.
    Inês: Embaixo de cada pote a gente risca o nome de quem deu a folha. Acho que lá ninguém nunca virou um.
    > Eu vou pedir para ele virar.
      Inês: Pede com jeito. Ele chora fácil.
    > Quer mesmo que ele saiba?
      Inês: Quero. Faz dois anos que ele me passa no dedo e não me dá boa noite.
    Inês: E diz que o vidro do nove está sujo. Agora vai, que está quase na hora de ele começar.`),
  tale('ines:noite', 'ines', both(closed('fita'), before('toco')), `
    Inês: Você voltou! Que bom. A noite é a parte mais comprida.
    Ele: Você está com mais folha do que da outra vez.
    Inês: É que eu vendi na terça. Quando a gente tira, volta em dobro. A raiz já chegou no joelho.
    Ele: E mesmo assim vocês tiram?
    Inês: Um pote meu dá farinha para uma semana e me custa um dedo. Eu faço essa conta todo mês.
    > O Quim já sabe.
      Inês: Eu vi. Ontem ele ficou parado no catorze até apagar o fósforo. Depois acendeu outro.
    > Por que você não pede ajuda para a cidade?
      Inês: A Vera pediu, em sete cartas. O barco veio buscar os potes do mesmo jeito.
    Inês: Olha. Ele acendeu o primeiro. Fica aqui e conta comigo?
    ...
    Ele: Catorze.
    Inês: Espera. Ele demora neste.`),
  tale('ines:dedo', 'ines', closed('toco'), `
    Inês: Vem ver! Eu mexi este dedo! Faz um ano que este dedo não mexe!
    Ele: E a raiz?
    Inês: Está soltando. A Vera disse que leva uns meses. Primeiro a mão, depois o joelho.
    ...
    Inês: Ontem caiu uma folha minha no chão. Eu esperei alguém vir buscar, e ninguém veio.
    > O que você vai fazer primeiro?
      Inês: Limpar o vidro do nove. O Quim passou um pano, e piorou.
    > E o passarinho?
      Inês: Eu espero ele terminar com o ninho. Ele chegou antes.`),
  tale('ines:vidro', 'ines', closed('toco'), `
    Inês: Para. Não sai daí. Essa lanterna está suja.
    Lua: Tem uma marca de dedo no meu vidro desde terça-feira. | There's been a thumbprint on my glass since Tuesday.
    Inês: Desde terça? Me dá ela aqui. Eu tenho três dedos novos, e eles estão sem serviço.
    ...
    Inês: Vidro bom. Soprado de uma vez só, sem emenda. Quem fez isto não errou nenhuma vez.
    Lua: Você ouviu? Entendia do serviço. | [pleased] Did you hear that? They knew their trade.
    ? Por que tem uma bolha aqui embaixo?
      Inês: É do sopro. A pessoa ficou sem ar bem no fim. Todo vidro guarda o fôlego de alguém.
    > A marca de dedo era minha.
      Lua: Eu sei de quem é. | [icy] I know whose it is.
    > Ficou nova.
      Inês: Nova, não. Limpa. Nova ela nunca mais vai ser, e ainda bem.
    Inês: Traz de volta na terça. Eu separo um pano só para ela.`),
  tale('ines:quim', 'ines', closed('portao'), `
    Inês: O Quim veio.
    ...
    Inês: Veio a pé, com a vara na mão e uma caixa de potes vazios. Ele guardava todos, porque achava o vidro bonito.
    Inês: Quatro tinham o meu nome. Ele trouxe para me devolver.
    ...
    Inês: Depois ele acendeu um lampião do meu lado. Disse que agora são trinta e um.
    > E o que você disse para ele?
      Inês: Que o vidro estava torto. Não é meu, dá para ver.
    > Ele vai te levar para casa?
      Inês: Quando o pé soltar. A gente vai devagar. São trinta postes no caminho, e ele vai querer parar no catorze.`),
  // ------------------------------------------------------------- o que eles ensinam: cada pote feito de planta é um que ninguém precisa dar
  ...asked('balsamo', 'vera', `
    Vera: Espera. O que é isso no seu cinto?
    Ele: Seiva de bétula. A Firmina vende, no Refúgio. É para fechar corte.
    Vera: Bétula. Uma árvore que sempre foi árvore.
    ...
    Vera: Dá para fazer bálsamo com isso. Mais casca de salgueiro, que tira a dor, e sálvia, que não deixa inflamar.
    ? Por que vocês nunca fizeram?
      Vera: Aqui, quem ainda anda não fecha a mão, e quem fecha a mão não anda. Sobro eu, e eu não posso sair.
    ? Onde tem sálvia?
      Vera: No Bosque. A folha é meio prateada, de veludo. Todo mundo pisa em cima.
    > Vai funcionar igual?
      Vera: Não. Vai fechar em três noites, em vez de uma. Mas eu vou dormir nas três.
    > Eu trago. De quanto você precisa?
      Vera: Do que couber nesta panela.
    Vera: Galho de bétula e de salgueiro, o rio traz. Falta a sálvia. Me traz dez. Cada pote que sair é um que ninguém precisa dar.`, `
    Ele: Dez sálvias.
    Vera: Segura a bacia. Desta vez eu vou te ensinar.
    ...
    Vera: Primeiro a casca, em água fria. Depois a bétula, sem deixar ferver. A sálvia só no fim, amassada na mão.
    Ele: E o nome, no fundo do pote?
    ...
    Vera: Deixa em branco.
    > Quantos potes deu?
      Vera: Quatro. São quatro noites em que o Anselmo não abre o caderno.
    > Eu posso fazer isso em casa?
      Vera: Deve. Se um dia eu faltar aqui, alguém precisa saber.
    Vera: Leva os seus. E usa. Remédio guardado não cura ninguém.`),
  ...asked('licenca', 'anselmo', `
    Anselmo: Deixa eu ver a sua mão. Calo de foice. Então você corta fundo demais.
    Ele: O trigo nunca reclamou.
    Anselmo: Árvore também não reclama. Só não dá mais nada naquele ano.
    Anselmo: Eu fui lenhador, e há trinta anos eu tiro casca sem matar. Quando é gente, a gente aprende a não errar.
    ? Como se faz?
      Anselmo: Corte raso, do lado do sol, e nunca em volta do tronco inteiro. Depois, barro em cima.
    ? Com quem você aprendeu?
      Anselmo: Com a dona Aurora, quando ela ainda falava. Ela dizia: "mais raso, Anselmo".
    > Quero aprender.
      Anselmo: Então começa por um galho fino. Ele perdoa mais.
    > Uma árvore a menos não faz falta.
      Anselmo: Aqui a gente não fala assim.
    Anselmo: Tem salgueiro na Vila da Chuva. Me traz dez varas, sem matar nenhum. E pede licença antes. A mão fica mais leve.`, `
    Ele: Dez varas. Os salgueiros estão todos vivos.
    Anselmo: Deixa eu ver. Esta está boa. Esta também. Nesta aqui você tremeu.
    Ele: Foi a primeira.
    Anselmo: A minha primeira foi muito pior.
    ...
    Anselmo: Com isto, o seu Horácio não precisa cantar esta semana. Ele vai dizer que ficou ofendido.
    > Você pede licença para ele também?
      Anselmo: Toda vez. Ele sempre responde "à vontade", como se eu fosse visita.
    > Eu pedi licença para o salgueiro.
      Anselmo: E ele respondeu? Não? Então cortou certo.
    Anselmo: Agora a sua mão sabe. O resto é repetir.`),
  ...asked('canteiro', 'dita', `
    Dita: A Vera disse que planta também serve! Então eu vou plantar.
    Dita: Se crescer bastante, ninguém mais precisa vender folha. Eu fiz a conta. Só não fiz direito.
    Ele: E o que falta?
    Dita: Hortelã. A Vera falou que hortelã não morre nem se a gente quiser. Me traz oito?
    ? Onde tem?
      Dita: Na Vila da Chuva, embaixo da goteira. Foi o meu pai que me contou, quando ele contava.
    ? Você sabe plantar?
      Dita: Eu sei medir. Ponho um pauzinho do lado e risco todo dia. Quem não cresce vai para o sol.
    > Vai demorar para crescer.
      Dita: Tudo bem. Eu tenho nove anos.
    > Por que oito?
      Dita: Uma para cada casa, e as outras para o meu pai. Ele não dá semente. Eu já procurei.`, `
    Ele: Oito pés de hortelã.
    Dita: Tem de vários tamanhos! Então cada um precisa do seu risco.
    ...
    Dita: É assim: quem cresce igual fica junto. Aí nenhum faz sombra no outro.
    Dita: Os mais lentos eu pus do lado do meu pai. Ele tem paciência.
    > Quando crescer, eu volto para ver.
      Dita: Volta mesmo. Quem tem pé sempre diz isso.
    > Posso plantar assim na minha casa?
      Dita: Pode! Aí a gente vê quem ganha.
    Dita: Risca todo dia, está bem? Se você não riscar, eles acham que ninguém está olhando.`),
  // ------------------------------------------------------- o registro dos falecidos: o caderno sabia quanto cada um deu, e não quem cada um era
  ...asked('registro', 'anselmo', `
    Anselmo: Eu abri o caderno de novo. Não faz essa cara. É para outra coisa.
    Anselmo: São onze que não voltam. Fui procurar o que a gente tem deles, e só tem número. Tantas folhas, tantos potes.
    Vera: As contas estão certas. É isso que me dá vergonha.
    Anselmo: Quero fazer um registro direito. Uma página para cada um, dizendo quem a pessoa era antes de dar folha.
    ? Quem está escrevendo?
      Anselmo: Quem conheceu. A Dita já fez a do pai. São quatro páginas, e três são sobre um cachorro.
    > Eu ajudo.
      Anselmo: Que bom. Quem ainda não anda direito não chega na cidade.
    > Você não pode deixar isso para lá?
      Anselmo: Eu deixei uma coisa para lá, uma vez. Demorou trinta anos.
    Anselmo: Dez já estão prontas. Falta a moça do rio, que é a última árvore antes da água.
    Anselmo: Ela chegou de noite, já sem voz, e em uma semana criou raiz. Ninguém daqui soube nada dela.
    Vera: O nome é o que sobrou na lista: Rosália Pinho. No bolso, ela só trazia este dedal. Leva.
    Ele: Alguém na cidade deve lembrar.
    Anselmo: Começa pela Zulmira. E não me traz número. Número a gente já tem.`, `
    Ele: Ela era costureira. Trabalhava encostada na janela, com a luz do poste, para poupar a dela.
    Vera: Devagar, que eu estou escrevendo.
    Ele: Fazia as fitas da Semana do Papel, e nunca contou para ninguém. E sabia a cor do casaco do Quim.
    ...
    Vera: "Rosália Pinho, costureira." Olha só. Encheu a página.
    Anselmo: São onze. Pode escolher uma, que eu leio.
    ? A da dona Aurora.
      Anselmo: "Aurora Leme, padeira. Ria de boca cheia." E embaixo tem um recado dela: mais raso, Anselmo.
    ? A do seu Olavo e da dona Nair.
      Vera: Os dois quiseram a mesma página. Começa com uma briga por causa de sal, e não diz quem tinha razão.
    ? A do pai da Dita.
      Dita: "Jonas Vieira, um metro e setenta e oito." E ele lia notícia de bicho com voz de bicho. Isso eu pus duas vezes.
    > Ainda falta uma.
      Anselmo: Não falta. Eu contei. São onze.
      Vera: Falta a de quem segurava a faca.
    Vera: O seu nome nunca esteve nesse caderno, Anselmo.
    Anselmo: Eu não morri, doutora.
    Vera: Então escreve agora, enquanto você ainda pode corrigir.
    ...
    Anselmo: "Anselmo Rocha, lenhador. A primeira machadada foi minha." Pus na primeira página, para ninguém precisar procurar.
    Anselmo: Toma. É do pote de planta. É o primeiro dinheiro daqui que não tem nome embaixo.`),
  tale('zulmira:registro', 'zulmira', open('registro'), `
    Ele: Rosália Pinho. O que você tem sobre ela?
    Zulmira: O nome, na lista dos vinte e seis. Depois que publiquei, fui procurar o resto.
    Zulmira: Trinta anos de jornal, e ela não saiu nenhuma vez. Nem em aniversário, nem em reclamação.
    ...
    Zulmira: Eu só escrevo sobre quem faz barulho.
    Ele: Ela trazia este dedal no bolso.
    Zulmira: Costureira. Espera. As fitas da Semana do Papel!
    Zulmira: Todo ano aparecia uma caixa na praça, com as fitas cortadas e sem bilhete. Faz dois anos que ela não vem.
    ? Ninguém quis saber de quem era a caixa?
      Zulmira: Eu quis. Fiz uma nota, "Quem faz as fitas?". Ninguém respondeu, e no outro dia eu já tinha outra notícia.
    > Quem pode ter conhecido ela?
      Zulmira: Quem anda na rua na hora em que as costureiras trabalham. Fala com o Quim.
    > Você vai publicar isso?
      Zulmira: Vou. Mas desta vez alguém que conheceu ela lê antes.
    Zulmira: Eu deixei um espaço na página de amanhã. Ele fica em branco até você voltar.`),
  tale('quim:janela', 'quim', both(open('registro'), knows('zulmira:registro')), `
    Ele: Você conheceu a Rosália Pinho?
    Quim: Rosália. Não. Quem é?
    Ele: Uma costureira. Este dedal era dela.
    ...
    Quim: Ah. É a janela do vinte e dois.
    Quim: Eu não sei o nome de quase ninguém. Eu sei a janela. Aquela ficava acesa até tarde.
    Quim: Ela costurava encostada no vidro, para usar a luz do meu poste e poupar a dela. Então eu limpava aquele duas vezes.
    ? Vocês conversavam?
      Quim: Nunca. Eu levantava a vara, e ela levantava a agulha. Foi assim por onze anos.
    ? Como ela era?
      Quim: Cantava de boca fechada e cortava a linha no dente. Quando ela ria sozinha, eu ficava curioso o resto da rua.
    > As fitas dos postes eram dela.
      ...
      Quim: Eu amarrei o serviço dela na cidade inteira, e nunca disse obrigado.
    > Ela foi para o Amparo.
      Quim: Uma noite a janela não acendeu. Eu pensei: comprou um lampião melhor. Fiquei até contente.
    Quim: Uma vez o meu casaco rasgou na manga. No dia seguinte tinha uma agulha espetada no poste, já com a linha.
    Quim: Era da cor certa. Põe isso na página dela: ela sabia a cor do meu casaco.`),
  // ------------------------------------------------------------------------------------------------------- na cidade: quem ganhava com os potes
  tale('zulmira:jornais', 'zulmira', open('leitura'), `
    Ele: Eu preciso de jornal. Velho ou novo, tanto faz. É para uma menina do Amparo.
    Zulmira: Eu tenho uma leitora no Amparo?
    Ele: Ela lê para o pai dela. O pai já virou árvore.
    ...
    Zulmira: Como ela se chama?
    Ele: Dita.
    Zulmira: O pai é o Jonas. Comprava jornal de mim todo dia, e deixava a menina pagar.
    Ele: O bálsamo do seu anúncio é feito dele.
    ...
    Zulmira: Esse anúncio paga o papel do jornal. Sai toda semana, há anos, e eu nunca perguntei o que tinha no pote.
    > Por que não perguntou?
      Zulmira: Eu pergunto tudo para todo mundo. Se não perguntei disso, é porque eu já desconfiava.
    > Agora você sabe.
      Zulmira: Agora eu sei. E amanhã tem que sair jornal do mesmo jeito.
    Zulmira: Espera. Deixa eu pegar a tesoura.
    ...
    Zulmira: Pronto. Leva estes. É o ano inteiro. No de março tem um cachorro que aprendeu a pescar.`),
  tale('caetano:cartas', 'caetano', open('portao'), `
    Ele: Isto é da doutora Vera. São sete cartas.
    Caetano: Eu sei quantas são. Eu li todas.
    ...
    Ele: E não respondeu nenhuma.
    Caetano: A primeira dizia que a doença não pega. Eu já tinha mandado dezenove pessoas embora.
    Caetano: A segunda dizia do que é feito o bálsamo. Naquela semana, a mão da minha tia tinha aberto em ferida.
    Caetano: Com o bálsamo, fecha até de manhã. Sem ele, ela não encosta na caldeira, e os postes se apagam.
    ? A sua tia sabe o que tem no pote?
      Caetano: Não. Se soubesse, não deixava ninguém passar. Por isso eu não contei.
    > Uma dessas pessoas tem nove anos.
      Caetano: Benedita Vieira. Eu assinei de noite, com a luz baixa. Achei que assim eu esqueceria a letra.
    > Quantas foram, no total?
      Caetano: Vinte e seis. Aurora Leme. Olavo e Nair Couto. Jonas Vieira. Eu sei todas de cor.
    Ele: A árvore morreu. Ninguém mais vai virar nada, e o bálsamo acabou.
    Caetano: Eu sei. Ontem os potes viraram água. Passei a noite trocando o pano da mão dela.
    Ele: Este é de planta. Não tem ninguém dentro. Demora três noites.
    ...
    Caetano: Três noites. Era só isso que faltava aguentar.
    Caetano: Diga à doutora que a resposta é sim. Para as sete. E eu não vou mandar papel. Desta vez eu vou até lá.`),
  tale('zulmira:nomes', 'zulmira', closed('portao'), `
    Zulmira: Viu o jornal de hoje? A manchete tem três palavras: "Vire o pote".
    Ele: E viraram?
    Zulmira: A cidade inteira. De tarde tinha gente na janela, lendo nome em voz alta para o vizinho.
    Zulmira: Embaixo eu publiquei os vinte e seis. Do lado, quem ganhou dinheiro com isso. O primeiro nome é o meu.
    > Como a cidade ficou?
      Zulmira: Muito calada. Aí o Quim desamarrou uma fita, e foi todo mundo ajudar.
    > Você demorou.
      Zulmira: Demorei. Também está escrito lá.
    Zulmira: As fitas de quem não volta, ele deixou. Agora todo mundo sabe de quem é cada uma.`),
];

type Chat = readonly { readonly when?: When; readonly beats: ReturnType<typeof script> }[];
const chat = (text: string, when?: When): Chat[number] => ({ ...(when && { when }), beats: script(text) });
export const AMPARO_CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = {
  anselmo: [
    chat(`Anselmo: Inteiro?\nEle: Hoje, sim.`),
    chat(`
      Anselmo: Hoje não veio barco. Ninguém novo, e nenhuma farinha.
      Anselmo: Quando vem gente, eu levo uma cadeira e uma sopa. A pessoa come primeiro, e pergunta depois.`, before('toco')),
    chat(`
      Anselmo: Não conta para a Dita, mas aquele pano sobe um dedo toda noite.
      Anselmo: Já estou ficando sem poste.`, before('toco')),
    chat(`
      Anselmo: Aqueles dois encostados são o seu Olavo e a dona Nair. Chegaram brigados.
      Anselmo: Ela disse que ia ficar bem longe dele. Mediu, mediu, e parou ali.`),
    chat(`
      Anselmo: O Jonas vendia a parte dele e a da Dita, para ninguém pedir nada para ela.
      Anselmo: Em um ano, já estava de pé ali.`, before('toco')),
    chat(`
      Anselmo: A doutora diz que eu mexo a panela ao contrário.
      Anselmo: Eu mexo para o lado que ela não está olhando.`, both(closed('balsamo'), before('toco'))),
    chat(`
      Anselmo: Esta bota é a da dona Aurora. Trinta e quatro. Ela arrastava o pé esquerdo.
      Lua: Eu contava os passos de cada um. Eu conhecia todo mundo pelo barulho do sapato. | I used to count their footsteps. I knew everyone by the sound of their shoes.
      Anselmo: Então a senhora sabe para que serve uma bota no galho.`, told),
    chat(`Anselmo: Hoje eu andei até o rio e voltei, só porque dava.`, closed('toco')),
    chat(`
      Anselmo: O Caetano veio de novo. Perguntou o que podia fazer.
      Anselmo: Eu disse que a lenha daqui é gente, e que o fogão gasta turfa. Ele foi buscar turfa.`, closed('portao')),
    chat(`
      Anselmo: De noite eu leio uma página em voz alta, na frente da árvore certa.
      Anselmo: A do seu Olavo eu leio baixo, para a dona Nair não corrigir.`, closed('registro')),
  ],
  vera: [
    chat(`Vera: Se você só veio conversar, conversa segurando isto.`),
    chat(`
      Vera: A sopa é rala porque o saco de farinha diminuiu. O tamanho do pote, não.
      Vera: Eu reclamei com o barqueiro. Ele disse que só rema.`, before('toco')),
    chat(`
      Vera: Se a lanterna também veio reclamar de dor, entra na fila.
      Lua: Você tem um pano limpo? | Have you got a clean cloth?
      Vera: Tenho doze. Estão todos em cima de alguém.
      Lua: Está bem. Eu espero. É o que eu faço de melhor. | [gently] All right. I'll wait. It's what I'm best at.`, before('toco')),
    chat(`
      Vera: O Anselmo mexe a panela ao contrário, e acha que eu não vejo.
      Vera: O bálsamo sai igual. Não conta para ele.`, both(closed('balsamo'), before('toco'))),
    chat(`Vera: Ontem eu dormi seis horas. Acordei assustada, achando que tinha acontecido alguma coisa.`, closed('toco')),
    chat(`Vera: Pote de planta dá mais trabalho. Ainda bem que sobrou gente para ajudar.`, closed('portao')),
    chat(`
      Vera: Um aprendiz me perguntou qual é a parte mais difícil.
      Vera: Eu disse que é o nome. Se você não pergunta o nome, o resto fica fácil demais.`, knows('vera:cadeira')),
  ],
  dita: [
    chat(`
      Dita: De manhã o meu pai faz sombra do outro lado, e não pega em mim. De tarde ele acerta.
      Dita: Eu mudo a cadeira. É mais fácil do que mudar ele.`),
    chat(`Dita: Um metro e trinta e três! Risca aí, risca aí!`, before('toco')),
    chat(`
      Dita: O seu Horácio desafina muito quando é a vez dele.
      Dita: Eu canto junto, para ele não ficar sozinho.`, before('toco')),
    chat(`
      Dita: A lanterna também cresce?
      Lua: Não. | [flatly] No.
      Dita: Eu vou riscar assim mesmo. Às vezes a gente cresce e ninguém avisa.`),
    chat(`
      Dita: O meu pé já passa do pé do seu Horácio, dos dois lados.
      Dita: Ele diz que não sente. Ele fala isso de tudo.`, both(knows('horacio:par'), before('toco'))),
    chat(`Dita: Estou lendo o de junho. Tem uma galinha que mora no coreto.`, closed('leitura')),
    chat(`
      Dita: Agora, no fundo do pote, eu risco "bétula".
      Dita: Tem acento. Eu gosto de acento.`, closed('portao')),
    chat(`
      Dita: Eu fiz uma página para mim também, no registro. Está em branco.
      Dita: O Anselmo disse que é para demorar.`, closed('registro')),
  ],
  horacio: [
    chat(`Horácio: Este passo se chama meia-volta. É tudo o que cabe no círculo.`, before('toco')),
    chat(`
      Horácio: O truque é começar a cantar antes da faca.
      Horácio: Quando ela chega, a gente já está no meio da música, e seria falta de educação parar.`, before('toco')),
    chat(`
      Horácio: Repare. Hoje o meu pé quase chegou ao risco.
      Horácio: E o risco, curiosamente, também se mexeu.`, both(knows('dita:giz'), before('toco'))),
    chat(`Horácio: Um, dois, três, e vira. O Anselmo leva jeito. Não conte a ele.`, closed('toco')),
    chat(`
      Horácio: A doutora dançou ontem. Meia música, com a colher na mão.
      Horácio: Quando percebeu que a gente estava olhando, disse que era cãibra.`, closed('portao')),
    chat(`
      Horácio: Na minha página eu quero que ponham: "sobrava sempre alguém no banco, e ele via".
      Horácio: Mas sem pressa. Eu tenho turma até novembro.`, closed('registro')),
  ],
  ines: [
    chat(`Inês: O passarinho trouxe um pedaço de serpentina para o ninho. Deve ser a Semana do Papel.`, before('toco')),
    chat(`
      Inês: Quando venta do leste, dá para sentir o cheiro do vapor.
      Inês: Eu reclamava tanto daquele cheiro.`, before('toco')),
    chat(`
      Inês: A Dita me disse que a sua lanterna fala.
      Lua: Quantas luzes dá para ver daqui, de noite? | How many lights can you see from here, at night?
      Inês: Trinta. Eu sei de cor, mas conto assim mesmo.
      Lua: No lugar de onde eu vim eram mais de mil. | [softly] Where I come from, there were more than a thousand.
      Inês: Mil? E quem é que limpava o vidro disso tudo?`, both((j) => j.gifts.length > 1, before('toco'))),
    chat(`Inês: Dois dedos! E o de ontem não conta, porque foi cãibra.`, closed('toco')),
    chat(`Inês: O Quim vem toda noite, depois do trigésimo. Ele traz bolinho, e a gente reclama do vidro.`, closed('portao')),
    chat(`
      Inês: O Quim me contou da janela do vinte e dois. Dois anos aqui, e eu nunca soube que a vizinha de baixo era ela.
      Inês: Agora de manhã eu grito bom dia para o rio.`, closed('registro')),
  ],
};
