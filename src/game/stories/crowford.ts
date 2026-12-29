/**
 * As conversas de Crowford, a cidade em volta do Instituto. O enredo e o que cada um esconde estão em `docs/historia.md`. O que amarra tudo é um costume: quando o
 * Instituto traz alguém de volta do escuro, a pessoa fica um minuto. Por isso cada um anda com um papel no bolso, com o que diria.
 */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import { type Scene, script } from '../talk';

type When = (j: Journey) => boolean;
const closed = (...pages: string[]): When => (j) => pages.every((p) => j.diary.done.includes(p)), open = (page: string): When => (j) => j.diary.open.includes(page), knows = (scene: string): When => (j) => j.heard.includes(`cena:${scene}`), before = (page: string): When => (j) => !j.diary.done.includes(page);
const tale = (id: string, who: NeighborId, when: When | null, text: string): Scene => ({ id, who, ...(when && { when }), beats: script(text) });
const asked = (page: string, who: NeighborId, ask: string, give: string): Scene[] => [{ id: `${page}:pede`, who, opens: page, beats: script(ask) }, { id: `${page}:recebe`, who, closes: page, beats: script(give) }];

export const CROW_SCENES: readonly Scene[] = [
  // ------------------------------------------------------------------------------------------------------------- quem é quem
  tale('vicente', 'vicente', null, `
    Vicente: Espera. Esse corvo no seu ombro é meu? Não tem corvo. Desculpa, é que falta um.
    Vicente: Eu sou o Vicente. Cuido do portão e dos corvos. Em Crowford a carta chega voando.
    Vicente: Todo mundo que entra tira uma carta do baralho. É só costume. Tira uma.
    ...
    Ele: Saiu um homem com uma trouxa nas costas e um cachorro atrás.
    Vicente: O Louco. É a que mais sai para quem vem de fora. Não é xingamento. Quer dizer que você está no caminho.
    ? Para que serve o baralho?
      Vicente: Cada um tira a sua de manhã e prega na porta. Assim o vizinho sabe como vai o dia dele.
      Vicente: Se é carta ruim, alguém aparece com sopa. É para isso que serve.
    ? O que é esse prédio grande?
      Vicente: O Instituto. A família Crowford manda nele há duzentos anos, e a cidade cresceu em volta.
      Vicente: Eles estudam estrela, carta, e como uma coisa mexe na outra. Magia, se você quiser chamar assim.
    ? O que eles tentam fazer lá dentro?
      Vicente: Trazer gente de volta do escuro. Você já viu um obscuro, não viu?
      Vicente: Faz trinta anos, um terço da cidade virou, na mesma noite. As famílias trancaram os parentes no porão e esperaram.
      Vicente: Ninguém foi embora, porque a reitora prometeu que ia trazer todo mundo de volta.
    > Obrigado pela carta.
      Vicente: Guarda. E se perguntarem o que saiu hoje, responde: nada que eu não aguente. É o bom dia daqui.`),
  tale('odete', 'odete', null, `
    Odete: O que saiu hoje?
    Ele: Nada que eu não aguente.
    Odete: Olha só, já ensinaram! Eu sou a Odete. Pão de anis, chá, e remédio para frio.
    ? Por que o pão tem forma de estrela?
      Odete: Para a criança aprender os signos sem chorar. Se errar o nome, come do mesmo jeito.
    ? Todo mundo aqui tem um papel dobrado no bolso.
      Odete: Tem. O meu está aqui. Vinte e nove anos, e já passei a limpo quatro vezes, porque rasga na dobra.
      Odete: Quando o Instituto tenta trazer alguém, às vezes a pessoa volta. Por um minuto. Depois acaba.
      Odete: Então cada um escreve o que diria se tivesse esse minuto. É para não gastar pensando.
      Ele: Alguém já usou?
      Odete: Onze pessoas. Eu estava na rua numa delas. A moça leu tão depressa que ninguém entendeu. O marido entendeu.
    > Quero ver o que tem hoje.
      Odete: Fica à vontade. A primeira xícara é de graça, porque a ponta do seu nariz está azul.`),
  tale('ciro', 'ciro', null, `
    Ciro: Não mexe na pilha da esquerda, que está molhada.
    Ciro: Eu sou o Ciro, gravador. A reitora desenha as cartas que valem. Eu faço as outras: as de porta e as de dar sorte.
    Ele: E dão?
    Ciro: Dão o que pensar. Já é bastante.
    ? Qual é a diferença das que valem?
      Ciro: A dela tem luz de estrela dentro. Você encosta e sente frio no dente.
      Ciro: A estrela dá a força, e o desenho diz o que fazer com ela. A Torre derruba, a Força segura. E cada uma só serve uma vez.
    ? Você também tem um papel no bolso?
      Ciro: Tenho o da minha irmã. Ela escreveu o dela e me deu, e eu dei o meu para ela.
      Ciro: Combinamos de não ler. Até agora só um de nós dois cumpriu.
    > Deixa eu ver o que você vende.
      Ciro: Pode olhar. Com o olho, por favor.`),
  tale('iolanda', 'iolanda', null, `
    Iolanda: Fala alguma coisa, para eu saber onde você está. Isso. Eu sou a Iolanda, professora de céu.
    Iolanda: Às nove da noite toca o sino. Cada casa sai na rua e conta em voz alta as estrelas do signo dela. Eu confiro lá de cima.
    Ele: E se faltar uma?
    Iolanda: Nunca faltou. No dia em que faltar, a gente corre.
    ? Correr de quê?
      Iolanda: Obscuro tapa estrela. Se some uma do Touro, tem alguma coisa grande entre a casa do Touro e o céu.
      Iolanda: É o jeito mais barato de ficar de guarda que já inventaram.
    ? O que a senhora ensina?
      Iolanda: Que estrela não adivinha nada. Ela dá força. Quem diz o que fazer com a força é a carta.
      Iolanda: Estrela sem carta é incêndio. Carta sem estrela é papel.
    ? A roda de vidro do Instituto tem um gomo tapado.
      Iolanda: Você conta bem. São doze casas, e treze vidros.
      Iolanda: O tapado é o do Serpentário. Ele está no céu como os outros, entre o Escorpião e o Sagitário. Mas ninguém o conta em voz alta.
      Ele: Por quê?
      Iolanda: Isso você pergunta para a reitora. Eu só ensino a contar até doze.
    > Boa contagem hoje.
      Iolanda: Obrigada. Tomara.`),
  tale('martim', 'martim', null, `
    Martim: Se veio se matricular, volta na primavera. Se veio perguntar do meu irmão, eu não quero falar.
    Ele: Eu só estava passando.
    Martim: Ah. Desculpa. Eu sou o Martim. Faço a tinta das cartas. É pó de prata com leite. O leite é para não escorrer.
    ? O que aconteceu com o seu irmão?
      Martim: O nome dele é Téo. Faz dois anos, o óleo da lamparina dele acabou no meio da estrada. Quando a gente achou, já tinha virado.
      Martim: Eu pedi para a reitora tentar. Ele abriu o olho, olhou para mim e me chamou de Pequeno.
      Martim: Durou um minuto. Eu não tinha escrito nada. Fiquei parado na frente dele.
    ? E depois do minuto?
      Martim: A luz é mais forte do que a pessoa aguenta. Ela rasga por dentro e levanta de novo, com uma estrela em cada osso.
      Martim: A gente chama de homúnculo. É um nome bonito para a gente não ter que dizer Téo.
    > Eu sinto muito.
      Martim: Todo mundo sente. É uma cidade muito educada.`),
  tale('augusta', 'augusta', null, `
    Augusta: Você está pisando no Caranguejo. Não tem problema. Todo mundo pisa.
    Augusta: Eu sou Augusta Crowford. Dirijo o Instituto, como a minha mãe e o pai dela.
    Augusta: Nós tínhamos uma lanterna igual a essa, pendurada no meio da esfera. Apagou há trinta anos. O gancho ainda está lá.
    ? O que a sua família faz?
      Augusta: Prende luz de estrela naquilo que desenha. É uma pessoa de cada vez. Agora sou eu.
      Augusta: Eu desenho as cartas, e os outros usam. Sem mim isto aqui é uma biblioteca fria.
    ? É verdade que a senhora traz gente de volta?
      Augusta: Por um minuto. Foram quarenta e uma tentativas. Em onze, a pessoa disse alguma coisa.
      Augusta: E as quarenta e uma se levantaram depois, mais fortes do que eram e com menos gente dentro.
      Ele: Onde elas estão?
      Augusta: Lá fora, na neve, ao sul da cidade.
    > Então por que continuar?
      Augusta: Porque eu prometi, para um terço da cidade. E ninguém me devolveu a promessa.
    > A senhora precisa dormir.
      Augusta: Eu durmo. Às quartas.`),
  tale('augusta:farol', 'augusta', knows('lua:chama'), `
    Ele: A lanterna que apagou aqui era um pedaço do farol da cidade da Lua.
    Augusta: Era. Nós estudávamos aquele farol. Um aluno nosso foi trabalhar nele. Saiu daqui com a maior nota que esta escola já deu.
    Ele: Lázaro.
    Augusta: ...Eu assinei a carta de recomendação dele.
    > A culpa não é da senhora.
      Augusta: Eu não disse que era. Eu disse que assinei.
    > O que ele queria?
      Augusta: Que ninguém mais passasse frio. Ele tinha passado. É sempre por uma coisa assim que começa.`),
  tale('brita', 'brita', null, `
    Brita: Para aí. Você tem cheiro de tinta de estrela? Não? Então pode chegar.
    Brita: Eu sou a Brita, mestra de forno. Esta montanha é da minha gente há mais tempo do que aquela escola tem de parede.
    ? Por que a montanha está fechada?
      Brita: Porque o que eles soltam lá em cima desce pelos nossos túneis. Perdemos três galerias, e gente que eu conhecia.
      Brita: Aí os meninos trancaram o portão, acenderam os fornos, e agora queimam tudo o que passa.
    ? E você ficou do lado de fora?
      Brita: Fui reclamar com a reitora. Quando voltei, tinham trocado a senha.
    > Boa sorte com a senha.
      Brita: Sorte eu não quero. Eu quero alguém teimoso.`),

  // ------------------------------------------------------------------------------------------------------------- os pedidos
  ...asked('bonecos', 'vicente', `
    Vicente: Você veio pela estrada branca? Então viu as portas.
    Ele: Vi. Portas sem casa.
    Vicente: Era uma rua. Ficou vazia na noite em que o escuro veio, e a neve derrubou o resto. As portas aguentaram.
    Vicente: Toda criança daqui faz um boneco de neve para guardar a porta de casa, e põe uma carta no peito dele.
    Vicente: Os daquela rua nunca derreteram. Foram crescendo, inverno em cima de inverno. E continuam de guarda.
    Ele: Guardando o quê?
    Vicente: A porta. Ninguém avisou que a casa acabou.
    Vicente: Traz seis cartas para mim? Atrás tem o nome de quem desenhou. Eu sou carteiro. Carta se entrega.
    > E se eles não quiserem soltar?
      Vicente: Não vão querer. Bate por trás: a porta só protege a frente deles.
    > Eu trago.
      Vicente: Então fecha esse casaco.`, `
    Ele: Seis cartas. Esta tem um cachorro, eu acho.
    Vicente: É um cavalo. A Lurdes nunca soube desenhar pata. Hoje ela é a parteira.
    Vicente: Esta é do Rui, da casa do Leão. E esta... esta é de uma menina que não mora mais em lugar nenhum.
    ...
    Vicente: Deixa comigo. Eu sei onde guardar.
    > Você faz isso há quanto tempo?
      Vicente: Trinta anos. Aquela era a minha rua.
    > Quer que eu vá junto?
      Vicente: Não precisa. Mas foi bom você perguntar. Aquela era a minha rua.`),
  ...asked('lente', 'iolanda', `
    Iolanda: Você tem perna boa. Faz um favor para uma velha?
    Iolanda: A lente da luneta grande está ruim. Faz dois invernos que o céu me aparece embaçado.
    Iolanda: O Ciro, na banca das cartas, faz lente também. Pede uma nova para ele e me traz.
    > Só isso?
      Iolanda: Só. E não precisa comentar com ninguém.
    > A senhora já pediu antes?
      Iolanda: Algumas vezes. Lente é uma coisa muito delicada.`, `
    Ele: Professora, a lente está aqui. É igual às outras três.
    Iolanda: ...
    Iolanda: Você contou para alguém?
    Ele: Não.
    Iolanda: Eu sei o céu de cor. Toda noite eu escuto a contagem e digo que confere. E rezo para conferir.
    > Hoje eu olho pela senhora.
      Iolanda: Hoje, pode. E amanhã?
      Ele: Amanhã, o Martim. Ele enxerga bem, e não tem com quem conversar.
    > A cidade precisa saber.
      Iolanda: Eu sei. Eu conto hoje, às nove, com todo mundo na rua. É o único jeito de eu não fugir.
    Iolanda: Obrigada. Era uma mentira pequena, quando começou.`),
  tale('ciro:lente', 'ciro', open('lente'), `
    Ele: A professora Iolanda pediu uma lente nova.
    Ciro: De novo? Já mandei três. Fui eu que poli. Olha por aqui: dá para ler jornal do outro lado da praça.
    Ele: Ela disse que o céu está embaçado.
    ...
    Ciro: A lente está boa. Já estava boa da primeira vez.
    Ele: Então é a vista dela.
    Ciro: Ela confere a contagem da cidade inteira. Se ela não enxerga, faz dois invernos que ninguém confere nada.
    > O que eu faço?
      Ciro: Leva a lente. E não deixa ela subir aquela escada sozinha.
    > Você não vai contar?
      Ciro: Vou deixar ela contar. Ela me ensinou a ler.`),
  ...asked('fornos', 'brita', `
    Brita: Eu tenho quarenta sobrinhos lá dentro, e nenhum me escuta.
    Brita: Anão não escuta de pé. É de família. Primeiro cai, depois conversa.
    Ele: Você quer que eu bata nos seus sobrinhos?
    Brita: Uns quinze já resolvem. Eles aguentam. Fui eu que criei.
    Brita: Começa pelo do fole. Enquanto ele sopra o fogo, os outros chegam com o malho.
    > E se eu machucar alguém?
      Brita: Aquilo ali já levou montanha na cabeça. Pode ir sossegado.
    > Quinze. Está bem.
      Brita: Se um deles perguntar, diz que foi a tia que mandou.`, `
    Ele: Quinze.
    Brita: Eu ouvi daqui! Que barulho bonito.
    Brita: Já veio um pedir desculpa. Contou que a senha nova é "desculpa, tia". Era a senha desde o começo. Eu é que não tentei.
    > Eles vão abrir a montanha?
      Brita: Aos poucos. Uns ainda estão com raiva, e raiva de forno demora para apagar.
    > E o que desce pelos túneis?
      Brita: Isso não é com eles. Isso é com a mulher da escola. Alguém tem que parar aquilo.
    Brita: Toma. É pagamento de mestre. Não gasta tudo em pão.`),
  ...asked('anel', 'brita', `
    Brita: Ei, teimoso. Tenho um problema que não se resolve com pancada.
    Brita: No forno mais velho da montanha tem um anel. Foi o meu avô que jogou lá dentro, há sessenta anos, e ele nunca disse por quê.
    Ele: E ninguém tirou?
    Brita: O forno nunca apagou. Cinco já tentaram, e os cinco voltaram com a mão enfaixada.
    Brita: Mas eu reparei nessa sua lanterna. A chama é azul, e a alça está gelada. Fogo frio eu nunca tinha visto.
    ? O que você quer fazer?
      Brita: Encostar a lanterna no forno. Se o fogo baixar, você enfia a mão e tira o anel.
    ? E se não baixar?
      Brita: Aí são seis de mão enfaixada. Eu faço o curativo.
    ? O que esse anel faz?
      Brita: Não sei. Mas a cinza em volta dele anda sozinha. Isso eu vi com estes olhos.
    > Está bem. Vamos tentar.
      Brita: Calma. A porta daquele forno emperrou, e só abre bem quente. Me traz doze carvões dos meninos, que eu abro.`, `
    Ele: Doze.
    Brita: Então chega para trás, que vai ranger. Agora a lanterna. Devagar.
    Brita: Olha isso! O fogo baixou. Agora, enfia a mão!
    Ele: Peguei. Está morno.
    Brita: Tem um nome gravado por dentro. Ashband. E a cinza veio atrás dele, está subindo no seu braço!
    > Não dói. Ela vai para onde eu aponto.
      Brita: Era isso que o meu avô fazia, então. Quando eu era pequena, ele acendia o forno do outro lado da sala.
    > Como é que se usa?
      Brita: O meu avô estalava os dedos. A gente achava que era mania de velho.
    Brita: Fica com ele. Lá dentro só servia para queimar a mão dos outros. Mas não estala nada aqui perto de mim.`),
  ...asked('fornada', 'odete', `
    Odete: Sabe por que o pão está menor? Acabou o carvão da montanha. Estou queimando cadeira.
    Odete: O carvão dos anões não apaga. Com seis pedras eu passo o inverno, e ainda esquento a escola.
    > Cadeira de quem?
      Odete: Minhas. Agora o freguês come em pé e vai embora mais cedo. Não é de todo ruim.
    > Eu trago as seis.
      Odete: Os do malho e os do fole carregam no bolso. Quando caem, espalha tudo.`, `
    Ele: Seis. Continuam acesas.
    Odete: Que maravilha. Põe a mão aqui. Viu? Nem queima.
    > Então agora tem cadeira?
      Odete: Duas. Uma para você, e outra para quem chegar.
    > E o pão, volta ao tamanho?
      Odete: Volta. E esta noite sai um maior, para a contagem das nove.
    Odete: Leva isto. É a última fornada com gosto de cadeira.`),
  ...asked('teo', 'martim', `
    Martim: Você luta. Eu vi a foice. Posso te pedir uma coisa ruim?
    Martim: O meu irmão está lá embaixo, em volta da Casa Treze, com os outros.
    Martim: Cada um deles tem uma carta onde devia ter o rosto. A do Téo é a dos Gêmeos. Fui eu que misturei a tinta.
    Ele: Você quer que eu acabe com ele.
    Martim: Eu quero que ele pare. Não é a mesma coisa.
    ? Como eu sei qual deles é o Téo?
      Martim: Não sabe. Nem eu sei mais. Por isso são doze.
    > E se ele voltar por um minuto?
      Martim: Desta vez eu escrevi. Leva o papel. Se ele voltar, lê para ele.
    > Eu vou.
      Martim: Leva este papel. Se ele voltar, nem que seja um pouco, lê para ele.`, `
    Ele: Foram doze. Um deles parou antes de cair, e ficou olhando para mim.
    Martim: Você leu?
    Ele: Li. O Pequeno cresceu. Pode ir. Eu fecho a porta.
    ...
    Martim: Ele disse alguma coisa?
    Ele: Disse que você demorou.
    Martim: ...É ele. Era ele mesmo.
    > Você está bem?
      Martim: Não. Mas agora é de outro jeito.
    > O que você vai fazer?
      Martim: Parar de fazer tinta. A reitora vai perguntar por quê, e eu vou responder.`),
  ...asked('treze', 'augusta', `
    Augusta: O Martim parou de fazer tinta. Disse que eu sei por quê.
    Augusta: Nos livros há quarenta e uma tentativas. Falta uma. A primeira.
    Ele: O Serpentário.
    Augusta: Heitor. O meu marido. Eu não esperei ninguém deixar. Levei para a Casa Treze e fiz sozinha.
    Augusta: Foi o único que não rasgou. Está inteiro há trinta anos, e não sabe quem é. É por ele que os outros se levantam.
    Ele: E a cidade não sabe?
    Augusta: A cidade inteira sabe. Por isso ninguém conta até treze em voz alta.
    > O que a senhora quer que eu faça?
      Augusta: Que termine o que eu comecei. Eu já fui até lá onze vezes. Voltei nas onze.
    > A senhora vem comigo?
      Augusta: Até a porta. Mais do que isso eu nunca consegui.
    Augusta: Ele tira uma carta antes de cada golpe. Olha a carta, e não a mão.`, `
    Ele: Acabou. No fim ele voltou. Por um minuto.
    Augusta: Eu sei. Eu estava na porta. Desta vez eu entrei.
    ...
    Augusta: Tirei o papel do bolso, e estava em branco. Trinta anos, e eu nunca escrevi nada. Achei que ia ter mais do que um minuto.
    Ele: O que a senhora disse?
    Augusta: Perguntei se ele estava com frio.
    Ele: E ele?
    Augusta: Disse que agora não.
    ...
    > O que a senhora vai fazer amanhã?
      Augusta: Contar até treze, em voz alta, às nove, com todo mundo na rua.
    > E as tentativas?
      Augusta: Acabaram. Hoje eu devolvo a promessa.`),

  // ------------------------------------------------------------------------------------------------------------- depois
  tale('odete:papel', 'odete', closed('treze'), `
    Odete: Você viu a praça ontem à noite? Tinha gente até no telhado.
    Odete: A reitora contou até treze, e ninguém correu. Aí o Ciro tirou o papel do bolso e leu para a irmã. Com ela ali, do lado dele.
    Odete: Depois todo mundo quis. Demorou bem mais do que um minuto.
    > E o seu?
      Odete: O meu era para o meu pai. Eu li para o forno, que foi ele que construiu.
    > O que vai acontecer com os papéis?
      Odete: Estão pregados nas portas, no lugar das cartas. Pode ler. É para isso que estão ali.`),
];

