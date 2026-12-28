/**
 * As conversas do Refúgio. Quem mora aqui já carregou a lanterna e desistiu. Na primeira conversa cada um diz o nome, o que faz e o que teve com ela; em
 * todo pedido se diz o quê, onde e por quê. O que cada um esconde está em `docs/historia.md`; como se escreve uma cena, em `../talk.ts`.
 */
import type { NeighborId } from '../folk';
import type { Journey } from '../journey';
import { type Scene, script } from '../talk';

const has = (...gifts: string[]) => (j: Journey): boolean => gifts.every((g) => j.gifts.includes(g)), closed = (...pages: string[]) => (j: Journey): boolean => pages.every((p) => j.diary.done.includes(p));
/** Um pedaço da história de alguém: acontece uma vez, na ordem em que está escrito. */
const tale = (id: string, who: NeighborId, when: ((j: Journey) => boolean) | null, text: string): Scene => ({ id, who, ...(when && { when }), beats: script(text) });
/** Um pedido do diário, em duas cenas: a de pedir e a de entregar. */
const asked = (page: string, who: NeighborId, ask: string, give: string): Scene[] => [{ id: `${page}:pede`, who, opens: page, beats: script(ask) }, { id: `${page}:recebe`, who, closes: page, beats: script(give) }];

