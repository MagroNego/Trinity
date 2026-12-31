/**
 * As conversas de Montferraz. É uma história à parte, que não depende da torre nem ela dele: aqui a família ainda está viva, e o problema não é uma força
 * presa, é uma pessoa cansada. O enredo inteiro, com o que cada um esconde, está em `docs/historia.md`. Aqui fica o primeiro ato: ele chega, conhece quatro
 * pessoas e descobre que alguma coisa não vai bem.
 */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import { type Scene, script } from '../talk';

const closed = (...pages: string[]) => (j: Journey): boolean => pages.every((p) => j.diary.done.includes(p)), open = (page: string) => (j: Journey): boolean => j.diary.open.includes(page), knows = (scene: string) => (j: Journey): boolean => j.heard.includes(`cena:${scene}`);
const both = (...all: ((j: Journey) => boolean)[]) => (j: Journey): boolean => all.every((w) => w(j)), before = (page: string) => (j: Journey): boolean => !closed(page)(j);
const tale = (id: string, who: NeighborId, when: ((j: Journey) => boolean) | null, text: string): Scene => ({ id, who, ...(when && { when }), beats: script(text) });
const asked = (page: string, who: NeighborId, ask: string, give: string): Scene[] => [{ id: `${page}:pede`, who, opens: page, beats: script(ask) }, { id: `${page}:recebe`, who, closes: page, beats: script(give) }];

