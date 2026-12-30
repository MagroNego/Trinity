# Do jogo de ação ao RPG de mundo aberto

O rumo decidido. **Só está no jogo o que diz que está.** Os números são ponto de partida, tirados de uma conta, e mudam com o teste.

## Decidido

- RPG de mundo aberto, para um jogador, e não linear. Farm, dungeons e exploração valem fora da história.
- **Áreas progressivas, sem tranca:** o jogador pode entrar em qualquer uma. Fora do nível, apanha mais e ganha menos XP e drop.
- Os grupos de inimigos voltam por tempo fixo, e cada área pede uma volta entre eles. Áreas diferentes rendem XP, dinheiro e drops diferentes, com chances baixas.
- Várias builds, conforme a atividade.
- Um mapa só, do mundo até a área. Teleporte em pontos descobertos. **No jogo** para o Bosque e a Vila: veja [o mapa](#o-mapa).
- Corrida Lúmen: ele brilha azul e corre depressa pelo mapa. **No jogo.**
- Inimigos mais espertos e que ferem mais, para cobrar constância na rotação.
- A cidade no alto da torre e a lança mecânica. Veja [a lore](lore.md).

## Golpes da foice

**No jogo.** Regras e números em `src/game/skills.ts`; testes em `tests/unit/skills.test.ts`, que jogam a rotação nas 120 ordens possíveis das cinco skills da volta curta.

| Comando | Golpe | Dura (s) | Recarga (s) | Lua |
|---|---|---|---|---|
| Esquerdo | Ceifa, a sequência básica | 0,24 cada | 0 | devolve 2 por corte |
| Shift + esquerdo | Encalço: avança até o alvo e corta | 0,4 | 3,5 | 8 |
| F | Chute Ruptor: cancela, interrompe e, acertando, dá 15% de crítico por 6 s | 0,3 | 1,75 | devolve 3 |
| Shift + F | Preamar: ergue do chão quem estiver perto | 0,55 | 3,5 | 14 |
| Shift + direito | Vazante: uma volta da foice e outra rente ao chão, que derruba quem não é pesado por 1,5 s | 0,41 | 3,5 | 10 |
| E | Condensação: explode; em quem está no ar, esmaga | 0,45 | 3,5 | 16 |
| Q | Colheita: gira avançando 4,4 m, empurrando os leves; o mouse conduz | 1,0 | 3,5 | 14 |
| Direito durante Q | Colheita Reversa: o giro de volta | 0,65 | 3,5 | 10 |
| Shift + Q | Caça às Bruxas: encolhe com a mão na lâmina 1,5 s, sem ser interrompido, e corta deitado, em leque | 1,8 | 5 | 26 |
| R | Marca da Caçada: projétil que baixa a resistência | 0,35 | 5 | 8 |
| Espaço | Investida | 0,23 | três seguidas, 2 s depois da terceira | 0 |
| Shift segurado andando, fora de luta | Corrida Lúmen, a 10,4 m/s em vez de 5,1 | | | 0 |
| 1 | Frasco de luar: +40 de lua, no meio de qualquer golpe | 0 | 2,5 | |
| L | Painel da lanterna: ele a ergue até o rosto, e a chama na mão mostra o risco escolhido | | | |

- **A volta.** As cinco da volta curta têm a mesma recarga. Assim cada uma volta na ordem e no espaço em que saiu, seja qual for a ordem de quem joga. Antes
  as recargas eram 6, 3, 10, 6 e 8 s, e numa gravação de jogo real as cinco saíam em 2,5 s para depois faltar de 8 a 10 s. Medido com jogador simulado
  nas 120 ordens: a volta caiu de 9,2 para 3,6 s, e o tempo parado à espera de recarga, de 71% para 26%, que são dois ou três cortes. A
  volta inteira, com Marca e Caça, dura 5,1 s e emenda sem espera.
- **A lua é o limite, e o frasco, o combustível.** Cheia, a lua paga umas duas voltas. Dali em diante a lanterna bebe sozinha, em luta, quando ela cai abaixo de
  um risco que se marca no painel (`L`) e aparece na chama; ligada na metade por padrão. Um frasco devolve 40 a cada 2,5 s, o que sustenta a rotação sem
  parar. Quase apagada, a chama se reacende sozinha, devagar: sem frasco se luta a meia rotação. Firmina vende quantos ele
  quiser, a 5 moedas cada; cabem 999.
- **O que se mediu**, com jogador simulado. Um herói de nível 13 com Maré e Zênite gasta uns 7 frascos por minuto de caça na Clareira, uns 22 das 86 moedas que
  ganha; um de nível 1 sem itens, uns 14. Sem frascos, a mina custa 32 de vida por luta em vez de 14, e o nono andar da torre cai de 8 vitórias em 8 para 3.
  Antes desta conta, aquele mesmo herói nunca ficava com menos de 40 de lua, e o frasco não servia para nada.
- **Shift combina e corre.** Com outra tecla, é a skill; segurado enquanto se anda, fora de luta, é a corrida. Não esquiva: a investida é só do Espaço.
- **Cancelamentos.** Cada skill diz quando solta (`next`) e quem pode cortá-la antes (`YIELD`). O chute corta a volta de quase todas; a Condensação entra
  mais cedo na Preamar. Ninguém corta a preparação. O pedido espera meio segundo pela vez.
- **O painel da luta.** A vida é a brasa na lâmina da foice: arde do encaixe até onde ela chega, e o que se perde fica branco, esfria e volta a ser aço. Os três
  espinhos do dorso marcam um, dois e três quartos. A chama à esquerda é a lua: sobe e desce com ela, se deita quando uma skill gasta e clareia quando um frasco
  devolve; os dois traços de ouro são o risco em que a lanterna bebe. As skills ficam numa fila só, na ordem em que se emendam, com os segundos que faltam em cima
  do sinal: cinza é espera, azul apagado é falta de lua. Quatro segundos sem luta, com tudo pronto e a lua acima de 60%, a fila recua para 42% e volta no primeiro golpe
  (`src/game/ui/gauge.ts`, `signs.ts` e `plate.ts`).
- **Postura.** Cada inimigo tem uma, que enche com os golpes e esvazia se ele ficar 2,4 s sem apanhar. Quebrada, ele fica aberto por 2,3 s e leva 35% a mais.
  Corte comum não para um golpe que já vai no meio: para isso há o chute, o aparo ou sair da frente.
- **Investida.** Quem para antes da terceira tem as três de volta em 1 s, como sempre; quem gasta as três espera 2 s. Medido com jogador simulado: contar as
  esquivas espaçadas como sequência tornava o sexto, o nono e o décimo andares impossíveis, 0 em 8. O painel mostra um ponto para cada uma que resta.
- **Vazante.** Cabe em qualquer lugar da volta curta, que continua em 3,6 s: a espera por recarga cai de 17% para nenhuma. Quem caiu, ou subiu numa Preamar, há
  menos de 7 s levanta na metade do tempo. No chão se leva 15% a mais, e os golpes não o põem de pé.
- **Crítico e costas.** O crítico fere 1,6 vezes, com 10% de chance; o encaixe Presságio soma 15%. Pelas costas são 25% a mais, contados a partir de 112 graus da
  frente de quem apanha; no ar e no chão não há costas. Os dois aparecem em número em cima do alvo. Com tudo isto a torre ficou como estava: do primeiro ao
  quinto andar, 8 vitórias em 8 e uns 10% mais depressa; do sexto ao décimo, 2, 6, 6, 5 e 3 em 8.
- **Guarda.** O mesmo botão de aparar, segurado. O que vem da frente fere igual e não interrompe; custa 6 de lua por golpe. Dos lados, não vale.
- **Inimigos.** Cada um tem um lugar em volta do herói, e só um fica na frente. O lanceiro recua de quem encosta. Quem é pesado larga o descanso para
  punir a Caça às Bruxas, e não sobe com a Preamar. Têm 25% mais vida e ferem 75%
  mais que antes das nove skills. Quem acabou de cair de uma Preamar sobe menos na seguinte, por sete segundos.

## O Ashband

**No jogo.** Números e lógica em `src/game/ashes.ts` (`ASH`), testes em `tests/unit/ashes.test.ts`. O que se vê está em `src/game/ashfx.ts`, e os gestos em `src/models/ashmoves.ts`.
A luta fala com ele por uma porta só (`Ground`), e a foice não sabe que ele existe. A tecla pede sempre a skill da foice; `KEYED` diz qual a do anel sai no lugar.

| Comando | Golpe | Recarga (s) | Lua |
|---|---|---|---|
| Esquerdo | Toque de cinzas: os cinco cortes, com a mão | 0 | devolve 2 por golpe |
| Shift + esquerdo | Punhado: um golpe onde cai, e cinza no chão até o Estalo. Quem pisa nela leva 15% a mais por 4 s | 3,5 | 14 |
| F | Brasas: só com cinza no chão. 8% de crítico por 7 s, e o Estalo sai inteiro | 3,5 | 12 |
| Shift + F | Estalo: só com cinza no chão. Puxa quem está nela, e explode em 4,6 m. Sem as brasas, 45% da força | 3,5 | 30 |
| Shift + direito | Rajada: nove tiros que atravessam, o último mais forte. De frente não é interrompido e leva metade | 5 | 18 |
| E | Roda: 2,4 s girando onde está a mira, puxa os leves, e explode no fim ou na mesma tecla. Devolve 5% do que fere, até 12% da vida | 7 | 20 |
| Q | Flecha: recua 4,2 m sem ser acertado; segurada, mira até 1,6 s; explode em 3,2 m. O recuo corta as outras skills | 5 | 18 |
| Shift + Q | Esfera: uma bolinha o acompanha por 11 s, e atira duas vezes, 16% cada, em todo golpe forte de skill | 28 | 26 |
| R | Salto: até 9 m, explode em 3,2 m e volta para onde estava | 7 | 22 |
| Espaço | Passo de cinzas: 5,5 m, contra 3,9 da foice, mas um só | 2 | 0 |

- **Ninguém luta plantado.** `GAIT` diz, de cada skill, que parte do passo normal ele anda enquanto ela sai, para onde o jogador apontar: 36% mirando a flecha, 40% na rajada e no estalo, 48% a 56% no resto,
  68% na esfera, e 36% nos golpes de mão. No salto, nada. Sem direção apertada, o golpe tem passo próprio: 0,8 m para a frente no punhado, 1,3 no giro do estalo, e 1,1 para trás na rajada. As pernas ficam na
  caminhada e o tronco, no gesto (`loose` e `drift`, em `src/engine/animation/walk-animator.ts`).
- **A troca** é por **X**, fora de luta. O anel vem de uma missão da Brita, em Crowford (`anel`, em `diary.ts`): doze carvões acesos.
- **A lua.** Com o anel, um frasco desce a cada 1,6 s, e não a cada 2,5: ele gasta muito mais, e o que o limita são os frascos que se leva.
- **O que se mediu,** com o jogador simulado, contra bonecos que não batem: num alvo só o anel rende 11% a mais por segundo que a foice; em três juntos, 38%; em cinco, 15%. Gasta 33 frascos
  por minuto contra 20. Na caça, em 6 minutos por lugar: 1.631 centelhas por minuto contra 1.272 na Mata dos Druidas, no nível 16, e 2.825 contra 2.446 no Cerco, no 30, com 17 frascos por minuto contra 12.
  No Cerco ele caiu 4 vezes, e a foice, 1.
- **A recarga da esquiva.** Em 24 lutas com guardiões da Torre, o anel venceu 10 com 1,2 s, 10 com 1,6, 10 com 2 e 8 com 2,5, e a foice, 14. Ficou em 2 s. O que igualou a conta foi o recuo da
  Flecha cortar as outras skills: depois disso, em 21 lutas, 12 vitórias do anel e 11 da foice. Atacando enquanto anda, em 27 lutas com cada arma, 19 do anel e 14 da foice.
- **O andar mais lento.** Na 0.21.1 ele caiu 20% em toda skill e nos golpes de mão. Contra os dez guardiões da Torre, cada um no nível do andar, com o jogador simulado que perde metade das esquivas e
  não bebe poção, em 1.000 lutas com cada arma: o anel foi de 713 vitórias para 658, e a foice, que não mudou, 845.
- **As velas.** `ASH_SKILLS` e `PER_ASH`, em `journey.ts`: 3,5% em tudo no Toque; no resto, de 9% no Estalo a 32% na Flecha, na mesma régua da foice. Os pontos são os do nível, e cada arma os reparte à parte.

## O mapa

**No jogo.** `M` abre a terra em miniatura, em relevo, desenhada pela mesma engine com os modelos do jogo (`src/models/diorama.ts`) e nenhum material novo.

- **Andar por ele.** Arrastar move, a roda aproxima de onde está o cursor, as setas pulam de lugar em lugar. O que não se explorou fica sob uma névoa.
- **Pontos.** Um clique põe um, até doze; o botão direito tira. A rota sai pelas estradas, pontes e vaus (`src/world/route.ts`), com distância e tempo. `F` manda ir
  andando: ele corre até o fim, e qualquer tecla ou inimigo devolve o controle. No chão, marcas de luz levam ao próximo ponto.
- **Fogueiras.** Mastro com lampião azul e um fio de fumaça que passa das copas. Fora da tela, uma chama na beira aponta a mais perto, a até 110 m.
- **Teleporte.** De qualquer lugar fora de luta, até uma fogueira acesa ou o Refúgio, se já esteve lá. A fogueira acende ao passar a 8 m dela,
  e as de onde se andou antes disso contam. Até a 0.5.3 só valia sentado, e só entre fogueiras em que se tivesse sentado.
- **Um chão só.** O Refúgio, a mata, a vila, o Portão do Sul e o Passo são a mesma terra: anda-se de um ao outro sem cortina. O outono vira chuva na estrada, e a chuva vira neve na subida.
- **Ainda à parte:** a mina, a cisterna, o Pomar Suspenso, os andares da torre, a Arena da Lua e a cidade do alto. São interiores ou lá em cima, e têm porta.

## Os lugares de caça

Grupos de pé, cada um no seu posto, que voltam sempre no mesmo tempo depois de o último cair. A trilha de cada lugar dá a volta pelos três grupos: quem limpa
um e segue para o outro encontra o primeiro de pé outra vez. O nível está no mapa e não tranca nada. As descrições ficam em `rounds` (`src/world/bosque.ts`),
os números de cada bicho em `src/game/foes.ts`.

| Lugar | Nível | Quem | Volta em | Só se acha ali |
|---|---|---|---|---|
| Clareira dos Soldados | 1 a 4 | Guerreiros, lanceiros, um bruto | 12 s | Retalhos, pontas, placas |
| Covil da Encosta | 3 a 6 | Só lobos, em matilhas de seis | 12 s | |
| Pasto dos Cervos | 4 a 7 | Cervos de brasa, e lobos atrás deles | 13 s | Pontas de galhada, brasa mansa |
| Barranco dos Ursos | 7 a 10 | Ursos de musgo, com lobos em volta | 18 s | Couro de urso |
| Campo da Colheita | 8 a 12 | Guerreiros, lanceiros e brutos, em fila | 15 s | O melhor lugar para moeda, até a Vigília |
| Várzea Alagada | 10 a 14 | Lobos, cervos e um urso, molhados | 16 s | Gota parada |
| Brejo Morno | 14 a 18 | Javalis novos e velhos, em volta do riacho de água quente | 17 s | Trufa do brejo; dente de javali em quantidade |
| Ferro-Velho | 17 a 21 | Guardas de corda e mulas de ferro | 18 s | Engrenagem em quantidade; válvula de latão, rara |
| Bairro Velho | 30+ | Obscuros: vultos, estacas, breus e manchas, em ruas sem luz | 18 s | Etiqueta de mala, fuligem |
| Praça dos Quatro Postes | 30+ | O Apagador | 5 min | Três pavios apagados |
| Derrubada | 30+ | Obscuros: machadeiros, com manchas, uma estaca e um vulto | 18 s | Lasca viva, fuligem |
| O toco, no meio da Derrubada | 30+ | O toco, só enquanto o Anselmo pede por ele | uma vez | Miolo do toco |
| Estrada Apagada | 30+ | Obscuros: manchas e vultos, uma estaca e um breu | 16 s | Fuligem, placa rachada |
| Mata dos Druidas | 14 a 18 | Druidas e as árvores que eles não deixam dormir | 20 s | Casca que anda, semente cantada |
| Eclusas, embaixo da Cisterna Afogada | 14 a 18 | Atlantes, com mareantes em cada grupo | 20 s | Escama de atlante |
| Campo Branco | 16 a 20 | Lobos e cervos brancos, quatro grupos | 16 s | |
| Veio Fundo, dentro da Mina das Raízes | 18 a 22 | Lobos e ursos que beberam da água do veio | 20 s | Lasca de adamantita, rara |
| Toca do Urso Branco | 20 a 24 | Ursos brancos, com lobos e cervos | 20 s | Geada |
| Vigília | 24 a 28 | Os que juraram vigiar: brutos e lanceiros em ordem, e druidas atrás | 18 s | |
| Coração da Mata | 26 a 30 | As árvores que andam em duas pernas: andarilhos e anciões | 22 s | |
| Portas Velhas | 24 a 28 | Golens de neve com a porta na frente, e os bonecos pequenos | 19 s | Carta de criança, geada |
| Boca da Montanha | 26 a 30 | Anões: o do malho e o do fole, sempre juntos | 19 s | Carvão aceso, placa |
| Casa Treze | 30+ | Homúnculos: gêmeos, escorpiões e sagitários | 20 s | Cisco de estrela, fuligem. É o que mais rende centelhas |
| O décimo terceiro, na Casa Treze | 30+ | O Heitor, só enquanto a Augusta pede por ele | uma vez | Seis ciscos de estrela |
| Nascente, no fundo da Cisterna | 17 a 20 | O leviatã | 5 min | Oito escamas de atlante |
| Terraços, acima do mirante do Pomar | 21 a 25 | Gigantes, com caídos no primeiro e no último | 28 s | Medula de gigante |
| Copa, no alto do Pomar | 23 a 27 | O Pomareiro | 5 min | Seis medulas de gigante |
| Ninho, no fim do veio | 20 a 24 | O Dragão de Adamantita | 5 min | Três lascas de adamantita |

- **O cervo** pasta, e só briga se esbarram nele. Cava o chão, baixa a galhada e corre em linha reta: quem sai de lado o faz bater de cabeça no que houver atrás, e
  ele fica tonto. A brasa queima aos poucos; pisar na água a apaga.
- **O urso** avisa, de pé, por pouco mais de um segundo. Quem recua é deixado em paz. Não sobe na Preamar, e o golpe de corpo inteiro não se apara: sai-se do círculo.
- **O druida** não quer briga: fica a uns oito metros e canta. O canto, a cada 8,5 s, cura 10% de quem está em volta e por 7 s o faz bater 18% mais forte e andar mais
  depressa. Entre um canto e outro chama raízes para debaixo de quem está longe: um círculo avisa, e quem fica nele apanha e perde o passo. A investida rasga a raiz.
  Tem pouca vida e se interrompe com um golpe ou com o chute.
- **A árvore** anda devagar, bate largo e se deixa cair com o corpo inteiro. Fica no caminho entre o herói e o druida. **O elo:** enquanto um druida do grupo vive, ela
  leva metade do dano e fere 35% a mais, e se vê um fio de seiva entre os dois. Morto o druida, as folhas caem, ela fica 1,9 s de guarda aberta, e o que sobra é a força
  dela mesma: ainda a que mais bate no Bosque. Os números estão em `BOND`, `SONG` e `SNARE` (`src/game/foes.ts`), e as provas em `tests/unit/grove.test.ts`.
- **O andarilho de casca e o ancião da mata** são árvores que se partiram embaixo em duas pernas. Parados, são troncos de galho erguido. Acordados, varrem com o braço, que alcança quatro metros ou cinco, e
  pisam com o corpo todo; o andarilho também corre. Não precisam de druida, mas com um cantando por perto valem as regras do elo. O corpo está em `src/models/striders.ts`.
- **O javali do brejo** fuça até alguém chegar, avisa por menos de um segundo e vem: de perto levanta o dente de lado, de longe corre em linha reta. Quem sai da frente o faz bater de
  cabeça no que houver atrás. O **velho** corre mais longe, não se dobra a golpe leve e deixa duas presas de uma vez.
- **A mula de ferro** vira-se a 2,3 radianos por segundo, contra 5 de um soldado: quem dá a volta bate de graça. De perto escoiceia ou solta um jato de vapor de 0,85 s, que fere a cada terço de
  segundo e deixa queimando; depois dele leva um segundo inteiro para esfriar. O **guarda de corda** varre largo com a alabarda, e também é lento para se virar.
- **Os obscuros** não lutam como gente (`DARK`, em `src/game/foes.ts`; provas em `tests/unit/obscuros.test.ts`). A **mancha** entra no chão a até 7,5 m, corre por baixo e brota onde o herói está: vê-se a poça vindo. O **vulto**, a
  distância, falha e aparece nas costas dele; o risco vermelho no chão diz onde, 0,86 s antes. A **estaca** quase não anda, e varre uma linha estreita de até 10 m por mais de um segundo: anda-se em
  volta dela. O **breu** bate no chão e abre um buraco por 6 s, onde o herói anda a 42% da velocidade; também varre em volta.
- **O machadeiro** é o escuro no lugar de quem derrubava a árvore: corta de lado, na altura da cintura, ou racha o chão à frente, 0,98 s depois de erguer o machado. Só mora na Derrubada.
- **O toco** não sai do lugar (`STUMP` e `STUMP_CALL`; provas em `tests/unit/amparo.test.ts`). De perto varre e desce uma raiz do alto; de longe, a raiz sai do chão debaixo de quem parou. Abaixo de 62% da vida chama machadeiros, até três. Só existe
  enquanto a missão pede, e não volta.
- **O Apagador** é o chefe do Bairro Velho. Na praça há quatro postes, e a cada 8 s ele vai apagar um. Longe de um poste aceso ele leva 25% do dano e anda mais depressa; encostar a lanterna num poste apagado o
  acende de novo. Os números estão em `GLOOM` e `SNUFF`.
- **O golem de neve** segura uma porta. Pela frente ela deixa passar um quarto do golpe (`door`, em `src/game/foes.ts`), e cai quando a guarda dele quebra; pelas costas o golpe entra inteiro. Os **bonecos** pequenos vêm em grupo.
- **Os anões** andam em dupla: o do **fole** fica atrás e sopra fogo; o do **malho** chega por baixo da fumaça. Os dois queimam.
- **Os homúnculos** abrem uma constelação no chão. As estrelas aparecem primeiro, a faixa vermelha mostra por onde os fios vão passar, e de 1,25 a 1,45 s depois eles fecham: só se fere quem está em cima de um fio
  (`SIGN`, em `src/game/rules.ts`). Nunca há mais de duas abertas. Os corpos estão em `src/models/homunculos.ts`.
  A falha é do corpo inteiro (`rite`, ali), e quem rasga as letras é `Unravel`, em `src/game/tear.ts`: um corpo por vez, o que mais falha naquele quadro. Uma versão com carne, osso
  e sangue foi demais para Crowford e está guardada inteira em `src/models/guardados/homunculos-carne.ts`, para outra área. Nada do jogo a usa, e `tests/unit/homunculos.test.ts` confere as duas. Os **gêmeos** batem em dobro, o **escorpião** tem o ferrão que vem por cima, e o **sagitário** atira de longe.
- **O porta-estandarte** está fora do mapa desde que o cerco mudou, e fica no código para quem vier depois. Segue a regra do druida (`SONG` e `isSinger`, em `src/game/foes.ts`): fica atrás, e a cada 8,5 s ergue a bandeira. Quem está no grupo dele bate 18% mais forte, anda mais depressa e
  recupera 10% da vida. Derrubá-lo primeiro é a luta.
- **Os atlantes** moram na Cisterna Afogada. O **atlante** tem um tridente que alcança longe, e cada acerto dele prende o passo por 1,3 s e soma 1,2 s a toda skill que já estava voltando, sem passar da
  espera inteira dela. O **mareante**, de medusa acesa na cabeça, fica longe e chama a água para debaixo de quem está parado; enquanto ele está de pé a menos de 13 m, as recargas andam a 55%. Derrubá-lo
  primeiro é a luta. Os números estão em `TOUCH.mare` e `EBB` (`src/game/foes.ts`), e as provas em `tests/unit/tide.test.ts`.
- **O gigante do pomar** mora no Pomar Suspenso: um na ilha da colheita, dois no mirante. Tem mais de quatro metros e uma árvore arrancada na mão, vira-se devagar e não se dobra a golpe leve. Rende por seis
  brutos. Com um jogador simulado que erra metade das esquivas, a ilha da colheita passou de 8 vitórias em 8 para 4 no nível 9, e segue 8 em 8 no nível 13; o mirante, de 8 para 6 no nível 10, e 8 no 14.
- **O Dragão de Adamantita** é uma serpe: as asas são os braços, e ele anda apoiado nos punhos. Tem seis cristais no corpo, cada um uma fileira de espinhos: no peito, nos dois ombros, nos dois quadris e na raiz da cauda. **Enquanto sobra um**, o corpo leva 12% do dano, e o
  golpe vai para o cristal do lado em que se está. Partido um, ele cambaleia; partido o último, cai aberto por 5 s, e daí em diante leva o dano inteiro e descansa menos. Vira-se
  devagar: quem dá a volta chega aos cristais de trás, e leva a cauda. De longe sopra ou vem correndo, e se bate de cabeça na parede perde um cristal. Os números estão em
  `DRAGON` e `gems` (`src/game/foes.ts`), e as provas em `tests/unit/dragon.test.ts`. O **urso do veio** tem um cristal só, nas costas: é nele que se aprende.
- **O que se mediu dele**, com o jogador que erra metade das esquivas e toma uma poção a cada 12 s: no nível 18 vence 6 vezes em 12; no 20, 8; no 23, 10. A luta dura de 91 a 123 s, e
  os cristais acabam perto da metade dela. A toca tem 48 por 36 m, e ele a segue inteira: só desiste de quem sai pela galeria.
- **Molhados**, os três levam 22 de lua a cada golpe. No Passo há cervos e um urso brancos, que prendem o passo.
- **O que se mediu na 0.9**, com um jogador simulado que perde duas esquivas em cinco, hesita e não usa poção, 8 minutos em cada lugar, no nível de entrada: caiu nenhuma vez na Clareira, 5 no
  Covil, 5 no Pasto, 4 na Barranca, 2 na Eira, 7 na Várzea, 4 na Mata dos Druidas, 5 no Campo Branco, 3 na Toca, nenhuma na Vigília e 3 no Coração da Mata. `tests/unit/hunt.test.ts` cobra que cada grupo se vença
  no nível de entrada, e que não caia depressa demais.

### Os lugares em volta de Montferraz, contra os antigos

O mesmo jogador simulado em todos: perde duas esquivas em cinco, hesita e não usa poção. A coluna do dinheiro soma as moedas e o que os despojos valem vendidos. As partidas são de 8 a 16 minutos por linha: servem para
comparar um lugar com o outro, e não como promessa de quanto se ganha.

| Lugar | Nível | Centelhas por minuto | Dinheiro por minuto | Quedas |
|---|---|---|---|---|
| Estrada Apagada | 14 | 821 | 359 | 8 em 12 min |
| Mata dos Druidas | 14 | 857 | 220 | 3 em 16 min |
| **Brejo Morno** | 14 e 16 | 751 e 842 | 204 e 236 | 6 em 12 min |
| Campo Branco | 18 | 1.278 | 393 | nenhuma em 16 min |
| **Ferro-Velho** | 17 e 19 | 1.126 e 1.248 | 370 e 430 | 2 e 1 em 12 min |
| Toca do Urso Branco | 20 | 1.446 | 396 | 1 em 16 min |
| **Derrubada** | 19 e 21 | 1.348 e 1.709 | 467 e 528 | 6 e 3 em 12 min |
| **Bairro Velho** | 21 e 23 | 1.792 e 1.629 | 712 e 636 | 5 e 6 em 12 min |
| Cemitério da Vigília | 24 | 1.411 | 642 | 2 em 16 min |

As linhas de Estrada Apagada, Bairro Velho e Derrubada são de antes da 0.19.2. Desde ela, todo lugar de obscuro é de nível 30+. Medido no nível 30, com o melhor que se tem sem ter lutado com eles, 10 minutos por lugar:

| Lugar | Centelhas por minuto | Moedas por minuto | Quedas em 10 min | Duração de uma luta |
|---|---|---|---|---|
| Estrada Apagada | 1.992 | 474 | 4 | 21 s |
| Bairro Velho | 2.615 | 619 | 6 | 22 s |
| Derrubada | 2.231 | 415 | 4 | 24 s |
| Cemitério da Vigília, para comparar | 1.644 | 598 | nenhuma | 12 s |

### Os lugares em volta de Crowford

O mesmo jogador simulado, no nível 30, 8 minutos em cada um:

| Lugar | Centelhas por minuto | Moedas por minuto | Quedas em 8 min | Duração de uma luta |
|---|---|---|---|---|
| Portas Velhas | 2.167 | 318 | 1 | 18 s |
| Boca da Montanha | 1.960 | 538 | 4 | 18 s |
| Casa Treze | 3.736 | 396 | 4 | 28 s |


## As provas da terra

Quatorze atividades que não são luta, feitas uma vez cada (`src/world/deeds.ts` diz onde ficam; `src/game/deeds.ts` faz a conta; provas em `tests/unit/deeds.test.ts`).

| Prova | Quantas | O que se faz | O que deixa |
|---|---|---|---|
| Seara | 6 | Ceifar todos os feixes, com qualquer golpe ou skill, antes do tempo acabar: de 8,8 a 12,6 s | +10 de vida |
| Poste perdido | 8 | Alcançar a chama em 5 a 8 paradas e trazê-la de volta. O tempo só dá para quem corre | +6 de lua |

Todas juntas dão 60 de vida e 48 de lua. O tempo de cada seara foi medido com um jogador simulado: quem não para termina com 14% a 38% do tempo de sobra; quem fica metade do tempo parado perde.

## Os chefes da terra

Três arenas a céu aberto, cada uma com duas ondas e um dono. Entrar fecha o portão; quem sai dali vencedor não a acorda de novo.

| Chefe | Onde | Vence, em 8 lutas simuladas | Dura | Prêmio |
|---|---|---|---|---|
| O Espantalho | Templo Caído, no outono | nível 3: 2; nível 4: 4; nível 6: 5 | 42 a 47 s | 300 moedas, 600 centelhas, Olho de botão |
| A Lavadeira | Portão do Sul, na chuva | nível 10: 6; nível 11: 6 | 64 a 66 s | 700 moedas, 1.600 centelhas, Sabão de cinza |
| O Cobrador | Lago Gelado, no Passo | nível 15: 6; nível 17: 5; nível 20: 8 | 81 a 90 s | 1.200 moedas, 3.200 centelhas, Aliança do Cobrador |

O jogador simulado perde metade das esquivas e bebe uma poção a cada 12 s, abaixo de meia vida. O tempo é só o do chefe. Os números estão em `LAND_GUARDS` (`src/game/guardians.ts`).

## A cisterna

A parte de cima é a de sempre. **Com o tanque vazio** se vê, na parede dele, o arco do ralo: por ali se desce às Eclusas, ao viveiro das vieiras, onde os atlantes moravam, e à nascente. Duas paredes têm uma racha
com coral saindo por ela, e cedem no terceiro golpe, como as da mina.

| Arca | Onde | O que tem |
|---|---|---|
| A do caminho | Na sala da balsa | 480 moedas, 450 centelhas |
| A do ralo | Atrás da parede rachada do corredor | 560 moedas, 800 centelhas, Argola do ralo |
| A do viveiro | Atrás da parede rachada das vieiras | 840 moedas, 1.500 centelhas, seis escamas, Concha muda |
| A da nascente | Com o leviatã no chão | 1.300 moedas, 2.600 centelhas, dez escamas, quatro gotas |

**O leviatã** vive na bacia e segue a beira por dentro. Com água em volta, só 14% do dano chega nele. Há **duas comportas**, uma em cada canto: girar uma esvazia a bacia em 1,5 s, e por 9 s ele fica encalhado na
pedra, sem atacar e levando tudo. Depois a água volta de uma vez, empurra quem ficou colado, e aquela comporta emperra até se girar a outra. Abaixo de 55% da vida, cada volta traz atlantes, até três de pé. De perto
morde e cai de peito; de longe varre com um jato, que atrasa as recargas, ou chama a água para debaixo de quem corre.

Com o jogador simulado que perde metade das esquivas, bebe uma poção a cada 12 s e sabe girar as comportas: no nível 15 vence 1 vez em 8; no 17, 6; do 18 ao 22, 7. A luta dura de 76 a 104 s, com 4 ou 5 giros. Os
números estão em `LEVIATHAN` (`src/game/foes.ts`) e `BASIN` (`src/world/cisterna.ts`), e as provas em `tests/unit/cisterna.test.ts`. O mapa dela está em `src/world/cisterna.ts`; o que se vê embaixo, em
`src/models/depths.ts`, e o corpo dele, em `src/models/leviathan.ts`.

## O pomar

Do mirante sai uma ponte para cima: um patamar, **três terraços** com gigantes, uma pedra que anda, a soleira e, no alto, **a copa**. Duas ilhas ficam fora do caminho.

| Arca | Onde | O que tem |
|---|---|---|
| A da sobra | Na ilha da pedra que anda, embaixo | 540 moedas, 550 centelhas |
| A da raiz | No segundo terraço há uma raiz enrolada na beira: no terceiro golpe ela cede e vira ponte | 680 moedas, 1.200 centelhas, Tesoura de poda |
| A da pedra | Encostada no primeiro terraço, uma pedra que só anda com alguém em cima. Ela volta para buscar quem ficou | 960 moedas, 1.900 centelhas, três medulas, Anel de enxerto |
| A do altar | Atrás da copa, com o Pomareiro no chão | 1.700 moedas, 3.600 centelhas, seis medulas, duas brasas |

**A copa** são dezenove lajes soltas. A marreta do Pomareiro racha a laje em que cai, ou duas, abaixo de metade da vida dele: ela avisa por 0,85 s, despenca, e volta 9 s depois. Nunca faltam mais de sete, e a da
entrada fica sempre. Cair ali leva 16% da vida e devolve o herói a uma laje inteira.

**O Pomareiro** tem casca de laje: de guarda fechada, só 30% do dano passa. **Se a marreta erra, a arma fica presa por 2,6 s** e ele leva tudo. De perto ele varre ou desce a marreta; de longe, ou com um buraco no meio,
salta até o herói ou chama a raiz.

Com o jogador simulado que perde metade das esquivas, bebe uma poção a cada 12 s e olha onde pisa, em oito lutas por nível: no 21 vence 4; no 23, 6; no 24 e no 26, 7; no
28, 5. As vitórias duram de 76 a 116 s, com 3 a 4,5 marretadas presas por luta. Nos terraços o mesmo jogador faz 1.346 centelhas por minuto no nível 21, 2.044 no 23 e 2.198 no 25. Do 27 em diante o Coração da
Mata rende mais: 2.535 contra 2.266 no 27, e 2.914 contra 2.268 no 29.

Os números estão em `KEEPER` (`src/game/foes.ts`) e em `SLAB` e `ORCHARD` (`src/world/pomar.ts`), e as provas em `tests/unit/pomar-alto.test.ts`. O que se vê está em `src/models/orchard.ts`, e o corpo dele, em
`src/models/fallen.ts`.

## A torre e a Valquíria

Contra as nove skills, com os números antigos, a torre toda caía 8 vezes em 8 e cada chefe durava uns 40 s. Agora cada andar tem um nível, que o menu da torre mostra, e a vida e a força de cada chefe
foram medidas nele (`HARD` e `FLOOR_LEVELS`, em `src/game/guardians.ts`). O combate de antes, guardado inteiro, continua com os números dele.

| Andar | Nível | Vence, em 8 | O chefe dura |
|---|---|---|---|
| I | 6 | 5 | 48 s |
| II | 8 | 6 | 57 s |
| III | 10 | 6 | 57 s |
| IV | 12 | 7 | 68 s |
| V | 14 | 4 | 71 s |
| VI | 17 | 6 | 84 s |
| VII | 20 | 5 | 94 s |
| VIII | 23 | 4 | 86 s |
| IX | 26 | 6 | 83 s |
| X | 30 | 4 | 97 s |
| Arena da Lua, a Valquíria | 20 | 5 (de 10) | 64 s |

É o mesmo jogador simulado dos chefes da terra: perde metade das esquivas e bebe uma poção a cada 12 s, abaixo de meia vida. A Valquíria foi medida de novo com os golpes que ganhou, em dez lutas e sem poção.

### As ondas

Cada andar tem quatro ou cinco ondas, de cinco a nove inimigos, e cada um chama outro povo da terra: lobos no Alicerce, máquinas na Fornalha, os da água na Cisterna, obscuros na Sala das Tábuas (`WAVES`, em `src/game/realms/torre.ts`).
Na torre eles têm mais vida e batem mais forte que na terra, e um ou dois a mais atacam ao mesmo tempo (`tier.bold`). Medido no nível de cada andar, com quem perde metade das esquivas e não bebe nada: antes uma onda custava de 0 a 45% da vida;
agora custa de 2 a 71%, e dura de 10 a 24 s. Quem cai volta na onda em que caiu, com a vida cheia.

### Os mestres de arma

Nos andares pares, antes do guardião, vem um duelo. São cinco pessoas do tamanho do herói, que subiram antes dele e não desceram. Os números e as sequências de cada um moram em `src/game/duelists.ts`, e não passam pelas contas do andar.

| Andar | Quem | Como luta | Vence, em 8 | O duelo dura |
|---|---|---|---|---|
| II | Iago da Lança | Três estocadas seguidas, a varrida comprida, o salto por cima da haste e a arremetida | 4 | 24 s |
| IV | Berenice das Facas | Cinco cortes colados, a volta em torno do herói e um leque de facas ao recuar | 7 | 33 s |
| VI | Jacira do Arco | Foge e atira: flecha reta, três em leque, chuva de flechas, e um chute em quem encosta | 6 | 33 s |
| VIII | Damião da Corrente | Puxa quem está longe, gira em volta de tudo e desce o badalo | 3 | 39 s |
| X | Otávio do Montante | Cortes largos de ida e volta, e o talho que racha o chão em linha | 4 | 41 s |

- **Encadeiam.** Um golpe emenda no outro sem ele voltar a andar (`link` e `chains`). **Aparar qualquer um corta o resto da sequência**, e sair de vez do alcance também.
- **Saem da frente** do golpe que veem armar perto deles, com um passo de lado, para trás ou em volta. Depois passam de quatro a cinco segundos sem poder.
- **Da metade da vida em diante** descansam menos e soltam as sequências que guardavam.
- **Flecha e faca se aparam** como um golpe, e quem fica de guarda aberta é quem atirou, esteja onde estiver.
- As provas estão em `tests/unit/duelists.test.ts`.

### O cientista

Atrás do décimo andar fica a cidade da Lua, e diante do farol dela, o Lázaro. Ele usa o mesmo sistema dos mestres, com dez golpes: a garra de ida e volta, a cravada que racha o chão, o sumiço que reaparece às costas, três chamas em leque, a
chuva de chama, a onda em volta, o recuo e a investida.

- **A luta se perde, e faz parte.** Morrer antes da hora é derrota comum, e dá para tentar de novo. Quando a vida dele chega a um quarto, ele trava a mira no herói por 3,2 s e o derruba com um golpe que não se esquiva, não se apara e não se
  segura (`DOOM`, em `src/game/duelists.ts`; `condemn` e `seal`, em `src/game/rules.ts`). Daí a história segue: a passagem do topo se fecha, e ele acorda no Refúgio.
- **Medido** com o jogador de teste e frascos: quem perde metade das esquivas chega ao golpe final em 6 de 8 tentativas no nível 30 e em 5 de 8 no 27; quem não erra, sempre. Dura cerca de um minuto.
- **A imagem dele falha.** As letras do lado obscuro escorregam em faixas, trocam por outras e deixam uma sobra vermelha e uma azul. Vem em rajadas, cresce conforme ele apanha, estoura quando ele some, e no golpe final toma o corpo todo. O nome
  dele embaralha junto, no painel e na conversa; a fala, não. A chama no peito é a única coisa que nunca treme. Quando e quanto está em `src/game/tear.ts`; quem tira as letras do lugar é a engine (`src/engine/ascii/tear-pass.ts`).
- Quem já tinha vencido os dez andares entra pela linha "A passagem do topo", na lista da torre.
- As provas estão em `tests/unit/farol.test.ts` e `tests/unit/tear.test.ts`.

## Os três herdeiros

Um em cada terra, ao lado de onde a força está presa (`src/world/heirs.ts`). Primeiro a prova, depois a luta. As provas estão em `src/game/tasks.ts`, e o que se vê delas, em `src/game/realms/palco.ts`.

- **A última colheita (Simão).** Sessenta e quatro feixes, e quem corta mais da metade ganha. Sozinho ele leva 11 s até a metade. Um jogador simulado que fica parado um terço do tempo ganha dele; o que fica parado
  mais da metade perde ou ganha por pouco.
- **As três comportas (Lídia).** Cada uma fica 8,6 s aberta, e o relógio só anda depois da primeira. São 54 m entre elas, correndo.
- **Uma brasa (Abel).** Cinco braseiros, do da curva da estrada até ele. O vento sopra 1,3 s a cada 3,5 s e avisa 0,8 s antes: parado, a brasa aguenta; andando, apaga. Apagou, é voltar ao último braseiro aceso.
- **As lutas** se ajustam à força de quem chega (`HEIR.temper`, em `src/game/duelists.ts`), porque se chega a eles em qualquer nível. A roda se fecha a 9,5 m, e quem é levado para longe larga a luta sem perder nada. Os
  grupos do caminho não acordam durante uma prova, e durante a luta não há mais ninguém por perto. O peso do golpe de cada um está em `HEIR.weight`. Medido com um jogador simulado, sem frasco, nos níveis 4, 11 e
  20: quem acerta as esquivas vence as 18 lutas de cada um, em 40 a 63 s; quem erra metade delas vence 13 de 18 do Simão, 15 da Lídia e 10 do Abel.

## O décimo terceiro

O Heitor (`serpentario`, em `src/game/duelists.ts`) luta com duas serpentes de luz nos braços e um baralho. Antes de cada golpe grande ele tira uma carta, que aparece acima da cabeça dele e some na hora em que o golpe sai:

| Carta | Golpe | O que fazer |
|---|---|---|
| Serpente | O bote, comprido e estreito, a até 5,6 m | Sair para o lado |
| Xis | A constelação do Serpentário no chão | Ficar entre os fios |
| Torre | As duas mãos no chão | Sair da frente |
| Lua | Some e aparece atrás | Virar-se |
| Estrela | Chuva em volta do herói | Não parar de andar |
| Roda | Varre tudo em volta dele | Afastar-se |

Os golpes de leque e o baralho atirado não têm carta: são os curtos. Medido no nível 30, com uma poção a cada 12 s: quem acerta as esquivas vence 6 lutas em 6, em 82 s; quem erra metade vence 10 em 18.

## O treino no espantalho

Na beira da estrada, a oito metros de onde se acorda, um espantalho ensina o combo (`src/game/drill.ts`): encalço, chute, preamar, condensação, colheita, volta, vazante e caça. Primeiro no tempo do
jogador, sem castigo por errar; depois as oito seguidas, com 2,2 s no máximo entre uma e outra. No nível 1 a sequência cabe na lua que se tem, sem beber frasco: o teste a emenda em cerca de 3 s. O
espantalho não luta, não cai e não conta como inimigo. A página do diário dá 40 moedas e 80 centelhas, uma vez, e só aparece em jornada nova.

## As primeiras lições

Uma de cada vez, só quando serve, e some quando ele faz: andar, ceifar, investir, aparar, a primeira skill, emendar com o chute, segurar a tecla que combina, quebrar a guarda, o frasco, a seiva, colher, correr
e o mapa. Quem não faz em 14 segundos é deixado em paz, e quem já passou do nível 5 não ouve nenhuma. Estão em `src/game/lessons.ts`.

## A mina

A parte de cima é a de sempre. **Colhido o outono**, a raiz que tapava a descida seca, e atrás da sala das raízes se abrem três galerias em volta de um anel, que são o Veio Fundo, e
o ninho. Duas paredes não são parede: têm uma racha e um fio de cristal, e cedem no terceiro golpe. O jogo não avisa.

| Arca | Onde | O que tem |
|---|---|---|
| A do nicho | No caminho | 360 moedas, 300 centelhas |
| A da parede da galeria | Atrás da parede rachada do poço | 620 moedas, 900 centelhas, Anel do capataz |
| A da parede do veio | Atrás da parede rachada da galeria dos ursos | 900 moedas, 1.800 centelhas, uma lasca, Ponta de picareta |
| A do ninho | Com o dragão no chão | 1.500 moedas, 3.000 centelhas, três lascas |

O Anel do capataz e a Ponta de picareta não se vendem em loja nenhuma. O mapa dela está em `src/world/mina.ts`, e o que se vê, em `src/models/mine.ts`.

## O diário

**N**, ou pela pausa. É o caderno dele, na voz dele: à esquerda os títulos, à direita o que anotou, com a contagem em riscos de pena. As setas dos lados viram a folha,
de *O que falta* para *O que já foi*. **Enter** marca o lugar no mapa.

- **Sinais.** A lanterna marca a campanha, e a carta com lacre, o pedido de alguém: em cima de quem tem algo para ele, no canto da tela e na margem de cada página. Com um visto, dá para entregar; cinza, falta nível.
- **Nível.** Trinta e um pedidos só aparecem um pouco antes do nível do lugar para onde mandam (`level`, em `diary.ts`). A campanha nunca espera por nível, e o lugar continua aberto para quem quiser ir cedo.
- **Quem escreve.** A Lua puxa o fio principal: o sino do Refúgio, os três dons e a torre. O resto são pedidos dos moradores, que entram no diário quando se fala com
  eles; um abre o seguinte. Cada pedido leva a um lugar, a um bicho e, quase sempre, a uma peça que alguém aprende a fazer.
- **Entregar** é com quem pediu, na primeira linha da lista dele.
- **As peças ensinadas** aparecem na loja desde o começo, como *por aprender*: Galho em brasa, Anel de orvalho, Pele de urso, Manto do inverno e Galope.
- **Quem já jogava** não perde nada: os dons colhidos contam como páginas fechadas, sem prêmio de novo.
- As páginas e as regras estão em `src/game/diary.ts`; a forma como se leem, em `src/game/ui/notebook.ts`. Página nova é uma entrada em `PAGES`.

## Níveis, preços e dificuldade

**A tela da igreja.** Em cima, o nível, com um fio de luz que se enche com as centelhas. Embaixo, os dez poderes, cada um com o sinal da skill e cinco velinhas: cada ponto
acende uma. As setas andam, **Enter** acende, **Q** apaga e devolve a vela; com o mouse, clica-se na própria vela. As velas são desenhadas em `src/game/ui/altar.ts`.

**Na igreja.** Um nível custa `92 x nível^1,66` centelhas: 92 no primeiro, 919 no quarto, 4.205 no décimo. Até a 0.8 eram `82 x nível^1,57`. Dá 6 de vida, 5% de dano e um ponto de poder. Tirar um ponto o
devolve, sem custo. Do 1 ao 30 são 280.889 centelhas,
contra 191.087 antes. Pela caça medida, no lugar certo para cada nível, um nível leva 0,7 minuto no
primeiro, 3,9 no terceiro, 5,2 no sexto, 8,1 no oitavo, 7,5 no décimo, 8,8 no décimo segundo, 10,8 no décimo sexto, 11,1 no vigésimo segundo e 12,3 no vigésimo quinto. No Coração da Mata
cai para 7,4 a 8,5: é o prêmio de quem chega lá, com 2.779 a 2.951 centelhas por minuto, contra 1.567 na Vigília. Antes, eram 5 a 7 minutos do oitavo ao décimo oitavo.

| Poder | O que cada ponto dá |
|---|---|
| Ceifa | 3,5% de dano em tudo o que a foice faz |
| Aparar e guardar | 20 ms de janela, 18% de contra-ataque, 0,75 de lua a menos por golpe na guarda |
| Encalço | 30% de dano, e devolve 2 de lua ao acertar |
| Chute Ruptor | 7% de chance de crítico em tudo, por 6 s depois de acertar. Sem ponto nenhum já são 15% |
| Preamar | 22% de dano, e quem está no ar leva 5% a mais |
| Condensação | 13% de dano |
| Colheita | 8% de dano na ida e na volta; do quarto nível em diante, a volta devolve 4% em vida |
| Caça às Bruxas | 14% de dano, e enche 10% mais depressa |
| Marca da Caçada | O alvo sofre mais 8% de dano, e dura 10% a mais |
| Vazante | 22% de dano, e derruba por 0,15 s a mais |

A régua é o tempo que um jogador simulado leva para limpar os grupos da Várzea e da Mata dos Druidas no nível 13, em 24 repetições. Até a 0.8.1 todo ponto dava 16% de dano à skill
dele e a Ceifa dava 9% a tudo: doze pontos em Ceifa, Colheita e Condensação deixavam a luta 55% mais rápida, e os mesmos doze em Chute, Marca e Encalço, 1% mais lenta.
Agora são 28% e 20%. `tests/unit/church.test.ts` não deixa os jeitos de gastar se separarem de novo. Os números estão em `PER_SKILL` (`src/game/journey.ts`).

**Nas lojas.** As peças custam de 22% a 63% mais que na 0.7, e poções e comidas, de 33% a 42%. Os grupos das estradas têm 27% mais vida e ferem 14% mais; os das masmorras,
29% e 18%.

## A câmera

A letra encolhe quando a câmera se afasta: de 10x16 para 8x12 pixels abaixo de 88% da distância. Um tamanho a menos, 6x10, foi testado e descartado: a letra vira
textura. Desenhando em software custa 23% a mais por quadro; na placa de vídeo ainda não foi medido. Em Opções, *Detalhe ao longe* desliga.

### O combate de antes

As magias (Crescente, Constelação, Eclipse, Lâmina Acesa, Lua Cheia), o golpe carregado e os comandos por direção saíram das teclas e **não foram apagados**:
as regras e os efeitos continuam no código, no conjunto `antigo` de `Fight.kit`, e os testes deles continuam rodando. O jogo inteiro como era está no
commit `794275a`. Os pontos gastos neles na igreja voltaram para o jogador.

## As peças de Montferraz

| Peça | Tipo | O que dá | Preço | Pede |
|---|---|---|---|---|
| Ponteiro parado | Amuleto | dano +30%, contra-ataque +40% | 2.700 | 10 engrenagens, 1 válvula. Depois de "A hora certa" |
| Colar de navalhas | Amuleto | dano +34%, 3 de vida por caído | 3.400 | 18 dentes, 2 trufas. Depois de "Um prato quente" |
| Anel de mola | Anel | dano recebido -13%, postura +15% | 2.150 | 8 engrenagens |
| Anel de etiqueta | Anel | dano recebido -17%, dano +6% | 3.200 | 3 etiquetas, 12 fuligens. Depois de "O nome de cada um" |
| Fita azul | Anel | dano recebido -17,5%, cada caído devolve 2 de vida | 3.300 | 8 lascas. Depois de "A fita azul" |
| Última machadada | Encaixe | dano +12%, postura +18% | 3.600 | 14 lascas, 6 placas. Depois de "A primeira machadada" |
| Anel de pavio | Anel | dano recebido -21%, lua +12% | 4.300 | 2 pavios, 14 fuligens. Depois de "Quem apaga os postes" |
| Negrume | Encaixe | dano +9%, crítico +10% | 3.900 | 1 pavio, 24 fuligens. Depois de "Quem apaga os postes" |
| Avental de caldeireiro | Armadura | vida +76, dano recebido -10% | 3.500 | 12 dentes, 6 engrenagens |
| Casaca de gala | Armadura | vida +94, dano recebido -11%, crítico +5% | 5.200 | 5 etiquetas, 14 placas. Depois de "Onze postes" |
| Pistão | Encaixe | skills +18%, postura +20% | 2.700 | 12 engrenagens, 1 válvula. Depois de "As mulas de ferro" |
| Apito de vapor | Encaixe | luar +25%, crítico +9% | 2.900 | 2 válvulas, 8 dentes |

Nenhuma vence em tudo uma do Refúgio que custe o mesmo ou mais, e `tests/unit/gear.test.ts` cobra isso. No Campo Branco, no nível 18, o conjunto da cidade rendeu 1.212 centelhas por minuto e o do Refúgio, de preço parecido,
1.209; misturando os dois, 1.332 (16 minutos cada).

## As peças de Crowford

| Peça | Tipo | O que dá | Preço | Pede |
|---|---|---|---|---|
| A carta do Louco | Amuleto | dano +54%, crítico +8% | 9.600 | 10 cartas de criança, 10 ciscos. Depois de "As portas sem casa" |
| Anel de carvão | Anel | dano recebido -21,5%, dano +6% | 5.600 | 14 carvões. Depois de "Quarenta sobrinhos" |
| Anel do minuto | Anel | dano recebido -24%, crítico +8%, luar +15% | 7.400 | 14 ciscos, 4 cartas. Depois de "O papel do Martim" |
| Lente da Iolanda | Encaixe | crítico +18%, dano +8% | 5.200 | 8 cartas, 4 carvões. Depois de "Doze estrelas de cor" |
| Casaco de professor | Armadura | vida +134, dano recebido -13%, skills +15% | 11.200 | 16 ciscos, 10 carvões. Depois de "Contar até treze" |

## A bolsa

Uma tela com três abas (**I** ou Tab): Bolsa, Ferramentas e coleta, e Amuletos. Na primeira, à esquerda, três grades de espaços: poções e comidas, o que está guardado, e os despojos com os frascos. No meio, o escolhido,
grande e girando. À direita ele, de frente, com os seis lugares do corpo em volta.

- **Os espaços não mudam de lugar.** Vestir, tirar ou gastar troca o que há neles (`bagRows`, em `src/game/ui/trade.ts`). Cabem na grade todos os itens que existem.
- **O desenho de cada espaço sai do modelo do item** (`sketch`, em `src/game/ui/icons.ts`): visto uma vez de frente e passado para células de 4 x 6 pixels.
  Um item novo com modelo em `src/models/gear.ts` já aparece na bolsa.
- **Antes de vestir, os números mostram para onde vão:** em dourado o que sobe, em vermelho o que desce, com o valor de agora embaixo.
- As setas andam para o espaço mais próximo naquela direção, e passam das grades para o corpo. **Q** e **E** pulam de uma parte à outra. **2** e **3** põem a
  poção escolhida naquela tecla, ou a soltam dela. No controle: LB e RB pulam, X e Y são as duas teclas.

## Poções e comidas

As das lojas são o básico. Na 0.21 elas eram mais fortes: perderam perto de um terço da força, e o preço caiu junto. Quem quer das boas cozinha em casa.

| Nas lojas | Faz | Dura | Preço |
|---|---|---|---|
| Seiva de bétula | devolve 30% da vida (eram 40%); a próxima, 14 s depois | na hora | 22 (eram 32) |
| Chá de cinza | o frio não prende o passo; dano recebido -2% (eram -4%) | 45 s (eram 60) | 28 (eram 42) |
| Café de corvo | recarga das skills -8% (eram -12%) | 75 s | 46 (eram 68) |
| Pão do moinho | vida +20 (eram +30) | 10 min | 34 (eram 50) |
| Caldo de raiz | dano +7% (eram +10%) | 10 min | 52 (eram 78) |
| Torta do pomar | luar +20% (eram +30%) | 10 min | 60 (eram 88) |
| Guisado de caça | crítico +5% (eram +8%), +1 de vida por caído (eram +2) | 10 min | 70 (eram 105) |
| Peixe defumado | dano recebido -7% (eram -10%) | 10 min | 70 (eram 105) |
| Javali com trufa, só em Montferraz | dano +5% (eram +7%), vida +12 (eram +20) | 10 min | 80 (eram 118) |
| Tônico de vapor, só em Montferraz | mais uma investida seguida | 50 s (eram 75) | 48 (eram 72) |

| No fogão de casa | Faz | Dura | Leva | Saem | Nível do ofício |
|---|---|---|---|---|---|
| Elixir de amora | devolve 55% da vida | na hora | 4 amoras, 3 sálvias | 2 | 1 |
| Broa de castanha | vida +45 | 15 min | 4 castanhas, 3 trigos | 1 | 1 |
| Ensopado de abóbora | dano +12%, vida +15 | 15 min | 2 abóboras, 2 alhos, 2 sálvias | 1 | 3 |
| Sopa de telhado | luar +40%, dano recebido -4% | 15 min | 4 cogumelos, 3 hortelãs, 2 alhos | 1 | 5 |
| Xarope do Passo | o frio não prende o passo; dano recebido -8% | 90 s | 2 pinhos, 3 líquens, 2 camomilas | 2 | 7 |
| Geleia de mirtilo | dano recebido -12%, vida +15 | 15 min | 5 mirtilos, 3 trigos | 1 | 8 |
| Gasosa de lúpulo | recarga das skills -15%, mais uma investida seguida | 90 s | 3 lúpulos, 4 cevadas, 2 hortelãs | 2 | 10 |
| Chá de anis-estrela | dano +10%, crítico +5% | 90 s | 3 anises, 3 camomilas | 2 | 13 |
| Pão de estrela | crítico +10%, dano +7% | 15 min | 4 anises, 4 trigos, 2 cevadas | 1 | 14 |
| Banquete da colheita | dano +13%, vida +35, dano recebido -5%, luar +15% | 15 min | 2 abóboras, 3 trigos, 3 mirtilos, 3 cogumelos, 2 anises | 1 | 16, com o Caderno de receitas |
| Licor do ceifeiro | dano +12%, luar +40% | 90 s | 5 amoras, 3 lúpulos, 3 anises | 2 | 18, com dois pontos no Caderno |

Tomando ou comendo ele não para: só o braço da lanterna e a cabeça fazem o gesto (`src/game/sip.ts`). Os frascos de luar são da lanterna, e viram em cima da chama.
Uma poção e uma comida ao mesmo tempo; outra do mesmo tipo toma o lugar. O tempo só corre jogando. Regras em `src/game/pantry.ts` e `journey.ts`; as receitas, em `life.ts`.

## Life skill

A casa dele fica perto do Moinho Parado, entre o trigal e o riacho: um fogão, uma bancada, uma árvore de maestria e canteiros. Quem chega uma vez volta pelo mapa. As contas
estão em `src/game/life.ts`, sem tela; o trabalho batida a batida, em `foraging.ts`; onde fica cada coisa, em `src/world/gather.ts`; provas em `tests/unit/life.test.ts` e
`foraging.test.ts`.

**Colher.** São onze lugares, marcados no mapa, de oito ou nove pés cada. Um pé colhido volta em 20 s, e volta sendo outra planta: a volta inteira leva perto disso, então quem
chega ao último já acha o primeiro. Uma erva pede duas batidas; árvore e pedra, quatro. Andar, apanhar ou usar uma skill larga o trabalho, sem perder nada.

| Terra | Lugares | O que dá | Ferramenta |
|---|---|---|---|
| Bosque | Bétulas da Estrada, Castanhal do Oeste, Amoral da Mina | bétula, sálvia, amora, castanha, pederneira | de ferro |
| Vila da Chuva | Salgueiral da Chuva, Telheiro Caído | salgueiro, hortelã, cogumelo de telhado, ardósia | de ferro |
| Passo da Nevasca | Pinhal do Vento, Pedras Brancas | pinho, mirtilo, líquen, ferro frio | temperada |
| Montferraz | Horta dos Canos, Barranco do Cobre | plátano de rua, cevada, lúpulo de muro, cobre verde | temperada |
| Crowford | Jardim do Instituto, Encosta das Estrelas | teixo, anis-estrela, azevinho, quartzo de estrela | de adamantita |

**Ferramentas.** O Bastião vende as quatro primeiras no Refúgio: machado (90), foicinha (60), picareta (110) e enxada (70). As outras duas de cada tipo se fazem na bancada, com
material, despojo e moedas. Elas sempre dão certo e nunca quebram. Uma melhor que o preciso vai 15% mais depressa e tem 15% de chance de trazer um a mais, por nível de folga.

**A roça.** Seis canteiros, até doze com a maestria. Uma muda dá três ou quatro, e mais com a enxada boa. O que cresce conta só tempo de jogo: de 4 minutos (trigo) a 18 (anis).
O relógio é um só, `clockOf`. A Firmina vende mudas de trigo, camomila, alho e abóbora; as outras saem do que se colheu.

**Maestria.** O ofício vai até o nível 25, e cada nível dá um broto para a árvore de casa. São quatro galhos (coleta, terra, cozinha, bancada) e onze talentos, que pedem 32 brotos:
não dá para ter tudo, e **Q** devolve um broto quando ele quiser. Colhendo sem parar no lugar certo para a ferramenta, o nível 5 leva perto de 8 minutos.

**Amuletos.** Os 27 novos não se compram: 22 caem, cada um num campo de caça, e cinco se fazem na bancada. Todos podem subir a I, II e III, com **50%, 20% e 5%** de chance. Se falhar, o
amuleto quebra. Nada no jogo muda essa sorte, nem a maestria. Sem nível, um deles fica atrás do melhor de loja daquele ponto do jogo; com I, empata; com II, dá 40% a mais, e com III, o
dobro. Contando os que quebram, um I custa 2 sem nível, um II custa 10, e um III, 200.

| Lugar | Nível | O que cai ali | Caídos por minuto | Chance por inimigo | Tempo por amuleto |
|---|---|---|---|---|---|
| Clareira dos Soldados | 1 a 4 | Medalha riscada | 21,5 | 0,8% | 5,8 min |
| Covil dos Lobos | 3 a 6 | Osso que uiva | 24,2 | 0,7% | 5,9 min |
| Pasto dos Cervos | 4 a 7 | Guizo de galhada | 16,1 | 1,0% | 6,2 min |
| Barranco dos Ursos | 7 a 10 | Favo dormido | 14,1 | 1,2% | 5,9 min |
| Campo da Colheita | 8 a 12 | Espiga de ferro | 22,1 | 0,8% | 5,7 min |
| Várzea Alagada | 10 a 14 | Boia de cortiça | 20,1 | 0,8% | 6,2 min |
| Mata dos Druidas | 14 a 18 | Diapasão do coro | 12,5 | 1,3% | 6,2 min |
| Brejo Morno | 14 a 18 | Bolha do brejo | 6,3 | 2,6% | 6,1 min |
| Eclusas | 14 a 18 | Pérola turva | 15,8 | 1,0% | 6,3 min |
| Campo Branco | 16 a 20 | Floco teimoso | 27,4 | 0,6% | 6,1 min |
| Ferro-Velho | 17 a 21 | Manômetro | 12,3 | 1,3% | 6,3 min |
| Veio Fundo | 18 a 22 | Canário de latão | 15,1 | 1,1% | 6,0 min |
| Toca do Urso Branco | 20 a 24 | Luva sem par | 15,6 | 1,1% | 5,8 min |
| Terraços | 21 a 25 | Cabinho de maçã | 9,3 | 1,8% | 6,0 min |
| Cemitério da Vigília | 24 a 28 | Chapa do juramento | 21,5 | 0,8% | 5,8 min |
| Portas Velhas | 24 a 28 | Maçaneta de porcelana | 12,9 | 1,3% | 6,0 min |
| Boca da Montanha | 26 a 30 | Fole de bolso | 12,7 | 1,3% | 6,1 min |
| Coração da Mata | 26 a 30 | Rodela de tronco | 7,0 | 2,4% | 6,0 min |
| Estrada Apagada | 30+ | Chave de casa | 12,4 | 1,4% | 5,8 min |
| Bairro Velho | 30+ | Campainha de porta | 7,3 | 2,4% | 5,7 min |
| Derrubada | 30+ | Cunha de lenhador | 11,5 | 1,5% | 5,8 min |
| Casa Treze | 30+ | Ampola do Instituto | 7,6 | 2,2% | 6,0 min |

A chance muda de lugar para lugar para que o tempo seja o mesmo em todos, perto de 6 minutos de caça: um I sai em 12 minutos, um II em 1 hora, e um III em 20 horas, em média.
Quem mediu foi o jogador simulado (`src/game/bot.ts`), no nível do meio de cada lugar, duas partidas de 7 minutos de jogo (uma só no Coração da Mata e na Derrubada), contando
a caminhada entre os grupos e 12 s por queda. É uma régua para comparar lugares: quem joga de verdade pode levar mais ou menos. Chefes sozinhos não deixam amuleto.

**Quanto rende.** Uma volta de 20 minutos em cada lugar, vendendo tudo o que colheu, contra a caça na mesma terra (moedas e despojos, 3 minutos por lugar, o mesmo jogador simulado):

| Terra | Colhendo, com a primeira ferramenta que serve | Com tudo no máximo | Caçando |
|---|---|---|---|
| Bosque | 42 a 46 por minuto | 156 a 170 | 102 a 332 |
| Vila da Chuva | 67 a 70 | 219 a 233 | 242 a 249 |
| Passo | 109 | 312 | 414 a 453 |
| Montferraz | 120 a 125 | 337 a 356 | 389 |
| Crowford | 211 a 212 | 487 a 494 | 757 |

Colher nunca paga mais que caçar no mesmo lugar para quem está começando ali: o ganho dela é o fogão e a bancada.

## Ordem

1. Combate novo e inimigos espertos. 2. Farm, corrida e mapa. 3. Criaturas. 4. Som. 5. Cidade e lança.

## Em aberto

Se as magias antigas voltam como augments das skills novas, uma por skill, ou como outra coisa.