export const REFUGE_SCENES: readonly Scene[] = [
  // ------------------------------------------------------------------------------------------------------------------------------- Tobias
  tale('tobias', 'tobias', null, `
    Tobias: Boa noite. Eu sou o Tobias. Cuido do sino e da porta da torre.
    Tobias: E essa lanterna eu conheço.
    Lua: Oi, Tobias. | [sheepish] Hello, Tobias.
    Tobias: Eu carreguei ela um tempo. Todo mundo que mora aqui já carregou.
    Ele: E todo mundo desistiu?
    Tobias: Todo mundo. O Refúgio é isso: gente que largou a lanterna e não tinha para onde voltar.
    ? Por que você desistiu?
      Tobias: Subi até o quinto andar e voltei. Outro dia eu te conto direito.
      Lua: Quinto. | [doubtful] The fifth.
    ? Ela disse que solta a minha mão lá no topo.
      Tobias: Para mim ela disse outra coisa. Para cada um ela diz uma coisa. Fica esperto.
    > Onde fica a porta da torre?
      Tobias: Aí atrás. Quando quiser subir, fala comigo que eu abro.
    Tobias: Mas conversa com o pessoal primeiro. Eles fazem poção, armadura e tudo o que você vai precisar.`),
  tale('tobias:outono', 'tobias', has('bosque'), `
    Tobias: O outono acabou. Foi você?
    Ele: Fui eu e a lanterna.
    Tobias: Vinte anos. Eu já nem lembrava como era uma árvore sem folha.
    ...
    Tobias: Me diz uma coisa. Quantas forças ela falou que precisa para subir?
    Ele: Três.
    Tobias: Para mim ela falou duas.
    Lua: Eu fiz a conta errada. | [airily] I got my sums wrong.
    Tobias: Ela esconde alguma coisa. Todo mundo aqui sabe, e ninguém descobriu o que é.`),
  ...asked('clareira', 'tobias', `
    Tobias: Preciso de um favor. Você viu os soldados na clareira, perto do lago?
    Ele: Vi. Eles caem e levantam de novo.
    Tobias: Eu servi com alguns deles. Faz vinte anos que eles não descansam.
    Tobias: A sua foice faz eles pararem, pelo menos por uma noite. Derruba doze para mim?
    > Eram seus amigos?
      Tobias: Alguns. Dois ainda me devem dinheiro.
    > Por que doze?
      Tobias: Porque com vinte você não volta.`, `
    Ele: Derrubei os doze.
    Tobias: Eles falaram alguma coisa?
    > Não falaram nada.
      Tobias: Melhor assim.
    > Um deles me agradeceu.
      Tobias: Deve ter sido o Ruivo. Era o único educado.
    Tobias: Obrigado. Toma, você mereceu. E come alguma coisa, que a Firmina está olhando para cá.`),
  ...asked('covil', 'tobias', `
    Tobias: Você ouviu os lobos de noite?
    Ele: Ouvi.
    Tobias: Eles eram os cachorros daqui. Fugiram para o mato, ficaram selvagens e agora atacam as nossas ovelhas.
    Tobias: Eu preciso que você derrube quinze. O covil fica ao sul do Refúgio.
    Ele: E se algum ainda for manso?
    Tobias: Eu vou tocar o sino. Se algum vier para casa, esse você deixa passar.`, `
    Ele: Derrubei quinze. Algum voltou para casa?
    Tobias: Nenhum. E eu toquei a noite inteira.
    Ele: De lá dava para ouvir.
    ...
    Tobias: Então eles ouviram e não quiseram vir. Tudo bem. Pelo menos eu tentei.
    Tobias: Obrigado. Vai dormir.`),
  ...asked('vigilia', 'tobias', `
    Tobias: Senta aqui. Eu preciso te contar uma coisa.
    Tobias: Eu disse que subi até o quinto andar. É mentira. Foi só até o terceiro.
    Ele: Por que mentir sobre isso?
    Tobias: Porque o que aconteceu antes é muito pior.
    ...
    Tobias: Eu era soldado. Éramos trinta e um, de guarda num cemitério, a oeste da mata.
    Tobias: A ordem era ficar lá até um sino tocar. A única luz que a gente tinha era essa lanterna.
    Tobias: Uma noite eu disse que ia buscar ajuda, e levei a lanterna. Eu nunca voltei.
    Ele: E os outros trinta?
    Tobias: Ficaram no escuro, esperando o sino. Estão esperando até hoje.
    Tobias: É por isso que eu toco esse sino toda noite. Mas é longe demais. Eles não escutam.
    > Eu vou até lá.
      Tobias: São trinta. Diz para eles que a guarda acabou.
    > Por que você nunca foi?
      Tobias: Já tentei quatro vezes. Chego perto da cerca e volto.
    Lua: Eu lembro do caminho. Eu mostro para ele, Tobias. | [quietly] I remember the way. I'll show him, Tobias.`, `
    Ele: Acabou. Os trinta estão descansando.
    Tobias: Eles falaram alguma coisa?
    > Perguntaram se já era de manhã.
      Tobias: E o que você disse?
      Ele: Eu disse que sim.
      Tobias: Obrigado por isso.
    > Não falaram nada.
      Tobias: Eles nunca foram de falar muito.
    ...
    Tobias: Hoje eu vou tocar o sino pela última vez. Amanhã eu quero dormir até tarde.
    Lua: Eu te prometi que alguém ia te perdoar, Tobias. Eu não podia prometer isso. Me desculpa. | [softly] I promised someone would forgive you, Tobias. I'd no right to promise that. I'm sorry.
    Tobias: Tudo bem. Eu acho que hoje eu me perdoei um pouco.`),

  // ------------------------------------------------------------------------------------------------------------------------------ Firmina
  tale('firmina', 'firmina', null, `
    Firmina: Ah, não. Essa lanterna de novo?
    Ele: A senhora conhece ela?
    Firmina: Carreguei por onze meses. Eu sou a Firmina. Faço a comida e as poções daqui.
    Lua: Foram dez. | [firmly] It was ten.
    Firmina: Onze. Quem carregou fui eu.
    ? Por que a senhora desistiu?
      Firmina: Porque eu cansei de andar no escuro por causa de uma lanterna que não me contava a verdade.
      Firmina: Aqui eu tenho um fogo, uma panela e gente para reclamar da comida. Está bom para mim.
    ? O que eu preciso comprar?
      Firmina: Seiva, para quando a sua vida baixar. E frasco de luar, para quando a luz dela baixar.
      Firmina: Comida ajuda por mais tempo. Come antes da briga, não no meio.
    > Estou com fome.
      Firmina: Então senta. Ninguém resolve nada de barriga vazia.`),
  tale('firmina:outono', 'firmina', has('bosque'), `
    Firmina: Caiu uma folha dentro da minha panela!
    Ele: Desculpa.
    Firmina: Desculpa nada! É a primeira folha que termina de cair em vinte anos. Deixei na sopa, para comemorar.
    ...
    Firmina: Menino, será que você consegue parar a chuva da vila também?
    Ele: É para lá que eu vou agora.
    Firmina: A minha tia mora lá. Se você conseguir, eu faço comida para você pelo resto da vida.`),
  ...asked('galhada', 'firmina', `
    Firmina: Eu vou fazer um caldo especial, e me falta ponta de chifre de cervo.
    Ele: Chifre?
    Firmina: Moído, dá uma força danada. Os cervos daqui têm chifre de vinte anos, do tamanho de um galho de árvore.
    Firmina: Eles ficam no pasto, perto do moinho velho. Me traz oito pontas.
    > Isso não faz mal?
      Firmina: O Bastião ficou azul uma semana. Depois passou.
    > Trago as oito.
      Firmina: Quando o cervo abaixar a cabeça, sai da frente. Ele corre em linha reta e não sabe parar.`, `
    Firmina: Oito pontas! Olha o tamanho disto.
    Ele: O cervo não gostou.
    Firmina: Eu também não ia gostar. Senta, que o caldo fica pronto rápido.
    ...
    Firmina: E aí?
    > Está bom.
      Firmina: Está ótimo! Leva um pouco para a viagem.
    > Tem gosto de chifre.
      Firmina: É o ingrediente secreto. Leva um pouco para a viagem.`),
  ...asked('espantalho', 'firmina', `
    Firmina: Muito tempo atrás eu fiz um espantalho, para a família que cuidava do outono.
    Firmina: A família morreu, e o espantalho continuou trabalhando. Ele anda, e ataca quem chega perto do templo.
    Ele: Um espantalho que anda.
    Firmina: A força do outono pegou nele também. Eu fui lá, e ele não me reconheceu.
    Firmina: Vai ao Templo Caído, do lado do lago, e faz ele parar. O serviço dele já acabou.
    > Eu vou tentar falar com ele primeiro.
      Firmina: Tenta. Mas leva a foice.
    > Ele é perigoso?
      Firmina: Ele tem um forcado e vinte anos de raiva de passarinho.`, `
    Ele: O espantalho parou.
    Firmina: Ele sofreu?
    Ele: Não. Eu disse que o trabalho tinha acabado, e ele sentou.
    ...
    Firmina: Obrigada. Este botão que você trouxe era o olho dele. Fui eu que costurei.
    Firmina: Fica com ele. Ele ia gostar de continuar vigiando alguma coisa.`),
  ...asked('lavadeira', 'firmina', `
    Firmina: A chuva da vila parou, e a minha tia ainda não apareceu.
    Ele: Onde ela mora?
    Firmina: No portão do sul. Ela lavava a roupa da vila inteira.
    Firmina: No dia em que eu fui embora, ela estava com um lençol manchado. Disse: só falta este, e eu vou com você.
    Firmina: Eu não esperei. Isso faz nove anos.
    ...
    Firmina: Vai ver como ela está? Eu não tenho coragem.`, `
    Ele: Ela ainda estava lavando o mesmo lençol.
    Firmina: E a mancha?
    Ele: Já tinha saído fazia tempo. Ela não percebeu.
    ...
    Firmina: Eu devia ter esperado. Cinco minutos. Só cinco minutos.
    > A culpa não é sua.
      Firmina: Eu sei. Mas hoje eu vou chorar um pouco e botar a culpa na cebola.
    > Ela já pode descansar.
      Firmina: Pode. Ela merecia, coitada. Obrigada por ir no meu lugar.`),
  ...asked('nascente', 'firmina', `
    Firmina: Olha o que veio no balde do poço.
    Ele: É um dente. Do tamanho da minha mão.
    Firmina: E eu já tinha feito a sopa com essa água!
    Lua: A água do poço vem do fundo da Cisterna. Tem um bicho enorme morando lá. | The well water comes from the bottom of the Cistern. There's an enormous creature living down there.
    Firmina: Você sabia e não falou nada?
    Lua: Você nunca perguntou. | [innocently] You never asked.
    Firmina: Desce lá e resolve isso, menino. Enquanto ele estiver na água, você não machuca ele. Tem que esvaziar a bacia.`, `
    Ele: Era um leviatã. Já resolvi.
    Firmina: Deixa eu provar a água. Perfeita! Sem gosto de ferro.
    > Então eu posso tomar a sopa?
      Firmina: A de hoje pode. A de ontem eu joguei fora, e você não conta para ninguém.
    > E o dente?
      Firmina: Vou pendurar na parede. Quem reclamar da comida olha para ele.`),

  // ------------------------------------------------------------------------------------------------------------------------------- Mirela
  tale('mirela', 'mirela', null, `
    Mirela: Deixa eu adivinhar. Você achou a lanterna na estrada, estava escuro, e você pegou.
    Ele: Foi isso mesmo.
    Mirela: Comigo foi igual. Eu sou a Mirela. Faço joias: anéis e amuletos que ajudam na luta.
    ? Você também carregou ela?
      Mirela: Carreguei, e vendi. Três vezes. Ela sempre volta.
      Lua: Os compradores eram horríveis. | [haughty] The buyers were dreadful.
      Mirela: Eu tive que devolver o dinheiro de todos eles. Nunca mais vendo coisa que fala.
    ? Como eu consigo uma joia?
      Mirela: Com moeda e material. Me traz o que os bichos deixam cair: presa, chifre, retalho. Eu transformo.
    > Vou dar uma olhada.
      Mirela: Fica à vontade. Olhar é de graça.`),
  tale('mirela:promessa', 'mirela', has('chuva'), `
    Mirela: Me conta uma coisa. O que a lanterna prometeu para você?
    Ele: Que lá no topo ela solta a minha mão, e eu volto a cortar trigo.
    Mirela: Só isso? Para mim ela prometeu um ducado. Eu ia ser duquesa!
    Mirela: Para o Tobias, ela prometeu perdão. Para uma guerreira chamada Berta, disse que ela ia salvar o mundo.
    Ele: Para cada um ela diz uma coisa.
    Mirela: Ela diz o que a pessoa quer ouvir.
    Ele: E o que ela quer?
    Mirela: Essa é a pergunta certa. Fala com a Celeste, na igreja. Ela sabe, e não conta para ninguém.`),
  ...asked('brasa', 'mirela', `
    Mirela: Os cervos do pasto têm fogo na ponta do chifre, não têm?
    Ele: Têm. Um deles me queimou.
    Mirela: Esse fogo não apaga nunca. Com três brasas dele, eu faço um amuleto que deixa os seus golpes mais fortes.
    > Quanto você paga?
      Mirela: Duzentas moedas. E o amuleto fica à venda para você.
    > Três brasas. Combinado.
      Mirela: Nem todo cervo tem uma. Vai derrubando que aparece.`, `
    Mirela: As três! Põe aqui na minha mão.
    Ele: Vai queimar.
    Mirela: Eu trabalho com ouro derretido há vinte e seis anos. Não tenho mais nada para queimar nos dedos.
    ...
    Mirela: Aqui está o seu dinheiro. E o amuleto já está na vitrine.`),
  // A irmã que ficou do outro lado do cerco.
  ...asked('carta', 'mirela', `
    Mirela: Você vai para o leste algum dia?
    Ele: Posso ir. O que tem lá?
    Mirela: Uma cidade. A Cidade do Vapor. Eu nasci nela.
    Mirela: Saí para vender numa feira, e naquela semana um exército cercou tudo. Faz trinta anos. A minha irmã ficou lá dentro.
    Mirela: Eu escrevi uma carta. Você entrega para a Zulmira? A estrada sai da estrada do sul, antes da vila.
    > E se ela não estiver mais lá?
      Mirela: Aí você me traz a carta de volta, e eu vendo o papel.
    > Eu entrego. Quanto você vai me cobrar?
      Mirela: Nada. Vai logo, antes que eu mude de ideia.`, `
    Mirela: E então? Você achou a cidade?
    Ele: Achei. E entreguei a carta. Ela está bem.
    Ele: Mandou dizer que casou, que ficou viúva e que o jornal vai bem. Nessa ordem.
    ...
    Mirela: Ela sempre põe a notícia ruim no meio.
    > Ela disse que um dia vem.
      Mirela: Então eu vou guardar o melhor anel. Emprestado, claro.
    > Você podia ir com o próximo carregamento.
      Mirela: Trinta anos. Eu nem sei o que se leva para uma irmã depois de trinta anos.
    Mirela: Obrigada. Toma, e não conta para ninguém que eu dei alguma coisa de graça.`),
  ...asked('gota', 'mirela', `
    Mirela: Um cliente me jurou que, perto da vila, a água da chuva para no pelo dos bichos e não cai mais.
    Ele: É verdade. Eu vi. A gota fica parada no ar.
    Mirela: Eu quero quatro dessas gotas, para fazer um anel.
    Ele: Como é que eu carrego uma gota de água?
    Mirela: No bolso. Se ela não cai, também não molha.`, `
    Mirela: Quatro gotas. Que coisa linda.
    Ele: Eu virei de cabeça para baixo, e elas não caem.
    Mirela: Vinte e seis anos fazendo joia, e a mais bonita que já passou por esta mesa é água.
    Lua: Eu passei por essa mesa três vezes. | [offended] I crossed that table three times.
    Mirela: Você eu vendi.`),
  ...asked('eira', 'mirela', `
    Mirela: Eu preciso te pedir uma coisa, e tenho vergonha.
    Ele: Pode falar.
    Mirela: Vinte anos atrás eu contratei vinte homens para uma colheita. Eles cortaram, ensacaram e ficaram esperando a minha carroça.
    Mirela: O outono travou no meio, os cavalos não quiseram entrar lá, e eu fui deixando para depois.
    Mirela: Eles morreram esperando. Continuam lá, em fila.
    ...
    Mirela: Vai até eles e encerra isso. É no campo entre o trigal e a mina.
    > Por que você nunca foi buscar?
      Mirela: Depois de um mês, deu vergonha. Depois de um ano, já não deu mais.
    > Eu também trabalho por dia. Eu também ia esperar.
      Mirela: Eu sei. É por isso que eu pedi para você.`, `
    Ele: Os vinte estão descansando. Os sacos ainda estavam empilhados.
    Mirela: Quantos sacos?
    Ele: Duzentos e doze.
    Mirela: Era exatamente o que estava no contrato. Eles fizeram tudo certo.
    ...
    Mirela: Toma. É o pagamento deles. Você é o único ceifeiro que eu ainda posso pagar.`),
  ...asked('medula', 'mirela', `
    Mirela: Segura isto aqui. Com força.
    Ele: Está puxando para cima!
    Mirela: É osso de gigante. Ele flutua. Os gigantes moram no Pomar Suspenso, nos terraços de cima.
    Mirela: Me traz seis medulas, e eu faço o amuleto mais forte que você já viu.
    Ele: E como eu trago isso sem sair voando?
    Mirela: Com pedra no bolso.`, `
    Mirela: Amarra na mesa! Não, na mesa não. Na bigorna do Bastião!
    Ele: A bigorna está saindo do chão.
    Mirela: Bastião!
    ...
    Mirela: Pronto. Agora senta em cima dela e me deixa trabalhar.`),

  // ------------------------------------------------------------------------------------------------------------------------------ Bastião
  tale('bastiao', 'bastiao', null, `
    Bastião: É você que está com a lanterna? Eu sou o Bastião. Faço armaduras.
    Ele: Você também carregou ela.
    Bastião: Um inverno. Ela me prometeu que eu ia fazer a melhor espada do mundo.
    Lua: E você me deixou dentro da forja o inverno inteiro! | [indignant] And you left me inside the forge the entire winter!
    Bastião: Acendia que era uma beleza.
    ? E a espada?
      Bastião: Entortou. Eu sou bom é de armadura.
    ? Que armadura você me indica?
      Bastião: A que você puder pagar. Qualquer uma é melhor do que essa roupa, que não segura nem vento.
    > Que material você precisa?
      Bastião: Couro, placa, metal. O que você tirar dos inimigos e achar que é lixo, me traz.`),
  tale('bastiao:foice', 'bastiao', has('bosque'), `
    Bastião: Deixa eu ver essa foice.
    Ele: Ela corta pedra e corta osso. Só não corta mais trigo.
    Bastião: É a luz da lanterna. Passa para a ferramenta de quem carrega. No meu martelo foi igual.
    Ele: E como você fez para voltar ao normal?
    Bastião: Larguei a lanterna. Fiquei uns meses sem usar a luz para nada, e ela desgrudou sozinha.
    ...
    Ele: Então dá para largar sem subir a torre.
    Lua: Eu ia te contar. | [caught] I was going to tell you.
    ? Quando?
      Lua: Quando você não quisesse mais largar. | [small voice] When you didn't want to any more.
    > Eu vou continuar.
      Bastião: Foi o que todo mundo disse. Boa sorte, rapaz.`),
  ...asked('couro', 'bastiao', `
    Bastião: Eu quero fazer um casaco de verdade para você. Preciso de quatro couros de urso.
    Ele: Onde tem urso?
    Bastião: No barranco, antes da mina. Toma cuidado, que eles estão de mau humor.
    > Por quê?
      Bastião: Urso dorme no inverno, e o inverno não chega. Estão há vinte anos sem dormir.
    > Quatro couros. Combinado.
      Bastião: Quando ele ficar de pé, sai de perto. O golpe vem logo depois.`, `
    Bastião: Couro bom, bem grosso. Levanta os braços, que eu vou tirar a medida.
    Ele: Está crescendo musgo nele.
    Bastião: O musgo fica. Ajuda a segurar pancada.
    ...
    Bastião: Pronto. Já pode comprar quando quiser.`),
  ...asked('cerne', 'bastiao', `
    Bastião: É verdade que as árvores da mata dos druidas estão andando?
    Ele: É. Andam devagar, mas andam.
    Bastião: Madeira que anda não quebra, ela dobra. Dá uma armadura leve e forte. Me traz oito cascas.
    Bastião: E amarra bem, que elas fogem.
    > As cascas fogem?
      Bastião: Meu avô dizia que sim. Ninguém acreditava nele.
    > Oito cascas, bem amarradas.
      Bastião: Dá dois nós.`, `
    Ele: Eu trouxe oito. Agora só estou vendo sete.
    Lua: A outra está saindo pela porta. | [calmly] It's leaving by the door.
    Bastião: Segura!
    ...
    Bastião: Peguei. Vou pregar na parede. E não é que o meu avô tinha razão?`),
  ...asked('veio', 'bastiao', `
    Bastião: Olha esta lasca. Os mineiros me venderam como ferro, mas não é ferro. Ela acabou com a minha lima.
    Ele: De onde eles tiraram?
    Bastião: Do fundo da mina. Tinha uma raiz fechando a descida, mas ela deve ter secado quando o outono acabou.
    Bastião: O nome disso é adamantita. Me traz três lascas, e eu faço a armadura mais dura que existe.
    > Tem mais alguma coisa lá embaixo?
      Bastião: Os mineiros diziam que a parede do fundo era quente. Mineiro bebe muito, eu não liguei.
    > Vou descer.
      Bastião: Leva luz. Quer dizer, você já tem.`, `
    Bastião: Três lascas de adamantita! Põe aqui, com cuidado.
    Ele: Eu achei a parede quente. Não é uma parede.
    Bastião: É o quê?
    Ele: Um bicho dormindo. Do tamanho de uma casa.
    ...
    Bastião: Eu vou fingir que não ouvi isso.`),
  ...asked('geada', 'bastiao', `
    Bastião: Os ursos do Passo são brancos, e o couro deles não congela nunca. Eu quero descobrir por quê.
    Bastião: Me traz duas lascas de geada. Os bichos de lá têm isso no pelo.
    Lua: Leva um casaco. | Take a coat.
    Bastião: Ele está com o meu casaco.
    Lua: Por isso mesmo. | That's why.`, `
    Bastião: Põe a mão aqui. Está sentindo?
    Ele: Está quente por dentro.
    Bastião: O bicho esconde o calor dentro do pelo, para ninguém cobrar. Esperto.
    Bastião: Vou fazer um manto igual. Você vai suar.`),
  ...asked('toca', 'bastiao', `
    Bastião: Preciso de mais couro branco. Dez ursos.
    Ele: Dez?
    Bastião: Eles dormem juntos numa toca, a oeste do Campo Branco.
    ...
    Bastião: Antes de começar, olha se tem filhote. Se tiver, volta sem nada. Eu digo que acabou a linha.`, `
    Bastião: Tinha filhote?
    Ele: Não tinha. Eu olhei duas vezes.
    Bastião: Ainda bem.
    ...
    Bastião: Então me dá esse couro, que eu tenho trabalho.`),
  ...asked('coracao', 'bastiao', `
    Bastião: Meu avô contava que fugiu de uma árvore com pernas, e que perdeu uma bota na corrida.
    Ele: E era verdade?
    Bastião: A família inteira ria dele. Eu também ria.
    ...
    Bastião: Hoje de manhã eu achei a bota. Na beira da mata, com raiz crescendo dentro.
    Bastião: Vai até o Coração da Mata e vê se essas árvores existem. Derruba dez.
    Lua: Ele me carregou, o seu avô. Um verão inteiro. | [softly] He carried me, your grandfather. One summer.
    Bastião: Ele dizia isso também. Ninguém acreditou.`, `
    Ele: Elas existem. Têm duas pernas, e as mais novas correm.
    Bastião: Então ele falou a verdade a vida inteira.
    ...
    Bastião: Vou pendurar a bota na parede. Quem perguntar vai ouvir a história toda.
    > Conta para mim.
      Bastião: Puxa o banco.
    > Ele ia gostar de saber disso.
      Bastião: Ia. Ia dizer: eu avisei.`),
  ...asked('escamas', 'bastiao', `
    Bastião: Me disseram que tem gente com escama morando na Cisterna.
    Ele: São os atlantes. Moravam no riacho, antes de alguém enterrar o riacho com eles dentro.
    Bastião: Escama não enferruja. Com doze, eu faço uma armadura que nem água estraga.
    ...
    Bastião: Se algum deles quiser conversar em vez de lutar, você conversa.`, `
    Bastião: Algum deles quis conversar?
    Ele: Nenhum.
    Bastião: Se enterrassem a minha casa comigo dentro, eu também não ia querer.
    ...
    Bastião: Vou caprichar nesta. É o mínimo.`),

  // ---------------------------------------------------------------------------------------------------------------------------------- Noa
  tale('noa', 'noa', null, `
    Noa: Oi! Eu sou Noa. Posso encostar o ouvido na lanterna?
    Lua: Não. | [flatly] No.
    Noa: Ela sempre diz não. É que uma vez eu desmontei ela, para ver como funcionava.
    Ele: E como funciona?
    Noa: Não sei! Quando montei de novo, sobrou uma peça. Eu guardo até hoje.
    Lua: Eu quero essa peça de volta. | [indignant] I want that piece back.
    ? O que você faz aqui?
      Noa: Encaixes. São pedras que vão no cabo da foice e mudam os seus golpes. Cabem duas.
    > Prazer, Noa.
      Noa: O prazer é todo do meu ouvido.`),
  tale('noa:outono', 'noa', has('bosque'), `
    Noa: A lanterna está diferente. O barulho dela ficou mais forte.
    Ele: Ela guardou a força do outono.
    Noa: Sabe o que parece? Um lampião quando a gente enche de óleo.
    Lua: Que bobagem. | [too quickly] What nonsense.
    Noa: Eu só falei do barulho.`),
  ...asked('galope', 'noa', `
    Noa: Eu estou fazendo uma pedra nova para a foice. Ela deixa o golpe mais pesado, como o de quem vem correndo.
    Ele: E o que falta?
    Noa: Presa de lobo. Seis. Lobo corre muito, e a pedra aprende com ele.
    > Pedra aprende?
      Noa: Comigo aprende.
    > Onde tem lobo?
      Noa: No covil, ao sul daqui. E no pasto, correndo atrás dos cervos.`, `
    Noa: Encosta no ouvido. Está ouvindo?
    Ele: Parece um cavalo correndo.
    Noa: Funcionou! Já pode comprar e pôr na foice.`),
  ...asked('semente', 'noa', `
    Noa: A Celeste me disse que cada druida canta com uma semente na boca.
    Ele: É verdade.
    Noa: Eu acho que a semente guarda a música. Se eu puser uma na foice, a foice canta também! Me traz três?
    Ele: E para que serve uma foice que canta?
    Noa: Não faço ideia. Não é ótimo?`, `
    Noa: Hum, hum, hum.
    Ele: Noa.
    Noa: Desculpa! A música não sai da minha cabeça.
    Lua: Hum-hum. | [humming two notes] Hm-hmm.
    Noa: Olha, pegou nela também!`),
  ...asked('dragao', 'noa', `
    Noa: Sabe a lasca de adamantita do Bastião? Eu encostei o ouvido nela. Ela bate.
    Ele: Bate como?
    Noa: Como um coração. Bem devagar, uma vez por minuto.
    Ele: No fundo da mina tem um bicho dormindo.
    Noa: É um dragão. Os mineiros cavaram três anos nas costas dele, e agora ele está acordando.
    Noa: Se ele sair de lá com raiva, o Refúgio acaba. Alguém precisa ir antes.
    Lua: As pedras do corpo dele são a armadura. Quebra as pedras primeiro. | The stones on his body are his armour. Break the stones first.`, `
    Noa: A lasca parou de bater.
    Ele: Ele está descansando.
    ...
    Noa: Eu ouvia ele todas as noites. Vou sentir falta.
    Noa: Fica com a lasca. Você chegou mais perto dele do que qualquer um.`),

  // ------------------------------------------------------------------------------------------------------------------------------ Celeste
  tale('celeste', 'celeste', null, `
    Celeste: Seja bem-vindo. Eu sou a irmã Celeste. Cuido desta igreja.
    Celeste: Boa noite para você também, Lua.
    Lua: Boa noite, irmã. | [polite] Good evening, sister.
    Ele: Com você ela é educada.
    Celeste: Nós duas tivemos uma conversa séria, uma vez.
    ? O que se faz aqui?
      Celeste: Tudo o que você derruba solta uma centelha. Traz as centelhas para mim, e você sobe de nível.
      Celeste: A cada nível, você escolhe qual golpe quer melhorar. Se errar, dá para desfazer.
    ? Você também carregou a lanterna?
      Celeste: Por uma noite só. Foi o bastante para ela me contar uma coisa, e me pedir segredo.
    > Obrigado, irmã.
      Celeste: Volta sempre. A porta não tem tranca.`),
  tale('celeste:segredo', 'celeste', (j) => has('bosque', 'chuva')(j) && j.heard.includes('cena:mirela:promessa'), `
    Ele: A Mirela me disse que você sabe o que a lanterna quer.
    Celeste: Eu sei. Ela me contou, e me pediu segredo.
    Lua: E segredo é segredo. | [firmly] And a secret is a secret.
    Celeste: Por isso eu não vou contar. Mas você pode perguntar para ela.
    Celeste: Senta numa fogueira, longe daqui, e pergunta com calma. Eu acho que ela já quer contar.
    Lua: Irmã! | [alarmed] Sister!
    Celeste: Eu não contei nada. Só disse onde perguntar.`),
  ...asked('sono', 'celeste', `
    Celeste: Os ursos do barranco. Eles estavam com raiva de você?
    Ele: Estavam cansados. Faz vinte anos que não dormem.
    Celeste: Foi o que eu pensei. Você pode dar descanso para mais seis? Eu acendo uma vela para cada um.
    ...
    Ele: Ninguém nunca me pediu isso com pena.
    Celeste: Alguém precisa ter pena deles.`, `
    Celeste: Seis velas acesas.
    Ele: Eu contei sete.
    Celeste: A sétima é para você. Para uma noite em que não conseguir dormir.
    Lua: Ele ronca. | He snores.
    Celeste: Então fica guardada.`),
  ...asked('coro', 'celeste', `
    Celeste: Está ouvindo essa música? São os druidas, na mata a oeste.
    Celeste: No fim de cada outono eles cantavam para as árvores dormirem. Quando a última folha caía, eles paravam.
    Ele: Só que o outono não acabava nunca.
    Celeste: Então eles cantaram vinte anos sem parar. As árvores enlouqueceram, e algumas saíram andando.
    Celeste: Agora o outono acabou, mas eles já não sabem parar. Eu tentei falar com eles, e não me ouviram.
    > O que eu faço?
      Celeste: Faz seis deles se calarem. É o único jeito de a mata dormir.
    > Eles são perigosos?
      Celeste: São. Eles curam uns aos outros. Começa sempre por quem está cantando.`, `
    Ele: Seis druidas pararam de cantar.
    Celeste: Eu percebi. Hoje, pela primeira vez, dá para ouvir a fonte daqui.
    ...
    Celeste: E o ronco do Bastião. Mas tudo bem.`),
  ...asked('cobrador', 'celeste', `
    Celeste: Posso ver as suas mãos? Estão quentes. Que bom.
    Ele: Por que a pergunta?
    Celeste: Quando eu tinha quatro anos, meu pai me levou para atravessar o Passo. Para passar, se pagava com calor do corpo.
    Celeste: Ele pagou por nós dois. As mãos dele nunca mais esquentaram.
    ...
    Celeste: Quem cobrava ainda está lá, no lago gelado. Chamam de Cobrador. Faz ele parar.
    Lua: Ele fica bem na frente da escadaria. A gente ia ter que passar por ele de qualquer jeito. | He's standing right in front of the stairway. We'd have had to get past him anyway.`, `
    Ele: O Cobrador parou. Ele guardava o calor de todo mundo, em brasas.
    Celeste: E o que você fez com elas?
    Ele: Eu soltei. Elas voltaram para os donos.
    ...
    Celeste: Hoje de manhã eu acordei com as mãos quentes, e não sabia por quê.
    Celeste: Era o calor do meu pai. Obrigada.`),
  ...asked('pomareiro', 'celeste', `
    Celeste: Meu pai trabalhou no Pomar, antes de ele subir para o céu.
    Celeste: Ele falava de um gigante muito velho, o Pomareiro, que ensinou todo mundo a podar.
    Ele: Ele ainda está lá em cima, trabalhando.
    Celeste: Ninguém avisou que acabou. Ele deve estar tão cansado.
    Celeste: Vai lá e faz ele descansar? E depois me conta como está o pomar.`, `
    Celeste: E o pomar, como está?
    Ele: Cheio de maçã. Cada uma do tamanho da minha cabeça.
    Celeste: E ele?
    Ele: Sentou embaixo de uma árvore e fechou os olhos.
    ...
    Celeste: Meu pai ia gostar de saber disso. Obrigada.`),
];

