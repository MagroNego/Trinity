# A história

O que o jogo conta, em que ordem, e o que cada pessoa esconde. O mundo está em `docs/lore.md`; as falas, em `src/game/stories/`. Cada parte diz se já está no jogo.

## Em uma frase

Um ceifeiro comum carrega um lampião de volta para casa, e o lampião tem vergonha de dizer que é só isso.

## A verdade

1. A Lua da lanterna é um lampião de rua da cidade do alto da torre. Quer voltar e não tem pernas.
2. O poder é dela, e fica com quem a estiver carregando. Já foram muitos.
3. As três forças são óleo para a subida. Que as terras se curem quando ela as leva é verdade, e é sem querer.
4. O Refúgio é onde mora quem desistiu dela.
5. Ela promete a cada um o que o faria andar: a Mirela, um ducado; a Tobias, perdão; à Valquíria, um destino; ao ceifeiro, o trigo de volta.
6. Na torre, os construtores pedem a luz da escada, que é ela. Ela traduz outra coisa.

## Quem é quem

| Quem | Como fala | Quanto carregou | O que esconde |
|---|---|---|---|
| Ele | Pouco, educado, repara nas coisas | Está carregando | Nada. Só quer trabalhar |
| Lua | Curiosa, vaidosa, corrige os outros, some do assunto | | Que é um lampião |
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

**4. A pergunta** (`lua:fogueira`). Numa fogueira, ela diz que é um lampião de rua. É o meio da história: até aqui ele a carrega para ficar livre dela; daqui em
diante, para levá-la para casa. Quem chega à força do calor sem ter perguntado a ouve ali mesmo.

**5. Berta** (`lua:berta`, ou `lua:berta-antes` para quem ainda não sabe). A Valquíria guarda a escadaria para que ninguém mais siga a lanterna, que lhe disse que
ela era a escolhida. "Para mim ela disse que estava escuro."

**6. Calor** (`lua:calor`). A última força. Só falta a torre.

**7. O Escriba** (`lua:escriba`, quinto andar). Ele entende uma palavra, *luz*: os guardiões não querem matá-lo, querem a luz da escada de volta, que é ela.

**8. A esquina** (`lua:topo`). A cidade está vazia e apagada. "Achei que iam ter deixado uma acesa." Ele escolhe: pô-la no poste, ou levá-la com ele. Cada escolha
tem o seu fim, e nos dois ela volta ao Refúgio, porque é o que ela sempre faz, e o jogo continua.

## Montferraz: uma história à parte

Fica no chão da terra aberta, a leste da estrada do sul, e não no alto da torre. Não depende do fio principal, nem ele dela: dá para fazer antes, depois ou nunca.
A cidade do topo da torre, a da Lua, continua sendo outra.

**Em uma frase.** Uma mulher de setenta e um anos ferve, com a mão, a água que move uma cidade inteira, e quer dormir uma noite.

**A família.** Os **Ferraz** são a única dinastia viva que ele encontra. A força deles é ferver água encostando a mão. Só uma pessoa a tem por vez; quando morre,
ela passa na mesma hora para outra da família. Foi em volta dessa mão que a cidade se fez: oito caldeiras, e tudo o mais ligado nelas por cano.

**O cerco.** Uma noite, há trinta anos, os postes da estrada se apagaram, um por um, e de manhã os **obscuros** estavam em volta da cidade. Não são gente, nem foram: são
escuro que se levantou. Não entram onde há luz, e por isso a cidade se mantém de pé pelos quatrocentos e doze postes que o Quim acende. O gás dos postes vem do vapor, e o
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
Quem já sabe o que a Lua é tem mais uma conversa com Quim: ele oferece a ela um poste vazio na ponte.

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

## Como se escreve

- **Quem nunca jogou tem de entender.** Na primeira conversa a pessoa diz o nome, o que faz e o que teve com a lanterna. Todo pedido diz o quê, onde e por quê.
- Português de conversa, frase curta e inteira. Palavra que se teria de explicar, como "coro", "eira" ou "dom", dá lugar a uma que não se explica.
- O que é preciso saber fica no caminho; o que é bom saber fica numa pergunta (`?`), que ele faz se quiser.
- Cada cena tem alguém querendo uma coisa. Se ninguém quer nada, é conversa à toa, e cabe em três falas.
- Fala é coisa concreta: lençol, bota, telhado, saco contado. Ninguém explica o que está sentindo.
- Frase de efeito, no máximo uma por cena. Se a cena acaba bem sem ela, sai.
- As respostas dele mudam o tom da resposta do outro, e nunca trancam nada. Só a do alto da torre fica guardada, e o corte de cena para nela.
- Nenhuma fala passa de 140 letras.
- A Lua fala em inglês britânico; a legenda é a fala escrita aqui.
