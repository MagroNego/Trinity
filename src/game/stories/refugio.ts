/**
 * As conversas do Refúgio. Quem mora aqui já carregou a lanterna e desistiu: por isso sabem tanto, e por isso mentem sobre até onde foram. O que cada um
 * esconde está em `docs/historia.md`; como se escreve uma cena, em `../talk.ts`.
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
    Tobias: Fecha o portão, que o vento entra.
    Ele: Não tem portão.
    Tobias: Tinha.
    ...
    Tobias: Essa lanterna eu conheço.
    Lua: Deve ser outra. | [too quickly] Must be a different one.
    Tobias: Falava igualzinho.
    > Você já carregou ela?
      Tobias: Um tempo. Subi com ela até o quinto andar.
      Lua: Quinto. | [doubtful] The fifth.
      Tobias: Por aí.
    > Ela fala assim com todo mundo?
      Tobias: Com quem carrega. E com quem já carregou, infelizmente.
    Tobias: A escada é essa aí atrás. São dez andares. Quando quiser subir, eu abro.`),
  tale('tobias:outono', 'tobias', has('bosque'), `
    Tobias: Foi você que fez a folha cair.
    Ele: Foi.
    Tobias: Vou ter que consertar o telhado. Em vinte anos não caiu nada em cima dele.
    ...
    Tobias: Quantas dessas ela disse que precisa?
    Ele: Três.
    Tobias: Comigo eram duas.
    Lua: Eu arredondei. | [airily] I rounded.`),
  ...asked('clareira', 'tobias', `
    Tobias: Você passou pela clareira, do lado do lago?
    Ele: Passei. Tinha soldado lá.
    Tobias: Caíram e levantaram de novo?
    Ele: Levantaram.
    Tobias: Faz vinte anos que levantam.
    Tobias: Se for para aqueles lados, deita uns doze. Dura pouco, mas é um descanso.
    > Você conhecia algum?
      Tobias: Dois me devem dinheiro.
    > Por que doze?
      Tobias: Porque com vinte você não volta.`, `
    Ele: Doze.
    Tobias: Tinha um ruivo?
    > Tinha.
      Tobias: Dormiu?
      Ele: Dormiu.
      Tobias: Até que enfim. Esse reclamava de tudo.
    > Não reparei.
      Tobias: Então não tinha. Esse não parava de cantar.
    Tobias: Toma. E come alguma coisa, que a Firmina está olhando para cá.`),
  ...asked('covil', 'tobias', `
    Tobias: Ouviu os lobos essa noite?
    Ele: Ouvi.
    Tobias: Uma parte era cachorro daqui. Eu toco o sino, eles levantam a orelha e não vêm.
    Tobias: Levaram mais uma ovelha. Preciso que você vá lá. Uns quinze.
    Ele: E se algum vier com o sino?
    Tobias: Aí esse você não derruba.`, `
    Tobias: Veio algum?
    Ele: Não.
    Tobias: Eu toquei a noite inteira.
    Ele: Dava para ouvir de lá.
    ...
    Tobias: Então ouviram.
    Tobias: Obrigado. Vai dormir.`),
  ...asked('vigilia', 'tobias', `
    Tobias: Senta um pouco.
    Ele: Você nunca me mandou sentar.
    Tobias: Eu disse que subi até o quinto andar com essa lanterna.
    Lua: Tobias. | [warning, softly] Tobias.
    Tobias: Foi o terceiro. E antes disso teve outra coisa.
    ...
    Tobias: A gente era trinta e um, nos túmulos, a oeste da mata. A ordem era vigiar até o sino tocar. Só tinha uma luz, e era ela.
    Tobias: Eu disse que ia buscar ajuda e voltava antes de clarear. Levei a lanterna.
    Ele: E os outros?
    Tobias: Ficaram no escuro, esperando o sino.
    Tobias: Então eu toco. De lá não dá para ouvir, eu já medi. Toco assim mesmo.
    > Eu vou lá.
      Tobias: São trinta. Não precisa dizer quem mandou.
    > Por que você não vai?
      Tobias: Já fui quatro vezes. Chego até a cerca.
    Lua: Eu lembro do caminho. Eu mostro para ele. | [quietly] I remember the way. I'll show him.`, `
    Ele: Acabou. Os trinta.
    Tobias: Disseram alguma coisa?
    > Perguntaram se já era de manhã.
      Tobias: E você?
      Ele: Eu disse que era.
      Tobias: Fez bem.
    > Nada.
      Tobias: Nunca foram de falar muito.
    ...
    Tobias: Hoje eu toco só mais uma vez. Amanhã eu acordo tarde.
    Lua: Tobias. Três andares é bastante coisa. | [gently] Tobias. Three floors is quite a lot.
    Tobias: Cala a boca, lampião.`),

  // ------------------------------------------------------------------------------------------------------------------------------ Firmina
  tale('firmina', 'firmina', null, `
    Firmina: Ah, não. De novo?
    Ele: A gente se conhece?
    Firmina: Você, não. Ela. Eu carreguei essa aí onze meses.
    Lua: Dez. | Ten.
    Firmina: Onze, e quem carregava era eu. Você comeu?
    > Comi.
      Firmina: Quando?
      Ele: Ontem.
      Firmina: Então não comeu.
    > Não.
      Firmina: Pelo menos fala a verdade. O último dizia que sim e desmaiava na escada.
    Firmina: Esta panela ferve desde que eu cheguei. Acendi na chama dela e nunca mais apagou. Nem para lavar.
    Lua: De nada. | [pleased] You're welcome.`),
  tale('firmina:outono', 'firmina', has('bosque'), `
    Firmina: Caiu uma folha na minha panela.
    Ele: Desculpa.
    Firmina: É a primeira em vinte anos. Deixei ferver junto.
    ...
    Firmina: Foi você?
    Ele: Foi ela. Eu só carreguei.
    Lua: Finalmente alguém que conta direito. | Finally, someone who tells it properly.
    Firmina: Não acostuma ela, menino.`),
  ...asked('galhada', 'firmina', `
    Firmina: Você vai para os lados do moinho velho?
    Ele: Posso ir.
    Firmina: Então vai, que tem cervo lá com galhada de vinte anos. Cai todo outono, mas cadê que o outono acaba? Eu quero oito pontas.
    Ele: Para quê?
    Firmina: Para o caldo. Moída, engrossa.
    > Isso faz mal?
      Firmina: Todo mundo aqui comeu. Olha em volta, está todo mundo vivo.
      Lua: O Bastião ficou azul uma semana. | Bastião was blue for a week.
      Firmina: Azulado.
    > Oito. Está bem.
      Firmina: Das grandes. Ponta fina amarga.`, `
    Firmina: Deixa eu ver. Olha que beleza, esta aqui tem uns vinte outonos.
    Ele: O cervo não gostou.
    Firmina: Eu também não ia gostar. Senta, que já sai.
    ...
    Firmina: E aí?
    > Está bom.
      Firmina: Está ótimo. Repete.
    > O que tem dentro?
      Firmina: Você quer saber ou quer repetir?
      Ele: Repetir.`),
  ...asked('espantalho', 'firmina', `
    Firmina: Você sabe costurar?
    Ele: Saco de grão.
    Firmina: Serve. Eu fiz um espantalho, faz tempo, para a família do trigo. Ficou tão bem feito que eles morreram e ele continuou trabalhando.
    Ele: Um espantalho.
    Firmina: Está no templo caído, espantando quem passa. Tem um forcado. Eu não pus forcado nenhum, isso é coisa dele.
    Firmina: Alguém precisa avisar que acabou. Eu fui lá e ele não me reconheceu.
    > Eu aviso.
      Firmina: Fala alto. A orelha eu fiz de feltro.
    > E se ele não aceitar?
      Firmina: Aí você faz o que faz com os outros. Mas avisa primeiro.`, `
    Firmina: Avisou?
    Ele: Avisei. Ele não parou na hora.
    Firmina: Não ia parar. É teimoso, puxou a mim.
    Ele: Isto estava com ele.
    ...
    Firmina: O olho! Procurei tanto o par desse botão. O outro era do meu casaco.
    Firmina: Fica com ele. No casaco eu já pus de madeira.`),
  ...asked('lavadeira', 'firmina', `
    Firmina: A chuva da vila parou, não parou?
    Ele: Parou.
    Firmina: E ela continua lavando.
    Ele: Quem?
    Firmina: Minha tia. Lá no portão do sul. Lavava a roupa da vila inteira.
    Firmina: Quando eu fui embora ela estava com um lençol na mão. Disse que era só terminar aquele e vinha atrás de mim.
    ...
    Firmina: Vai lá por mim. Se eu for, eu acabo pegando a outra ponta do lençol.`, `
    Firmina: Era o lençol?
    Ele: Era.
    Firmina: E a mancha?
    > Já tinha saído.
      Firmina: Então ela podia ter vindo.
    > Não tinha mancha nenhuma.
      Firmina: Eu disse isso para ela, na época.
    ...
    Firmina: Me ajuda aqui com a panela, que hoje está pesada.`),
  ...asked('nascente', 'firmina', `
    Firmina: Segura isto.
    Ele: É um dente.
    Firmina: Veio no balde. Eu já tinha feito a sopa com aquela água.
    Ele: A gente tomou aquela sopa.
    Firmina: Tomou, e estava boa. Mas eu quero saber de que boca saiu.
    Lua: Essa água vem de baixo da cisterna. Passa um ralo, passa umas casas, e aí fica fundo. | That water comes from under the cistern. Past a drain, past some houses, and then it gets deep.
    Firmina: Onze meses comigo e você nunca me disse isso.
    Lua: Dez. E você nunca perguntou. | Ten. And you never asked.`, `
    Firmina: Prova a água.
    Ele: Normal.
    Firmina: Sem gosto de ferro. Quanto ele media?
    > Daqui até a igreja.
      Firmina: E era bravo?
      Ele: Estava com fome.
      Firmina: Isso eu entendo.
    > Você não ia acreditar.
      Firmina: Eu fiquei com o dente, menino. Eu fiz a conta.`),

  // ------------------------------------------------------------------------------------------------------------------------------- Mirela
  tale('mirela', 'mirela', null, `
    Mirela: Deixa eu adivinhar. Estava no chão, acesa, e você teve pena.
    Ele: Estava escuro.
    Mirela: Comigo também. Já vendi essa lanterna três vezes. Bom preço, nas três.
    Ele: E ela está aqui.
    Mirela: Ela sempre está aqui. Devolvi o dinheiro de dois. O terceiro morreu antes de reclamar.
    Lua: De velhice. Conta a história inteira. | Of old age. Tell the whole story.
    Mirela: De velhice. Quer ver um anel?`),
  tale('mirela:promessa', 'mirela', has('chuva'), `
    Mirela: O que foi que ela te prometeu?
    Ele: Que eu devolvo isto lá em cima e volto a cortar trigo.
    Mirela: Só isso? Para mim foi um reino.
    Lua: Um ducado. | [correcting] A duchy.
    Mirela: Para o Tobias, perdão. Para a de branco, lá na escadaria, ela disse que era o destino.
    Ele: Que mulher de branco?
    Mirela: Você vai conhecer. Essa acreditou.`),
  ...asked('brasa', 'mirela', `
    Mirela: A Firmina me disse que tem brasa na ponta daquelas galhadas.
    Ele: Tem. Queima.
    Mirela: Queimou você. Três dessas e eu faço um amuleto que vale uma casa.
    Ele: E quanto eu ganho?
    Mirela: Gostei. Os outros só perguntam no fim. Duzentas moedas, e a peça passa a estar à venda.
    > Fechado.
      Mirela: Não assopra no caminho, que apaga.
    > Duzentas e cinquenta.
      Mirela: Duzentas, e eu esqueço que você pediu.
      Lua: Ela já vendeu a minha alça. | [wounded] She once sold my handle.
      Mirela: Era cobre. E você ficou mais leve.`, `
    Mirela: Põe na minha mão.
    Ele: Vai queimar.
    Mirela: Põe.
    ...
    Mirela: Morna. Ourives não tem mais nada para queimar nos dedos.
    Mirela: Aqui está o seu, contado. Pode contar de novo, eu não me ofendo.
    > Eu confio em você.
      Mirela: Não faça isso.
    > Uma, duas, três...
      Mirela: Muito bem.`),
  ...asked('gota', 'mirela', `
    Mirela: Você já viu água parada no ar?
    Ele: Perto da vila. No pelo dos bichos.
    Mirela: Então é verdade. Um freguês me jurou, e eu dei desconto por pena. Quero quatro gotas.
    Ele: Como se carrega isso?
    Mirela: Não faço ideia. Num frasco. No bolso. Se chegarem aqui, eu pago.`, `
    Mirela: Vira de cabeça para baixo.
    Ele: Já virei.
    Mirela: E não cai.
    ...
    Mirela: Vinte e seis anos de ofício, e a coisa mais bonita que passou por esta mesa é água.
    Lua: Eu passei por essa mesa três vezes. | [offended] I crossed that table three times.
    Mirela: Você eu vendi.`),
  ...asked('eira', 'mirela', `
    Mirela: Eu tenho uma conta antiga para acertar, e é chata.
    Ele: Com quem?
    Mirela: Vinte homens. Contratei para uma colheita e paguei adiantado. Ceifaram, bateram, ensacaram. Aí era eu que tinha que mandar a carroça.
    Ele: E não mandou.
    Mirela: O outono parou no meio. Cavalo nenhum entrava lá. Depois passou um mês, depois um ano, e aí fica ruim aparecer.
    ...
    Mirela: Continuam na eira, esperando. Derruba os vinte. O contrato venceu, e fui eu que não avisei.
    > O que eu digo a eles?
      Mirela: Que a carroça quebrou.
    > Eu trabalho por diária. Eu também ia esperar.
      Mirela: Eu sei. Foi por isso que pedi a você.`, `
    Mirela: Os vinte?
    Ele: Os vinte. Os sacos estavam empilhados direitinho.
    Mirela: Você contou os sacos?
    > Duzentos e doze.
      Mirela: Era o que estava no contrato.
    > Não contei.
      Mirela: No contrato eram duzentos e doze. Não deve faltar nenhum.
    ...
    Mirela: Vou escrever "entregue". Obrigada.`),
  ...asked('medula', 'mirela', `
    Mirela: Segura isto um instante. Com força.
    Ele: Está puxando para cima.
    Mirela: Osso de gigante. Comprei um pedaço do tamanho de uma unha, e ele furou o meu telhado. Quero seis.
    Ele: Onde tem gigante?
    Mirela: No pomar, acima do mirante. Estão lá desde que o chão subiu, e dizem que continuam colhendo.
    Lua: Colhem e põem no cesto. Ninguém vai buscar o cesto. | They pick it and put it in the basket. Nobody comes for the basket.
    Mirela: Esses não fui eu que contratei.`, `
    Mirela: Amarra na mesa. Na mesa não, na bigorna do Bastião.
    Ele: A bigorna está andando.
    Mirela: Bastião!
    ...
    Mirela: Pronto. Agora senta em cima e me deixa trabalhar.`),

  // ------------------------------------------------------------------------------------------------------------------------------ Bastião
  tale('bastiao', 'bastiao', null, `
    Bastião: Quanto tempo você tem com essa foice?
    Ele: Nove colheitas.
    Bastião: Dá para ver. O cabo é bom. Do resto eu não vou falar nada.
    Bastião: A lanterna pode deixar na mesa. Só não perto do carvão.
    Lua: Ele me deixou um inverno inteiro dentro da forja. | He kept me inside the forge for an entire winter.
    Bastião: Acendia que era uma beleza.
    Lua: Fiquei com fuligem até a primavera. | I had soot on me until spring.
    Bastião: E nem teve primavera.`),
  tale('bastiao:foice', 'bastiao', has('bosque'), `
    Bastião: Mostra a lâmina.
    Ele: O que foi?
    Bastião: Você ainda corta trigo com isto?
    Ele: Tentei. Ele murcha antes de eu encostar.
    Bastião: Comigo foi o martelo. Pregava um prego e a tábua brotava.
    Ele: E como você resolveu?
    Bastião: Larguei a lanterna e comprei outro martelo.
    > Então é só eu largar?
      Lua: Pode tentar. | [amused] You can try.
      Bastião: Eu tentei onze vezes. Na última ela já não quis voltar.
      Lua: Você ronca, Bastião. | You snore, Bastião.
    > Eu gosto desta foice.
      Bastião: Aí é mais difícil.`),
  ...asked('couro', 'bastiao', `
    Bastião: Esse casaco não segura nem vento.
    Ele: Segurou até aqui.
    Bastião: Isso foi sorte. Lá na barranca tem urso que não dorme faz vinte anos. Traz quatro peles, que eu te faço uma coisa decente.
    > Urso que não dorme?
      Bastião: Eles dormem no inverno, e o inverno não vem. Já passou uma noite em claro? Então.
    > Quatro. Mais alguma coisa?
      Bastião: Volta com os dois braços. Eu meço a manga em você.`, `
    Bastião: Vira de costas. Levanta o braço. O outro.
    Ele: Voltei com os dois.
    Bastião: Estou vendo. Este couro é bom, grosso, com o musgo ainda vivo.
    Ele: Dá para tirar o musgo?
    Bastião: Dá para tirar você da loja.`),
  ...asked('cerne', 'bastiao', `
    Bastião: A Celeste me contou das árvores que andam.
    Ele: Andam devagar.
    Bastião: Madeira que anda não racha, ela dobra. Quero oito cascas, para tirar o miolo.
    Bastião: E amarra bem. Dizem que ela volta sozinha para o mato.
    > Quem diz?
      Bastião: Meu avô. Ninguém acreditava em nada que ele falava.
    > Amarro com o quê?
      Bastião: Você é da roça. Inventa.`, `
    Bastião: Cadê a oitava?
    Ele: Estava aqui.
    Lua: Está saindo pela porta. | [calmly] It's leaving by the door.
    Bastião: Segura!
    ...
    Bastião: Pronto. Preguei. Se amanhã ela estiver do outro lado da parede, eu cobro aluguel.`),
  ...asked('veio', 'bastiao', `
    Bastião: Passa a lima nisto aqui.
    Ele: A lima ficou lisa.
    Bastião: É a segunda que eu perco. Os mineiros me venderam como ferro. Eu paguei como ferro, e agora não sei se fico bravo ou se acendo uma vela.
    Bastião: Cavaram três anos atrás do tal do outono, seguindo uma raiz. Agora ela deve ter secado. Se der para descer, traz três.
    Ele: Disseram de onde tiraram?
    Bastião: Do fundo. Que a parede era quente. Mineiro bebe muito, eu não liguei.`, `
    Bastião: Três. Põe com cuidado. Com cuidado, eu disse.
    Ele: A parede era quente mesmo.
    Bastião: E era o quê?
    > Um bicho.
      Bastião: Eu martelei um bicho?
      Ele: Um pedaço.
      Bastião: Eu achando que o ferro gemia por causa do frio.
    > Melhor não saber.
      Bastião: Concordo.
    Bastião: Vou precisar de outra bigorna.`),
  ...asked('geada', 'bastiao', `
    Bastião: No Passo os ursos são brancos, e o couro deles não endurece no gelo. Eu quero saber por quê.
    Ele: E como eu descubro?
    Bastião: Você não descobre nada. Você traz duas lascas de geada, e quem descobre sou eu.
    Lua: Leva um casaco. | Take a coat.
    Bastião: Ele está com o meu casaco.
    Lua: Por isso. | That's why.`, `
    Bastião: Encosta a mão. Sentiu?
    Ele: Está quente.
    Bastião: O bicho guarda o calor dentro do fio. Passaram anos cobrando calor de quem cruzava lá em cima, e ele aprendeu a esconder.
    Bastião: Vou te fazer um manto. Você vai suar.`),
  ...asked('toca', 'bastiao', `
    Bastião: Preciso de mais couro branco.
    Ele: Quantos?
    Bastião: Dez. Tem um buraco onde eles dormem empilhados, o maior embaixo.
    ...
    Bastião: Tem filhote lá?
    Ele: Não sei.
    Bastião: Olha antes. Se tiver, volta sem couro, que eu digo que acabou a linha.`, `
    Bastião: Tinha filhote?
    Ele: Não tinha.
    Bastião: Olhou direito?
    Ele: Duas vezes.
    Bastião: Está bem. E estão dormindo?
    Ele: Agora estão.
    Bastião: Era isso que eu queria saber. Deixa o couro aí em cima.`),
  ...asked('coracao', 'bastiao', `
    Bastião: Olha o que apareceu na cerca hoje.
    Ele: Uma bota.
    Bastião: Do meu avô. Ele dizia que correu de uma árvore de duas pernas até perder a bota. Contou isso cinquenta anos, e a família inteira ria.
    ...
    Bastião: Eu ria também.
    Bastião: Vai ver se elas existem. Derruba dez, que é para eu ter certeza.
    Lua: Ele me carregou, o seu avô. Um verão. | [softly] He carried me, your grandfather. One summer.
    Bastião: Ele dizia. Também ninguém acreditou.`, `
    Ele: Existem. Dez.
    Bastião: De duas pernas?
    Ele: Duas. E as novas correm.
    Bastião: Velho danado.
    Bastião: Vou pôr a bota na parede. Quem perguntar, eu conto a história inteira, com as partes que ele exagerava.
    > Quais partes ele exagerava?
      Bastião: Pelo jeito, nenhuma.
    > Conta para mim.
      Bastião: Puxa o banco.`),
  ...asked('escamas', 'bastiao', `
    Bastião: Você desceu naquela cisterna.
    Ele: Desci.
    Bastião: E tem gente de escama.
    Ele: Tem.
    Bastião: Escama não enferruja. Doze me bastam.
    ...
    Bastião: É verdade que enterraram o riacho com eles dentro?
    Ele: É.
    Bastião: Se algum quiser conversar em vez de brigar, você conversa.`, `
    Bastião: Quiseram conversar?
    Ele: Ninguém quis.
    Bastião: Eu também não ia querer.
    ...
    Bastião: Molha aqui e encosta o ouvido. Parece que tem alguém nadando longe.`),

  // ---------------------------------------------------------------------------------------------------------------------------------- Noa
  tale('noa', 'noa', null, `
    Noa: Posso? Só encostar o ouvido.
    Lua: Não. | [flatly] No.
    Noa: Ela diz não, mas deixa. Olha só, está zumbindo mais grave.
    Ele: Isso é ruim?
    Noa: Não sei. Eu desmontei ela uma vez, montei de novo e sobrou uma peça. Desde aquele dia ela esquece umas coisas.
    Lua: Que coisas? | What things?
    Noa: Está vendo?`),
  tale('noa:outono', 'noa', has('bosque'), `
    Noa: Ela engordou.
    Lua: Como é? | [indignant] I beg your pardon?
    Noa: O zumbido. Está cheio. Parece a forja depois que o Bastião põe carvão.
    Ele: Ela disse que é um dom.
    Noa: Pode ser. Para a forja, o carvão também é.`),
  ...asked('galope', 'noa', `
    Noa: Põe esta pedra no ouvido. O que você ouve?
    Ele: Nada.
    Noa: Exato, está parada. Agora esta.
    Ele: Nada também.
    Noa: É que você escuta mal, mas esta está correndo. Falta afinar. Para afinar eu preciso de seis dentes de lobo.
    > Por que de lobo?
      Noa: Porque lobo corre. Se eu usar dente de vaca, a pedra fica mastigando.
    > Você está inventando isso.
      Noa: Estou descobrindo. De fora parece igual.`, `
    Noa: Espera. Espera. Agora.
    Ele: Um casco.
    Noa: Você ouviu!
    Ele: Ouvi um cavalo.
    Noa: Não tem cavalo no Refúgio desde que eu nasci.`),
  ...asked('semente', 'noa', `
    Noa: A Celeste disse que eles cantam com uma semente na boca.
    Ele: Cantam.
    Noa: Traz três. Pedra guarda movimento, e eu acho que semente guarda voz. Se for isso, dá para prender uma no cabo da foice.
    Ele: E para que serve?
    Noa: Ainda não sei. Não é ótimo?
    Lua: Não assobia perto delas. Elas aprendem. | Don't whistle near them. They learn.`, `
    Noa: Hum, hum, hum-hum.
    Ele: Noa.
    Noa: Desculpa. Ela pegou o meu tom, eu peguei o dela, e agora ninguém solta.
    Lua: Hum-hum. | [humming two notes] Hm-hmm.
    Noa: Lanterna também pega!
    Lua: Eu estava limpando o vidro. | [caught] I was clearing my glass.`),
  ...asked('dragao', 'noa', `
    Noa: A lasca do Bastião bate.
    Ele: Bate em quê?
    Noa: Bate. Tum. Aí espera um minuto inteiro. Tum. É um coração com muita calma.
    Ele: Eu vi a parede. Ela respirava.
    Noa: E tem picareta cravada nela faz vinte anos. Quando esse bicho acordar, vai acordar mal.
    Lua: As pedras seguram ele inteiro. Quebra as pedras. | The stones are holding him together. Break the stones.
    Noa: Como você sabe?
    Lua: Eu ilumino as coisas, Noa. Eu vejo. | I light things up, Noa. I see them.`, `
    Noa: Parou de bater.
    Ele: Eu sei.
    Noa: Ele sentiu?
    > Acordou, e dormiu de novo.
      Noa: Está bom. Com isso eu durmo.
    > Estava cansado.
      Noa: Dava para ouvir.
    Noa: Fica com a lasca. Eu deixava do lado da cama, para contar os minutos.`),

  // ------------------------------------------------------------------------------------------------------------------------------ Celeste
  tale('celeste', 'celeste', null, `
    Celeste: Boa noite. E boa noite para a senhora também.
    Lua: Irmã. | [polite] Sister.
    Ele: Com você ela é educada.
    Celeste: A gente teve uma conversa comprida, faz tempo. Eu estava ajoelhada na frente dela, e ela achou esquisito.
    Lua: Foi constrangedor. | It was mortifying.
    Celeste: Foi. Você já percebeu o que ela faz com quem carrega?
    Ele: A foice ficou estranha.
    Celeste: Vai ficar mais. Dá para escolher em quê. Eu vi cinco pessoas passarem por isso, então alguma coisa eu aprendi.
    Celeste: Traz o que você juntou, que a gente vê o que dá para fazer.`),
  tale('celeste:segredo', 'celeste', has('bosque', 'chuva'), `
    Ele: O que vocês duas conversaram, aquela vez?
    Celeste: Ela me pediu para não contar.
    Lua: E ela não vai. | [firmly] And she won't.
    Celeste: Não vou. Mas você pode perguntar a ela. Numa fogueira, com calma, sem ninguém ouvindo.
    Lua: Irmã. | [polite] Sister.
    Celeste: Eu não contei nada. Eu disse onde perguntar.`),
  ...asked('sono', 'celeste', `
    Celeste: O Bastião me mostrou o couro.
    Ele: Ele pediu quatro.
    Celeste: Eu sei. Eles estavam com raiva?
    Ele: Estavam com sono.
    Celeste: Foi o que eu pensei. Faz uma coisa por mim? Mais seis. O couro pode deixar lá.
    Ele: Ninguém nunca me pediu isso desse jeito.
    Celeste: De que jeito?
    Ele: Com pena.
    ...
    Celeste: Eu acendo uma vela por cada um.`, `
    Celeste: Seis?
    Ele: Seis.
    Celeste: Eu acendi sete.
    Ele: Foram seis.
    Celeste: A sétima é para a noite em que você não conseguir dormir.
    Lua: Ele ronca. | He snores.
    Celeste: Então fica guardada.`),
  ...asked('coro', 'celeste', `
    Celeste: Está ouvindo?
    Ele: Estou. É reza?
    Celeste: É cantiga de ninar. Cantavam para a mata dormir, no fim do outono. Você acabou com o outono e ninguém contou a eles.
    > Eu mando parar.
      Celeste: Com jeito. São quase colegas meus.
    > E se eu só avisar?
      Celeste: Eu tentei. Cantam mais alto.
    Celeste: Vinte anos na mesma música. As árvores não aguentam mais, levantaram e estão andando. Cala uns seis.`, `
    Celeste: Baixou. Percebeu?
    Ele: Percebi na volta.
    Celeste: Desde que eu moro aqui, é a primeira noite que dá para ouvir a fonte.
    Lua: E o Bastião. | And Bastião.
    Celeste: E o Bastião. Paciência.`),
  ...asked('cobrador', 'celeste', `
    Celeste: Posso ver as suas mãos?
    Ele: Estão sujas.
    Celeste: Estão quentes. Que bom.
    ...
    Celeste: Quando eu tinha quatro anos, meu pai pagou a minha passagem lá em cima, no Passo. Cobravam em calor. Ele deu o das mãos.
    Celeste: Depois disso ele só me dava a mão de luva, para eu não me assustar.
    Ele: E quem cobrava?
    Celeste: Continua no lago, cobrando. Eu não quero que ele sofra. Quero que ele pare.
    Lua: É o último antes da escadaria. A gente vai passar por ele de qualquer jeito. | He's the last one before the stairs. We'll be passing him anyway.
    Celeste: Então leva luva.`, `
    Celeste: Ele devolveu alguma coisa?
    Ele: Tinha um monte de brasa guardada. Soltei todas.
    Celeste: E elas?
    Ele: Subiram. Uma ficou um tempo perto de mim, depois foi também.
    ...
    Celeste: Era pequena?
    > Era.
      Celeste: Duas mãos não dão uma brasa grande.
    > Não reparei.
      Celeste: Tudo bem. Vou achar que era.
    Celeste: Obrigada. Hoje eu rezo sem luva.`),
  ...asked('pomareiro', 'celeste', `
    Celeste: Você subiu no pomar?
    Ele: Subi. Tem gigante.
    Celeste: Meu pai trabalhou lá antes de subir tudo. Falava do mais velho deles, o Pomareiro. Ensinou todo mundo a podar.
    Celeste: Ele tinha um jeito de saber que o serviço estava pronto. Olhava, tirava o chapéu e ia para casa.
    Ele: Desta vez não foi.
    Celeste: Não. Acho que ninguém disse a ele que estava pronto.
    Celeste: Você vai lá? E olha a copa para mim. Meu pai sempre quis saber como tinha ficado.`, `
    Celeste: E a copa?
    Ele: Carregada. Cada cesto do tamanho de uma carroça.
    Celeste: De maçã?
    Ele: De maçã.
    Celeste: E ele?
    > Sentou.
      Celeste: Tirou o chapéu?
      Ele: Não tinha chapéu. Tinha uma macieira.
      Celeste: Dá no mesmo.
    > Eu disse a ele que estava pronto.
      Celeste: Obrigada. Já era para alguém ter dito.`),
];

/** Conversa à toa, quando não há nada de novo: uma por visita, em roda, só as que cabem no momento. */
export const REFUGE_CHAT: Readonly<Partial<Record<NeighborId, readonly { readonly when?: (j: Journey) => boolean; readonly beats: ReturnType<typeof script> }[]>>> = {
  tobias: [
    { beats: script(`Tobias: Vai subir hoje?\nEle: Estou pensando.\nTobias: Pensa sentado, que cansa menos.`) },
    { beats: script(`Tobias: Lá em cima ninguém fala a nossa língua.\nEle: Ela traduz.\nTobias: Traduz. Eu também achava.`) },
    { beats: script(`Tobias: Se cair, sobe de novo. A escada não conta para ninguém.`) },
    { when: closed('vigilia'), beats: script(`Tobias: Dormi até as nove.\nEle: E o sino?\nTobias: Tocou sozinho. Foi o vento, eu acho.`) },
  ],
  firmina: [
    { beats: script(`Firmina: Come antes de sair. Lá fora você não vai ter mão livre.`) },
    { beats: script(`Firmina: Uma comida e uma poção. Mais que isso o corpo devolve, e quem limpa sou eu.`) },
    { beats: script(`Firmina: Ela está se comportando?\nLua: Eu estou ouvindo. | I can hear you.\nFirmina: Eu sei. Por isso perguntei.`) },
    { when: has('chuva'), beats: script(`Firmina: Minha mão doía quando chovia na vila. Faz dias que não dói.`) },
  ],
  mirela: [
    { beats: script(`Mirela: Escolhe com calma. Devolução eu só aceito de lanterna.`) },
    { beats: script(`Mirela: Retalho, placa, ponta quebrada, traz tudo. Lixo é só mercadoria mal explicada.`) },
    { beats: script(`Mirela: Você não quer vender ela?\nLua: Quarta vez, Mirela? | [wearily] A fourth time, Mirela?\nMirela: Eu conheço um mercador novo na praça.`) },
    { when: closed('eira'), beats: script(`Mirela: Passei na eira ontem.\nEle: E aí?\nMirela: Levei a carroça.`) },
  ],
  bastiao: [
    { beats: script(`Bastião: Leva o que deixa o braço livre. O resto é peso.`) },
    { beats: script(`Bastião: Placa rachada eu derreto. Placa inteira eu respeito.`) },
    { beats: script(`Bastião: Se voltar amassado, eu conserto. Se não voltar, eu reclamo.`) },
    { when: closed('cerne'), beats: script(`Bastião: A tábua saiu de novo.\nEle: Para onde?\nBastião: Para perto da janela. Acho que gosta da vista.`) },
  ],
  noa: [
    { beats: script(`Noa: Cabem duas pedras no cabo. Só duas. Eu já tentei três.\nEle: E o que aconteceu?\nNoa: Está vendo aquela mancha no teto?`) },
    { beats: script(`Noa: Cada pedra zumbe num tom. Esta aqui é triste, mas vende bem.`) },
    { beats: script(`Noa: Os selos da torre brilham diferente. Não parecem coisa daqui.\nLua: Que bobagem. | [too quickly] What nonsense.\nNoa: Eu não falei com você, e você respondeu.`) },
    { when: closed('semente'), beats: script(`Noa: Hum-hum.\nEle: Noa.\nNoa: Eu sei. Eu sei.`) },
  ],
  celeste: [
    { beats: script(`Celeste: O que se aprende aqui também se desaprende. Escolhe sem medo.`) },
    { beats: script(`Celeste: Você tem dormido?\nEle: Um pouco.\nCeleste: E a senhora?\nLua: Eu não durmo, irmã. | I don't sleep, sister.\nCeleste: Eu sei. Perguntei por educação.`) },
    { when: closed('cobrador'), beats: script(`Celeste: Hoje eu pus a mão na água fria e senti. Fiquei lá um tempão.`) },
  ],
};
