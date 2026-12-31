# A história

O que o jogo conta, em que ordem, e o que cada pessoa esconde. O mundo está em `docs/lore.md`; as falas, em `src/game/stories/`. Cada parte diz se já está no jogo.

## Em uma frase

Um ceifeiro comum carrega a última chama de um farol que se apagou, e quem apagou esse farol não quer que ele volte a acender.

## A verdade

1. No alto da torre fica a cidade da Lua. Ela tinha um farol de fogo azul, e a luz dele fazia três coisas: iluminava a cidade, movia tudo o que era máquina, e **não deixava as pessoas virarem obscuros**.
2. Por ganância, começaram a tirar pedaços da chama. Com os primeiros fizeram lanternas; com os seguintes, as primeiras máquinas. Os postes de Montferraz já arderam com essa mesma chama, antes do gás.
3. Um cientista, o Lázaro, quis tirar dela uma energia que nunca acabasse. O farol explodiu e se apagou. Foi há trinta anos, na mesma noite em que os postes de Montferraz se apagaram.
4. Quem ficou no escuro virou obscuro.
5. **A Lua é o último pedaço da chama**, e está na lanterna. Ela acha que é a única. O poder que ela dá fica com quem a estiver carregando; já foram muitos.
6. Há outro pedaço: entrou no peito do Lázaro na explosão. Metade dele virou obscuro, e a chama segura a outra metade. Deu a ele o mesmo poder que a Lua dá ao ceifeiro.
7. O Lázaro não deixa o farol voltar, porque um farol aceso puxa de volta cada pedaço da chama. O dele também, e aí ele vira obscuro por inteiro.
8. As três forças alimentam a chama, para ela aguentar a escada. Que as terras se curem quando ela as leva é verdade, e é sem querer.
9. O Refúgio é onde mora quem desistiu dela. Ela prometeu a cada um o que o faria andar: a Mirela, um ducado; a Tobias, perdão; à Valquíria, um destino.

## Quem é quem

| Quem | Como fala | Quanto carregou | O que esconde |
|---|---|---|---|
| Ele | Pouco, educado, repara nas coisas | Está carregando | Nada. Só quer trabalhar |
| Lua | Curiosa, vaidosa, corrige os outros, some do assunto | | Que é o último pedaço do farol |
| Lázaro, cientista | Cansado, educado, sem raiva | Um pedaço da chama no peito, há trinta anos | Nada. Diz tudo o que fez |
| Tobias | Curto, foge com serviço | Até o terceiro andar; diz que foi o quinto | Levou a única luz dos trinta |
| Firmina | Mandona, emenda uma frase na outra, dá comida | Dez meses; diz onze | Deixou a tia para trás |
| Mirela | Conta tudo, fala em dinheiro | Vendeu a lanterna três vezes | Não mandou a carroça dos vinte |
| Bastião | Rabugento, só elogia ferro | Um inverno, dentro da forja | Riu do avô a vida inteira |
| Noa | Rápido, pula de assunto | Um dia: desmontou | Guarda a peça que sobrou |
| Celeste | Calma, pergunta de volta | Uma noite, de joelhos | Sabe a verdade, e prometeu não contar |

Ninguém é tratado por "ele" ou "ela" quando é Noa.

## Em que ordem se conta

O fio principal inteiro está no jogo. O fio principal fica em `src/game/stories/lua.ts`, e quem só lesse esse arquivo tem de entender a história inteira.

**A abertura.** Nove vistas da própria terra, contadas pela Lua: o ceifeiro, o outono que não acaba, a chuva, a neve, a torre, a lanterna achada na estrada. Um
minuto, e se pula. Só no fim se sabe que quem contava era a lanterna.

**1. O acordo** (`lua:comeco`). À beira do lago ela diz quem é, o que quer dele e o que ele ganha: no alto da torre solta a mão dele, e para chegar lá precisam
de três forças. Ele pode perguntar o que são, o que acontece com as terras, e por que ele. No Refúgio cada morador se apresenta e diz que já a carregou.

**2. Outono** (`lua:outono`). A primeira terra se solta. Tobias ouviu dela que eram duas forças, e não três: ela esconde alguma coisa.

**3. Chuva** (`lua:chuva`). Diante do poste caído ela fica calada pela primeira vez. Mirela conta o que ela prometeu a cada um; Celeste sabe a verdade, não
conta, e diz onde perguntar.

