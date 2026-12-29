# Mundo vivo: combate de combo, espólios, som, torre por fora, salas e programa

O estado do jogo na versão 0.3.1. O que veio antes está em [mundo-e-menus.md](mundo-e-menus.md). Voltar atrás: `git revert` até `6dc778e`.

## O que mudou e porquê

- **Tela preta no Windows.** O passe que monta a imagem lia 19 texturas, e o Direct3D 11 aceita 16 por shader: o cenário sumia e a interface
  ficava. Agora são 15, sem perder nada (os atlas dividem uma textura, a chuva e a grade grande também). `tests/gpu/limits.test.ts` cobra o
  limite, e se um shader falhar a tela diz.
- **Combate.** Sequência de cinco golpes, golpe carregado no meio dela, golpes no ar, magias que marcam e se juntam umas com as outras, e o
  *fervor*, que cresce com a sequência. Inimigo comum aguenta mais, avança e revida entre golpes; os primeiros chefes têm mais vida e dano.
- **Vida e postura** ficam em cima de cada inimigo na briga: a vida em vermelho, e a postura, que enche em ouro, embaixo.
- **Clareira dos Soldados**, o primeiro lugar de caça, ao lado do Lago da Queda. Três grupos em volta de uma trilha (cinco guerreiros; três e duas lanças; um
  bruto com escolta), de pé nos postos. Quando um nota ou apanha, o grupo dele vem; quem foge mais de 17 m do posto os deixa voltar, inteiros. Cada
  grupo renasce 12 s depois de o último cair, e a tela diz quanto ele levou. Têm o dobro da vida dos da estrada, para algumas voltas caberem neles,
  metade do dano, e rendem metade. Limpar um grupo devolve um quarto da vida. Medido com jogador simulado, 12 minutos cada: quem joga a rotação
  limpa os grupos em 7,2, 6,3 e 14,3 s e fecha a volta em 45 s, sem cair; quem hesita metade do tempo leva 55 s e caiu 7 vezes. Lugares assim são
  descritos em `rounds`, na terra (`src/world/bosque.ts`), com as regras em `ROUND` de `src/game/rules.ts` e testes em `tests/unit/round.test.ts`.
- **Lobos.** Duas matilhas no Bosque e uma no Passo da Neve. Rodam a uns quatro metros e atacam quem está de costas ou ocupado, no máximo dois por
  vez: abaixam, acendem, saltam, mordem e fogem. Quem espera de frente ganha uns segundos, e só. O lobo do gelo prende o passo do herói por 2,2 s
  (62% da velocidade). Deixam presas, que o encaixe Sede pede. Corpo em `src/models/wolf.ts`, regras em `PACK` e `CHILL` de `src/game/rules.ts`. As
  feras têm só dois materiais, que trocam de cor conforme a terra.
