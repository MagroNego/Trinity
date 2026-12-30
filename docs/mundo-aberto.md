# Mundo aberto: o plano

O Trinity passa a ser um jogo de mundo aberto. Este documento separa o que já existe do que é plano, e muda a cada fatia entregue.

## A ideia

1. **O mundo é uma descrição só, em números** (`src/world`): rios, estradas, árvores, pontes, marcos. As regras perguntam a ela onde se pisa, o cenário
   pergunta o que desenhar e o mapa pergunta o que mostrar. Não há duas versões da mesma ponte.
2. **Só existe o que está em volta.** A câmera mostra uns 11 x 11 m de chão. O terreno é montado em pedaços de 20 m conforme se anda, no máximo um por
   quadro, e desmontado quando fica longe. O tamanho do mapa não pesa no quadro.
3. **A direção de arte não muda.** O mundo grande usa as mesmas regras de letra, luz e cor. Mais área não pode virar mais ruído.

## Regras de orçamento

| O quê | Limite |
|---|---|
| Quadro na RX 6650 XT, 1080p | 16,6 ms (medir com `npm run bench`) |
| Montar um pedaço de terreno | em fatias de 1,6 ms por quadro. Medido numa caminhada de 190 m, sem placa de vídeo: o pior quadro caiu de 27,8 para 3,8 ms |
| Texturas por shader | 16 (Direct3D 11) |
| Materiais | 256, porque o número viaja em 8 bits; terras que não aparecem juntas dividem vaga |
| Troca de letra com a câmera andando | não pode subir em relação ao que é hoje |

## O que já existe

- **O Bosque e a Vila da Chuva são uma terra só**, de 264 por 342 m, sem corredor: do lago se vai a pé a tudo. Três riachos, três pontes inteiras, duas caídas no meio
  (só a investida passa), dois vaus, o moinho com o trigal, cinco pousos com fogueira e catorze grupos de inimigos. Um grupo acorda quando se chega
  perto, e desiste de quem foge longe. Quem cai acorda na fogueira em que sentou por último, ou na mais perto das que já acendeu.
- **A Mina das Raízes** é a primeira masmorra, desenhada numa grade: grupos, uma arca e a raiz que diz onde fica a árvore.
- **A Cisterna Afogada** é a masmorra submersa. Duas rodas mudam a altura da água: cheia, uma balsa vira ponte e o tanque não deixa passar; vazia,
  desce-se por rampas ao fundo, onde os afogados acordam. O portão da volta só abre por dentro.
- **O Pomar Suspenso** é a masmorra aérea: ilhas em alturas diferentes, pontes, uma delas partida, e pedras que vão e voltam. Andando, a beira segura;
  investindo para o vazio ele cai de verdade, perde um pouco de vida e volta à última terra firme. Do mirante, o mapa inteiro fica conhecido.
- **O mapa** (tecla M) sai da mesma descrição do mundo. Mostra os lugares com a distância, marca um destino, e a tela passa a apontar para ele.
- **A Lua fala** pela lanterna, uma vez cada coisa. As falas estão em `src/game/moon.ts`.
- **A colheita do dom**: na árvore sem folhas. Depois dela parte das copas perde as folhas, o moinho volta a girar e os caídos rendem mais.
- **O segundo dom** fica na vila: no meio da chuva há um círculo onde não chove. Colhido ali, a chuva para aos poucos.
- **O terceiro dom** fica no Passo: um pedaço de chão onde a neve derrete. Colhido ali, a nevasca para e o céu abre. Com os três, o mapa aponta a Torre.
- **Cada dom dá uma força**: Outono, vida; Chuva, a lua enche mais depressa; Calor, golpes mais fortes. O mapa lista os que ele carrega.
- **A água** é transparente, reflete o que está na margem e sente quem passa: anéis, rastro em V, espuma nas pernas e respingo.
- **Trechos rasos** (`shallows`): vinte e um pontos dos riachos em que se anda por dentro d'água. O pé e o olho usam a mesma conta: onde a água mostra o fundo claro, dá
  para pisar. Nenhum fica perto de ponte quebrada, que só se passa investindo.
- **Relevo** (`src/world/relief.ts`): a água fica na cota zero e a terra sobe a partir das margens. A altura é calculada numa grade de um metro, um pedaço por vez, em fatias de menos de 1,5 ms e já para os pedaços que ainda não se veem; o pé, a malha, a sombra e
  os efeitos leem a mesma grade. O que se constrói pede um patamar (`pads`); a rampa em volta dele cresce com o desnível.
- **Nada tapa quem anda.** A câmera desce 0,7 m por metro de chão. Por isso a serra sobe devagar a partir do chão aberto que há atrás dela, e só vira paredão do lado em que fica atrás de quem passa. `tests/unit/relief.test.ts` percorre a
  terra inteira e cobra isso.