type Chat = readonly { readonly when?: When; readonly beats: ReturnType<typeof script> }[];
const chat = (text: string, when?: When): Chat[number] => ({ ...(when && { when }), beats: script(text) });
export const CROW_CHAT: Readonly<Partial<Record<NeighborId, Chat>>> = {
  vicente: [
    chat(`Vicente: O que saiu hoje?\nEle: Nada que eu não aguente.\nVicente: Muito bem.`),
    chat(`Vicente: O corvo que falta se chama Doze. O Treze está ali em cima, olha. Quem deu os nomes não quis explicar.`),
    chat(`Vicente: Carta de amor o corvo leva mais depressa. Deve ser o peso.`),
    chat(`Vicente: A Lurdes emoldurou o cavalo. Continua parecendo um cachorro.`, closed('bonecos')),
  ],
  odete: [
    chat(`Odete: Come enquanto a ponta está quente. A ponta é a melhor parte.`),
    chat(`Odete: Se for para o sul, vai de barriga cheia. E não encosta em nada que brilhe.`, before('treze')),
    chat(`Odete: Senta! Agora tem onde.`, closed('fornada')),
  ],
  ciro: [
    chat(`Ciro: Hoje saiu para mim a Temperança. Não derrubei nada até agora.`),
    chat(`Ciro: Jogo de baralho eu também faço. Só não me pede para dizer quem vai ganhar.`),
    chat(`Ciro: A minha irmã escreveu que a sopa de domingo era dela, e não minha. Trinta anos eu elogiei a pessoa errada.`, closed('treze')),
  ],
  iolanda: [
    chat(`Iolanda: Escuta como a casa do Leão conta mais alto que as outras. Todo ano é igual.`),
    chat(`Iolanda: O Martim é um ótimo par de olhos. Fala demais, mas olha direito.`, closed('lente')),
    chat(`Iolanda: Treze. Você ouviu? Que número bonito.`, closed('treze')),
  ],
  martim: [
    chat(`Martim: Prata com leite. Se errar a conta, vira mingau caro.`, before('teo')),
    chat(`Martim: Toda noite eu digo para a professora o que estou vendo, e ela me diz o nome.`, closed('lente')),
    chat(`Martim: Eu limpei o quarto do Téo. Achei três livros meus.`, closed('teo')),
  ],
  augusta: [
    chat(`Augusta: Se ouvir um barulho no Instituto, é a cúpula girando. Se ouvir dois, corre.`),
    chat(`Augusta: As crianças puseram um boneco de neve na minha porta. Com cartola. Deve ser eu.`),
    chat(`Augusta: Dormi numa segunda-feira. Foi estranho.`, closed('treze')),
  ],
  brita: [
    chat(`Brita: Essa neve de vocês faz um barulho horrível embaixo do pé.`),
    chat(`Brita: Malho não se levanta com o braço. Se levanta com a raiva, e se abaixa com a cabeça.`),
    chat(`Brita: Ontem um deles me trouxe sopa. Horrível. Tomei tudo.`, closed('fornos')),
    chat(`Brita: O forno velho apagou, sabia? Sessenta anos aceso. Os meninos agora guardam batata lá dentro.`, closed('anel')),
  ],
};