**4. A pergunta** (`lua:chama`). Numa fogueira, ela conta do farol, da ganância e da explosão, e que obscuro é gente que ficou sem luz. É o meio da história: até aqui ele a
carrega para ficar livre dela; daqui em diante, para acender o farol. Quem chega à força do calor sem ter perguntado a ouve ali mesmo.

**5. Berta** (`lua:berta`, ou `lua:berta-antes` para quem ainda não sabe). A Valquíria guarda a escadaria para que ninguém mais siga a lanterna, que lhe disse que
ela era a escolhida. "Para mim ela disse que estava escuro."

**6. Calor** (`lua:calor`). A última força. Só falta a torre.

**7. O Escriba** (`lua:escriba`, quinto andar). Ele entende uma palavra, *luz*: os guardiões não querem matá-lo, querem a luz da escada de volta, que é ela.

**8. A cidade da Lua** (`lua:topo`, `lua:cidade`). Atrás da porta do décimo andar há uma rua inteira apagada, e o farol no fim dela. Nas calçadas, parado e de costas, está quem morava ali.

**9. O cientista** (`lua:lazaro`). Diante do farol, antes de ele encostar a chama, o Lázaro aparece e diz quem é. A luta é de verdade: dá para perder e tentar de novo. Quando ele chega a um quarto da
vida, trava a mira no ceifeiro e o derruba com um golpe que nada segura (`DOOM`, em `src/game/duelists.ts`).

**10. A passagem selada** (`lua:selo`, `lua:depois`). Enquanto a Lua estiver acesa o ceifeiro não morre, e o Lázaro sabe disso. Então o joga para fora e fecha a passagem do topo da torre. Ele acorda no
Refúgio. **Fim do primeiro ato.** Só a passagem se fechou: o Refúgio, Montferraz, o Amparo, os dez andares e o resto do mundo continuam como estavam.

**O segundo ato** começa por achar outro caminho até o farol. Ainda não está escrito.

### Os três que sobraram

A Lua diz que as três famílias morreram, e é nisso que ela acredita. Em cada terra sobrou uma pessoa, que segura a força por um motivo que já não existe. As cenas estão em `src/game/stories/herdeiros.ts`, e a Lua
não fala em nenhuma: fica ouvindo gente que ela dava por morta.

| Quem | Por que não larga | O que pede antes | O que há para vencer |
|---|---|---|---|
| **Simão**, do outono | O pai morreu no meio de uma colheita. O trigo volta toda noite, e ele não larga antes de terminar. São vinte anos do mesmo dia | Uma última colheita: quem corta mais trigo | Duas foices. Ele devolve as skills que vê e apara a que se repete |
| **Lídia**, da chuva | Segura a água desde que a mãe morreu, há nove anos. Se largar, ela cai em cima das casas | Abrir as três comportas da vila antes de a primeira fechar | Uma espada fina, e a água que sobe com ela |
| **Abel**, da neve | O pai guardou o calor dos outros e morreu de frio sem gastar. O Abel ficou com tudo, e não esquenta | Uma brasa, trazida pelo vento de braseiro em braseiro | Mãos vazias que tiram calor, e três fogueiras onde ele se cura |

Nenhum dos três morre. Vencido, ele põe o joelho no chão, diz o que tinha para dizer e vai embora; a força fica livre, e é aí que a lanterna a colhe.

Quem jogou antes de eles existirem já colheu as três. Para esses, cada um veio saber quem levou a força: a primeira conversa é outra, o diário ganha uma página para cada um, e o resto é igual.

## Montferraz: uma história à parte

Fica no chão da terra aberta, a leste da estrada do sul, e não no alto da torre. Não depende do fio principal, nem ele dela: dá para fazer antes, depois ou nunca.
A cidade do topo da torre, a da Lua, é outra. O que liga as duas é a chama: os postes daqui arderam com ela, e se apagaram na noite em que o farol explodiu.

**Em uma frase.** Uma mulher de setenta e um anos ferve, com a mão, a água que move uma cidade inteira, e quer dormir uma noite.

**A família.** Os **Ferraz** são a única dinastia viva que ele encontra. A força deles é ferver água encostando a mão. Só uma pessoa a tem por vez; quando morre,
ela passa na mesma hora para outra da família. Foi em volta dessa mão que a cidade se fez: oito caldeiras, e tudo o mais ligado nelas por cano.