/** Conversa à toa, quando não há nada de novo: uma por visita, em roda, só as que cabem no momento. */
export const REFUGE_CHAT: Readonly<Partial<Record<NeighborId, readonly { readonly when?: (j: Journey) => boolean; readonly beats: ReturnType<typeof script> }[]>>> = {
  tobias: [
    { beats: script(`Tobias: Vai subir a torre hoje?\nEle: Estou pensando.\nTobias: Pensa sentado, que cansa menos.`) },
    { beats: script(`Tobias: Lá em cima ninguém fala a nossa língua.\nEle: A lanterna traduz.\nTobias: Traduz. Eu também achava.`) },
    { beats: script(`Tobias: Se você cair lá em cima, acorda aqui e tenta de novo. Eu não conto para ninguém.`) },
    { when: closed('vigilia'), beats: script(`Tobias: Hoje eu dormi até as nove.\nEle: E o sino?\nTobias: Que toque sozinho.`) },
  ],
  firmina: [
    { beats: script(`Firmina: Come antes de sair. Lá fora você não vai ter mão livre.`) },
    { beats: script(`Firmina: Uma comida e uma poção de cada vez. Se misturar mais que isso, passa mal.`) },
    { beats: script(`Firmina: Ela está se comportando?\nLua: Eu estou ouvindo. | I can hear you.\nFirmina: Eu sei. Por isso perguntei.`) },
    { when: has('chuva'), beats: script(`Firmina: A minha mão doía quando chovia na vila. Agora faz dias que não dói.`) },
  ],
  mirela: [
    { beats: script(`Mirela: Escolhe com calma. Só não aceito devolução.`) },
    { beats: script(`Mirela: Retalho, placa, ponta quebrada: traz tudo. O que para você é lixo, para mim é joia.`) },
    { beats: script(`Mirela: Você não quer vender essa lanterna?\nLua: Quarta vez, Mirela? | [wearily] A fourth time, Mirela?\nMirela: Não custa perguntar.`) },
    { when: closed('eira'), beats: script(`Mirela: Ontem eu fui até aquele campo.\nEle: E aí?\nMirela: Levei a carroça.`) },
  ],
  bastiao: [
    { beats: script(`Bastião: Armadura boa é a que deixa o braço livre. O resto é peso.`) },
    { beats: script(`Bastião: Placa rachada eu derreto e faço de novo. Pode trazer.`) },
    { beats: script(`Bastião: Se voltar amassado, eu conserto. Se não voltar, eu reclamo.`) },
    { when: closed('cerne'), beats: script(`Bastião: Aquela casca saiu da parede de novo.\nEle: E foi para onde?\nBastião: Para perto da janela. Acho que ela gosta da vista.`) },
  ],
  noa: [
    { beats: script(`Noa: Cabem duas pedras no cabo. Só duas. Eu já tentei três.\nEle: E o que aconteceu?\nNoa: Está vendo aquela mancha no teto?`) },
    { beats: script(`Noa: Cada pedra faz um barulhinho diferente. Esta aqui é triste, mas funciona muito bem.`) },
    { beats: script(`Noa: Os selos dos guardiões da torre brilham igual a ela.\nLua: Que bobagem. | [too quickly] What nonsense.\nNoa: Eu não falei com você, e você respondeu.`) },
    { when: closed('semente'), beats: script(`Noa: Hum-hum.\nEle: Noa.\nNoa: Eu sei. Eu sei.`) },
  ],
  celeste: [
    { beats: script(`Celeste: Escolhe os seus golpes sem medo. Aqui dá para desfazer.`) },
    { beats: script(`Celeste: Você tem dormido?\nEle: Um pouco.\nCeleste: E você, Lua?\nLua: Eu não durmo, irmã. | I don't sleep, sister.\nCeleste: Eu sei. Perguntei por educação.`) },
    { when: closed('cobrador'), beats: script(`Celeste: Hoje eu lavei a louça com água fria, só para sentir que estava fria.`) },
  ],
};
