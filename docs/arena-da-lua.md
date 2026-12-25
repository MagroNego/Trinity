# A arena da lua: foice, ondas e valquíria

Rodada depois de [cachoeira, rio, folhas e montante](agua-folhas-montante.md). O ponto de partida é a tag `base-combate` (`4e26ff2`).

O começo do projeto deixava combate de fora. Agora ele existe, mas mora em `src/game`. A engine (`src/engine`) continua só
gráfica e não importa nada dali.

## Mudanças e porquê

| Pedido | O que mudou |
|---|---|
| Foice grande | `src/models/scythe.ts`: lâmina curva com fio aceso, gravura, dentes no dorso, fita e uma gema que ilumina em volta. O rastro do golpe é uma lua |
| Magias de lua e constelação | **Crescente** (Q): meia-lua que atravessa a linha. **Constelação** (E): estrelas se ligam sobre até seis alvos e caem. **Lua cheia** (R): desce no ponto com mais gente. A barra de lua enche com golpes que acertam |
| Percurso até uma arena | Trilha do quintal até o portão, com quatro pedras que acendem uma constelação quando se passa, uma emboscada no meio e uma arena redonda de muros quebrados, com a lua desenhada no piso |
| Hordas | Três ondas, de 4, 6 e 8 inimigos: guerreiro, lanceiro e bruto. Só dois ou três atacam ao mesmo tempo; os outros rodeiam |
| Chefe: valquíria grande, armadura prateada, manto vermelho, asas no elmo e nos ombros, machado de gelo | 3,4 vezes o tamanho de uma pessoa. Cinco golpes: varrida, volta, talho com linha de estacas, salto e chuva de gelo. Na metade da vida acelera. Com dano acumulado, cai de joelhos |
| Investida | 3,6 m em 0,24 s. Nos primeiros 0,2 s ninguém acerta. Saem duas emendadas (uma a cada 0,3 s) e depois é preciso esperar 0,95 s. Ele se desfaz em estrelas no meio e se refaz na chegada. O golpe colado nela sai com luar e fere 1,5 vez |
| Janela de dano curta, dano alto | A lâmina só fere durante 0,10 a 0,12 s de cada golpe, uma vez por inimigo. Um golpe derruba um guerreiro; o combo inteiro derruba um bruto |
| Elmo de cavaleiro com penacho, menos armadura, capa maior, azul místico | Gibão de couro com correias, um ombro só de aço, capa rasgada na barra com brilho em degraus, penacho e lâmina soltando faíscas |
| Valquíria menos exagerada e maior | Elmo liso que cobre os olhos, asas pequenas para trás, cabeleira solta |
| Capa sem a lua | Ficou só a constelação bordada |
| Valquíria com cores mais vivas | Vermelho mais forte com um pouco de luz própria (a noite azul o apagava), barra e cabelo dourados, prata mais clara |

A valquíria usa a proporção de guerreiras de elmo alado e cabelo solto da fantasia. O desenho é original e não copia
personagem nem símbolo de nenhuma obra.

## Como funciona

- **As regras não sabem que existe tela.** `rules.ts` recebe tempo e ordens, e devolve posições e acontecimentos. Por isso
  os testes jogam partidas inteiras em menos de um segundo.
- **A janela do golpe é conferida por trecho, não por quadro.** Com o jogo lento, um passo pode começar antes da janela e
  terminar depois dela: ainda assim o golpe conta, uma vez só. O teste repete o golpe com passos de 7 a 135 ms.
- **Tecla cedo demais espera a vez** por 0,26 s. Sem isso, a janela curta pareceria tecla que falha.
- **O mundo quase para num acerto** (45 a 100 ms). É o que dá peso, junto com o empurrão e o clarão no inimigo.
- **Todo golpe dela aparece no chão antes**, em vermelho: leque, faixa ou círculo. O fundo cresce, e tocar a borda é a hora do
  golpe. Vermelho é sempre perigo, azul é sempre magia dele e ciano é o gelo dela.
- **Ela não fica branca ao apanhar.** O clarão que serve aos inimigos pequenos apagava a prata e o vermelho num corpo do
  tamanho dela.