**O cerco.** Uma noite, há trinta anos, os postes da estrada se apagaram, um por um, e de manhã os **obscuros** estavam em volta da cidade. Já foram
gente: é o que se vira no escuro, desde que o farol se apagou. Na cidade ninguém sabe disso. Não entram onde há luz, e por isso a cidade se mantém de pé pelos quatrocentos e doze postes que o Quim acende. O gás dos postes vem do vapor, e o
vapor vem da mão de Ofélia: se ela parar um dia, os postes se apagam. Quem tentou sair não voltou, ou voltou doente. Ele entra e sai porque leva um poste na mão.

O **Bairro Velho**, ao norte, ficou do lado de fora na primeira noite. As casas estão inteiras, com a mesa posta. Na praça de quatro postes está o **Apagador**, que o Quim viu
naquela noite e de quem nunca falou a ninguém: ele guarda um pavio de cada poste que apagou.

| Quem | Como fala | O que quer | O que esconde |
|---|---|---|---|
| Zulmira, jornaleira | Rápida, transforma tudo em manchete | Uma notícia que preste | Que espera a irmã, a Mirela, há trinta anos |
| Quim, acendedor de lampiões | Manso, conhece cada poste | Acender os nove da estrada | Que viu quem apagou os postes, e correu |
| Dalva, mecânica | Seca, prática | Uma caldeira que não precise de ninguém | Que já a está construindo |
| Caetano Ferraz, sobrinho | Educado, fecha portas | Que nada mude | Que a tia está falhando há dois anos |
| Ofélia Ferraz, dona da força | Calma, faz graça de si mesma | Dormir uma noite inteira | Que foge de madrugada para molhar os pés no rio |

Dentro da cidade não há vilão. Caetano mente porque, se a cidade souber que ela está fraca, vai entender na mesma hora que os postes podem se apagar. A pergunta da história é a de quem trabalha: **quem
cuida de quem segura tudo?** Ele quer voltar a trabalhar, a Lua quer voltar ao posto dela, e Ofélia quer parar.

**Primeiro ato: a cidade que não para.** *(Está no jogo.)* Mirela pede que ele leve uma carta para a irmã. Ele conhece Zulmira, Quim, Dalva e Caetano, limpa a
Estrada Apagada, e os nove lampiões acendem. Leva ferro para Dalva e descobre que ela faz uma nona caldeira, a carvão, porque Ofélia está cansada e ninguém diz.
Quem já sabe do farol tem mais uma conversa com Quim: ele descobre que a culpa dos postes apagados nunca foi dele, e oferece à Lua um poste vazio na ponte.

**Segundo ato: a mulher da escadinha.** *(Proposta.)* De madrugada, na escadinha do cais, uma senhora está com os pés na água e puxa conversa sem dizer quem é.
"Eu trabalho naquele prédio com o relógio. Faço sempre a mesma coisa." Na segunda noite ele percebe que a água em volta dos pés dela está morna. Ela pergunta à
Lua se ela poderia levar a força embora. "Posso. Mas aí a cidade para." Ela pensa um pouco e pergunta quanto falta para a caldeira da Dalva.

**Terceiro ato: a noite do teste.** *(Proposta.)* Falta carvão, e o carvão está na Mina das Raízes, do outro lado do cerco. Ele escolta a carroça, segura a estrada, e a
nona caldeira funciona sozinha uma noite inteira. Ninguém na cidade percebe nada. Ofélia dorme catorze horas. Caetano, que veio brigar, fica sentado do lado da porta
para ninguém a acordar.

**O fim.** *(Proposta.)* Ela pergunta a ele o que faria: contar para a cidade, ou sair pela porta dos fundos. Nos dois ela para de trabalhar e fica com a força, que um
dia vai para alguém que não vai precisar dela para nada. Contando, a cidade reclama um dia e no outro faz fila para apertar a mão dela. Sem contar, ela vira a dona
Lia, do número três do cais, e a cidade inteira finge que não sabe. Depois disso ela está sempre na escadinha, e a água ali é morna.

**O que fica para depois.** Dalva tem uma lança de abrir pedra, com um foguete atrás, que já quebrou o braço dela duas vezes. É por aí que entra a arma nova.

