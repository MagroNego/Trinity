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

## O que já existe: a fatia 1

- **O Bosque é uma terra só**, de 264 por 262 m, sem corredor: do lago se vai a pé a tudo. Dois riachos, duas pontes inteiras, duas caídas no meio
  (só a investida passa), dois vaus, o moinho com o trigal, quatro pousos com fogueira e onze grupos de inimigos. Um grupo acorda quando se chega
  perto, e desiste de quem foge longe. Quem cai acorda no último pouso em que sentou.
- **A Mina das Raízes** é a primeira masmorra, desenhada numa grade: grupos, uma arca e a raiz que diz onde fica a árvore.
- **A Cisterna Afogada** é a masmorra submersa. Duas rodas mudam a altura da água: cheia, uma balsa vira ponte e o tanque não deixa passar; vazia,
  desce-se por rampas ao fundo, onde os afogados acordam. O portão da volta só abre por dentro.
- **O Pomar Suspenso** é a masmorra aérea: ilhas em alturas diferentes, pontes, uma delas partida, e pedras que vão e voltam. Andando, a beira segura;
  investindo para o vazio ele cai de verdade, perde um pouco de vida e volta à última terra firme. Do mirante, o mapa inteiro fica conhecido.
- **O mapa** (tecla M) sai da mesma descrição do mundo. Mostra os lugares com a distância, marca um destino, e a tela passa a apontar para ele.
- **A Lua fala** pela lanterna, uma vez cada coisa. As falas estão em `src/game/moon.ts`.
- **A colheita do dom**: na árvore sem folhas. Depois dela parte das copas perde as folhas, o moinho volta a girar e os caídos rendem mais.
- **A água** é transparente, reflete o que está na margem e sente quem passa: anéis, rastro em V, espuma nas pernas e respingo.
- As saídas para a Vila da Chuva e para o Refúgio já estão no mapa, mas ainda trocam de lugar com a cortina.

## O que é plano

| Fatia | O que entrega |
|---|---|
| 2. Vila e Passo no mesmo chão | Anda-se do outono à chuva e à neve sem cortina; o ar muda aos poucos |
| 3. Refúgio e torre no mundo | A torre de verdade no horizonte do mapa, a praça em volta dela |
| 4. Engine | Mais letra por tela onde couber, nível de detalhe por distância e por zoom, medição contínua |