- **Morros de pedra** (`src/world/crags.ts` diz onde e quanto; `src/models/crag.ts` desenha): semeados à vista das estradas, longe de água, casa e grupo. A rocha barra corpo (`hold`) e golpe (`parted`), e a rota os contorna.
- **Montferraz**, a leste: `src/world/cidade.ts` diz onde fica cada quarteirão, poste, banco e passante; `src/models/city.ts` desenha; `src/game/realms/cidade.ts`
  monta. As casas do cais são mais baixas que as da avenida, para não a tapar. Iluminam os seis lampiões mais perto de onde se olha; os outros têm só o vidro aceso.
- **Em volta da cidade** (`src/world/leste.ts`): o Brejo Morno, com um riacho raso de ponta a ponta; o Ferro-Velho; e o Bairro Velho, com a praça de quatro postes (`Land.lamps`) e a cerca de escuro que corta as cinco estradas. O barro é cortado na margem da água por conta, em `src/game/realms/leste.ts`. O que há neles
  está em `src/models/outskirts.ts`, e os bichos, em `src/models/eastern.ts`.
- **A Semana do Papel** (`src/models/paper.ts`): o confete é um ladrilho de letras como o das folhas; cada serpentina é um fio de 24 letras que desce a mesma espiral, uma atrás da outra.
- **Fogueiras**: sentado numa, o mapa leva a qualquer outra em que ele já sentou. O mapa também diz, em uma frase, o que há para fazer agora.
- **Vida**: doze bandos de corvos que levantam voo, espantalhos, feno, carroças, nichos com vela, barcos e um segundo moinho, que já estava parado antes.
- **O tempo muda andando**: a chuva começa na mata e aperta até a vila, sem cortina.
- **Dia e noite.** Um dia são 24 minutos de jogo, uma hora por minuto, e a jornada nova começa às oito da manhã. O relógio (`src/game/hours.ts`) é o tempo de jornada, que para nos menus, no mapa e
  nas conversas e vai no que se guarda. A luz de cada hora está em `src/game/realms/daylight.ts`: das 7h36 às 16h36 cada lugar tem a luz com que foi desenhado; o poente vai até as 19h42, a noite, até as 5h12, e o dia volta às 7h36. Só mudam a
  cor e a força da luz. O sol não gira, porque a beira de uma sombra que anda trocaria de letra o dia inteiro. De noite chega ao chão entre 0,60 e 0,69 de luz, contra 0,69 da vila na chuva e 0,54 da estrada dos obscuros; `tests/unit/daylight.test.ts` cobra que nenhum lugar fique mais escuro que ela.
- **Onde a hora não muda nada:** Crowford e o que há em volta dela, os lugares dos obscuros, o Pomar Suspenso, as salas, a mina, a cisterna, a torre, a Arena da Lua e a cidade do alto. É o campo `open` do ar de cada lugar: sem ele, a hora não chega.
- **Os lampiões de Montferraz** acendem às 18h04, um a um, e apagam de manhã (`lampLit`, em `src/world/cidade.ts`). Os nove da estrada do oeste, depois de livres, são os últimos da ronda. O relógio da torre dá a hora do mundo.
- **Tudo no mesmo chão**: o Refúgio com a torre, a mata, a vila, o Portão do Sul e o Passo. Anda-se de um ao outro sem cortina, e o tempo muda no caminho: outono, chuva, neve.
- **Inimigos com sangue frio** (`tier.nerve`): no Bosque, nas masmorras e torre acima, revidam depois de menos cortes e descansam menos. Às vezes
  seguram a arma no alto e, solto o golpe, saltam até 2,6 m a mais atrás de quem fugiu cedo. O sinal de aparar só acende na hora certa.
- **Casa e moinho se desfazem** em letras quando ficam entre a câmera e ele, e voltam quando ele sai.
- **A colheita** escreve o nome do dom grande no ar, com as próprias letras, e a lanterna o desfia.
- **Letra miúda**, no perfil Cinema: mata, piso e parede de pedra na grade fina, e a laje aparece pelo tom e pela junta. Custa mais onde o
  piso cobre a tela. Tempo de quadro em 1280 × 720, **sem placa de vídeo** (só vale como comparação entre versões), da 0.4.3 para a 0.4.4: cisterna 443 → 484 ms,
  Bosque 203 → 385, Passo 250 → 456, andar IV 259 → 400, Refúgio 407 → 625. Desliga-se em Opções, em Letra miúda.
- **Na mata**, só com copas, moitas e pedras: com a câmera andando, a troca de letra nessa grade caiu de 0,13% para 0,009%
  das células por quadro; em troca o quadro ficou de 11 a 18% mais caro, medido sem placa de vídeo. Desliga-se em Opções.

## O que é plano

| Fatia | O que entrega |
|---|---|
| 4. Engine | Mais letra por tela onde couber, nível de detalhe por distância e por zoom, medição contínua |