**O Quim depois do último poste.** *(Está no jogo.)* Ele acende poste há quarenta anos, desde que o acendedor da rua lhe deu a vara para segurar um minuto. O último dos trinta fica na frente de uma parede lisa, e ali ele faz bicho de sombra com a mão: começou por causa de um menino que não dormia, o menino cresceu e ele não parou.
Volta de meia, para não acordar a rua. O cavalo ele nunca acertou. Vencido o Apagador, ele empresta a vara pela primeira vez, para a Bia, da rua de baixo, que acende o trinta. Um poste por ano, e um dia são todos dela. Isso ele conta antes de falar da Inês.

## Amparo: a segunda parte da história de Montferraz

**Em uma frase.** Um vilarejo para onde a cidade manda quem está virando planta, e que para comer vende remédio feito da própria gente.

**De onde vem.** Dos obscuros. Quando o cerco fechou a estrada do carvão, Montferraz mandou uma turma derrubar a maior árvore da mata. Uma noite a lanterna deles
apagou, e o escuro entrou na árvore pelo corte. Quem pegou uma farpa dela tem o escuro crescendo por dentro, feito madeira; e quem é tocado por um obscuro e escapa traz a mesma farpa. Leva anos: um lugar duro na mão, uma folha no meio do cabelo, o pé que não desgruda do
chão. A madeira está na cidade inteira, em porta, mesa e lenha.

**O que a cidade faz.** Tem medo de pegar. Quem mostra a primeira folha vai embora de noite, de barco, com uma ordem assinada pelo Caetano. Foram vinte e seis pessoas; onze já são árvore. Não pega, e há uma carta dizendo
isso na gaveta do Caetano. Há sete.

**De que eles vivem.** Do bálsamo. A folha, a casca e a seiva de quem está virando planta fecham queimadura em uma noite, e numa cidade a vapor todo mundo se queima. O barco leva os potes e deixa farinha. No
primeiro inverno, um pote valia um saco; hoje o saco custa sete potes. Tira-se primeiro de quem já virou árvore; quando não dá, cada um vende um pouco de si. O bálsamo não funciona em quem é de lá.

**O que isso custa.** Quando se corta, a madeira volta em dobro. Quem mais vende é quem cria raiz primeiro. Todos sabem, e ninguém diz, porque amanhã tem que ter sopa. A prova anda no meio deles: o Anselmo está ali há trinta
anos e continua de pé, porque é ele que segura a faca, e ninguém corta quem segura a faca.

**O que eles fizeram disso.** Regras, para continuar sendo gente. As botas de quem virou árvore ficam penduradas no galho, para ninguém esquecer quem é. Quem vai tirar folha senta na cadeira, conta como foi o dia e pede licença. No fundo de cada pote vai um nome
riscado, de quem deu. De criança não se tira: há um pano amarrado no poste, e só vende quem passar da altura dele. O cumprimento é "inteiro?", e a resposta, "hoje, sim".

**Ninguém pede pena.** Falam disso como de um serviço, com conta e com graça. Quem ouve é que não aguenta. A faca, o corte e a dor nunca são descritos: o que se mostra é o que falta depois.

| Quem | Como fala | O que quer | O que esconde |
|---|---|---|---|
| Anselmo, zelador, era lenhador | Devagar, faz enquanto fala | Que ninguém chegue sozinho | A primeira machadada foi dele, e o nome dele não está no caderno. De noite, sobe o pano do poste um dedo, para a Dita nunca passar |
| Inês, vidreira, mulher do Quim | Faz graça | Que alguém na cidade vire um pote | Quanto cada pote custa a ela: um dedo |
| Vera, médica, veio porque quis | Curta, irritada com quem não está ali | Parar de fazer remédio com os doentes | Tem folha no próprio braço, e também a pôs no pote |
| Dita, nove anos | Pergunta tudo, mede tudo | Passar do pano, para ajudar | Desconfia do pano |
| Horácio, professor de dança | Elegante, canta quando é a vez dele | Terminar a valsa enquanto tem joelho | Troca de vez com os mais fracos, e o caderno está cheio do nome dele |

Na cidade, quem ganha com os potes: Quim passa o bálsamo no dedo e acha que no Amparo vivem bem. Zulmira publica o anúncio, que paga o papel do jornal, e nunca perguntou o que havia no pote. Caetano sabe, porque a segunda carta
dizia: compra para a mão da Ofélia, que abre em ferida há dois anos. Ela não sabe. Se soubesse, não deixava ninguém passar.