- **Corrida, mapa e teleporte.** Shift segurado corre; **M** abre o mapa em maquete, com pontos, rota e teleporte. Veja [o rumo de RPG](rpg.md#o-mapa).
- **As nove skills**, e a Vazante, tomaram o lugar das magias e do golpe carregado. Veja [o rumo de RPG](rpg.md).
- **Espólios.** Cada caído larga o que tinha, com o nome por cima. **G** colhe com a lanterna: as letras do nome são sugadas pela chama.
- **Equipamento.** **I** ou Tab: o corpo com os seis lugares, e cada item modelado, girando, em letras. As lojas mostram o mesmo.
- **Densidade.** No perfil Cinema e no de 144 Hz o mundo inteiro usa a letra fina, que antes era só da torre e dos pisos. Os materiais de construção têm uma
  versão própria para ela em `src/models/density.ts`: o tom enche a célula e a letra marca só onde pega luz.
- **144 Hz.** Perfil próprio em *Qualidade*, no jogo e na janela de entrada. Os quadros se revezam: num, a cena; no outro, sombras, letras, reflexos e brilho
  (`engine.relay`). A imagem é a mesma do Cinema, sem o rastro de movimento. Medido só no desenho por software, em 720p: 33% menos tempo por quadro no Refúgio e 29% no Bosque. **Na RX 6650 XT ainda não foi medido.**
- **Câmera.** Segurar **Z** e rolar o mouse; também em Opções.
- **Som e música.** Gravações por cima do que é feito na hora: golpes que soam conforme quem apanha, voz de cada criatura, ambiente e música por
  lugar. Veja [o som](som.md).
- **Descanso.** Perto de um tronco com pedras, no caminho, **T** senta: a lanterna vira a fogueira e a vida volta. No Bosque há um na beira do
  lago, de frente para a cachoeira. A tela de título é esse lugar.
- **A torre por fora.** Entre um andar e outro, o jogador sobe a escada que dá a volta na torre, até a porta acesa. São 58 m, pouco mais de uma volta,
  com 3,6 m de largura: 11,6 s correndo, 8,5 s com investidas. Direita e esquerda sobem e descem, cima e baixo escolhem entre a parede e
  a beira, e não se cai. **T** pula a subida. Do segundo ao quinto andar a cidade encolhe lá embaixo; do sexto em diante, nuvem.
- **Entrar nas construções.** **T** na porta. A igreja do refúgio tem a nave, e é lá dentro que a Irmã Celeste atende. A primeira casa da vila tem
  lareira para descansar e uma arca, que rende uma vez. Quem entra no meio de uma luta vencida acha tudo lá fora como deixou; em luta a porta não abre.
- **Corpo do herói.** O de casaco bordado é o do jogo: roupa, cabelo, capuz e foice em `src/models/noble/`. **H** (RB + ↓ no controle) põe e tira o
  capuz, e a escolha fica guardada. Em Opções, *Corpo do herói* volta à capa ou ao corpo encorpado. O corpo tem letra própria (`bodyCell`, em
  `src/game/graphics.ts`): 3 x 4 pontos, a menor que a engine aceita. O tom da roupa vai por baixo dela (`body`, em cada material), e é o que mostra as dobras. De longe o
  bordado do casaco se recolhe na cor do pano, e quem desenha a roupa é um galão da largura de uma letra (`braid`, em `src/models/noble/noble.ts`).
- **Programa.** Janela própria, sem navegador: ver o README.

## Como funciona

- `src/game/realms/escada.ts` monta a torre por fora. O tamanho da subida é `CLIMB.to`, e a largura e a inclinação são `WALL`, `EDGE` e `TURN`.
  `game.ascend` põe o herói lá e `game.climb` é o passo do jogo na escada: as regras de movimento são as de sempre (`Place.ring` segura entre
  a parede e a beira), e o chão deixa de ser zero só ali (`demo.ground`).
- **A câmera da subida não orbita: ela vira nas quinas.** Girar invalida o histórico das letras. Medido em 720p, andar 2: parada no trecho, 0,05%
  das células do cenário trocam de letra por quadro; girando, 91%. Por isso ela fica parada e vira em 0,75 s quando ele chega à quina.
- `src/models/rooms.ts` faz as salas como um canto de duas paredes, com vãos de verdade: a luz que entra pelas janelas e cai no piso é a sombra da parede.
  `Place.room` é o retângulo onde se anda, `Place.doors` são as portas. `Fight.visit` guarda o lado de fora e `Fight.comeOut` devolve.
- **Mais uma sala:** a planta em `rooms.ts`, os números em `ROOM_LAYOUTS` (`realms/salas.ts`) e uma linha em `doors` do lugar de fora.
- O corpo comprido não é o mesmo esticado: `longLegs` muda a distância entre as juntas no esqueleto e em todos os clipes, e `slim` aproxima a roupa do osso.

## Limitações

- **60 FPS em 1080p na RX 6650 XT:** medido no jogo, em luta na Clareira, com o tempo de quadro na tela: p50 6,8 a 8,3 ms, p95 9,0 a 11,0, p99 10,6 a 16,5; só a
  placa, p95 7,3 a 8,1. A meta são 16,7. Lugares mais pesados e perfis de imagem diferentes não foram medidos.
- O som foi conferido por medida (pico, volume médio, faixas), não de ouvido.
- A dificuldade foi acertada com um robô; o controle de videogame não foi testado com um aparelho.
- O programa não tem assinatura digital: na primeira vez o Windows pergunta se deve abrir.
- Só duas construções têm lado de dentro. Não há ainda enigmas, minijogos nem história: dependem da lore.
