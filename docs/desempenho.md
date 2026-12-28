# Desempenho: o que travava, o que mudou e como medir

Os números de tempo desta página foram medidos num computador **sem placa de vídeo**, que desenha tudo no processador. Servem para comparar o antes
com o depois. Não dizem quantos quadros por segundo uma placa de verdade faz.

## O que travava

| O que se sentia | A causa | Antes | Depois |
| --- | --- | --- | --- |
| Perto de 1 s de tela parada ao fechar o mapa | Os shaders das letras do mundo eram jogados fora ao abrir o mapa e montados de novo ao fechar | quadro de 1.015 ms | 170 ms, como qualquer outro ali |
| Tranco na investida | Cada vulto recalculava o corpo inteiro no processador e o mandava para a placa | 5,5 MB no pior quadro | 0,7 MB |
| Tranco ao chegar num lugar novo | O Three.js monta outro shader quando muda a quantidade de luzes da cena | 13 shaders num passeio por 15 lugares, na qualidade leve; 3 na cinema | nenhum |
| Peso fixo em todo quadro | O pano do casaco e do capuz era refeito com milhares de chamadas de função | 1,81 ms por quadro | 0,43 ms, com o mesmo resultado |

A regra que ficou: **nenhum shader se monta no meio do jogo.**

- `engine.prepareCell` deixa pronta a grade de cada tamanho de letra, e `setCell` guarda a que sai em vez de descartá-la.
- `engine.prepareSurfaces` monta, na abertura e em segundo plano, cada feitio de material.
- As luzes ficam fora da vista do Three.js (`unseen`, em `src/engine/scene/lights.ts`).
- Um teste conta os shaders ao abrir e fechar o mapa, e a conta tem de dar zero.

## O que o processador fazia à toa

No Refúgio, em 1080p, na qualidade Cinema, mandar um quadro à placa custava mais que o jogo inteiro. Três mudanças, cada uma conferida pixel a pixel em
sete lugares contra a versão anterior, sem nenhuma diferença:

| Mudança | Antes | Depois |
| --- | --- | --- |
| Cada etapa recebe só a lista do que desenha, em vez de percorrer a cena inteira | 5 voltas por 4.820 objetos | 1 volta |
| As luzes vão num bloco só, uma vez por etapa (`LightRig.pack`) | 800 listas reenviadas por quadro | 13 |
| Um material por feitio de malha: comum, repetida, com ossos | o shader era procurado de novo a cada troca | fixo |
| **Processador do desenho, por quadro** | **5,1 ms** | **2,7 ms** |
| **Ordens à placa, por quadro** | **3.712** | **2.344** |

## O que atrasava um quadro em cada tantos

Num vídeo da 0.10.3, em 144 Hz a 1080p numa RX 6650 XT, metade dos quadros saía em 6,9 ms, no limite da tela, e a taxa mesmo assim oscilava entre 104 e
144. O que pesava eram os picos. Estas três mudanças vão neles, com a imagem idêntica nos sete lugares, em Cinema e em 144 Hz:

| Mudança | Antes | Depois |
| --- | --- | --- |
| O painel da luta relê só as células com desenho, reaproveita o ruído e, em tela rápida, sai em quatro quadros (`Hud.steps`) | 4,6 ms num quadro só (p95 5,9) | até 1,3 ms por quadro (p95 1,9) |
| Uma volta só pela cena, sem o que está escondido (`src/engine/scene/walk.ts`) | desenho em 3,5 ms | 3,0 ms |
| Os dois quadros do revezamento: a cena num, as sombras e as letras dela no outro | 288 e 411 ms | 365 e 313 ms |

As duas primeiras são tempo de processador numa máquina sem placa de vídeo. A última é o quadro inteiro desenhado por software, em 720p: serve para
comparar um com o outro, não para dizer quanto leva numa placa. **Na RX 6650 XT ainda não foi medido.**

Uma tentativa ficou de fora: trocar o seno e o cosseno da sombra de canto por uma tabela deixou essa passada mais lenta, de 95 para 145 ms.

## A imagem não muda sozinha

Até a 0.10.1, com meta de quadros ligada, o jogo tirava efeitos, trocava a letra do herói e encolhia a imagem até 70% para tentar alcançar a meta. Numa
RX 6650 XT a 1080p ele fez isso com a placa gastando 3,7 ms num quadro de 8,6: quem segurava era o processador, e a imagem piorou sem ganhar nada. O
mecanismo saiu. O que aparece na tela é sempre o que está escolhido nas opções, e um teste guarda essa regra.

## Quadros gerados