As árvores que andam na mata são outra coisa. Nunca foram gente.

**O fio.** Quim manda uma fita nova para a mulher, e descobre o nome dela no fundo do pote dele. A Dita lê para o pai até o anúncio, porque o anúncio é feito dele; Zulmira recorta o anúncio de todos os jornais, e a menina acha uma pena. Vera pede lascas vivas da Derrubada, onde o escuro ficou no lugar dos lenhadores e continua cortando uma árvore que já caiu, e
descobre que todas batem juntas: é uma árvore só, que se remenda a cada corte. É isso que cura a queimadura, e é isso que mata quem vende. Enquanto o toco viver, a farpa cresce. Anselmo conta do machado e do caderno. Terminar o que não termina é o serviço do
ceifador. Derrubado o toco, a madeira começa a soltar, e no mesmo dia o bálsamo vira água. Falta a cidade: ele leva a Caetano as sete cartas e um pote feito de planta, que demora três noites em vez de uma e não tem ninguém dentro. Caetano, que sabe de cor os
vinte e seis nomes que assinou, vai a pé dar a resposta.

**O que eles ensinam.** Antes das lascas, três coletas. Lá, quem ainda anda não fecha a mão, e quem fecha a mão não anda: ele é a perna e a mão que faltavam. Vera pede sálvia e ensina o bálsamo de planta, e deixa em branco o fundo do pote. Anselmo ensina a tirar casca
sem matar a árvore, do jeito que a dona Aurora ensinou a ele. Dita planta hortelã, para que ninguém mais precise vender folha; as mais lentas ela põe do lado do pai. Cada pote de planta é um que ninguém precisa dar. Só depois se vai atrás do toco.

**O que não se conserta.** Quem já tinha virado árvore não volta. Mas agora elas dão flor, e ninguém tira. A manchete do jornal é "Vire o pote", e a cidade passa uma tarde na janela, lendo nome em voz alta para o vizinho. Dita passa do pano. Inês
volta com o Quim, devagar. Horácio dança mal, e muito. O pote agora é de planta, e custa um saco de farinha, o preço do primeiro inverno.

**O registro dos falecidos.** Depois do portão, o Anselmo reabre o caderno e vê que ele só tem número: quanto cada um deu, e não quem cada um era. São onze páginas, uma para cada árvore, escritas por quem conheceu a pessoa. Falta a da moça do rio, **Rosália Pinho**,
que chegou sem voz e só trazia um dedal. O jornal nunca escreveu sobre ela. Quem a conhecia era o Quim, sem saber o nome: era a janela do poste vinte e dois, onde ela costurava com a luz dele para poupar a dela. Era ela quem fazia as fitas da Semana do Papel. Com as onze prontas, a Vera
diz que falta uma, a de quem segurava a faca, e o Anselmo escreve o próprio nome na primeira folha.

**O destino da Vera.** Ela fica, e desta vez por escolha. O hospital manda a primeira carta que alguém lhe responde: querem que ela volte e mande lá. Ela diz que não. Perdeu a força de dois dedos, e não costura mais gente. Em troca, o Amparo deixa de ser o lugar para onde a cidade manda quem adoece e vira o lugar aonde
se vai tirar farpa e aprender: dois aprendizes por ano, e todo doente chega de dia, pelo portão, com alguém da família. Quem tira a última farpa dela é o Anselmo, na cadeira em que ela sentava os outros. Ela, que nunca dormia, dorme dez horas. A Dita mora com ela, numa casa com a janela virada para o pai.

**Quem conversa com quem.** Vera e Anselmo discutem todo dia quantos potes saem: ela mede a perna, ele mede o saco. Um guarda o jantar do outro e nenhum admite. Dita e Horácio trocam cuidado do mesmo jeito: ele a ensina a dançar em cima do pé, e ela, de noite, aumenta o círculo de giz um dedo, para ele achar que
melhorou. É o mesmo que o Anselmo faz com o pano dela. Ele sempre soube.

**O que se ouve de passagem.** Quem passa perto ouve os moradores falando entre si, no Amparo e em Montferraz. O assunto muda em seis pedaços da história: a chegada, o pote de planta, a espera pelo toco, a cura, o portão aberto e o registro. Os textos estão em `src/game/stories/roda.ts`, e a hora, em
`src/game/overheard.ts`. Nada do que é preciso saber fica só ali.