- **A crescente voa inclinada para a câmera.** Deitada, vindo na direção de quem olha, virava um risco.
- **O quadro abre para caber a luta** (165, 132 e 106 pixels por metro em 1080p) e fica entre os dois no chefe.
- **Limite do mapa:** até 2,4 m da linha do caminho. Quem encosta desliza pela beira.
- **Na engine:** corrida e golpes de corpo inteiro no animador, glifos soltos que tocam uma vez, e `engine.look` (clarão e
  dissolver por objeto). Luz cujo alcance só encostaria na quina da tela deixou de ocupar um dos oito lugares.

## Medidas

Na mesma máquina, sem placa de vídeo (desenho por software). O tempo serve só para comparar antes e depois.

| | `base-combate` | agora |
|---|---|---|
| Quadro na câmera `jogo`, noite, p50 (duas medições alternadas) | 698 e 665 ms | 752 e 734 ms |
| `stability:walk`, andando / parando | 15,8% / 15,2% | 16,1% / 16,9% |

O custo subiu de 8% a 10% na mesma câmera. O personagem novo tem mais peças, e o mapa ficou maior.

Glifos que trocam com a câmera andando e o relógio parado (24 quadros, luar):

| Câmera | cenário | detalhe | personagem |
|---|---|---|---|
| `arena` | 0% | 0% | 0% |
| `jogo` | 0% | 0,0042% | 0,0048% |

Lutas jogadas por um robô simples, sem tela, com quatro sementes: venceu as quatro, em 56 a 61 s da entrada ao fim, dos quais 26 a
29 s na valquíria. Ele perdeu vida em uma só (32 de 100). É um robô que desvia bem: a dificuldade para uma pessoa **não foi medida**.

A meta de 60 FPS em 1080p na RX 6650 XT **continua sem medida**. `npm run bench` agora mede também a luta.

## Segunda rodada: vulto e movimento

**Vulto.** A valquíria é grande e tapava o herói nos golpes dela. Agora, onde ela o cobre, ele aparece como um vulto azul
(`engine.through`). O cenário continua tapando. `node tools/hidden.mjs` mede: antes, em 15% dos instantes da luta mais da metade
dele ficava escondida; com o vulto, em nenhum instante menos da metade dele se lê. O quadro custa o mesmo com e sem ele
(422 e 419 ms em software, dentro do ruído).

**Corrida.** Medida no mesmo percurso (reto, virada de 90°, meia-volta e parada):

| | antes | agora |
|---|---|---|
| quadril sobe e desce a cada passada | 22,8 cm | 5,6 cm |
| cabo da foice gira, correndo reto | 45° | 5° |
| maior tranco na virada | 2566 rad/s² | 589 rad/s² |
| maior tranco correndo reto (pernas) | 781 rad/s² | 889 rad/s² |

A passada é outra (clipe de sprint, da mesma biblioteca), o tronco se inclina, e a mão carrega a foice por mola: ela vai rente ao
chão, atrasa e abre nas curvas. O corpo também vira por mola; as regras continuam virando na hora, então o comando não atrasa.

**Golpes.** Os três são um movimento só, para o mesmo lado: corte aberto, giro de corpo inteiro que pega em volta toda, e salto com a
foice descendo. As janelas de dano continuam de 0,11 a 0,12 s. O robô, em oito sementes, vence todas em 57,2 s em média (antes, 58,3 s)
e perde 86 de vida somada (antes, 114).

## O que ainda está ruim

- Quando a valquíria fica entre ele e a câmera, o herói vira um vulto azul: dá para saber onde está e o que faz, mas não se veem os detalhes.
- O braço da foice acompanha a corrida, mas o outro ainda é o do clipe da biblioteca.
- O machado sai pelo alto do quadro em alguns golpes, e ela inteira quase sai no salto.
- Inimigos das ondas são escuros: longe das tochas, na borda da arena, leem-se mais pelo movimento do que pela forma.
- Num trecho curto do caminho há nove luzes no alcance e a engine usa oito: a mais distante, na borda da tela, fica de fora.
- Quando a câmera muda de distância (portão, chefe), todos os glifos trocam durante cerca de um segundo.
- O rosto do herói some dentro do elmo. É de propósito, mas de frente falta um ponto de interesse ali.
- Rastros, faíscas, estrelas e estilhaços são glifos soltos, fora da grade, como a água da rodada anterior.
- A ordem de quem ataca nas ondas é simples: eles rodeiam e avançam, não cercam nem recuam em grupo.
- Não há som, nem escolha de dificuldade, nem controle de videogame.

## Voltar atrás

`git switch --detach base-combate` mostra a versão anterior. Para desfazer uma parte, `git revert` no commit dela.