export const CITY_SCENES: readonly Scene[] = [
  // ------------------------------------------------------------------------------------------------------------------------------- Zulmira
  tale('zulmira', 'zulmira', null, `
    Zulmira: Jornal! Olha o jornal de hoje! Vai levar... Espera. Eu não conheço você.
    Ele: Eu acabei de chegar. Vim pela estrada do oeste.
    Zulmira: Ninguém chega por aquela estrada há trinta anos. Tem um cerco lá fora.
    Ele: Eu passei por ele.
    Zulmira: Passou? Isso é primeira página!
    Zulmira: Eu sou a Zulmira. Escrevo o jornal, imprimo o jornal e vendo o jornal.
    ? Que lugar é este?
      Zulmira: Montferraz. Aqui tudo funciona com água fervendo: as máquinas, os fogões, o relógio da torre.
      Zulmira: Quem ferve a água é a dona Ofélia Ferraz, com a mão. É a força da família dela.
      Ele: Então essa família ainda está viva.
      Zulmira: Vivíssima. Por isso a cidade está de pé.
    ? Que cerco é esse?
      Zulmira: A gente chama de obscuros. Parecem sombra, mas não são sombra de ninguém.
      Zulmira: Uma noite, há trinta anos, os postes da estrada se apagaram, um por um. De manhã eles estavam em volta da cidade.
      Zulmira: Quem tenta sair não volta. Ou volta doente. A gente se acostumou.
    > Eu não quero sair no jornal.
      Zulmira: Tarde demais. Já tenho até o título: "Homem com foice não quer sair no jornal".
      Zulmira: Vai vender muito.
    Zulmira: Fala com o Quim, que acende os lampiões, e com a Dalva, que conserta as máquinas. Eles vão querer te conhecer.`),
  // A festa que ele está vendo, e a saudação que todo mundo usa sem pensar no que diz.
  tale('zulmira:papel', 'zulmira', knows('zulmira'), `
    Ele: Por que está chovendo papel?
    Zulmira: É a Semana do Papel! A maior festa daqui.
    Zulmira: No primeiro ano do cerco, ninguém saía de casa, de tanto medo. A rua ficou vazia uma semana inteira.
    Ele: E o que vocês fizeram?
    Zulmira: Eu subi na torre do relógio e joguei pela janela todo o papel que havia no jornal.
    Zulmira: As crianças saíram para ver. Os pais saíram para buscar as crianças. E ninguém mais voltou para dentro.
    ? De onde vem o papel de agora?
      Zulmira: Do meu jornal. Notícia velha vira confete. É o melhor uso que ela já teve.
      Ele: Ele cai tão devagar.
      Zulmira: É o vapor dos canos, que segura o papel no ar. Tem confete de ontem que ainda não chegou no chão.
    ? O que são essas fitas nos postes?
      Zulmira: Cada uma é por alguém que está do lado de fora. A amarela da ponte é minha, pela Mirela.
      Ele: São muitas fitas.
      ...
      Zulmira: São. Nem todas são por causa do cerco.
    > Foi uma boa ideia.
      Zulmira: Foi a melhor primeira página que eu já fiz. E não tinha nada escrito.
    Zulmira: Só não varre a sua porta antes de domingo. Dá azar.`),
  // A irmã de Mirela: as duas ficaram uma de cada lado do cerco.
  tale('zulmira:carta', 'zulmira', open('carta'), `
    Ele: Eu trouxe uma carta para você. É da Mirela, do Refúgio.
    ...
    Zulmira: A Mirela está viva?
    Ele: Está. Vende amuleto e reclama do preço de tudo.
    Zulmira: Então é ela mesmo.
    Zulmira: Nós somos irmãs. Ela saiu para uma feira, e naquela semana o cerco fechou.
    > Quer mandar um recado?
      Zulmira: Diz que eu casei, que fiquei viúva e que o jornal vai bem. Nessa ordem.
    > Você podia ir até lá. A estrada está mais livre.
      Zulmira: Um dia eu vou. Hoje eu vou ler esta carta umas dez vezes.
    Zulmira: Obrigada. De verdade.`),
  // ---------------------------------------------------------------------------------------------------------------------------------- Quim
  tale('quim', 'quim', null, `
    Quim: Água quente. Dá licença, que eu preciso acender este aqui.
    ...
    Quim: Pronto. Agora só faltam trinta.
    Ele: Você acende todos sozinho?
    Quim: Todos. Toda noite, há quarenta anos. Eu sou o Quim.
    Quim: Que lanterna bonita. Posso olhar de perto?
    Quim: Engraçado. Este encaixe de baixo é de poste.
    Lua: Não é, não. | [too quickly] No, it isn't.
    Quim: Ela fala!
    ? Você já viu uma igual?
      Quim: Igual, não. O vidro é muito mais velho que os meus. Mas quem fez entendia do serviço.
      Lua: Você ouviu? Entendia do serviço. | [pleased] Did you hear that? They knew their trade.
    ? Por que acender, se ninguém chega de fora?
      Quim: Porque os obscuros não entram onde tem luz. São quatrocentos e doze postes. Enquanto arderem, a cidade é nossa.
      Ele: E se um deles apagar?
      Quim: Eu acendo de novo. É por isso que eu durmo tarde.
    > Boa sorte com os trinta.
      Quim: Obrigado. Se passar por um apagado, me avisa.`),
  ...asked('lampioes', 'quim', `
    Quim: A estrada do oeste tem nove lampiões. Faz trinta anos que eu não consigo acender nenhum.
    Ele: Por causa do cerco?
    Quim: É. Os obscuros ficam ali do lado, na Estrada Apagada. Quando eu chego perto com o fogo, vêm todos em cima de mim.
    Quim: Você derruba quinze para mim? É logo ao norte da estrada. É só para dar tempo de eu ir e voltar.
    > Não é melhor deixar a estrada no escuro?
      Quim: E se alguém estiver vindo? Você veio.
    > Eu vou. Deixa o óleo pronto.
      Quim: Está pronto faz trinta anos.`, `
    Ele: Derrubei os quinze. Dá para passar.
    Quim: Eu vi. Fui lá e acendi os nove, um por um.
    Quim: Eu nem lembrava que aquela estrada fazia uma curva.
    > Ficou bonita.
      Quim: Ficou. Hoje eu volto para casa pelo caminho mais comprido.
    > E se eles voltarem?
      Quim: Aí eu já sei quem chamar.
    Quim: Toma. É o que eu guardei esse tempo todo para comprar óleo. Já não preciso.`),
  // Depois que ele sabe o que ela é, o acendedor também descobre.
  tale('quim:poste', 'quim', (j) => knows('lua:chama')(j) && closed('lampioes')(j), `
    Quim: Eu fiquei pensando na sua lanterna. O fogo dela é azul. Os postes daqui ardiam azul, antes do gás.
    Ele: Era a mesma chama. Vinha de um farol, no alto da torre. Ele se apagou há trinta anos.
    ...
    Quim: Na mesma noite dos postes.
    Ele: Na mesma noite.
    Quim: Eu achei a vida inteira que tinha sido descuido meu. Que eu tinha esquecido o óleo.
    Lua: Não foi você, Quim. | [gently] It wasn't you, Quim.
    ...
    Quim: Na ponte tem um poste vazio. Se um dia você quiser ficar, eu acendo toda noite.
    ...
    Lua: Obrigada, Quim. Ninguém nunca me ofereceu um poste. | [moved] Thank you, Quim. Nobody's ever offered me a post.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Dalva
  tale('dalva', 'dalva', null, `
    Dalva: Não encosta nesse cano. Está fervendo.
    Ele: Desculpa. Boa noite.
    Dalva: Boa noite. Eu sou a Dalva. Conserto as máquinas da cidade. Todas.
    ? Para que servem esses canos?
      Dalva: Levam o vapor. Ele sai da Casa das Caldeiras, aquele prédio com o relógio, e faz tudo funcionar.
      Dalva: Se o vapor para, para tudo. O hospital também.
    ? E quem ferve tanta água?
      Dalva: A dona Ofélia Ferraz. São oito caldeiras, e quatro vezes por dia ela encosta a mão em cada uma.
      Dalva: Ela tem setenta e um anos. Faz isso desde os dezenove, e nunca tirou um dia de folga.
      > Ela deve estar cansada.
        Dalva: Deve. Mas aqui ninguém fala disso.
      > E se ela ficar doente?
        ...
        Dalva: Você é a primeira pessoa que me pergunta isso em voz alta.
    ? E aquelas máquinas paradas, com vidro azul?
      Dalva: São as antigas. Não têm caldeira, nem lugar para pôr lenha. Pararam todas na mesma noite, há trinta anos.
      Dalva: Eu já abri três. Dentro só tem um vidro vazio, do tamanho da sua lanterna.
    > Eu não quero atrapalhar.
      Dalva: Não atrapalha. Eu conserto e falo ao mesmo tempo.
    Dalva: Passa aqui depois. Talvez eu precise de alguém que entre e saia da cidade.`),
  ...asked('caldeira', 'dalva', `
    Dalva: Preciso de ferro grosso. Aqui dentro acabou, e com o cerco não chega mais.
    Dalva: Placa de armadura serve. No Campo da Colheita, ao lado da mina, tem uns soldados enormes que vestem isso.
    Dalva: Traz cinco para mim, mesmo rachadas.
    Ele: É para consertar uma caldeira?
    Dalva: É para construir uma.
    Ele: Mas a cidade já tem oito.
    Dalva: Esta vai ser diferente. E não conta para o Caetano.
    > Quem é o Caetano?
      Dalva: O sobrinho da dona Ofélia. Fica na porta da casa, de cartola. É ele quem manda.
    > Eu não gosto de segredo.
      Dalva: Nem eu. Traz as placas, e eu te conto.`, `
    Ele: Aqui estão as cinco placas. Agora me conta.
    Dalva: Esta caldeira funciona com carvão. Não precisa da mão de ninguém.
    Ele: Então a dona Ofélia poderia parar.
    Dalva: Poderia dormir uma noite inteira. Há dois anos a água demora mais para ferver, e só eu e o Caetano sabemos.
    ...
    > Por que ele não conta para a cidade?
      Dalva: Tem medo. Sem vapor não tem gás, e sem gás os postes se apagam. Aí os obscuros entram.
    > E ela, o que acha?
      Dalva: Eu não sei. Ninguém perguntou para ela.
    Dalva: Ainda falta muito para ficar pronta. Quando ficar, eu te chamo.`),
  // ------------------------------------------------------------------------------------------------------------------------------- Caetano
  tale('caetano', 'caetano', null, `
    Caetano: Boa noite. Caetano Ferraz. Eu respondo por esta casa.
    Caetano: E sei quem o senhor é. Uma terra atrás da outra, o senhor leva as forças embora.
    Ele: Só de onde não sobrou ninguém da família.
    Caetano: Aqui sobrou. A dona Ofélia é minha tia, e está muito bem de saúde.
    Ele: Eu posso falar com ela?
    Caetano: Não pode. Ela está trabalhando.
    ? O que acontece com a força se ela morrer?
      Caetano: Passa na mesma hora para outra pessoa da família. Pode ser eu. Pode ser uma criança.
      Caetano: Mas a água leva um dia para ferver de novo. São quatrocentos e doze postes apagados, por um dia inteiro.
    > Eu não vim levar nada.
      Caetano: Espero que não. Aproveite a cidade, e faça uma boa viagem.
    > A sua tia sabe que o senhor responde por ela?
      ...
      Caetano: Boa noite.`),
  tale('caetano:desconfia', 'caetano', closed('caldeira'), `
    Caetano: A Dalva anda comprando carvão. O senhor sabe alguma coisa sobre isso?
    > Não sei de nada.
      Caetano: O senhor mente mal. Eu também mentia mal, no começo.
    > Pergunta para ela.
      Caetano: Eu perguntei. Ela disse que é para o fogão.
    Caetano: Eu não sou o vilão desta história. Eu só não posso errar.
    Caetano: Se eu errar, tem uma cidade inteira do lado errado do muro.`),
  // -------------------------------------------------------------------------------------------------------------- as missões à parte
  ...asked('nomes', 'zulmira', `
    Zulmira: Eu tenho um trabalho para você. Em trinta anos, duzentas e seis pessoas tentaram sair daqui.
    Ele: E quantas conseguiram?
    Zulmira: Eu não sei. Ninguém sabe. As famílias esperam uma notícia até hoje.
    Zulmira: Mas todo mundo sai com mala, e mala tem etiqueta com o nome. Os obscuros carregam o que pegam. Me traz quatro?
    > E se for de alguém que você conhece?
      ...
      Zulmira: Aí eu publico do mesmo jeito.
    > Por que só agora?
      Zulmira: Porque agora tem alguém que vai lá e volta.`, `
    Ele: Aqui estão as quatro etiquetas.
    Zulmira: Deixa eu ler. Américo Vidal. Bento Sá. E estes dois são irmãos: Prado e Prado.
    ...
    Zulmira: Eu fui à escola com o Bento. A mãe dele mora em cima da relojoaria.
    > Você quer que eu conte para ela?
      Zulmira: Não. Eu conto. Depois eu escrevo.
    > Sinto muito.
      Zulmira: Eu também. Mas agora ela já pode parar de pôr o prato dele na mesa.
    Zulmira: Sai amanhã, na primeira página. Só os nomes. A Isaura fez um anel com uma das etiquetas. Passa na loja dela.`),
  ...asked('mulas', 'dalva', `
    Dalva: Preciso te contar uma coisa, e não é bonita.
    Dalva: O meu pai fez doze mulas a vapor, para trazer carvão. No dia em que o cerco fechou, elas estavam do lado de fora.
    Dalva: Ninguém desligou. Elas bebem no rio e queimam o que acham pelo chão. Faz trinta anos que andam sozinhas.
    Ele: E os guardas de ferro?
    Dalva: Eram para proteger as mulas. Também continuam.
    Dalva: Ficam no Ferro-Velho, depois da usina. Para quinze delas para mim, do jeito que der.
    > Você não quer ir comigo?
      Dalva: Eu aprendi a montar na primeira. Não consigo bater nela.
    > O jeito que dá é batendo.
      Dalva: Eu sei. Bate por trás, que elas viram devagar. E sai da frente quando começarem a tremer.`, `
    Ele: Parei quinze. Quando param, elas apitam baixinho.
    Dalva: É a válvula. O meu pai fez assim, para a gente saber em casa que estava tudo bem.
    ...
    Dalva: Obrigada. Trinta anos é tempo demais de trabalho, até para uma mula de ferro.
    > Você está falando das mulas?
      Dalva: Estou. E de mais gente.
    > O seu pai fez um bom serviço.
      Dalva: Fez. Só esqueceu de ensinar elas a parar.
    Dalva: Com a peça de uma delas eu fiz um pistão para a sua foice. Dá uma olhada.`),
  ...asked('trabuco', 'caetano', `
    Caetano: Eu li o jornal. Li duas vezes. O Américo Vidal me ensinou a nadar.
    Caetano: O senhor viu as casas apagadas, ao norte da estrada? É o Bairro Velho. Era o bairro mais bonito daqui.
    Ele: As casas estão inteiras.
    Caetano: Estão. Os obscuros não quebram nada. Eles apagam. E agora estão apagando os postes do lado norte, um por noite.
    Caetano: Faltam onze para chegar ao muro. Eu não estou mandando. Estou pedindo. Derrube vinte e quatro deles.
    > O senhor, pedindo?
      Caetano: Não se acostume.
    > E se eu não conseguir?
      Caetano: Então daqui a onze noites eu vou ter que contar para a cidade. E eu não sei como se conta uma coisa dessas.`, `
    Ele: Foram vinte e quatro.
    Caetano: Eu sei. Ontem nenhum poste se apagou.
    Caetano: Obrigado.
    ...
    Caetano: Faz tempo que eu não digo essa palavra.
    > Não doeu.
      Caetano: Um pouco.
    > O senhor devia dormir mais.
      Caetano: Nesta casa, todo mundo devia.
    Caetano: A Dalva achou uma casaca de gala numa das malas que o senhor trouxe. Se lhe servir, está com ela.`),
  // O que ele faz quando os trinta acabam. Não é sobre a Inês, e nem sobre o cerco: é o que sobra de uma pessoa depois do serviço.
  tale('quim:trigesimo', 'quim', closed('caldeira'), `
    Quim: Trinta. Por hoje acabou.
    Ele: E o que você faz quando acaba?
    ...
    Quim: Em quarenta anos, ninguém me perguntou isso.
    Quim: O último poste fica na frente de uma parede lisa. Aí eu ponho a mão na luz. Olha. Cachorro.
    Ele: Parece um ganso.
    Quim: É um ganso. Cachorro é com as duas mãos.
    ? Você faz isso toda noite?
      Quim: Toda. Tinha um menino ali em cima que não dormia. Eu fazia bicho na parede até a luz do quarto dele apagar.
      Quim: Ele cresceu. Trabalha nas caldeiras, e dorme que nem pedra. Eu é que não parei.
    ? Quem te ensinou a acender poste?
      Quim: O acendedor da nossa rua. Eu tinha doze anos e não parava quieto. A minha mãe me mandou atrás dele.
      Quim: Ele me deu a vara para segurar um minuto, e nunca pediu de volta.
    > E depois da parede?
      Quim: Eu tiro a bota e volto de meia, para não acordar a rua. A Benta deixa uma tigela na janela.
      Quim: Está sempre fria. Eu sempre digo que estava quente.
    > Faz o cachorro.
      ...
      Ele: Agora parece um cachorro.
      Quim: Agora era o ganso.
    Quim: O cavalo eu nunca acertei. Fica para amanhã. Isso é bom, ter uma coisa para amanhã.`),
  // O que apaga os postes. Só o Quim o viu de perto, e só ele sabe que aquilo tem jeito de gente do ofício.
  ...asked('apagador', 'quim', `
    Quim: Eu preciso te contar uma coisa. Eu nunca contei para ninguém.
    Quim: Na noite em que tudo começou, eu estava na praça do Bairro Velho. Eu vi quem apagou os postes.
    Ele: Quem foi?
    Quim: Eu não sei o que é. É alto, e tem uma vara com um sino na ponta, de abafar vela. Ele apaga um poste do mesmo jeito que eu acendo.
    ...
    Quim: Com cuidado. Como quem faz isso há muito tempo.
    > Onde ele está agora?
      Quim: Na mesma praça. São quatro postes. Ele fica no meio.
    > Por que você nunca contou?
      Quim: Porque eu larguei a minha vara e corri. Tinha gente na rua, e eu corri.
    Quim: No escuro, nada pega nele. Perto de um poste aceso, pega. Ele vai tentar apagar os quatro. Não deixa.`, `
    Ele: Ele caiu. Os quatro postes ficaram acesos.
    ...
    Quim: Eu vi daqui. Primeiro um, depois o outro.
    Lua: Ele guardava um pavio de cada poste que apagou. | [quietly] He kept a wick from every lamp he ever put out.
    Quim: De cada um?
    Ele: Aqui. São seus.
    Quim: Eu conheço este aqui. É da porta da minha mãe.
    > Você não tinha como parar aquilo sozinho.
      Quim: Eu sei disso há trinta anos. Hoje é a primeira vez que eu acredito.
    > Quer ir até lá comigo?
      Quim: Quero. Deixa só eu pegar a minha vara.
    Quim: A Isaura faz um anel com pavio, e a Dalva sabe usar a fuligem deles. Fala com elas.`),
  tale('quim:aprendiz', 'quim', both(knows('quim:trigesimo'), closed('apagador')), `
    Quim: Ontem eu não acendi os trinta. Acendi vinte e nove.
    Ele: Faltou gás?
    Quim: Não. Quem acendeu o último foi a Bia, da rua de baixo. Ela vinha ver os bichos na parede.
    Quim: Faz um mês que ela pede a vara. Ontem eu emprestei, e fiquei sem saber onde pôr a mão.
    ? E ela acendeu direito?
      Quim: Errou duas vezes, xingou o pavio e acertou. Eu também xingava. É assim que se aprende.
    ? Por que só agora?
      Quim: Eu larguei essa vara uma vez, na praça, e corri. Depois passei trinta anos sem soltar.
      Quim: Agora eu fui lá e busquei. Dá para emprestar uma coisa que já voltou.
    > Você vai parar?
      Quim: Não. Mas ontem eu atravessei a rua e olhei uma luz que não fui eu que acendi. É bonita, sabia?
    > Daqui a pouco ela vai querer os trinta.
      Quim: Já quer. Combinamos um poste por ano. Eu não fiz a conta de quantos anos eu vou ter no fim.
    Quim: E ela fez um bicho na parede. Disse que era um cavalo.
    Ele: E parecia?
    Quim: Parecia. Fiquei com uma raiva.`),
  // --------------------------------------------------------------------------------------------------------------------------------- Isaura
  tale('isaura', 'isaura', null, `
    Isaura: Um segundo.
    ...
    Isaura: Pronto. Este aqui voltou a andar. Boa noite.
    Ele: Boa noite. Você conserta relógio?
    Isaura: Relógio, anel e amuleto. É tudo peça pequena. Eu sou a Isaura.
    ? O relógio da torre está certo?
      Isaura: Está, porque eu acerto. Ele atrasa um minuto por mês.
      Isaura: Toda semana eu subo lá de madrugada e empurro o ponteiro. Não conta para ninguém.
      Ele: Por que de madrugada?
      Isaura: Porque de dia iam ver, e iam parar de confiar nele.
    > Posso ver o que você faz?
      Isaura: Pode. Só não encosta no que estiver andando.
    > Eu volto depois.
      Isaura: Depois quando? Eu gosto de hora certa.`),
  ...asked('relogio', 'isaura', `
    Isaura: Você sai da cidade, não sai? Eu preciso de engrenagem, e aqui dentro já usei todas.
    Isaura: Até a do meu próprio relógio foi parar na torre.
    Ele: Onde tem?
    Isaura: No Ferro-Velho, a leste, depois da usina. As máquinas de lá ainda andam, e estão cheias de peça boa.
    Isaura: Me traz dez. Aí eu troco as gastas, e o relógio para de atrasar.
    > Essas máquinas atacam?
      Isaura: Atacam. Acham que você foi roubar. E você foi mesmo.
    > E se o relógio parar de atrasar, você dorme?
      Isaura: Eu vou sentir falta da escada. Mas durmo.`, `
    Ele: Dez engrenagens. Uma ainda está girando.
    Isaura: Deixa ela girar.
    Isaura: Hoje eu subo pela última vez. Amanhã a cidade acorda na hora certa, e ninguém vai perceber.
    > Você não se importa que ninguém saiba?
      Isaura: Relógio bom é assim. Só reparam nele quando para.
    > Eu vou saber.
      Isaura: Então já somos dois.
    Isaura: Troquei também o ponteiro grande, que estava torto. Do velho eu fiz um amuleto. Está na loja.`),
  // ---------------------------------------------------------------------------------------------------------------------------------- Benta
  tale('benta', 'benta', null, `
    Benta: Água quente! Olha o café! Quer dizer, é quase café.
    Ele: Quase?
    Benta: É cevada torrada. Café de verdade acabou no segundo ano do cerco.
    Benta: Eu sou a Benta. Cozinho com o vapor do cano, que é de graça.
    Benta: Tem comida, tônico e frasco de luar. O frasco eu aprendi num livro velho, e até hoje não sabia para que servia.
    ? Por que você disse "água quente"?
      Benta: É o nosso bom dia. Um diz "água quente", e o outro responde "mão leve".
      Ele: Mão leve?
      Benta: É para a dona Ofélia, que ferve a água de todo mundo. Para o dia dela não pesar.
    ? Como vocês têm comida, com o cerco?
      Benta: Horta no quintal, peixe do rio e muita sopa.
      Benta: Eu tinha uma horta grande, lá no brejo. Depois eu te conto dessa.
    > Me dá uma caneca.
      Benta: Cuidado, que está fervendo. Aqui tudo está fervendo.`),
  ...asked('horta', 'benta', `
    Benta: Ao sul da cidade tem um brejo de água morna. A água sai daqui, pelo cano.
    Benta: Eu tinha uma horta lá. Couve, abóbora, batata. Ficava verde o ano inteiro.
    Ele: E o que aconteceu?
    Benta: Javali. Eles acharam um lugar quente e cheio de comida, e não foram mais embora.
    Benta: Cresceram tanto que ninguém tem coragem de ir lá. Derruba doze para mim?
    > Doze é muito javali.
      Benta: É porque você não viu quantos tem.
    > E o que eu ganho?
      Benta: Javali assado. Com molho.`, `
    Ele: Derrubei os doze. Da horta, sobrou um pé de couve.
    Benta: Um já serve. Couve é teimosa.
    Benta: Toma. Este aqui saiu do forno agora.
    > Está muito bom.
      Benta: É a fome. Mas obrigada.
    > Eles vão voltar.
      Benta: Vão. E eu vou precisar de você de novo. É assim que se faz um freguês.`),
  ...asked('jantar', 'benta', `
    Benta: Sabe por que javali cava tanto? É atrás de trufa. Cresce naquele barro morno, debaixo das árvores.
    Benta: Domingo faz cinquenta e dois anos que a dona Ofélia cuida das caldeiras. Ninguém vai dizer nada, porque o Caetano não gosta de festa.
    Benta: Então eu vou mandar um jantar para ela. Me traz quatro trufas?
    > Ela merece.
      Benta: Merece férias. Mas isso eu não sei cozinhar.
    > O Caetano vai deixar entrar?
      Benta: Comida ele deixa. Ele também come.`, `
    Ele: Quatro trufas. Um dos javalis não queria largar a última.
    Benta: Que cheiro! Espera aí, que é rápido.
    ...
    Benta: Pronto. Mandei o prato, e ele já voltou. Limpo, e com um bilhete.
    Ele: E o que diz o bilhete?
    Benta: Que fazia tempo que ela não jantava quente.
    > Ela ferve a água da cidade inteira e janta frio?
      Benta: Pois é. Eu não paro de pensar nisso.
    > Manda outro amanhã.
      Benta: Já está no fogo.
    Benta: Ah, e a Isaura fez um colar com os dentes dos javalis. Ficou feio de um jeito bonito.`),
];

type Chat = readonly { readonly when?: (j: Journey) => boolean; readonly beats: ReturnType<typeof script> }[];
const chat = (text: string, when?: (j: Journey) => boolean): Chat[number] => ({ ...(when && { when }), beats: script(text) });
export const CITY_CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = {
  zulmira: [
    chat(`Zulmira: A manchete de amanhã é "Foice continua na cidade". Não aconteceu mais nada.`),
    chat(`Zulmira: Água quente! Agora você responde "mão leve". Isso. Já parece daqui.`),
    chat(`
      Zulmira: A água do chafariz é morna porque vem das caldeiras. No frio, a praça enche.
      Zulmira: A estátua é da primeira Ferraz. Dizem que ela fervia chá na palma da mão.`),
    chat(`
      Zulmira: Você sabe andar no riacho? Ao lado da ponte tem uma escada, e ali a água bate na canela.
      Zulmira: A gente ia muito lá quando era criança. Eu e a minha irmã.`),
    chat(`
      Zulmira: No lugar do anúncio, esta semana saiu uma receita de sopa.
      Zulmira: Três pessoas reclamaram. Eu guardei as três cartas.`, both(closed('leitura'), before('toco'))),
    chat(`
      Zulmira: Desde a página da Rosália, vem gente aqui me mostrar barra de calça.
      Zulmira: "Esta foi ela que fez." Eu anoto todas.`, closed('registro')),
  ],
  quim: [
    chat(`
      Quim: Este aqui apaga com vento do norte. Aquele ali, só quando chove.
      Quim: Lampião é igual gente. Cada um tem o seu motivo.`),
    chat(`
      Quim: Na Semana do Papel, eu passo mais devagar. Cada poste tem a fita de alguém.
      Quim: Quando uma desbota, eu troco. Ninguém precisa pedir.`),
    chat(`Quim: De noite, do coreto, dá para contar quinze acesos. Se você contar catorze, me chama.`),
    chat(`
      Quim: Os obscuros voltaram para a Estrada Apagada. Mas os nove lampiões continuam acesos.
      Quim: Eles ficam olhando de longe.`, closed('lampioes')),
    chat(`
      Quim: O meu ganso está quase pronto. Falta o pescoço.
      Quim: Ontem um gato parou para ver. Foi embora antes do fim.`, knows('quim:trigesimo')),
    chat(`
      Quim: Parei de passar bálsamo. O dedo demora três dias, e eu espero os três.`, both(closed('fita'), before('toco'))),
    chat(`
      Quim: A Bia já xinga menos o pavio.
      Quim: Eu disse para ela não ter pressa. Ela perguntou se isso era do serviço ou da idade.`, knows('quim:aprendiz')),
    chat(`
      Quim: Hoje eu li a página da Rosália em voz alta, embaixo do vinte e dois.
      Quim: Depois limpei o vidro duas vezes. A gente se acostuma.`, closed('registro')),
  ],
  dalva: [
    chat(`
      Dalva: Está vendo aquele carro? Eu que fiz. Anda a quinze por hora e assusta cachorro.
      Dalva: Só não tem para onde ir.`),
    chat(`
      Dalva: Eu fiz uma lança com um foguete atrás, para abrir pedra.
      Ele: E funciona?
      Dalva: Funciona. Já quebrou o meu braço duas vezes.`),
    chat(`Dalva: O relógio da torre atrasa um minuto por mês. Ninguém repara. Eu reparo.`),
    chat(`
      Dalva: Aqui, com sete anos, toda criança ganha uma chave de apertar cano.
      Dalva: A minha era maior que o meu braço. Eu dormia com ela.`),
  ],
  isaura: [
    chat(`
      Isaura: Quando o relógio bate seis, cada um encosta a mão no cano da própria casa. É a hora da mão.
      Isaura: Dizem que é para sentir se está quente. Eu acho que é um jeito de agradecer.`),
    chat(`Isaura: Tem gente que chega atrasada e culpa o relógio. Eu conheço todos pelo nome.`),
    chat(`
      Isaura: O Quim acende o primeiro lampião sempre às seis e quatro. Nunca erra.
      Isaura: Eu acerto o meu relógio por ele. Só não conta.`),
    chat(`Isaura: O relógio da torre está há uma semana sem atrasar. Eu acordo de madrugada do mesmo jeito.`, closed('relogio')),
    chat(`
      Isaura: Agora o último lampião acende doze segundos antes.
      Isaura: É a menina. Eu não acerto o relógio por ela. Ainda.`, knows('quim:aprendiz')),
  ],
  benta: [
    chat(`
      Benta: O segredo da sopa é a água. A da cidade já vem quente.
      Benta: Isso não é segredo nenhum, na verdade.`),
    chat(`
      Benta: Na Semana do Papel eu embrulho bolinho em jornal velho. Cada um vem com uma notícia boa.
      Benta: Demora para achar notícia boa. Por isso eu começo em março.`),
    chat(`
      Benta: Queimou a mão? Passa bálsamo do Amparo. Fecha em uma noite.
      Benta: Eu não sei o que eles põem ali. Mas é bom demais.`, before('toco')),
    chat(`
      Benta: Eu virei o meu pote. Estava escrito Nair.
      Benta: Eu conheci uma Nair. Ela vinha aqui aos sábados.`, closed('portao')),
    chat(`Benta: Agora a dona Ofélia janta quente todo dia. Hoje ela pediu mais couve.`, closed('jantar')),
  ],
  caetano: [
    chat(`Caetano: As visitas à casa estão suspensas.`), chat(`Caetano: Todo ano entra confete nas caldeiras. Todo ano alguém acha graça. Eu, não.`), chat(`Caetano: O senhor ainda está aqui.`),
    chat(`
      Caetano: Soube que os lampiões da estrada estão acesos.
      Caetano: Ficou bonito. Eu só tenho medo do que olha para eles do lado de fora.`, closed('lampioes')),
  ],
};
