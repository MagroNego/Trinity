/**
 * Os três que sobraram. A Lua diz que as famílias morreram, e é o que ela acredita: cada um deles se escondeu, ou não podia sair do lugar. Cada um segura uma força por
 * um motivo que já não existe, e pede uma coisa antes de lutar. Quem chega com a força já colhida os encontra também: eles vieram saber quem a levou.
 *
 * Ela não fala em nenhuma destas cenas: fica quieta, ouvindo gente que ela dava por morta.
 */
import type { Journey } from '../journey';
import { script } from '../talk';

const took = (gift: string) => (j: Journey): boolean => j.gifts.includes(gift), left = (gift: string) => (j: Journey): boolean => !j.gifts.includes(gift);

export const HEIR_SCENES = {
  // ---------------------------------------------------------------------------------------------------------------------------- Simão, do outono
  'simao:chega': { when: left('bosque'), beats: script(`
    Simão: Você chegou cedo. A colheita ainda não acabou.
    Ele: Quem é você?
    Simão: Simão. O último da casa que segura o outono.
    Ele: Me disseram que a sua família tinha morrido.
    Simão: Morreu. Só sobrou eu. Quando eu via a luz dessa lanterna na estrada, eu me escondia.
    Simão: Meu pai segurava o outono até o trigo estar guardado. Depois ele soltava, e vinha o inverno.
    Simão: Ele morreu no meio de uma colheita. Eu segurei no lugar dele, só para terminar.
    Ele: E por que não terminou?
    Simão: Porque o trigo volta toda noite. Eu corto tudo, e de manhã está em pé de novo. Faz vinte anos que é o mesmo dia.
    ? Por que você não solta o outono?
      Simão: Porque aí vem o inverno, e o trigo que está em pé se perde. Meu pai não ia me perdoar.
      Ele: O seu pai morreu.
      Simão: É. Eu sei.
    ? Eu também corto trigo.
      Simão: Dá para ver pela sua mão. Faz quanto tempo?
      Ele: Nove anos.
      Simão: Então você sabe como é ruim parar no meio.
    > Deixa eu te ajudar a terminar.
      Simão: Sozinho eu nunca ganhei da noite. Com dois, talvez dê.
      Simão: Vamos ver quem corta mais. Se você ganhar, eu escuto o que você tem a dizer.`) },
  'simao:cobra': { when: took('bosque'), beats: script(`
    Simão: Foi você que levou o outono?
    Ele: Fui eu. Quem é você?
    Simão: Simão. O último da casa que segurava ele.
    Ele: Me disseram que a sua família tinha morrido.
    Simão: Morreu. Só sobrou eu. Quando eu via a luz dessa lanterna na estrada, eu me escondia.
    Simão: Meu pai morreu no meio de uma colheita. Eu segurei o outono no lugar dele, só para terminar.
    Simão: Mas o trigo voltava toda noite. Foram vinte anos do mesmo dia.
    Simão: Aí você passou por aqui, e na manhã seguinte o trigo não voltou. Eu fiquei com a foice na mão, sem ter o que cortar.
    Ele: Não era isso que você queria?
    Simão: Era. Só que eu queria terminar eu mesmo.
    ? Como você soube que fui eu?
      Simão: Você tem mão de quem corta trigo. E essa luz eu conheço de longe.
    > O que você quer de mim?
      Simão: Uma última colheita, eu contra você. Ainda tem um resto de trigo em pé aqui.
      Simão: Vamos ver quem corta mais.`) },
  'simao:desafio': { beats: script(`
    Simão: Você ganhou. Ninguém nunca tinha ganhado de mim.
    Ele: A colheita acabou, Simão.
    Simão: Acabou. E agora eu não sei fazer mais nada.
    ...
    Simão: Tem uma coisa que eu nunca soube. Se eu sou bom nisso, ou se era só o outono segurando a minha mão.
    Simão: Pega a foice. Eu quero descobrir antes de largar.`) },
  'simao:fim': { beats: script(`
    Simão: Chega. Eu cansei.
    ...
    Simão: Vinte anos, e é a primeira vez que eu sento.
    Ele: Você é bom.
    Simão: Sou, não sou? Agora eu sei.
    Simão: Está vindo um vento frio. Está sentindo?
    Ele: É o inverno.
    Simão: Meu pai gostava do inverno. Era quando ele dormia até tarde.
    Simão: Pode ficar com o outono. Eu vou dormir também.`) },
  // ---------------------------------------------------------------------------------------------------------------------------- Lídia, da chuva
  'lidia:chega': { when: left('chuva'), beats: script(`
    Lídia: Fica aí. Se eu me distrair, desce tudo de uma vez.
    Ele: Desce o quê?
    Lídia: A água. A minha mãe segurou a chuva no céu por quarenta anos. Quando ela morreu, começou a cair.
    Lídia: Eu corri para segurar no lugar dela. Só consegui aqui, neste pedaço de chão.
    Ele: Faz nove anos.
    Lídia: Eu sei. Eu não durmo direito desde então.
    ? Por que você não pediu ajuda?
      Lídia: Para quem? A vila inteira foi embora. Eu que mandei.
    ? E se você soltar?
      Lídia: A água que eu seguro cai em cima das casas.
      Ele: E se ela tiver por onde sair?
      Lídia: Aí é outra história.
    > Como a gente faz a água sair?
      Lídia: São três comportas em volta da vila. Elas dão no riacho, mas fecham sozinhas com o peso da água.
      Lídia: Alguém tem que abrir as três antes de a primeira fechar. Eu nunca pude sair daqui para tentar.
      Ele: Eu corro.`) },
  'lidia:cobra': { when: took('chuva'), beats: script(`
    Lídia: Foi você que parou a chuva?
    Ele: Fui eu. Quem é você?
    Lídia: Lídia. A minha mãe segurou a chuva por quarenta anos. Depois eu segurei, por nove.
    Ele: Me disseram que não tinha sobrado ninguém.
    Lídia: Quem passava não me via, por causa da água. E eu não podia gritar. Se eu me distraísse, descia tudo.
    Ele: Agora não chove mais. Você pode ir.
    Lídia: Não posso. A que já tinha caído ficou presa embaixo da vila, e eu continuo segurando.
    ? E se você soltar?
      Lídia: Ela sobe pelo chão, e leva as casas.
    > Como a gente faz a água sair?
      Lídia: São três comportas em volta da vila. Elas dão no riacho, mas fecham sozinhas com o peso da água.
      Lídia: Alguém tem que abrir as três antes de a primeira fechar. Eu nunca pude sair daqui para tentar.
      Ele: Eu corro.`) },
  'lidia:desafio': { beats: script(`
    Lídia: Está correndo. Eu estou ouvindo a água ir embora.
    Ele: Então pode soltar.
    Lídia: Eu estou tentando. A minha mão não abre.
    ...
    Lídia: Eu passei tanto tempo segurando que esqueci como é largar.
    Ele: O que eu faço?
    Lídia: Me cansa. Quando eu não aguentar mais, ela abre sozinha.
    Lídia: E não tenha pena de mim. A água não vai ter de você.`) },
  'lidia:fim': { beats: script(`
    Lídia: Abriu.
    ...
    Ele: Está doendo?
    Lídia: Está formigando. Que silêncio, não é?
    Lídia: A minha mãe dizia que no dia em que parasse de chover ela ia estender roupa no quintal. Nunca deu.
    Ele: Você pode estender.
    Lídia: Amanhã. Hoje eu vou dormir.
    Lídia: Fica com a chuva. Só não aperta demais.`) },
  // ---------------------------------------------------------------------------------------------------------------------------- Abel, da neve
  'abel:chega': { when: left('neve'), beats: script(`
    Abel: Para atravessar, tem que pagar.
    Ele: Pagar com quê?
    Abel: Com calor. Um pouco só. Todo mundo paga.
    Ele: Me disseram que a família do pedágio tinha morrido.
    Abel: Morreu de frio. Meu pai cobrava de um por um, e guardava para quando viesse um inverno ruim.
    Abel: O inverno ruim veio, e ele não quis gastar. Morreu sentado em cima do calor da serra inteira.
    Abel: Eu fiquei com tudo.
    ? Por que você não devolve?
      Abel: Para quem? Ninguém anotou os nomes. E se eu der, quem fica com frio sou eu.
    ? Você está tremendo.
      Abel: Estou. Engraçado, não é? Eu tenho o calor de todo mundo, e não esquento.
    > E se eu te trouxer fogo de verdade?
      Abel: Faz anos que eu não vejo um. O vento daqui apaga tudo.
      Abel: Tem um braseiro aceso na curva da estrada, lá embaixo. Se uma brasa de lá chegar aqui, eu converso com você.`) },
  'abel:cobra': { when: took('neve'), beats: script(`
    Abel: Foi você que esvaziou a serra?
    Ele: O calor voltou para quem pagou por ele. Quem é você?
    Abel: Abel. O último que cobrou o pedágio daqui.
    Ele: Me disseram que a sua família tinha morrido.
    Abel: Morreu de frio. Meu pai guardava o calor para um inverno ruim. Quando ele veio, meu pai não quis gastar.
    Abel: Eu escondi um pouco. Está aqui, na minha mão, e este eu não largo.
    Ele: Você está tremendo.
    Abel: Estou. Engraçado, não é? Eu tenho o calor de um monte de gente, e não esquento.
    ? Por que você não devolve?
      Abel: Porque aí quem fica com frio sou eu.
    > E se eu te trouxer fogo de verdade?
      Abel: Faz anos que eu não vejo um. O vento daqui apaga tudo.
      Abel: Tem um braseiro aceso na curva da estrada, lá embaixo. Se uma brasa de lá chegar aqui, eu converso com você.`) },
  'abel:desafio': { beats: script(`
    Abel: Está quente. Está quente de verdade.
    Ele: Então devolve o que é dos outros.
    ...
    Abel: Não. Agora que eu lembrei como é, eu não quero passar frio nunca mais.
    Ele: Olha a sua mão, Abel. Ela continua gelada.
    Abel: Então vem tirar.
    Abel: Se você conseguir, é porque não era meu mesmo.`) },
  'abel:fim': { beats: script(`
    Abel: Saiu tudo.
    Ele: Está com frio?
    Abel: Estou. Igual a todo mundo.
    ...
    Abel: Dá para aguentar. Ninguém nunca me contou que dava.
    Abel: Eu cresci achando que foi o frio que matou o meu pai. Foi guardar.
    Ele: Vem para perto do fogo.
    Abel: Vou. Leva o calor daqui. Não precisa dos nomes: ele acha o caminho.`) },
} as const;