Nas opções, "Quadros gerados". Vem desligado. O jogo alterna um quadro de verdade e um gerado (`engine.interpose`):

- o jogo não simula nada, e o mundo não é redesenhado: a imagem pronta desliza com a câmera, sem trocar de letra;
- quem anda (o herói, os inimigos) segue em linha reta, na velocidade em que ia, e é desenhado de novo por cima.

Um quadro gerado custou 28% de um inteiro. Correndo, investindo ou com a câmera parada, ele difere do quadro certo menos de um quarto do que diferiria
a imagem anterior repetida (`tests/gpu/gpu.test.ts`).

O que ele não faz:

- **Não cura engasgo.** Se um quadro de verdade demora, o gerado espera por ele.
- **O comando demora um pouco mais.** O jogo lê as teclas só nos quadros de verdade.
- Braços e pernas mudam de pose na metade da taxa; só o lugar de cada um anda em toda ela.
- Numa parada brusca, quem corria pode passar do ponto por um quadro.
- Com a câmera se aproximando ou se afastando, ou com "Letras misturadas" ligado, todos os quadros são de verdade.

Vale a pena em tela de 120 Hz ou mais. A 60 Hz, se o jogo já faz 60, ele só atrasa o comando.

## Como medir

"Contador de FPS" mostra, no canto de cima, quantos quadros chegam à tela e quantos deles são gerados. "Tempo de quadro" mostra quanto levam a metade,
95% e 99% deles, separando o jogo, o desenho no processador e a placa. Embaixo vem o peso de cada etapa na placa, em milissegundos, e o pico
dela (p95): a placa só aceita um cronômetro por vez, então cada quadro mede uma. Com "Revezamento", "mundo" e "letras" caem em quadros diferentes.

## Os modos de imagem

Os cinco têm o mundo em letra miúda. Um modo leve que a tirasse, como eram o Leve e o Equilibrado até a 0.11.0, parecia outro jogo e nem era tão leve: o
que pesa não é a letra, e sim quantas vezes a cena é olhada para escolher cada uma, os efeitos de lente e os pontos da tela.

| Modo | Pontos da tela | Contas por letra | Reflexo e feixes | Foco e rastro | Revezamento |
|---|---|---|---|---|---|
| PC fraco | metade de cada lado, ampliados em 2 vezes exatas | poucas | não | não | sim |
| Leve | 75% de cada lado | poucas | não | não | sim |
| Equilibrado | todos | poucas | sim | não | não |
| Cinema | todos | todas | sim | sim | não |
| 144 Hz | todos | todas | sim | só o foco | sim |

Tempo de um quadro em 1920 x 1080 no desenho por software (SwiftShader, quatro núcleos, dois testes ao mesmo tempo), em milissegundos. Serve para comparar
um modo com o outro, e não para dizer quantos quadros uma placa de verdade faz.

| | Praça | Lago | Vila | Passo | Torre |
|---|---|---|---|---|---|
| Cinema | 995 | 863 | 993 | 773 | 727 |
| Equilibrado, antes | 617 | 660 | 622 | 506 | 468 |
| Equilibrado | 588 | 558 | 591 | 461 | 454 |
| Leve, antes | 304 | 357 | 319 | 266 | 215 |
| Leve | 247 | 256 | 257 | 218 | 183 |
| PC fraco | 164 | 161 | 161 | 148 | 115 |

A Cidade do Vapor (0.12.0), medida sozinha do mesmo jeito, na praça e na avenida: Cinema 888 e 895, Equilibrado 612 e 642, Leve 292 e 235, PC fraco 175 e 143. No
processador, com nove passantes e quatro moradores, a praça leva 1,2 ms por quadro, contra 1,1 na mata.

A água nova, em 1600 x 900, antes e depois, na ponte grande, no vau, na vila e com árvore na margem: Equilibrado 374, 353, 430, 357 e 352, 352, 425, 360; Leve 148, 151,
178, 153 e 149, 154, 170, 153; PC fraco 104, 102, 119, 103 e 96, 104, 114, 100. Por isso ela vale em todos os modos.

Letras do mundo que trocam de um quadro para o outro com ele andando: Cinema 0,14%, Equilibrado 0,21%, Leve 0,19%, PC fraco 0,18%.

O conselho de qual modo cabe na placa (`src/game/advice.ts`) sai do nome dela e do tamanho da tela. É estimativa, ainda sem medida em placa integrada. Ele só
escolhe por conta própria na primeira vez que o programa abre, à vista, na janela de entrada; depois disso a imagem é sempre a que o jogador deixou.