**Quem já tinha terminado** esta parte antes da mudança não ouve as cenas de antes do toco. Quem estava no meio ouve as novas na primeira conversa.

## Crowford: contar até treze

**Em uma frase.** Uma cidade inteira esperou trinta anos por uma promessa, e quem prometeu precisa ter coragem de devolvê-la.

**De onde vem.** Na noite em que o farol explodiu, a lanterna de Crowford apagou e um terço da cidade virou obscuro. As famílias trancaram os parentes no porão, porque Augusta, a reitora, jurou que
traria todos de volta. Foram quarenta e uma tentativas. Em onze, a pessoa voltou por um minuto. Todas as quarenta e uma se levantaram depois, como homúnculos.

**O que a cidade fez disso.** Cada um leva no bolso um papel com o que diria se tivesse o seu minuto. Às nove da noite, cada casa conta em voz alta as estrelas do signo dela: obscuro tapa estrela, e
a contagem é a guarda da cidade. São doze casas. Há um décimo terceiro signo no céu, o Serpentário, e ninguém o conta.

| Quem | Como fala | O que quer | O que esconde |
|---|---|---|---|
| Vicente, carteiro dos corvos | Distraído e gentil | Entregar toda carta, mesmo atrasada | A rua que sumiu era a dele |
| Odete, padeira | Brinca, dá de comer | Que ninguém passe frio | Está queimando as próprias cadeiras |
| Ciro, gravador | Seco, com graça | Não ser quem conta | Não leu o papel da irmã. Ou leu |
| Iolanda, professora de céu | Firme | Que a contagem não pare | Não enxerga há dois invernos |
| Martim, aluno | Morde, e pede desculpa | Que o irmão pare | Ficou calado no minuto do Téo |
| Augusta, reitora | Exata | Cumprir a promessa | A primeira tentativa foi com o Heitor, o marido, e ela o deixou na Casa Treze |
| Brita, mestra de forno | Alta, sem rodeio | A montanha aberta | Nunca tentou pedir desculpa |

**O fio.** As cartas dos bonecos, a lente que não estava ruim, o carvão, os quarenta sobrinhos: cada um mostra uma pessoa que não disse o que precisava. Martim escreve o papel que não tinha escrito, e
o ceifador o lê para um homúnculo que para antes de cair. Aí Martim para de fazer tinta, e Augusta conta da primeira tentativa. O ceifador vence o Heitor; ele volta por um minuto, e desta vez ela entra.
O papel dela estava em branco. Pergunta se ele está com frio.

**O que muda.** Ela conta até treze em voz alta, e as tentativas acabam. Na praça, o signo riscado aparece inteiro. Em cada casa há uma vela e um papel aberto: a cidade leu tudo uns para os outros.

**O que não se conserta.** Ninguém volta. As cenas estão em `src/game/stories/crowford.ts`, e o caminho inteiro é jogado em `tests/unit/crowford.test.ts` e `tests/gpu/game.test.ts`.

## Como se escreve

- **Quem nunca jogou tem de entender.** Na primeira conversa a pessoa diz o nome, o que faz e o que teve com a lanterna. Todo pedido diz o quê, onde e por quê.
- Português de conversa, frase curta e inteira. Palavra que se teria de explicar, como "coro", "eira" ou "dom", dá lugar a uma que não se explica.
- O que é preciso saber fica no caminho; o que é bom saber fica numa pergunta (`?`), que ele faz se quiser.
- Cada cena tem alguém querendo uma coisa. Se ninguém quer nada, é conversa à toa, e cabe em três falas.
- Fala é coisa concreta: lençol, bota, telhado, saco contado. Ninguém explica o que está sentindo.
- Frase de efeito, no máximo uma por cena. Se a cena acaba bem sem ela, sai.
- As respostas dele mudam o tom da resposta do outro, e nunca trancam nada. Só a do alto da torre fica guardada, e o corte de cena para nela.
- Nenhuma fala passa de 140 letras.
- Conversa de passagem é entre eles, cabe em cinco falas e nunca traz o que é preciso saber.
- A Lua fala em inglês britânico; a legenda é a fala escrita aqui.
